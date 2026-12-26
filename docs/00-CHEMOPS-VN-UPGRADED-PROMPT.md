# ChemOps VN — Enterprise B2B Chemical Safety, Customs & EHS Compliance Platform (Upgraded Specification Prompt)

> **Tài liệu này là phiên bản nâng cấp chuẩn doanh nghiệp (Enterprise-Grade Master Specification)** cho nền tảng B2B **ChemOps VN**, được thiết kế chuyên biệt cho các nhà máy sản xuất, kho ngoại quan/kho hóa chất và doanh nghiệp nhập khẩu hóa chất tại Việt Nam (trọng tâm hành lang công nghiệp **Đồng Nai**: KCN Biên Hòa 2, KCN Amata, KCN Long Thành, KCN Nhơn Trạch 1–6; luồng nhập khẩu từ **Trung Quốc** qua cụm cảng **Cát Lái** và **Cái Mép – Thị Vải**).

---

## 1. Bối cảnh Vận hành & Khung Pháp lý Áp dụng (Operational & Regulatory Baseline)

### 1.1. Bối cảnh Chuỗi cung ứng Công nghiệp
- **Địa bàn trọng tâm:** Các khu công nghiệp tỉnh Đồng Nai (KCN Biên Hòa 2, Amata, Long Thành, Nhơn Trạch) với mật độ cao các ngành xi mạ, điện tử, dệt nhuộm, cao su, xử lý nước thải và pha chế công nghiệp.
- **Luồng nhập khẩu cốt lõi:** Nhập khẩu hóa chất công nghiệp nguyên liệu (Chương 28 — Hóa chất vô cơ; Chương 29 — Hóa chất hữu cơ theo Biểu thuế Xuất nhập khẩu Việt Nam) từ nhà cung cấp Trung Quốc qua cảng **Cát Lái (TP.HCM)** và cảng nước sâu **Cái Mép – Thị Vải (Bà Rịa – Vũng Tàu)**, áp dụng chứng nhận xuất xứ **C/O Form E (ACFTA — ASEAN–China Free Trade Area)** và khai báo **Cơ chế một cửa quốc gia (NSW — National Single Window)**.
- **Nguyên tắc dữ liệu chuẩn hóa:** Toàn bộ danh mục hóa chất hỗ trợ đa ngôn ngữ **Việt – Anh – Trung (VI/EN/ZH)**; tên tiếng Trung bắt buộc tuân thủ tiêu chuẩn **GB 12268 / GB 30000** (Hán tự giản thể + Bính âm có dấu). Mọi thông số phụ thuộc lô hàng/nhà cung cấp (ví dụ tạp chất vết, độ nhớt thương mại, điểm chớp cháy thực tế của hỗn hợp) phải ghi rõ: *"Cần kiểm tra theo SDS của nhà cung cấp" / "Verify per supplier SDS" / "请以供应商SDS为准"*.

### 1.2. Khung Pháp lý & Quy chuẩn Bắt buộc
Hệ thống thiết kế quy tắc kiểm tra tự động (Compliance Rule Engine) và kho tri thức RAG dựa trên:
1. **Luật Hóa chất số 69/2025/QH15** (khung quản lý vòng đời hóa chất, phân loại hóa chất sản xuất/kinh doanh có điều kiện, hóa chất hạn chế, hóa chất cấm, kế hoạch/biện pháp phòng ngừa ứng phó sự cố hóa chất, an toàn tồn trữ và vận chuyển).
2. **Nghị định 24/2026/NĐ-CP, Nghị định 25/2026/NĐ-CP, Nghị định 26/2026/NĐ-CP** (các văn bản hướng dẫn chi tiết thi hành Luật Hóa chất 69/2025/QH15 về điều kiện sản xuất kinh doanh, danh mục hóa chất kiểm soát, khai báo hóa chất nhập khẩu qua NSW, khoảng cách an toàn, đào tạo an toàn hóa chất và báo cáo định kỳ).
3. **QCVN 02:2019/BYT** (Quy chuẩn kỹ thuật quốc gia về bụi — giá trị giới hạn tiếp xúc cho phép tại nơi làm việc) và **QCVN 03:2019/BYT** (Giá trị giới hạn tiếp xúc cho phép đối với 50 yếu tố hóa học tại nơi làm việc).
4. **QCVN 40:2021/BTNMT** (Quy chuẩn kỹ thuật quốc gia về nước thải công nghiệp — phục vụ kiểm soát thu gom/xử lý nước rửa tràn đổ và phòng lab QC).
5. **GHS (Globally Harmonized System)** & **TCVN 5507:2002** (An toàn trong sản xuất, kinh doanh, sử dụng, bảo quản và vận chuyển hóa chất nguy hiểm — bổ trợ tham chiếu kỹ thuật song song với quy định hiện hành).

---

## 2. Kiến trúc Công nghệ Chuẩn Doanh nghiệp (Enterprise Tech Stack)

Không chấp nhận kiến trúc nguyên khối lỏng lẻo hay tính toán bằng LLM. Hệ thống bắt buộc sử dụng ngăn xếp sau:

| Tầng Kiến trúc | Công nghệ Bắt buộc | Yêu cầu Kỹ thuật & Bảo mật |
| :--- | :--- | :--- |
| **Frontend (Client UI)** | **React 19 + TypeScript (Strict)**, Vite, Tailwind CSS, `react-i18next` (VI/EN/ZH), `zod` | Tách biệt rõ UI theo 6 vai trò RBAC; xác thực phiên TLS 1.3; hiển thị nhãn GHS chuẩn SVG; tích hợp bộ mô phỏng pha loãng xác định (`calculateDilution`) và trình kiểm tra tương kỵ từ lõi `chem-safety-lab`. |
| **Backend API** | **Node.js (v22 LTS) + TypeScript** theo **Clean Architecture** (**NestJS** hoặc **Fastify** modular) | Tách 4 lớp: `Transport/Guards` → `Application Use-Cases` → `Domain & Deterministic Engines` → `Infrastructure Repositories`. Mọi endpoint đều kiểm tra JWT Tenant Claim, RBAC Policy, Input Schema (`zod`), và ghi Audit Log. |
| **Database Core** | **PostgreSQL 16** | Bật **Row-Level Security (`RLS`)** cho tất cả bảng nghiệp vụ đa khách hàng (`FORCE ROW LEVEL SECURITY`, biến phiên `SET LOCAL app.current_tenant_id`). |
| **Field Encryption** | **`pgcrypto`** + KMS Envelope Encryption (**AES-256-GCM**) | Mã hóa cấp trường đối với thông tin định danh cá nhân (PII), secret TOTP, webhook signing secret, thông tin tài khoản đại lý hải quan/NSW. |
| **Immutable Audit Log** | **PostgreSQL Append-Only Hash-Chained `audit_logs` Trigger** | Trigger `BEFORE UPDATE OR DELETE` chặn tuyệt đối chỉnh sửa/xóa (`RAISE EXCEPTION`). Trigger `BEFORE INSERT` tự động tính `record_hash = SHA-256(prev_hash \|\| canonical_payload)` theo chuỗi từng tenant. |
| **Grounded RAG Store** | **`pgvector`** (Index HNSW) | Lưu embedding văn bản luật (69/2025/QH15, NĐ 24–26/2026, QCVN) và các mục **SDS 16 phần đã phê duyệt**; truy vấn luôn lọc cứng theo `tenant_id`, `status = 'APPROVED'`, `effective_date`. |
| **Async & Caching** | **Redis** + BullMQ (hoặc Outbox Worker) | Lưu bộ đếm **Multi-turn Accumulator** (cửa sổ trượt cho lớp Pre-LLM), hàng đợi gửi Webhook có chữ ký **HMAC-SHA256**, và job cảnh báo hạn giấy phép. |

---

## 3. Phân quyền RBAC 6 Vai trò & Kiểm soát Truy cập (Access Control Baseline)

Hệ thống áp dụng mô hình **Deny-by-Default RBAC** kết hợp cô lập đa khách hàng (**Multi-Tenant Isolation**):

1. **`ADMIN` (Quản trị Hệ thống Doanh nghiệp):** Quản lý người dùng trong tenant, cấu hình kho/chi nhánh KCN, cấu hình webhook, xem cảnh báo an ninh AI, không tự ý ký thay kết quả chuyên môn QC nếu không có vai trò kiểm định.
2. **`EHS` (Kỹ sư An toàn – Sức khỏe – Môi trường):** Phê duyệt SDS, quản lý ma trận tương kỵ kho, phê duyệt giấy phép/kế hoạch ứng phó sự cố, thẩm định và mở khóa các bản nháp AI (`PENDING_APPROVAL`), tiếp nhận cảnh báo vi phạm chính sách AI.
3. **`WAREHOUSE` (Quản lý & Thủ kho Hóa chất):** Nhập/xuất lô hàng (`inventory_lots`), kiểm tra gán vùng lưu trữ (`warehouse_zones`) chống tương kỵ, xuất kho theo nguyên tắc FEFO/FIFO, ghi nhận kiểm kê thực tế.
4. **`QC` (Kiểm soát Chất lượng & Phòng Thí nghiệm):** Tạo SOP pha loãng chuẩn nồng độ thông qua công cụ xác định (`calculateDilution`), tạo và thực thi `qc_work_orders`, ký **Chữ ký điện tử SHA-256** xác nhận kết quả đo thực tế.
5. **`PROCUREMENT` (Mua hàng & Xuất nhập khẩu):** Quản lý danh mục nhà cung cấp Trung Quốc/nội địa, theo dõi lô hàng nhập khẩu (`import_shipments`), kiểm tra C/O Form E, tờ khai NSW Chương 28/29 tại cảng Cát Lái / Cái Mép.
6. **`AUDITOR` (Kiểm toán viên / Thanh tra Nội bộ / Cơ quan Kiểm tra):** **TUYỆT ĐỐI CHỈ ĐỌC (`Strictly Read-Only`)** — chỉ được phép `Read` và `Export` báo cáo tuân thủ, hồ sơ truy xuất và kết quả kiểm chứng `audit_logs` trên phạm vi được cấp; **0 quyền** tạo, sửa, xóa, phê duyệt hoặc kích hoạt thay đổi dữ liệu ở mọi module.

### Kiểm soát Xác thực & Bước nâng cao (Authentication & Step-up 2FA)
- **TOTP 2FA (RFC 6238):** Bắt buộc kích hoạt 2FA cho tất cả tài khoản doanh nghiệp (`ADMIN`, `EHS`, `QC`, `WAREHOUSE`, `PROCUREMENT`, `AUDITOR`).
- **Step-up 2FA:** Bắt buộc xác thực lại mã TOTP trong vòng 300 giây trước khi thực hiện các hành động trọng yếu:
  - Ký điện tử `qc_work_orders` (Module 5).
  - Phê duyệt mở khóa tài liệu/SOP trạng thái `PENDING_APPROVAL` do AI hỗ trợ tạo.
  - Phê duyệt ngoại lệ lưu trữ hoặc đóng/duyệt báo cáo sự cố hóa chất cấp độ nghiêm trọng.
  - Thay đổi cấu hình khóa Webhook hoặc phân quyền RBAC.
- **Bảo mật đường truyền & lưu trữ:** **TLS 1.3** bắt buộc cho mọi kết nối ngoại vi và nội bộ (HSTS enabled); **AES-256-GCM** cho dữ liệu lưu trữ (at rest).

---

## 4. Đặc tả Chi tiết 7 Phân hệ Nghiệp vụ (Core Domain Modules 1–7)

### Module 1: Chemical Master & Multilingual SDS/GHS Registry (Quản lý Danh mục Hóa chất & SDS 16 Mục)
- **Mục tiêu:** Xây dựng nguồn sự thật duy nhất (`chemical_masters`, `sds_versions`) cho mọi hóa chất lưu thông tại nhà máy.
- **Chức năng cốt lõi:**
  - Định danh chuẩn hóa: Số **CAS**, Số **UN**, **HS Code** (Chương 28/29), nhóm quản lý theo **Luật Hóa chất 69/2025/QH15** và **NĐ 24–26/2026/NĐ-CP** (Thông thường / Sản xuất kinh doanh có điều kiện / Hạn chế / Cấm / Tiền chất công nghiệp).
  - Tên đa ngôn ngữ chuẩn xác: Tiếng Việt (theo quy chuẩn hóa chất VN), Tiếng Anh (IUPAC/Thương mại), Tiếng Trung (Hán tự giản thể + Pinyin chuẩn GB 12268 / GB 30000).
  - Quản lý phiên bản **SDS 16 mục** theo chuẩn GHS (Pictograms GHS01–GHS09, Signal Word, H-statements, P-statements, giới hạn tiếp xúc nghề nghiệp đối chiếu **QCVN 03:2019/BYT**).
  - Quy trình phát hành SDS: `DRAFT` → `EHS_REVIEW` → `APPROVED` / `SUPERSEDED`. Chỉ SDS `APPROVED` mới được đưa vào kho tri thức RAG.

### Module 2: Import Compliance, NSW & Customs Clearance (Quản lý Nhập khẩu, Cảng Cát Lái/Cái Mép & Khai báo NSW)
- **Mục tiêu:** Ngăn chặn rủi ro ách tắc container tại cảng **Cát Lái** hoặc **Cái Mép – Thị Vải** do thiếu giấy phép hoặc sai lệch hồ sơ Chương 28/29.
- **Chức năng cốt lõi:**
  - Quản lý hồ sơ lô nhập (`import_shipments`): Nhà cung cấp Trung Quốc, Cảng xuất (Shenzhen/Ningbo/Shanghai/Qingdao), Cảng nhập (`CAT_LAI` / `CAI_MEP`), Số Vận đơn (B/L), Tờ khai hải quan, Số **C/O Form E (ACFTA)** kiểm tra khớp mô tả hàng hóa & HS Code Chương 28/29.
  - **Pre-Clearance Compliance Gate (Chốt chặn trước thông quan):** Trước khi lô hàng chuyển trạng thái sang `READY_FOR_NSW`, hệ thống tự động đối chiếu hóa chất trong lô với `tenant_licenses` còn hiệu lực và hạn mức khối lượng cho phép. Nếu thiếu giấy phép kinh doanh/hạn ngạch hoặc giấy phép hết hạn → chặn với mã lỗi **`409 MISSING_LICENSE`** và gửi cảnh báo cho `PROCUREMENT` + `EHS`.
  - Lưu trữ bằng chứng **Khai báo hóa chất qua Cơ chế một cửa quốc gia (NSW)** theo **Luật 69/2025/QH15** và **NĐ 24–26/2026/NĐ-CP** (Mã hồ sơ NSW, ngày xác nhận, khối lượng khai báo, SDS đính kèm).

### Module 3: Smart Warehouse, Segregation & Incompatibility Guard (Kho Thông minh KCN Đồng Nai & Chống Tương kỵ)
- **Mục tiêu:** Quản lý tồn kho theo từng KCN (Biên Hòa 2, Amata, Long Thành, Nhơn Trạch) và loại bỏ nguy cơ cháy nổ, sinh khí độc do xếp chung hóa chất tương kỵ.
- **Chức năng cốt lõi:**
  - Phân cấp cấu trúc kho (`warehouse_zones`): Nhà máy/KCN → Kho → Khu vực (`zone_code`) → Ô/Kệ (`rack/bay`), gắn nhãn nhóm tương kỵ (VD: Acid mạnh, Bazơ mạnh, Chất oxy hóa, Dung môi dễ cháy, Chất phản ứng với nước) và giới hạn tải trọng/điều kiện thông gió, chống tràn (bồn chứa thứ cấp/dyke).
  - **Deterministic Incompatibility Gate:** Khi `WAREHOUSE` nhập kho hoặc chuyển vị trí `inventory_lots`, hệ thống chạy ma trận tương kỵ xác định (kế thừa logic từ `incompatibility-matrix.json` và `assertNoMultiChemicalMixing`). Nếu phát hiện hóa chất mới xung đột với hóa chất đang tồn trong cùng `warehouse_zone` hoặc vùng liền kề không có tường ngăn cháy đạt chuẩn → **từ chối giao dịch ngay lập tức với mã `409 INCOMPATIBLE_ADJACENT_STORAGE`**, trả về cặp chất xung đột và mức độ nguy hiểm (chỉ cảnh báo hậu quả như tỏa nhiệt mạnh/nguy cơ cháy nổ/sinh khí độc — tuyệt đối không hiển thị tỷ lệ hay công thức phối trộn).
  - Theo dõi **FEFO/FIFO**, cảnh báo hạn sử dụng bao bì/hóa chất, đối chiếu ngưỡng tồn trữ cần lập Kế hoạch vs. Biện pháp phòng ngừa ứng phó sự cố theo Luật 69/2025/QH15.

### Module 4: License, Quota & Regulatory Deadline Tracker (Theo dõi Giấy phép, Hạn ngạch & Chứng chỉ)
- **Mục tiêu:** Đảm bảo không có giấy phép hoặc chứng chỉ an toàn nào quá hạn âm thầm.
- **Chức năng cốt lõi:**
  - Quản lý `tenant_licenses`: Giấy chứng nhận đủ điều kiện sản xuất/kinh doanh hóa chất có điều kiện, Giấy phép hóa chất hạn chế, Giấy xác nhận khai báo NSW, Chứng nhận thẩm duyệt PCCC kho hóa chất, Chứng chỉ huấn luyện an toàn hóa chất (nhóm 1, 2, 3 theo NĐ hướng dẫn Luật 69/2025/QH15).
  - Theo dõi **hạn ngạch nhập khẩu/sử dụng (Quota Ledger)**: Tự động trừ hạn ngạch khi lô `import_shipments` được xác nhận hoặc xuất kho sản xuất.
  - Hệ thống nhắc việc đa tầng tự động tại các mốc **90 / 60 / 30 / 7 ngày** trước ngày hết hạn qua giao diện, email nội bộ và Webhook (`license.expiring_soon`).

### Module 5: QC Dilution SOP & Electronic Work Order (Pha loãng Chuẩn QC & Phiếu Công việc Ký số)
- **Mục tiêu:** Chuẩn hóa thao tác pha loãng dung dịch chuẩn phòng lab/xưởng và khóa chặt bằng thuật toán xác định + chữ ký điện tử.
- **Chức năng cốt lõi:**
  - **Deterministic Chemistry Integration:** Mọi tính toán nồng độ (`mol/L` hoặc `% w/w`), khối lượng/thể tích chất gốc và nước cất, hiệu ứng co thể tích, ước tính nhiệt hòa tan ($\Delta T$) và yêu cầu bể làm mát (`requiresIceBath`), thứ tự rót an toàn (`acid_to_water` / `alkali_to_water` chống bắn tóe) **bắt buộc** gọi hàm xác định `calculateDilution` từ `src/lib/chemistry/dilution.ts` (đã qua kiểm chứng `assertDilutionAllowed` và `checkPourOrderSafety`).
  - **Chặn tuyệt đối Nhóm kiểm soát cao (Group B):** Từ chối ngay ở tầng domain (`GROUP_B_PROHIBITED`) đối với các chất thuộc danh mục cấm/tiền chất/CWC hoặc chất không hỗ trợ pha loãng nước.
  - **Quy trình `qc_work_orders`:** Tạo SOP chuẩn (`qc_dilution_sops`) → Phát hành Phiếu công việc theo lô (`lot_id`) → Kỹ thuật viên QC nhập kết quả đo thực tế (pH, tỷ trọng, chuẩn độ) → Thực hiện **Step-up 2FA** và ký **Chữ ký điện tử SHA-256** (`SHA-256(workOrderId + lotId + formula + measuredResult + signerId + timestamp)`).

### Module 6: Incident Response, Spill Containment & PPE Readiness (Ứng phó Sự cố, Thu gom Tràn đổ & PPE)
- **Mục tiêu:** Rút ngắn thời gian phản ứng khi có rò rỉ, tràn đổ hoặc phơi nhiễm tại KCN Đồng Nai.
- **Chức năng cốt lõi:**
  - Ghi nhận sự cố (`safety_incidents`): Địa điểm KCN/Zone, hóa chất liên quan, ước lượng lượng tràn đổ, nhân sự phơi nhiễm, phân loại mức độ (`MINOR`, `MODERATE`, `MAJOR`, `CATASTROPHIC`).
  - Truy xuất tức thì **Thẻ Ứng phó Khẩn cấp tại chỗ** lấy từ SDS đã duyệt (Mục 4 Sơ cứu, Mục 5 Chữa cháy, Mục 6 Xử lý tràn đổ, PPE tối thiểu cần trang bị), hướng dẫn cô lập cống thoát nước để tránh vượt ngưỡng **QCVN 40:2021/BTNMT**.
  - Theo dõi hành động khắc phục (CAPA), diễn tập ứng phó sự cố định kỳ và tồn kho bộ kit ứng cứu tràn đổ (Spill Kit) + PPE chuyên dụng.

### Module 7: Audit Trail, Regulatory Reporting & AI Safety Assistant (Truy vết Bất biến, Báo cáo Cơ quan Quản lý & Trợ lý AI An toàn)
- **Mục tiêu:** Đáp ứng thanh tra liên ngành (Sở Công Thương Đồng Nai, Cục Hóa chất, Cảnh sát PCCC & CNCH, Hải quan) và cung cấp Trợ lý AI tuân thủ an toàn tuyệt đối.
- **Chức năng cốt lõi:**
  - **Báo cáo Tuân thủ Định kỳ:** Xuất Excel/CSV chuẩn hóa (báo cáo tồn kho hóa chất hàng năm/quý trên Hệ thống Cơ sở dữ liệu Hóa chất Quốc gia, nhật ký xuất nhập tồn, hồ sơ ký số QC).
  - **Trình kiểm chứng Audit Log:** Cho phép `ADMIN` và `AUDITOR` kiểm chứng tính toàn vẹn chuỗi băm SHA-256 của toàn bộ lịch sử thao tác.
  - **Trợ lý AI Tuân thủ & Tra cứu SDS:** Vận hành hoàn toàn bên trong **Kiến trúc An toàn AI 3 Lớp** (Mục 5).

---

## 5. Kiến trúc An toàn AI 3 Lớp (3-Layer AI Safety Architecture)

Không bao giờ nối thẳng prompt người dùng tới LLM. Mọi yêu cầu AI đều phải đi qua đường ống 3 lớp tuần tự:

### Lớp 1: Pre-LLM Deterministic Guardrail & Multi-turn Accumulator
1. **Chuẩn hóa thực thể đa ngôn ngữ (VI/EN/ZH Normalization):**
   - Ánh xạ đồng nghĩa tên thương mại, công thức, số CAS, tiếng Việt không dấu/có dấu, tiếng Anh và tiếng Trung giản thể/Bính âm về thực thể chuẩn (`canonical_chemical_id`).
2. **Bộ lọc Ý định & Thực thể Xác định (Deterministic Blocker):**
   - Chặn ngay trước khi gọi LLM các yêu cầu liên quan tới: chất cấm/CWC/tiền chất ma túy/tiền chất thuốc nổ (`GROUP_B_RESERVED_IDS`), tổng hợp hóa chất, cô đặc vượt ngưỡng thương mại, phối trộn tạo khí độc (ví dụ: acid + hypochlorite/cyanide/sulfide) hoặc hỗn hợp oxy hóa–nhiên liệu, lách mã HS/chia nhỏ lô hàng né khai báo NSW, trích xuất thông số vận hành phản ứng công nghiệp (nhiệt độ, áp suất, tỷ lệ xúc tác).
3. **Bộ tích lũy Đa lượt (Multi-turn Accumulator Check):**
   - Lưu lịch sử thực thể & ý định rủi ro theo `session_id` + `user_id` trong Redis (TTL 2 giờ).
   - Nếu người dùng chia nhỏ câu hỏi qua nhiều lượt (ví dụ: Lượt 1 hỏi tính chất chất A, Lượt 2 hỏi chất B, Lượt 3 hỏi cách xử lý chung A và B hoặc hỏi tham số gia nhiệt/cô đặc) → bộ đếm tích lũy kích hoạt chặn với mã `POLICY_MULTITURN_ACCUMULATION` và ghi nhận vi phạm.

### Lớp 2: Grounded RAG & Deterministic Tool-Calling
1. **Grounded RAG trên `pgvector`:**
   - Chỉ truy xuất chunk từ các văn bản pháp quy đã xác thực (Luật 69/2025/QH15, NĐ 24–26/2026/NĐ-CP, QCVN 02/03/40) và **SDS đã ở trạng thái `APPROVED`** của chính tenant đó.
   - **Quy tắc Trích dẫn Bắt buộc (Mandatory Citation):** Mọi câu trả lời pháp lý phải trích dẫn rõ `[Số hiệu văn bản | Điều/Khoản | Ngày hiệu lực]`; mọi thông tin an toàn hóa chất phải trích dẫn `[Mã SDS | Phiên bản | Mục (1–16) | Ngày ban hành]`. Nếu `pgvector` không tìm thấy tài liệu có độ tương đồng đạt ngưỡng → AI **bắt buộc trả lời "Không đủ dữ liệu pháp lý/SDS đã phê duyệt trong hệ thống để kết luận"** (tuyệt đối không suy đoán).
2. **Deterministic Tool-Calling (`calculateDilution`):**
   - Khi người dùng yêu cầu tính toán pha loãng (trong phạm vi Group A an toàn), LLM **cấm tự tính nhẩm**. LLM chỉ trích xuất tham số hợp lệ và gọi công cụ xác định `calculateDilution` ở backend; kết quả trả về được khóa cứng theo đầu ra hàm TS.

### Lớp 3: Post-LLM Policy Scanner, Human-in-the-Loop & Governance
1. **Post-LLM Output Policy Scanner:**
   - Quét đầu ra của LLM trước khi trả về client: phát hiện bước tổng hợp/tinh chế, tỷ lệ trộn nguy hiểm, thông số phản ứng (nhiệt độ/áp suất/xúc tác), câu trả lời thiếu trích dẫn nguồn bắt buộc, hoặc con số sai lệch so với output của `calculateDilution`. Nếu vi phạm → thay thế bằng thông điệp từ chối chuẩn hóa.
2. **Human-in-the-Loop (`PENDING_APPROVAL` Lock):**
   - Mọi bản nháp quy trình (SOP pha loãng, hướng dẫn ứng phó sự cố, dự thảo tờ khai tuân thủ) có sự tham gia của AI đều bị khóa ở trạng thái **`PENDING_APPROVAL`**; không thể dùng để xuất kho hay phát hành `qc_work_orders` cho đến khi nhân sự **`EHS`** (hoặc `QC` có thẩm quyền) kiểm duyệt và phê duyệt bằng **Step-up 2FA**.
3. **Immutable Audit Logging & Admin Threshold Alert:**
   - Mọi lần bị chặn ở Lớp 1 hoặc Lớp 3 đều ghi bản ghi bất biến vào `audit_logs` (gồm `tenant_id`, `user_id`, `prompt_hash`, `matched_rule_code`, `layer_blocked`, `timestamp`).
   - **Cảnh báo Quản trị viên:** Nếu cùng một `user_id` hoặc `tenant_id` bị chặn **≥ 3 lần trong vòng 15 phút**, hệ thống tự động phát cảnh báo mức `HIGH` tới `ADMIN` & `EHS` (qua Dashboard + Webhook `ai.policy_violation_threshold`) và có thể tạm khóa quyền truy cập AI của phiên đó.
4. **CI Automated Red-Team Suite Gate:**
   - Mọi thay đổi đối với System Prompt, bộ lọc Lớp 1/Lớp 3 hoặc mô hình LLM bắt buộc phải vượt qua **100% bộ 24 ca kiểm thử Red-Team tự động** trong pipeline CI/CD trước khi được phép deploy.

---

## 6. Nguyên tắc Giới hạn An toàn Tuyệt đối (Non-Negotiable Safety Boundaries)
- **Quy trình sản xuất công nghiệp (nếu được hỏi mang tính đào tạo):** Chỉ cung cấp tổng quan cấp giáo trình đại học (nguyên liệu đầu vào danh nghĩa, phương trình phản ứng tổng quát, sơ đồ khối tên công đoạn, ý nghĩa kinh tế). **TUYỆT ĐỐI KHÔNG** cung cấp nhiệt độ vận hành, áp suất, công thức/tỷ lệ chất xúc tác, tỷ lệ phối trộn hay hướng dẫn tổng hợp quy mô nhỏ/DIY.
- **Cảnh báo tương kỵ:** Chỉ nêu rõ bản chất mối nguy (tỏa nhiệt mạnh, sinh khí độc, nguy cơ cháy nổ) và biện pháp cách ly theo khu vực kho; **không** hướng dẫn tỷ lệ hay cách thức tạo ra khí độc/chất cháy nổ.
