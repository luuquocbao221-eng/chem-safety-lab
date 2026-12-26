import { z } from 'zod';

export const SupportedLangSchema = z.enum(['vi', 'en', 'zh']);
export type SupportedLang = z.infer<typeof SupportedLangSchema>;

export const LocalizedTextSchema = z.object({
  vi: z.string().min(1),
  en: z.string().min(1),
  zh: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const ChineseIdentitySchema = z.object({
  hanzi: z.string().min(1),
  pinyin: z.string().min(1),
  gbStandardRef: z.string().min(1),
});
export type ChineseIdentity = z.infer<typeof ChineseIdentitySchema>;

export const GhsPictogramCodeSchema = z.enum([
  'GHS01', // Exploding bomb
  'GHS02', // Flame
  'GHS03', // Flame over circle (Oxidizer)
  'GHS04', // Gas cylinder
  'GHS05', // Corrosion
  'GHS06', // Skull and crossbones
  'GHS07', // Exclamation mark
  'GHS08', // Health hazard
  'GHS09', // Environment
]);
export type GhsPictogramCode = z.infer<typeof GhsPictogramCodeSchema>;

export const PpeIdSchema = z.enum([
  'goggles',
  'faceshield',
  'gloves_nitrile',
  'gloves_butyl',
  'gloves_neoprene',
  'labcoat',
  'apron',
  'respirator',
  'fumehood',
]);
export type PpeId = z.infer<typeof PpeIdSchema>;

export const SourceRefSchema = z.object({
  name: z.string().min(1),
  refId: z.string().optional(),
  url: z.string().url().optional(),
  note: z.string().optional(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const ConversionRowSchema = z.object({
  massPercent: z.number().min(0).max(100),
  densityGPerMl: z.number().positive(),
  gPerL: z.number().nonnegative(),
  molPerL: z.number().nonnegative(),
});
export type ConversionRow = z.infer<typeof ConversionRowSchema>;

// Strictly forbid DIY synthesis / dangerous operating parameters in industrialProduction
const ForbiddenProcessKeywords = [
  /tự chế tại nhà/i,
  /homemade/i,
  /diy synthesis/i,
];

export const GroupAChemicalSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  group: z.literal('A'),
  dataCompleteness: z.enum(['full', 'scaffold']),
  category: z.enum([
    'acid',
    'alkali',
    'oxidizer',
    'organic_solvent',
    'inorganic_salt',
    'disinfectant_aldehyde',
  ]),
  aqueousDilutionSupported: z.boolean(),
  aqueousDilutionNote: LocalizedTextSchema.optional(),

  // 1. Identity
  identity: z.object({
    name: LocalizedTextSchema,
    chineseGb: ChineseIdentitySchema,
    iupacName: z.string().min(1),
    tradeNames: z.object({
      vi: z.array(z.string()).min(1),
      en: z.array(z.string()).min(1),
      zh: z.array(z.string()).min(1),
    }),
    formula: z.string().min(1),
    formulaDisplay: z.string().min(1),
    smiles: z.string().min(1),
    pubchemCid: z.number().int().positive(),
    cas: z.string().min(2),
    hsCode: z.string().min(4),
    unNumber: z.string().min(1),
    ghs: z.object({
      signalWord: z.enum(['danger', 'warning', 'none']),
      pictograms: z.array(GhsPictogramCodeSchema),
      hStatements: z.array(
        z.object({
          code: z.string().min(3),
          text: LocalizedTextSchema,
        })
      ),
      pStatements: z.array(
        z.object({
          code: z.string().min(3),
          text: LocalizedTextSchema,
        })
      ),
    }),
  }),

  // 2. Structure
  structure: z.object({
    svg2dPath: z.string().min(1),
    sdf3dPath: z.string().min(1),
    bondType: LocalizedTextSchema,
    molecularGeometry: LocalizedTextSchema,
    polarity: LocalizedTextSchema,
  }),

  // 3. Properties
  properties: z.object({
    molarMass: z.number().positive(),
    appearance: LocalizedTextSchema,
    density: LocalizedTextSchema,
    meltingPoint: LocalizedTextSchema,
    boilingPoint: LocalizedTextSchema,
    solubilityInWater: LocalizedTextSchema,
    ph: LocalizedTextSchema,
    vaporPressure: LocalizedTextSchema,
    flashPoint: LocalizedTextSchema,
    explosiveLimits: LocalizedTextSchema,
  }),

  // 4. Commercial concentrations & purity grades
  commercialGrades: z.object({
    commonConcentrations: z.array(
      z.object({
        label: LocalizedTextSchema,
        massPercent: z.number().gt(0).lte(100),
        molarityApprox: z.number().nonnegative().optional(),
        densityAt20C: z.number().positive(),
      })
    ),
    purityGrades: z.array(
      z.object({
        grade: z.string().min(1),
        description: LocalizedTextSchema,
      })
    ),
    standards: z.array(z.string()).min(1),
    conversionTable: z.array(ConversionRowSchema),
  }),

  // 5. Dilution parameters
  dilutionParams: z.object({
    maxCommercialMassPercent: z.number().min(0).max(100),
    maxCommercialMolarity: z.number().min(0),
    molarHeatOfDilutionKjPerMol: z.number().min(0),
    additionOrder: z.enum([
      'acid_to_water',
      'alkali_to_water',
      'solute_to_water',
      'not_applicable',
    ]),
    additionOrderRule: LocalizedTextSchema,
    recommendedContainers: LocalizedTextSchema,
    incompatibleContainers: LocalizedTextSchema,
    requiresFumeHood: z.boolean(),
    requiresIceBathThresholdDeltaT: z.number().positive(),
    requiredPpeIds: z.array(PpeIdSchema).min(1),
  }),

  // 6. Textbook-level industrial production
  industrialProduction: z
    .object({
      processName: LocalizedTextSchema,
      feedstocks: LocalizedTextSchema,
      overallEquation: z.string().min(1),
      blockDiagramSteps: z
        .array(
          z.object({
            stepTitle: LocalizedTextSchema,
            description: LocalizedTextSchema,
          })
        )
        .min(2),
      economicSignificance: LocalizedTextSchema,
    })
    .superRefine((val, ctx) => {
      const blob = JSON.stringify(val);
      for (const re of ForbiddenProcessKeywords) {
        if (re.test(blob)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Forbidden DIY keyword matched in industrialProduction: ${re}`,
          });
        }
      }
    }),

  // 7. Applications
  applications: z.object({
    byIndustry: z
      .array(
        z.object({
          industry: LocalizedTextSchema,
          role: LocalizedTextSchema,
        })
      )
      .min(1),
    vietnamAndDongNaiContext: LocalizedTextSchema,
  }),

  // 8. Degradation & spoilage
  degradationAndStorage: z.object({
    mechanism: LocalizedTextSchema,
    visualSigns: LocalizedTextSchema,
    acceleratingFactors: LocalizedTextSchema,
    storageInstructions: LocalizedTextSchema,
    shelfLife: LocalizedTextSchema,
  }),

  // 9. Operational mistakes & risks
  operationalRisks: z
    .array(
      z.object({
        mistake: LocalizedTextSchema,
        consequence: LocalizedTextSchema,
        correctWay: LocalizedTextSchema,
      })
    )
    .min(2),

  // 10. Key incompatibilities summary
  incompatibilitySummary: z
    .array(
      z.object({
        targetGroup: LocalizedTextSchema,
        hazardWarning: LocalizedTextSchema,
      })
    )
    .min(1),

  // 11. EHS Safety
  safety: z.object({
    mandatoryPpe: LocalizedTextSchema,
    ventilationAndEmergencyEquipment: LocalizedTextSchema,
    firstAid: z.object({
      eye: LocalizedTextSchema,
      skin: LocalizedTextSchema,
      inhalation: LocalizedTextSchema,
      ingestion: LocalizedTextSchema,
    }),
    spillResponse: LocalizedTextSchema,
    wasteAndQcvn: LocalizedTextSchema,
    fireProtection: LocalizedTextSchema,
    occupationalExposureLimits: z.object({
      twa: LocalizedTextSchema,
      stel: LocalizedTextSchema,
      referenceStandard: z.string().min(1),
    }),
  }),

  // 12. Vietnam legal framework (2025 Law & 2026 Decrees)
  vietnamLegal: z.object({
    classification: LocalizedTextSchema,
    legalBasis: z.array(z.string()).min(1),
    importDeclaration: LocalizedTextSchema,
    licensingAndControl: LocalizedTextSchema,
    mixtureThreshold: LocalizedTextSchema,
    legalVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),

  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nguon: z.array(SourceRefSchema).min(2),
});

export type GroupAChemical = z.infer<typeof GroupAChemicalSchema>;

// Group B — STRICT schema: cannot include dilutionParams, conversionTable, or industrialProduction
export const GroupBRestrictedItemSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    group: z.literal('B'),
    name: LocalizedTextSchema,
    chineseGb: ChineseIdentitySchema,
    representativeFormulas: z.array(z.string()).min(1),
    casExamples: z.array(z.string()).min(1),
    ghsPictograms: z.array(GhsPictogramCodeSchema).min(1),
    vietnamLegalStatus: LocalizedTextSchema,
    legalBasis: z.array(z.string()).min(1),
    hazardSummary: LocalizedTextSchema,
    legitimateAuthorizedUses: LocalizedTextSchema,
    controlRationale: LocalizedTextSchema,
    legalVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    nguon: z.array(SourceRefSchema).min(2),
  })
  .strict();

export type GroupBRestrictedItem = z.infer<typeof GroupBRestrictedItemSchema>;

export const IncompatibilitySeveritySchema = z.enum([
  'compatible',
  'caution',
  'incompatible',
]);
export type IncompatibilitySeverity = z.infer<
  typeof IncompatibilitySeveritySchema
>;

export const IncompatibilityMatrixSchema = z.object({
  groups: z.array(
    z.object({
      id: z.string().min(1),
      label: LocalizedTextSchema,
      examples: LocalizedTextSchema,
    })
  ),
  pairs: z.array(
    z.object({
      groupA: z.string().min(1),
      groupB: z.string().min(1),
      severity: IncompatibilitySeveritySchema,
      hazardCategory: z.enum([
        'none',
        'toxic_gas',
        'violent_exotherm',
        'fire_explosion',
        'pressure_rupture',
      ]),
      warningSummary: LocalizedTextSchema,
      storageRule: LocalizedTextSchema,
    })
  ),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nguon: z.array(SourceRefSchema).min(1),
});
export type IncompatibilityMatrixData = z.infer<
  typeof IncompatibilityMatrixSchema
>;

export const DilutionQuizQuestionSchema = z.object({
  id: z.string().min(1),
  difficulty: z.enum(['basic', 'intermediate', 'advanced']),
  chemicalId: z.string().min(1),
  prompt: LocalizedTextSchema,
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: LocalizedTextSchema,
      })
    )
    .min(3),
  correctOptionId: z.string().min(1),
  explanation: LocalizedTextSchema,
});
export type DilutionQuizQuestion = z.infer<typeof DilutionQuizQuestionSchema>;

export const HazardScenarioSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  chemicalId: z.string().min(1),
  context: LocalizedTextSchema,
  steps: z
    .array(
      z.object({
        stepNumber: z.number().int().positive(),
        text: LocalizedTextSchema,
        isViolation: z.boolean(),
        violationExplanation: LocalizedTextSchema.optional(),
      })
    )
    .min(4),
});
export type HazardScenario = z.infer<typeof HazardScenarioSchema>;

export const TrainingBankSchema = z.object({
  quizzes: z.array(DilutionQuizQuestionSchema).min(8),
  hazardScenarios: z.array(HazardScenarioSchema).min(6),
});
export type TrainingBank = z.infer<typeof TrainingBankSchema>;
