import {
  DEFAULT_PARETO_CRITERIA,
  PARETO_METRIC_SENSE,
  type ParetoMetric,
  type SepSolution,
} from '@sep/core';
import {
  formatAreaM2,
  formatConcentration,
  formatMassKg,
  formatMaterialName,
  formatPowerW,
  formatStructure,
  formatWPerKg,
} from './format.ts';
import { formatParetoCriterionLabel } from './pareto-copy.ts';

export interface ParetoSolutionDescription {
  objective: string;
  keyParameter: string;
  configuration: string;
}

const EXTREME_PREPOSITION = {
  totalMassKg: 'массе',
  fepAreaM2: 'площади ФЭП',
  powerToMassWPerKg: 'удельной мощности',
} as const satisfies Record<ParetoMetric, string>;

const READING_LABEL = {
  totalMassKg: 'масса',
  fepAreaM2: 'площадь ФЭП',
  powerToMassWPerKg: 'удельная мощность',
} as const satisfies Record<ParetoMetric, string>;

function uniqueCriteria(criteria: readonly ParetoMetric[]): ParetoMetric[] {
  const seen = new Set<ParetoMetric>();
  const resolved: ParetoMetric[] = [];

  for (const metric of criteria) {
    if (!seen.has(metric)) {
      seen.add(metric);
      resolved.push(metric);
    }
  }

  return resolved;
}

function formatMetricValue(metric: ParetoMetric, value: number): string {
  switch (metric) {
    case 'totalMassKg':
      return `${formatMassKg(value)} кг`;
    case 'fepAreaM2':
      return `${formatAreaM2(value)} м²`;
    case 'powerToMassWPerKg':
      return `${formatWPerKg(value)} Вт/кг`;
  }
}

function formatObjective(criteria: readonly ParetoMetric[]): string {
  if (criteria.length === 0) {
    return 'Критерии оптимизации не заданы.';
  }

  return criteria.map((metric) => formatParetoCriterionLabel(metric)).join('; ');
}

function comparisonSet(
  solution: SepSolution,
  front: readonly SepSolution[],
): readonly SepSolution[] {
  if (front.some((item) => item.id === solution.id)) {
    return front;
  }

  return [...front, solution];
}

/**
 * A solution is extreme on a metric when no point on the front is strictly
 * better. Equality is exact, matching Pareto dominance. Ties stay extreme.
 */
function isExtremeOn(
  solution: SepSolution,
  front: readonly SepSolution[],
  metric: ParetoMetric,
): boolean {
  const value = solution[metric];
  const sense = PARETO_METRIC_SENSE[metric];

  return front.every((other) => {
    const otherValue = other[metric];
    if (sense === 'minimize') {
      return otherValue >= value;
    }
    return otherValue <= value;
  });
}

function formatReading(metric: ParetoMetric, value: number, capitalize: boolean): string {
  const label = READING_LABEL[metric];
  const text = capitalize ? `${label.charAt(0).toUpperCase()}${label.slice(1)}` : label;
  return `${text} ${formatMetricValue(metric, value)}`;
}

function formatKeyParameter(
  solution: SepSolution,
  criteria: readonly ParetoMetric[],
  front: readonly SepSolution[],
): string {
  if (criteria.length === 0) {
    return 'Сравнение по критериям не выполняется.';
  }

  const extremes = criteria.filter((metric) => isExtremeOn(solution, front, metric));

  if (extremes.length === 0) {
    const readings = criteria
      .map((metric, index) => formatReading(metric, solution[metric], index === 0))
      .join(', ');
    return `Компромисс на фронте: не крайнее ни по одному критерию. ${readings}.`;
  }

  const parts = extremes.map((metric, index) => {
    const value = formatMetricValue(metric, solution[metric]);
    const preposition = EXTREME_PREPOSITION[metric];
    if (index === 0) {
      return `Крайнее по ${preposition}: ${value}`;
    }
    return `по ${preposition}: ${value}`;
  });

  return `${parts.join('; ')}.`;
}

function formatConfiguration(solution: SepSolution): string {
  return [
    `ФЭП ${solution.photovoltaicCellName}`,
    `конструкция ${formatStructure(solution.structureType)}`,
    `материал ${formatMaterialName(solution.concentratorMaterialName, solution.concentration)}`,
    `K ${formatConcentration(solution.concentration)}`,
    `S_SEP ${formatAreaM2(solution.sepAreaM2)} м²`,
    `S_FEP ${formatAreaM2(solution.fepAreaM2)} м²`,
    `мощность ${formatPowerW(solution.averagePowerW)} Вт`,
    `масса ${formatMassKg(solution.totalMassKg)} кг`,
  ].join(', ');
}

export function describeParetoSolution(
  solution: SepSolution,
  front: readonly SepSolution[],
  criteria: readonly ParetoMetric[] = DEFAULT_PARETO_CRITERIA,
): ParetoSolutionDescription {
  const resolved = uniqueCriteria(criteria);
  const cohort = comparisonSet(solution, front);

  return {
    objective: formatObjective(resolved),
    keyParameter: formatKeyParameter(solution, resolved, cohort),
    configuration: formatConfiguration(solution),
  };
}
