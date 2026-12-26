## Mô tả thay đổi (Summary)
- [ ] Thêm / mở rộng dữ liệu hóa chất Nhóm A
- [ ] Cập nhật hồ sơ pháp lý / Nhóm B
- [ ] Cải tiến giao diện / tính năng mô phỏng

## Checklist Kiểm chứng An toàn Hóa chất
- [ ] Đã đối chiếu số liệu từ PubChem / GESTIS / NIOSH / SDS nhà sản xuất và ghi đầy đủ vào mảng `nguon`.
- [ ] Đã kiểm tra tên tiếng Trung theo chuẩn GB + Pinyin có dấu.
- [ ] Không chứa thông số vận hành chi tiết, hướng dẫn tự điều chế hoặc công thức tạo khí độc/chất nổ.
- [ ] Đã chạy pass `npm run validate:data`, `npm run test` và `npm run build`.
