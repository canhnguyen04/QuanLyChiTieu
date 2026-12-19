# Thiết kế đồng bộ offline-first

## Luồng ghi và nhận

1. Client tạo UUID v7, kiểm tra dữ liệu và ghi bản ghi cùng mutation vào IndexedDB/outbox trong một transaction.
2. UI cập nhật ngay từ IndexedDB; trạng thái hiển thị là đang chờ đồng bộ.
3. Sync worker gửi mutation theo thứ tự, retry với exponential backoff và dùng ID bản ghi làm khóa idempotency.
4. PostgreSQL áp dụng RLS, tăng `version`, ghi change sequence và tombstone; client không có quyền xóa vật lý.
5. Client lấy các `sync_changes.sequence` lớn hơn cursor đã lưu, tải bản ghi tương ứng, cập nhật IndexedDB/cursor và trạng thái đồng bộ.
6. Supabase Realtime chỉ đánh thức bước lấy delta; bản delta vẫn là nguồn phục hồi đáng tin cậy nếu thiết bị mất kết nối.

## Xung đột

Phiên bản đầu chọn last-write-wins theo bản ghi với version do server tăng. Snapshot trước cập nhật được lưu trong `transaction_history` để người dùng có thể xem/khôi phục. Timestamp client có thể lệch đồng hồ; vì vậy không dùng thời gian thiết bị làm thứ tự đồng bộ duy nhất. Xóa mềm là một cập nhật có version, không bị ghi đè bởi bản ghi cũ đến muộn.

## Hạn chế và bảo đảm

- Outbox có retry khi mở app, online hoặc tab hoạt động; browser/PWA không bảo đảm tiến trình nền chạy khi app đã đóng.
- Realtime là tín hiệu nhanh, không thay thế cursor delta.
- UUID ổn định và upsert idempotent giúp retry không tạo bản sao.
- `bigint` từ PostgreSQL được serialize thành chuỗi; không chuyển qua JavaScript `number`.
- Trạng thái “đã đồng bộ” chỉ hiện khi server xác nhận mutation và client đã lưu cursor mới.
