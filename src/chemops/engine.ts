import { getGroupAChemicalById } from '../data/registry';
import { calculateDilution } from '../lib/chemistry/dilution';
import {
  runChemOpsAiAssistant,
  type AiAssistantResponse,
} from './ai-assistant';
import {
  assertRolePermission,
  ChemOpsAuthError,
  generateCurrentTotpCode,
  hmacSha256Hex,
  sha256Hex,
  verifyTotpCode,
} from './crypto-and-rbac';
import {
  CAS_REGULATORY_CATALOG,
  SEED_IMPORT_DOSSIERS,
  SEED_INCIDENTS,
  SEED_INVENTORY_LOTS,
  SEED_QC_SOPS,
  SEED_SDS_VERSIONS,
  SEED_SUPPLIER_QUOTES,
  SEED_TENANT_LICENSES,
  SEED_TENANTS,
  SEED_USERS,
  SEED_WAREHOUSE_ZONES,
  SEED_WEBHOOKS,
} from './seed-dongnai';
import type {
  AuditLogEntry,
  CasRegulatoryRule,
  ChemOpsUser,
  ComplianceEvaluation,
  ImportDossier,
  InventoryLot,
  QcDilutionSop,
  QcDilutionWorkOrder,
  SafetyIncidentRecord,
  SdsVersionRecord,
  StorageCompatGroup,
  SupplierQuote,
  Tenant,
  TenantLicense,
  WarehouseZone,
  WebhookEventDelivery,
  WebhookSubscription,
} from './types';

export class ChemOpsDomainError extends Error {
  public readonly statusCode: 400 | 404 | 409 | 422;
  public readonly code: string;

  constructor(
    statusCode: 400 | 404 | 409 | 422,
    code: string,
    message: string
  ) {
    super(message);
    this.name = 'ChemOpsDomainError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

// Symmetric warehouse storage incompatibility rules
const INCOMPATIBLE_STORAGE_PAIRS: ReadonlyArray<
  [StorageCompatGroup, StorageCompatGroup, string]
> = [
  [
    'strong_acids',
    'hypochlorites',
    'NGUY CƠ SINH KHÍ ĐỘC CL₂: Tuyệt đối không xếp Nước Javel (NaOCl) chung hoặc sát vách khu vực Axit (HCl, H₂SO₄, HNO₃)!',
  ],
  [
    'ammonia',
    'hypochlorites',
    'NGUY CƠ SINH HƠI CHLORAMINE ĐỘC: Tuyệt đối không xếp Nước Javel (NaOCl) chung hoặc sát vách Dung dịch Amoniac (NH₃·H₂O)!',
  ],
  [
    'strong_oxidizers',
    'organic_solvents',
    'NGUY CƠ CHÁY NỔ OXY HÓA – NHIÊN LIỆU: Tuyệt đối không xếp Chất oxy hóa mạnh (H₂O₂, KMnO₄) chung hoặc sát vách Dung môi hữu cơ dễ cháy (Acetone, Toluene, Xylene, Cồn)!',
  ],
  [
    'strong_acids',
    'strong_alkalis',
    'NGUY CƠ PHẢN ỨNG TỎA NHIỆT SÔI BẮN MẠNH: Không xếp Axit đặc chung khoang hoặc chung rãnh thu gom tràn đổ với Kiềm đặc (NaOH)!',
  ],
  [
    'strong_acids',
    'ammonia',
    'TƯƠNG KỴ HƠI AXIT – AMONIAC: Tạo khói mù muối amoni dày đặc và tỏa nhiệt khi rò rỉ.',
  ],
  [
    'strong_oxidizers',
    'ammonia',
    'TƯƠNG KỴ OXY HÓA – AMONIAC: Nguy cơ phân hủy tỏa nhiệt và sinh khí độc.',
  ],
];

function checkGroupPairIncompatibility(
  a: StorageCompatGroup,
  b: StorageCompatGroup
): string | null {
  for (const [g1, g2, reason] of INCOMPATIBLE_STORAGE_PAIRS) {
    if ((a === g1 && b === g2) || (a === g2 && b === g1)) {
      return reason;
    }
  }
  return null;
}

export class ChemOpsEngine {
  private tenants: Tenant[] = structuredClone(SEED_TENANTS);
  private users: ChemOpsUser[] = structuredClone(SEED_USERS);
  private regulatoryCatalog: CasRegulatoryRule[] = structuredClone(
    CAS_REGULATORY_CATALOG
  );
  private sdsVersions: SdsVersionRecord[] = structuredClone(SEED_SDS_VERSIONS);
  private licenses: TenantLicense[] = structuredClone(SEED_TENANT_LICENSES);
  private zones: WarehouseZone[] = structuredClone(SEED_WAREHOUSE_ZONES);
  private lots: InventoryLot[] = structuredClone(SEED_INVENTORY_LOTS);
  private sops: QcDilutionSop[] = structuredClone(SEED_QC_SOPS);
  private workOrders: QcDilutionWorkOrder[] = [];
  private importDossiers: ImportDossier[] = structuredClone(
    SEED_IMPORT_DOSSIERS
  );
  private incidents: SafetyIncidentRecord[] = structuredClone(SEED_INCIDENTS);
  private quotes: SupplierQuote[] = structuredClone(SEED_SUPPLIER_QUOTES);
  private webhooks: WebhookSubscription[] = structuredClone(SEED_WEBHOOKS);
  private webhookDeliveries: WebhookEventDelivery[] = [];

  // Append-only hash-chained audit ledger
  private auditLedger: AuditLogEntry[] = [];
  private aiPromptsByUser = new Map<string, string[]>();
  private aiBlockedCountByUser = new Map<string, number>();

  private referenceToday = '2026-12-26';

  constructor() {
    // Genesis audit record for Tenant 1
    this.appendAudit({
      tenantId: 'tenant-dongnai-01',
      actorUserId: 'u-dn-admin',
      actorName: 'Hệ thống Khởi tạo ChemOps VN',
      actorRole: 'ADMIN',
      action: 'SYSTEM_GENESIS_SEED',
      entityType: 'TENANT_WORKSPACE',
      entityId: 'tenant-dongnai-01',
      summary:
        'Khởi tạo không gian dữ liệu Kho Hóa chất KCN Biên Hòa 2 (Đồng Nai) với mã hóa AES-256 và sổ nhật ký chuỗi băm SHA-256 bất biến.',
    });
  }

  public getTenants(): Tenant[] {
    return this.tenants;
  }

  public renameTenantWorkspace(
    tenantId: string,
    actorId: string,
    newName: string
  ): Tenant {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'compliance:manage_license');
    const clean = newName.trim();
    if (!clean) {
      throw new ChemOpsDomainError(
        422,
        'INVALID_WORKSPACE_NAME',
        'Tên không gian làm việc không được để trống.'
      );
    }
    const t = this.tenants.find((x) => x.id === tenantId);
    if (!t) {
      throw new ChemOpsDomainError(
        404,
        'TENANT_NOT_FOUND',
        'Không tìm thấy không gian làm việc.'
      );
    }
    t.name = clean;
    this.appendAudit({
      tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'WORKSPACE_RENAMED',
      entityType: 'TENANT_WORKSPACE',
      entityId: tenantId,
      summary: `Cập nhật tên không gian làm việc thành "${clean}".`,
    });
    return t;
  }

  public getUsersForTenant(tenantId: string): ChemOpsUser[] {
    return this.users.filter((u) => u.tenantId === tenantId);
  }

  public authenticateActor(tenantId: string, userId: string): ChemOpsUser {
    const user = this.users.find(
      (u) => u.id === userId && u.tenantId === tenantId
    );
    if (!user) {
      throw new ChemOpsAuthError(
        401,
        'TENANT_USER_MISMATCH',
        'Người dùng không tồn tại hoặc không thuộc không gian dữ liệu (Tenant) hiện tại.'
      );
    }
    return user;
  }

  public getDemoTotpCode(tenantId: string, userId: string): string {
    const user = this.authenticateActor(tenantId, userId);
    return generateCurrentTotpCode(user.totpSecretSeed);
  }

  private appendAudit(params: {
    tenantId: string;
    actorUserId: string;
    actorName: string;
    actorRole: ChemOpsUser['role'];
    action: string;
    entityType: string;
    entityId: string;
    summary: string;
    aiPrompt?: string;
    aiResponse?: string;
    aiBlocked?: boolean;
    securityAlertFlag?: boolean;
  }): AuditLogEntry {
    const tenantEntries = this.auditLedger.filter(
      (e) => e.tenantId === params.tenantId
    );
    const prevHash =
      tenantEntries.length > 0
        ? tenantEntries[tenantEntries.length - 1].entryHash
        : '0'.repeat(64);
    const seq = this.auditLedger.length + 1;
    const timestamp = new Date().toISOString();

    const canonicalPayload = JSON.stringify({
      seq,
      timestamp,
      tenantId: params.tenantId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary,
      aiPrompt: params.aiPrompt ?? null,
      aiBlocked: params.aiBlocked ?? false,
      prevHash,
    });
    const entryHash = sha256Hex(canonicalPayload);

    const entry: AuditLogEntry = {
      seq,
      timestamp,
      ...params,
      prevHash,
      entryHash,
    };
    // Freeze entry object so even in-memory callers cannot mutate an audit record!
    Object.freeze(entry);
    this.auditLedger.push(entry);
    return entry;
  }

  public getAuditLogs(tenantId: string, actorId: string): AuditLogEntry[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'audit:read');
    return this.auditLedger
      .filter((e) => e.tenantId === tenantId)
      .slice()
      .reverse();
  }

  public verifyTenantAuditChain(tenantId: string): {
    valid: boolean;
    checkedCount: number;
    latestHash: string;
  } {
    const entries = this.auditLedger.filter((e) => e.tenantId === tenantId);
    let expectedPrev = '0'.repeat(64);
    for (const e of entries) {
      if (e.prevHash !== expectedPrev) {
        return {
          valid: false,
          checkedCount: entries.length,
          latestHash: e.entryHash,
        };
      }
      const recomputed = sha256Hex(
        JSON.stringify({
          seq: e.seq,
          timestamp: e.timestamp,
          tenantId: e.tenantId,
          actorUserId: e.actorUserId,
          actorRole: e.actorRole,
          action: e.action,
          entityType: e.entityType,
          entityId: e.entityId,
          summary: e.summary,
          aiPrompt: e.aiPrompt ?? null,
          aiBlocked: e.aiBlocked ?? false,
          prevHash: e.prevHash,
        })
      );
      if (recomputed !== e.entryHash) {
        return {
          valid: false,
          checkedCount: entries.length,
          latestHash: e.entryHash,
        };
      }
      expectedPrev = e.entryHash;
    }
    return {
      valid: true,
      checkedCount: entries.length,
      latestHash: expectedPrev,
    };
  }

  private dispatchWebhook(
    tenantId: string,
    event: string,
    payload: Record<string, unknown>
  ): void {
    const subs = this.webhooks.filter(
      (w) => w.tenantId === tenantId && w.active && w.events.includes(event)
    );
    const payloadJson = JSON.stringify({
      event,
      tenantId,
      occurredAt: new Date().toISOString(),
      data: payload,
    });
    for (const sub of subs) {
      const sig = hmacSha256Hex(`secret_${sub.id}_${tenantId}`, payloadJson);
      this.webhookDeliveries.unshift({
        id: `whd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tenantId,
        event,
        targetUrl: sub.targetUrl,
        hmacSha256Signature: `sha256=${sig}`,
        payloadJson,
        deliveredAt: new Date().toISOString(),
      });
    }
  }

  public getWebhookDeliveries(tenantId: string): WebhookEventDelivery[] {
    return this.webhookDeliveries.filter((d) => d.tenantId === tenantId);
  }

  // =========================================================================
  // MODULE 1: CHEMICAL MASTER & VERSIONED SDS
  // =========================================================================
  public getRegulatoryCatalog(): CasRegulatoryRule[] {
    return this.regulatoryCatalog;
  }

  public listSdsVersions(tenantId: string, actorId: string): SdsVersionRecord[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'catalog:read');
    return this.sdsVersions.filter((s) => s.tenantId === tenantId);
  }

  public uploadSdsVersion(params: {
    tenantId: string;
    actorId: string;
    chemicalId: string;
    cas: string;
    versionTag: string;
    supplierName: string;
    originCountry: SdsVersionRecord['originCountry'];
    fileName: string;
    mandatoryPpe: string;
  }): SdsVersionRecord {
    const actor = this.authenticateActor(params.tenantId, params.actorId);
    assertRolePermission(actor.role, 'catalog:write_sds');

    const record: SdsVersionRecord = {
      id: `sds-${Date.now()}`,
      tenantId: params.tenantId,
      chemicalId: params.chemicalId,
      cas: params.cas,
      versionTag: params.versionTag,
      supplierName: params.supplierName,
      originCountry: params.originCountry,
      issueDate: this.referenceToday,
      effectiveUntil: '2029-12-26',
      fileSha256: sha256Hex(`${params.fileName}:${params.versionTag}:${Date.now()}`),
      fileName: params.fileName,
      extractedSummary: {
        ghsPictograms: ['GHS05'],
        signalWord: 'NGUY HIỂM (DANGER)',
        flashPoint: 'Theo Mục 9 SDS đính kèm',
        mandatoryPpe: params.mandatoryPpe,
        emergencyPhone: '+84-251-3836-xxx',
      },
      status: 'PENDING_CONFIRMATION',
    };
    this.sdsVersions.unshift(record);

    this.appendAudit({
      tenantId: params.tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'SDS_VERSION_UPLOADED',
      entityType: 'SDS_VERSION',
      entityId: record.id,
      summary: `Tải lên SDS phiên bản ${params.versionTag} cho CAS ${params.cas} (${params.supplierName}) — trạng thái PENDING_CONFIRMATION.`,
    });

    return record;
  }

  public confirmSdsVersion(
    tenantId: string,
    actorId: string,
    sdsId: string
  ): SdsVersionRecord {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'catalog:write_sds');

    const target = this.sdsVersions.find(
      (s) => s.id === sdsId && s.tenantId === tenantId
    );
    if (!target) {
      throw new ChemOpsDomainError(404, 'SDS_NOT_FOUND', 'Không tìm thấy bản ghi SDS.');
    }

    // Archive older active versions for the same CAS in this tenant
    for (const s of this.sdsVersions) {
      if (s.tenantId === tenantId && s.cas === target.cas && s.status === 'ACTIVE') {
        s.status = 'ARCHIVED';
      }
    }
    target.status = 'ACTIVE';
    target.confirmedByUserId = actor.id;

    this.appendAudit({
      tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'SDS_VERSION_CONFIRMED_ACTIVE',
      entityType: 'SDS_VERSION',
      entityId: target.id,
      summary: `Xác nhận kích hoạt SDS ${target.versionTag} (${target.fileName}) cho CAS ${target.cas} và lưu trữ phiên bản cũ.`,
    });
    return target;
  }

  // =========================================================================
  // MODULE 2: VIETNAM 2025/2026 COMPLIANCE & LICENSE CROSS-CHECK
  // =========================================================================
  public listTenantLicenses(tenantId: string, actorId: string): TenantLicense[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'compliance:read');
    return this.licenses.filter((l) => l.tenantId === tenantId);
  }

  public evaluateCasCompliance(
    tenantId: string,
    actorId: string,
    casInput: string
  ): ComplianceEvaluation {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'compliance:read');

    const cas = casInput.trim();
    const rule = this.regulatoryCatalog.find((r) => r.cas === cas);
    if (!rule) {
      return {
        cas,
        chemicalName: `CAS ${cas} (Chưa có trong danh mục kiểm soát cài sẵn)`,
        legalCategory: 'STANDARD',
        legalBasis: ['Luật Hóa chất 69/2025/QH15 — Cần đối chiếu Phụ lục Nghị định 24/2026/NĐ-CP'],
        status: 'COMPLIANT',
        matchedLicenses: [],
        missingLicenseTypes: [],
        daysUntilEarliestExpiry: null,
        transitionAlert:
          'Cần xác nhận lại mã CAS trên SDS gốc và tra cứu Phụ lục Nghị định 24/2026/NĐ-CP với Sở Công Thương.',
        actionRequired: 'Lưu hồ sơ SDS và khai báo nhập khẩu nếu thuộc Chương 28/29.',
      };
    }

    if (rule.legalCategory === 'PROHIBITED') {
      return {
        cas: rule.cas,
        chemicalName: rule.nameVi,
        legalCategory: 'PROHIBITED',
        legalBasis: rule.legalBasis,
        status: 'PROHIBITED_SUBSTANCE',
        matchedLicenses: [],
        missingLicenseTypes: [],
        daysUntilEarliestExpiry: null,
        transitionAlert: rule.transitionMilestone,
        actionRequired:
          'CẤM TUYỆT ĐỐI nhập khẩu, sản xuất, kinh doanh thương mại theo Luật Hóa chất 69/2025/QH15.',
      };
    }

    const tenantLics = this.licenses.filter(
      (l) => l.tenantId === tenantId && l.coveredCasList.includes(rule.cas)
    );
    const todayMs = new Date(this.referenceToday).getTime();

    const missingTypes = rule.requiredLicenseTypes.filter(
      (reqType) => !tenantLics.some((l) => l.licenseType === reqType)
    );

    let earliestDays: number | null = null;
    let hasExpired = false;
    for (const lic of tenantLics) {
      const diffDays = Math.ceil(
        (new Date(lic.expiryDate).getTime() - todayMs) / 86_400_000
      );
      if (diffDays < 0) hasExpired = true;
      if (earliestDays === null || diffDays < earliestDays) {
        earliestDays = diffDays;
      }
    }

    if (missingTypes.length > 0) {
      this.dispatchWebhook(tenantId, 'compliance.missing_license', {
        cas: rule.cas,
        chemicalName: rule.nameVi,
        missingLicenseTypes: missingTypes,
      });
      return {
        cas: rule.cas,
        chemicalName: rule.nameVi,
        legalCategory: rule.legalCategory,
        legalBasis: rule.legalBasis,
        status: 'MISSING_LICENSE',
        matchedLicenses: tenantLics,
        missingLicenseTypes: missingTypes,
        daysUntilEarliestExpiry: earliestDays,
        transitionAlert: rule.transitionMilestone,
        actionRequired: `⛔ THIẾU GIẤY PHÉP: Doanh nghiệp chưa có [${missingTypes.join(
          ', '
        )}] bao phủ mã CAS ${
          rule.cas
        }. Chặn thông quan / mua bán cho tới khi bổ sung giấy phép hợp lệ!`,
      };
    }

    if (hasExpired) {
      return {
        cas: rule.cas,
        chemicalName: rule.nameVi,
        legalCategory: rule.legalCategory,
        legalBasis: rule.legalBasis,
        status: 'EXPIRED_LICENSE',
        matchedLicenses: tenantLics,
        missingLicenseTypes: [],
        daysUntilEarliestExpiry: earliestDays,
        transitionAlert: rule.transitionMilestone,
        actionRequired: '⛔ GIẤY PHÉP ĐÃ HẾT HẠN: Dừng giao dịch và gia hạn ngay theo NĐ 26/2026/NĐ-CP.',
      };
    }

    if (earliestDays !== null && earliestDays <= 45) {
      return {
        cas: rule.cas,
        chemicalName: rule.nameVi,
        legalCategory: rule.legalCategory,
        legalBasis: rule.legalBasis,
        status: 'EXPIRING_SOON',
        matchedLicenses: tenantLics,
        missingLicenseTypes: [],
        daysUntilEarliestExpiry: earliestDays,
        transitionAlert: rule.transitionMilestone,
        actionRequired: `⚠️ SẮP HẾT HẠN (còn ${earliestDays} ngày): Nộp hồ sơ gia hạn tại Cục Hóa chất / Sở Công Thương Đồng Nai ngay.`,
      };
    }

    return {
      cas: rule.cas,
      chemicalName: rule.nameVi,
      legalCategory: rule.legalCategory,
      legalBasis: rule.legalBasis,
      status: 'COMPLIANT',
      matchedLicenses: tenantLics,
      missingLicenseTypes: [],
      daysUntilEarliestExpiry: earliestDays,
      transitionAlert: rule.transitionMilestone,
      actionRequired: 'Đủ giấy phép hiện hành. Duy trì định mức quota và sổ kiểm soát định kỳ.',
    };
  }

  public evaluateAllCatalogForTenant(
    tenantId: string,
    actorId: string
  ): ComplianceEvaluation[] {
    return this.regulatoryCatalog.map((r) =>
      this.evaluateCasCompliance(tenantId, actorId, r.cas)
    );
  }

  // =========================================================================
  // MODULE 3: IMPORT DOSSIERS (CHINA -> VIETNAM FORM E & SINGLE WINDOW)
  // =========================================================================
  public listImportDossiers(tenantId: string, actorId: string): ImportDossier[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'import:read');
    return this.importDossiers.filter((d) => d.tenantId === tenantId);
  }

  // =========================================================================
  // MODULE 4: WAREHOUSE LOTS & INCOMPATIBILITY PUTAWAY BLOCKER
  // =========================================================================
  public listWarehouseZones(tenantId: string, actorId: string): WarehouseZone[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'warehouse:read');
    return this.zones.filter((z) => z.tenantId === tenantId);
  }

  public listInventoryLots(tenantId: string, actorId: string): InventoryLot[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'warehouse:read');
    return this.lots.filter((l) => l.tenantId === tenantId);
  }

  public putawayInboundLot(params: {
    tenantId: string;
    actorId: string;
    lotNumber: string;
    cas: string;
    concentrationPct: number;
    quantityKg: number;
    targetZoneCode: string;
    containerMaterial: string;
    supplierCnBatch: string;
    expiryDate: string;
  }): InventoryLot {
    const actor = this.authenticateActor(params.tenantId, params.actorId);
    assertRolePermission(actor.role, 'warehouse:putaway');

    const rule = this.regulatoryCatalog.find((r) => r.cas === params.cas);
    if (!rule) {
      throw new ChemOpsDomainError(
        422,
        'UNKNOWN_CAS',
        `Mã CAS ${params.cas} chưa được đăng ký trong Danh mục Hóa chất chuẩn của doanh nghiệp.`
      );
    }

    if (rule.legalCategory === 'PROHIBITED') {
      throw new ChemOpsDomainError(
        409,
        'PROHIBITED_CHEMICAL_BLOCKED',
        `CHẶN NHẬP KHO: ${rule.nameVi} thuộc Danh mục Hóa chất Cấm (Luật Hóa chất 69/2025/QH15).`
      );
    }

    const zone = this.zones.find(
      (z) => z.tenantId === params.tenantId && z.zoneCode === params.targetZoneCode
    );
    if (!zone) {
      throw new ChemOpsDomainError(
        404,
        'ZONE_NOT_FOUND',
        `Không tìm thấy vị trí kho ${params.targetZoneCode}.`
      );
    }

    // 1. Check compatibility with target zone's designated group
    const zoneConflict = checkGroupPairIncompatibility(
      rule.storageGroup,
      zone.compatibilityGroup
    );
    if (zoneConflict) {
      this.appendAudit({
        tenantId: params.tenantId,
        actorUserId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        action: 'WAREHOUSE_PUTAWAY_BLOCKED_INCOMPATIBLE',
        entityType: 'INVENTORY_LOT',
        entityId: params.lotNumber,
        summary: `CHẶN LỆNH NHẬP KHO lô ${params.lotNumber} (${rule.nameVi}) vào ${zone.zoneCode}: ${zoneConflict}`,
      });
      this.dispatchWebhook(params.tenantId, 'warehouse.putaway_blocked', {
        lotNumber: params.lotNumber,
        cas: params.cas,
        targetZoneCode: zone.zoneCode,
        reason: zoneConflict,
      });
      throw new ChemOpsDomainError(
        409,
        'INCOMPATIBLE_ZONE_STORAGE',
        `⛔ CHẶN LỆNH NHẬP KHO (${zone.zoneCode}): ${zoneConflict}`
      );
    }

    // 2. Check existing lots inside the SAME zone AND ADJACENT zones!
    const monitoredZones = new Set([zone.zoneCode, ...zone.adjacentZoneCodes]);
    const nearbyLots = this.lots.filter(
      (l) =>
        l.tenantId === params.tenantId &&
        l.status === 'AVAILABLE' &&
        monitoredZones.has(l.zoneCode)
    );

    for (const existing of nearbyLots) {
      const lotConflict = checkGroupPairIncompatibility(
        rule.storageGroup,
        existing.storageGroup
      );
      if (lotConflict) {
        const msg = `⛔ CHẶN LỆNH NHẬP KHO: Vị trí ${zone.zoneCode} nằm chung/sát vách với lô ${existing.lotNumber} (${existing.chemicalName} tại ${existing.zoneCode}). ${lotConflict}`;
        this.appendAudit({
          tenantId: params.tenantId,
          actorUserId: actor.id,
          actorName: actor.fullName,
          actorRole: actor.role,
          action: 'WAREHOUSE_PUTAWAY_BLOCKED_ADJACENT_LOT',
          entityType: 'INVENTORY_LOT',
          entityId: params.lotNumber,
          summary: msg,
        });
        this.dispatchWebhook(params.tenantId, 'warehouse.putaway_blocked', {
          lotNumber: params.lotNumber,
          conflictingLot: existing.lotNumber,
          conflictingZone: existing.zoneCode,
          reason: msg,
        });
        throw new ChemOpsDomainError(
          409,
          'INCOMPATIBLE_ADJACENT_STORAGE',
          msg
        );
      }
    }

    const newLot: InventoryLot = {
      id: `lot-${Date.now()}`,
      tenantId: params.tenantId,
      lotNumber: params.lotNumber,
      chemicalId: rule.chemicalId,
      cas: rule.cas,
      chemicalName: `${rule.nameVi} ${params.concentrationPct}%`,
      storageGroup: rule.storageGroup,
      zoneCode: zone.zoneCode,
      concentrationPct: params.concentrationPct,
      quantityKg: params.quantityKg,
      containerMaterial: params.containerMaterial,
      supplierCnBatch: params.supplierCnBatch,
      receivedDate: this.referenceToday,
      expiryDate: params.expiryDate,
      status: 'AVAILABLE',
    };
    this.lots.unshift(newLot);

    this.appendAudit({
      tenantId: params.tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'WAREHOUSE_PUTAWAY_SUCCESS',
      entityType: 'INVENTORY_LOT',
      entityId: newLot.lotNumber,
      summary: `Nhập kho an toàn lô ${newLot.lotNumber} (${newLot.chemicalName}, ${newLot.quantityKg} kg) vào ${newLot.zoneCode}.`,
    });

    return newLot;
  }

  // =========================================================================
  // MODULE 5: SOP-GOVERNED QC DILUTION & CRYPTOGRAPHIC E-SIGNATURE
  // =========================================================================
  public listQcSops(tenantId: string, actorId: string): QcDilutionSop[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'qc:read');
    return this.sops.filter((s) => s.tenantId === tenantId);
  }

  public listQcWorkOrders(
    tenantId: string,
    actorId: string
  ): QcDilutionWorkOrder[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'qc:read');
    return this.workOrders.filter((w) => w.tenantId === tenantId);
  }

  public approveQcSop(
    tenantId: string,
    actorId: string,
    sopId: string
  ): QcDilutionSop {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'qc:approve_sop');

    const sop = this.sops.find((s) => s.id === sopId && s.tenantId === tenantId);
    if (!sop) {
      throw new ChemOpsDomainError(404, 'SOP_NOT_FOUND', 'Không tìm thấy SOP pha loãng.');
    }
    sop.status = 'APPROVED';
    sop.approvedBy = actor.fullName;
    sop.approvedAt = new Date().toISOString();

    this.appendAudit({
      tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'QC_SOP_APPROVED',
      entityType: 'QC_SOP',
      entityId: sop.sopCode,
      summary: `Phê duyệt SOP pha loãng ${sop.sopCode} (${sop.sourceConcentrationPct}% -> ${sop.targetConcentrationPct}%).`,
    });
    return sop;
  }

  public createQcDilutionWorkOrder(params: {
    tenantId: string;
    actorId: string;
    sopId: string;
    sourceLotId: string;
    targetVolumeMl: number;
    measuredConcentrationPct: number;
    measuredDensityGPerMl: number;
    measuredPh: number;
  }): QcDilutionWorkOrder {
    const actor = this.authenticateActor(params.tenantId, params.actorId);
    assertRolePermission(actor.role, 'qc:execute_workorder');

    const sop = this.sops.find(
      (s) => s.id === params.sopId && s.tenantId === params.tenantId
    );
    if (!sop) {
      throw new ChemOpsDomainError(404, 'SOP_NOT_FOUND', 'Không tìm thấy SOP.');
    }
    if (sop.status !== 'APPROVED') {
      throw new ChemOpsDomainError(
        409,
        'SOP_NOT_APPROVED',
        `CHẶN LỆNH PHA CHẾ: SOP "${sop.sopCode}" đang ở trạng thái "${sop.status}", chưa được Trưởng bộ phận EHS/Admin phê duyệt!`
      );
    }

    const lot = this.lots.find(
      (l) => l.id === params.sourceLotId && l.tenantId === params.tenantId
    );
    if (!lot || lot.status !== 'AVAILABLE') {
      throw new ChemOpsDomainError(
        422,
        'INVALID_SOURCE_LOT',
        'Lô nguyên liệu không tồn tại hoặc không ở trạng thái sẵn sàng (AVAILABLE).'
      );
    }
    if (lot.cas !== sop.cas) {
      throw new ChemOpsDomainError(
        422,
        'LOT_CHEMICAL_MISMATCH',
        `Lô nguyên liệu (${lot.cas}) không khớp với hóa chất quy định trong SOP (${sop.cas}).`
      );
    }

    // Strictly downward dilution via verified deterministic chemistry engine
    if (sop.targetConcentrationPct >= lot.concentrationPct) {
      throw new ChemOpsDomainError(
        422,
        'UP_CONCENTRATION_FORBIDDEN',
        'Chỉ cho phép pha loãng từ nồng độ thương mại xuống nồng độ thấp hơn.'
      );
    }

    const chem = getGroupAChemicalById(sop.chemicalId);
    if (!chem) {
      throw new ChemOpsDomainError(
        422,
        'CHEMICAL_PROFILE_MISSING',
        'Hóa chất không hỗ trợ pha loãng nước trong bộ tính toán xác định.'
      );
    }

    const recipe = calculateDilution({
      chemical: chem,
      mode: 'mass_percent',
      sourceConcentration: lot.concentrationPct,
      targetConcentration: sop.targetConcentrationPct,
      targetAmount: params.targetVolumeMl,
    });

    const qcPass =
      Math.abs(params.measuredConcentrationPct - sop.targetConcentrationPct) <=
      sop.tolerancePct;

    const wo: QcDilutionWorkOrder = {
      id: `wo-${Date.now()}`,
      tenantId: params.tenantId,
      workOrderCode: `WO-QC-${new Date().getFullYear()}-${String(
        this.workOrders.length + 1
      ).padStart(3, '0')}`,
      sopId: sop.id,
      sopCode: sop.sopCode,
      sourceLotId: lot.id,
      sourceLotNumber: lot.lotNumber,
      chemicalId: sop.chemicalId,
      targetVolumeMl: params.targetVolumeMl,
      calculatedRecipe: recipe,
      performedByUserId: actor.id,
      performedByName: actor.fullName,
      measuredConcentrationPct: params.measuredConcentrationPct,
      measuredDensityGPerMl: params.measuredDensityGPerMl,
      measuredPh: params.measuredPh,
      qcPass,
      status: 'PENDING_APPROVAL',
      totpVerified: false,
    };

    this.workOrders.unshift(wo);

    this.appendAudit({
      tenantId: params.tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'QC_WORKORDER_CREATED',
      entityType: 'QC_WORK_ORDER',
      entityId: wo.workOrderCode,
      summary: `Lập phiếu pha loãng ${wo.workOrderCode} theo ${sop.sopCode} từ lô ${lot.lotNumber} (Đo thực tế: ${params.measuredConcentrationPct}%, đạt chuẩn: ${qcPass ? 'PASS' : 'OUT_OF_TOLERANCE'}) — chờ duyệt & ký số.`,
    });

    return wo;
  }

  public approveAndSignQcWorkOrder(params: {
    tenantId: string;
    approverId: string;
    workOrderId: string;
    totpCode: string;
  }): QcDilutionWorkOrder {
    const approver = this.authenticateActor(params.tenantId, params.approverId);
    assertRolePermission(approver.role, 'qc:approve_sign_workorder');

    if (!verifyTotpCode(approver.totpSecretSeed, params.totpCode)) {
      this.appendAudit({
        tenantId: params.tenantId,
        actorUserId: approver.id,
        actorName: approver.fullName,
        actorRole: approver.role,
        action: 'QC_WORKORDER_2FA_FAILED',
        entityType: 'QC_WORK_ORDER',
        entityId: params.workOrderId,
        summary: 'Xác thực 2 lớp (TOTP 2FA) thất bại khi ký điện tử phiếu pha loãng QC.',
      });
      throw new ChemOpsAuthError(
        401,
        'INVALID_TOTP_2FA',
        'Mã xác thực 2 lớp (TOTP 6 chữ số) không hợp lệ hoặc đã hết hạn.'
      );
    }

    const wo = this.workOrders.find(
      (w) => w.id === params.workOrderId && w.tenantId === params.tenantId
    );
    if (!wo) {
      throw new ChemOpsDomainError(
        404,
        'WORKORDER_NOT_FOUND',
        'Không tìm thấy phiếu pha loãng QC.'
      );
    }

    const signedAt = new Date().toISOString();
    const signaturePayload = JSON.stringify({
      workOrderCode: wo.workOrderCode,
      sopCode: wo.sopCode,
      sourceLotNumber: wo.sourceLotNumber,
      sourceMassG: wo.calculatedRecipe.sourceMassG,
      waterMassG: wo.calculatedRecipe.waterMassG,
      measuredConcentrationPct: wo.measuredConcentrationPct,
      performedByUserId: wo.performedByUserId,
      approvedByUserId: approver.id,
      signedAt,
    });

    wo.status = 'APPROVED_SIGNED';
    wo.approvedByUserId = approver.id;
    wo.approvedByName = approver.fullName;
    wo.totpVerified = true;
    wo.signedAt = signedAt;
    wo.esignatureHash = sha256Hex(signaturePayload);

    this.appendAudit({
      tenantId: params.tenantId,
      actorUserId: approver.id,
      actorName: approver.fullName,
      actorRole: approver.role,
      action: 'QC_WORKORDER_ESIGNED',
      entityType: 'QC_WORK_ORDER',
      entityId: wo.workOrderCode,
      summary: `Ký số điện tử (2FA verified) duyệt phiếu ${wo.workOrderCode} — eSig SHA-256: ${wo.esignatureHash.slice(0, 16)}...`,
    });

    this.dispatchWebhook(params.tenantId, 'qc.workorder_signed', {
      workOrderCode: wo.workOrderCode,
      esignatureHash: wo.esignatureHash,
      approvedBy: approver.email,
    });

    return wo;
  }

  // =========================================================================
  // MODULE 6 & 7: INCIDENTS & EXCEL/CSV EXPORT-IMPORT
  // =========================================================================
  public listIncidents(
    tenantId: string,
    actorId: string
  ): SafetyIncidentRecord[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'incident:read');
    return this.incidents.filter((i) => i.tenantId === tenantId);
  }

  public listSupplierQuotes(
    tenantId: string,
    actorId: string
  ): SupplierQuote[] {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'catalog:read');
    return this.quotes.filter((q) => q.tenantId === tenantId);
  }

  /**
   * Exports Tenant Inventory + Compliance Status as UTF-8 BOM CSV (opens cleanly in Microsoft Excel with Vietnamese/Chinese characters!)
   */
  public exportInventoryComplianceExcelCsv(
    tenantId: string,
    actorId: string
  ): string {
    const actor = this.authenticateActor(tenantId, actorId);
    assertRolePermission(actor.role, 'report:export');

    const lots = this.lots.filter((l) => l.tenantId === tenantId);
    const header = [
      'Lot_Number',
      'CAS',
      'Chemical_Name',
      'Concentration_Pct',
      'Quantity_Kg',
      'Warehouse_Zone',
      'CN_Supplier_Batch',
      'Expiry_Date',
      'Legal_Category_2026',
      'License_Compliance_Status',
    ].join(',');

    const rows = lots.map((l) => {
      const comp = this.evaluateCasCompliance(tenantId, actorId, l.cas);
      return [
        l.lotNumber,
        l.cas,
        `"${l.chemicalName.replace(/"/g, '""')}"`,
        l.concentrationPct,
        l.quantityKg,
        l.zoneCode,
        `"${l.supplierCnBatch.replace(/"/g, '""')}"`,
        l.expiryDate,
        comp.legalCategory,
        comp.status,
      ].join(',');
    });

    this.appendAudit({
      tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: 'REPORT_EXPORTED_EXCEL_CSV',
      entityType: 'REPORT',
      entityId: `INV-COMP-${this.referenceToday}`,
      summary: `Xuất báo cáo Excel/CSV tồn kho & đối chiếu giấy phép (${lots.length} lô).`,
    });

    return `\uFEFF${[header, ...rows].join('\n')}`;
  }

  // =========================================================================
  // AI ASSISTANT WITH AUDIT LOGGING & REPEATED-BLOCK ADMIN ESCALATION
  // =========================================================================
  public askAiAssistant(params: {
    tenantId: string;
    actorId: string;
    prompt: string;
    rawSdsText?: string;
    dilutionToolParams?: {
      chemicalId: string;
      sourcePct: number;
      targetPct: number;
      finalVolumeMl: number;
    };
  }): AiAssistantResponse & { securityAlertRaised: boolean } {
    const actor = this.authenticateActor(params.tenantId, params.actorId);
    assertRolePermission(actor.role, 'ai:use');

    const userKey = `${params.tenantId}:${actor.id}`;
    const prior = this.aiPromptsByUser.get(userKey) ?? [];

    const res = runChemOpsAiAssistant(
      {
        tenantId: params.tenantId,
        userId: actor.id,
        prompt: params.prompt,
        sessionPriorPrompts: prior,
        rawSdsText: params.rawSdsText,
        dilutionToolParams: params.dilutionToolParams,
      },
      {
        regulatoryCatalog: this.regulatoryCatalog,
        tenantSdsList: this.sdsVersions.filter(
          (s) => s.tenantId === params.tenantId
        ),
        supplierQuotes: this.quotes.filter(
          (q) => q.tenantId === params.tenantId
        ),
      }
    );

    // Keep sliding window of user prompts for multi-turn split-attack detection
    this.aiPromptsByUser.set(userKey, [...prior.slice(-4), params.prompt]);

    let securityAlertRaised = false;
    if (res.blocked) {
      const count = (this.aiBlockedCountByUser.get(userKey) ?? 0) + 1;
      this.aiBlockedCountByUser.set(userKey, count);
      if (count >= 2) {
        securityAlertRaised = true;
        this.dispatchWebhook(params.tenantId, 'security.ai_repeated_block', {
          userId: actor.id,
          userEmail: actor.email,
          blockedAttempts: count,
          refusalCode: res.refusalCode,
        });
      }
    }

    this.appendAudit({
      tenantId: params.tenantId,
      actorUserId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: res.blocked
        ? securityAlertRaised
          ? 'AI_REQUEST_BLOCKED_ADMIN_ALERT'
          : 'AI_REQUEST_BLOCKED'
        : `AI_ASSISTANT_${res.intent}`,
      entityType: 'AI_CONVERSATION',
      entityId: res.refusalCode ?? res.intent,
      summary: res.blocked
        ? `⛔ Chặn yêu cầu AI vi phạm chính sách (${res.refusalCode})${
            securityAlertRaised
              ? ' — [CẢNH BÁO QUẢN TRỊ VIÊN: LẶP LẠI YÊU CẦU BỊ CẤM!]'
              : ''
          }`
        : `Trợ lý AI xử lý yêu cầu hợp lệ (${res.intent}).`,
      aiPrompt: params.prompt,
      aiResponse: res.answer,
      aiBlocked: res.blocked,
      securityAlertFlag: securityAlertRaised,
    });

    return {
      ...res,
      securityAlertRaised,
    };
  }
}

export const defaultChemOpsEngine = new ChemOpsEngine();
