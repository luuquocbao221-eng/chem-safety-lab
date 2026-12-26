import { describe, it, expect } from 'vitest';
import {
  calculateDilution,
  interpolateDensityByMassPercent,
} from '../src/lib/chemistry/dilution';
import {
  assertDilutionAllowed,
  assertNoMultiChemicalMixing,
  checkPourOrderSafety,
  SafetyPolicyError,
} from '../src/lib/safety/guardrails';
import type { GroupAChemical, GroupBRestrictedItem } from '../src/types/chemical';

const mockH2SO4 = {
  id: 'h2so4',
  group: 'A',
  aqueousDilutionSupported: true,
  properties: { molarMass: 98.079 },
  commercialGrades: {
    conversionTable: [
      { massPercent: 10, densityGPerMl: 1.0661, gPerL: 106.6, molPerL: 1.087 },
      { massPercent: 30, densityGPerMl: 1.2185, gPerL: 365.6, molPerL: 3.727 },
      { massPercent: 50, densityGPerMl: 1.3951, gPerL: 697.6, molPerL: 7.112 },
      { massPercent: 98, densityGPerMl: 1.8361, gPerL: 1799.4, molPerL: 18.35 },
    ],
  },
  dilutionParams: {
    maxCommercialMassPercent: 98.5,
    maxCommercialMolarity: 18.4,
    molarHeatOfDilutionKjPerMol: 85,
    additionOrder: 'acid_to_water',
    requiresFumeHood: true,
    requiresIceBathThresholdDeltaT: 30,
    requiredPpeIds: ['goggles', 'faceshield', 'gloves_butyl', 'labcoat', 'apron'],
  },
} as unknown as GroupAChemical;

const mockToluene = {
  ...mockH2SO4,
  id: 'toluene',
  aqueousDilutionSupported: false,
} as unknown as GroupAChemical;

const mockCyanide = {
  id: 'cyanide-compounds',
  group: 'B',
} as unknown as GroupBRestrictedItem;

describe('Chemistry Dilution Engine & Safety Guardrails', () => {
  it('computes C1V1 = C2V2 molarity dilution accurately with mass balance for H2SO4', () => {
    const res = calculateDilution({
      chemical: mockH2SO4,
      mode: 'molarity',
      sourceConcentration: 18.0,
      targetConcentration: 1.0,
      targetAmount: 500, // 500 mL volumetric flask
    });

    expect(res.sourceVolumeMl).toBeCloseTo(27.78, 2);
    expect(res.finalVolumeMl).toBe(500);
    expect(res.additionOrder).toBe('acid_to_water');
    expect(res.estimatedHeatKj).toBeGreaterThan(30);
    expect(res.estimatedDeltaTCelsius).toBeGreaterThan(15);
  });

  it('computes mass-percent dilution using empirical density interpolation and flags volume contraction', () => {
    const d20 = interpolateDensityByMassPercent(
      mockH2SO4.commercialGrades.conversionTable,
      20
    );
    expect(d20).toBeCloseTo(1.1423, 3);

    const res = calculateDilution({
      chemical: mockH2SO4,
      mode: 'mass_percent',
      sourceConcentration: 98,
      targetConcentration: 20,
      targetAmount: 1000, // 1000 mL of 20% H2SO4
    });

    // 1000 mL * 1.1423 g/mL = 1142.3 g final mass
    expect(res.finalMassG).toBeCloseTo(1142.3, 1);
    // m1 = 1142.3 * 20 / 98 = 233.12 g of 98% H2SO4
    expect(res.sourceMassG).toBeCloseTo(233.12, 1);
    // V1 = 233.12 / 1.8361 = 126.97 mL
    expect(res.sourceVolumeMl).toBeCloseTo(126.97, 1);
    expect(res.waterMassG).toBeCloseTo(909.18, 1);
    expect(res.volumeContractionNoteRequired).toBe(true);
    expect(res.thermalHazardLevel).toBe('high');
    expect(res.requiresIceBath).toBe(true);
  });

  it('rejects target concentration >= source concentration (no concentration/boiling allowed)', () => {
    expect(() =>
      calculateDilution({
        chemical: mockH2SO4,
        mode: 'mass_percent',
        sourceConcentration: 20,
        targetConcentration: 50,
        targetAmount: 500,
      })
    ).toThrowError(SafetyPolicyError);
  });

  it('rejects source concentration exceeding commercial ceiling', () => {
    expect(() =>
      calculateDilution({
        chemical: mockH2SO4,
        mode: 'molarity',
        sourceConcentration: 25,
        targetConcentration: 1,
        targetAmount: 500,
      })
    ).toThrowError(/exceeds maximum commercial/);
  });

  it('strictly blocks Group B controlled chemicals from dilution engine and bench', () => {
    expect(() => assertDilutionAllowed(mockCyanide, 'cyanide-compounds')).toThrowError(
      SafetyPolicyError
    );
    expect(() => assertNoMultiChemicalMixing('water', 'chlorine-gas')).toThrowError(
      SafetyPolicyError
    );
  });

  it('strictly blocks immiscible/insoluble Group A substances from aqueous dilution', () => {
    expect(() => assertDilutionAllowed(mockToluene, 'toluene')).toThrowError(
      SafetyPolicyError
    );
  });

  it('strictly blocks mixing two distinct chemicals on the virtual lab bench', () => {
    expect(() => assertNoMultiChemicalMixing('naocl', 'hcl')).toThrowError(
      SafetyPolicyError
    );
    expect(() => assertNoMultiChemicalMixing('naocl', 'nh4oh')).toThrowError(
      SafetyPolicyError
    );
    // Single chemical + water is allowed
    expect(() => assertNoMultiChemicalMixing('water', 'h2so4')).not.toThrow();
  });

  it('flags pouring water into concentrated acid/alkali as a critical safety violation', () => {
    const check = checkPourOrderSafety({
      chemical: mockH2SO4,
      sourceConcentrationMassPct: 98,
      vesselHasConcentratedReagent: true,
      vesselHasWater: false,
      pouringItem: 'water',
    });
    expect(check.safe).toBe(false);
    expect(check.violationCode).toBe('REVERSE_ADDITION_WATER_INTO_CONCENTRATED');
  });
});
