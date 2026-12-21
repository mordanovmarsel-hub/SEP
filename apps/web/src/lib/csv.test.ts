import { describe, expect, it } from 'vitest';
import {
  applyCsvImport,
  CsvImportError,
  importCsvFile,
  parseFepCsv,
} from './csv.ts';
import { buildCalculationInput, DEFAULT_FORM, type FepDraft } from './form.ts';

const CURRENT: readonly FepDraft[] = [
  { id: 'keep-1', name: 'Уже введённый', efficiencyPercent: '25' },
];

describe('parseFepCsv', () => {
  it('parses a correct CSV with two or three FEP rows', () => {
    const feps = parseFepCsv(
      ['name,efficiencyPercent', 'ФЭП А,30', 'ФЭП Б,28.5', 'ФЭП В,32.1'].join(
        '\n',
      ),
    );

    expect(feps).toEqual([
      { id: 'fep-1', name: 'ФЭП А', efficiencyPercent: '30' },
      { id: 'fep-2', name: 'ФЭП Б', efficiencyPercent: '28.5' },
      { id: 'fep-3', name: 'ФЭП В', efficiencyPercent: '32.1' },
    ]);
  });

  it('accepts a fractional efficiency and quoted values', () => {
    const feps = parseFepCsv('name,efficiencyPercent\n"ФЭП, А",28.5\n');
    expect(feps).toEqual([
      { id: 'fep-1', name: 'ФЭП, А', efficiencyPercent: '28.5' },
    ]);
  });

  it('keeps UTF-8 Russian names and Russian header aliases', () => {
    const feps = parseFepCsv('Название,КПД %\nФЭП Солнечный,30\n');
    expect(feps[0]).toEqual({
      id: 'fep-1',
      name: 'ФЭП Солнечный',
      efficiencyPercent: '30',
    });
  });

  it('accepts ФЭП / КПД aliases and skips empty lines', () => {
    const feps = parseFepCsv('ФЭП,КПД\nФЭП А,30\n\n\nФЭП Б,28.5\n');
    expect(feps.map((fep) => fep.name)).toEqual(['ФЭП А', 'ФЭП Б']);
  });

  it('unescapes doubled quotes inside a quoted field', () => {
    const feps = parseFepCsv('name,efficiencyPercent\n"ФЭП ""А""",30\n');
    expect(feps[0]?.name).toBe('ФЭП "А"');
  });

  it('assigns unique deterministic ids that do not depend on names', () => {
    const feps = parseFepCsv('name,efficiencyPercent\nОдинаковое,30\nОдинаковое,28\n');
    expect(feps.map((fep) => fep.id)).toEqual(['fep-1', 'fep-2']);
    expect(new Set(feps.map((fep) => fep.id)).size).toBe(2);
  });

  it('rejects an empty file', () => {
    expect(() => parseFepCsv('')).toThrow(CsvImportError);
    expect(() => parseFepCsv('   \n')).toThrow(/пустой/);
  });

  it('rejects a missing name column', () => {
    expect(() => parseFepCsv('efficiencyPercent\n30\n')).toThrow(
      /колонки названия/,
    );
  });

  it('rejects a missing efficiencyPercent column', () => {
    expect(() => parseFepCsv('name\nФЭП А\n')).toThrow(/колонки КПД/);
  });

  it('rejects an empty name', () => {
    expect(() => parseFepCsv('name,efficiencyPercent\n,30\n')).toThrow(
      /Строка 2: название/,
    );
  });

  it('rejects efficiency 0, above 100 and non-numeric values', () => {
    expect(() => parseFepCsv('name,efficiencyPercent\nФЭП А,0\n')).toThrow(
      /Строка 2: КПД/,
    );
    expect(() => parseFepCsv('name,efficiencyPercent\nФЭП А,100.1\n')).toThrow(
      /не больше 100/,
    );
    expect(() => parseFepCsv('name,efficiencyPercent\nФЭП А,NaN\n')).toThrow(
      /должно быть числом/,
    );
    expect(() => parseFepCsv('name,efficiencyPercent\nФЭП А,abc\n')).toThrow(
      /должно быть числом/,
    );
  });

  it('rejects a header-only file', () => {
    expect(() => parseFepCsv('name,efficiencyPercent\n')).toThrow(
      /нет строк с данными/,
    );
  });

  it('rejects a character after a closing quote in "ФЭП А"x', () => {
    expect(() =>
      parseFepCsv('name,efficiencyPercent\n"ФЭП А"x,30\n'),
    ).toThrow(CsvImportError);
    expect(() =>
      parseFepCsv('name,efficiencyPercent\n"ФЭП А"x,30\n'),
    ).toThrow(/Строка 2: после закрывающей кавычки/);
  });

  it('rejects a quote inside an unquoted field', () => {
    expect(() =>
      parseFepCsv('name,efficiencyPercent\nФЭП "А",30\n'),
    ).toThrow(CsvImportError);
    expect(() =>
      parseFepCsv('name,efficiencyPercent\nФЭП "А",30\n'),
    ).toThrow(/Строка 2: кавычка внутри незакавыченного поля/);
  });

  it('rejects any character after a closing quote before a delimiter', () => {
    expect(() =>
      parseFepCsv('name,efficiencyPercent\n"ФЭП А" ,30\n'),
    ).toThrow(/Строка 2: после закрывающей кавычки/);
    expect(() =>
      parseFepCsv('name,efficiencyPercent\n"ok","30"x\n'),
    ).toThrow(/Строка 2: после закрывающей кавычки/);
  });
});

describe('applyCsvImport', () => {
  it('replaces the current FEP list on a successful import', () => {
    const result = applyCsvImport(
      CURRENT,
      'cells.csv',
      'name,efficiencyPercent\nФЭП А,30\nФЭП Б,28.5\n',
    );

    expect(result.error).toBeNull();
    expect(result.status).toContain('Загружено ФЭП: 2');
    expect(result.status).toContain('перед расчётом');
    expect(result.feps).toEqual([
      { id: 'fep-1', name: 'ФЭП А', efficiencyPercent: '30' },
      { id: 'fep-2', name: 'ФЭП Б', efficiencyPercent: '28.5' },
    ]);
    expect(result.feps).not.toBe(CURRENT);
    expect(CURRENT[0]?.name).toBe('Уже введённый');
  });

  it('keeps already entered FEP data when the CSV is invalid', () => {
    const empty = applyCsvImport(CURRENT, 'empty.csv', '');
    expect(empty.feps).toBe(CURRENT);
    expect(empty.error).toMatch(/пустой/);
    expect(empty.status).toBeNull();

    const bad = applyCsvImport(
      CURRENT,
      'bad.csv',
      'name,efficiencyPercent\nФЭП А,abc\n',
    );
    expect(bad.feps).toBe(CURRENT);
    expect(bad.error).toMatch(/Строка 2/);

    const afterQuote = applyCsvImport(
      CURRENT,
      'after-quote.csv',
      'name,efficiencyPercent\n"ФЭП А"x,30\n',
    );
    expect(afterQuote.feps).toBe(CURRENT);
    expect(afterQuote.error).toMatch(/Строка 2: после закрывающей кавычки/);

    const innerQuote = applyCsvImport(
      CURRENT,
      'inner-quote.csv',
      'name,efficiencyPercent\nФЭП "А",30\n',
    );
    expect(innerQuote.feps).toBe(CURRENT);
    expect(innerQuote.error).toMatch(
      /Строка 2: кавычка внутри незакавыченного поля/,
    );
  });

  it('rejects XLS/XLSX without touching the current list', () => {
    const xlsx = applyCsvImport(CURRENT, 'table.xlsx', 'name,efficiencyPercent\nФЭП А,30\n');
    expect(xlsx.feps).toBe(CURRENT);
    expect(xlsx.error).toMatch(/только формат CSV/);
    expect(xlsx.error).toMatch(/XLS\/XLSX/);

    const xls = applyCsvImport(CURRENT, 'table.xls', 'name,efficiencyPercent\nФЭП А,30\n');
    expect(xls.feps).toBe(CURRENT);
    expect(xls.error).toMatch(/только формат CSV/);
  });

  it('imports a complete thermal CSV that passes buildCalculationInput validation', () => {
    const result = applyCsvImport(
      CURRENT,
      'cells.csv',
      'name,efficiencyPercent,referenceTemperatureC,gammaPowerPercentPerC,etaVsK\nФЭП А,30,25,-0.2,1:30; 9:32\nФЭП Б,28.5,28,-0.1,1:28.5; 9:30\n',
    );
    expect(result.error).toBeNull();

    const input = buildCalculationInput({
      ...DEFAULT_FORM,
      feps: result.feps,
    });
    expect(input.photovoltaicCells).toMatchObject([
      { id: 'fep-1', name: 'ФЭП А', efficiency: 0.3 },
      { id: 'fep-2', name: 'ФЭП Б', efficiency: 0.285 },
    ]);
  });

  it('rejects invalid thermal rows atomically and never fills missing coefficients', () => {
    for (const row of ['ФЭП А,30,25,,1:30; 9:32', 'ФЭП А,30,25,-0.2,1:30; 8:32', 'ФЭП А,30,25,-0.2,1:30; 1:32; 9:33']) {
      const result = applyCsvImport(CURRENT, 'bad.csv', `name,efficiencyPercent,referenceTemperatureC,gammaPowerPercentPerC,etaVsK\n${row}\n`);
      expect(result.error).toMatch(/Строка 2/);
      expect(result.feps).toBe(CURRENT);
    }
    expect(() => buildCalculationInput({ ...DEFAULT_FORM, feps: parseFepCsv('name,efficiencyPercent\nА,30\n') })).toThrow(/T_ref/);
    expect(() => parseFepCsv('name,efficiencyPercent,etaVsK\nА,30,1:30; 9:32\n')).toThrow(/referenceTemperatureC/);
  });
});

describe('importCsvFile', () => {
  it('keeps already entered FEP data when file.text() rejects', async () => {
    const file = {
      name: 'cells.csv',
      text: async (): Promise<string> => {
        throw new Error('Failed to read blob');
      },
    };

    const result = await importCsvFile(CURRENT, file);

    expect(result.feps).toBe(CURRENT);
    expect(result.error).toBe('Не удалось прочитать файл CSV.');
    expect(result.status).toBeNull();
    expect(CURRENT[0]?.name).toBe('Уже введённый');
  });
});
