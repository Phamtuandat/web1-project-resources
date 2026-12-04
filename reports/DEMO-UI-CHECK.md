# Kiểm tra với demo

Nguồn: https://web1-project.ttbhanh.com/

## Phạm vi và kết quả

Đã tải HTML của 10 trang và stylesheet hiện tại của demo, so sánh với project bằng DOM và nội dung file. Chưa có ảnh chụp giao diện project hoặc demo từ trình duyệt trong lần kiểm tra này: browser host không khả dụng, và công cụ native Chrome vẫn trả `Computer Use was not approved to use Google Chrome` sau khi người dùng đã cho phép trong chat.

- `style.css` gốc trùng từng byte với demo; phần bổ sung riêng là CSS cho hộp thoại Profile.
- Các lớp bố cục section chính của Home, About, Gallery, Blogs, Blog Details, Contact, Search và Details trùng demo. Nội dung động bên trong không thể kết luận giống hình ảnh chỉ từ các lớp này.
- Form Login/Register giữ các lớp bố cục của giao diện sáng; project ép giao diện sáng và bỏ các lớp dark mode mà demo vẫn có.
- So sánh SHA-256: 31/31 ảnh kiểm tra trùng demo, gồm logo, hai nền, ảnh About, biểu tượng sản phẩm thường/hover, 10 thumbnail Gallery và 8 thumbnail Blogs.
- Toast trước đó căn góc phải; đã chỉnh về giữa màn hình như demo trên cả 10 trang.
- Profile trước đó dùng tiêu đề Changa lớn và nút Cancel màu cyan; đã đổi tiêu đề nhỏ, nút Cancel xám, bổ sung nút đóng ở góc theo cấu trúc demo.

## Các giới hạn còn lại

- Hộp thoại Profile dùng native `dialog`; demo dùng modal Flowbite, nên chưa thể kết luận khoảng cách và overlay hoàn toàn giống nhau.
- Chưa kiểm tra hiển thị thực tế ở desktop/mobile, tràn ngang, xuống dòng, trạng thái menu, bản đồ và thời điểm tải font/CDN.
- Các template nội dung động có khác biệt về markup; chưa có ảnh render để xác nhận chúng có cùng kết quả thị giác.

## Kiểm thử sau sửa

`npm test`: 14/14 đạt. `git diff --check`: không có lỗi. Các kiểm tra này không thay thế xác minh hình ảnh bằng trình duyệt.
