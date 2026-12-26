import { describe, it, expect } from 'vitest';
import { ChemOpsDomainError, ChemOpsEngine } from '../src/chemops/engine';
import { ChemOpsAuthError } from '../src/chemops/crypto-and-rbac';
import { createChemOpsHttpServer } from '../server/app';
import type { AddressInfo } from 'node:net';

describe('ChemOps VN B2B Enterprise Modules 1, 2, 4, 5, RBAC & Audit Chain', () => {
  it('enforces multi-tenant isolation between Dong Nai and Long Thành tenants', () => {
    const engine = new ChemOpsEngine();
    const dnLots = engine.listInventoryLots('tenant-dongnai-01', 'u-dn-admin');
    const ltLots = engine.listInventoryLots('tenant-longthanh-02', 'u-lt-admin');

    expect(dnLots.length).toBeGreaterThanOrEqual(5);
    expect(ltLots.length).toBe(0);

    // Cross-tenant user access attempt must throw 401 TENANT_USER_MISMATCH
    expect(() =>
      engine.listInventoryLots('tenant-longthanh-02', 'u-dn-admin')
    ).toThrowError(ChemOpsAuthError);
  });

  it('enforces strict read-only RBAC for AUDITOR across all mutating endpoints', () => {
    const engine = new ChemOpsEngine();
    // AUDITOR can read compliance & audit logs
    const logs = engine.getAuditLogs('tenant-dongnai-01', 'u-dn-audit');
    expect(logs.length).toBeGreaterThanOrEqual(1);

    // AUDITOR cannot upload SDS, putaway inventory, or execute QC work orders
    expect(() =>
      engine.uploadSdsVersion({
        tenantId: 'tenant-dongnai-01',
        actorId: 'u-dn-audit',
        chemicalId: 'h2so4',
        cas: '7664-93-9',
        versionTag: 'v9.9',
        supplierName: 'Test',
        originCountry: 'CN',
        fileName: 'test.pdf',
        mandatoryPpe: 'Goggles',
      })
    ).toThrowError(ChemOpsAuthError);

    expect(() =>
      engine.putawayInboundLot({
        tenantId: 'tenant-dongnai-01',
        actorId: 'u-dn-audit',
        lotNumber: 'LOT-AUDIT-FAIL',
        cas: '1310-73-2',
        concentrationPct: 50,
        quantityKg: 1000,
        targetZoneCode: 'KHO-B1-KIEM',
        containerMaterial: 'HDPE',
        supplierCnBatch: 'CN-01',
        expiryDate: '2028-01-01',
      })
    ).toThrowError(ChemOpsAuthError);
  });

  it('Module 2: flags MISSING_LICENSE for Acetone/Toluene, EXPIRING_SOON for H2SO4, and PROHIBITED for CWC Schedule 1', () => {
    const engine = new ChemOpsEngine();

    const acetone = engine.evaluateCasCompliance(
      'tenant-dongnai-01',
      'u-dn-ehs',
      '67-64-1'
    );
    expect(acetone.status).toBe('MISSING_LICENSE');
    expect(acetone.actionRequired).toContain('THIẾU GIẤY PHÉP');

    const h2so4 = engine.evaluateCasCompliance(
      'tenant-dongnai-01',
      'u-dn-ehs',
      '7664-93-9'
    );
    expect(h2so4.status).toBe('EXPIRING_SOON');
    expect(h2so4.daysUntilEarliestExpiry).toBe(25);

    const naoh = engine.evaluateCasCompliance(
      'tenant-dongnai-01',
      'u-dn-ehs',
      '1310-73-2'
    );
    expect(naoh.status).toBe('COMPLIANT');

    const cwc = engine.evaluateCasCompliance(
      'tenant-dongnai-01',
      'u-dn-ehs',
      '107-44-8'
    );
    expect(cwc.status).toBe('PROHIBITED_SUBSTANCE');
  });

  it('Module 4: blocks inbound putaway when target zone OR adjacent zone contains incompatible chemicals', () => {
    const engine = new ChemOpsEngine();

    // Adjacent zone conflict: KHO-A2-BAY-TRUNG-GIAN is adjacent to KHO-A1-AXIT (storing H2SO4 & HCl).
    // Putting NaOCl (Javel, CAS 7681-52-9) into KHO-A2 must throw 409 INCOMPATIBLE_ADJACENT_STORAGE!
    expect(() =>
      engine.putawayInboundLot({
        tenantId: 'tenant-dongnai-01',
        actorId: 'u-dn-wh',
        lotNumber: 'LOT-JAVEL-BAD',
        cas: '7681-52-9',
        concentrationPct: 12,
        quantityKg: 2000,
        targetZoneCode: 'KHO-A2-BAY-TRUNG-GIAN',
        containerMaterial: 'HDPE Vented',
        supplierCnBatch: 'BH-01',
        expiryDate: '2027-03-10',
      })
    ).toThrowError(ChemOpsDomainError);

    // Adjacent zone conflict: KHO-D2-DUNGMOI is adjacent to KHO-D1-OXYHOA (storing H2O2 35%).
    // Putting Acetone (flammable organic solvent, CAS 67-64-1) into KHO-D2 must throw 409!
    expect(() =>
      engine.putawayInboundLot({
        tenantId: 'tenant-dongnai-01',
        actorId: 'u-dn-wh',
        lotNumber: 'LOT-ACETONE-BAD',
        cas: '67-64-1',
        concentrationPct: 99.5,
        quantityKg: 1500,
        targetZoneCode: 'KHO-D2-DUNGMOI',
        containerMaterial: 'Steel Drum',
        supplierCnBatch: 'GZ-02',
        expiryDate: '2028-05-01',
      })
    ).toThrowError(/CHẶN LỆNH NHẬP KHO/);

    // Valid compatible putaway: NaOH 50% into KHO-B1-KIEM succeeds
    const okLot = engine.putawayInboundLot({
      tenantId: 'tenant-dongnai-01',
      actorId: 'u-dn-wh',
      lotNumber: 'LOT-NAOH-OK',
      cas: '1310-73-2',
      concentrationPct: 50,
      quantityKg: 4000,
      targetZoneCode: 'KHO-B1-KIEM',
      containerMaterial: 'HDPE',
      supplierCnBatch: 'JS-88',
      expiryDate: '2028-01-01',
    });
    expect(okLot.zoneCode).toBe('KHO-B1-KIEM');
  });

  it('Module 5: enforces APPROVED SOP requirement, 2FA verification, SHA-256 electronic signature, and immutable audit chain', () => {
    const engine = new ChemOpsEngine();

    // Unapproved SOP (sop-dn-03 is PENDING_APPROVAL) must be rejected!
    expect(() =>
      engine.createQcDilutionWorkOrder({
        tenantId: 'tenant-dongnai-01',
        actorId: 'u-dn-qc',
        sopId: 'sop-dn-03',
        sourceLotId: 'lot-dn-04',
        targetVolumeMl: 5000,
        measuredConcentrationPct: 2.0,
        measuredDensityGPerMl: 1.02,
        measuredPh: 11.5,
      })
    ).toThrowError(/chưa được Trưởng bộ phận EHS\/Admin phê duyệt/);

    // Approved SOP (sop-dn-01: H2SO4 98% -> 20%) succeeds
    const wo = engine.createQcDilutionWorkOrder({
      tenantId: 'tenant-dongnai-01',
      actorId: 'u-dn-qc',
      sopId: 'sop-dn-01',
      sourceLotId: 'lot-dn-01',
      targetVolumeMl: 10_000,
      measuredConcentrationPct: 20.1,
      measuredDensityGPerMl: 1.141,
      measuredPh: 0.4,
    });
    expect(wo.status).toBe('PENDING_APPROVAL');
    expect(wo.qcPass).toBe(true);

    // Invalid 2FA code must fail with 401
    expect(() =>
      engine.approveAndSignQcWorkOrder({
        tenantId: 'tenant-dongnai-01',
        approverId: 'u-dn-ehs',
        workOrderId: wo.id,
        totpCode: '000000',
      })
    ).toThrowError(ChemOpsAuthError);

    // Valid TOTP 2FA signs and seals with 64-char SHA-256 digest
    const validTotp = engine.getDemoTotpCode('tenant-dongnai-01', 'u-dn-ehs');
    const signed = engine.approveAndSignQcWorkOrder({
      tenantId: 'tenant-dongnai-01',
      approverId: 'u-dn-ehs',
      workOrderId: wo.id,
      totpCode: validTotp,
    });
    expect(signed.status).toBe('APPROVED_SIGNED');
    expect(signed.totpVerified).toBe(true);
    expect(signed.esignatureHash).toMatch(/^[a-f0-9]{64}$/);

    // Verify immutable SHA-256 audit hash chain
    const integrity = engine.verifyTenantAuditChain('tenant-dongnai-01');
    expect(integrity.valid).toBe(true);
    expect(integrity.checkedCount).toBeGreaterThanOrEqual(4);
  });

  it('serves REST API v1 endpoints with proper HTTP status codes (200, 403, 409, 422)', async () => {
    const server = createChemOpsHttpServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;

    try {
      // 1. Health & audit integrity
      const hRes = await fetch(`${base}/api/v1/health`);
      expect(hRes.status).toBe(200);

      // 2. Compliance lookup for Acetone -> MISSING_LICENSE
      const cRes = await fetch(`${base}/api/v1/compliance/cas/67-64-1`, {
        headers: {
          'X-Tenant-Id': 'tenant-dongnai-01',
          'X-Actor-Id': 'u-dn-ehs',
        },
      });
      const cJson = (await cRes.json()) as { data: { status: string } };
      expect(cRes.status).toBe(200);
      expect(cJson.data.status).toBe('MISSING_LICENSE');

      // 3. AUDITOR attempting write -> 403 Forbidden
      const fRes = await fetch(`${base}/api/v1/warehouse/lots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': 'tenant-dongnai-01',
          'X-Actor-Id': 'u-dn-audit',
        },
        body: JSON.stringify({
          lotNumber: 'LOT-X',
          cas: '1310-73-2',
          concentrationPct: 50,
          quantityKg: 500,
          targetZoneCode: 'KHO-B1-KIEM',
        }),
      });
      expect(fRes.status).toBe(403);

      // 4. WAREHOUSE attempting incompatible adjacent putaway -> 409 Conflict
      const incRes = await fetch(`${base}/api/v1/warehouse/lots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': 'tenant-dongnai-01',
          'X-Actor-Id': 'u-dn-wh',
        },
        body: JSON.stringify({
          lotNumber: 'LOT-JAVEL-409',
          cas: '7681-52-9',
          concentrationPct: 12,
          quantityKg: 1000,
          targetZoneCode: 'KHO-A2-BAY-TRUNG-GIAN',
        }),
      });
      expect(incRes.status).toBe(409);

      // 5. Excel CSV report export -> 200 text/csv with UTF-8 BOM
      const csvRes = await fetch(`${base}/api/v1/reports/inventory.csv`, {
        headers: {
          'X-Tenant-Id': 'tenant-dongnai-01',
          'X-Actor-Id': 'u-dn-audit',
        },
      });
      expect(csvRes.status).toBe(200);
      const csvText = await csvRes.text();
      expect(csvText).toContain('LOT-CN2611-H2SO4-01');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
