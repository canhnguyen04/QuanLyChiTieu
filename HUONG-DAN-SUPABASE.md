# Cấu hình Supabase cho tài khoản mới

## 1. Tạo project

1. Tạo một project mới trong Supabase Dashboard.
2. Trong **Authentication → Providers**, bật **Email**.
3. Nếu bật xác nhận email, cấu hình **Authentication → URL Configuration**:
   - Site URL: URL ứng dụng đang chạy.
   - Redirect URLs: thêm URL local và URL deploy, ví dụ `http://localhost:5173/**` và `https://USERNAME.github.io/REPOSITORY/`.
4. Trong **Project Settings → API**, lấy Project URL và publishable key (hoặc anon key).

Không sử dụng `service_role` key trong frontend. Project URL và publishable/anon key được phép dùng trong ứng dụng client; mật khẩu tài khoản không lưu trong source code.

## 2. Cấu hình ứng dụng

```bash
npm ci
cp .env.example .env.local
```

Điền các giá trị vào `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

Khởi động lại Vite sau khi đổi biến môi trường:

```bash
npm run dev
```

`.env.local` đã được Git ignore. Không gửi file này cho người khác hoặc commit lên repository.

## 3. Tạo bảng có Row Level Security

Áp dụng migration cho đúng project:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Migration tạo bảng ví, danh mục, giao dịch, lịch sử, cursor đồng bộ và ghi chú nhanh, với policy RLS giới hạn dữ liệu theo `auth.uid()`.

## 4. Đăng ký tài khoản trong app

Chọn **Đăng Ký**, nhập email và mật khẩu ít nhất 8 ký tự. Nếu Supabase yêu cầu xác nhận email, mở email xác nhận rồi đăng nhập lại. Tài khoản được tạo mới; dữ liệu Firebase/LocalStorage cũ không được nhập.

## Trạng thái hiện tại

- Đã có đăng ký, đăng nhập, duy trì session và đăng xuất bằng Supabase Auth.
- Giao dịch mới được lưu local theo Supabase user ID để các tài khoản trên cùng trình duyệt không dùng chung dữ liệu.
- Đồng bộ Postgres, outbox/offline sync và việc ghi giao dịch lên cloud chưa được bật ở bước này. Giao diện thông báo rõ dữ liệu hiện chỉ ở thiết bị.
- Email confirmation/MFA phụ thuộc cấu hình Supabase; flow TOTP chưa được thêm vào UI.
