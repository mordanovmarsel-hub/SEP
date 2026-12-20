import { Fragment, useEffect, useRef, useState } from 'react';
import type { ParetoMetric, SepSolution } from '@sep/core';
import {
  formatAltitudeKm,
  formatAreaM2,
  formatConcentration,
  formatCosine,
  formatMassKg,
  formatMaterialName,
  formatPowerW,
  formatStructure,
  formatTemperatureC,
  formatEfficiencyPercent,
  formatWPerKg,
} from '../lib/format.ts';
import { describeParetoSolution } from '../lib/pareto-description.ts';
import { type SortKey, type SortState, toggleSort } from '../lib/sort.ts';

const RESULTS_COLUMN_COUNT = 17;

interface ResultsTableProps {
  solutions: readonly SepSolution[];
  paretoFront: readonly SepSolution[];
  paretoCriteria: readonly ParetoMetric[];
  sort: SortState;
  selectedId: string | null;
  onSortChange: (sort: SortState) => void;
  onSelect: (id: string) => void;
}

export function ResultsTable({
  solutions,
  paretoFront,
  paretoCriteria,
  sort,
  selectedId,
  onSortChange,
  onSelect,
}: ResultsTableProps) {
  const selectedRowRef = useRef<HTMLTableRowElement | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    selectedRowRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedId]);

  return (
    <section className="panel" aria-label="Таблица результатов">
      <h2>Допустимые конфигурации</h2>
      <p className="hint">
        Числа округлены только для отображения. Парето-решения всегда сверху;
        выбранная сортировка применяется внутри групп. Строка связана с точкой
        графика по идентификатору решения. Кнопка «Описание» у Парето-решения
        раскрывает функцию оптимизации, ключевой параметр и конфигурацию.
      </p>
      <div className="table-scroll">
        <label className="check">
          <input type="checkbox" checked={showComparison} onChange={(event) => setShowComparison(event.target.checked)} />
          Показать CONSTANT только для сравнения мощности
        </label>
        {showComparison ? <p className="hint">Сравнивается мощность той же конфигурации. Допустимость и Парето определены по рабочему КПД с поправками.</p> : null}
        <table className="results-table" data-testid="results-table">
          <thead>
            <tr>
              <th scope="col">ФЭП</th>
              <th scope="col">КПД исходный</th>
              <th scope="col">КПД рабочий</th>
              <th scope="col">Конструкция</th>
              <th scope="col">Материал</th>
              <th scope="col">H</th>
              <SortHeader label="K" column="concentration" sort={sort} onSortChange={onSortChange} />
              <SortHeader label="S_SEP" column="sepAreaM2" sort={sort} onSortChange={onSortChange} />
              <SortHeader label="S_FEP" column="fepAreaM2" sort={sort} onSortChange={onSortChange} />
              <th scope="col">cos(alpha)</th>
              <SortHeader label="T, °C" column="cellTemperatureC" sort={sort} onSortChange={onSortChange} />
              <SortHeader label="Power" column="averagePowerW" sort={sort} onSortChange={onSortChange} />
              {showComparison ? <th scope="col">Power CONSTANT, Вт</th> : null}
              <SortHeader label="Mass" column="totalMassKg" sort={sort} onSortChange={onSortChange} />
              <SortHeader label="W/kg" column="powerToMassWPerKg" sort={sort} onSortChange={onSortChange} />
              <SortHeader
                label="Power margin"
                column="powerMarginW"
                sort={sort}
                onSortChange={onSortChange}
              />
              <SortHeader
                label="Mass margin"
                column="massMarginKg"
                sort={sort}
                onSortChange={onSortChange}
              />
              <th scope="col">Парето</th>
            </tr>
          </thead>
          <tbody>
            {solutions.map((solution) => {
              const selected = solution.id === selectedId;
              const expanded = solution.isPareto && solution.id === expandedId;
              return (
                <Fragment key={solution.id}>
                  <tr
                    id={`solution-${solution.id}`}
                    ref={selected ? selectedRowRef : undefined}
                    className={selected ? 'is-selected' : undefined}
                    onClick={() => onSelect(solution.id)}
                  >
                    <td>{solution.photovoltaicCellName}</td>
                    <td>{formatEfficiencyPercent(solution.fepReferenceEfficiency)}</td>
                    <td title={`F_conc=${solution.concentrationEfficiencyFactor}; F_temp=${solution.temperatureEfficiencyFactor}. ${solution.efficiencyApproximation}`}>
                      {formatEfficiencyPercent(solution.fepEfficiency)}
                    </td>
                    <td>{formatStructure(solution.structureType)}</td>
                    <td>
                      {formatMaterialName(
                        solution.concentratorMaterialName,
                        solution.concentration,
                      )}
                    </td>
                    <td>{formatAltitudeKm(solution.altitudeKm)}</td>
                    <td>{formatConcentration(solution.concentration)}</td>
                    <td>{formatAreaM2(solution.sepAreaM2)}</td>
                    <td>{formatAreaM2(solution.fepAreaM2)}</td>
                    <td>{formatCosine(solution.averageCosine)}</td>
                    <td>{formatTemperatureC(solution.cellTemperatureC)}</td>
                    <td>{formatPowerW(solution.averagePowerW)}</td>
                    {showComparison ? <td>{formatPowerW(solution.constantAveragePowerW)}</td> : null}
                    <td>{formatMassKg(solution.totalMassKg)}</td>
                    <td>{formatWPerKg(solution.powerToMassWPerKg)}</td>
                    <td>{formatPowerW(solution.powerMarginW)}</td>
                    <td>{formatMassKg(solution.massMarginKg)}</td>
                    <td>
                      {solution.isPareto ? (
                        <>
                          <span className="pareto-badge" title="Парето-оптимальное решение">
                            ★ Парето
                          </span>
                          <button
                            type="button"
                            className="description-toggle"
                            data-testid={`pareto-description-${solution.id}`}
                            aria-expanded={expanded}
                            aria-controls={`solution-description-${solution.id}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setExpandedId(expanded ? null : solution.id);
                            }}
                          >
                            Описание
                          </button>
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                  {expanded ? (
                    <ParetoDescriptionRow
                      solution={solution}
                      front={paretoFront}
                      criteria={paretoCriteria}
                      columnCount={RESULTS_COLUMN_COUNT + (showComparison ? 1 : 0)}
                    />
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface SortHeaderProps {
  label: string;
  column: SortKey;
  sort: SortState;
  onSortChange: (sort: SortState) => void;
}

function ParetoDescriptionRow({
  solution,
  front,
  criteria,
  columnCount,
}: {
  solution: SepSolution;
  front: readonly SepSolution[];
  criteria: readonly ParetoMetric[];
  columnCount: number;
}) {
  const description = describeParetoSolution(solution, front, criteria);

  return (
    <tr className="solution-description" id={`solution-description-${solution.id}`}>
      <td colSpan={columnCount}>
        <div className="solution-description-body" data-testid="pareto-solution-description">
          <p>
            <span className="solution-description-label">Функция оптимизации.</span>{' '}
            {description.objective}
          </p>
          <p>
            <span className="solution-description-label">Ключевой параметр.</span>{' '}
            {description.keyParameter}
          </p>
          <p>
            <span className="solution-description-label">Конфигурация.</span>{' '}
            {description.configuration}
          </p>
        </div>
      </td>
    </tr>
  );
}

function SortHeader({ label, column, sort, onSortChange }: SortHeaderProps) {
  const active = sort.key === column;
  return (
    <th scope="col">
      <button
        type="button"
        className="sort-button"
        onClick={() => onSortChange(toggleSort(sort, column))}
        aria-pressed={active}
      >
        {label}
        {active ? (sort.direction === 'asc' ? ' ↑' : ' ↓') : ''}
      </button>
    </th>
  );
}
