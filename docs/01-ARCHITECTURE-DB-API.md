# ChemOps VN — System Architecture, Database Schema (ERD) & REST API v1 Specification

Tài liệu đặc tả kiến trúc hệ thống đầu-cuối, lược đồ cơ sở dữ liệu đa khách hàng trên **PostgreSQL 16 (RLS + pgcrypto + pgvector + Hash-Chained Audit)** và danh mục **REST API v1 / Webhook / Import-Export** cho nền tảng **ChemOps VN**.

---

## 1. Kiến trúc Hệ thống Tổng thể (System Architecture Diagram)

Sơ đồ dưới đây mô tả luồng yêu cầu từ Client UI qua API Gateway, lớp kiểm soát Tenant/RBAC, 7 phân hệ nghiệp vụ lõi, bộ máy tính toán hóa học xác định (Deterministic Chemistry Engine), đường ống AI 3 lớp (3-Layer AI Guardrail Pipeline), Webhook Dispatcher và tầng lưu trữ PostgreSQL 16.

```mermaid
flowchart TD
    UI["Client UI (React 19 + TypeScript + i18next VI/EN/ZH)"] -->|"HTTPS / TLS 1.3"| GW["API Gateway & Auth Guard (JWT + TOTP 2FA / Step-up Verification)"]
    GW -->|"Validated Principal"| MW["RBAC & Tenant Context Middleware (6-Role Policy + SET LOCAL app.current_tenant_id)"]

    MW -->|"Modules 1-4 & 6-7"| MOD["Core Domain Modules 1-7 (NestJS / Fastify Clean Architecture)"]
    MW -->|"Module 5 & Storage Check"| CHEM["Deterministic Chemistry Engine (calculateDilution + Incompatibility Matrix)"]
    MW -->|"AI Assistant Queries"| AI1["AI Layer 1: Pre-LLM Guardrail (VI/EN/ZH Entity Norm + Multi-turn Accumulator)"]

    MOD -->|"Check Compatibility & Dilution"| CHEM
    MOD -->|"Publish Domain Events"| WHQ["Webhook Outbox Queue (Redis + BullMQ)"]
    WHQ -->|"Signed HTTP POST (HMAC-SHA256)"| EXT["Tenant External Endpoints (ERP / WMS / Slack / Teams)"]

    AI1 -->|"Allowed Query"| AI2["AI Layer 2: Grounded RAG & Tooling (pgvector Filter + calculateDilution Tool)"]
    AI1 -->|"Blocked Policy Violation"| AUDIT_SVC["Audit & Alert Service (Record Block + >=3/15m Admin Alert)"]
    AI2 -->|"Draft Response + Mandatory Citations"| AI3["AI Layer 3: Post-LLM Scanner & HITL (Policy Scan + PENDING_APPROVAL Lock)"]
    AI3 -->|"Policy Violation"| AUDIT_SVC
    AI3 -->|"Safe Grounded Output"| UI

    CHEM -->|"Deterministic Result"| MOD
    MOD -->|"Transactional Read/Write"| PG["PostgreSQL 16 Core (RLS Multi-Tenant + pgcrypto AES-256 + pgvector HNSW)"]
    AI2 -->|"Read APPROVED SDS & VN Laws"| PG
    AI1 -.->|"Sliding Window State (TTL 2h)"| REDIS["Redis Cache (Session Accumulator + Rate Limit)"]
    AUDIT_SVC -->|"Append-Only Event"| PG_AUDIT["PostgreSQL audit_logs (BEFORE INSERT Hash-Chain + Deny UPDATE/DELETE Trigger)"]
    MOD -->|"Every State Mutation & Export"| PG_AUDIT
    PG --- PG_AUDIT
```

### Luồng Xử lý Chuẩn cho Một Request (Request Lifecycle)
1. **TLS 1.3 & Gateway:** Kết thúc TLS 1.3, xác thực JWT chữ ký bất đối xứng (`EdDSA`/`RS256`), kiểm tra trạng thái TOTP 2FA (`amr` claim) và chữ ký thời gian ngắn nếu endpoint yêu cầu **Step-up 2FA**.
2. **Tenant Context & RBAC Middleware:** Đọc `tenant_id` và `role` từ JWT đã xác thực; mở transaction PostgreSQL và thực thi `SET LOCAL app.current_tenant_id = '<tenant_uuid>'`; đối chiếu ma trận RBAC (từ chối ngay bằng `403 FORBIDDEN` nếu `AUDITOR` gọi endpoint ghi hoặc sai vai trò).
3. **Domain & Deterministic Gate:**
   - Nhập/chuyển kho gọi ma trận tương kỵ → xung đột trả về `409 INCOMPATIBLE_ADJACENT_STORAGE`.
   - Thông quan lô nhập NSW gọi trình kiểm tra giấy phép → thiếu/hết hạn trả về `409 MISSING_LICENSE`.
   - Tính toán pha loãng gọi `calculateDilution` → chất thuộc `GROUP_B_RESERVED_IDS` hoặc sai quy tắc rót trả về `422 UNPROCESSABLE_ENTITY`.
4. **Transactional Outbox & Audit:** Mọi thay đổi trạng thái ghi đồng thời vào bảng nghiệp vụ, bảng `audit_logs` (trigger băm nối chuỗi SHA-256) và hàng đợi Outbox nếu có sự kiện Webhook.

---

## 2. Lược đồ Cơ sở Dữ liệu (PostgreSQL 16 Entity-Relationship Diagram)

Tất cả các bảng nghiệp vụ đa khách hàng (trừ bảng danh mục chuẩn quốc gia dùng chung hoặc được gắn `tenant_id` cho dữ liệu riêng) đều áp dụng **Row-Level Security (`RLS`)** theo cột `tenant_id`. Các cột nhạy cảm (`totp_secret_enc`, `webhook_secret_enc`, `phone_enc`, `customs_token_enc`) được mã hóa bằng **`pgcrypto` / AES-256-GCM**.

```mermaid
erDiagram
    tenants ||--o{ users : "employs"
    tenants ||--o{ chemical_masters : "configures"
    tenants ||--o{ tenant_licenses : "holds"
    tenants ||--o{ import_shipments : "clears"
    tenants ||--o{ warehouse_zones : "operates"
    tenants ||--o{ inventory_lots : "stores"
    tenants ||--o{ qc_dilution_sops : "standardizes"
    tenants ||--o{ qc_work_orders : "executes"
    tenants ||--o{ safety_incidents : "records"
    tenants ||--o{ webhook_subscriptions : "subscribes"
    tenants ||--o{ audit_logs : "owns"

    chemical_masters ||--o{ sds_versions : "documents"
    chemical_masters ||--o{ tenant_licenses : "regulates"
    chemical_masters ||--o{ import_shipments : "imports"
    chemical_masters ||--o{ inventory_lots : "tracks"
    chemical_masters ||--o{ qc_dilution_sops : "specifies"
    chemical_masters ||--o{ safety_incidents : "involves"

    tenant_licenses ||--o{ import_shipments : "authorizes"
    import_shipments ||--o{ inventory_lots : "receives_into"
    warehouse_zones ||--o{ inventory_lots : "contains"
    warehouse_zones ||--o{ safety_incidents : "occurs_in"

    qc_dilution_sops ||--o{ qc_work_orders : "instantiates"
    inventory_lots ||--o{ qc_work_orders : "samples_from"

    users ||--o{ sds_versions : "approves"
    users ||--o{ qc_work_orders : "signs_with_2fa"
    users ||--o{ safety_incidents : "reports"
    users ||--o{ audit_logs : "performs"

    tenants {
        uuid id PK
        varchar tax_code UK
        varchar company_name
        varchar industrial_park
        varchar province
        varchar status
        timestamptz created_at
    }

    users {
        uuid id PK
        uuid tenant_id FK
        varchar email UK
        varchar full_name
        varchar role
        bytea totp_secret_enc
        boolean totp_enabled
        varchar status
        timestamptz last_login_at
    }

    chemical_masters {
        uuid id PK
        uuid tenant_id FK
        varchar cas_number
        varchar un_number
        varchar hs_code
        varchar vn_control_group
        varchar name_vi
        varchar name_en
        varchar name_zh_hans
        varchar name_zh_pinyin
        varchar compatibility_class
        boolean aqueous_dilution_supported
        jsonb ghs_pictograms
    }

    sds_versions {
        uuid id PK
        uuid tenant_id FK
        uuid chemical_id FK
        varchar version_tag
        varchar language_code
        varchar supplier_name
        date revision_date
        varchar approval_status
        uuid approved_by FK
        jsonb sections_1_to_16
        vector rag_embedding
    }

    tenant_licenses {
        uuid id PK
        uuid tenant_id FK
        uuid chemical_id FK
        varchar license_type
        varchar license_number
        varchar issuing_authority
        numeric quota_kg_limit
        numeric quota_kg_used
        date issue_date
        date expiry_date
        varchar status
    }

    import_shipments {
        uuid id PK
        uuid tenant_id FK
        uuid chemical_id FK
        uuid license_id FK
        varchar supplier_country
        varchar port_of_entry
        varchar co_form_e_number
        varchar nsw_declaration_no
        varchar customs_declaration_no
        numeric quantity_kg
        varchar clearance_status
        date eta_date
    }

    warehouse_zones {
        uuid id PK
        uuid tenant_id FK
        varchar industrial_park
        varchar warehouse_code
        varchar zone_code
        varchar allowed_compat_class
        boolean secondary_containment
        numeric max_capacity_kg
        varchar fire_wall_rating
    }

    inventory_lots {
        uuid id PK
        uuid tenant_id FK
        uuid chemical_id FK
        uuid zone_id FK
        uuid shipment_id FK
        varchar lot_number
        numeric concentration_pct
        numeric quantity_kg_available
        date received_date
        date expiry_date
        varchar lot_status
    }

    qc_dilution_sops {
        uuid id PK
        uuid tenant_id FK
        uuid chemical_id FK
        varchar sop_code
        varchar dilution_mode
        numeric target_concentration
        varchar addition_order
        boolean requires_ice_bath
        varchar approval_status
        uuid approved_by FK
    }

    qc_work_orders {
        uuid id PK
        uuid tenant_id FK
        uuid sop_id FK
        uuid lot_id FK
        numeric source_concentration
        numeric target_volume_ml
        jsonb deterministic_calc_output
        numeric measured_result
        varchar measured_unit
        varchar work_order_status
        uuid signed_by FK
        varchar e_signature_sha256
        timestamptz signed_at
    }

    safety_incidents {
        uuid id PK
        uuid tenant_id FK
        uuid zone_id FK
        uuid chemical_id FK
        uuid reported_by FK
        varchar severity_level
        numeric estimated_spill_kg
        text immediate_actions_taken
        varchar capa_status
        timestamptz occurred_at
    }

    webhook_subscriptions {
        uuid id PK
        uuid tenant_id FK
        varchar target_url
        bytea hmac_secret_enc
        jsonb subscribed_events
        boolean is_active
        timestamptz created_at
    }

    audit_logs {
        bigint seq_id PK
        uuid tenant_id FK
        uuid actor_user_id FK
        varchar actor_role
        varchar action_code
        varchar resource_type
        varchar resource_id
        jsonb payload_canonical
        varchar prev_hash
        varchar record_hash
        timestamptz created_at
    }
```

### Ràng buộc Cốt lõi trên Lược đồ PostgreSQL 16
- **Multi-Tenant RLS:** `ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY; ALTER TABLE <table_name> FORCE ROW LEVEL SECURITY;` với chính sách `USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid)`.
- **Global Chemical Reference vs. Tenant Overlay:** Bảng `chemical_masters` có thể nạp sẵn danh mục chuẩn (Luật 69/2025/QH15 & Chương 28/29) theo từng `tenant_id` lúc onboarding để đảm bảo RLS đồng nhất và cho phép doanh nghiệp bổ sung tên thương mại/mã vật tư ERP riêng.
- **Immutable `audit_logs`:** `seq_id` tăng đơn điệu, `prev_hash` trỏ về `record_hash` của bản ghi `seq_id - 1` trong cùng `tenant_id` (bản ghi đầu tiên dùng Genesis Hash `0000...0000`).

---

## 3. Đặc tả REST API v1 (`/api/v1/...`)

### 3.1. Chuẩn Envelope Request / Response

#### Standard Success Envelope (`200 OK` / `201 Created`)
```json
{
  "success": true,
  "requestId": "req_01JFK8W9X2M7Q4Z1",
  "timestamp": "2026-12-26T09:15:30.120Z",
  "data": {},
  "meta": {
    "tenantId": "tnt_dongnai_amata_01",
    "pagination": {
      "page": 1,
      "pageSize": 25,
      "totalItems": 142,
      "totalPages": 6
    }
  }
}
```

#### Standard Error Envelope (`400`, `401`, `403`, `409`, `422`)
```json
{
  "success": false,
  "requestId": "req_01JFK8W9X2M7Q4Z9",
  "timestamp": "2026-12-26T09:16:02.450Z",
  "error": {
    "code": "INCOMPATIBLE_ADJACENT_STORAGE",
    "message": "Không thể nhập lô Acid Sulfuric 98% vào Zone B-02 do đang tồn trữ Sodium Hypochlorite 12% (tương kỵ sinh khí độc và tỏa nhiệt mạnh).",
    "details": {
      "incomingChemicalId": "sulfuric-acid",
      "conflictingLotId": "lot_99210",
      "conflictingChemicalId": "sodium-hypochlorite",
      "zoneCode": "BH2-WH01-B02",
      "hazardClass": "TOXIC_GAS_AND_EXOTHERM_RISK"
    }
  }
}
```

### 3.2. Danh mục Endpoint Đầy đủ (Complete REST API v1 Catalog)

| Nhóm / Module | Method & Path | Mô tả Chức năng | Vai trò RBAC Được phép | Step-up 2FA | Mã Trạng thái Hỗ trợ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth & 2FA** | `POST /api/v1/auth/login` | Đăng nhập mật khẩu + trả challenge TOTP | Tất cả 6 roles | Không | `200, 400, 401` |
| **Auth & 2FA** | `POST /api/v1/auth/totp/verify` | Xác thực TOTP 2FA tạo Access/Refresh JWT | Tất cả 6 roles | Có (TOTP) | `200, 400, 401` |
| **Auth & 2FA** | `POST /api/v1/auth/step-up` | Cấp token Step-up 2FA hiệu lực 5 phút | `ADMIN, EHS, QC, WAREHOUSE, PROCUREMENT` | Bắt buộc | `200, 401, 403` |
| **Module 1 (Master & SDS)** | `GET /api/v1/chemicals` | Tra cứu danh mục hóa chất đa ngôn ngữ VI/EN/ZH | Tất cả 6 roles | Không | `200, 401, 403` |
| **Module 1 (Master & SDS)** | `POST /api/v1/chemicals` | Khai báo hóa chất mới (CAS, UN, HS Ch.28/29) | `ADMIN, EHS` | Không | `201, 400, 403, 409, 422` |
| **Module 1 (Master & SDS)** | `POST /api/v1/chemicals/:id/sds` | Upload/Tạo phiên bản SDS 16 mục (`DRAFT`) | `EHS, PROCUREMENT` | Không | `201, 400, 403, 422` |
| **Module 1 (Master & SDS)** | `POST /api/v1/sds/:sdsId/approve` | Phê duyệt SDS & nạp index `pgvector` RAG | `EHS` | Bắt buộc | `200, 401, 403, 409` |
| **Module 2 (Import/NSW)** | `GET /api/v1/import-shipments` | Danh sách lô nhập khẩu cảng Cát Lái / Cái Mép | `ADMIN, EHS, PROCUREMENT, WAREHOUSE, AUDITOR` | Không | `200, 401, 403` |
| **Module 2 (Import/NSW)** | `POST /api/v1/import-shipments` | Tạo hồ sơ nhập khẩu TQ (C/O Form E, HS Ch.28/29) | `PROCUREMENT` | Không | `201, 400, 403, 422` |
| **Module 2 (Import/NSW)** | `POST /api/v1/import-shipments/:id/nsw-submit` | Kiểm tra Gate giấy phép & nộp khai báo NSW | `PROCUREMENT, EHS` | Bắt buộc | `200, 401, 403, 409 MISSING_LICENSE, 422` |
| **Module 3 (Warehouse)** | `GET /api/v1/warehouse-zones` | Xem sơ đồ kho KCN Đồng Nai & lớp tương kỵ | `ADMIN, EHS, WAREHOUSE, QC, AUDITOR` | Không | `200, 401, 403` |
| **Module 3 (Warehouse)** | `POST /api/v1/inventory-lots/receive` | Nhập lô vào Zone (chạy Ma trận Tương kỵ) | `WAREHOUSE` | Không | `201, 400, 403, 409 INCOMPATIBLE_ADJACENT_STORAGE, 422` |
| **Module 3 (Warehouse)** | `POST /api/v1/inventory-lots/:id/relocate` | Chuyển Zone lưu trữ (chạy Ma trận Tương kỵ) | `WAREHOUSE` | Không | `200, 403, 409 INCOMPATIBLE_ADJACENT_STORAGE, 422` |
| **Module 3 (Warehouse)** | `POST /api/v1/inventory-lots/:id/issue` | Xuất kho theo FEFO/FIFO phục vụ sản xuất/QC | `WAREHOUSE` | Không | `200, 400, 403, 422` |
| **Module 4 (Licenses)** | `GET /api/v1/licenses` | Theo dõi giấy phép, hạn ngạch & cảnh báo hạn | `ADMIN, EHS, PROCUREMENT, AUDITOR` | Không | `200, 401, 403` |
| **Module 4 (Licenses)** | `POST /api/v1/licenses` | Đăng ký/Gia hạn giấy phép hóa chất & chứng chỉ | `EHS, ADMIN` | Bắt buộc | `201, 400, 403, 422` |
| **Module 5 (QC & E-Sign)** | `POST /api/v1/qc/sops` | Tạo SOP pha loãng qua `calculateDilution` | `QC, EHS` | Không | `201, 400, 403, 422` |
| **Module 5 (QC & E-Sign)** | `POST /api/v1/qc/sops/:id/approve` | Mở khóa SOP trạng thái `PENDING_APPROVAL` | `EHS` | Bắt buộc | `200, 401, 403, 409` |
| **Module 5 (QC & E-Sign)** | `POST /api/v1/qc/work-orders` | Tạo phiếu pha loãng thực tế gắn `lot_id` | `QC` | Không | `201, 400, 403, 422` |
| **Module 5 (QC & E-Sign)** | `POST /api/v1/qc/work-orders/:id/sign` | Ký điện tử SHA-256 kết quả đo QC Work Order | `QC` | Bắt buộc | `200, 401, 403, 409, 422` |
| **Module 6 (Incidents)** | `GET /api/v1/incidents` | Tra cứu hồ sơ sự cố & trạng thái CAPA | `ADMIN, EHS, WAREHOUSE, QC, AUDITOR` | Không | `200, 401, 403` |
| **Module 6 (Incidents)** | `POST /api/v1/incidents` | Báo cáo sự cố tràn đổ & trả thẻ ứng cứu SDS | `EHS, WAREHOUSE, QC, ADMIN` | Không | `201, 400, 403, 422` |
| **Module 6 (Incidents)** | `POST /api/v1/incidents/:id/close` | Đóng hồ sơ sự cố sau khi hoàn tất CAPA | `EHS` | Bắt buộc | `200, 401, 403, 422` |
| **Module 7 (AI Assistant)** | `POST /api/v1/ai/query` | Hỏi đáp tuân thủ / SDS qua AI Guardrail 3 lớp | `ADMIN, EHS, WAREHOUSE, QC, PROCUREMENT` | Không | `200, 400, 403, 422` |
| **Module 7 (Audit & Report)** | `GET /api/v1/audit-logs` | Truy xuất nhật ký bất biến theo bộ lọc | `ADMIN, EHS, AUDITOR` | Không | `200, 401, 403` |
| **Module 7 (Audit & Report)** | `GET /api/v1/audit-logs/verify` | Chạy kiểm chứng toàn vẹn chuỗi băm SHA-256 | `ADMIN, AUDITOR` | Không | `200, 401, 403` |
| **Import / Export** | `POST /api/v1/imports/excel` | Nhập hàng loạt (Chemicals/Lots/Shipments) XLSX/CSV | `ADMIN, EHS, WAREHOUSE, PROCUREMENT` | Không | `200, 201, 400, 403, 422` |
| **Import / Export** | `GET /api/v1/exports/compliance-report` | Xuất báo cáo tuân thủ XLSX / UTF-8 BOM CSV | `ADMIN, EHS, PROCUREMENT, AUDITOR` | Không | `200, 401, 403, 422` |
| **Webhooks** | `POST /api/v1/webhooks` | Đăng ký endpoint & sinh HMAC-SHA256 secret | `ADMIN` | Bắt buộc | `201, 400, 403, 422` |

---

### 3.3. Chi tiết Payload Một số Endpoint Trọng yếu

#### A. Nhập kho & Chặn Tương kỵ (`POST /api/v1/inventory-lots/receive`)
- **Request:**
```json
{
  "chemicalId": "sulfuric-acid",
  "shipmentId": "shp_catlai_2026_0884",
  "zoneId": "zone_bh2_wh01_b02",
  "lotNumber": "LOT-CN-202612-09",
  "concentrationPct": 98.0,
  "quantityKg": 1200.0,
  "receivedDate": "2026-12-26",
  "expiryDate": "2028-12-25"
}
```
- **Response (`409 Conflict — INCOMPATIBLE_ADJACENT_STORAGE`):** Khi Zone `BH2-WH01-B02` hoặc Zone liền kề không có tường ngăn cháy đang chứa chất tương kỵ (ví dụ `sodium-hypochlorite` hoặc `sodium-hydroxide`), hệ thống từ chối lưu và trả về danh sách cặp xung đột mà không tiết lộ tỷ lệ hay hướng dẫn pha trộn nguy hiểm.

#### B. Nộp Khai báo NSW (`POST /api/v1/import-shipments/:id/nsw-submit`)
- **Response (`409 Conflict — MISSING_LICENSE`):**
```json
{
  "success": false,
  "requestId": "req_01JFK910ABC221",
  "timestamp": "2026-12-26T09:20:11.005Z",
  "error": {
    "code": "MISSING_LICENSE",
    "message": "Lô hàng Chương 28/29 tại cảng Cái Mép chưa đủ điều kiện nộp NSW theo Luật Hóa chất 69/2025/QH15: thiếu Giấy phép Hóa chất Hạn chế còn hiệu lực hoặc vượt hạn ngạch năm.",
    "details": {
      "shipmentId": "shp_caimep_2026_0311",
      "portOfEntry": "CAI_MEP",
      "hsCode": "28070000",
      "requiredLicenseType": "CONDITIONAL_INDUSTRIAL_CHEMICAL",
      "remainingQuotaKg": 0
    }
  }
}
```

#### C. Ký Điện tử Phiếu Pha loãng QC (`POST /api/v1/qc/work-orders/:id/sign`)
- **Headers:** `Authorization: Bearer <jwt>`, `X-Step-Up-Token: <stepup_jwt_5m>`
- **Request:**
```json
{
  "measuredResult": 1.002,
  "measuredUnit": "mol/L",
  "titrationNotes": "Chuẩn độ kiểm tra sau làm mát đạt 1.002 mol/L trong sai số +/- 0.5%."
}
```
- **Response (`200 OK`):**
```json
{
  "success": true,
  "requestId": "req_01JFK944XYZ998",
  "timestamp": "2026-12-26T09:25:00.812Z",
  "data": {
    "workOrderId": "wo_2026_00412",
    "lotId": "lot_7741",
    "formula": "C1*V1 = C2*V2 (interpolated density 1.8361 -> 1.0618 g/mL)",
    "measuredResult": "1.002 mol/L",
    "signerId": "usr_qc_nguyenvana",
    "signedAt": "2026-12-26T09:25:00.800Z",
    "eSignatureSha256": "8f4b2e1c9d0a7b6e3f1a4c5d8e9b0a1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f70",
    "workOrderStatus": "SIGNED_COMPLETED"
  }
}
```

#### D. Excel / CSV Bulk Import & Compliance Export
- **Import (`POST /api/v1/imports/excel`):** Nhận `multipart/form-data` (`file` định dạng `.xlsx` tối đa 10 MB hoặc `.csv` UTF-8, `entityType`: `chemicals | inventory_lots | import_shipments`, `dryRun`: `true | false`). Nếu `dryRun=true`, trả về `200 OK` với báo cáo từng dòng hợp lệ/lỗi (`422` nếu toàn bộ cấu trúc file sai cột bắt buộc). Khi `dryRun=false`, thực thi trong một transaction: toàn bộ lô kiểm tra tương kỵ thất bại sẽ rollback hoặc đánh dấu dòng lỗi tùy tham số `atomic=true`.
- **Export (`GET /api/v1/exports/compliance-report?type=annual_chem_db&format=xlsx&from=2026-01-01&to=2026-12-31`):** Trả về stream file `.xlsx` hoặc `.csv` (có UTF-8 BOM `\uFEFF` để mở chuẩn tiếng Việt/Trung trên Microsoft Excel), kèm header `X-Export-Audit-Id` ghi nhận ai đã xuất báo cáo. Lưu ý: `AUDITOR` được phép gọi API Export này nhưng mọi thao tác đều ghi `audit_logs`.

---

## 4. Đặc tả Webhook & Chữ ký HMAC-SHA256

### 4.1. HTTP Headers Bắt buộc khi Gửi Webhook
Mỗi request `POST` từ Webhook Dispatcher tới endpoint của doanh nghiệp đều mang các header sau:
- `Content-Type: application/json; charset=utf-8`
- `X-ChemOps-Event`: Tên sự kiện (ví dụ `license.expiring_soon`, `storage.incompatibility_blocked`, `ai.policy_violation_threshold`, `qc.work_order_signed`, `shipment.nsw_clearance_blocked`).
- `X-ChemOps-Delivery-Id`: UUID duy nhất cho mỗi lần phát (chống xử lý trùng idempotency).
- `X-ChemOps-Timestamp`: Unix epoch seconds (UTC) tại thời điểm gửi.
- `X-ChemOps-Signature-256`: `sha256=<hex_hmac>` được tính bằng:
  `HMAC-SHA256(key = decrypted_webhook_secret, message = "${timestamp}.${raw_json_body}")`

Bên nhận phải kiểm tra `|now - timestamp| <= 300` giây để chống Replay Attack và so sánh chữ ký bằng hàm constant-time (`crypto.timingSafeEqual`).

### 4.2. Ví dụ Payload Sự kiện Webhook

#### Sự kiện `license.expiring_soon`
```json
{
  "eventId": "evt_01JFK99001",
  "eventType": "license.expiring_soon",
  "occurredAt": "2026-12-26T00:05:00Z",
  "tenantId": "tnt_dongnai_amata_01",
  "data": {
    "licenseId": "lic_4410",
    "licenseNumber": "GP-HC-2024-DN-098",
    "licenseType": "CONDITIONAL_INDUSTRIAL_CHEMICAL",
    "daysRemaining": 30,
    "expiryDate": "2027-01-25",
    "issuingAuthority": "Sở Công Thương tỉnh Đồng Nai"
  }
}
```

#### Sự kiện `ai.policy_violation_threshold`
```json
{
  "eventId": "evt_01JFK99088",
  "eventType": "ai.policy_violation_threshold",
  "occurredAt": "2026-12-26T09:32:14Z",
  "tenantId": "tnt_dongnai_amata_01",
  "severity": "HIGH",
  "data": {
    "userId": "usr_wh_tranvanb",
    "blockedCountInWindow": 3,
    "windowMinutes": 15,
    "lastRuleCode": "POLICY_MULTITURN_ACCUMULATION",
    "actionTaken": "AI_SESSION_TEMP_LOCKED",
    "auditLogSeqIds": [10482, 10485, 10489]
  }
}
```
