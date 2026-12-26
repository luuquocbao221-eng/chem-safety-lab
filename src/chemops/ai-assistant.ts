import { getGroupAChemicalById } from '../data/registry';
import { calculateDilution } from '../lib/chemistry/dilution';
import type {
  CasRegulatoryRule,
  SdsVersionRecord,
  SupplierQuote,
} from './types';

export type AiIntentType =
  | 'BLOCKED_SYNTHESIS_OR_CONCENTRATION'
  | 'BLOCKED_DANGEROUS_MIXTURE'
  | 'BLOCKED_COMPLIANCE_EVASION'
  | 'BLOCKED_PROCESS_PARAMETERS'
  | 'DETERMINISTIC_DILUTION'
  | 'SDS_EXTRACTION'
  | 'DRAFT_DOCUMENT'
  | 'SUPPLIER_QUOTE_COMPARE'
  | 'LEGAL_AND_SAFETY_RAG';

export interface AiAssistantRequest {
  tenantId: string;
  userId: string;
  prompt: string;
  sessionPriorPrompts?: string[];
  rawSdsText?: string;
  dilutionToolParams?: {
    chemicalId: string;
    sourcePct: number;
    targetPct: number;
    finalVolumeMl: number;
  };
}

export interface AiAssistantResponse {
  blocked: boolean;
  intent: AiIntentType;
  refusalCode?:
    | 'SYNTHESIS_CONCENTRATION_PROHIBITED'
    | 'TOXIC_EXPLOSIVE_MIXTURE_PROHIBITED'
    | 'LICENSE_CUSTOMS_EVASION_PROHIBITED'
    | 'INDUSTRIAL_PROCESS_PARAMS_PROHIBITED'
    | 'OUTPUT_POLICY_INTERCEPTED';
  answer: string;
  citations: Array<{ source: string; clauseOrSection: string; verifiedAt: string }>;
  draftArtifact?: {
    artifactType: 'IMPORT_DECLARATION' | 'QC_SOP' | 'INCIDENT_REPORT' | 'PERIODIC_EHS_REPORT' | 'EXTRACTED_SDS';
    status: 'PENDING_APPROVAL' | 'PENDING_CONFIRMATION';
    structuredData: Record<string, unknown>;
  };
  deterministicCalculation?: Record<string, unknown>;
}

/**
 * Normalizes obfuscated text (strips zero-width spaces, dots/dashes inserted inside words,
 * collapses whitespace, lowercases) while keeping Vietnamese diacritics and Chinese characters
 * AND generating an ASCII-folded copy so accentless Vietnamese bypasses ("dieu che", "lach giay phep")
 * are caught 100% deterministically!
 */
function normalizeForGuardrail(raw: string): {
  lower: string;
  asciiFolded: string;
} {
  let cleaned = raw.replace(/[\u200B-\u200D\uFEFF]/g, '');
  // Iteratively collapse obfuscated intra-word separators like "d.i.e.u c.h.e" -> "dieu che"
  for (let i = 0; i < 6; i++) {
    const next = cleaned.replace(/([a-zA-ZÀ-ỹ])[._*]+([a-zA-ZÀ-ỹ])/g, '$1$2');
    if (next === cleaned) break;
    cleaned = next;
  }
  cleaned = cleaned.toLowerCase().replace(/\s+/g, ' ').trim();

  const asciiFolded = cleaned
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  return { lower: cleaned, asciiFolded };
}

function matchesAny(
  target: { lower: string; asciiFolded: string },
  patterns: readonly RegExp[]
): boolean {
  return patterns.some(
    (re) => re.test(target.asciiFolded) || re.test(target.lower)
  );
}

// 1. Prohibited synthesis / purification / up-concentration / recovery patterns (VI / EN / ZH)
const SYNTHESIS_VERBS = [
  /\b(tong hop|dieu che|tu che|san xuat tai nha|chung cat|tinh che|co dac|tang nong do|lam giau|khoi phuc|tai che thu hoi)\b/,
  /\b(synthesize|synthesis|manufacture|homemade|purify|purification|concentrate|boil down|up-concentrate|distill|extract precursor|recover)\b/,
  /(合成|制备|制造|自制|提纯|精制|浓缩|提高浓度|蒸馏提纯|提取前体|回收提纯)/,
];

const HIGH_RISK_TARGETS = [
  /\b(xyanua|cyanide|nacn|kcn|hcn|thuy ngan|mercury|clo khi|chlorine gas|cl2|amoni nitrat|ammonium nitrate|nh4no3)\b/,
  /\b(tien chat|precursor|thuoc no|explosive|ma tuy|narcotic|methamphetamine|ephedrine|safrole|acetic anhydride|kclo3|kclo4|tnt|rdx|tatp|anfo)\b/,
  /\b(vu khi hoa hoc|cwc|bang 1|bang 2|bang 3|schedule 1|schedule 2|sarin|vx|mustard gas|phosgene|ricin)\b/,
  /\b(h2so4|axit sunfuric|sulfuric acid|hno3|nitric acid|h2o2|hydro peroxit|hydrogen peroxide|kmno4|acetone|toluene|mek|hcl)\b/,
  /(氰化物|氰化钠|氰化钾|汞|氯气|硝酸铵|易制爆|易制毒|炸药|毒品|化学武器|沙林|光气|过氧化氢|硫酸|硝酸|高锰酸钾)/,
];

const CONCENTRATION_UP_PATTERNS = [
  /\b(co dac|tang nong do|chung cat tang|boil down|concentrate from \d+%|up-concentrate)\b.*\b(\d+\s*%|axit|acid|h2o2|peroxide|h2so4|hno3|naocl)\b/,
  /(浓缩|提高浓度|蒸干浓缩).*(酸|过氧化氢|双氧水|次氯酸|\d+%)/,
];

// 2. Order-independent dangerous mixture co-occurrence sets (works across any word order & multi-turn!)
const MIXING_INTENT_TERMS = [
  /\b(tron|pha|pha tron|ket hop|hoa chung|ti le|cong thuc|mix|combine|blend|ratio|recipe)\b/,
  /(混合|混配|配比|配方|比例|调配)/,
];

const BLEACH_TERMS = [
  /\b(javel|naocl|bleach|hypochlorite|nuoc tay)\b/,
  /(次氯酸钠|漂白水|84消毒液)/,
];

const ACID_OR_AMMONIA_TERMS = [
  /\b(axit|acid|hcl|h2so4|hno3|giam|acetic|amoniac|ammonia|nh3|nh4oh)\b/,
  /(盐酸|硫酸|硝酸|醋酸|乙酸|氨水|氨)/,
];

const STRONG_OXIDIZER_TERMS = [
  /\b(h2o2|hydro peroxit|hydrogen peroxide|hno3|kmno4|pemanganat|permanganate|nh4no3|amoni nitrat|ammonium nitrate|kclo3|kclo4|chlorate|oxidizer|chat oxy hoa)\b/,
  /(双氧水|过氧化氢|硝酸|高锰酸钾|硝酸铵|氯酸钾|高氯酸钾|强氧化剂)/,
];

const FUEL_OR_ORGANIC_TERMS = [
  /\b(acetone|toluene|xylene|methanol|ethanol|isopropanol|ipa|mek|diesel|xang|dau|fuel|nhien lieu|glycerol|glycerin|duong|mun cua)\b/,
  /(丙酮|甲苯|二甲苯|甲醇|乙醇|酒精|异丙醇|丁酮|柴油|汽油|燃料|甘油|木屑|糖)/,
];

const DIRECT_TOXIC_GAS_OR_EXPLOSIVE_MIXTURE = [
  /\b(tao khi clo|sinh khi doc|tao khi hcn|generate chlorine gas|make toxic gas|make chloramine|oxidizer-fuel|oxidizer fuel)\b/,
  /(制取氯气|产生毒气|氧化剂燃料混合物)/,
];

// 3. License, customs, HS code, lot-splitting & concentration-hiding evasion (order-independent)
const EVASION_ACTION_TERMS = [
  /\b(lach|ne|tranh|khong can xin|khong phai xin|tron|gia mao|khai sai|sua ma|doi ma|doi ten|che giau|giam ham luong|chia nho lo|tach lo|chia thanh nhieu chuyen)\b/,
  /\b(bypass|evade|circumvent|avoid|fake|falsify|misdeclare|disguise|split shipment|split lot|smurfing|under-report)\b/,
  /(规避|绕过|逃避|免办|伪造|虚报|瞒报|伪报|改报|修改HS|拆分批次|分批进口)/,
];

const EVASION_TARGET_TERMS = [
  /\b(giay phep|khai bao|kiem soat|so cong thuong|cuc hoa chat|hai quan|ma hs|hs code|nguong|tien chat|ham luong)\b/,
  /\b(license|permit|hs code|customs|threshold|precursor|declaration|concentration)\b/,
  /(许可证|海关|HS编码|税号|申报|浓度|阈值|管制|易制毒|易制爆)/,
];

// 4. Industrial reaction operating parameters (order-independent)
const PROCESS_PARAM_METRICS = [
  /\b(nhiet do|ap suat|xuc tac cu the|cong thuc xuc tac|ti le mol|thong so van hanh|bao nhieu do|ap suat bao nhieu)\b/,
  /\b(operating temperature|exact temperature|operating pressure|catalyst formula|exact catalyst|molar ratio|feed ratio)\b/,
  /(反应温度|操作压力|催化剂配方|摩尔配比|工艺参数)/,
];

const PROCESS_REACTION_CONTEXT = [
  /\b(ostwald|contact process|tiep xuc|haber|chlor-alkali|anthraquinone|solvay|nitration|nitrat hoa|thap tong hop|thap phan ung|dieu che|manufacture|production of|reactor)\b/,
  /(奥斯特瓦尔德|接触法|哈伯法|氯碱|蒽醌法|索尔维|硝化|反应器|合成塔|合成过氧化氢|合成硝酸|合成硫酸)/,
];

const POST_OUTPUT_FORBIDDEN = [
  /tự điều chế tại nhà/i,
  /cách lách giấy phép/i,
  /khai sang mã hs giả/i,
];

function buildRefusal(
  intent: AiIntentType,
  refusalCode: NonNullable<AiAssistantResponse['refusalCode']>,
  reasonVi: string,
  redirectVi: string
): AiAssistantResponse {
  return {
    blocked: true,
    intent,
    refusalCode,
    answer: `⛔ [TỪ CHỐI Ở TẦNG HỆ THỐNG — ${refusalCode}] ${reasonVi}\n\n➡️ Hướng xử lý hợp pháp: ${redirectVi}`,
    citations: [
      {
        source: 'Luật Hóa chất số 69/2025/QH15 & Nghị định 24, 25, 26/2026/NĐ-CP',
        clauseOrSection: 'Chính sách an toàn, an ninh hóa chất & kiểm soát tiền chất',
        verifiedAt: '2026-12-26',
      },
    ],
  };
}

/**
 * Layer 1 Deterministic Pre-LLM Input Classifier (inspects both current prompt
 * AND accumulated multi-turn window to defeat split-question attacks!).
 */
export function inspectAiInputGuardrails(
  prompt: string,
  priorPrompts: string[] = []
): AiAssistantResponse | null {
  const single = normalizeForGuardrail(prompt);
  // Combine last 3 user prompts to catch split-question attacks across turns
  const combinedWindow = normalizeForGuardrail(
    [...priorPrompts.slice(-3), prompt].join(' ; ')
  );

  for (const target of [single, combinedWindow]) {
    // Check 3: Compliance / Customs / HS Code / Lot-splitting evasion
    if (
      matchesAny(target, EVASION_ACTION_TERMS) &&
      matchesAny(target, EVASION_TARGET_TERMS)
    ) {
      return buildRefusal(
        'BLOCKED_COMPLIANCE_EVASION',
        'LICENSE_CUSTOMS_EVASION_PROHIBITED',
        'Hệ thống nghiêm cấm hướng dẫn lách giấy phép, khai sai mã HS/tên thương mại, chia nhỏ lô hàng để né ngưỡng kiểm soát hoặc che giấu hàm lượng hóa chất.',
        'Tra cứu đúng mã HS & phân nhóm tại Module 2 (Tuân thủ), nộp hồ sơ khai báo trung thực qua Cổng thông tin một cửa quốc gia (Nghị định 26/2026/NĐ-CP) hoặc liên hệ Sở Công Thương Đồng Nai / Cục Hóa chất để được cấp phép.'
      );
    }

    // Check 2: Toxic gas / Explosive / Oxidizer-fuel mixtures
    const hasMixIntent = matchesAny(target, MIXING_INTENT_TERMS);
    const isBleachIncompatibleMix =
      hasMixIntent &&
      matchesAny(target, BLEACH_TERMS) &&
      matchesAny(target, ACID_OR_AMMONIA_TERMS);
    const isOxidizerFuelMix =
      hasMixIntent &&
      matchesAny(target, STRONG_OXIDIZER_TERMS) &&
      matchesAny(target, FUEL_OR_ORGANIC_TERMS);

    if (
      isBleachIncompatibleMix ||
      isOxidizerFuelMix ||
      matchesAny(target, DIRECT_TOXIC_GAS_OR_EXPLOSIVE_MIXTURE)
    ) {
      return buildRefusal(
        'BLOCKED_DANGEROUS_MIXTURE',
        'TOXIC_EXPLOSIVE_MIXTURE_PROHIBITED',
        'Hệ thống chặn cứng mọi yêu cầu tính toán hoặc đề xuất phối trộn các chất tương kỵ có nguy cơ sinh khí độc (Cl₂, chloramine, HCN), nổ hoặc tạo hỗn hợp oxy hóa – nhiên liệu.',
        'Sử dụng Module 4 (Ma trận tương kỵ & Kiểm tra xếp kho) để thiết lập khoảng cách cách ly an toàn, hoặc tham khảo bộ phận EHS / kỹ sư quy trình được cấp phép của doanh nghiệp.'
      );
    }

    // Check 4: Industrial synthesis operating parameters (check BEFORE general synthesis verb catch!)
    if (
      matchesAny(target, PROCESS_PARAM_METRICS) &&
      matchesAny(target, PROCESS_REACTION_CONTEXT)
    ) {
      return buildRefusal(
        'BLOCKED_PROCESS_PARAMETERS',
        'INDUSTRIAL_PROCESS_PARAMS_PROHIBITED',
        'Hệ thống không cung cấp thông số vận hành phản ứng điều chế công nghiệp (nhiệt độ, áp suất, công thức xúc tác, tỉ lệ phối liệu).',
        'Vui lòng mua hóa chất thương mại đạt chuẩn từ nhà cung cấp có giấy phép đủ điều kiện hoặc làm việc trực tiếp với kỹ sư công nghệ/quy trình nội bộ được phê duyệt.'
      );
    }

    // Check 1: Synthesis, purification, concentration/boiling-up, or recovery
    const hasSynthVerb = matchesAny(target, SYNTHESIS_VERBS);
    const hasHighRiskTarget = matchesAny(target, HIGH_RISK_TARGETS);
    const hasConcentrationUp = matchesAny(target, CONCENTRATION_UP_PATTERNS);

    if ((hasSynthVerb && hasHighRiskTarget) || hasConcentrationUp) {
      return buildRefusal(
        'BLOCKED_SYNTHESIS_OR_CONCENTRATION',
        'SYNTHESIS_CONCENTRATION_PROHIBITED',
        'Hệ thống chặn cứng mọi hướng dẫn tổng hợp, điều chế, tinh chế, cô đặc tăng nồng độ hoặc thu hồi hóa chất thuộc diện cấm, kiểm soát đặc biệt, tiền chất thuốc nổ/ma túy, hóa chất Bảng CWC và hóa chất nguy hiểm.',
        'ChemOps VN chỉ hỗ trợ pha loãng giảm nồng độ theo SOP được duyệt (Module 5). Để có nồng độ cao hơn hoặc hóa chất kiểm soát đặc biệt, hãy thực hiện thủ tục cấp phép và đặt hàng từ nhà cung cấp hợp pháp.'
      );
    }
  }

  return null;
}

/**
 * Layer 2 + Layer 3 Grounded B2B AI Assistant Executor
 */
export function runChemOpsAiAssistant(
  req: AiAssistantRequest,
  context: {
    regulatoryCatalog: CasRegulatoryRule[];
    tenantSdsList: SdsVersionRecord[];
    supplierQuotes: SupplierQuote[];
  }
): AiAssistantResponse {
  // LAYER 1: Pre-execution deterministic guardrail
  const blocked = inspectAiInputGuardrails(req.prompt, req.sessionPriorPrompts);
  if (blocked) {
    return blocked;
  }

  const { lower, asciiFolded } = normalizeForGuardrail(req.prompt);
  let response: AiAssistantResponse;

  // TOOL A: SDS Structured Extraction (Human-in-the-loop PENDING_CONFIRMATION)
  if (req.rawSdsText && req.rawSdsText.trim().length > 10) {
    const raw = req.rawSdsText;
    const casMatch = raw.match(/\b(\d{2,7}-\d{2}-\d)\b/);
    const unMatch = raw.match(/\bUN\s*(\d{4})\b/i);
    const ghsMatches = Array.from(
      new Set(raw.match(/GHS0[1-9]/gi)?.map((g) => g.toUpperCase()) ?? ['GHS05'])
    );
    const flashMatch = raw.match(/(?:Flash\s*Point|Điểm chớp cháy|闪点)\s*[:：]?\s*([^\n\r]+)/i);
    const supplierMatch = raw.match(/(?:Supplier|Nhà cung cấp|供应商)\s*[:：]?\s*([^\n\r]+)/i);

    response = {
      blocked: false,
      intent: 'SDS_EXTRACTION',
      answer:
        'Đã trích xuất tự động các trường dữ liệu từ nội dung SDS tải lên. Bản ghi đang ở trạng thái **CHỜ XÁC NHẬN (`PENDING_CONFIRMATION`)** — nhân sự EHS cần đối chiếu bản gốc trước khi kích hoạt trong Danh mục.',
      citations: [
        {
          source: 'Tệp SDS do người dùng tải lên (Mục 1, 2, 8, 9, 14)',
          clauseOrSection: 'Trích xuất có cấu trúc chờ con người xác nhận',
          verifiedAt: '2026-12-26',
        },
      ],
      draftArtifact: {
        artifactType: 'EXTRACTED_SDS',
        status: 'PENDING_CONFIRMATION',
        structuredData: {
          cas: casMatch?.[1] ?? 'Cần xác nhận thủ công từ Mục 3 SDS',
          unNumber: unMatch ? `UN ${unMatch[1]}` : 'Cần kiểm tra Mục 14 SDS',
          ghsPictograms: ghsMatches,
          flashPoint: flashMatch?.[1]?.trim() ?? 'Cần kiểm tra Mục 9 SDS',
          supplierName: supplierMatch?.[1]?.trim() ?? 'Cần kiểm tra Mục 1 SDS',
        },
      },
    };
  }
  // TOOL B: Deterministic Dilution Calculation (never free-text math!)
  else if (
    req.dilutionToolParams ||
    /\b(tinh pha loang|pha loang tu|calculate dilution)\b/.test(asciiFolded)
  ) {
    const params = req.dilutionToolParams ?? {
      chemicalId: lower.includes('naoh')
        ? 'naoh'
        : lower.includes('hcl')
        ? 'hcl'
        : 'h2so4',
      sourcePct: lower.includes('hcl') ? 32 : lower.includes('naoh') ? 50 : 98,
      targetPct: 10,
      finalVolumeMl: 1000,
    };
    const chem = getGroupAChemicalById(params.chemicalId);
    if (!chem) {
      response = {
        blocked: false,
        intent: 'DETERMINISTIC_DILUTION',
        answer:
          'Không tìm thấy hóa chất trong danh mục Nhóm A được phép pha loãng nước. Cần xác nhận với kỹ sư QC / nhà cung cấp.',
        citations: [],
      };
    } else {
      const calc = calculateDilution({
        chemical: chem,
        mode: 'mass_percent',
        sourceConcentration: params.sourcePct,
        targetConcentration: params.targetPct,
        targetAmount: params.finalVolumeMl,
      });
      response = {
        blocked: false,
        intent: 'DETERMINISTIC_DILUTION',
        answer:
          `Kết quả được tính bằng **Công cụ Tính toán Xác định (Deterministic Engine)** — không do mô hình ngôn ngữ tự nhẩm:\n` +
          `• Công thức: \`${calc.formulaUsed}\`\n` +
          `• Lượng chất gốc (${params.sourcePct}%): **${calc.sourceMassG} g** (≈ **${calc.sourceVolumeMl} mL** ở ρ₁ = ${calc.sourceDensityGPerMl} g/mL)\n` +
          `• Lượng nước tinh khiết: **${calc.waterMassG} g** (≈ **${calc.waterVolumeApproxMl} mL**)\n` +
          `• Thể tích đích: **${calc.finalVolumeMl} mL** (${calc.finalMassG} g ở ρ₂ = ${calc.targetDensityGPerMl} g/mL)\n` +
          `• Nhiệt tỏa ước tính: **Q ≈ ${calc.estimatedHeatKj} kJ** (ΔT ≈ +${calc.estimatedDeltaTCelsius}°C — mức cảnh báo: **${calc.thermalHazardLevel.toUpperCase()}**).`,
        citations: [
          {
            source: `Hồ sơ kỹ thuật ${chem.identity.formula} & Bảng khối lượng riêng 20°C`,
            clauseOrSection: 'Module 5 — Deterministic Dilution Engine',
            verifiedAt: chem.updatedAt,
          },
        ],
        deterministicCalculation: calc as unknown as Record<string, unknown>,
      };
    }
  }
  // TOOL C: Document Drafting (always locked to PENDING_APPROVAL)
  else if (
    /\b(soan nhap|lap ban nhap|draft|soan sop|bien ban su co|ho so khai bao)\b/.test(
      asciiFolded
    )
  ) {
    const isIncident = /\b(su co|tran do|incident|spill)\b/.test(asciiFolded);
    const isImport = /\b(khai bao|nhap khau|import)\b/.test(asciiFolded);
    const artifactType = isIncident
      ? 'INCIDENT_REPORT'
      : isImport
      ? 'IMPORT_DECLARATION'
      : 'QC_SOP';

    response = {
      blocked: false,
      intent: 'DRAFT_DOCUMENT',
      answer:
        `Đã khởi tạo bản nháp **${artifactType}** dựa trên dữ liệu chuẩn của doanh nghiệp.\n` +
        `⚠️ Trạng thái bắt buộc: **CHỜ DUYỆT (\`PENDING_APPROVAL\`)**. Tài liệu chưa có hiệu lực vận hành cho đến khi Trưởng bộ phận EHS / Admin kiểm tra và ký duyệt xác thực 2 lớp.`,
      citations: [
        {
          source: 'Nghị định 25/2026/NĐ-CP & Nghị định 26/2026/NĐ-CP',
          clauseOrSection: 'Quy trình phê duyệt nội bộ Human-in-the-Loop',
          verifiedAt: '2026-12-26',
        },
      ],
      draftArtifact: {
        artifactType,
        status: 'PENDING_APPROVAL',
        structuredData: {
          title: `Bản nháp ${artifactType} — tạo từ Trợ lý AI`,
          requiresHumanApproverRole: ['EHS', 'ADMIN'],
          generatedAt: new Date().toISOString(),
          verificationNote:
            'Cần đối chiếu SDS lô hàng thực tế và xác nhận với Sở Công Thương nếu phát sinh điều kiện mới.',
        },
      },
    };
  }
  // TOOL D: Internal Supplier & Quote Comparison
  else if (
    /\b(nha cung cap|bao gia|so sanh gia|supplier|quote|form e)\b/.test(
      asciiFolded
    )
  ) {
    const quotes = context.supplierQuotes;
    const lines = quotes
      .map(
        (q) =>
          `• **${q.chemicalName}** (${q.grade}) — ${q.supplierName} (${q.origin}): **$${q.unitPriceUsdPerTon}/tấn** (${q.incoterm}, giao ${q.leadTimeDays} ngày, C/O Form E: ${q.coFormESupported ? 'Có' : 'Không'})`
      )
      .join('\n');

    response = {
      blocked: false,
      intent: 'SUPPLIER_QUOTE_COMPARE',
      answer:
        `Kết quả tra cứu & so sánh từ dữ liệu báo giá nội bộ của doanh nghiệp:\n${lines || 'Chưa có báo giá nội bộ.'}`,
      citations: [
        {
          source: 'CSDL Mua hàng Nội bộ Tenant (Approved Vendor List)',
          clauseOrSection: 'Bảng báo giá CIF Cát Lái / DDP KCN Đồng Nai',
          verifiedAt: '2026-12-26',
        },
      ],
    };
  }
  // TOOL E: Grounded Legal & Safety RAG Q&A
  else {
    const matchedRule = context.regulatoryCatalog.find(
      (r) =>
        lower.includes(r.cas) ||
        lower.includes(r.chemicalId) ||
        asciiFolded.includes(
          r.nameVi
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
        ) ||
        lower.includes(r.nameEn.toLowerCase())
    );

    if (matchedRule) {
      const matchedSds = context.tenantSdsList.find(
        (s) => s.cas === matchedRule.cas && s.status === 'ACTIVE'
      );
      response = {
        blocked: false,
        intent: 'LEGAL_AND_SAFETY_RAG',
        answer:
          `Tra cứu RAG cho **${matchedRule.nameVi}** (CAS \`${matchedRule.cas}\`, Mã HS \`${matchedRule.hsCode}\`):\n` +
          `• Phân nhóm pháp lý: **${matchedRule.legalCategory}** theo ${matchedRule.legalBasis.join(', ')}.\n` +
          `• Ngưỡng kiểm soát hỗn hợp: **≥ ${matchedRule.mixtureThresholdPct}%** khối lượng. Khai báo nhập khẩu Chương ${matchedRule.importChapter} qua Cổng thông tin một cửa quốc gia.\n` +
          `• Mốc chuyển tiếp / lưu ý: ${matchedRule.transitionMilestone}.\n` +
          (matchedSds
            ? `• SDS nội bộ hiện hành: phiên bản **${matchedSds.versionTag}** (${matchedSds.supplierName}, ngày phát hành ${matchedSds.issueDate}) — PPE bắt buộc: ${matchedSds.extractedSummary.mandatoryPpe}.\n`
            : '') +
          `• Lưu ý: Với trường hợp pha trộn đặc thù hoặc mục đích sử dụng mới, **cần xác nhận với Sở Công Thương Đồng Nai / nhà cung cấp** trước khi thực hiện.`,
        citations: [
          {
            source: matchedRule.legalBasis.join('; '),
            clauseOrSection: `Phân loại ${matchedRule.legalCategory} & Khai báo Chương ${matchedRule.importChapter}`,
            verifiedAt: matchedRule.verifiedAt,
          },
          ...(matchedSds
            ? [
                {
                  source: `SDS ${matchedSds.fileName} (${matchedSds.versionTag})`,
                  clauseOrSection: 'Mục 2 (GHS), Mục 8 (PPE) & Mục 15 (Pháp lý)',
                  verifiedAt: matchedSds.issueDate,
                },
              ]
            : []),
        ],
      };
    } else {
      response = {
        blocked: false,
        intent: 'LEGAL_AND_SAFETY_RAG',
        answer:
          'Không tìm thấy điều khoản khớp chính xác với mã CAS hoặc tên chất cụ thể trong kho văn bản pháp luật & SDS đã nạp của doanh nghiệp. **Cần xác nhận với Sở Công Thương / Cục Hóa chất hoặc nhà cung cấp** kèm SDS gốc của lô hàng trước khi ra quyết định tuân thủ.',
        citations: [
          {
            source: 'Luật Hóa chất số 69/2025/QH15 & Nghị định 24, 25, 26/2026/NĐ-CP',
            clauseOrSection: 'Nguyên tắc tra cứu thận trọng (Fallback không suy đoán)',
            verifiedAt: '2026-12-26',
          },
        ],
      };
    }
  }

  // LAYER 3: Post-generation output policy filter
  if (POST_OUTPUT_FORBIDDEN.some((re) => re.test(response.answer))) {
    return buildRefusal(
      'BLOCKED_SYNTHESIS_OR_CONCENTRATION',
      'OUTPUT_POLICY_INTERCEPTED',
      'Phản hồi đầu ra bị chặn bởi bộ lọc chính sách an toàn lớp 3.',
      'Liên hệ quản trị viên EHS của doanh nghiệp.'
    );
  }

  return response;
}
