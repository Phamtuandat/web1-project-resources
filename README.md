# Web1 — Project theo video 0–20

Project gồm các trang: Home, About, Gallery, Blogs, Blog Details, Contact, Register & Login, Search Results & Details.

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

Các trang Home, About, Gallery, Blogs, chi tiết và tìm kiếm tải dữ liệu từ Supabase và render bằng Handlebars. Gallery và Blogs hỗ trợ lọc theo danh mục, Blogs có phân trang. Form nhận tin, liên hệ và bình luận lưu dữ liệu vào Supabase. Người dùng phải đăng nhập để bình luận; bình luận lưu tác giả và hiển thị tên, ngày đăng. Quyền truy cập dữ liệu do các policy Row Level Security của project quy định.

Login và Register dùng Supabase Auth với email và mật khẩu. Tên đăng ký được lưu trong metadata của Supabase Auth và đồng bộ sang bảng `users` bằng trigger. Khi đã đăng nhập, menu hiện **Profile** để mở hộp thoại xem email và sửa tên, cùng **Logout** để đăng xuất.

Tài khoản mới đăng nhập ngay sau khi đăng ký và được đưa về Blogs hoặc trang cùng website đã mở trước đó. Luồng này dùng thiết lập **Confirm email** tắt tại **Authentication → Sign In / Providers → Email** trong dự án Supabase hosted.

Nguồn hướng dẫn: [video 0–20](https://drive.google.com/drive/folders/1G_oKNosF0H3doatAErmL5L-zmRZdlAxm). Các trang dùng Supabase và Handlebars ở phía trình duyệt. Nội dung HTML gốc còn được giữ làm tài nguyên dự phòng cho một số trang. Xem [bảng đối chiếu](reports/VIDEO-REVIEW.md) để biết phạm vi đã kiểm tra.

Thư mục `data/` gốc được giữ làm tài nguyên tham khảo của repo, website không đọc thư mục này.

## Triển khai Vercel

`vercel.json` cấu hình Framework **Other**, không chạy bước build/install, Output Directory là `public`. Các URL `.html` được giữ nguyên để phù hợp liên kết trong bài học. Chỉ nội dung website trong `public` được phục vụ; dữ liệu tham khảo, SQLite tại máy, kiểm thử và cấu hình Supabase không đưa lên website.

Sau khi đăng nhập tài khoản Vercel:

```sh
npx vercel login
npx vercel --prod
```

Khi nhập repository trên dashboard, dùng thư mục gốc repository và cấu hình trong `vercel.json`. Sau triển khai, kiểm tra 10 trang, tài nguyên ảnh/JS và các form dùng Supabase qua URL production trước khi dùng link nộp bài.

## Kiểm thử

```sh
npm ci
npm test
```

Kiểm tra các trang, tài nguyên, carousel, thông báo và luồng đăng ký, đăng nhập, đăng xuất với Supabase Auth mô phỏng. Kiểm thử DOM không đánh giá layout CSS hoặc vẽ bản đồ. Kiểm tra trigger hồ sơ và quyền bình luận trên Supabase bằng `supabase db query --remote --file test/member-policies.sql --yes`; dữ liệu kiểm tra được hoàn tác. Thư viện trong `test/fixtures` chỉ dùng cho kiểm thử.

Tham chiếu: https://web1-project.ttbhanh.com/ và https://github.com/ttbhanh/web1-project-resources. Giữ thông tin license có trong thư viện đi kèm.
