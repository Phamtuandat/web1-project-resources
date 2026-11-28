# Web1 — 10 trang HTML tĩnh

Phần giao diện tương ứng 8 bài học trong ảnh: Home, About, Gallery, Blogs, Blog Details, Contact, Register & Login, Search Results & Details.

## Chạy

```sh
npm start
```

Mở **http://localhost:5500**. Máy chủ Node chỉ phục vụ file tĩnh. Hoặc mở thư mục `public` bằng VS Code Live Server, hay chạy:

```sh
python3 -m http.server 5500 --bind 127.0.0.1 --directory public
```

Có thể đưa nguyên thư mục `public/` lên hosting tĩnh. Không cần cài dependency để dùng `npm start`; cần Node.js 24+ cho công cụ hiện có. Font, Tailwind, Flowbite, bản đồ và Supabase SDK được tải qua Internet.

## Source

- `public/*.html`: đủ 10 trang, nội dung mẫu đã viết trực tiếp trong HTML. Sửa nội dung ngay tại đây, không cần build.
- `public/style.css`, `public/images/`: CSS và ảnh theo demo.
- `public/js/ui.js`: menu đang chọn, hover, lọc các phần tử có sẵn, phân trang, tìm kiếm và chọn nội dung theo URL.
- `public/js/map.js`, `public/js/toast.js`: bản đồ và thông báo giao diện.
- `public/js/23880218.js`: cấu hình Supabase client và xử lý hiển thị trang.
- `public/js/api/database.js`: các hàm truy vấn dữ liệu và lưu email đăng ký.
- `src/server.mjs`: máy chủ file tĩnh để xem tại máy.

Các trang Home, About, Gallery, Blogs, chi tiết và tìm kiếm tải dữ liệu từ Supabase và render bằng Handlebars. Gallery và Blogs hỗ trợ lọc theo danh mục, Blogs có phân trang. Form nhận tin, liên hệ và bình luận lưu dữ liệu vào Supabase. Bình luận mới được lưu ẩn danh. Trang đăng nhập và đăng ký hiện vẫn ở chế độ xem trước. Quyền truy cập dữ liệu do các policy Row Level Security của project quy định.

HTML được lấy theo demo và đưa nội dung vào trực tiếp để phù hợp giai đoạn web tĩnh, nên không còn giống từng byte với bản demo dùng template và backend. Chưa có nội dung video để đối chiếu chính xác code từng bài; danh sách trong ảnh xác định phạm vi trang.

Thư mục `data/` gốc được giữ làm tài nguyên tham khảo của repo, website không đọc thư mục này.

## Kiểm tra

```sh
npm ci
npm test
```

Kiểm tra đủ trang và tài nguyên, nội dung có trong page source, lọc/phân trang/tìm kiếm, trang chi tiết, validation và biểu mẫu không gửi dữ liệu. Kiểm thử DOM không đánh giá layout CSS hoặc vẽ bản đồ. Thư viện trong `test/fixtures` chỉ dùng cho kiểm thử.

Tham chiếu: https://web1-project.ttbhanh.com/ và https://github.com/ttbhanh/web1-project-resources. Giữ thông tin license có trong thư viện đi kèm.
