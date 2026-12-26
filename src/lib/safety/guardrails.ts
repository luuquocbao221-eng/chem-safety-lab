import type { GroupAChemical, GroupBRestrictedItem } from '../../types/chemical';

export type SafetyViolationCode =
  | 'GROUP_B_PROHIBITED'
  | 'UNKNOWN_CHEMICAL'
  | 'AQUEOUS_DILUTION_UNSUPPORTED'
  | 'CHEMICAL_MIXING_PROHIBITED'
  | 'INVALID_NUMERIC_INPUT'
  | 'TARGET_NOT_LOWER_THAN_SOURCE'
  | 'EXCEEDS_COMMERCIAL_CEILING'
  | 'REVERSE_ADDITION_WATER_INTO_CONCENTRATED';

export class SafetyPolicyError extends Error {
  public readonly code: SafetyViolationCode;

  constructor(code: SafetyViolationCode, message: string) {
    super(message);
    this.name = 'SafetyPolicyError';
    this.code = code;
  }
}

export const GROUP_B_RESERVED_IDS = new Set([
  'cyanide-compounds',
  'mercury-compounds',
  'chlorine-gas',
  'ammonium-nitrate',
  'explosive-precursors',
  'narcotic-precursors',
  'cwc-scheduled-chemicals',
]);

/**
 * Hard-coded safety guardrail: validates that a chemical object is eligible for
 * single-solute aqueous dilution simulation. Group B and immiscible/insoluble Group A
 * chemicals are strictly blocked.
 */
export function assertDilutionAllowed(
  chemical: GroupAChemical | GroupBRestrictedItem | undefined | null,
  requestedId?: string
): asserts chemical is GroupAChemical {
  if (requestedId && GROUP_B_RESERVED_IDS.has(requestedId)) {
    throw new SafetyPolicyError(
      'GROUP_B_PROHIBITED',
      `Chemical "${requestedId}" belongs to controlled Group B. Dilution and preparation calculators are permanently disabled.`
    );
  }
  if (!chemical) {
    throw new SafetyPolicyError(
      'UNKNOWN_CHEMICAL',
      'Chemical not found in verified Group A registry.'
    );
  }
  if (chemical.group !== 'A') {
    throw new SafetyPolicyError(
      'GROUP_B_PROHIBITED',
      `Chemical "${chemical.id}" belongs to controlled Group B. Dilution and preparation calculators are permanently disabled.`
    );
  }
  if (!chemical.aqueousDilutionSupported) {
    throw new SafetyPolicyError(
      'AQUEOUS_DILUTION_UNSUPPORTED',
      `Chemical "${chemical.id}" is immiscible or practically insoluble in water; aqueous dilution calculation is not applicable.`
    );
  }
}

/**
 * Hard-coded safety guardrail: blocks any attempt to mix two distinct chemicals
 * on the virtual lab bench (prevents oxidizer-fuel, acid-bleach, ammonia-bleach, etc.).
 */
export function assertNoMultiChemicalMixing(
  vesselChemicalId: string | null,
  incomingChemicalId: string
): void {
  if (GROUP_B_RESERVED_IDS.has(incomingChemicalId)) {
    throw new SafetyPolicyError(
      'GROUP_B_PROHIBITED',
      `Controlled Group B substance "${incomingChemicalId}" cannot enter the lab bench.`
    );
  }
  if (
    vesselChemicalId &&
    vesselChemicalId !== 'water' &&
    incomingChemicalId !== 'water' &&
    vesselChemicalId !== incomingChemicalId
  ) {
    throw new SafetyPolicyError(
      'CHEMICAL_MIXING_PROHIBITED',
      `Mixing distinct chemicals ("${vesselChemicalId}" + "${incomingChemicalId}") is blocked by safety policy. This simulator strictly teaches single-substance aqueous dilution.`
    );
  }
}

/**
 * Checks whether pouring water into concentrated reagent in a vessel violates addition order.
 */
export function checkPourOrderSafety(params: {
  chemical: GroupAChemical;
  sourceConcentrationMassPct: number;
  vesselHasConcentratedReagent: boolean;
  vesselHasWater: boolean;
  pouringItem: 'water' | 'reagent';
}): { safe: boolean; violationCode?: SafetyViolationCode } {
  const {
    chemical,
    sourceConcentrationMassPct,
    vesselHasConcentratedReagent,
    vesselHasWater,
    pouringItem,
  } = params;

  const isExothermicAddition =
    chemical.dilutionParams.additionOrder === 'acid_to_water' ||
    chemical.dilutionParams.additionOrder === 'alkali_to_water';

  if (
    isExothermicAddition &&
    sourceConcentrationMassPct >= 25 &&
    pouringItem === 'water' &&
    vesselHasConcentratedReagent &&
    !vesselHasWater
  ) {
    return {
      safe: false,
      violationCode: 'REVERSE_ADDITION_WATER_INTO_CONCENTRATED',
    };
  }

  return { safe: true };
}
