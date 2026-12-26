import type {
  GroupAChemical,
  GroupBRestrictedItem,
  IncompatibilityMatrixData,
  TrainingBank,
} from '../types/chemical';

const groupAModules = import.meta.glob('./chemicals/group-a/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, GroupAChemical>;

const groupBModules = import.meta.glob('./chemicals/group-b.json', {
  eager: true,
  import: 'default',
}) as Record<string, GroupBRestrictedItem[]>;

const matrixModules = import.meta.glob('./incompatibility-matrix.json', {
  eager: true,
  import: 'default',
}) as Record<string, IncompatibilityMatrixData>;

const trainingModules = import.meta.glob('./training-bank.json', {
  eager: true,
  import: 'default',
}) as Record<string, TrainingBank>;

const SHOWCASE_ORDER = ['naoh', 'h2so4', 'hcl', 'h2o2', 'naocl'];

const allGroupA: GroupAChemical[] = Object.values(groupAModules).sort((a, b) => {
  const idxA = SHOWCASE_ORDER.indexOf(a.id);
  const idxB = SHOWCASE_ORDER.indexOf(b.id);
  if (idxA !== -1 && idxB !== -1) return idxA - idxB;
  if (idxA !== -1) return -1;
  if (idxB !== -1) return 1;
  return a.id.localeCompare(b.id);
});

const groupAMap = new Map<string, GroupAChemical>(
  allGroupA.map((c) => [c.id, c])
);

const allGroupB: GroupBRestrictedItem[] =
  Object.values(groupBModules)[0] ?? [];
const groupBMap = new Map<string, GroupBRestrictedItem>(
  allGroupB.map((item) => [item.id, item])
);

const matrixData: IncompatibilityMatrixData = Object.values(matrixModules)[0] ?? {
  groups: [],
  pairs: [],
  updatedAt: '2026-12-26',
  nguon: [],
};

const trainingBank: TrainingBank = Object.values(trainingModules)[0] ?? {
  quizzes: [],
  hazardScenarios: [],
};

export function getAllGroupAChemicals(): GroupAChemical[] {
  return allGroupA;
}

export function getDilutableGroupAChemicals(): GroupAChemical[] {
  return allGroupA.filter((c) => c.aqueousDilutionSupported);
}

export function getGroupAChemicalById(id: string | undefined): GroupAChemical | undefined {
  if (!id) return undefined;
  return groupAMap.get(id);
}

export function getAllGroupBItems(): GroupBRestrictedItem[] {
  return allGroupB;
}

export function getGroupBItemById(id: string | undefined): GroupBRestrictedItem | undefined {
  if (!id) return undefined;
  return groupBMap.get(id);
}

export function getIncompatibilityMatrix(): IncompatibilityMatrixData {
  return matrixData;
}

export function getTrainingBank(): TrainingBank {
  return trainingBank;
}
