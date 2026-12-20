import { describe, expect, it } from 'vitest';
import { calculateEffectiveEfficiency, calculateSep, validateThermalEfficiency } from '@sep/core';
import { CONCENTRATOR_MATERIALS, PHOTOVOLTAIC_CELLS, THERMAL_PHOTOVOLTAIC_CELLS } from '../src';

describe('documented catalogue estimates', () => {
  it('only offers complete documented estimates, retaining legacy references separately', () => {
    expect(PHOTOVOLTAIC_CELLS).toHaveLength(23);
    expect(THERMAL_PHOTOVOLTAIC_CELLS.map((cell) => cell.id)).toEqual([
      'azur-3g30c-advanced', 'azur-3g30a-advanced', 'spectrolab-xtj-prime',
    ]);
    for (const cell of THERMAL_PHOTOVOLTAIC_CELLS) {
      expect(() => validateThermalEfficiency({ id: cell.id, name: cell.name, efficiency: cell.efficiencyPercent / 100, thermal: cell.thermal })).not.toThrow();
      expect(cell.thermal?.sourceUrls).toContain(cell.sourceUrl);
      expect(cell.thermal?.approximation).toContain('Не измеренная');
      expect(cell.thermal?.efficiencyVsConcentration.map((point) => point.concentration)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
  });

  it('matches independently calculated decimal reference values from manufacturer units', () => {
    // Decimal arithmetic, 40 digits, evaluated independently of the TypeScript implementation.
    const azur = THERMAL_PHOTOVOLTAIC_CELLS[0]!;
    const xtj = THERMAL_PHOTOVOLTAIC_CELLS[2]!;
    expect(azur.thermal?.gammaPowerPerC).toBeCloseTo(-0.0023027394284134226, 15);
    expect(xtj.thermal?.gammaPowerPerC).toBeCloseTo(-0.0023327395796223726, 15);
    expect(azur.thermal?.referenceTemperatureC).toBe(28);
    expect(azur.thermal?.efficiencyVsConcentration.at(-1)?.efficiency).toBeCloseTo(0.31369001763772053, 14);
    expect(calculateEffectiveEfficiency({ id: azur.id, name: azur.name, efficiency: 0.295, thermal: azur.thermal }, 1, 28).efficiency).toBe(0.295);
  });

  it('covers the whole application domain without temperature extrapolation', () => {
    for (const cell of THERMAL_PHOTOVOLTAIC_CELLS) {
      for (const altitudeKm of [400, 800, 3600]) {
        const result = calculateSep({
          altitudeKm, maxMassKg: 20, requiredPowerW: 0.01, maxPanelAreaM2: 0.1, panelCount: 1,
          structures: ['honeycomb', 'frame'], concentratorMaterials: [...CONCENTRATOR_MATERIALS],
          photovoltaicCells: [{ id: cell.id, name: cell.name, efficiency: cell.efficiencyPercent / 100, thermal: cell.thermal }],
        });
        expect(new Set(result.solutions.map((s) => s.concentration))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
        for (const solution of result.solutions) {
          expect(solution.fepEfficiency).toBeGreaterThan(0);
          expect(solution.fepEfficiency).toBeLessThan(1);
          expect(solution.cellTemperatureC).toBeGreaterThanOrEqual(cell.thermal!.minTemperatureC!);
          expect(solution.cellTemperatureC).toBeLessThanOrEqual(cell.thermal!.maxTemperatureC!);
        }
      }
    }
  });
});
