import type { GhsPictogramCode } from '../types/chemical';
import type { DilutionResult } from '../lib/chemistry/dilution';

export type ChemOpsRole =
  | 'ADMIN'
  | 'EHS'
  | 'WAREHOUSE'
  | 'QC'
  | 'PROCUREMENT'
  | 'AUDITOR';

export type LegalControlCategory =
  | 'PROHIBITED'
  | 'SPECIAL_CONTROL_1'
  | 'SPECIAL_CONTROL_2'
  | 'CONDITIONAL'
  | 'STANDARD';

export type StorageCompatGroup =
  | 'strong_acids'
  | 'strong_alkalis'
  | 'hypochlorites'
  | 'ammonia'
  | 'strong_oxidizers'
  | 'organic_solvents'
  | 'inorganic_salts';

export interface Tenant {
  id: string;
  code: string;
  name: string;
  taxCode: string;
  industrialPark: string;
  province: string;
  encryptionAtRestKeyId: string;
}

export interface ChemOpsUser {
  id: string;
  tenantId: string;
  email: string;
  fullName: string;
  role: ChemOpsRole;
  totpEnabled: boolean;
  totpSecretSeed: string; // Encrypted at rest in DB; demo seed in memory
}

// Module 1: Chemical Master + Versioned SDS
export interface SdsVersionRecord {
  id: string;
  tenantId: string;
  chemicalId: string;
  cas: string;
  versionTag: string;
  supplierName: string;
  originCountry: 'CN' | 'VN' | 'KR' | 'JP' | 'SG';
  issueDate: string;
  effectiveUntil: string;
  fileSha256: string;
  fileName: string;
  extractedSummary: {
    ghsPictograms: GhsPictogramCode[];
    signalWord: string;
    flashPoint: string;
    mandatoryPpe: string;
    emergencyPhone: string;
  };
  status: 'PENDING_CONFIRMATION' | 'ACTIVE' | 'ARCHIVED';
  confirmedByUserId?: string;
}

// Module 2: Vietnam 2025/2026 Legal Compliance & Tenant License Cross-Check
export type LicenseType =
  | 'SPECIAL_CONTROL_G1_PERMIT'
  | 'SPECIAL_CONTROL_G2_PERMIT'
  | 'CONDITIONAL_ELIGIBILITY_CERT'
  | 'PURCHASE_CONTROL_SLIP_REGISTRY'
  | 'INCIDENT_PREVENTION_PLAN';

export interface TenantLicense {
  id: string;
  tenantId: string;
  licenseNumber: string;
  licenseType: LicenseType;
  title: string;
  issuedBy: string;
  coveredCasList: string[];
  maxAnnualQuotaKg: number;
  usedQuotaKg: number;
  issuedDate: string;
  expiryDate: string;
  transitionNote: string;
}

export interface CasRegulatoryRule {
  cas: string;
  chemicalId: string;
  nameVi: string;
  nameEn: string;
  nameZh: string;
  hsCode: string;
  unNumber: string;
  legalCategory: LegalControlCategory;
  legalBasis: string[];
  requiredLicenseTypes: LicenseType[];
  mixtureThresholdPct: number;
  importChapter: '28' | '29' | '38';
  preferentialTariffFormE: string;
  mfnTariff: string;
  storageGroup: StorageCompatGroup;
  transitionMilestone: string;
  verifiedAt: string;
}

export interface ComplianceEvaluation {
  cas: string;
  chemicalName: string;
  legalCategory: LegalControlCategory;
  legalBasis: string[];
  status:
    | 'COMPLIANT'
    | 'EXPIRING_SOON'
    | 'MISSING_LICENSE'
    | 'EXPIRED_LICENSE'
    | 'PROHIBITED_SUBSTANCE';
  matchedLicenses: TenantLicense[];
  missingLicenseTypes: LicenseType[];
  daysUntilEarliestExpiry: number | null;
  transitionAlert: string;
  actionRequired: string;
}

// Module 3: Import Dossier (China -> Vietnam Focus)
export interface ImportDossier {
  id: string;
  tenantId: string;
  dossierCode: string;
  supplierCnName: string;
  exportPortCn: string;
  importPortVn: string;
  cas: string;
  chemicalName: string;
  hsCode: string;
  quantityKg: number;
  coFormENumber: string;
  coFormEValid: boolean;
  tariffApplied: string;
  singleWindowDeclared: boolean;
  complianceStatus: ComplianceEvaluation['status'];
  approvalStatus: 'DRAFT' | 'PENDING_APPROVAL' | 'READY_FOR_CUSTOMS';
  checklist: Array<{ item: string; completed: boolean }>;
  createdAt: string;
}

// Module 4: Warehouse, Lots & Incompatibility Putaway Blocker
export interface WarehouseZone {
  id: string;
  tenantId: string;
  zoneCode: string;
  zoneName: string;
  compatibilityGroup: StorageCompatGroup;
  adjacentZoneCodes: string[];
  maxCapacityKg: number;
  secondaryContainment: boolean;
  ventilation: string;
}

export interface InventoryLot {
  id: string;
  tenantId: string;
  lotNumber: string;
  chemicalId: string;
  cas: string;
  chemicalName: string;
  storageGroup: StorageCompatGroup;
  zoneCode: string;
  concentrationPct: number;
  quantityKg: number;
  containerMaterial: string;
  supplierCnBatch: string;
  receivedDate: string;
  expiryDate: string;
  status: 'AVAILABLE' | 'QUARANTINE' | 'EXPIRED';
}

// Module 5: SOP-Governed QC Dilution with E-Signature
export interface QcDilutionSop {
  id: string;
  tenantId: string;
  sopCode: string;
  title: string;
  chemicalId: string;
  cas: string;
  sourceConcentrationPct: number;
  targetConcentrationPct: number;
  defaultBatchVolumeMl: number;
  tolerancePct: number;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REVOKED';
  createdBy: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface QcDilutionWorkOrder {
  id: string;
  tenantId: string;
  workOrderCode: string;
  sopId: string;
  sopCode: string;
  sourceLotId: string;
  sourceLotNumber: string;
  chemicalId: string;
  targetVolumeMl: number;
  calculatedRecipe: DilutionResult;
  performedByUserId: string;
  performedByName: string;
  measuredConcentrationPct?: number;
  measuredDensityGPerMl?: number;
  measuredPh?: number;
  qcPass?: boolean;
  status: 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'APPROVED_SIGNED' | 'REJECTED';
  approvedByUserId?: string;
  approvedByName?: string;
  totpVerified: boolean;
  esignatureHash?: string;
  signedAt?: string;
}

// Module 6: Safety Incident Scaffold
export interface SafetyIncidentRecord {
  id: string;
  tenantId: string;
  incidentCode: string;
  severity: 'NEAR_MISS' | 'MINOR' | 'MAJOR';
  zoneCode: string;
  chemicalId: string;
  summary: string;
  immediateResponse: string;
  status: 'OPEN' | 'INVESTIGATING' | 'CLOSED';
  reportedBy: string;
  occurredAt: string;
}

// Internal Supplier Quotes (for AI comparison tool)
export interface SupplierQuote {
  id: string;
  tenantId: string;
  cas: string;
  chemicalName: string;
  grade: string;
  supplierName: string;
  origin: string;
  incoterm: 'CIF Cát Lái' | 'CIF Cái Mép' | 'DDP KCN Biên Hòa 2';
  unitPriceUsdPerTon: number;
  leadTimeDays: number;
  coFormESupported: boolean;
  supplierLicenseVerified: boolean;
}

// Immutable Hash-Chained Audit Log
export interface AuditLogEntry {
  seq: number;
  timestamp: string;
  tenantId: string;
  actorUserId: string;
  actorName: string;
  actorRole: ChemOpsRole;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  aiPrompt?: string;
  aiResponse?: string;
  aiBlocked?: boolean;
  securityAlertFlag?: boolean;
  prevHash: string;
  entryHash: string;
}

// Webhook Subscription & Event Log
export interface WebhookSubscription {
  id: string;
  tenantId: string;
  targetUrl: string;
  secretPreview: string;
  events: string[];
  active: boolean;
}

export interface WebhookEventDelivery {
  id: string;
  tenantId: string;
  event: string;
  targetUrl: string;
  hmacSha256Signature: string;
  payloadJson: string;
  deliveredAt: string;
}
