import type { StructureType } from '../models';

/**
 * Altitude anchors for table B, km. Same nodes as the cos(alpha) table.
 * Order is the column order of {@link TEMPERATURE_AT_K1_C}.
 */
export const TEMPERATURE_ALTITUDE_ANCHORS_KM = Object.freeze([
  400, 500, 800, 1600, 2000, 2800, 3600,
] as const);

/**
 * Concentration anchors for table A. K=1.4 and K=2.3 are interpolation
 * nodes, not generator output values. Order matches {@link TEMPERATURE_BY_CONCENTRATION_C}.
 */
export const TEMPERATURE_CONCENTRATION_ANCHORS = Object.freeze([
  1, 1.4, 2.3, 4, 9,
] as const);

/**
 * Table B from Issue #17: temperature at K=1, °C.
 * Rows follow {@link TEMPERATURE_ALTITUDE_ANCHORS_KM}.
 */
export const TEMPERATURE_AT_K1_C = {
  honeycomb: Object.freeze([75.37, 75.25, 73.37, 68.411, 66.47, 63.18, 60.56] as const),
  frame: Object.freeze([55.36, 54.4, 53.1, 50.5, 49.4, 47.5, 46] as const),
} as const satisfies Record<StructureType, readonly number[]>;

/**
 * Table A from Issue #17: temperature versus concentration, °C.
 * The file does not name the altitude of this table.
 *
 * Honeycomb at K=1 is 76.37 °C here and 75.37 °C at 400 km in table B.
 * Until that discrepancy is confirmed, absolute temperature at K=1 comes
 * from table B. This array stays as recorded and is used only for the
 * concentration increment `T_A(K) - T_A(1)`.
 */
export const TEMPERATURE_BY_CONCENTRATION_C = {
  honeycomb: Object.freeze([76.37, 85.35, 111.59, 146.16, 210] as const),
  frame: Object.freeze([55.36, 76.3, 92, 104.1, 113.6] as const),
} as const satisfies Record<StructureType, readonly number[]>;
