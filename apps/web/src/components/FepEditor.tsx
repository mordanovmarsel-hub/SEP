import { useRef, useState } from 'react';
import {
  THERMAL_PHOTOVOLTAIC_CELLS,
  catalogPhotovoltaicCellLabel,
} from '@sep/data';
import { importCsvFile } from '../lib/csv.ts';
import { appendCatalogFep, createFepDraft, type FepDraft } from '../lib/form.ts';

interface FepEditorProps {
  feps: readonly FepDraft[];
  onChange: (feps: readonly FepDraft[]) => void;
}

export function FepEditor({ feps, onChange }: FepEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [catalogId, setCatalogId] = useState<string>(THERMAL_PHOTOVOLTAIC_CELLS[0]?.id ?? '');

  function updateFep(id: string, patch: Partial<FepDraft>): void {
    onChange(
      feps.map((fep) => (fep.id === id ? {
        ...fep, ...patch,
        ...(fep.approximation && !('name' in patch) ? { approximation: `Изменено пользователем. ${fep.approximation.replace(/^Изменено пользователем\. /, '')}` } : {}),
      } : fep)),
    );
  }

  function removeFep(id: string): void {
    onChange(feps.filter((fep) => fep.id !== id));
  }

  function addFep(): void {
    onChange([...feps, createFepDraft(feps)]);
  }

  function addCatalogFep(): void {
    const cell = THERMAL_PHOTOVOLTAIC_CELLS.find((item) => item.id === catalogId);
    if (cell === undefined) {
      return;
    }
    onChange(appendCatalogFep(feps, cell));
  }

  async function handleCsvFile(file: File): Promise<void> {
    const result = await importCsvFile(feps, file);
    if (result.error !== null) {
      setImportError(result.error);
      setImportStatus(null);
      return;
    }

    onChange(result.feps);
    setImportError(null);
    setImportStatus(result.status);
  }

  return (
    <fieldset className="panel">
      <legend>ФЭП</legend>
      <p className="hint">
        Каталог содержит ФЭП AM0, BOL с документированной оценкой поправок.
        Для расчёта обязательны исходный КПД, опорная температура, gamma_P и
        таблица КПД при K от 1 до 9. У таблицы должны быть точки K=1 и K=9;
        между точками используется линейная интерполяция. Все КПД вводятся в процентах.
      </p>
      <div className="fep-catalog">
        <label>
          Каталог ФЭП
          <select
            name="fep-catalog"
            value={catalogId}
            onChange={(event) => setCatalogId(event.target.value)}
          >
            {THERMAL_PHOTOVOLTAIC_CELLS.map((cell) => (
              <option key={cell.id} value={cell.id} title={cell.conditions}>
                {catalogPhotovoltaicCellLabel(cell)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button-secondary" onClick={addCatalogFep}>
          Добавить из каталога
        </button>
      </div>
      <ul className="fep-list">
        {feps.map((fep, index) => (
          <li key={fep.id} className="fep-row">
            <label>
              Название
              <input
                type="text"
                name={`fep-name-${fep.id}`}
                value={fep.name}
                onChange={(event) => updateFep(fep.id, { name: event.target.value })}
                autoComplete="off"
              />
            </label>
            <label>
              Исходный КПД, %
              <input
                type="number"
                name={`fep-efficiency-${fep.id}`}
                min={0}
                max={100}
                step="any"
                value={fep.efficiencyPercent}
                onChange={(event) =>
                  updateFep(fep.id, { efficiencyPercent: event.target.value })
                }
              />
            </label>
            <button
              type="button"
              className="button-secondary"
              onClick={() => removeFep(fep.id)}
              aria-label={`Удалить ${fep.name || `ФЭП ${String(index + 1)}`}`}
            >
              Удалить
            </button>
            <div className="fep-thermal">
              <label>
                Опорная температура, °C
                <input type="number" step="any" name={`fep-temperature-${fep.id}`} value={fep.referenceTemperatureC ?? ''}
                  onChange={(event) => updateFep(fep.id, { referenceTemperatureC: event.target.value })} />
              </label>
              <label>
                gamma_P, %/°C (относительный)
                <input type="number" step="any" name={`fep-gamma-${fep.id}`} value={fep.gammaPowerPercentPerC ?? ''}
                  onChange={(event) => updateFep(fep.id, { gammaPowerPercentPerC: event.target.value })} />
              </label>
              <label className="fep-curve">
                КПД от концентрации при опорной температуре: K:КПД%
                <textarea rows={3} name={`fep-curve-${fep.id}`} placeholder="1:30; 3:31; 9:32"
                  value={fep.concentrationCurve ?? ''} onChange={(event) => updateFep(fep.id, { concentrationCurve: event.target.value })} />
              </label>
              <p className="hint fep-curve">
                Например gamma_P = −0.2 %/°C означает относительное уменьшение мощности на 0.2% за градус.
                КПД в точке K=1 должен совпадать с исходным КПД.
                {fep.minTemperatureC !== undefined && fep.maxTemperatureC !== undefined ? ` Температурный диапазон источника: ${fep.minTemperatureC}…${fep.maxTemperatureC} °C.` : ''}
              </p>
              {fep.approximation ? <p className="notice fep-curve">{fep.approximation}</p> : null}
              {fep.sourceUrls ? <p className="hint fep-curve">Документация: {fep.sourceUrls.map((url, sourceIndex) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">[{sourceIndex + 1}] </a>
              ))}</p> : null}
            </div>
          </li>
        ))}
      </ul>
      <div className="fep-actions">
        <button type="button" className="button-secondary" onClick={addFep}>
          Добавить ФЭП
        </button>
        <button
          type="button"
          className="button-secondary"
          data-testid="import-csv-button"
          onClick={() => fileInputRef.current?.click()}
        >
          Загрузить CSV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          aria-label="Файл CSV с ФЭП"
          data-testid="import-csv-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file !== undefined) {
              void handleCsvFile(file);
            }
          }}
        />
      </div>
      <p className="hint fep-import-hint">
        Колонки: <code>name,efficiencyPercent,referenceTemperatureC,gammaPowerPercentPerC,etaVsK</code>.
        Пример зависимости: <code>1:30; 3:31; 9:32</code>. Старый CSV с названием и КПД
        можно загрузить, но параметры поправок потребуется заполнить до расчёта. Разделитель — запятая.
        XLS/XLSX не поддерживаются. Файл обрабатывается только в браузере.
      </p>
      {importError !== null ? (
        <p className="error" role="alert" data-testid="csv-import-error">
          {importError}
        </p>
      ) : null}
      {importStatus !== null ? (
        <p className="import-status" role="status" data-testid="csv-import-status">
          {importStatus}
        </p>
      ) : null}
    </fieldset>
  );
}
