/* Bộ tính cho trang Phân bổ nguồn lực: đường găng, tải nguồn lực theo ngày, kiểm tra lịch,
   tìm lịch ngắn nhất, quy đổi làm thêm giờ. Ngày làm việc đánh số từ 1. */
(function () {
  'use strict';

  // ---------- đọc dữ liệu ----------
  // ô Việc trước ghi "—", "-", "không", "none"… = không có việc trước (công việc bắt đầu từ đầu dự án)
  var NOPRED = /^([-–—_.\/x×]+|không|khong|không có|none|n\/a|na|start|bắt đầu)$/i;
  function splitList(s) { return String(s == null ? '' : s).split(/[,;]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  // "KS1, KS2" hoặc "KS1:2" / "2 KS1" / "KS1×2" (cần 2 người loại KS1)
  function parseRes(s) {
    var out = [], seen = {};
    splitList(s).forEach(function (tok) {
      var m, type = tok, qty = 1;
      if ((m = tok.match(/^(.+?)\s*[:x×*]\s*(\d+)$/i))) { type = m[1].trim(); qty = +m[2]; }
      else if ((m = tok.match(/^(\d+)\s+(.+)$/))) { type = m[2].trim(); qty = +m[1]; }
      if (!type || qty < 1) return;
      if (seen[type]) seen[type].qty += qty; else { seen[type] = { type: type, qty: qty }; out.push(seen[type]); }
    });
    return out;
  }

  // rows: [{id, name, pred, dur, res}] (chuỗi) → {tasks, errors, types}
  function parseTasks(rows) {
    var errors = [], tasks = [], byId = {}, types = [];
    rows.forEach(function (r, i) {
      var id = String(r.id || '').trim();
      if (!id && !String(r.dur || '').trim() && !String(r.res || '').trim()) return; // dòng trống
      if (!id) { errors.push('Dòng ' + (i + 1) + ': chưa có mã công việc.'); return; }
      if (byId[id]) { errors.push('Mã “' + id + '” bị trùng.'); return; }
      var dur = Number(String(r.dur || '').replace(',', '.'));
      if (!(dur >= 1) || Math.round(dur) !== dur) { errors.push('Công việc ' + id + ': thời gian phải là số nguyên ≥ 1 (ngày).'); dur = NaN; }
      var t = { id: id, name: String(r.name || '').trim(), dur: dur, predRaw: splitList(r.pred).filter(function (p) { return !NOPRED.test(p); }), res: parseRes(r.res), row: i };
      if (!t.res.length) errors.push('Công việc ' + id + ': chưa ghi nguồn lực.');
      t.res.forEach(function (x) { if (types.indexOf(x.type) < 0) types.push(x.type); });
      byId[id] = t; tasks.push(t);
    });
    tasks.forEach(function (t) {
      t.pred = [];
      t.predRaw.forEach(function (p) {
        // cho phép ghi việc trước theo mã hoặc theo số hiệu WBS ở đầu tên (vd. "1.1")
        var q = byId[p] || tasks.filter(function (x) { return x.name.split(/\s+/)[0].replace(/\.$/, '') === p.replace(/\.$/, ''); })[0];
        if (!q) errors.push('Công việc ' + t.id + ': không tìm thấy việc trước “' + p + '”.');
        else if (q === t) errors.push('Công việc ' + t.id + ' không thể là việc trước của chính nó.');
        else if (t.pred.indexOf(q.id) < 0) t.pred.push(q.id);
      });
    });
    // vòng lặp
    var state = {}, order = [], cyc = false;
    function visit(t) {
      if (state[t.id] === 2) return; if (state[t.id] === 1) { cyc = true; return; }
      state[t.id] = 1; t.pred.forEach(function (p) { visit(byId[p]); }); state[t.id] = 2; order.push(t);
    }
    tasks.forEach(visit);
    if (cyc) errors.push('Quan hệ trước – sau bị vòng lặp (công việc phụ thuộc vòng vào nhau).');
    return { tasks: order.length === tasks.length && !cyc ? order : tasks, byId: byId, errors: errors, types: types, ok: !errors.length };
  }

  // ---------- đường găng (không xét nguồn lực) ----------
  function cpm(P) {
    var r = {}, T = 0;
    P.tasks.forEach(function (t) {
      var es = 0; t.pred.forEach(function (p) { es = Math.max(es, r[p].ef); });
      r[t.id] = { es: es, ef: es + t.dur }; T = Math.max(T, es + t.dur);
    });
    var succ = {}; P.tasks.forEach(function (t) { succ[t.id] = []; });
    P.tasks.forEach(function (t) { t.pred.forEach(function (p) { succ[p].push(t.id); }); });
    P.tasks.slice().reverse().forEach(function (t) {
      var lf = T; succ[t.id].forEach(function (s) { lf = Math.min(lf, r[s].ls); });
      r[t.id].lf = lf; r[t.id].ls = lf - t.dur; r[t.id].slack = lf - t.dur - r[t.id].es;
    });
    return { T: T, r: r, succ: succ };
  }

  // ---------- phần việc ----------
  // Bình thường: mỗi công việc là 1 phần dùng đồng thời mọi nguồn lực.
  // nonSimul: mỗi người cần cho công việc là 1 phần riêng (cùng thời gian), xếp độc lập.
  // alloc[taskId][type] = tỷ lệ thời gian (0–1] mỗi người của vị trí dành cho công việc (mặc định 1)
  function makeParts(P, nonSimul, alloc) {
    var parts = [];
    function fr(t, type) { var a = alloc && alloc[t.id] && alloc[t.id][type]; return a > 0 && a <= 1 ? a : 1; }
    P.tasks.forEach(function (t) {
      if (!nonSimul) { parts.push({ pid: t.id, task: t.id, dur: t.dur, use: t.res.map(function (x) { return { type: x.type, qty: x.qty, frac: fr(t, x.type) }; }), label: t.id }); return; }
      t.res.forEach(function (x) {
        for (var k = 1; k <= x.qty; k++) parts.push({ pid: t.id + '|' + x.type + '|' + k, task: t.id, dur: t.dur, use: [{ type: x.type, qty: 1, frac: fr(t, x.type) }], label: t.id + ' – ' + x.type + (x.qty > 1 ? ' #' + k : '') });
      });
    });
    return parts;
  }
  var EPS = 1e-9;
  function need(u) { return u.qty * (u.frac == null ? 1 : u.frac); }

  function norm(days) {
    var s = {}, o = [];
    (days || []).forEach(function (d) { d = Math.round(d); if (d >= 1 && !s[d]) { s[d] = 1; o.push(d); } });
    return o.sort(function (a, b) { return a - b; });
  }
  function contiguous(days) { return days.length < 2 || days[days.length - 1] - days[0] === days.length - 1; }
  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }

  // gom các ngày liên tiếp thành đoạn "3–7"
  function ranges(days) {
    var out = [], i = 0;
    while (i < days.length) {
      var j = i; while (j + 1 < days.length && days[j + 1] === days[j] + 1) j++;
      out.push(days[i] === days[j] ? String(days[i]) : days[i] + '–' + days[j]); i = j + 1;
    }
    return out.join(', ');
  }

  // ---------- phân tích một lịch ----------
  // opt: {cap:{type:n}, pool:bool, poolN:n, split:bool, nonSimul:bool}
  function analyse(P, parts, sched, opt) {
    var issues = [], finish = 0, complete = true, partInfo = {};
    parts.forEach(function (p) {
      var days = norm(sched[p.pid]);
      var info = { days: days, start: days[0], end: days[days.length - 1], complete: days.length === p.dur, contiguous: contiguous(days) };
      partInfo[p.pid] = info;
      if (!info.complete) { complete = false; if (days.length > p.dur) issues.push({ k: 'len', pid: p.pid, msg: p.label + ': xếp ' + days.length + ' ngày, nhiều hơn thời gian thực hiện ' + p.dur + ' ngày.' }); }
      if (days.length && !opt.split && !info.contiguous) issues.push({ k: 'split', pid: p.pid, msg: p.label + ': bị tách đoạn (ngày ' + ranges(days) + ') trong khi giả định là làm liên tục.' });
      if (days.length) finish = Math.max(finish, info.end);
    });
    var tInfo = {};
    P.tasks.forEach(function (t) {
      var ps = parts.filter(function (p) { return p.task === t.id; });
      var st = Infinity, en = 0, ok = true;
      ps.forEach(function (p) { var i = partInfo[p.pid]; if (!i.complete) ok = false; if (i.days.length) { st = Math.min(st, i.start); en = Math.max(en, i.end); } });
      tInfo[t.id] = { start: st === Infinity ? null : st, end: ok ? en : null, complete: ok, placed: st !== Infinity };
    });
    var badPred = {};
    P.tasks.forEach(function (t) {
      var ti = tInfo[t.id]; if (!ti.placed) return;
      t.pred.forEach(function (p) {
        var pi = tInfo[p];
        if (!pi.placed) { issues.push({ k: 'pred', task: t.id, msg: t.id + ' đã xếp nhưng việc trước ' + p + ' chưa xếp.' }); badPred[t.id] = 1; }
        else if (pi.complete && ti.start <= pi.end) { issues.push({ k: 'pred', task: t.id, msg: t.id + ' bắt đầu ngày ' + ti.start + ' nhưng việc trước ' + p + ' đến hết ngày ' + pi.end + ' mới xong.' }); badPred[t.id] = 1; }
        else if (!pi.complete) {
          var lastP = 0; parts.forEach(function (q) { if (q.task === p) lastP = Math.max(lastP, partInfo[q.pid].end || 0); });
          if (ti.start <= lastP) { issues.push({ k: 'pred', task: t.id, msg: t.id + ' bắt đầu ngày ' + ti.start + ' khi việc trước ' + p + ' chưa xong.' }); badPred[t.id] = 1; }
        }
      });
    });
    // tải theo ngày
    var H = finish, load = {}, cap = {}, keys = opt.pool ? ['*'] : P.types;
    keys.forEach(function (k) { load[k] = new Array(H + 1).fill(0); cap[k] = opt.pool ? opt.poolN : (opt.cap[k] || 0); });
    parts.forEach(function (p) {
      partInfo[p.pid].days.forEach(function (d) {
        p.use.forEach(function (u) { load[opt.pool ? '*' : u.type][d] += need(u); });
      });
    });
    var over = {}, idle = {}, peak = {}, overDays = {}, aggOver = {};
    keys.forEach(function (k) {
      over[k] = []; idle[k] = []; peak[k] = 0;
      for (var d = 1; d <= H; d++) {
        load[k][d] = Math.round(load[k][d] * 1e6) / 1e6;
        if (load[k][d] > cap[k] + EPS) over[k].push(d);
        if (load[k][d] < cap[k] - EPS) idle[k].push(d);
        peak[k] = Math.max(peak[k], load[k][d]);
      }
      aggOver[k] = over[k].length > 0;
    });
    // giao việc cho từng người: mỗi phần việc (mỗi người cần, mỗi đoạn liên tục) do trọn một người làm; mỗi người tối đa 100%/ngày
    var pers = assignPersons(parts, partInfo, opt, cap, keys, H, aggOver);
    keys.forEach(function (k) {
      var nm = k === '*' ? 'Tổng số người' : k, s = {};
      over[k].forEach(function (d) { s[d] = 1; });
      var extra = aggOver[k] ? [] : pers.over[k].filter(function (d) { return !s[d]; });
      // có việc làm ít hơn cả ngày → báo theo giờ (số người lẻ như 1,63 khó hiểu)
      var hm = parts.some(function (p) { return p.use.some(function (u) { return u.frac != null && u.frac < 1 - EPS; }); }), sh = opt.stdH || 8;
      var nf = function (x) { return String(Math.round(x * 100) / 100).replace('.', ','); };
      if (over[k].length) issues.push({ k: 'over', type: k, msg: nm + ' quá tải ngày ' + ranges(over[k]) + (hm
        ? ' (cao nhất cần ' + nf(peak[k] * sh) + ' giờ/ngày, trong khi ' + cap[k] + ' người làm được ' + nf(cap[k] * sh) + ' giờ).'
        : ' (cao nhất cần ' + nf(peak[k]) + ' người, sẵn có ' + cap[k] + ').') });
      if (extra.length) issues.push({ k: 'over', type: k, msg: nm + ' ngày ' + ranges(extra) + ': tổng số người cần không vượt ' + cap[k] + ' nhưng ' + (pers.exact[k] ? 'không chia được' : 'trang chưa tìm được cách chia') + ' cho từng người (mỗi phần việc do trọn một người làm, mỗi người không quá số giờ làm việc thông thường mỗi ngày).' });
      extra.forEach(function (d) { over[k].push(d); });
      over[k].sort(function (a, b) { return a - b; });
      over[k].forEach(function (d) { overDays[d] = 1; });
    });
    var anyPlaced = parts.some(function (p) { return partInfo[p.pid].days.length; });
    return {
      finish: finish, complete: complete, valid: complete && anyPlaced && !issues.length, issues: issues, part: partInfo, task: tInfo,
      load: load, cap: cap, keys: keys, over: over, idle: idle, peak: peak, badPred: badPred, overDays: overDays, pers: pers
    };
  }

  // Giao từng phần việc cho từng người. Trả về {persons:[{type,i,label,load[],segs[]}], over:{k:[ngày]}, exact:{k}, ovCell:{"pid|d":1}}
  // Tìm đầy đủ (duyệt có cắt nhánh) cách giao để không ai quá 100%/ngày; nếu không có thì giao gần đúng và đánh dấu ngày quá tải.
  function assignPersons(parts, partInfo, opt, cap, keys, H, aggOver) {
    var out = { persons: [], over: {}, exact: {}, ovCell: {} }, segs = [];
    parts.forEach(function (p) {
      var days = partInfo[p.pid].days; if (!days.length) return;
      var runs = [], i = 0;
      while (i < days.length) { var j = i; while (j + 1 < days.length && days[j + 1] === days[j] + 1) j++; runs.push([days[i], days[j]]); i = j + 1; }
      p.use.forEach(function (u) {
        var k = opt.pool ? '*' : u.type, f = u.frac == null ? 1 : u.frac;
        for (var q = 0; q < u.qty; q++) runs.forEach(function (r) { segs.push({ pid: p.pid, task: p.task, type: u.type, k: k, g: p.task + '|' + u.type, f: f, a: r[0], b: r[1] }); });
      });
    });
    keys.forEach(function (k) {
      var n = cap[k] || 0, S = segs.filter(function (s) { return s.k === k; });
      S.sort(function (x, y) { return x.a - y.a || y.f - x.f || y.b - x.b || (x.pid < y.pid ? -1 : x.pid > y.pid ? 1 : 0); });
      var L = [], own = [], lastEnd = [];
      for (var i = 0; i < n; i++) { L.push(new Float64Array(H + 2)); own.push([]); lastEnd.push(0); }
      out.over[k] = []; out.exact[k] = true;
      function ok(pi, s) {
        for (var d = s.a; d <= s.b; d++) if (L[pi][d] + s.f > 1 + EPS) return false;
        var o = own[pi]; for (var t = 0; t < o.length; t++) if (o[t].g === s.g && o[t].a <= s.b && s.a <= o[t].b) return false;
        return true;
      }
      function put(pi, s) { for (var d = s.a; d <= s.b; d++) L[pi][d] += s.f; own[pi].push(s); }
      function unput(pi, s) { for (var d = s.a; d <= s.b; d++) L[pi][d] -= s.f; own[pi].pop(); }
      var found = false;
      if (n && S.length && !aggOver[k]) {
        var nodes = 0, LIM = 60000, hit = false;
        var dfs = function (x) {
          if (x === S.length) return true;
          if (++nodes > LIM) { hit = true; return false; }
          var s = S[x], triedFree = false;
          for (var pi = 0; pi < n; pi++) {
            // người đã xong hết việc trước ngày bắt đầu đoạn này thì như nhau → chỉ thử một người
            var free = lastEnd[pi] < s.a;
            if (free) { if (triedFree) continue; triedFree = true; }
            if (!ok(pi, s)) continue;
            var le = lastEnd[pi]; put(pi, s); lastEnd[pi] = Math.max(le, s.b); s.who = pi;
            if (dfs(x + 1)) return true;
            unput(pi, s); lastEnd[pi] = le;
            if (hit) return false;
          }
          return false;
        };
        found = dfs(0);
        if (!found) out.exact[k] = !hit;
      }
      if (!found && n && S.length) {
        // giao gần đúng: ai còn chỗ thì giao, không ai còn chỗ thì giao cho người ít tải nhất (sẽ quá tải)
        for (i = 0; i < n; i++) { L[i].fill(0); own[i] = []; }
        S.forEach(function (s) {
          var pick = -1, bestV = Infinity;
          for (var pi = 0; pi < n; pi++) if (ok(pi, s)) { pick = pi; break; }
          // khi tổng tải đã vượt số người (aggOver) thì quá tải đã được báo theo tổng; không đánh dấu thêm ngày theo từng người
          if (pick < 0 && !aggOver[k]) s.forced = true;
          if (pick < 0) for (pi = 0; pi < n; pi++) { var m = 0; for (var d = s.a; d <= s.b; d++) m = Math.max(m, L[pi][d]); if (m < bestV) { bestV = m; pick = pi; } }
          put(pick, s); s.who = pick;
        });
      }
      for (i = 0; i < n; i++) {
        var load = [0];
        for (var d = 1; d <= H; d++) { load[d] = Math.round(L[i][d] * 1e6) / 1e6; if (load[d] > 1 + EPS && out.over[k].indexOf(d) < 0) out.over[k].push(d); }
        out.persons.push({ type: k, i: i, label: k === '*' ? 'Người ' + (i + 1) : (n > 1 ? k + ' #' + (i + 1) : k), load: load, segs: own[i].slice() });
      }
      S.forEach(function (s) {
        if (s.who == null) return;
        for (var d = s.a; d <= s.b; d++) if (s.forced || L[s.who][d] > 1 + EPS) { out.ovCell[s.pid + '|' + d] = 1; if (out.over[k].indexOf(d) < 0) out.over[k].push(d); }
      });
      out.over[k].sort(function (a, b) { return a - b; });
    });
    return out;
  }

  // ---------- lịch bắt đầu sớm nhất ----------
  function esSchedule(P, parts) {
    var c = cpm(P), s = {};
    parts.forEach(function (p) { var es = c.r[p.task].es; s[p.pid] = range(es + 1, es + p.dur); });
    return s;
  }

  // ---------- tìm lịch ngắn nhất (xếp nối tiếp, duyệt các thứ tự hợp lệ, có cắt nhánh) ----------
  // Không tách đoạn. Trả về {sched, T, exact, nodes, lb}
  function solve(P, parts, opt, limits) {
    limits = limits || {};
    var maxNodes = limits.nodes || 400000, deadline = Date.now() + (limits.ms || 4000);
    var n = parts.length, idx = {}; parts.forEach(function (p, i) { idx[p.pid] = i; });
    var c = cpm(P);
    var preds = parts.map(function (p) {
      var o = []; P.byId[p.task].pred.forEach(function (q) { parts.forEach(function (x, j) { if (x.task === q) o.push(j); }); }); return o;
    });
    // phần giống hệt nhau (cùng công việc, cùng loại) → buộc xếp theo thứ tự để bớt trùng lặp
    var twin = parts.map(function (p, i) { for (var j = i - 1; j >= 0; j--) if (parts[j].task === p.task && JSON.stringify(parts[j].use) === JSON.stringify(p.use)) return j; return -1; });
    var tail = parts.map(function (p) { return c.T - c.r[p.task].ls; }); // thời gian tối thiểu từ lúc phần bắt đầu tới cuối dự án
    var keys = opt.pool ? ['*'] : P.types, cap = {};
    keys.forEach(function (k) { cap[k] = opt.pool ? opt.poolN : (opt.cap[k] || 0); });
    // cận dưới toàn cục: đường găng và khối lượng mỗi loại nguồn lực
    var work = {}; keys.forEach(function (k) { work[k] = 0; });
    var infeasible = false;
    parts.forEach(function (p) { p.use.forEach(function (u) { var k = opt.pool ? '*' : u.type; work[k] += need(u) * p.dur; }); });
    parts.forEach(function (p) { var nd = {}; p.use.forEach(function (u) { var k = opt.pool ? '*' : u.type; nd[k] = (nd[k] || 0) + need(u); }); for (var k in nd) if (nd[k] > cap[k] + EPS) infeasible = true;
      var cnt = {}; p.use.forEach(function (u) { var k = opt.pool ? '*' : u.type; cnt[k] = (cnt[k] || 0) + u.qty; }); for (k in cnt) if (cnt[k] > cap[k]) infeasible = true; });
    if (infeasible) return { infeasible: true };
    var LB = c.T; keys.forEach(function (k) { if (cap[k] > 0) LB = Math.max(LB, Math.ceil(work[k] / cap[k] - EPS)); });
    var HMAX = parts.reduce(function (s, p) { return s + p.dur; }, 0) + 2;
    var load = {}; keys.forEach(function (k) { load[k] = new Float64Array(HMAX + 2); });
    var start = new Int32Array(n).fill(-1), fin = new Int32Array(n), done = new Uint8Array(n);
    var best = Infinity, bestS = null, nodes = 0, aborted = false;
    var prio = parts.map(function (p, i) { return i; }).sort(function (a, b) { return c.r[parts[a].task].ls - c.r[parts[b].task].ls || c.r[parts[a].task].es - c.r[parts[b].task].es || a - b; });

    // Có % thời gian < 100%: ngoài tổng tải, còn phải giao được cho từng người (mỗi người ≤ 100%/ngày)
    var fracMode = parts.some(function (p) { return p.use.some(function (u) { return u.frac != null && u.frac < 1 - EPS; }); });
    var PL = {}, POWN = {}, asgP = new Array(n), lastCh = null;
    function resetPers() { keys.forEach(function (k) { PL[k] = []; POWN[k] = []; for (var i = 0; i < cap[k]; i++) { PL[k].push(new Float64Array(HMAX + 2)); POWN[k].push([]); } }); }
    if (fracMode) resetPers();
    function tryAssign(p, t) {
      var ch = [], b = t + p.dur - 1;
      for (var x = 0; x < p.use.length; x++) {
        var u = p.use[x], k = opt.pool ? '*' : u.type, f = u.frac == null ? 1 : u.frac, g = p.task + '|' + u.type;
        for (var q = 0; q < u.qty; q++) {
          var got = -1;
          for (var pi = 0; pi < cap[k] && got < 0; pi++) {
            if (ch.some(function (c) { return c.k === k && c.pi === pi; })) continue;
            var okp = true, L = PL[k][pi];
            for (var d = t; d <= b; d++) if (L[d] + f > 1 + EPS) { okp = false; break; }
            if (okp) okp = !POWN[k][pi].some(function (o) { return o.g === g && o.a <= b && t <= o.b; });
            if (okp) got = pi;
          }
          if (got < 0) return null;
          ch.push({ k: k, pi: got, f: f, g: g, a: t, b: b });
        }
      }
      return ch;
    }
    function fits(p, t) {
      for (var d = t; d < t + p.dur; d++) for (var u = 0; u < p.use.length; u++) { var k = opt.pool ? '*' : p.use[u].type; var q = 0; for (var v = 0; v < p.use.length; v++) if ((opt.pool ? '*' : p.use[v].type) === k) q += need(p.use[v]); if (load[k][d] + q > cap[k] + EPS) return false; }
      if (fracMode) { lastCh = tryAssign(p, t); if (!lastCh) return false; }
      return true;
    }
    function add(p, t, s, a) {
      for (var d = t; d < t + p.dur; d++) p.use.forEach(function (u) { load[opt.pool ? '*' : u.type][d] += s * need(u); });
      if (!fracMode) return;
      var ch = s > 0 ? lastCh : asgP[a];
      ch.forEach(function (c) {
        var L = PL[c.k][c.pi]; for (var d = c.a; d <= c.b; d++) L[d] += s * c.f;
        var o = POWN[c.k][c.pi]; if (s > 0) o.push(c); else o.splice(o.indexOf(c), 1);
      });
      asgP[a] = s > 0 ? ch : null;
    }
    function dfs(cnt, mk) {
      if (aborted) return;
      if (++nodes > maxNodes || (nodes % 2048 === 0 && Date.now() > deadline)) { aborted = true; return; }
      if (cnt === n) { if (mk < best) { best = mk; bestS = Array.from(start); } return; }
      // cận dưới cho nhánh
      var lb = mk;
      for (var i = 0; i < n; i++) if (!done[i]) { var est = c.r[parts[i].task].es; preds[i].forEach(function (j) { if (done[j]) est = Math.max(est, fin[j]); }); lb = Math.max(lb, est + tail[i]); }
      if (lb >= best) return;
      for (var o = 0; o < n; o++) {
        var a = prio[o]; if (done[a]) continue;
        if (twin[a] >= 0 && !done[twin[a]]) continue;
        var ok = true, est2 = 0; for (var q = 0; q < preds[a].length; q++) { var j = preds[a][q]; if (!done[j]) { ok = false; break; } est2 = Math.max(est2, fin[j]); }
        if (!ok) continue;
        var p = parts[a], t = est2;
        while (!fits(p, t)) t++;
        start[a] = t; fin[a] = t + p.dur; done[a] = 1; add(p, t, 1, a);
        dfs(cnt + 1, Math.max(mk, t + p.dur));
        add(p, t, -1, a); done[a] = 0; start[a] = -1;
        if (best <= LB || aborted) return;
      }
    }
    // Bước 1: thử nhanh nhiều thứ tự ngẫu nhiên (ưu tiên việc có LS nhỏ) để có lời giải tốt làm mốc cắt nhánh
    var rnd = (function (s) { return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })(20231);
    function sgs(order) {
      keys.forEach(function (k) { load[k].fill(0); }); if (fracMode) resetPers();
      var f = new Int32Array(n), st = new Int32Array(n), mk = 0;
      order.forEach(function (a) {
        var t = 0; preds[a].forEach(function (j) { t = Math.max(t, f[j]); });
        while (!fits(parts[a], t)) t++;
        st[a] = t; f[a] = t + parts[a].dur; add(parts[a], t, 1, a); mk = Math.max(mk, f[a]);
      });
      keys.forEach(function (k) { load[k].fill(0); }); if (fracMode) resetPers();
      return { mk: mk, st: st };
    }
    var samples = limits.samples == null ? 4000 : limits.samples;
    for (var sIdx = 0; sIdx < samples && best > LB; sIdx++) {
      var doneS = new Uint8Array(n), order = [], noise = sIdx === 0 ? 0 : (sIdx % 4 + 1) * 4;
      while (order.length < n) {
        var pick = -1, pv = Infinity;
        for (var a = 0; a < n; a++) {
          if (doneS[a] || (twin[a] >= 0 && !doneS[twin[a]])) continue;
          if (!preds[a].every(function (j) { return doneS[j]; })) continue;
          var v = c.r[parts[a].task].ls + rnd() * noise;
          if (v < pv) { pv = v; pick = a; }
        }
        doneS[pick] = 1; order.push(pick);
      }
      var rs = sgs(order);
      if (rs.mk < best) { best = rs.mk; bestS = Array.from(rs.st); }
    }
    if (best > LB) dfs(0, 0);
    if (!bestS) return { T: null, exact: false, nodes: nodes, lb: LB };
    var s = {}; parts.forEach(function (p, i) { s[p.pid] = range(bestS[i] + 1, bestS[i] + p.dur); });
    return { sched: s, T: best, exact: best <= LB || (!aborted && !fracMode), nodes: nodes, lb: LB };
  }

  // ---------- làm thêm giờ ----------
  // cond: {stdH, stdD, ot, hol} ; h giờ/ngày, dpw ngày/tuần. Lịch phải hợp lệ.
  // Nén đều lịch: giờ thứ t của lịch gốc (8 giờ/ngày) rơi vào ngày làm việc floor(t/h) của lịch mới.
  // Trong ngày thường, stdH giờ đầu mỗi người làm tính trong giờ, phần vượt tính ngoài giờ; ngày thứ (stdD+1) trở đi trong tuần tính ngày nghỉ.
  function overtime(P, parts, A, opt, cond, h, dpw) {
    // dùng đúng cách giao việc cho từng người đã tính khi kiểm tra lịch (A.pers)
    var H = A.finish, packFail = false;
    var persons = A.pers.persons.map(function (x) {
      var ld = {}; for (var d = 1; d <= H; d++) if (x.load[d] > EPS) { ld[d] = x.load[d]; if (x.load[d] > 1 + EPS) packFail = true; }
      return { type: x.type, label: x.label, load: ld };
    });
    // Giờ làm của một người trong ngày d của lịch gốc: đoạn [ (d-1)·stdH, (d-1)·stdH + tải·stdH ).
    // Nén: thời điểm t của lịch gốc rơi vào ngày làm việc floor(t/h) của lịch mới.
    var keys = A.keys, rows = persons.map(function (x) {
      // det[ngày làm việc mới, đếm từ 1] = {inH, otH, hoH}: giờ trong giờ / ngoài giờ / ngày nghỉ của người này trong ngày đó
      var perDay = {}, inH = 0, otH = 0, hoH = 0, det = {};
      Object.keys(x.load).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
        var a = (d - 1) * cond.stdH, b = a + Math.min(1, x.load[d]) * cond.stdH;
        while (b - a > EPS) {
          var cd = Math.floor(a / h + EPS), end = Math.min(b, (cd + 1) * h), amt = end - a, wd = cd % dpw, used = perDay[cd] || 0;
          var e = det[cd + 1] || (det[cd + 1] = { inH: 0, otH: 0, hoH: 0 });
          if (wd >= cond.stdD) { hoH += amt; e.hoH += amt; }
          else { var inPart = Math.max(0, Math.min(amt, cond.stdH - used)); inH += inPart; otH += amt - inPart; e.inH += inPart; e.otH += amt - inPart; }
          perDay[cd] = used + amt; a = end;
        }
      });
      var r6 = function (v) { return Math.round(v * 1e6) / 1e6; };
      inH = r6(inH); otH = r6(otH); hoH = r6(hoH);
      var units = inH + otH * cond.ot / 100 + hoH * cond.hol / 100;
      Object.keys(det).forEach(function (k) { var e = det[k]; e.inH = r6(e.inH); e.otH = r6(e.otH); e.hoH = r6(e.hoH); });
      return { label: x.label, type: x.type, inH: inH, otH: otH, hoH: hoH, tot: r6(inH + otH + hoH), units: r6(units), det: det };
    });
    var hours = H * cond.stdH, W = hours / h, last = Math.ceil(W - 1e-9);
    function cal(dayNo, perWeek) { var wk = Math.ceil(dayNo / perWeek), di = dayNo - (wk - 1) * perWeek; return { week: wk, day: di, cal: (wk - 1) * 7 + di }; }
    return { rows: rows, hours: hours, W: W, last: last, end: cal(last, dpw), cal: cal, packFail: packFail };
  }

  window.PBNL = { parseTasks: parseTasks, parseRes: parseRes, cpm: cpm, makeParts: makeParts, analyse: analyse, esSchedule: esSchedule, solve: solve, overtime: overtime, ranges: ranges, norm: norm, range: range, contiguous: contiguous };
})();
