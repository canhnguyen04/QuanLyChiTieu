# Quản Lý Chi Tiêu

Ứng dụng chạy dưới dạng PWA responsive, dùng Supabase Auth cho tài khoản mới và giữ giao dịch theo từng tài khoản trên thiết bị. Dữ liệu cũ không được tự động nạp; đồng bộ dữ liệu giao dịch lên cloud đang được triển khai ở giai đoạn tiếp theo.

## Chạy ứng dụng

Yêu cầu Node.js 22 trở lên:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` trong `.env.local` bằng Project URL và publishable/anon key của Supabase. Bật Email/Password trong Supabase Authentication. File `.env.local` không được commit. Xem [hướng dẫn Supabase và GitHub Pages](./HUONG-DAN-SUPABASE.md) để cấu hình chi tiết.

## Kiểm tra

```bash
npm test
npm run build
```

## Cơ sở dữ liệu

Các migration PostgreSQL nằm trong [`supabase/migrations/`](./supabase/migrations/). Áp dụng bằng Supabase CLI sau khi liên kết project:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Không đưa `service_role` key vào client hoặc commit file `.env`. Xem [kiến trúc](./docs/architecture.md), [ERD](./docs/erd.md) và [luồng đồng bộ](./docs/sync.md).
