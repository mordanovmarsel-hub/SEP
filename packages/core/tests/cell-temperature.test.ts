import { describe, expect, it } from 'vitest';
import {
  CellTemperatureError,
  TEMPERATURE_BY_CONCENTRATION_C,
  calculateCellTemperatureC,
} from '../src/index';
import type { StructureType } from '../src/index';

/** Table B copied from the Issue #17 engineering file. K = 1. */
const ALTITUDES_KM = [400, 500, 800, 1600, 2000, 2800, 3600] as const;
const TEMPERATURE_AT_K1 = {
  honeycomb: [75.37, 75.25, 73.37, 68.411, 66.47, 63.18, 60.56],
  frame: [55.36, 54.4, 53.1, 50.5, 49.4, 47.5, 46],
} as const satisfies Record<StructureType, readonly number[]>;

/**
 * Table A copied from the same file. Honeycomb K=1 stays 76.37:
 * the absolute K=1 temperature comes from table B, not from this cell.
 */
const CONCENTRATIONS = [1, 1.4, 2.3, 4, 9] as const;
const TEMPERATURE_BY_K = {
  honeycomb: [76.37, 85.35, 111.59, 146.16, 210],
  frame: [55.36, 76.3, 92, 104.1, 113.6],
} as const satisfies Record<StructureType, readonly number[]>;

const STRUCTURES = ['honeycomb', 'frame'] as const satisfies readonly StructureType[];
const INTEGER_CONCENTRATIONS = [2, 3, 5, 6, 7, 8] as const;

function temperatureAt(
  altitudeKm: number,
  concentration: number,
  structureType: StructureType,
): number {
  return calculateCellTemperatureC({ altitudeKm, concentration, structureType });
}

function linear(xLeft: number, yLeft: number, xRight: number, yRight: number, x: number): number {
  return yLeft + ((x - xLeft) / (xRight - xLeft)) * (yRight - yLeft);
}

function at(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error(`Missing temperature fixture at index ${index}`);
  }
  return value;
}

describe('calculateCellTemperatureC', () => {
  it('keeps the recorded honeycomb K=1 cell of table A at 76.37 °C', () => {
    expect(TEMPERATURE_BY_CONCENTRATION_C.honeycomb[0]).toBe(76.37);
    expect(TEMPERATURE_BY_K.honeycomb[0]).toBe(76.37);
  });

  it('reproduces table B at every altitude when K=1', () => {
    for (const structureType of STRUCTURES) {
      ALTITUDES_KM.forEach((altitudeKm, index) => {
        expect(temperatureAt(altitudeKm, 1, structureType)).toBe(
          at(TEMPERATURE_AT_K1[structureType], index),
        );
      });
    }
  });

  it('reproduces the concentration increment T_A(K) - T_A(1) at anchor K', () => {
    for (const structureType of STRUCTURES) {
      const origin = at(TEMPERATURE_BY_K[structureType], 0);
      CONCENTRATIONS.forEach((concentration, index) => {
        const increment =
          temperatureAt(400, concentration, structureType) - temperatureAt(400, 1, structureType);
        expect(increment).toBe(at(TEMPERATURE_BY_K[structureType], index) - origin);
      });
    }
  });

  it('matches table A for the frame at 400 km and sits 1 °C below it for honeycomb', () => {
    CONCENTRATIONS.forEach((concentration, index) => {
      expect(temperatureAt(400, concentration, 'frame')).toBe(at(TEMPERATURE_BY_K.frame, index));
      expect(temperatureAt(400, concentration, 'honeycomb')).toBe(
        at(TEMPERATURE_BY_K.honeycomb, index) - 1,
      );
    });
  });

  it('places integer K on the segment between neighbouring anchors', () => {
    for (const structureType of STRUCTURES) {
      for (const altitudeKm of [400, 800, 3600]) {
        for (const concentration of INTEGER_CONCENTRATIONS) {
          let left: number = at(CONCENTRATIONS, 0);
          let right: number = at(CONCENTRATIONS, CONCENTRATIONS.length - 1);
          for (let index = 0; index < CONCENTRATIONS.length - 1; index += 1) {
            const anchorLeft = CONCENTRATIONS[index];
            const anchorRight = CONCENTRATIONS[index + 1];
            if (
              anchorLeft !== undefined &&
              anchorRight !== undefined &&
              concentration > anchorLeft &&
              concentration < anchorRight
            ) {
              left = anchorLeft;
              right = anchorRight;
            }
          }
          if (left === undefined || right === undefined) {
            throw new Error(`Missing anchors around K=${concentration}`);
          }

          const actual = temperatureAt(altitudeKm, concentration, structureType);
          const expected = linear(
            left,
            temperatureAt(altitudeKm, left, structureType),
            right,
            temperatureAt(altitudeKm, right, structureType),
            concentration,
          );
          expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1e-9);
          const low = Math.min(
            temperatureAt(altitudeKm, left, structureType),
            temperatureAt(altitudeKm, right, structureType),
          );
          const high = Math.max(
            temperatureAt(altitudeKm, left, structureType),
            temperatureAt(altitudeKm, right, structureType),
          );
          expect(actual).toBeGreaterThanOrEqual(low - 1e-9);
          expect(actual).toBeLessThanOrEqual(high + 1e-9);
        }
      }
    }
  });

  it('interpolates altitude linearly between table B nodes at K=1', () => {
    const altitudeKm = 1200;
    const expectedHoneycomb = linear(800, 73.37, 1600, 68.411, altitudeKm);
    const expectedFrame = linear(800, 53.1, 1600, 50.5, altitudeKm);
    expect(temperatureAt(altitudeKm, 1, 'honeycomb')).toBeCloseTo(expectedHoneycomb, 12);
    expect(temperatureAt(altitudeKm, 1, 'frame')).toBeCloseTo(expectedFrame, 12);
  });

  it('rejects altitude and concentration outside the tables', () => {
    expect(() => temperatureAt(399, 1, 'frame')).toThrow(CellTemperatureError);
    expect(() => temperatureAt(3600.1, 1, 'honeycomb')).toThrow(CellTemperatureError);
    expect(() => temperatureAt(400, 0.9, 'frame')).toThrow(CellTemperatureError);
    expect(() => temperatureAt(400, 9.1, 'frame')).toThrow(CellTemperatureError);
    expect(() => temperatureAt(Number.NaN, 1, 'frame')).toThrow(CellTemperatureError);
    expect(() => temperatureAt(400, Number.POSITIVE_INFINITY, 'frame')).toThrow(
      CellTemperatureError,
    );
  });
});
