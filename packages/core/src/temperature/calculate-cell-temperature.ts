import type { StructureType } from '../models';
import { findBracket, linearInterpolate } from '../cosine/interpolation';
import {
  TEMPERATURE_ALTITUDE_ANCHORS_KM,
  TEMPERATURE_AT_K1_C,
  TEMPERATURE_BY_CONCENTRATION_C,
  TEMPERATURE_CONCENTRATION_ANCHORS,
} from './data';

export interface CellTemperatureParams {
  altitudeKm: number;
  concentration: number;
  structureType: StructureType;
}

export class CellTemperatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CellTemperatureError';
  }
}

const MIN_ALTITUDE_KM = TEMPERATURE_ALTITUDE_ANCHORS_KM[0];
const MAX_ALTITUDE_KM =
  TEMPERATURE_ALTITUDE_ANCHORS_KM[TEMPERATURE_ALTITUDE_ANCHORS_KM.length - 1];
const MIN_CONCENTRATION = TEMPERATURE_CONCENTRATION_ANCHORS[0];
const MAX_CONCENTRATION =
  TEMPERATURE_CONCENTRATION_ANCHORS[TEMPERATURE_CONCENTRATION_ANCHORS.length - 1];

function requireFiniteInRange(
  value: number,
  label: string,
  min: number,
  max: number,
): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CellTemperatureError(
      `Invalid ${label}: expected a finite number in [${min}, ${max}], received ${String(value)}`,
    );
  }

  if (value < min || value > max) {
    throw new CellTemperatureError(
      `Invalid ${label}: expected a finite number in [${min}, ${max}], received ${String(value)}`,
    );
  }
}

function interpolateSeries(
  anchors: readonly number[],
  values: readonly number[],
  x: number,
): number {
  if (anchors.length !== values.length) {
    throw new CellTemperatureError(
      'Temperature anchors and values must have the same length',
    );
  }

  const [leftIndex, rightIndex] = findBracket(anchors, x);
  const xLeft = anchors[leftIndex];
  const yLeft = values[leftIndex];
  if (xLeft === undefined || yLeft === undefined) {
    throw new CellTemperatureError(`Missing temperature sample at index ${leftIndex}`);
  }

  if (leftIndex === rightIndex) {
    return yLeft;
  }

  const xRight = anchors[rightIndex];
  const yRight = values[rightIndex];
  if (xRight === undefined || yRight === undefined) {
    throw new CellTemperatureError(`Missing temperature sample at index ${rightIndex}`);
  }

  return linearInterpolate(xLeft, yLeft, xRight, yRight, x);
}

/**
 * SEP temperature in °C from the Issue #17 engineering tables.
 *
 * ```text
 * T(H, K, type) = T_B(H, type) + (T_A(K, type) - T_A(1, type))
 * ```
 *
 * `T_B` is piecewise-linear in altitude at K=1. `T_A` is piecewise-linear
 * in concentration. Extrapolation outside the tables is rejected.
 * Constructive K limits are not applied here.
 *
 * This temperature does not change electrical power while the efficiency
 * model stays CONSTANT.
 */
export function calculateCellTemperatureC({
  altitudeKm,
  concentration,
  structureType,
}: CellTemperatureParams): number {
  if (MIN_ALTITUDE_KM === undefined || MAX_ALTITUDE_KM === undefined) {
    throw new CellTemperatureError('Temperature altitude anchors are empty');
  }
  if (MIN_CONCENTRATION === undefined || MAX_CONCENTRATION === undefined) {
    throw new CellTemperatureError('Temperature concentration anchors are empty');
  }

  requireFiniteInRange(altitudeKm, 'altitudeKm', MIN_ALTITUDE_KM, MAX_ALTITUDE_KM);
  requireFiniteInRange(
    concentration,
    'concentration',
    MIN_CONCENTRATION,
    MAX_CONCENTRATION,
  );

  const atUnitConcentration = TEMPERATURE_AT_K1_C[structureType];
  const byConcentration = TEMPERATURE_BY_CONCENTRATION_C[structureType];
  const concentrationOrigin = byConcentration[0];
  if (concentrationOrigin === undefined) {
    throw new CellTemperatureError(
      `Missing K=1 temperature increment for structure ${structureType}`,
    );
  }

  const temperatureAtK1 = interpolateSeries(
    TEMPERATURE_ALTITUDE_ANCHORS_KM,
    atUnitConcentration,
    altitudeKm,
  );
  const temperatureAtK = interpolateSeries(
    TEMPERATURE_CONCENTRATION_ANCHORS,
    byConcentration,
    concentration,
  );

  return temperatureAtK1 + (temperatureAtK - concentrationOrigin);
}
