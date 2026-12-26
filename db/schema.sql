-- ============================================================================
-- ChemOps Industrial Chemical Safety & Compliance Platform
-- PostgreSQL 16 Multi-Tenant Schema with Row-Level Security (RLS)
-- Regulatory alignment: Vietnam Law on Chemicals 69/2025/QH15,
-- Decrees 24/2026/ND-CP, 25/2026/ND-CP, 26/2026/ND-CP,
-- QCVN 02:2019/BYT, QCVN 03:2019/BYT, QCVN 40:2021/BTNMT,
-- and PRC GB 12268 / GB 30000 series.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. Tenants (Organization / Factory Accounts)
-- ----------------------------------------------------------------------------
CREATE TABLE tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                TEXT NOT NULL UNIQUE,
    name                TEXT NOT NULL,
    tax_code            TEXT,
    industrial_park     TEXT,
    address             TEXT,
    encryption_key_id   TEXT NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. Users (Tenant-Scoped RBAC & TOTP E-Signature Actors)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    email               TEXT NOT NULL,
    full_name           TEXT NOT NULL,
    role                TEXT NOT NULL CHECK (
                            role IN ('ADMIN','EHS','WAREHOUSE','QC','PROCUREMENT','AUDITOR')
                        ),
    totp_enabled        BOOLEAN NOT NULL DEFAULT FALSE,
    totp_secret_enc     BYTEA,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX idx_users_tenant_role ON users (tenant_id, role);

-- ----------------------------------------------------------------------------
-- 3. Chemical Masters (Global Catalog when tenant_id IS NULL, or Tenant-Custom)
-- ----------------------------------------------------------------------------
CREATE TABLE chemical_masters (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                   UUID REFERENCES tenants(id) ON DELETE RESTRICT,
    slug                        TEXT NOT NULL,
    cas_number                  TEXT NOT NULL,
    hs_code                     TEXT,
    un_number                   TEXT,
    formula                     TEXT NOT NULL,
    name_vi                     TEXT NOT NULL,
    name_en                     TEXT NOT NULL,
    name_zh                     TEXT NOT NULL,
    ghs_signal                  TEXT CHECK (ghs_signal IN ('danger', 'warning', 'none')),
    ghs_pictograms              TEXT[] NOT NULL DEFAULT '{}',
    legal_category              TEXT NOT NULL CHECK (
                                    legal_category IN (
                                        'PROHIBITED',
                                        'SPECIAL_CONTROL_1',
                                        'SPECIAL_CONTROL_2',
                                        'CONDITIONAL',
                                        'STANDARD'
                                    )
                                ),
    legal_basis                 TEXT[] NOT NULL DEFAULT '{}',
    precursor_threshold_pct     NUMERIC(5,2) CHECK (
                                    precursor_threshold_pct IS NULL
                                    OR (precursor_threshold_pct >= 0 AND precursor_threshold_pct <= 100)
                                ),
    storage_compatibility_group TEXT NOT NULL,
    aqueous_dilutable           BOOLEAN NOT NULL DEFAULT FALSE,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_chemical_masters_global_slug
    ON chemical_masters (slug)
    WHERE tenant_id IS NULL;

CREATE UNIQUE INDEX uq_chemical_masters_tenant_slug
    ON chemical_masters (tenant_id, slug)
    WHERE tenant_id IS NOT NULL;

CREATE INDEX idx_chemical_masters_cas ON chemical_masters (cas_number);
CREATE INDEX idx_chemical_masters_legal ON chemical_masters (legal_category);

-- ----------------------------------------------------------------------------
-- 4. SDS Versions (Supplier Safety Data Sheets & Human-Verified Extracts)
-- ----------------------------------------------------------------------------
CREATE TABLE sds_versions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    chemical_id     UUID NOT NULL REFERENCES chemical_masters(id) ON DELETE RESTRICT,
    version_tag     TEXT NOT NULL,
    supplier_name   TEXT NOT NULL,
    origin_country  TEXT,
    issue_date      DATE,
    file_sha256     TEXT NOT NULL,
    storage_uri     TEXT NOT NULL,
    extracted_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
    verified_by     UUID REFERENCES users(id) ON DELETE RESTRICT,
    status          TEXT NOT NULL DEFAULT 'PENDING_CONFIRMATION' CHECK (
                        status IN ('PENDING_CONFIRMATION','ACTIVE','ARCHIVED')
                    ),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sds_versions_tenant_chem_status
    ON sds_versions (tenant_id, chemical_id, status);

-- ----------------------------------------------------------------------------
-- 5. Tenant Licenses (Decree 24/25/26-2026 Permits & Annual Quotas)
-- ----------------------------------------------------------------------------
CREATE TABLE tenant_licenses (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    license_number          TEXT NOT NULL,
    license_type            TEXT NOT NULL CHECK (
                                license_type IN (
                                    'SPECIAL_CONTROL_G1',
                                    'SPECIAL_CONTROL_G2',
                                    'CONDITIONAL_CERTIFICATE',
                                    'INCIDENT_PREVENTION_PLAN',
                                    'PRECURSOR_IMPORT_PERMIT'
                                )
                            ),
    issued_by               TEXT NOT NULL,
    covered_cas_list        TEXT[] NOT NULL DEFAULT '{}',
    max_annual_quota_kg     NUMERIC(14,3) CHECK (
                                max_annual_quota_kg IS NULL OR max_annual_quota_kg >= 0
                            ),
    issued_date             DATE NOT NULL,
    expiry_date             DATE,
    transition_deadline     DATE,
    status                  TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (
                                status IN ('ACTIVE','EXPIRED','SUSPENDED','REVOKED','TRANSITION_GRACE')
                            ),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_licenses_number UNIQUE (tenant_id, license_number)
);

CREATE INDEX idx_tenant_licenses_tenant_status
    ON tenant_licenses (tenant_id, status, expiry_date);

-- ----------------------------------------------------------------------------
-- 6. Import Dossiers (CN -> VN Cross-Border Customs & Pre-Import Compliance)
-- ----------------------------------------------------------------------------
CREATE TABLE import_dossiers (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                   UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    dossier_code                TEXT NOT NULL,
    supplier_cn_name            TEXT NOT NULL,
    export_port_cn              TEXT,
    import_port_vn              TEXT,
    hs_code                     TEXT NOT NULL,
    cas_number                  TEXT NOT NULL,
    quantity_kg                 NUMERIC(14,3) NOT NULL CHECK (quantity_kg > 0),
    co_form_e_number            TEXT,
    customs_declaration_status  TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
                                    customs_declaration_status IN (
                                        'DRAFT','SUBMITTED','INSPECTING','CLEARED','HOLD','REJECTED'
                                    )
                                ),
    checklist_json              JSONB NOT NULL DEFAULT '{}'::jsonb,
    approval_status             TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
                                    approval_status IN ('DRAFT','PENDING_COMPLIANCE','APPROVED','REJECTED')
                                ),
    created_by                  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_import_dossiers_code UNIQUE (tenant_id, dossier_code)
);

CREATE INDEX idx_import_dossiers_tenant_status
    ON import_dossiers (tenant_id, approval_status, customs_declaration_status);

-- ----------------------------------------------------------------------------
-- 7. Warehouse Zones (Segregated Storage & Compatibility Matrix Enforcement)
-- ----------------------------------------------------------------------------
CREATE TABLE warehouse_zones (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    warehouse_name          TEXT NOT NULL,
    zone_code               TEXT NOT NULL,
    compatibility_group     TEXT NOT NULL,
    adjacent_zone_codes     TEXT[] NOT NULL DEFAULT '{}',
    max_capacity_kg         NUMERIC(14,3) NOT NULL CHECK (max_capacity_kg > 0),
    ventilation_type        TEXT NOT NULL,
    secondary_containment   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_warehouse_zones_code UNIQUE (tenant_id, warehouse_name, zone_code)
);

CREATE INDEX idx_warehouse_zones_tenant_group
    ON warehouse_zones (tenant_id, compatibility_group);

-- ----------------------------------------------------------------------------
-- 8. Inventory Lots (Physical Chemical Stock & Container Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE inventory_lots (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    lot_number          TEXT NOT NULL,
    chemical_id         UUID NOT NULL REFERENCES chemical_masters(id) ON DELETE RESTRICT,
    zone_id             UUID NOT NULL REFERENCES warehouse_zones(id) ON DELETE RESTRICT,
    concentration_pct   NUMERIC(5,2) NOT NULL CHECK (concentration_pct > 0 AND concentration_pct <= 100),
    quantity_kg         NUMERIC(14,3) NOT NULL CHECK (quantity_kg >= 0),
    container_material  TEXT NOT NULL,
    supplier_batch_cn   TEXT,
    received_date       DATE NOT NULL,
    expiry_date         DATE,
    status              TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (
                            status IN ('AVAILABLE','QUARANTINE','DEPLETED','EXPIRED')
                        ),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_inventory_lots_number UNIQUE (tenant_id, lot_number)
);

CREATE INDEX idx_inventory_lots_tenant_chem_zone
    ON inventory_lots (tenant_id, chemical_id, zone_id, status);

-- ----------------------------------------------------------------------------
-- 9. QC Dilution SOPs (Approved Aqueous Dilution Standard Operating Procedures)
-- ----------------------------------------------------------------------------
CREATE TABLE qc_dilution_sops (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    sop_code            TEXT NOT NULL,
    title               TEXT NOT NULL,
    chemical_id         UUID NOT NULL REFERENCES chemical_masters(id) ON DELETE RESTRICT,
    source_conc_pct     NUMERIC(5,2) NOT NULL CHECK (source_conc_pct > 0 AND source_conc_pct <= 100),
    target_conc_pct     NUMERIC(5,2) NOT NULL CHECK (target_conc_pct > 0 AND target_conc_pct <= 100),
    target_volume_L     NUMERIC(12,4) NOT NULL CHECK (target_volume_L > 0),
    status              TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
                            status IN ('DRAFT','PENDING_APPROVAL','APPROVED','REVOKED')
                        ),
    created_by          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by         UUID REFERENCES users(id) ON DELETE RESTRICT,
    approved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_qc_dilution_sops_code UNIQUE (tenant_id, sop_code),
    CONSTRAINT chk_qc_dilution_sops_conc CHECK (target_conc_pct <= source_conc_pct)
);

CREATE INDEX idx_qc_dilution_sops_tenant_chem
    ON qc_dilution_sops (tenant_id, chemical_id, status);

-- ----------------------------------------------------------------------------
-- 10. QC Work Orders (Batch Execution & TOTP E-Signed Verification Records)
-- ----------------------------------------------------------------------------
CREATE TABLE qc_work_orders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    work_order_code         TEXT NOT NULL,
    sop_id                  UUID NOT NULL REFERENCES qc_dilution_sops(id) ON DELETE RESTRICT,
    source_lot_id           UUID NOT NULL REFERENCES inventory_lots(id) ON DELETE RESTRICT,
    calculated_recipe_json  JSONB NOT NULL,
    measured_conc_pct       NUMERIC(5,2) CHECK (
                                measured_conc_pct IS NULL
                                OR (measured_conc_pct >= 0 AND measured_conc_pct <= 100)
                            ),
    measured_density        NUMERIC(8,4) CHECK (measured_density IS NULL OR measured_density > 0),
    measured_ph             NUMERIC(4,2) CHECK (
                                measured_ph IS NULL OR (measured_ph >= -2 AND measured_ph <= 16)
                            ),
    performed_by            UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by             UUID REFERENCES users(id) ON DELETE RESTRICT,
    esignature_hash         TEXT,
    totp_verified           BOOLEAN NOT NULL DEFAULT FALSE,
    status                  TEXT NOT NULL DEFAULT 'DRAFT' CHECK (
                                status IN ('DRAFT','PENDING_APPROVAL','COMPLETED_SIGNED','REJECTED')
                            ),
    signed_at               TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_qc_work_orders_code UNIQUE (tenant_id, work_order_code)
);

CREATE INDEX idx_qc_work_orders_tenant_status
    ON qc_work_orders (tenant_id, sop_id, status);

-- ----------------------------------------------------------------------------
-- 11. Safety Incidents (Spill, Exposure & Near-Miss Reporting)
-- ----------------------------------------------------------------------------
CREATE TABLE safety_incidents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    incident_code       TEXT NOT NULL,
    severity            TEXT NOT NULL CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    chemical_id         UUID REFERENCES chemical_masters(id) ON DELETE RESTRICT,
    zone_id             UUID REFERENCES warehouse_zones(id) ON DELETE RESTRICT,
    summary             TEXT NOT NULL,
    immediate_actions   TEXT NOT NULL,
    root_cause          TEXT,
    status              TEXT NOT NULL DEFAULT 'OPEN' CHECK (
                            status IN ('OPEN','CONTAINED','INVESTIGATING','CAPA_PENDING','CLOSED')
                        ),
    reported_by         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    occurred_at         TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_safety_incidents_code UNIQUE (tenant_id, incident_code)
);

CREATE INDEX idx_safety_incidents_tenant_severity
    ON safety_incidents (tenant_id, severity, status, occurred_at DESC);

-- ----------------------------------------------------------------------------
-- 12. Webhook Subscriptions (Outbound Signed Compliance & Alert Events)
-- ----------------------------------------------------------------------------
CREATE TABLE webhook_subscriptions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    target_url          TEXT NOT NULL,
    signing_secret_enc  BYTEA NOT NULL,
    events              TEXT[] NOT NULL DEFAULT '{}',
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhook_subscriptions_tenant_active
    ON webhook_subscriptions (tenant_id, is_active);

-- ----------------------------------------------------------------------------
-- 13. Audit Logs (Append-Only Hash-Chained Compliance & AI Safety Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    actor_user_id   UUID REFERENCES users(id) ON DELETE RESTRICT,
    actor_role      TEXT,
    action          TEXT NOT NULL,
    entity_type     TEXT NOT NULL,
    entity_id       TEXT,
    metadata_json   JSONB,
    ai_prompt       TEXT,
    ai_response     TEXT,
    ai_blocked      BOOLEAN NOT NULL DEFAULT FALSE,
    prev_hash       TEXT NOT NULL,
    entry_hash      TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_tenant_created
    ON audit_logs (tenant_id, created_at DESC);
CREATE INDEX idx_audit_logs_tenant_entity
    ON audit_logs (tenant_id, entity_type, entity_id);

-- Immutable Audit Log Trigger (Prevents UPDATE and DELETE)
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is immutable and append-only; % operation is prohibited', TG_OP
        USING ERRCODE = '42501';
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_prevent_audit_log_mutation
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_log_mutation();

CREATE TRIGGER trg_prevent_audit_log_truncate
    BEFORE TRUNCATE ON audit_logs
    FOR EACH STATEMENT
    EXECUTE FUNCTION prevent_audit_log_mutation();

-- ============================================================================
-- Row-Level Security (RLS) — Multi-Tenant Isolation
-- Application sessions must set: SET LOCAL app.current_tenant_id = '<tenant-uuid>';
-- ============================================================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tenants
    USING (id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON users
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

-- Global chemical catalog rows (tenant_id IS NULL) are readable by all tenants;
-- tenant-custom chemical rows are isolated per tenant_id for reads and writes.
ALTER TABLE chemical_masters ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON chemical_masters
    FOR SELECT
    USING (
        tenant_id IS NULL
        OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    );
CREATE POLICY tenant_isolation_insert ON chemical_masters
    FOR INSERT
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
CREATE POLICY tenant_isolation_update ON chemical_masters
    FOR UPDATE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
CREATE POLICY tenant_isolation_delete ON chemical_masters
    FOR DELETE
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE sds_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON sds_versions
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE tenant_licenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tenant_licenses
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE import_dossiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON import_dossiers
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE warehouse_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON warehouse_zones
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE inventory_lots ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON inventory_lots
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE qc_dilution_sops ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON qc_dilution_sops
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE qc_work_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON qc_work_orders
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE safety_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON safety_incidents
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE webhook_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON webhook_subscriptions
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON audit_logs
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
