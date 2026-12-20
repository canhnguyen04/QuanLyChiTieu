# ERD cơ sở dữ liệu

```mermaid
erDiagram
  AUTH_USERS ||--o{ WALLETS : owns
  AUTH_USERS ||--o{ CATEGORIES : owns
  AUTH_USERS ||--o{ TRANSACTIONS : owns
  AUTH_USERS ||--o{ TRANSACTION_HISTORY : changes
  AUTH_USERS ||--o{ SYNC_CHANGES : receives
  AUTH_USERS ||--o{ QUICK_NOTES : owns
  WALLETS ||--o{ TRANSACTIONS : source
  WALLETS ||--o{ TRANSACTIONS : destination
  CATEGORIES ||--o{ TRANSACTIONS : classifies
  CATEGORIES ||--o{ CATEGORIES : parent_of
  TRANSACTIONS ||--o{ TRANSACTION_HISTORY : versions
```

## Bảng

- `wallets`: loại ví, tiền tệ, số dư đầu kỳ và trạng thái xóa mềm.
- `categories`: danh mục thu/chi và cây danh mục con.
- `transactions`: thu, chi hoặc chuyển ví; tiền lưu theo minor units. Giao dịch chuyển ví giữ số tiền/tiền tệ ở cả hai đầu và `transfer_group_id`.
- `transaction_history`: snapshot phiên bản cũ trước khi cập nhật giao dịch.
- `sync_changes`: sequence tăng dần dùng làm cursor delta theo user.
- `quick_notes`: mẫu nhập nhanh thu/chi, được đồng bộ như các bản ghi người dùng khác.

Mọi bảng dữ liệu người dùng đều có `user_id` và RLS. Các bản ghi có thể chỉnh sửa/xóa mềm (`wallets`, `categories`, `transactions`, `quick_notes`) có `deleted_at`; bảng lịch sử và cursor là metadata. Migration kế tiếp sẽ bổ sung tags, budgets, goals, debts, recurrence và thiết bị khi các feature tương ứng được triển khai.
