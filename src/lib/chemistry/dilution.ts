import type { ConversionRow, GroupAChemical, PpeId } from '../../types/chemical';
import { assertDilutionAllowed, SafetyPolicyError } from '../safety/guardrails';

export type DilutionMode = 'molarity' | 'mass_percent';
export type ThermalHazardLevel = 'low' | 'moderate' | 'high';

export interface DilutionInput {
  chemical: GroupAChemical;
  mode: DilutionMode;
  sourceConcentration: number; // mol/L or % w/w
  targetConcentration: number; // mol/L or % w/w
  targetAmount: number; // Final volume in mL (for molarity or mass_percent by volume)
  targetAmountUnit?: 'mL' | 'g'; // Default 'mL'
}

export interface DilutionResult {
  mode: DilutionMode;
  chemicalId: string;
  formulaUsed: string;
  sourceConcentration: number;
  targetConcentration: number;
  concentrationUnit: 'mol/L' | '% w/w';
  sourceVolumeMl: number;
  sourceMassG: number;
  waterMassG: number;
  waterVolumeApproxMl: number;
  finalVolumeMl: number;
  finalMassG: number;
  sourceDensityGPerMl: number;
  targetDensityGPerMl: number;
  volumeContractionNoteRequired: boolean;
  molesSolute: number;
  estimatedHeatKj: number;
  estimatedDeltaTCelsius: number;
  estimatedFinalTempCelsius: number;
  thermalHazardLevel: ThermalHazardLevel;
  requiresIceBath: boolean;
  additionOrder: GroupAChemical['dilutionParams']['additionOrder'];
  requiredPpeIds: PpeId[];
  requiresFumeHood: boolean;
}

const SPECIFIC_HEAT_AQUEOUS_KJ_PER_G_K = 0.004184;
const AMBIENT_TEMP_C = 25;

/**
 * Linearly interpolates density (g/mL at 20°C) from a chemical's empirical conversionTable.
 * Anchors 0% w/w to pure water at 20°C (0.9982 g/mL) if not explicitly present.
 */
export function interpolateDensityByMassPercent(
  table: ConversionRow[],
  massPercent: number
): number {
  if (massPercent <= 0) return 0.9982;
  if (!table || table.length === 0) return 1.0;

  const sorted = [...table].sort((a, b) => a.massPercent - b.massPercent);
  const points: Array<{ w: number; d: number }> =
    sorted[0].massPercent > 0
      ? [
          { w: 0, d: 0.9982 },
          ...sorted.map((r) => ({ w: r.massPercent, d: r.densityGPerMl })),
        ]
      : sorted.map((r) => ({ w: r.massPercent, d: r.densityGPerMl }));

  if (massPercent <= points[0].w) return points[0].d;
  if (massPercent >= points[points.length - 1].w) {
    return points[points.length - 1].d;
  }

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (massPercent >= p1.w && massPercent <= p2.w) {
      if (p2.w === p1.w) return p1.d;
      const ratio = (massPercent - p1.w) / (p2.w - p1.w);
      return Number((p1.d + ratio * (p2.d - p1.d)).toFixed(4));
    }
  }
  return 1.0;
}

/**
 * Interpolates density & approximate mass% from molarity (mol/L).
 */
export function interpolateFromMolarity(
  table: ConversionRow[],
  molarity: number,
  molarMass: number
): { densityGPerMl: number; massPercent: number } {
  if (molarity <= 0) return { densityGPerMl: 0.9982, massPercent: 0 };
  if (!table || table.length === 0) {
    const gPerL = molarity * molarMass;
    return {
      densityGPerMl: 1.0,
      massPercent: Math.min(100, gPerL / 10),
    };
  }

  const sorted = [...table].sort((a, b) => a.molPerL - b.molPerL);
  const points =
    sorted[0].molPerL > 0
      ? [{ m: 0, d: 0.9982, w: 0 }, ...sorted.map((r) => ({ m: r.molPerL, d: r.densityGPerMl, w: r.massPercent }))]
      : sorted.map((r) => ({ m: r.molPerL, d: r.densityGPerMl, w: r.massPercent }));

  if (molarity >= points[points.length - 1].m) {
    const last = points[points.length - 1];
    return { densityGPerMl: last.d, massPercent: last.w };
  }

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (molarity >= p1.m && molarity <= p2.m) {
      const ratio = p2.m === p1.m ? 0 : (molarity - p1.m) / (p2.m - p1.m);
      return {
        densityGPerMl: Number((p1.d + ratio * (p2.d - p1.d)).toFixed(4)),
        massPercent: Number((p1.w + ratio * (p2.w - p1.w)).toFixed(2)),
      };
    }
  }
  return { densityGPerMl: 1.0, massPercent: 0 };
}

function validatePositiveFinite(n: number, label: string): void {
  if (!Number.isFinite(n) || n <= 0) {
    throw new SafetyPolicyError(
      'INVALID_NUMERIC_INPUT',
      `Invalid value for ${label}: must be a finite positive number.`
    );
  }
}

export function calculateDilution(input: DilutionInput): DilutionResult {
  const {
    chemical,
    mode,
    sourceConcentration,
    targetConcentration,
    targetAmount,
    targetAmountUnit = 'mL',
  } = input;

  assertDilutionAllowed(chemical, chemical?.id);

  validatePositiveFinite(sourceConcentration, 'sourceConcentration');
  validatePositiveFinite(targetConcentration, 'targetConcentration');
  validatePositiveFinite(targetAmount, 'targetAmount');

  if (targetAmount > 100_000) {
    throw new SafetyPolicyError(
      'INVALID_NUMERIC_INPUT',
      'Lab simulator maximum batch size is 100,000 mL (100 L).'
    );
  }

  if (targetConcentration >= sourceConcentration) {
    throw new SafetyPolicyError(
      'TARGET_NOT_LOWER_THAN_SOURCE',
      'Target concentration must be strictly lower than source concentration (only dilution is permitted).'
    );
  }

  const table = chemical.commercialGrades.conversionTable;
  const molarMass = chemical.properties.molarMass;

  let sourceVolumeMl = 0;
  let sourceMassG = 0;
  let waterMassG = 0;
  let finalVolumeMl = 0;
  let finalMassG = 0;
  let sourceDensity = 1;
  let targetDensity = 1;
  let molesSolute = 0;
  let formulaUsed = '';

  if (mode === 'molarity') {
    const maxM = chemical.dilutionParams.maxCommercialMolarity;
    if (maxM > 0 && sourceConcentration > maxM * 1.02) {
      throw new SafetyPolicyError(
        'EXCEEDS_COMMERCIAL_CEILING',
        `Source molarity (${sourceConcentration} M) exceeds maximum commercial concentration (${maxM} M).`
      );
    }

    finalVolumeMl = targetAmount; // Volumetric flask V2 in mL
    // C1 * V1 = C2 * V2 => V1 = (C2 * V2) / C1
    sourceVolumeMl = (targetConcentration * finalVolumeMl) / sourceConcentration;
    const srcProps = interpolateFromMolarity(table, sourceConcentration, molarMass);
    const dstProps = interpolateFromMolarity(table, targetConcentration, molarMass);
    sourceDensity = srcProps.densityGPerMl;
    targetDensity = dstProps.densityGPerMl;

    sourceMassG = sourceVolumeMl * sourceDensity;
    finalMassG = finalVolumeMl * targetDensity;
    // Mass conservation gives exact water mass even when volume contracts!
    waterMassG = Math.max(0, finalMassG - sourceMassG);
    molesSolute = (targetConcentration * finalVolumeMl) / 1000;
    formulaUsed = 'C₁ · V₁ = C₂ · V₂  ⇒  V₁ = (C₂ · V₂) / C₁';
  } else {
    const maxW = chemical.dilutionParams.maxCommercialMassPercent;
    if (maxW > 0 && sourceConcentration > maxW * 1.005) {
      throw new SafetyPolicyError(
        'EXCEEDS_COMMERCIAL_CEILING',
        `Source mass percent (${sourceConcentration}%) exceeds maximum commercial concentration (${maxW}%).`
      );
    }

    sourceDensity = interpolateDensityByMassPercent(table, sourceConcentration);
    targetDensity = interpolateDensityByMassPercent(table, targetConcentration);

    if (targetAmountUnit === 'g') {
      finalMassG = targetAmount;
      finalVolumeMl = finalMassG / targetDensity;
    } else {
      finalVolumeMl = targetAmount;
      finalMassG = finalVolumeMl * targetDensity;
    }

    // Mass balance: m1 * w1 = m2 * w2 => m1 = (m2 * w2) / w1
    sourceMassG = (finalMassG * targetConcentration) / sourceConcentration;
    sourceVolumeMl = sourceMassG / sourceDensity;
    waterMassG = Math.max(0, finalMassG - sourceMassG);
    const pureSoluteG = (finalMassG * targetConcentration) / 100;
    molesSolute = pureSoluteG / molarMass;
    formulaUsed = 'm₁ · w₁% = m₂ · w₂%  (ρ nội suy tại 20°C: m = ρ · V)';
  }

  const waterVolumeApproxMl = waterMassG / 0.9982;

  // Estimate exothermic heat release: fraction of dilution extent * molar heat of dilution
  // Concentrating factor scales by how concentrated the stock was relative to max commercial
  const maxRef =
    mode === 'molarity'
      ? Math.max(chemical.dilutionParams.maxCommercialMolarity, sourceConcentration)
      : Math.max(chemical.dilutionParams.maxCommercialMassPercent, sourceConcentration);
  const dilutionSpanFraction =
    maxRef > 0 ? (sourceConcentration - targetConcentration) / maxRef : 0;

  const estimatedHeatKj =
    molesSolute *
    chemical.dilutionParams.molarHeatOfDilutionKjPerMol *
    Math.max(0.15, dilutionSpanFraction);

  // Adiabatic temperature rise estimate: ΔT = Q / (m_final * Cp)
  const heatCapacityKjPerK =
    Math.max(finalMassG, 1) * SPECIFIC_HEAT_AQUEOUS_KJ_PER_G_K;
  const estimatedDeltaTCelsius = Math.min(
    110,
    estimatedHeatKj / heatCapacityKjPerK
  );
  const estimatedFinalTempCelsius = AMBIENT_TEMP_C + estimatedDeltaTCelsius;

  let thermalHazardLevel: ThermalHazardLevel = 'low';
  if (
    estimatedDeltaTCelsius >=
      chemical.dilutionParams.requiresIceBathThresholdDeltaT ||
    estimatedFinalTempCelsius >= 60
  ) {
    thermalHazardLevel = 'high';
  } else if (estimatedDeltaTCelsius >= 10) {
    thermalHazardLevel = 'moderate';
  }

  const volumeContractionNoteRequired =
    Math.abs(sourceVolumeMl + waterVolumeApproxMl - finalVolumeMl) /
      finalVolumeMl >
    0.008;

  return {
    mode,
    chemicalId: chemical.id,
    formulaUsed,
    sourceConcentration: Number(sourceConcentration.toFixed(3)),
    targetConcentration: Number(targetConcentration.toFixed(3)),
    concentrationUnit: mode === 'molarity' ? 'mol/L' : '% w/w',
    sourceVolumeMl: Number(sourceVolumeMl.toFixed(2)),
    sourceMassG: Number(sourceMassG.toFixed(2)),
    waterMassG: Number(waterMassG.toFixed(2)),
    waterVolumeApproxMl: Number(waterVolumeApproxMl.toFixed(2)),
    finalVolumeMl: Number(finalVolumeMl.toFixed(2)),
    finalMassG: Number(finalMassG.toFixed(2)),
    sourceDensityGPerMl: sourceDensity,
    targetDensityGPerMl: targetDensity,
    volumeContractionNoteRequired,
    molesSolute: Number(molesSolute.toFixed(4)),
    estimatedHeatKj: Number(estimatedHeatKj.toFixed(2)),
    estimatedDeltaTCelsius: Number(estimatedDeltaTCelsius.toFixed(1)),
    estimatedFinalTempCelsius: Number(estimatedFinalTempCelsius.toFixed(1)),
    thermalHazardLevel,
    requiresIceBath: thermalHazardLevel === 'high',
    additionOrder: chemical.dilutionParams.additionOrder,
    requiredPpeIds: chemical.dilutionParams.requiredPpeIds,
    requiresFumeHood: chemical.dilutionParams.requiresFumeHood,
  };
}
