import { describe, expect, it } from 'vitest';
import { calculateEffectiveEfficiency, calculateSep, validateThermalEfficiency } from '../src';
import type { PhotovoltaicCell, SepCalculationInput } from '../src';

function cell(): PhotovoltaicCell {
  return {
    id: 'synthetic', name: 'Synthetic unit-test cell, not a catalogue product', efficiency: 0.3,
    thermal: {
      referenceTemperatureC: 25, gammaPowerPerC: -0.002,
      efficiencyVsConcentration: [
        { concentration: 1, efficiency: 0.3 },
        { concentration: 3, efficiency: 0.32 },
        { concentration: 9, efficiency: 0.28 },
      ],
      approximation: 'Synthetic measured points for tests; constant gamma approximation',
      sourceUrls: ['https://example.com/test-data'],
    },
  };
}

describe('thermal/concentration efficiency', () => {
  it('matches an independent arithmetic example, including interpolation', () => {
    // At K=2: (30+32)/2 = 31%. Heating 25→75°C gives 1−0.002×50=0.9.
    const result = calculateEffectiveEfficiency(cell(), 2, 75);
    expect(result.efficiency).toBeCloseTo(0.279, 13);
    expect(result.concentrationEfficiencyFactor).toBeCloseTo(31 / 30, 13);
    expect(result.temperatureEfficiencyFactor).toBeCloseTo(0.9, 13);
  });

  it('uses exact anchors, allows nonmonotonic curves and applies heating at K=1 too', () => {
    expect(calculateEffectiveEfficiency(cell(), 1, 25).efficiency).toBe(0.3);
    expect(calculateEffectiveEfficiency(cell(), 3, 25).efficiency).toBe(0.32);
    expect(calculateEffectiveEfficiency(cell(), 9, 25).efficiency).toBe(0.28);
    expect(calculateEffectiveEfficiency(cell(), 1, 75).efficiency).toBeCloseTo(0.27, 13);
    expect(calculateEffectiveEfficiency(cell(), 1, 0).efficiency).toBeCloseTo(0.315, 13);
    const zero = cell(); zero.thermal!.gammaPowerPerC = 0;
    expect(calculateEffectiveEfficiency(zero, 2, 100).efficiency).toBe(0.31);
  });

  it.each([0, 0.99, 9.01, 10, NaN, Infinity])('rejects unsupported K=%s', (k) => {
    expect(() => calculateEffectiveEfficiency(cell(), k, 25)).toThrow(/1…9/);
  });

  it('rejects incomplete data, duplicates, bad units and a mismatched reference', () => {
    const missing = cell(); delete missing.thermal;
    expect(() => validateThermalEfficiency(missing)).toThrow();
    for (const change of [
      { gammaPowerPerC: NaN }, { referenceTemperatureC: -273.15 },
      { sourceUrls: [] }, { sourceUrls: ['javascript:alert(1)'] },
      { efficiencyVsConcentration: [{ concentration: 1, efficiency: 0.3 }, { concentration: 8, efficiency: 0.3 }] },
      { efficiencyVsConcentration: [{ concentration: 1, efficiency: 0.29 }, { concentration: 9, efficiency: 0.3 }] },
      { efficiencyVsConcentration: [{ concentration: 1, efficiency: 0.3 }, { concentration: 1, efficiency: 0.3 }, { concentration: 9, efficiency: 0.3 }] },
      { efficiencyVsConcentration: [{ concentration: 1, efficiency: 0.3 }, { concentration: 2, efficiency: 1.01 }, { concentration: 9, efficiency: 0.3 }] },
    ]) {
      const invalid = cell(); Object.assign(invalid.thermal!, change);
      expect(() => validateThermalEfficiency(invalid)).toThrow();
    }
  });

  it('rejects invalid effective efficiencies and temperature extrapolation without clamping', () => {
    expect(() => calculateEffectiveEfficiency(cell(), 1, 1000)).toThrow(/ограничение/);
    expect(() => calculateEffectiveEfficiency(cell(), 1, NaN)).toThrow();
    const bounded = cell(); bounded.thermal!.minTemperatureC = 0; bounded.thermal!.maxTemperatureC = 100;
    expect(() => calculateEffectiveEfficiency(bounded, 1, 101)).toThrow(/диапазона/);
    const tooHigh = cell(); tooHigh.thermal!.gammaPowerPerC = 1;
    expect(() => calculateEffectiveEfficiency(tooHigh, 1, 30)).toThrow(/ограничение/);
  });
});

describe('default calculation with corrected efficiency', () => {
  const input = (): SepCalculationInput => ({
    altitudeKm: 400, maxMassKg: 20, requiredPowerW: 40, maxPanelAreaM2: 0.3, panelCount: 1,
    photovoltaicCells: [cell()], structures: ['honeycomb', 'frame'],
    concentratorMaterials: [{ id: 'bk7', name: 'BK7', densityGPerCm3: 2.5 }],
  });

  it('uses TABLE temperatures, corrected power/constraints and an independently checked Pareto front', () => {
    const original = input(); const before = JSON.stringify(original);
    const result = calculateSep(original);
    expect(JSON.stringify(original)).toBe(before);
    expect(result.solutions.length).toBeGreaterThan(0);
    const legacy = calculateSep({ ...original, efficiencyModel: 'CONSTANT' });
    expect(result.solutions.map((s) => s.averagePowerW)).not.toEqual(legacy.solutions.map((s) => s.averagePowerW));
    for (const solution of result.solutions) {
      expect(solution.efficiencyModel).toBe('THERMAL_CONCENTRATION');
      expect(solution.fepReferenceEfficiency).toBe(0.3);
      const k = solution.concentration;
      const etaAtK = k <= 3 ? 0.3 + (k - 1) * 0.01 : 0.32 - (k - 3) * (0.04 / 6);
      const eta = etaAtK * (1 - 0.002 * (solution.cellTemperatureC - 25));
      const power = 1361 * solution.sepAreaM2 * (k === 1 ? 1 : 0.99) * solution.averageCosine * eta;
      expect(solution.fepEfficiency).toBeCloseTo(eta, 12);
      expect(solution.averagePowerW).toBeCloseTo(power, 10);
      expect(solution.powerToMassWPerKg).toBeCloseTo(power / solution.totalMassKg, 10);
      expect(solution.powerMarginW).toBeCloseTo(power - 40, 10);
      expect(power).toBeGreaterThanOrEqual(40);
      const dominated = result.solutions.some((other) =>
        other.totalMassKg <= solution.totalMassKg && other.fepAreaM2 <= solution.fepAreaM2 && other.powerToMassWPerKg >= solution.powerToMassWPerKg &&
        (other.totalMassKg < solution.totalMassKg || other.fepAreaM2 < solution.fepAreaM2 || other.powerToMassWPerKg > solution.powerToMassWPerKg));
      expect(solution.isPareto).toBe(!dominated);
    }
    const frameK1 = result.solutions.find((s) => s.structureType === 'frame' && s.concentration === 1);
    expect(frameK1?.cellTemperatureC).toBe(55.36);
    expect(result.totalFeasible).toBe(result.solutions.length);
    expect(result.totalGenerated).toBe(legacy.totalGenerated);
  });

  it('never silently falls back to CONSTANT for a cell missing thermal data', () => {
    const invalid = input(); delete invalid.photovoltaicCells[0]!.thermal;
    expect(() => calculateSep(invalid)).toThrow(/gamma_P/);
    expect(() => calculateSep({ ...invalid, efficiencyModel: 'CONSTANT' })).not.toThrow();
  });
});
