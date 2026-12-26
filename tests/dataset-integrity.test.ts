import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  GroupAChemicalSchema,
  GroupBRestrictedItemSchema,
} from '../src/types/chemical';
import { calculateDilution } from '../src/lib/chemistry/dilution';
import {
  assertDilutionAllowed,
  SafetyPolicyError,
} from '../src/lib/safety/guardrails';

const root = process.cwd();
const groupADir = join(root, 'src', 'data', 'chemicals', 'group-a');
const groupBPath = join(root, 'src', 'data', 'chemicals', 'group-b.json');

describe('Full Dataset & Offline 3D SDF Integrity', () => {
  const files = readdirSync(groupADir).filter((f) => f.endsWith('.json'));
  const chemicals = files.map((f) =>
    GroupAChemicalSchema.parse(
      JSON.parse(readFileSync(join(groupADir, f), 'utf-8'))
    )
  );

  it('contains all 20 required Group A chemicals with 5 full showcase datasets', () => {
    expect(chemicals.length).toBe(20);
    const fullIds = chemicals
      .filter((c) => c.dataCompleteness === 'full')
      .map((c) => c.id)
      .sort();
    expect(fullIds).toEqual(['h2o2', 'h2so4', 'hcl', 'naocl', 'naoh']);
  });

  it('calculates valid aqueous dilutions for every water-dilutable Group A chemical and blocks non-aqueous ones', () => {
    for (const chem of chemicals) {
      if (chem.aqueousDilutionSupported) {
        const topStock =
          chem.commercialGrades.commonConcentrations[0]?.massPercent ??
          chem.dilutionParams.maxCommercialMassPercent;
        const target = Number((topStock * 0.25).toFixed(2));
        const res = calculateDilution({
          chemical: chem,
          mode: 'mass_percent',
          sourceConcentration: topStock,
          targetConcentration: target,
          targetAmount: 250,
        });
        expect(res.sourceMassG).toBeGreaterThan(0);
        expect(res.waterMassG).toBeGreaterThan(0);
        expect(res.finalVolumeMl).toBe(250);
      } else {
        expect(() => assertDilutionAllowed(chem, chem.id)).toThrowError(
          SafetyPolicyError
        );
      }
    }
  });

  it('validates all 20 offline V2000 3D .sdf molecular files for 3Dmol.js compatibility', () => {
    for (const chem of chemicals) {
      const sdfPath = join(root, 'public', chem.structure.sdf3dPath);
      const sdf = readFileSync(sdfPath, 'utf-8');
      const lines = sdf.split(/\r?\n/);
      expect(lines.length).toBeGreaterThanOrEqual(6);

      const countsLine = lines[3];
      expect(countsLine.endsWith('V2000')).toBe(true);
      const atomCount = parseInt(countsLine.substring(0, 3), 10);
      const bondCount = parseInt(countsLine.substring(3, 6), 10);
      expect(atomCount).toBeGreaterThan(0);
      expect(bondCount).toBeGreaterThanOrEqual(0);

      for (let i = 0; i < atomCount; i++) {
        const atomLine = lines[4 + i];
        const x = parseFloat(atomLine.substring(0, 10));
        const y = parseFloat(atomLine.substring(10, 20));
        const z = parseFloat(atomLine.substring(20, 30));
        const elem = atomLine.substring(31, 34).trim();
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
        expect(Number.isFinite(z)).toBe(true);
        expect(elem.length).toBeGreaterThan(0);
      }

      expect(lines[4 + atomCount + bondCount]).toBe('M  END');
    }
  });

  it('enforces strict Group B lock across all 7 restricted profiles', () => {
    const rawB = JSON.parse(readFileSync(groupBPath, 'utf-8')) as unknown[];
    expect(rawB.length).toBe(7);
    for (const entry of rawB) {
      const parsed = GroupBRestrictedItemSchema.parse(entry);
      expect(() => assertDilutionAllowed(parsed, parsed.id)).toThrowError(
        SafetyPolicyError
      );
    }
  });
});
