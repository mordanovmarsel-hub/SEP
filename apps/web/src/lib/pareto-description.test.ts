import { describe, expect, it } from 'vitest';
import { describeParetoSolution } from './pareto-description.ts';
import { testSolution } from './test-solution.ts';

const FORBIDDEN = /лучшее по всем параметрам/;

function expectNoForbiddenClaim(text: string): void {
  expect(text.toLowerCase()).not.toMatch(FORBIDDEN);
}

describe('describeParetoSolution', () => {
  it('names the default objective with direction on every criterion', () => {
    const solution = testSolution({
      id: 'only',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 1,
      powerToMassWPerKg: 10,
    });

    const description = describeParetoSolution(solution, [solution]);

    expect(description.objective).toBe(
      'Масса — меньше лучше; Площадь ФЭП — меньше лучше; Удельная мощность, Вт/кг — больше лучше',
    );
    expectNoForbiddenClaim(description.objective);
  });

  it('marks a unique mass minimum as extreme on mass', () => {
    const light = testSolution({
      id: 'light',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 2,
      powerToMassWPerKg: 10,
    });
    const other = testSolution({
      id: 'other',
      isPareto: true,
      totalMassKg: 2,
      fepAreaM2: 1,
      powerToMassWPerKg: 30,
    });

    const description = describeParetoSolution(light, [light, other]);

    expect(description.keyParameter).toBe('Крайнее по массе: 1.000 кг.');
    expectNoForbiddenClaim(description.keyParameter);
  });

  it('marks a unique FEP-area minimum as extreme on area', () => {
    const compact = testSolution({
      id: 'compact',
      isPareto: true,
      totalMassKg: 3,
      fepAreaM2: 0.5,
      powerToMassWPerKg: 10,
    });
    const other = testSolution({
      id: 'other',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 1,
      powerToMassWPerKg: 40,
    });

    const description = describeParetoSolution(compact, [compact, other]);

    expect(description.keyParameter).toBe('Крайнее по площади ФЭП: 0.50 м².');
  });

  it('marks a unique specific-power maximum as extreme on W/kg', () => {
    const efficient = testSolution({
      id: 'efficient',
      isPareto: true,
      totalMassKg: 3,
      fepAreaM2: 2,
      powerToMassWPerKg: 50,
    });
    const other = testSolution({
      id: 'other',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 1,
      powerToMassWPerKg: 20,
    });

    const description = describeParetoSolution(efficient, [efficient, other]);

    expect(description.keyParameter).toBe('Крайнее по удельной мощности: 50.00 Вт/кг.');
  });

  it('keeps a tied best value extreme for every solution that shares it', () => {
    const tied = testSolution({
      id: 'tied',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 3,
      powerToMassWPerKg: 10,
    });
    const peer = testSolution({
      id: 'peer',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 2,
      powerToMassWPerKg: 20,
    });

    const description = describeParetoSolution(tied, [tied, peer]);

    expect(description.keyParameter).toBe('Крайнее по массе: 1.000 кг.');
  });

  it('lists every criterion a solution leads, in criterion order', () => {
    const leader = testSolution({
      id: 'leader',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 2,
      powerToMassWPerKg: 20,
    });
    const other = testSolution({
      id: 'other',
      isPareto: true,
      totalMassKg: 2,
      fepAreaM2: 3,
      powerToMassWPerKg: 10,
    });

    const description = describeParetoSolution(leader, [leader, other]);

    expect(description.keyParameter).toBe(
      'Крайнее по массе: 1.000 кг; по площади ФЭП: 2.00 м²; по удельной мощности: 20.00 Вт/кг.',
    );
  });

  it('describes an interior front point as a compromise with all criterion values', () => {
    const minMass = testSolution({
      id: 'mass',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 5,
      powerToMassWPerKg: 10,
    });
    const minArea = testSolution({
      id: 'area',
      isPareto: true,
      totalMassKg: 5,
      fepAreaM2: 1,
      powerToMassWPerKg: 10,
    });
    const maxSpecific = testSolution({
      id: 'specific',
      isPareto: true,
      totalMassKg: 4,
      fepAreaM2: 4,
      powerToMassWPerKg: 30,
    });
    const compromise = testSolution({
      id: 'mid',
      isPareto: true,
      totalMassKg: 2,
      fepAreaM2: 3,
      powerToMassWPerKg: 20,
    });

    const description = describeParetoSolution(compromise, [
      minMass,
      minArea,
      maxSpecific,
      compromise,
    ]);

    expect(description.keyParameter).toBe(
      'Компромисс на фронте: не крайнее ни по одному критерию. Масса 2.000 кг, площадь ФЭП 3.00 м², удельная мощность 20.00 Вт/кг.',
    );
    expectNoForbiddenClaim(description.keyParameter);
  });

  it('judges extremes against the supplied front, so a filtered subset can hide the real leaders', () => {
    const minMass = testSolution({
      id: 'mass',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 5,
      powerToMassWPerKg: 10,
    });
    const minArea = testSolution({
      id: 'area',
      isPareto: true,
      totalMassKg: 5,
      fepAreaM2: 1,
      powerToMassWPerKg: 10,
    });
    const maxSpecific = testSolution({
      id: 'specific',
      isPareto: true,
      totalMassKg: 4,
      fepAreaM2: 4,
      powerToMassWPerKg: 30,
    });
    const compromise = testSolution({
      id: 'mid',
      isPareto: true,
      totalMassKg: 2,
      fepAreaM2: 3,
      powerToMassWPerKg: 20,
    });
    const fullFront = [minMass, minArea, maxSpecific, compromise];

    const onFullFront = describeParetoSolution(compromise, fullFront);
    const onFilteredFront = describeParetoSolution(compromise, [compromise]);

    expect(onFullFront.keyParameter).toMatch(/^Компромисс на фронте/);
    expect(onFilteredFront.keyParameter).toBe(
      'Крайнее по массе: 2.000 кг; по площади ФЭП: 3.00 м²; по удельной мощности: 20.00 Вт/кг.',
    );
  });

  it('describes the configuration, including a missing concentrator at K=1', () => {
    const solution = testSolution({
      id: 'plain',
      isPareto: true,
      photovoltaicCellName: 'ФЭП А',
      structureType: 'honeycomb',
      concentration: 1,
      concentratorMaterialId: null,
      concentratorMaterialName: null,
      sepAreaM2: 2,
      fepAreaM2: 2,
      averagePowerW: 10,
      totalMassKg: 1,
    });

    const description = describeParetoSolution(solution, [solution]);

    expect(description.configuration).toBe(
      'ФЭП ФЭП А, конструкция Сотопанель, материал Концентратор отсутствует, K 1, S_SEP 2.00 м², S_FEP 2.00 м², мощность 10.0 Вт, масса 1.000 кг',
    );
    expectNoForbiddenClaim(description.configuration);
  });

  it('keeps the concentrator name when K is greater than 1', () => {
    const solution = testSolution({
      id: 'concentrated',
      isPareto: true,
      concentratorMaterialName: 'BK7',
      concentration: 2,
    });

    const description = describeParetoSolution(solution, [solution]);

    expect(description.configuration).toContain('материал BK7');
    expect(description.configuration).toContain('K 2');
  });

  it('follows a caller-supplied criterion list', () => {
    const solution = testSolution({
      id: 'only-power',
      isPareto: true,
      totalMassKg: 9,
      fepAreaM2: 9,
      powerToMassWPerKg: 40,
    });
    const lighter = testSolution({
      id: 'lighter',
      isPareto: true,
      totalMassKg: 1,
      fepAreaM2: 1,
      powerToMassWPerKg: 10,
    });

    const description = describeParetoSolution(solution, [solution, lighter], [
      'powerToMassWPerKg',
    ]);

    expect(description.objective).toBe('Удельная мощность, Вт/кг — больше лучше');
    expect(description.keyParameter).toBe('Крайнее по удельной мощности: 40.00 Вт/кг.');
  });
});
