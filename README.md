# Phân bổ nguồn lực

Trang web tĩnh để sinh viên tự xếp lịch dự án khi nguồn lực có hạn:

1. **Dữ liệu bài toán:** nhập công việc, thời gian (ngày làm việc), việc trước và nguồn lực cần dùng (ví dụ “KS1, KS2”; cần 2 người cùng loại ghi “KS1:2”). Nạp bài khác bằng cách:
   - **Tải file bài tập** (hoặc kéo thả file vào khung Bước 1): Excel `.xlsx` (lấy trang tính đầu tiên có bảng phù hợp), Word `.docx` (lấy bảng đầu tiên phù hợp trong file, ví dụ chính file lời giải có bảng đề bài) hoặc CSV. Trang nhận cột theo dòng tiêu đề (Mã, Tên công việc, Việc trước, Thời gian, Nguồn lực và cột tùy chọn Giờ/ngày mỗi nguồn lực – thứ tự tùy ý), báo lại cột nào được nhận. Ô Việc trước để trống hoặc ghi “—”, “-”, “không” = công việc bắt đầu từ đầu. Cột giờ/ngày ghi một số (áp cho mọi vị trí của công việc) hoặc “KS1: 5; KS2: 4”; số giờ đọc được điền vào bảng số người và số giờ ở Bước 2. Hướng dẫn chuẩn bị file có ngay trên trang (mục “Cách chuẩn bị file bài tập để tải lên”). Đọc Excel/Word cần kết nối mạng (tải bộ đọc SheetJS, mammoth từ cdnjs). File PDF chưa đọc được.
   - **Dán bảng** từ Excel, Word hoặc slide vào bảng nhập.
   - **Tải file mẫu (CSV)** để có sẵn file đúng cấu trúc rồi điền (có cả cột giờ/ngày); **Lưu bảng công việc (CSV)** xuất cả số giờ/ngày đang đặt ở Bước 2.
   - **Lưu bài / Mở bài đã lưu (.json)**: giữ cả giả định, điều kiện và lịch đang xếp – dùng để giảng viên giao bài cho sinh viên.
   Mục **Sơ đồ mạng lưới ban đầu (chưa xét giới hạn nguồn lực)** vẽ sơ đồ AON (có nút Start/End; trên mỗi ô ES, EF; dưới mỗi ô LS, slack, LF; đường găng tô đậm) kèm bảng tính đường găng.
2. **Quy định và giả định** (đều sửa được):
   - *Quy định chung của Doanh nghiệp/Tổ chức:* số giờ làm việc thông thường/ngày, số ngày làm việc thông thường/tuần, số giờ làm thêm tối đa/ngày, số ngày làm thêm tối đa/tuần, % lương tăng thêm khi làm ngoài giờ, % lương tăng thêm khi làm vào ngày nghỉ, ngày lễ.
   - *Quy định của dự án:* số vị trí công việc (lấy theo cột Nguồn lực), số lượng người mỗi vị trí, tiền lương theo giờ và đơn vị tính (loại tiền), bảng số người và số giờ làm việc mỗi ngày của từng vị trí cho từng công việc (số người lấy theo cột Nguồn lực ở Bước 1, sửa ở đây thì cột đó đổi theo; số giờ ghi sẵn bằng số giờ làm việc thông thường – mặc định 8 giờ, sửa được; ghi ít hơn thì người đó còn làm được việc khác cùng ngày; thời gian thực hiện công việc giữ nguyên), cách thực hiện công việc đã bắt đầu – (1) làm liên tục, không tách đoạn hoặc (2) có thể tách đoạn, hạn yêu cầu.
   - *Giả định bổ sung (tùy chọn):* các vị trí thay thế được cho nhau; các vị trí trong cùng một công việc không cần làm đồng thời.
   - Kiểm tra tải theo hai mức: (a) từng vị trí trong từng ngày (tổng số người cần so với sẵn có) và (b) từng người trong từng ngày. Trang tự giao việc cho từng người: mỗi phần việc (mỗi người cần, mỗi đoạn liên tục) do trọn một người làm; một người làm được vài việc cùng ngày nếu tổng số giờ không vượt số giờ làm việc thông thường. Trang thử mọi cách giao; chỉ báo quá tải khi không có cách giao nào hợp lệ (ví dụ 2 người, 3 việc cùng lúc mỗi việc 5 giờ/ngày trong ngày 8 giờ: tổng 15 ≤ 16 giờ nhưng vẫn quá tải vì mỗi người không làm được hai việc 5 giờ).
3. **Xếp lịch và kiểm tra:** bấm, kéo các thanh trên biểu đồ Gantt (hoặc gõ ngày bắt đầu). Mọi biểu đồ Gantt trên trang chia theo tuần đủ 7 ngày: cột tô tím ghi “nghỉ” là ngày nghỉ (sau số ngày làm việc thông thường/tuần), không xếp việc; thanh việc kéo dài qua ngày nghỉ hiện ô gạch chéo; số ở dòng tiêu đề là ngày làm việc thứ (Bước 4 ghi ngày theo lịch). Trang hiện ngay số người cần mỗi ngày so với mức sẵn có; nếu có công việc làm ít hơn cả ngày thì hiện theo giờ (số giờ cần / số giờ sẵn có = số người × số giờ làm việc thông thường), kèm một câu ví dụ giải thích ngày quá tải đầu tiên; vị trí có từ 2 người trở lên có thêm dòng số giờ làm của từng người (tô đỏ chỗ quá tải; rê chuột vào ô để xem ngày đó có những việc nào), bảng phân công cho từng người, lỗi trình tự, thời gian dự án so với kế hoạch ban đầu và hạn yêu cầu, bảng tình trạng sử dụng từng nguồn lực. Có nút “Lịch bắt đầu sớm nhất”, “Hoàn tác” và “Tìm lịch ngắn nhất”. Cuối Bước 3 có mục **Đáp án** (đóng sẵn, bấm để xem): lịch ngắn nhất theo dữ liệu và giả định đang chọn, gồm bảng ngày bắt đầu/kết thúc từng công việc, biểu đồ Gantt của đáp án, so sánh với lịch người học đang xếp và nút nạp đáp án vào biểu đồ.
4. **Giữ nguyên nguồn lực, được điều chỉnh ngân sách (câu hỏi 3):** có biểu đồ Gantt riêng theo **ngày lịch** (cột tô tím là ngày nghỉ), xuất phát từ đề bài (lịch bắt đầu sớm nhất, số người ở Bước 2), không phụ thuộc lịch ở Bước 3. Mỗi kỹ sư của mỗi công việc một dòng (ví dụ “a – KS1”, “a – KS2”), ghi số giờ/ngày và số giờ cần của kỹ sư đó (số ngày × số giờ/ngày ở Bước 2). Số trong ô là số giờ kỹ sư đó làm việc này trong ngày (ghi sẵn bằng số giờ/ngày ở Bước 2); dòng từng người phía dưới cộng các ô của cùng một người ở mọi công việc. Người học **bấm vào ô và gõ số giờ** để làm thêm giờ (tối đa theo quy định chung) hoặc làm vào ngày nghỉ; mỗi kỹ sư cần đủ số giờ nên thanh tự ngắn lại (gõ quá số giờ còn lại thì ô chỉ nhận phần còn lại, trang báo rõ); các kỹ sư của một công việc phải bắt đầu cùng ngày, trừ khi chọn giả định không cần làm đồng thời; dời một dòng (kéo thanh; nút ◀ ▶ và ô ngày bắt đầu ở dòng kỹ sư đầu tiên của công việc) thì mọi kỹ sư của công việc đó dời theo; trình tự xét theo cả công việc: công việc sau chỉ bắt đầu khi mọi kỹ sư của công việc trước đã xong (được bắt đầu ngay trong ngày công việc trước xong nếu số giờ hai việc trong ngày đó không quá số giờ tối đa – trang ghi rõ những trường hợp này); kéo thanh, gõ ngày bắt đầu hoặc bấm ◀ ▶ để dời công việc. Trang báo ngay quá tải (người làm quá số giờ tối đa/ngày hoặc quá số ngày/tuần), sai trình tự, bỏ trống ngày làm việc; hiện số giờ làm của từng người mỗi ngày (trong giờ, “8+4” = trong giờ + ngoài giờ, ngày nghỉ), số ngày làm việc, ngày kết thúc theo lịch và ngân sách (giờ công quy đổi, hoặc tiền nếu có đơn giá). Nút **Xếp lại cả lịch với mức này**: nếu lịch trên biểu đồ là lịch 8 giờ/ngày hợp lệ thì dồn vào các ngày làm số giờ, số ngày/tuần đã chọn (như lời giải); nếu chưa thì tự xếp lại. Mục **Đáp án** (đóng sẵn) lấy lịch ngắn nhất, làm thêm tối đa, trả lời số ngày cần thêm ít nhất, kèm bảng ngân sách, bảng các phương án giờ/ngày × ngày/tuần và nút nạp lịch gốc hoặc lịch làm thêm của đáp án vào biểu đồ.
5. **Phải hoàn thành đúng hạn: bổ sung nguồn lực (câu hỏi 4):** có biểu đồ Gantt riêng, xuất phát từ đề bài (lịch bắt đầu sớm nhất, số người hiện có ở Bước 2), không phụ thuộc lịch ở Bước 3; mỗi kỹ sư của mỗi công việc một dòng, ô ghi số giờ kỹ sư đó làm mỗi ngày, nhãn ghi số giờ cần; kéo dòng nào cũng dời cả công việc. Người học nhập số người mỗi vị trí sau khi bổ sung và kéo các thanh công việc cho hết quá tải, kịp hạn; trang báo hợp lệ / kịp hạn, phân công từng người (hiện có / bổ sung), ngày công của người bổ sung và ngân sách (trả theo ngày thực làm; trả cả ngày chờ việc). Nút “Tìm lịch ngắn nhất với số người này” đưa lịch ngắn nhất lên biểu đồ. Nút trong mục đáp án Bước 4, 5 nạp đáp án vào biểu đồ của bước đó (không đổi số người ở Bước 2). Mục **Đáp án** (đóng sẵn) thử lần lượt các mức bổ sung từ ít đến nhiều người, cho biết mức ít người nhất kịp hạn, bảng thời gian ngắn nhất theo số người mỗi vị trí, lịch, ngân sách và so sánh với làm thêm giờ ở Bước 4.

Với bài mẫu, khi số người khớp với lời giải, các đáp án dùng đúng lịch của lời giải nên số liệu trùng với lời giải (câu 3: 42 ngày, thêm 10 ngày, 1354 giờ công quy đổi; câu 4: thêm 2 KS1, 1 KS2, 1 KS3). Khi bấm “In / lưu PDF”, các mục đáp án không tự mở.

**Bài mẫu:** bài tập phân bổ các nguồn lực trong bài giảng “QTDADTQT C3 10.2023.pptx” (slide 59–60), kèm lời giải mở theo từng mục và nút nạp các lịch của lời giải vào biểu đồ. Lời giải được sinh tự động, chép nguyên văn từ file Word “QTDADTQT C3 Loi giai bai tap phan bo nguon luc (slide 59-60).docx”; muốn cập nhật lời giải thì sửa file Word rồi sinh lại `loigiai-mau.js`.

**Tìm lịch ngắn nhất:** xếp lịch nối tiếp và duyệt các thứ tự thực hiện hợp lệ, có cắt nhánh. Bài nhỏ cho kết quả chính xác; bài lớn có thể chỉ là lịch tốt nhất tìm được trong khoảng 5 giây – trang ghi rõ trường hợp nào. Chức năng này không xét tách đoạn công việc.

Dữ liệu chỉ lưu trên trình duyệt của từng người; nộp bài bằng nút “In / lưu PDF” hoặc “Lưu bài (file .json)”.

## Các file

| File | Vai trò |
|---|---|
| `index.html` | Giao diện trang |
| `pbnl.js` | Phần tính toán (đường găng, tải nguồn lực, kiểm tra lịch, tìm lịch ngắn nhất, làm thêm giờ) |
| `loigiai-mau.js` | Lời giải bài mẫu (chép nguyên văn từ file Word, kèm 5 hình) |
| `README.md` | Hướng dẫn này |

## Đưa lên GitHub Pages

1. Vào GitHub → dấu **+** góc trên bên phải → **New repository** (hoặc mở `github.com/new`); tên `phan-bo-nguon-luc`, chọn **Public**, không tích “Add a README” → **Create repository**.
2. Bấm **uploading an existing file**, chọn cả 4 file trên → **Commit changes**.
3. **Settings → Pages**: *Source* **Deploy from a branch**, *Branch* **main**, **/(root)** → **Save**.
4. Sau 1–2 phút trang có ở `https://ntvhoa.github.io/phan-bo-nguon-luc/`.

Muốn sửa trang: sửa file trên máy → vào kho → **Add file → Upload files** → kéo file đã sửa vào → **Commit changes**.

## Chạy thử trên máy

Mở `index.html` bằng trình duyệt (các file `.js` phải nằm cùng thư mục).
