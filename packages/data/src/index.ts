/**
 * Reference data for SEP v1.
 * Photovoltaic cells are published AM0 catalogue values, not invented.
 * The user can still type a cell or import a CSV.
 */
export {
  CONCENTRATOR_MATERIALS,
  CONCENTRATOR_MATERIALS_BY_ID,
} from './concentrator-materials';
export type { ApprovedConcentratorMaterialId } from './concentrator-materials';

export { STRUCTURES, STRUCTURE_LABELS } from './structures';
export type { StructurePresentation } from './structures';

export {
  PHOTOVOLTAIC_CELLS,
  THERMAL_PHOTOVOLTAIC_CELLS,
  catalogPhotovoltaicCellLabel,
} from './photovoltaic-cells';
export type {
  CatalogPhotovoltaicCell,
  CatalogPhotovoltaicCellId,
} from './photovoltaic-cells';
