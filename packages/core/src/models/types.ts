/**
 * Bearing structure of the SEP panel.
 * Constructive K limits live in constraints, not in the mass model.
 */
export type StructureType = 'honeycomb' | 'frame';

export interface EfficiencyPoint {
  concentration: number;
  efficiency: number;
}

/** Values at one common reference temperature and spectrum. No extrapolation. */
export interface ThermalEfficiencyParameters {
  referenceTemperatureC: number;
  /** Relative coefficient, 1/°C (not percent/°C or percentage points/°C). */
  gammaPowerPerC: number;
  efficiencyVsConcentration: readonly EfficiencyPoint[];
  approximation: string;
  sourceUrls: readonly string[];
  minTemperatureC?: number;
  maxTemperatureC?: number;
}

/** `efficiency` is the reference fraction at K=1 (0.30 = 30%). */
export interface PhotovoltaicCell {
  id: string;
  name: string;
  efficiency: number;
  /** Required in the default THERMAL_CONCENTRATION mode. */
  thermal?: ThermalEfficiencyParameters;
}

export interface ConcentratorMaterial {
  id: string;
  name: string;
  densityGPerCm3: number;
}

export type ParetoMetric =
  | 'totalMassKg'
  | 'fepAreaM2'
  | 'powerToMassWPerKg';

export type ParetoSense = 'minimize' | 'maximize';

export const PARETO_METRIC_SENSE = {
  totalMassKg: 'minimize',
  fepAreaM2: 'minimize',
  powerToMassWPerKg: 'maximize',
} as const satisfies Record<ParetoMetric, ParetoSense>;

export const DEFAULT_PARETO_CRITERIA = [
  'totalMassKg',
  'fepAreaM2',
  'powerToMassWPerKg',
] as const satisfies readonly ParetoMetric[];

/**
 * Top-level calculation input. `S_max = maxPanelAreaM2 * panelCount`.
 * Core must not mutate the input arrays.
 */
export interface SepCalculationInput {
  altitudeKm: number;
  maxMassKg: number;
  requiredPowerW: number;
  maxPanelAreaM2: number;
  panelCount: number;
  photovoltaicCells: readonly PhotovoltaicCell[];
  structures: readonly StructureType[];
  concentratorMaterials: readonly ConcentratorMaterial[];
  paretoCriteria?: readonly ParetoMetric[];
  /** CONSTANT is available only as an explicit diagnostic comparison. */
  efficiencyModel?: 'THERMAL_CONCENTRATION' | 'CONSTANT';
}

/**
 * One feasible configuration. `id` is a deterministic JSON-array encoding of
 * FEP + structure + material/null + H + K + integer area tick — never random.
 *
 * derived:
 * - fepAreaM2 = sepAreaM2 / concentration
 * - specificMassKgPerM2 = totalMassKg / sepAreaM2
 * - powerToMassWPerKg = averagePowerW / totalMassKg
 */
export interface SepSolution {
  id: string;

  photovoltaicCellId: string;
  photovoltaicCellName: string;
  fepEfficiency: number;
  fepReferenceEfficiency: number;
  concentrationEfficiencyFactor: number;
  temperatureEfficiencyFactor: number;
  efficiencyModel: 'THERMAL_CONCENTRATION' | 'CONSTANT';
  efficiencyApproximation: string;
  /** Same configuration, reference efficiency; not a separate feasible result. */
  constantAveragePowerW: number;

  structureType: StructureType;

  concentratorMaterialId: string | null;
  concentratorMaterialName: string | null;

  altitudeKm: number;
  concentration: number;
  averageCosine: number;

  /**
   * Temperature from the Issue #17 tables, °C.
   * Independent of area and concentrator material. Does not affect
   * `averagePowerW` while efficiency stays CONSTANT.
   */
  cellTemperatureC: number;

  sepAreaM2: number;
  fepAreaM2: number;

  averagePowerW: number;

  structureMassKg: number;
  concentratorMassKg: number;
  totalMassKg: number;

  specificMassKgPerM2: number;
  powerToMassWPerKg: number;

  powerMarginW: number;
  massMarginKg: number;
  areaMarginM2: number;

  isPareto: boolean;
}

/**
 * Result of `calculateSep(input)`.
 *
 * `totalGenerated` counts numeric candidate configurations that reached
 * physical evaluation after structurally impossible K values were dropped.
 * Honeycomb K=3..9 are not generated. K=1 is counted once regardless of
 * how many concentrator materials were supplied.
 *
 * Guarantee: `totalFeasible === solutions.length`.
 */
export interface SepCalculationResult {
  solutions: SepSolution[];
  totalGenerated: number;
  totalFeasible: number;
}

/**
 * Canonical API. Default THERMAL_CONCENTRATION; explicit CONSTANT for comparisons.
 */
export type CalculateSep = (input: SepCalculationInput) => SepCalculationResult;

/**
 * Input validation for `calculateSep`. Throws {@link SepCalculationError}.
 * No clamp and no silent correction.
 */
export type ValidateSepCalculationInput = (input: SepCalculationInput) => void;
