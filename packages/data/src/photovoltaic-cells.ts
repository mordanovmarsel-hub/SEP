import type { ThermalEfficiencyParameters } from '@sep/core';
import { AZUR_3G30A_THERMAL, AZUR_3G30C_THERMAL, XTJ_PRIME_THERMAL } from './thermal-photovoltaic';

/**
 * Published space solar cells for the selection list.
 * Efficiencies are AM0 beginning-of-life values copied from manufacturer
 * datasheets or from NASA State-of-the-Art Small Spacecraft Technology,
 * Power, 2023, Table 3-1. Nothing here is estimated.
 *
 * Three entries also carry documented thermal/concentration estimates.
 * Measured reference efficiencies and estimated curves remain distinct.
 */
export interface CatalogPhotovoltaicCell {
  id: string;
  manufacturer: string;
  name: string;
  /** Published AM0 BOL efficiency, percent. */
  efficiencyPercent: number;
  conditions: string;
  sourceLabel: string;
  sourceUrl: string;
  thermal?: ThermalEfficiencyParameters;
}

const NASA_SOA_2023 = {
  sourceLabel: 'NASA SOA Small Spacecraft Power, 2023, Table 3-1',
  sourceUrl: 'https://www.nasa.gov/wp-content/uploads/2024/02/3.soa-power-2023.pdf',
  conditions: 'AM0, BOL',
} as const;

export const PHOTOVOLTAIC_CELLS: readonly CatalogPhotovoltaicCell[] = [
  {
    id: 'azur-s32',
    manufacturer: 'AZUR SPACE',
    name: 'S 32',
    efficiencyPercent: 16.8,
    ...NASA_SOA_2023,
  },
  {
    id: 'azur-3g28c',
    manufacturer: 'AZUR SPACE',
    name: 'TJ 3G28C',
    efficiencyPercent: 28,
    ...NASA_SOA_2023,
  },
  {
    id: 'azur-3g30c-advanced',
    thermal: AZUR_3G30C_THERMAL,
    manufacturer: 'AZUR SPACE',
    name: '3G30C-Advanced',
    efficiencyPercent: 29.5,
    conditions: 'AM0, 1367 Вт/м², 28 °C, BOL, bare cell',
    sourceLabel: 'AZUR SPACE 3G30-Advanced (4x8), 11 Apr 2025',
    sourceUrl:
      'https://www.azurspace.com/media/uploads/file_links/file/bdb_00010891-01-00_tj3g30-advanced_4x8.pdf',
  },
  {
    id: 'azur-3g30a-advanced',
    thermal: AZUR_3G30A_THERMAL,
    manufacturer: 'AZUR SPACE',
    name: '3G30A-Advanced',
    efficiencyPercent: 29.2,
    conditions: 'AM0, 1367 Вт/м², 28 °C, BOL, CIC',
    sourceLabel: 'AZUR SPACE 3G30-Advanced (4x8), 11 Apr 2025',
    sourceUrl:
      'https://www.azurspace.com/media/uploads/file_links/file/bdb_00010891-01-00_tj3g30-advanced_4x8.pdf',
  },
  {
    id: 'azur-4g32c-advanced',
    manufacturer: 'AZUR SPACE',
    name: '4G32C-Advanced',
    efficiencyPercent: 31.1,
    conditions: 'AM0, 1367 Вт/м², 28 °C, BOL, bare cell',
    sourceLabel: 'AZUR SPACE 4G32-Advanced (8x8)',
    sourceUrl:
      'https://www.azurspace.com/media/uploads/file_links/file/bdb_00010896-01-00_4g32-advanced_8x8_qrmHxeq.pdf',
  },
  {
    id: 'azur-4g32a-advanced',
    manufacturer: 'AZUR SPACE',
    name: '4G32A-Advanced',
    efficiencyPercent: 30.7,
    conditions: 'AM0, 1367 Вт/м², 28 °C, BOL, CIC',
    sourceLabel: 'AZUR SPACE 4G32-Advanced (8x8)',
    sourceUrl:
      'https://www.azurspace.com/media/uploads/file_links/file/bdb_00010896-01-00_4g32-advanced_8x8_qrmHxeq.pdf',
  },
  {
    id: 'cesi-ctj30',
    manufacturer: 'CESI',
    name: 'CTJ30',
    efficiencyPercent: 29.5,
    conditions: 'AM0, 1367 Вт/м², 25 °C',
    sourceLabel: 'CESI CTJ30 datasheet',
    sourceUrl: 'https://www.cesi.it/app/uploads/2020/03/Datasheet-CTJ30-1.pdf',
  },
  {
    id: 'emcore-btj',
    manufacturer: 'Emcore',
    name: 'BTJ',
    efficiencyPercent: 28.5,
    ...NASA_SOA_2023,
  },
  {
    id: 'rocket-lab-ztj',
    manufacturer: 'Rocket Lab',
    name: 'ZTJ',
    efficiencyPercent: 29.5,
    conditions: 'AM0, 135.3 мВт/см², BOL, maximum power',
    sourceLabel: 'Rocket Lab / SolAero ZTJ datasheet',
    sourceUrl: 'https://rocketlabcorp.com/assets/Uploads/RL-SolAero-Data-Sheet-ZTJ.pdf',
  },
  {
    id: 'rocket-lab-ztj-plus',
    manufacturer: 'Rocket Lab',
    name: 'ZTJ+',
    efficiencyPercent: 29.4,
    ...NASA_SOA_2023,
  },
  {
    id: 'rocket-lab-ztj-omega',
    manufacturer: 'Rocket Lab',
    name: 'ZTJ Omega',
    efficiencyPercent: 30.2,
    ...NASA_SOA_2023,
  },
  {
    id: 'rocket-lab-ztjm',
    manufacturer: 'Rocket Lab',
    name: 'ZTJM',
    efficiencyPercent: 29.5,
    ...NASA_SOA_2023,
  },
  {
    id: 'rocket-lab-z4j',
    manufacturer: 'Rocket Lab',
    name: 'Z4J',
    efficiencyPercent: 30,
    ...NASA_SOA_2023,
  },
  {
    id: 'rocket-lab-imm-alpha',
    manufacturer: 'Rocket Lab',
    name: 'IMMα',
    efficiencyPercent: 32,
    ...NASA_SOA_2023,
  },
  {
    id: 'spectrolab-itj',
    manufacturer: 'Spectrolab',
    name: 'ITJ',
    efficiencyPercent: 26.8,
    conditions: 'AM0, 135.3 мВт/см², 28 °C, BOL, minimum average at maximum power',
    sourceLabel: 'Spectrolab ITJ datasheet',
    sourceUrl: 'https://www.spectrolab.com/DataSheets/TNJCell/tnj.pdf',
  },
  {
    id: 'spectrolab-tasc',
    manufacturer: 'Spectrolab',
    name: 'TASC',
    efficiencyPercent: 27,
    ...NASA_SOA_2023,
  },
  {
    id: 'spectrolab-utj',
    manufacturer: 'Spectrolab',
    name: 'UTJ',
    efficiencyPercent: 28.4,
    ...NASA_SOA_2023,
  },
  {
    id: 'spectrolab-xtj-small',
    manufacturer: 'Spectrolab',
    name: 'XTJ (<32 см²)',
    efficiencyPercent: 29.5,
    conditions: 'AM0, 135.3 мВт/см², 28 °C, BOL, Effmp, площадь < 32 см²',
    sourceLabel: 'Spectrolab XTJ CIC datasheet, 2015',
    sourceUrl: 'https://www.spectrolab.com/DataSheets/cells/2015%20XTJ%20CIC%20Datsheet.pdf',
  },
  {
    id: 'spectrolab-xtj-large',
    manufacturer: 'Spectrolab',
    name: 'XTJ (>50 см²)',
    efficiencyPercent: 28.9,
    conditions: 'AM0, 135.3 мВт/см², 28 °C, BOL, Effmp, площадь > 50 см²',
    sourceLabel: 'Spectrolab XTJ CIC datasheet, 2015',
    sourceUrl: 'https://www.spectrolab.com/DataSheets/cells/2015%20XTJ%20CIC%20Datsheet.pdf',
  },
  {
    id: 'spectrolab-xtj-prime',
    thermal: XTJ_PRIME_THERMAL,
    manufacturer: 'Spectrolab',
    name: 'XTJ Prime',
    efficiencyPercent: 30.7,
    conditions: 'AM0, 135.3 мВт/см², 28 °C, BOL, production average',
    sourceLabel: 'Spectrolab XTJ Prime datasheet, 27 Jul 2022',
    sourceUrl:
      'https://www.spectrolab.com/photovoltaics/XTJ-Prime_Data_Sheet%20_07.27.22.pdf',
  },
  {
    id: 'spectrolab-xte-sf',
    manufacturer: 'Spectrolab',
    name: 'XTE-SF',
    efficiencyPercent: 32.2,
    ...NASA_SOA_2023,
  },
  {
    id: 'spectrolab-xte-hf',
    manufacturer: 'Spectrolab',
    name: 'XTE-HF',
    efficiencyPercent: 32.1,
    ...NASA_SOA_2023,
  },
  {
    id: 'spectrolab-xte-lilt',
    manufacturer: 'Spectrolab',
    name: 'XTE-LILT',
    efficiencyPercent: 31.6,
    ...NASA_SOA_2023,
  },
];

/** Only complete K=1…9 datasets are offered for the main calculation. */
export const THERMAL_PHOTOVOLTAIC_CELLS = PHOTOVOLTAIC_CELLS.filter((cell) => cell.thermal !== undefined);

export type CatalogPhotovoltaicCellId = (typeof PHOTOVOLTAIC_CELLS)[number]['id'];

export function catalogPhotovoltaicCellLabel(cell: CatalogPhotovoltaicCell): string {
  return `${cell.manufacturer} ${cell.name} — ${cell.efficiencyPercent}%`;
}
