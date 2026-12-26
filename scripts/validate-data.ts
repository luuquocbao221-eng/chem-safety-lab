import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  GroupAChemicalSchema,
  GroupBRestrictedItemSchema,
  IncompatibilityMatrixSchema,
  TrainingBankSchema,
} from '../src/types/chemical';
import { z } from 'zod';

const root = process.cwd();
const groupADir = join(root, 'src', 'data', 'chemicals', 'group-a');
const groupBPath = join(root, 'src', 'data', 'chemicals', 'group-b.json');
const matrixPath = join(root, 'src', 'data', 'incompatibility-matrix.json');
const trainingPath = join(root, 'src', 'data', 'training-bank.json');

const EXPECTED_GROUP_A_IDS = [
  'naoh',
  'h2so4',
  'hcl',
  'hno3',
  'nh4oh',
  'h2o2',
  'naocl',
  'methanol',
  'ethanol',
  'isopropanol',
  'acetone',
  'toluene',
  'xylene',
  'mek',
  'phenol',
  'formaldehyde',
  'kmno4',
  'na2co3',
  'caco3',
  'acetic-acid',
];

const EXPECTED_FULL_IDS = ['naoh', 'h2so4', 'hcl', 'h2o2', 'naocl'];

let errors = 0;

function fail(msg: string) {
  console.error(`❌ [validate:data] ${msg}`);
  errors++;
}

if (!existsSync(groupADir)) {
  fail(`Missing Group A directory: ${groupADir}`);
} else {
  const files = readdirSync(groupADir).filter((f) => f.endsWith('.json'));
  const seenIds = new Set<string>();

  for (const file of files) {
    const fullPath = join(groupADir, file);
    try {
      const raw = JSON.parse(readFileSync(fullPath, 'utf-8'));
      const parsed = GroupAChemicalSchema.parse(raw);
      seenIds.add(parsed.id);

      if (`${parsed.id}.json` !== file) {
        fail(`File ${file} has mismatched internal id "${parsed.id}"`);
      }

      if (EXPECTED_FULL_IDS.includes(parsed.id) && parsed.dataCompleteness !== 'full') {
        fail(`Showcase chemical "${parsed.id}" must have dataCompleteness === "full"`);
      }

      const svgPath = join(root, 'public', parsed.structure.svg2dPath);
      const sdfPath = join(root, 'public', parsed.structure.sdf3dPath);
      if (!existsSync(svgPath)) {
        fail(`Missing 2D SVG structure asset for ${parsed.id}: ${parsed.structure.svg2dPath}`);
      }
      if (!existsSync(sdfPath)) {
        fail(`Missing 3D SDF structure asset for ${parsed.id}: ${parsed.structure.sdf3dPath}`);
      }
    } catch (err) {
      fail(`Invalid Group A file ${file}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  for (const expectedId of EXPECTED_GROUP_A_IDS) {
    if (!seenIds.has(expectedId)) {
      fail(`Missing required Group A chemical JSON: ${expectedId}.json`);
    }
  }
}

// Validate Group B
if (!existsSync(groupBPath)) {
  fail(`Missing Group B file: ${groupBPath}`);
} else {
  try {
    const raw = JSON.parse(readFileSync(groupBPath, 'utf-8'));
    const arr = z.array(GroupBRestrictedItemSchema).min(7).parse(raw);
    console.log(`✅ Validated ${arr.length} Group B restricted profiles`);
  } catch (err) {
    fail(`Invalid Group B file: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Validate Incompatibility Matrix
if (!existsSync(matrixPath)) {
  fail(`Missing incompatibility matrix file: ${matrixPath}`);
} else {
  try {
    const raw = JSON.parse(readFileSync(matrixPath, 'utf-8'));
    const matrix = IncompatibilityMatrixSchema.parse(raw);
    console.log(`✅ Validated incompatibility matrix (${matrix.groups.length} groups, ${matrix.pairs.length} rules)`);
  } catch (err) {
    fail(`Invalid incompatibility matrix: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Validate Training Bank
if (!existsSync(trainingPath)) {
  fail(`Missing training bank file: ${trainingPath}`);
} else {
  try {
    const raw = JSON.parse(readFileSync(trainingPath, 'utf-8'));
    const bank = TrainingBankSchema.parse(raw);
    console.log(`✅ Validated training bank (${bank.quizzes.length} quizzes, ${bank.hazardScenarios.length} hazard scenarios)`);
  } catch (err) {
    fail(`Invalid training bank: ${err instanceof Error ? err.message : String(err)}`);
  }
}

if (errors > 0) {
  console.error(`\n❌ Data validation failed with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log(`\n✅ All 20 Group A chemicals, Group B profiles, incompatibility matrix, and training datasets passed Zod validation!`);
}
