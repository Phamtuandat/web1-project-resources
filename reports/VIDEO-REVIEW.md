# Đối chiếu Web1 Project

Nguồn: [video 0–20](https://drive.google.com/drive/folders/1G_oKNosF0H3doatAErmL5L-zmRZdlAxm), [demo](https://web1-project.ttbhanh.com/).

Đã tải 21 video vào thư mục tạm và xem các khung hình đại diện của từng bài, kết hợp đọc HTML/JavaScript công khai của demo. Đây là đối chiếu cấu trúc và hành vi; chưa xác nhận giao diện từng pixel trên trình duyệt hoặc toàn bộ lời giảng.

| Bài | Nội dung | Thành phần trong project |
| --- | --- | --- |
| 0 | Giới thiệu, trang responsive, Supabase | 10 trang HTML, bảng dữ liệu và Auth |
| 1 | Static Home | Header, carousel, sản phẩm, About, nhận tin, news, footer |
| 2 | Static About | About, Vision, Testimonials, Team |
| 3 | Static Gallery | Lưới ảnh, thanh danh mục |
| 4 | Static Blogs | Bài viết, danh mục, phân trang |
| 5 | Static Blog Details | Chi tiết, form và danh sách bình luận |
| 6 | Static Contact | Bản đồ, thông tin liên hệ, form |
| 7 | Static Register & Login | Form đăng ký, đăng nhập |
| 8 | Static Search & Details | Kết quả và trang chi tiết |
| 9–10 | Dynamic Home | Supabase, Handlebars, ngày news, nhận tin và toast |
| 11 | Dynamic About | Dữ liệu About, Vision, Team và Testimonials |
| 12 | Dynamic Gallery | Lọc và đánh dấu danh mục theo URL |
| 13–14 | Dynamic Blogs | Tác giả, danh mục, số bình luận, thứ tự ngày giảm dần, 2 bài/trang |
| 15 | Dynamic Blog Details | Tác giả, ngày, danh mục, bình luận và người viết |
| 16 | Dynamic Contact | Ghi liên hệ, kiểm tra dữ liệu, thông báo thành công/thất bại |
| 17 | Dynamic Search | Tìm title/summary/description; loại danh mục Blogs 31–34 |
| 18 | Search Blogs | Tìm trong Blogs và giữ keyword/category khi chuyển trang |
| 19 | Register & Logout | Supabase Auth, xác nhận mật khẩu, tên trong users, menu theo phiên |
| 20 | Login & Profile | Trở về trang trước cùng website hoặc Blogs, hộp thoại sửa tên |

## Các thay đổi bổ sung trong lần đối chiếu

- Profile có hộp thoại sửa tên từ menu header/footer; email chỉ đọc, xử lý lỗi và thử lại.
- Trigger đồng bộ hồ sơ từ Supabase Auth sang `public.users`, gồm tài khoản đã tồn tại.
- Bình luận yêu cầu người đăng nhập, lưu `author_id`, hiển thị tên và ngày; RLS kiểm tra đúng tài khoản.
- Blogs và chi tiết có thông tin tác giả, danh mục, ngày, số bình luận; thumbnail mở bài viết; bổ sung Previous/Next và biểu tượng danh mục.
- Blogs sắp theo ngày mới nhất, tìm kiếm chung loại danh mục Blogs; đăng nhập quay lại trang cùng website.

## Xác minh

- `npm test`: 14/14 đạt. Gồm tài nguyên 10 trang, Auth, sửa Profile, điều hướng, carousel, toast, tìm kiếm và phân trang kết hợp.
- `node --check`: các module JavaScript thay đổi hợp lệ; `git diff --check` sạch.
- Migration `20261204143000_member_profiles_comments.sql` đã áp dụng lên project Supabase đang cấu hình trong website.
- REST đọc information kèm author/comments và comments kèm author trả HTTP 200. Truy vấn Blogs có bộ lọc, tổng số trang, trang vượt giới hạn và tìm kiếm chung đã chạy trên dữ liệu thật.
- `test/member-policies.sql` chạy trực tiếp trên Supabase và rollback: tạo/cập nhật hồ sơ, ghi bình luận đúng người; từ chối bình luận giả tác giả và ẩn danh.

Kiểm thử DOM không chạy layout CSS, bản đồ hay toàn bộ module CDN trong trình duyệt. Bản đồ, responsive và giao diện thực tế cần được kiểm tra bằng trình duyệt khi công cụ truy cập khả dụng. Blogs dùng truy vấn Supabase với bộ lọc và tổng số kết quả, lấy 2 bài/trang; tìm kiếm chung truy vấn title/summary/description. Không sử dụng cấu hình reCAPTCHA của website demo.
