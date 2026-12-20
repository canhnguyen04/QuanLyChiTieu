# Cấu hình Supabase và GitHub Pages cho tài khoản mới

## 1. Tạo project

1. Tạo một project mới trong Supabase Dashboard.
2. Trong **Authentication → Providers**, bật **Email**.
3. Trong **Authentication → URL Configuration**, đặt:
   - Site URL: URL ứng dụng đang chạy.
   - Redirect URLs: thêm `http://localhost:5173/**` và `https://canhnguyen04.github.io/QuanLyChiTieu/**`.
4. Trong **Authentication → Providers → Email**, bật Email. Nếu bật xác nhận email, xác nhận link gửi đến hộp thư trước khi đăng nhập.
5. Trong **Project Settings → API**, lấy **Project URL** và **Publishable key** (hoặc legacy **anon key**).

Không sử dụng `service_role` key trong frontend. Project URL và publishable/anon key được phép dùng trong ứng dụng client; mật khẩu tài khoản không lưu trong source code.

## 2. Cấu hình ứng dụng

```bash
npm ci
cp .env.example .env.local
```

Điền các giá trị vào `.env.local` để chạy trên máy:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

Khởi động lại Vite sau khi đổi biến môi trường:

```bash
npm run dev
```

`.env.local` đã được Git ignore. Không gửi file này cho người khác hoặc commit lên repository.

## 3. Cấu hình GitHub Actions cho GitHub Pages

Repository đã có workflow [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml), chạy test, build Vite với cấu hình Supabase và deploy thư mục `dist/` mỗi khi push lên `main`.

1. Mở GitHub repository **canhnguyen04/QuanLyChiTieu → Settings → Secrets and variables → Actions → Variables**.
2. Tạo repository variable `SUPABASE_URL`, giá trị là Project URL, ví dụ `https://abcdefghijkl.supabase.co`.
3. Tạo repository variable `SUPABASE_ANON_KEY`, giá trị là publishable key (hoặc legacy anon key).
   - Đây là thông tin public cần có trong ứng dụng frontend sau build; **không** nhập `service_role` key.
   - Không cần tạo GitHub secret cho publishable/anon key.
4. Mở **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
5. Commit và push thay đổi lên `main`; theo dõi workflow trong tab **Actions**. Khi build hoàn tất, mở `https://canhnguyen04.github.io/QuanLyChiTieu/`.

Nếu muốn cấu hình trên tài khoản của bạn trước khi commit workflow:

```bash
git add .
git commit -m "Configure Supabase and GitHub Pages deployment"
git push origin main
```

Sau khi cập nhật GitHub Variables, chạy lại workflow bằng **Actions → Build and deploy to GitHub Pages → Run workflow** hoặc push commit mới, vì biến được chèn tại thời điểm build.

## 4. Tạo bảng có Row Level Security

Áp dụng migration cho đúng project:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Migration tạo bảng ví, danh mục, giao dịch, lịch sử, cursor đồng bộ và ghi chú nhanh, với policy RLS giới hạn dữ liệu theo `auth.uid()`.

## 5. Đăng ký tài khoản trong app

Chọn **Đăng Ký**, nhập email và mật khẩu ít nhất 8 ký tự. Nếu Supabase yêu cầu xác nhận email, mở email xác nhận rồi đăng nhập lại. Tài khoản được tạo mới; dữ liệu Firebase/LocalStorage cũ không được nhập.

## Trạng thái hiện tại

- Đã có đăng ký, đăng nhập, duy trì session và đăng xuất bằng Supabase Auth.
- Giao dịch mới được lưu local theo Supabase user ID để các tài khoản trên cùng trình duyệt không dùng chung dữ liệu.
- Đồng bộ Postgres, outbox/offline sync và việc ghi giao dịch lên cloud chưa được bật ở bước này. Giao diện thông báo rõ dữ liệu hiện chỉ ở thiết bị.
- Email confirmation/MFA phụ thuộc cấu hình Supabase; flow TOTP chưa được thêm vào UI.
- Mỗi lần deploy, Project URL và publishable/anon key xuất hiện trong bundle frontend như mọi cấu hình Supabase client-side; quyền truy cập dữ liệu phải được bảo vệ bằng RLS, không phải giấu anon key.
