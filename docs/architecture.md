# Kiến trúc ứng dụng

## Trạng thái chuyển đổi

Ứng dụng ban đầu là PWA JavaScript thuần, dùng Firebase Auth/Realtime Database và LocalStorage. Firebase auth/sync đã được tháo khỏi giao diện; đăng nhập mới dùng Supabase Auth. Giao dịch hiện được lưu LocalStorage theo Supabase user ID và không đọc dữ liệu cũ không định danh; đồng bộ cloud và outbox vẫn là bước triển khai tiếp theo.

## Đích kiến trúc

- **Presentation:** giao diện responsive PWA; form giao dịch ưu tiên nhập nhanh và có nhãn accessibility.
- **Domain:** quy tắc giao dịch, số tiền `bigint` theo minor units, ngân sách và xung đột; không phụ thuộc giao diện hay SDK backend.
- **Data:** IndexedDB cho dữ liệu cục bộ và outbox; adapter Supabase cho Auth, PostgreSQL, Realtime và delta sync.
- **Backend:** PostgreSQL với migration có version, RLS cho từng user; không dùng khóa `service_role` ở trình duyệt.
- **Tests:** unit test domain và integration test cho hàng đợi/đồng bộ; CI chạy build và test.

## Cấu trúc dự kiến

```text
src/
  app/
  features/
    auth/
    transactions/
    wallets/
    budgets/
    reports/
    sync/
  shared/
    db/
    money.ts
    ui/
supabase/
  migrations/
tests/
docs/
```

## Quyết định và giới hạn

- Giao dịch lưu thời điểm UTC; hiển thị theo múi giờ thiết bị.
- VND và các tiền tệ khác lưu số nguyên `bigint`; API PostgreSQL `bigint` được truyền dưới dạng chuỗi để tránh mất chính xác trong JSON.
- Tỷ giá cần lưu cùng giao dịch chuyển đổi để lịch sử không đổi khi tỷ giá thị trường đổi.
- PWA chỉ đồng bộ nền khi trình duyệt cho phép; ứng dụng phải retry lúc online, focus hoặc mở lại. Không hứa đồng bộ khi iOS đã đóng ứng dụng.
- Widget màn hình chính, sinh trắc học native và push đáng tin cậy cần ứng dụng native hoặc lớp native riêng.
