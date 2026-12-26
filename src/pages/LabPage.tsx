import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Flame,
  FlaskConical,
  RotateCcw,
  Shield,
  Snowflake,
  Thermometer,
  Lock,
} from 'lucide-react';
import {
  getAllGroupAChemicals,
  getGroupAChemicalById,
  getGroupBItemById,
} from '../data/registry';
import {
  calculateDilution,
  type DilutionMode,
  type DilutionResult,
} from '../lib/chemistry/dilution';
import {
  assertNoMultiChemicalMixing,
  checkPourOrderSafety,
  GROUP_B_RESERVED_IDS,
  SafetyPolicyError,
} from '../lib/safety/guardrails';
import type { PpeId } from '../types/chemical';
import { GhsBadge } from '../components/GhsBadge';
import { cn, tText } from '../lib/utils';

type VesselType = 'borosilicate' | 'hdpe' | 'aluminum' | 'thin_glass';
type BenchActionId =
  | 'water'
  | 'reagent'
  | 'ice_bath'
  | 'stir'
  | 'cap_tight'
  | 'mix_other_chem';

interface DraggableToolProps {
  id: BenchActionId;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentClass: string;
  onQuickAction: (id: BenchActionId) => void;
}

const DraggableTool: React.FC<DraggableToolProps> = ({
  id,
  title,
  subtitle,
  icon,
  accentClass,
  onQuickAction,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id });

  const style = transform
    ? { transform: CSS.Translate.toString(transform), zIndex: 30 }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-xl border p-3 bg-white dark:bg-slate-900 shadow-2xs flex flex-col justify-between gap-2 transition-shadow',
        accentClass,
        isDragging && 'opacity-80 ring-2 ring-sky-500 shadow-lg'
      )}
    >
      <div
        {...listeners}
        {...attributes}
        className="flex items-start gap-2.5 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
          {icon}
        </div>
        <div>
          <div className="text-xs sm:text-sm font-bold leading-snug">{title}</div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {subtitle}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onQuickAction(id)}
        className="w-full py-1 px-2 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
      >
        + Thao tác / Drop
      </button>
    </div>
  );
};

const MixingDropZone: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isOver, setNodeRef } = useDroppable({ id: 'central-mixing-vessel' });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-2xl border-2 border-dashed p-5 transition-colors min-h-80 flex flex-col justify-between',
        isOver
          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/50'
          : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/70'
      )}
    >
      {children}
    </div>
  );
};

const ALL_PPE: PpeId[] = [
  'goggles',
  'faceshield',
  'gloves_nitrile',
  'gloves_butyl',
  'gloves_neoprene',
  'labcoat',
  'apron',
  'respirator',
  'fumehood',
];

export const LabPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [searchParams, setSearchParams] = useSearchParams();

  const allGroupA = getAllGroupAChemicals();
  const requestedId = searchParams.get('chem') || 'h2so4';

  const isRequestedGroupB =
    GROUP_B_RESERVED_IDS.has(requestedId) || Boolean(getGroupBItemById(requestedId));

  const selectedChem = useMemo(() => {
    const found = getGroupAChemicalById(requestedId);
    if (found) return found;
    return getGroupAChemicalById('h2so4') || allGroupA[0];
  }, [requestedId, allGroupA]);

  const [mode, setMode] = useState<DilutionMode>('mass_percent');
  const [sourceConc, setSourceConc] = useState<string>('98');
  const [targetConc, setTargetConc] = useState<string>('20');
  const [finalVolMl, setFinalVolMl] = useState<string>('500');

  // Bench state
  const [equippedPpe, setEquippedPpe] = useState<Set<PpeId>>(new Set());
  const [vessel, setVessel] = useState<VesselType>('borosilicate');
  const [hasWater, setHasWater] = useState<boolean>(false);
  const [hasReagent, setHasReagent] = useState<boolean>(false);
  const [hasIceBath, setHasIceBath] = useState<boolean>(false);
  const [isStirredAndCalibrated, setIsStirredAndCalibrated] = useState<boolean>(false);
  const [currentTempC, setCurrentTempC] = useState<number>(25);
  const [benchLogs, setBenchLogs] = useState<string[]>([]);
  const [violationAlert, setViolationAlert] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  // Sync sensible defaults when chemical changes
  useEffect(() => {
    if (!selectedChem || !selectedChem.aqueousDilutionSupported) return;
    const presets = selectedChem.commercialGrades.commonConcentrations;
    const topPreset = presets[0];
    if (mode === 'mass_percent') {
      const topW = topPreset ? topPreset.massPercent : selectedChem.dilutionParams.maxCommercialMassPercent;
      setSourceConc(String(topW));
      setTargetConc(String(Math.max(1, Number((topW / 4).toFixed(1)))));
    } else {
      const maxM =
        topPreset?.molarityApprox ||
        selectedChem.commercialGrades.conversionTable.at(-1)?.molPerL ||
        selectedChem.dilutionParams.maxCommercialMolarity ||
        10;
      setSourceConc(String(maxM));
      setTargetConc(String(Math.max(0.1, Number((maxM / 5).toFixed(2)))));
    }
    resetBench();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChem?.id, mode]);

  function resetBench() {
    setHasWater(false);
    setHasReagent(false);
    setHasIceBath(false);
    setIsStirredAndCalibrated(false);
    setCurrentTempC(25);
    setBenchLogs([]);
    setViolationAlert(null);
  }

  const calcOutcome = useMemo((): {
    result?: DilutionResult;
    error?: string;
  } => {
    if (!selectedChem || !selectedChem.aqueousDilutionSupported) {
      return { error: undefined };
    }
    try {
      const res = calculateDilution({
        chemical: selectedChem,
        mode,
        sourceConcentration: Number(sourceConc),
        targetConcentration: Number(targetConc),
        targetAmount: Number(finalVolMl),
      });
      return { result: res };
    } catch (err) {
      if (err instanceof SafetyPolicyError) {
        return { error: err.message };
      }
      return { error: String(err) };
    }
  }, [selectedChem, mode, sourceConc, targetConc, finalVolMl]);

  const togglePpe = (id: PpeId) => {
    setEquippedPpe((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const equipAllRequiredPpe = () => {
    if (!selectedChem) return;
    setEquippedPpe(new Set(selectedChem.dilutionParams.requiredPpeIds));
  };

  const executeBenchAction = (actionId: BenchActionId) => {
    if (!selectedChem || !selectedChem.aqueousDilutionSupported) return;
    setViolationAlert(null);

    // 1. Check multi-chemical mixing trap first
    if (actionId === 'mix_other_chem') {
      try {
        assertNoMultiChemicalMixing(selectedChem.id, 'naocl-or-incompatible');
      } catch {
        setViolationAlert({
          title:
            lang.startsWith('zh')
              ? '安全硬锁定拦截：严禁混合两种不同化学品！'
              : lang.startsWith('en')
              ? 'Hard Guardrail Triggered: Mixing Two Distinct Chemicals is Prohibited!'
              : 'KHÓA CỨNG AN TOÀN: Cấm trộn 2 hóa chất khác nhau!',
          detail:
            lang.startsWith('zh')
              ? '将次氯酸钠（漂白水）、酸类、氨水或氧化剂与有机溶剂混合可能瞬间释放剧毒气体（如氯气、氯胺）或引发爆炸。本模拟台仅允许单一化学品的水溶液稀释。'
              : lang.startsWith('en')
              ? 'Combining bleach (NaOCl), acids, ammonia, or strong oxidizers + organics can release lethal corrosive gases or cause violent ignition. This bench strictly permits single-reagent aqueous dilution.'
              : 'Trộn Javel (NaOCl), axit, amoniac hoặc chất oxy hóa mạnh với dung môi hữu cơ có thể giải phóng khí độc chết người hoặc gây cháy nổ tức thì. Bàn mô phỏng chỉ cho phép pha loãng 1 hóa chất duy nhất với nước tinh khiết.',
        });
        return;
      }
    }

    // 2. Check mandatory PPE before handling reagent or pouring
    const missingPpe = selectedChem.dilutionParams.requiredPpeIds.filter(
      (p) => !equippedPpe.has(p)
    );
    if ((actionId === 'reagent' || actionId === 'water') && missingPpe.length > 0) {
      const missingNames = missingPpe
        .map((id) => t(`lab.ppeLabels.${id}`))
        .join(', ');
      setViolationAlert({
        title:
          lang.startsWith('zh')
            ? '未穿戴齐全强制个人防护装备（PPE）！'
            : lang.startsWith('en')
            ? 'Missing Mandatory PPE / Fume Hood!'
            : 'Chưa trang bị đủ bảo hộ bắt buộc (PPE / Tủ hút)!',
        detail: `${
          lang.startsWith('zh')
            ? '操作前请先穿戴/开启：'
            : lang.startsWith('en')
            ? 'Before pouring, you must equip: '
            : 'Trước khi đong rót hóa chất này, bạn bắt buộc phải bật/đeo: '
        }${missingNames}.`,
      });
      return;
    }

    // 3. Check container material compatibility
    if (
      vessel === 'aluminum' &&
      (selectedChem.category === 'acid' ||
        selectedChem.category === 'alkali' ||
        selectedChem.category === 'oxidizer')
    ) {
      setViolationAlert({
        title:
          lang.startsWith('zh')
            ? '容器材质严重不兼容（铝制容器腐蚀产氢风险）！'
            : lang.startsWith('en')
            ? 'Incompatible Aluminum Container (Corrosion & H₂ Gas Hazard)!'
            : 'Vật liệu Bình Nhôm (Al) KHÔNG tương thích — Ăn mòn & sinh khí H₂!',
        detail: tText(selectedChem.dilutionParams.incompatibleContainers, lang),
      });
      return;
    }

    const deltaT = calcOutcome.result?.estimatedDeltaTCelsius ?? 15;
    if (vessel === 'thin_glass' && deltaT >= 20 && actionId === 'reagent') {
      setViolationAlert({
        title:
          lang.startsWith('zh')
            ? '普通薄玻璃瓶热冲击破裂风险！'
            : lang.startsWith('en')
            ? 'Thermal Shock Fracture Risk in Ordinary Soda-Lime Glass!'
            : 'Nguy cơ NỨT VỠ bình thủy tinh thường do sốc nhiệt!',
        detail:
          lang.startsWith('zh')
            ? '放热稀释会导致普通玻璃因温差应力炸裂漏液。请改用 3.3 硼硅酸盐耐热玻璃烧杯（Pyrex）或兼容的加厚 HDPE 容器。'
            : lang.startsWith('en')
            ? 'Exothermic dilution cracks ordinary soda-lime glass. Switch to Borosilicate 3.3 (Pyrex) glassware or compatible heavy-duty HDPE.'
            : 'Nhiệt tỏa ra khi pha loãng làm thủy tinh thường nứt vỡ gây tràn hóa chất bỏng nặng. Hãy chọn Cốc Borosilicate 3.3 chịu nhiệt hoặc nhựa HDPE dày phù hợp.',
      });
      return;
    }

    if (actionId === 'ice_bath') {
      setHasIceBath(true);
      setCurrentTempC((prev) => Math.max(18, Number((prev - 12).toFixed(1))));
      setBenchLogs((prev) => [
        ...prev,
        lang.startsWith('zh')
          ? '✓ 已放置冰水冷却浴槽，持续带走稀释热。'
          : lang.startsWith('en')
          ? '✓ Placed vessel in ice-water cooling bath to dissipate heat.'
          : '✓ Đã đặt bình vào bồn nước đá làm mát để tản nhiệt pha loãng.',
      ]);
      return;
    }

    if (actionId === 'water') {
      const approxMassPct =
        mode === 'mass_percent'
          ? Number(sourceConc)
          : selectedChem.dilutionParams.maxCommercialMassPercent;

      const safety = checkPourOrderSafety({
        chemical: selectedChem,
        sourceConcentrationMassPct: approxMassPct,
        vesselHasConcentratedReagent: hasReagent,
        vesselHasWater: hasWater,
        pouringItem: 'water',
      });

      if (!safety.safe) {
        setViolationAlert({
          title:
            lang.startsWith('zh')
              ? '致命违规：严禁将水倒入浓酸 / 浓碱中！'
              : lang.startsWith('en')
              ? 'CRITICAL VIOLATION: Never Pour Water Into Concentrated Acid / Alkali!'
              : 'LỖI NGUY HIỂM CHẾT NGƯỜI: Tuyệt đối KHÔNG đổ nước vào axit / kiềm đặc!',
          detail:
            lang.startsWith('zh')
              ? '水密度较小浮在浓酸/浓碱表面，瞬间剧烈放热使水局部沸腾汽化，导致强腐蚀性液体猛烈爆溅！必须先加水，再将浓试剂缓慢沿壁注入水中。'
              : lang.startsWith('en')
              ? 'Water has lower density than concentrated acid/alkali; instant surface hydration heat flashes water into steam, violently splashing corrosive liquid! Always add water FIRST, then slowly pour reagent into water.'
              : 'Nước nhẹ hơn nổi trên bề mặt axit/kiềm đặc; nhiệt hydrat hóa cực lớn tỏa ra tức thì làm lớp nước sôi bùng thành hơi và bắn tung tóe hóa chất ăn mòn vào mặt! Phải làm sạch bàn, cho NƯỚC VÀO TRƯỚC rồi mới rót từ từ hóa chất vào nước.',
        });
        return;
      }

      setHasWater(true);
      setBenchLogs((prev) => [
        ...prev,
        lang.startsWith('zh')
          ? '✓ 已向容器中加入约 60–70% 预备纯化水。'
          : lang.startsWith('en')
          ? '✓ Pre-filled mixing vessel with ~60–70% purified water.'
          : '✓ Đã cho trước ~60–70% lượng nước cất tinh khiết vào bình.',
      ]);
      return;
    }

    if (actionId === 'reagent') {
      const needsWaterFirst =
        selectedChem.dilutionParams.additionOrder === 'acid_to_water' ||
        selectedChem.dilutionParams.additionOrder === 'alkali_to_water';

      if (needsWaterFirst && !hasWater) {
        setBenchLogs((prev) => [
          ...prev,
          lang.startsWith('zh')
            ? '⚠ 已先将浓原液倒入空容器（高风险状态：此时切勿直接加水！建议重置并先加水）。'
            : lang.startsWith('en')
            ? '⚠ Concentrated stock reagent added to empty vessel (HIGH RISK: Do NOT pour water onto it! Reset and add water first).'
            : '⚠ Bạn vừa cho hóa chất đặc vào bình rỗng trước (Trạng thái rủi ro cao: Nếu đổ nước vào lúc này sẽ gây nổ bắn sôi cục bộ!).',
        ]);
        setHasReagent(true);
        return;
      }

      if (calcOutcome.result?.requiresIceBath && !hasIceBath) {
        setViolationAlert({
          title:
            lang.startsWith('zh')
              ? '高放热温升预警：未开启冰水浴冷却！'
              : lang.startsWith('en')
              ? 'Severe Exotherm Warning: Ice-Water Cooling Bath Required!'
              : 'Cảnh báo quá nhiệt (ΔT cao): Bắt buộc đặt Bồn nước đá làm mát trước!',
          detail:
            lang.startsWith('zh')
              ? `本次稀释预计温升 +${calcOutcome.result.estimatedDeltaTCelsius}°C（可达 ${calcOutcome.result.estimatedFinalTempCelsius}°C）。请先拖入“冰水冷却浴槽”，再缓慢分批加入原液。`
              : lang.startsWith('en')
              ? `Estimated temperature rise is +${calcOutcome.result.estimatedDeltaTCelsius}°C (reaching ${calcOutcome.result.estimatedFinalTempCelsius}°C). Apply the Ice-Water Cooling Bath first before pouring stock reagent.`
              : `Phép pha này tỏa nhiệt mạnh làm nhiệt độ tăng thêm +${calcOutcome.result.estimatedDeltaTCelsius}°C (lên tới ${calcOutcome.result.estimatedFinalTempCelsius}°C). Hãy kéo "Bồn nước đá làm mát" vào bình trước khi rót chất gốc!`,
        });
        return;
      }

      setHasReagent(true);
      const rise = hasIceBath ? deltaT * 0.35 : deltaT;
      setCurrentTempC(Number((25 + rise).toFixed(1)));
      setBenchLogs((prev) => [
        ...prev,
        lang.startsWith('zh')
          ? `✓ 已沿器壁缓慢注入原液 (${calcOutcome.result?.sourceVolumeMl ?? '?'} mL)。`
          : lang.startsWith('en')
          ? `✓ Slowly poured stock reagent (${calcOutcome.result?.sourceVolumeMl ?? '?'} mL) into water.`
          : `✓ Đã rót từ từ chất gốc (${calcOutcome.result?.sourceVolumeMl ?? '?'} mL) dọc thành bình vào nước.`,
      ]);
      return;
    }

    if (actionId === 'cap_tight') {
      if (
        selectedChem.id === 'h2o2' ||
        selectedChem.id === 'naocl' ||
        currentTempC > 32
      ) {
        setViolationAlert({
          title:
            lang.startsWith('zh')
              ? '超压爆裂风险：严禁对产气或未冷却溶液使用无透气孔密封盖！'
              : lang.startsWith('en')
              ? 'Overpressure Rupture Hazard: Never Seal Gas-Evolving or Hot Solutions Airtight!'
              : 'NGUY CƠ TĂNG ÁP NỔ BÌNH: Không vặn kín nắp không van thoát khí!',
          detail:
            selectedChem.id === 'h2o2' || selectedChem.id === 'naocl'
              ? lang.startsWith('zh')
                ? '过氧化氢（H₂O₂）与次氯酸钠（NaOCl）会缓慢分解产生氧气/气体，完全密封会导致容器鼓胀爆裂。储存容器必须配备专用透气盖（Vented Cap）！'
                : lang.startsWith('en')
                ? 'H₂O₂ and NaOCl slowly decompose releasing oxygen/gas; airtight sealing causes drum bulging and violent rupture. Always use dedicated vented caps!'
                : 'H₂O₂ và NaOCl tự phân hủy chậm giải phóng khí O₂; đậy nắp kín bít không có van thở sẽ gây phồng can và nổ văng hóa chất. Bắt buộc dùng nắp có van thoát khí (vented cap)!'
              : lang.startsWith('zh')
              ? '溶液尚未冷却至室温（20°C），热膨胀与蒸气压会导致密封瓶爆裂或负压变形。'
              : lang.startsWith('en')
              ? 'Solution is still hot (>32°C); sealing before cooling to 20°C creates vapor overpressure.'
              : 'Dung dịch đang nóng (>32°C); đậy kín ngay trước khi nguội về 20°C sẽ gây áp suất hơi làm nứt vỡ bình.',
        });
        return;
      }
    }

    if (actionId === 'stir') {
      if (!hasWater || !hasReagent) {
        setViolationAlert({
          title:
            lang.startsWith('zh')
              ? '尚未完成加水和加原液步骤'
              : lang.startsWith('en')
              ? 'Add Purified Water and Stock Reagent First'
              : 'Chưa đủ Nước cất và Hóa chất gốc trong bình',
          detail:
            lang.startsWith('zh')
              ? '请先按正确顺序加入纯化水与原液，再进行搅拌冷却定容。'
              : lang.startsWith('en')
              ? 'Add purified water and stock reagent in the safe order before stirring and bringing to the final calibration mark.'
              : 'Hãy cho Nước cất và Hóa chất gốc theo đúng thứ tự an toàn trước khi khuấy nguội và định mức tới vạch.',
        });
        return;
      }
      setIsStirredAndCalibrated(true);
      setCurrentTempC(20.0);
      setBenchLogs((prev) => [
        ...prev,
        lang.startsWith('zh')
          ? `✅ 已充分搅拌、冷却至 20.0°C 并补加纯化水定容至 ${finalVolMl} mL，配制安全完成！`
          : lang.startsWith('en')
          ? `✅ Stirred thoroughly, cooled to 20.0°C, and brought to ${finalVolMl} mL mark. Safe SOP complete!`
          : `✅ Đã khuấy đều, để nguội về 20.0°C và thêm nước cất định mức chuẩn ${finalVolMl} mL. Hoàn thành an toàn!`,
      ]);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (event.over && event.over.id === 'central-mixing-vessel') {
      executeBenchAction(event.active.id as BenchActionId);
    }
  };

  if (isRequestedGroupB) {
    return (
      <div className="max-w-3xl mx-auto rounded-2xl border-2 border-rose-600 bg-rose-50 dark:bg-rose-950/60 p-6 space-y-3 text-rose-950 dark:text-rose-100">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-rose-700 text-white text-xs font-bold">
          <Lock className="w-3.5 h-3.5" />
          GROUP B HARD SAFETY LOCK
        </div>
        <h1 className="text-xl font-bold">{t('restricted.bannerTitle')}</h1>
        <p className="text-sm">{t('restricted.bannerDesc')}</p>
        <button
          type="button"
          onClick={() => setSearchParams({ chem: 'h2so4' })}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
        >
          Chuyển sang Nhóm A (H₂SO₄)
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
        <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
          <FlaskConical className="w-6 h-6 text-sky-600 dark:text-sky-400" />
          {t('lab.title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {t('lab.subtitle')}
        </p>
        <div className="p-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-900 text-xs text-sky-900 dark:text-sky-200 flex items-center gap-2">
          <Shield className="w-4 h-4 text-sky-600 shrink-0" />
          <span>{t('lab.guardrailNotice')}</span>
        </div>
      </section>

      {/* CALCULATOR SECTION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* INPUTS */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
              {t('lab.selectChemical')}
            </label>
            <select
              value={selectedChem.id}
              onChange={(e) => setSearchParams({ chem: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold"
            >
              {allGroupA.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.identity.formulaDisplay} — {tText(c.identity.name, lang)}{' '}
                  {c.aqueousDilutionSupported ? '' : ' [Non-Aqueous]'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950">
            <div className="text-xs">
              <div className="font-bold">{tText(selectedChem.identity.name, lang)}</div>
              <div className="text-slate-500 font-mono">
                CAS {selectedChem.identity.cas} • M = {selectedChem.properties.molarMass} g/mol
              </div>
            </div>
            <div className="flex gap-1">
              {selectedChem.identity.ghs.pictograms.map((code) => (
                <GhsBadge key={code} code={code} size="sm" />
              ))}
            </div>
          </div>

          {!selectedChem.aqueousDilutionSupported ? (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs sm:text-sm text-amber-950 dark:text-amber-100 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                {t('catalog.badgeNonAqueous')}
              </div>
              <p>
                {selectedChem.aqueousDilutionNote
                  ? tText(selectedChem.aqueousDilutionNote, lang)
                  : tText(selectedChem.properties.solubilityInWater, lang)}
              </p>
            </div>
          ) : (
            <>
              {/* Mode selector */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('mass_percent')}
                  className={cn(
                    'px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                    mode === 'mass_percent'
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  )}
                >
                  {t('lab.modeMassPct')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('molarity')}
                  className={cn(
                    'px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                    mode === 'molarity'
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  )}
                >
                  {t('lab.modeMolarity')}
                </button>
              </div>

              {/* Presets */}
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                  {t('lab.presetStock')}:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedChem.commercialGrades.commonConcentrations.map((cc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (mode === 'mass_percent') {
                          setSourceConc(String(cc.massPercent));
                        } else if (cc.molarityApprox) {
                          setSourceConc(String(cc.molarityApprox));
                        }
                      }}
                      className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-100 hover:bg-sky-100 dark:bg-slate-800 dark:hover:bg-sky-900/50 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      {cc.massPercent}% w/w
                      {cc.molarityApprox ? ` (~${cc.molarityApprox} M)` : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Numeric inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t('lab.sourceConc')} ({mode === 'molarity' ? 'mol/L' : '% w/w'})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={sourceConc}
                    onChange={(e) => setSourceConc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t('lab.targetConc')} ({mode === 'molarity' ? 'mol/L' : '% w/w'})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.001"
                    value={targetConc}
                    onChange={(e) => setTargetConc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {t('lab.finalVol')}
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="10"
                    max="100000"
                    value={finalVolMl}
                    onChange={(e) => setFinalVolMl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* RESULTS */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-base sm:text-lg font-bold border-b border-slate-200 dark:border-slate-800 pb-2">
            {t('lab.calcResultTitle')}
          </h2>

          {calcOutcome.error && (
            <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Input Rejected by Safety / Validation Engine</div>
                <p className="mt-0.5">{calcOutcome.error}</p>
              </div>
            </div>
          )}

          {calcOutcome.result && (
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-slate-900 text-sky-300 font-mono text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
                <span>{calcOutcome.result.formulaUsed}</span>
                <span className="text-slate-400">
                  ρ₁={calcOutcome.result.sourceDensityGPerMl} g/mL → ρ₂=
                  {calcOutcome.result.targetDensityGPerMl} g/mL
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('lab.takeStockVol')}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-sky-700 dark:text-sky-300 mt-0.5">
                    {calcOutcome.result.sourceVolumeMl} mL
                  </div>
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    ({t('lab.takeStockMass')}: {calcOutcome.result.sourceMassG} g)
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('lab.waterNeeded')}
                  </div>
                  <div className="font-mono text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {calcOutcome.result.waterMassG} g
                  </div>
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    (≈ {calcOutcome.result.waterVolumeApproxMl} mL H₂O @20°C)
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t('lab.finalSolution')}
                  </div>
                  <div className="font-mono text-xl font-extrabold mt-0.5">
                    {calcOutcome.result.finalVolumeMl} mL
                  </div>
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    ({calcOutcome.result.finalMassG} g • {calcOutcome.result.targetConcentration}{' '}
                    {calcOutcome.result.concentrationUnit})
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                <p className="font-medium">{t('lab.volumetricInstruction')}</p>
                {calcOutcome.result.volumeContractionNoteRequired && (
                  <p className="text-amber-700 dark:text-amber-400 font-semibold">
                    ⚠ {t('lab.contractionWarning')}
                  </p>
                )}
              </div>

              {/* Thermal Hazard Box */}
              <div
                className={cn(
                  'p-3.5 rounded-xl border flex items-start gap-3',
                  calcOutcome.result.thermalHazardLevel === 'high'
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                    : calcOutcome.result.thermalHazardLevel === 'moderate'
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900'
                )}
              >
                <Flame className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold">
                    {t('lab.heatEstimate')}: Q ≈ {calcOutcome.result.estimatedHeatKj} kJ • ΔT ≈ +
                    {calcOutcome.result.estimatedDeltaTCelsius}°C (T_est ≈{' '}
                    {calcOutcome.result.estimatedFinalTempCelsius}°C)
                  </div>
                  <div>
                    {calcOutcome.result.thermalHazardLevel === 'high'
                      ? t('lab.thermalHigh')
                      : calcOutcome.result.thermalHazardLevel === 'moderate'
                      ? t('lab.thermalMod')
                      : t('lab.thermalLow')}
                  </div>
                </div>
              </div>

              {/* Addition Order & Vessel Material */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950">
                  <div className="font-bold text-sky-700 dark:text-sky-400">
                    {t('lab.orderRule')}
                  </div>
                  <p className="mt-1">
                    {tText(selectedChem.dilutionParams.additionOrderRule, lang)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 space-y-1">
                  <div>
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      ✓ {t('lab.containersOk')}:{' '}
                    </strong>
                    {tText(selectedChem.dilutionParams.recommendedContainers, lang)}
                  </div>
                  <div>
                    <strong className="text-rose-700 dark:text-rose-400">
                      ✕ {t('lab.containersBad')}:{' '}
                    </strong>
                    {tText(selectedChem.dilutionParams.incompatibleContainers, lang)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* INTERACTIVE DRAG-AND-DROP LAB BENCH */}
      {selectedChem.aqueousDilutionSupported && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-lg font-bold">{t('lab.benchTitle')}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('lab.benchHint')}
              </p>
            </div>
            <button
              type="button"
              onClick={resetBench}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('lab.resetBench')}
            </button>
          </div>

          {/* STEP 1: PPE RACK */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                {t('lab.step1Ppe')}
              </h3>
              <button
                type="button"
                onClick={equipAllRequiredPpe}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                + Trang bị nhanh đủ PPE bắt buộc
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_PPE.map((ppeId) => {
                const isRequired =
                  selectedChem.dilutionParams.requiredPpeIds.includes(ppeId);
                const isEquipped = equippedPpe.has(ppeId);
                return (
                  <button
                    key={ppeId}
                    type="button"
                    onClick={() => togglePpe(ppeId)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5',
                      isEquipped
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : isRequired
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    )}
                  >
                    <span>{isEquipped ? '✓' : '○'}</span>
                    <span>{t(`lab.ppeLabels.${ppeId}`)}</span>
                    {isRequired && !isEquipped && (
                      <span className="text-[10px] px-1 rounded bg-amber-200 dark:bg-amber-800 text-amber-950 dark:text-amber-100">
                        *
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: VESSEL SELECTOR */}
          <div className="space-y-2">
            <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              {t('lab.step2Vessel')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'borosilicate', label: t('lab.vesselBorosilicate') },
                  { id: 'hdpe', label: t('lab.vesselHdpe') },
                  { id: 'aluminum', label: t('lab.vesselAluminum') },
                  { id: 'thin_glass', label: t('lab.vesselThinGlass') },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVessel(v.id);
                    setViolationAlert(null);
                  }}
                  className={cn(
                    'px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer',
                    vessel === v.id
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* STEP 3: DND BENCH */}
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* DRAGGABLE TOOLS PALETTE */}
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DraggableTool
                  id="water"
                  title={t('lab.itemWater')}
                  subtitle={`${calcOutcome.result?.waterMassG ?? '—'} g H₂O`}
                  icon={<Droplets className="w-5 h-5 text-sky-500" />}
                  accentClass="border-sky-200 dark:border-sky-900"
                  onQuickAction={executeBenchAction}
                />
                <DraggableTool
                  id="reagent"
                  title={`${t('lab.itemReagent')} (${selectedChem.identity.formulaDisplay})`}
                  subtitle={`${calcOutcome.result?.sourceVolumeMl ?? '—'} mL (${sourceConc}${mode === 'molarity' ? ' M' : '%'})`}
                  icon={<FlaskConical className="w-5 h-5 text-amber-500" />}
                  accentClass="border-amber-200 dark:border-amber-900"
                  onQuickAction={executeBenchAction}
                />
                <DraggableTool
                  id="ice_bath"
                  title={t('lab.itemIceBath')}
                  subtitle="0–4°C Cooling Jacket"
                  icon={<Snowflake className="w-5 h-5 text-cyan-500" />}
                  accentClass="border-cyan-200 dark:border-cyan-900"
                  onQuickAction={executeBenchAction}
                />
                <DraggableTool
                  id="stir"
                  title={t('lab.itemStir')}
                  subtitle={`20°C → ${finalVolMl} mL`}
                  icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                  accentClass="border-emerald-200 dark:border-emerald-900"
                  onQuickAction={executeBenchAction}
                />
                <DraggableTool
                  id="cap_tight"
                  title={t('lab.itemCapTight')}
                  subtitle="Test Gas/Pressure Safety"
                  icon={<AlertTriangle className="w-5 h-5 text-rose-500" />}
                  accentClass="border-rose-200 dark:border-rose-900"
                  onQuickAction={executeBenchAction}
                />
                <DraggableTool
                  id="mix_other_chem"
                  title="Trộn thêm chất thứ 2 (Javel / Axit / NH₃)"
                  subtitle="Test Incompatibility Guardrail"
                  icon={<AlertOctagon className="w-5 h-5 text-rose-600" />}
                  accentClass="border-rose-300 dark:border-rose-800"
                  onQuickAction={executeBenchAction}
                />
              </div>

              {/* CENTRAL DROP ZONE & VISUAL BEAKER */}
              <div className="lg:col-span-7">
                <MixingDropZone>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {t('lab.dropZoneTitle')}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-xs font-bold',
                        currentTempC >= 55
                          ? 'bg-rose-600 text-white'
                          : currentTempC >= 35
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      )}
                    >
                      <Thermometer className="w-3.5 h-3.5" />
                      {t('lab.tempLabel')}: {currentTempC}°C
                    </span>
                  </div>

                  {/* VISUAL BEAKER */}
                  <div className="my-4 flex flex-col items-center justify-center">
                    <div
                      className={cn(
                        'relative w-44 h-44 rounded-b-3xl border-4 border-t-0 border-slate-500 dark:border-slate-400 overflow-hidden flex items-end justify-center transition-all',
                        hasIceBath && 'ring-8 ring-cyan-300/50 dark:ring-cyan-500/30'
                      )}
                    >
                      {/* Graduation ticks */}
                      <div className="absolute right-2 top-4 bottom-4 flex flex-col justify-between text-[9px] font-mono text-slate-400 z-10">
                        <span>{finalVolMl}mL</span>
                        <span>75%</span>
                        <span>50%</span>
                        <span>25%</span>
                      </div>

                      {/* Liquid layer */}
                      <div
                        style={{
                          height: isStirredAndCalibrated
                            ? '82%'
                            : hasWater && hasReagent
                            ? '70%'
                            : hasWater
                            ? '52%'
                            : hasReagent
                            ? '24%'
                            : '0%',
                        }}
                        className={cn(
                          'w-full transition-all duration-500 relative',
                          isStirredAndCalibrated
                            ? 'bg-emerald-500/65'
                            : hasReagent && !hasWater
                            ? 'bg-amber-500/80'
                            : hasWater && hasReagent
                            ? 'bg-sky-500/75'
                            : 'bg-sky-300/60'
                        )}
                      >
                        {hasReagent && (
                          <>
                            <span className="w-2 h-2 rounded-full bg-white/70 absolute left-1/3 bottom-2 animate-bubble" />
                            <span className="w-1.5 h-1.5 rounded-full bg-white/70 absolute left-2/3 bottom-4 animate-bubble" />
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-2">{t('lab.dropHere')}</p>
                  </div>

                  {/* VIOLATION ALERT */}
                  {violationAlert && (
                    <div
                      role="alert"
                      className="mb-3 p-4 rounded-xl border-2 border-rose-600 bg-rose-50 dark:bg-rose-950/80 text-rose-950 dark:text-rose-100 space-y-1 animate-pulse"
                    >
                      <div className="font-extrabold text-xs sm:text-sm flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
                        <AlertOctagon className="w-5 h-5 shrink-0" />
                        <span>{violationAlert.title}</span>
                      </div>
                      <p className="text-xs leading-relaxed">{violationAlert.detail}</p>
                    </div>
                  )}

                  {/* COMPLETION BANNER */}
                  {isStirredAndCalibrated && !violationAlert && (
                    <div className="mb-3 p-3 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>{t('lab.statusSafeComplete')}</span>
                    </div>
                  )}

                  {/* STEP LOGS */}
                  {benchLogs.length > 0 && (
                    <ul className="space-y-1 text-xs font-mono bg-white/90 dark:bg-slate-900/90 p-3 rounded-xl border border-slate-200 dark:border-slate-800 max-h-32 overflow-y-auto">
                      {benchLogs.map((log, i) => (
                        <li key={i}>{log}</li>
                      ))}
                    </ul>
                  )}
                </MixingDropZone>
              </div>
            </div>
          </DndContext>
        </section>
      )}
    </div>
  );
};
