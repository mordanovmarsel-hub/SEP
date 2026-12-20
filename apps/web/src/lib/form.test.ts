import { describe, expect, it } from 'vitest';
import { THERMAL_PHOTOVOLTAIC_CELLS as PHOTOVOLTAIC_CELLS } from '@sep/data';
import {
  DEFAULT_FORM,
  FormValidationError,
  appendCatalogFep,
  buildCalculationInput,
  createFepDraft,
  type CalculationFormValues,
} from './form.ts';

function filledForm(
  overrides: Partial<CalculationFormValues> = {},
): CalculationFormValues {
  return {
    ...DEFAULT_FORM,
    feps: [{ id: 'fep-1', name: 'ФЭП 1', efficiencyPercent: '30', referenceTemperatureC: '25', gammaPowerPercentPerC: '-0.2', concentrationCurve: '1:30; 3:32; 9:28' }],
    ...overrides,
  };
}

describe('buildCalculationInput', () => {
  it('converts a user-entered efficiency percent to a core fraction', () => {
    const input = buildCalculationInput(filledForm());
    expect(input.photovoltaicCells).toMatchObject([
      { id: 'fep-1', name: 'ФЭП 1', efficiency: 0.3 },
    ]);
  });

  it('keeps selected approved materials and both structures', () => {
    const input = buildCalculationInput(filledForm());
    expect(input.structures).toEqual(['honeycomb', 'frame']);
    expect(input.concentratorMaterials.map((material) => material.id)).toEqual([
      'caf2',
      'mgf2',
      'bk7',
      'synthetic-uv-glass',
      'quartz-glass',
    ]);
  });

  it('rejects altitude outside 400–3600 without calling core', () => {
    expect(() =>
      buildCalculationInput(filledForm({ altitudeKm: '100' })),
    ).toThrow(FormValidationError);
    expect(() =>
      buildCalculationInput(filledForm({ altitudeKm: '100' })),
    ).toThrow(/400 до 3600/);
  });

  it('rejects empty FEP name and out-of-range percent', () => {
    expect(() =>
      buildCalculationInput(
        filledForm({
          feps: [{ id: 'fep-1', name: '   ', efficiencyPercent: '30' }],
        }),
      ),
    ).toThrow(/Название ФЭП/);

    expect(() =>
      buildCalculationInput(
        filledForm({
          feps: [{ id: 'fep-1', name: 'ФЭП 1', efficiencyPercent: '0' }],
        }),
      ),
    ).toThrow(/процентах/);
  });

  it('rejects empty FEP efficiency until the user enters a value', () => {
    expect(DEFAULT_FORM.feps[0]?.efficiencyPercent).toBe('');
    expect(() => buildCalculationInput(DEFAULT_FORM)).toThrow(FormValidationError);
    expect(() => buildCalculationInput(DEFAULT_FORM)).toThrow(/КПД «ФЭП 1».*укажите число/);
  });

  it('allows an empty material list so K=1 remains possible', () => {
    const input = buildCalculationInput(filledForm({ selectedMaterialIds: [] }));
    expect(input.concentratorMaterials).toEqual([]);
  });

  it('allocates unique editable FEP ids without a preset efficiency', () => {
    const first = createFepDraft([]);
    const second = createFepDraft([first]);
    expect(first.id).toBe('fep-1');
    expect(second.id).toBe('fep-2');
    expect(second.name).toBe('ФЭП 2');
    expect(first.efficiencyPercent).toBe('');
    expect(second.efficiencyPercent).toBe('');
  });

  it('replaces the blank placeholder with a catalogue cell and keeps its id', () => {
    const cell = PHOTOVOLTAIC_CELLS[0];
    expect(cell).toBeDefined();
    if (cell === undefined) {
      return;
    }

    const next = appendCatalogFep(DEFAULT_FORM.feps, cell);
    expect(next).toMatchObject([
      {
        id: 'fep-1',
        name: `${cell.manufacturer} ${cell.name}`,
        efficiencyPercent: String(cell.efficiencyPercent),
      },
    ]);
    expect(buildCalculationInput(filledForm({ feps: next })).photovoltaicCells[0]).toMatchObject({
      id: 'fep-1',
      name: `${cell.manufacturer} ${cell.name}`,
      efficiency: cell.efficiencyPercent / 100,
    });
  });

  it('requires gamma_P and a full curve even after a legacy CSV import', () => {
    const form = filledForm();
    const cell = form.feps[0]!;
    expect(() => buildCalculationInput({ ...form, feps: [{ ...cell, gammaPowerPercentPerC: '' }] })).toThrow(/gamma_P/);
    expect(() => buildCalculationInput({ ...form, feps: [{ ...cell, concentrationCurve: '1:30; 8:32' }] })).toThrow(/1…9/);
    expect(() => buildCalculationInput({ ...form, feps: [{ ...cell, concentrationCurve: '1:29; 9:32' }] })).toThrow(/исходным КПД/);
  });

  it('converts relative percent per degree to inverse degrees and keeps K=1 reference', () => {
    const input = buildCalculationInput(filledForm());
    expect(input.efficiencyModel).toBe('THERMAL_CONCENTRATION');
    expect(input.photovoltaicCells[0]?.thermal?.gammaPowerPerC).toBe(-0.002);
    expect(input.photovoltaicCells[0]?.thermal?.efficiencyVsConcentration).toEqual([
      { concentration: 1, efficiency: 0.3 }, { concentration: 3, efficiency: 0.32 }, { concentration: 9, efficiency: 0.28 },
    ]);
  });

  it('appends a catalogue cell when the list is already filled', () => {
    const cell = PHOTOVOLTAIC_CELLS.find((item) => item.efficiencyPercent === 29.5);
    expect(cell).toBeDefined();
    if (cell === undefined) {
      return;
    }

    const current = filledForm().feps;
    const next = appendCatalogFep(current, cell);
    expect(next).toHaveLength(2);
    expect(next[1]).toMatchObject({
      id: 'fep-2',
      name: `${cell.manufacturer} ${cell.name}`,
      efficiencyPercent: '29.5',
    });
  });

  it('preserves a manually started thermal draft when adding a catalogue cell', () => {
    const manual = { ...createFepDraft([]), gammaPowerPercentPerC: '-0.2' };
    const next = appendCatalogFep([manual], PHOTOVOLTAIC_CELLS[0]!);
    expect(next).toHaveLength(2);
    expect(next[0]).toBe(manual);
  });
});
