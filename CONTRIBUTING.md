# Hướng dẫn Đóng góp (Contributing Guide)

Cảm ơn bạn đã đóng góp cho dự án mã nguồn mở **Phòng thí nghiệm hóa chất mô phỏng (ChemSafetyLab)**! Vì đây là nền tảng phục vụ học tập và an toàn hóa chất công nghiệp, mọi Pull Request cập nhật dữ liệu hóa chất phải tuân thủ quy trình kiểm chứng nghiêm ngặt.

## 1. Nguyên tắc An toàn & Chất lượng Dữ liệu Bắt buộc

1. **Không bịa số liệu**: Mọi hằng số vật lý (khối lượng riêng, điểm sôi, điểm chớp cháy, LEL/UEL), phân loại GHS và ngưỡng TWA/STEL phải đối chiếu từ nguồn chính thống:
   - **PubChem (NIH)** / **GESTIS Substance Database (IFA)** / **NIOSH Pocket Guide** / **ILO-WHO ICSC**
   - **SDS chính hãng** (Merck / Sigma-Aldrich, Thermo Fisher...)
   - Thông số nào phụ thuộc quy cách nhà cung cấp phải ghi rõ: `"Cần kiểm tra theo SDS của nhà cung cấp"` (kèm bản dịch EN/ZH).
2. **Đầy đủ 3 ngôn ngữ (`vi`, `en`, `zh`)**:
   - Tên tiếng Trung bắt buộc đối chiếu tiêu chuẩn quốc gia **GB 12268** hoặc chuỗi **GB 30000**, ghi đầy đủ chữ Hán giản thể + Pinyin có dấu thanh điệu.
3. **Tuân thủ Khóa cứng An toàn**:
   - Quy trình điều chế công nghiệp (Mục 6) **chỉ viết ở mức sơ đồ khối giáo trình đại cương** (nguyên liệu, phương trình tổng quát, tên công đoạn, ý nghĩa kinh tế). **Cấm** đưa nhiệt độ, áp suất, công thức xúc tác chi tiết hoặc hướng dẫn tự điều chế quy mô nhỏ.
   - Cảnh báo tương kỵ (Mục 10 & Ma trận tương kỵ) chỉ nêu nguy cơ để phòng tránh/cách ly kho, **cấm** viết thành hướng dẫn tạo khí độc hay hỗn hợp nổ.
   - Các chất thuộc **Nhóm B** chỉ cập nhật ở `src/data/chemicals/group-b.json` (schema `.strict()` không cho phép trường pha chế hay điều chế).
4. **Pháp lý Việt Nam**: Đối chiếu **Luật Hóa chất số 69/2025/QH15** và các **Nghị định 24/2026/NĐ-CP, 25/2026/NĐ-CP, 26/2026/NĐ-CP**, ghi rõ ngày kiểm tra `legalVerifiedAt`.

## 2. Kiểm tra Tự động trước khi gửi Pull Request

Chạy đầy đủ các lệnh sau tại thư mục gốc dự án và đảm bảo pass 100%:

```bash
npm run typecheck
npm run validate:data
npm run test
npm run build
```
