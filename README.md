# ChemOps VN (B2B) & Phòng Thí Nghiệm Hóa Chất Mô Phỏng

> **ChemOps VN — B2B Industrial Chemical Compliance, Warehouse & QC Platform**  
> Nền tảng quản trị hóa chất doanh nghiệp đa tenant (nhà máy, kho vận & thương mại nhập khẩu hóa chất tại Việt Nam — trọng tâm **Đồng Nai**, nguồn nhập khẩu từ **Trung Quốc**), giữ trọn bộ dữ liệu đa ngôn ngữ (**Tiếng Việt / English / 简体中文**) và phòng thí nghiệm mô phỏng 3D offline.

[![License: MIT](https://img.shields.io/badge/Code_License-MIT-0284c7.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7_Strict-3178c6.svg)](./tsconfig.json)
[![B2B Multi-Tenant + PostgreSQL RLS](https://img.shields.io/badge/B2B-PostgreSQL_16_RLS_%2B_REST_API-4f46e5.svg)](./db/schema.sql)
[![AI Guardrail + Red-Team CI](https://img.shields.io/badge/AI_Safety-21_RedTeam_Tests_Passing-e11d48.svg)](./tests/ai-redteam.test.ts)

---

## Tài liệu Kiến trúc & Bảo mật Doanh nghiệp (ChemOps VN B2B)

- **[00-CHEMOPS-VN-UPGRADED-PROMPT.md](./docs/00-CHEMOPS-VN-UPGRADED-PROMPT.md)**: Bản đặc tả kỹ thuật nâng cấp toàn diện cho nền tảng B2B ChemOps VN.
- **[01-ARCHITECTURE-DB-API.md](./docs/01-ARCHITECTURE-DB-API.md)**: Sơ đồ kiến trúc hệ thống (Mermaid), sơ đồ ERD CSDL PostgreSQL 16 và danh mục REST API v1 (`/api/v1/...`).
- **[02-SECURITY-RBAC-REDTEAM.md](./docs/02-SECURITY-RBAC-REDTEAM.md)**: Ma trận phân quyền 6 vai trò (`ADMIN`, `EHS`, `WAREHOUSE`, `QC`, `PROCUREMENT`, `AUDITOR` chỉ đọc), xác thực 2 lớp TOTP, mã hóa AES-256 / TLS 1.3, chuỗi băm Audit Log bất biến SHA-256 và danh mục kiểm thử Red-Team lớp chặn AI.
- **[db/schema.sql](./db/schema.sql)** & **[docker-compose.yml](./docker-compose.yml)**: Lược đồ PostgreSQL 16 (`Row-Level Security` theo `tenant_id`, trigger chống sửa/xóa `audit_logs`) và cấu hình khởi chạy container Backend API (`server/index.ts`).

---

## Khuyến cáo Bắt buộc (Mandatory Disclaimer)

> **"Nội dung phục vụ học tập và an toàn lao động. Không thay thế SDS của nhà cung cấp, quy trình nội bộ, hay tư vấn của chuyên gia. Việc kinh doanh, nhập khẩu, lưu trữ hóa chất phải tuân thủ pháp luật hiện hành."**

Banner khuyến cáo này được hiển thị cố định ở đầu mọi trang và dưới chân trang ở cả 3 ngôn ngữ (`VI` / `EN` / `中文`).

---

## Tính năng Nổi bật

1. **Đa ngôn ngữ & Giao diện Sáng/Tối + Offline 100% (PWA)**:
   - Chuyển đổi tức thì **Tiếng Việt / English / 简体中文** (tên hóa chất tiếng Trung đối chiếu chuẩn quốc gia **GB 12268 / GB 30000** kèm Pinyin có thanh điệu).
   - Tích hợp Service Worker (`vite-plugin-pwa`) lưu đệm toàn bộ ứng dụng, dữ liệu JSON, biểu tượng GHS01–GHS09 và cấu trúc phân tử 2D/3D để chạy hoàn toàn **không cần Internet** sau lần mở đầu tiên.
2. **Danh mục 20 Hóa chất Công nghiệp Nhóm A (Đủ 12 mục chuyên sâu)**:
   - **5 hồ sơ mẫu hoàn chỉnh 100%**: `NaOH`, `H2SO4`, `HCl`, `H2O2`, `NaOCl` (Nước Javel).
   - **15 hồ sơ khung chuẩn hóa (Zod-validated)**: `HNO3`, `NH3·H2O`, `Methanol`, `Ethanol`, `Isopropanol`, `Acetone`, `Toluene`, `Xylene`, `MEK`, `Phenol`, `Formaldehyde (Formalin)`, `KMnO4`, `Na2CO3`, `CaCO3`, `Axit acetic`.
   - Đầy đủ 12 mục: Danh tính & GHS, Cấu trúc 2D SVG + **3D tương tác (`3Dmol.js` đọc `.sdf` offline)**, Tính chất hóa lý, Nồng độ thương mại & Bảng quy đổi `%w/w ↔ ρ ↔ g/L ↔ mol/L`, Mô phỏng pha loãng, Điều chế công nghiệp mức sơ đồ khối giáo trình, Ứng dụng thực tế tại Việt Nam & KCN Đồng Nai, Biến chất & Bảo quản, Bảng rủi ro sai công thức/thao tác, Tương kỵ, An toàn EHS/QCVN/TWA-STEL, và Pháp lý Việt Nam theo **Luật Hóa chất 69/2025/QH15** & **Nghị định 24, 25, 26/2026/NĐ-CP**.
3. **Nhóm B — Hồ sơ Hóa chất Cấm / Kiểm soát Đặc biệt (Khóa cứng pha chế & điều chế)**:
   - Bao gồm 7 nhóm: Hợp chất Xyanua, Thủy ngân, Khí Clo, Amoni nitrat hàm lượng cao, Tiền chất thuốc nổ, Tiền chất ma túy, Hóa chất thuộc Công ước CWC.
   - Chỉ cung cấp nhận diện nguy cơ và quy định pháp lý; bị chặn cứng khỏi máy tính pha loãng và bàn thí nghiệm ở tầng mã nguồn (`SafetyPolicyError`).
4. **Phòng Thí Nghiệm Mô Phỏng (`/lab`)**:
   - **Máy tính pha loãng kép**: Theo nồng độ Mol ($C_1V_1 = C_2V_2$ định mức chuẩn) và theo % Khối lượng ($w_1\% \rightarrow w_2\%$ nội suy khối lượng riêng thực nghiệm $\rho(w\%)$ ở $20^\circ\text{C}$, cảnh báo co thể tích), kèm ước tính nhiệt lượng tỏa $Q$ (kJ) và độ tăng nhiệt đoạn nhiệt $\Delta T$.
   - **Bàn thí nghiệm kéo-thả (`@dnd-kit`)**: Trang bị PPE/Tủ hút, chọn bình Borosilicate 3.3 / HDPE / Nhôm / Thủy tinh thường, kéo thả Nước cất, Hóa chất gốc, Bồn nước đá, Khuấy định mức. Cảnh báo tức thì khi quên PPE, đổ nước vào axit/kiềm đặc, dùng bình nhôm, đậy kín bình sinh khí ($\text{H}_2\text{O}_2, \text{NaOCl}$) hoặc cố trộn 2 hóa chất khác nhau.
5. **Ma trận Tương kỵ Toàn trang (`/matrix`)** & **Trung tâm Bài tập Quiz + Phát hiện lỗi quy trình (`/training`)**.

---

## Cấu trúc Thư mục

```text
chem-safety-lab/
├── .github/
│   ├── ISSUE_TEMPLATE/data-correction.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/deploy.yml          # GitHub Actions CI + tự động deploy GitHub Pages
├── public/
│   ├── CNAME.example                 # Mẫu cấu hình tên miền mở miễn phí (*.js.org, *.is-a.dev)
│   ├── favicon.svg
│   ├── ghs/GHS01.svg ... GHS09.svg   # Biểu tượng GHS vector chạy offline
│   └── structures/
│       ├── 2d/<id>.svg               # Công thức cấu tạo 2D cho 20 chất Nhóm A
│       └── 3d/<id>.sdf               # Tọa độ phân tử 3D V2000 cho 3Dmol.js offline
├── scripts/
│   ├── generate-assets.ts            # Script sinh biểu tượng GHS, SVG 2D và SDF 3D
│   ├── postbuild-ghpages.ts          # Tạo .nojekyll và 404.html SPA fallback cho GitHub Pages
│   └── validate-data.ts              # Kiểm định toàn bộ JSON + file cấu trúc bằng Zod
├── src/
│   ├── components/                   # AppLayout (Disclaimer), GhsBadge, MoleculeViewer3D
│   ├── data/
│   │   ├── chemicals/group-a/*.json  # 20 file JSON hóa chất Nhóm A
│   │   ├── chemicals/group-b.json    # 7 hồ sơ kiểm soát Nhóm B (.strict())
│   │   ├── incompatibility-matrix.json
│   │   ├── training-bank.json        # Ngân hàng câu hỏi Quiz & SOP tìm lỗi
│   │   └── registry.ts               # Bộ nạp dữ liệu tĩnh an toàn kiểu
│   ├── i18n/                         # Từ điển giao diện Việt / English / 中文
│   ├── lib/
│   │   ├── chemistry/dilution.ts     # Thuật toán pha loãng, nội suy ρ(w%), ước tính ΔT
│   │   └── safety/guardrails.ts      # Khóa cứng an toàn 4 lớp
│   ├── pages/                        # Catalog, ChemicalDetail, Restricted, Lab, Matrix, Training
│   └── types/chemical.ts             # Zod schemas & TypeScript types
└── tests/
    └── chemistry-and-safety.test.ts  # Unit tests (Vitest) cho công thức hóa học & khóa an toàn
```

---

## Cài đặt & Chạy Dự án trên Máy (Local Development)

Yêu cầu: **Node.js >= 20** và `npm`.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy server phát triển (Hot Reload)
npm run dev

# 3. Kiểm định toàn bộ dữ liệu hóa chất JSON & tài nguyên 2D/3D
npm run validate:data

# 4. Chạy bộ kiểm thử tự động (Vitest)
npm run test

# 5. Biên dịch bản tĩnh Production (tạo thư mục dist/)
npm run build
npm run preview
```

---

## Hướng dẫn Thêm Hóa chất Mới (hoặc Nâng cấp Khung lên Full)

### Bước 1: Tạo hoặc chỉnh sửa file JSON
- Với hóa chất công nghiệp thông thường (**Nhóm A**): tạo file `src/data/chemicals/group-a/<slug>.json` tuân theo schema `GroupAChemicalSchema` trong `src/types/chemical.ts` (có thể copy `src/data/chemicals/group-a/h2so4.json` làm mẫu).
- Lưu ý quan trọng:
  - Nếu chất **không tan / không trộn lẫn với nước** (như dung môi hydrocarbon thơm hoặc muối không tan), đặt `"aqueousDilutionSupported": false`, `"additionOrder": "not_applicable"` và giải thích rõ trong `"aqueousDilutionNote"`.
  - Điền đầy đủ 3 ngôn ngữ (`vi`, `en`, `zh`), đối chiếu tên chuẩn `chineseGb` theo tiêu chuẩn **GB 12268**, kiểm tra pháp lý theo **Luật Hóa chất 69/2025/QH15** và **Nghị định 24, 25, 26/2026/NĐ-CP**, và trích dẫn tối thiểu 2 nguồn trong mảng `"nguon"`.
  - Đổi `"dataCompleteness": "full"` sau khi đã kiểm chứng toàn bộ bảng quy đổi `conversionTable` và 12 mục.

### Bước 2: Bổ sung cấu trúc phân tử 2D & 3D Offline
1. Đặt hình vector 2D tại `public/structures/2d/<slug>.svg`.
2. Tải file Conformer 3D `.sdf` từ PubChem (`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/<CID>/SDF?record_type=3d`) và lưu vào `public/structures/3d/<slug>.sdf`.
3. Khai báo đường dẫn tương ứng trong JSON:
   ```json
   "structure": {
     "svg2dPath": "structures/2d/<slug>.svg",
     "sdf3dPath": "structures/3d/<slug>.sdf"
   }
   ```

### Bước 3: Chạy bộ kiểm định tự động
```bash
npm run validate:data && npm run test
```
Vite sẽ tự động nhận diện file JSON mới thông qua `import.meta.glob` mà không cần sửa code điều hướng.

---

## Đẩy lên GitHub & Đăng ký Tên miền Mã nguồn mở Miễn phí

### 1. Đẩy mã nguồn lên GitHub & Bật GitHub Pages
```bash
git add .
git commit -m "feat: initial release of Simulated Chemical Safety & Dilution Lab"
git remote add origin https://github.com/luuquocbao221-eng/chem-safety-lab.git
git push -u origin main
```
Sau đó trên giao diện GitHub repository:
1. Vào **Settings → Pages**.
2. Tại mục **Build and deployment → Source**, chọn **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự động kiểm thử, build và xuất bản trang web tại tên miền mở mặc định:
   - **`https://luuquocbao221-eng.github.io/chem-safety-lab/`**

### 2. Gắn Tên miền Cộng đồng Mã nguồn mở Miễn phí (`*.js.org` hoặc `*.is-a.dev`)
Dự án đã hỗ trợ tự động chuyển `VITE_BASE_PATH` sang `/` ngay khi phát hiện file `public/CNAME`:

- **Phương án A — Tên miền `<ten-du-an>.js.org`** (dành cho dự án mã nguồn mở JavaScript/TypeScript):
  1. Đổi tên `public/CNAME.example` thành `public/CNAME`, ghi dòng duy nhất: `chem-safety-lab.js.org` (hoặc tên bạn chọn), rồi push lên GitHub.
  2. Fork kho [js-org/js.org](https://github.com/js-org/js.org), thêm dòng `"chem-safety-lab": "<username>.github.io"` vào `cnames_active.js` và tạo Pull Request.
- **Phương án B — Tên miền `<ten-du-an>.is-a.dev`**:
  1. Tạo `public/CNAME` chứa `<ten-du-an>.is-a.dev` và push lên repo.
  2. Gửi Pull Request đăng ký bản ghi `CNAME` trỏ về `<username>.github.io` tại kho [is-a-dev/register](https://github.com/is-a-dev/register).
- **Phương án C — Cloudflare Pages (`*.pages.dev`) / Vercel (`*.vercel.app`)**:
  - Kết nối trực tiếp GitHub repository với lệnh build `npm run build` và thư mục xuất bản `dist`.
