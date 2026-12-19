# Quản Lý Chi Tiêu

Ứng dụng hiện tại vẫn chạy như PWA tĩnh. Nền tảng TypeScript/Vite, test cho logic tiền và migration Supabase đang được bổ sung từng bước; giao diện cũ được giữ lại trong giai đoạn chuyển đổi.

## Chạy ứng dụng

Yêu cầu Node.js 22 trở lên:

```bash
npm ci
npm run dev
```

## Kiểm tra

```bash
npm test
npm run build
```

## Cơ sở dữ liệu

Các migration PostgreSQL nằm trong [`supabase/migrations/`](./supabase/migrations/). Áp dụng bằng Supabase CLI sau khi liên kết project:

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Không đưa `service_role` key vào client hoặc commit file `.env`. Xem [kiến trúc](./docs/architecture.md), [ERD](./docs/erd.md) và [luồng đồng bộ](./docs/sync.md).
