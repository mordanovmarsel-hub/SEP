import type { PhotovoltaicCell, ThermalEfficiencyParameters } from '../models/types';
import { SepCalculationError } from '../models/errors';

function fail(message: string): never {
  throw new SepCalculationError(`Некорректная поправка КПД: ${message}`);
}

/** Validate the whole curve before interpolation; never invent missing endpoints. */
export function validateThermalEfficiency(
  cell: PhotovoltaicCell,
): asserts cell is PhotovoltaicCell & { thermal: ThermalEfficiencyParameters } {
  const thermal = cell.thermal;
  if (!thermal || typeof thermal !== 'object') {
    fail(`${cell.name}: gamma_P и зависимость КПД от K обязательны`);
  }
  if (!Number.isFinite(thermal.referenceTemperatureC) || thermal.referenceTemperatureC <= -273.15) {
    fail('T_ref должна быть конечной и выше абсолютного нуля');
  }
  if (!Number.isFinite(thermal.gammaPowerPerC)) fail('gamma_P должен быть конечным числом');
  if (typeof thermal.approximation !== 'string' || thermal.approximation.trim() === '') {
    fail('укажите происхождение данных или описание приближения');
  }
  if (!Array.isArray(thermal.sourceUrls) || thermal.sourceUrls.length === 0 ||
    thermal.sourceUrls.some((url) => typeof url !== 'string' || !/^https?:\/\/\S+$/i.test(url))) {
    fail('нужна ссылка на документацию данных или метода');
  }
  const points = thermal.efficiencyVsConcentration;
  if (!Array.isArray(points) || points.length < 2) fail('таблица КПД должна покрывать K=1…9');
  let previous = 0;
  for (const point of points) {
    if (!point || !Number.isFinite(point.concentration) || point.concentration < 1 ||
      point.concentration > 9 || point.concentration <= previous) {
      fail('K должны строго возрастать в пределах 1…9, без повторов');
    }
    if (!Number.isFinite(point.efficiency) || point.efficiency <= 0 || point.efficiency > 1) {
      fail('КПД в таблице должен быть больше 0 и не больше 100%');
    }
    previous = point.concentration;
  }
  if (points[0]?.concentration !== 1 || points.at(-1)?.concentration !== 9) {
    fail('таблица должна покрывать весь диапазон K=1…9; экстраполяция запрещена');
  }
  if (!Number.isFinite(cell.efficiency) || cell.efficiency <= 0 || cell.efficiency > 1 ||
    Math.abs(points[0].efficiency - cell.efficiency) > 1e-10) {
    fail('КПД при K=1 должен совпадать с исходным КПД');
  }
  for (const bound of [thermal.minTemperatureC, thermal.maxTemperatureC]) {
    if (bound !== undefined && (!Number.isFinite(bound) || bound <= -273.15)) {
      fail('пределы температуры должны быть конечными и выше абсолютного нуля');
    }
  }
  if ((thermal.minTemperatureC !== undefined && thermal.referenceTemperatureC < thermal.minTemperatureC) ||
    (thermal.maxTemperatureC !== undefined && thermal.referenceTemperatureC > thermal.maxTemperatureC)) {
    fail('T_ref вне температурного диапазона источника');
  }
  if (thermal.minTemperatureC !== undefined && thermal.maxTemperatureC !== undefined &&
    thermal.minTemperatureC > thermal.maxTemperatureC) {
    fail('нижний предел температуры больше верхнего');
  }
}

/** Table interpolation at T_ref, then a relative linear temperature correction. */
export function calculateEffectiveEfficiency(
  cell: PhotovoltaicCell, concentration: number, temperatureC: number,
): { efficiency: number; concentrationEfficiencyFactor: number; temperatureEfficiencyFactor: number } {
  validateThermalEfficiency(cell);
  if (!Number.isFinite(concentration) || concentration < 1 || concentration > 9) fail('K должен быть в пределах 1…9');
  if (!Number.isFinite(temperatureC) || temperatureC <= -273.15) fail('температура должна быть конечной и выше абсолютного нуля');
  const { thermal } = cell;
  if ((thermal.minTemperatureC !== undefined && temperatureC < thermal.minTemperatureC) ||
    (thermal.maxTemperatureC !== undefined && temperatureC > thermal.maxTemperatureC)) {
    fail(`${cell.name}: температура вне диапазона источника`);
  }
  const points = thermal.efficiencyVsConcentration;
  let atConcentration = points[0]!.efficiency;
  for (let index = 1; index < points.length; index += 1) {
    const right = points[index]!;
    if (concentration <= right.concentration) {
      const left = points[index - 1]!;
      const weight = (concentration - left.concentration) / (right.concentration - left.concentration);
      atConcentration = left.efficiency + weight * (right.efficiency - left.efficiency);
      break;
    }
  }
  const concentrationEfficiencyFactor = atConcentration / cell.efficiency;
  const temperatureEfficiencyFactor = 1 + thermal.gammaPowerPerC * (temperatureC - thermal.referenceTemperatureC);
  const efficiency = atConcentration * temperatureEfficiencyFactor;
  if (!Number.isFinite(efficiency) || efficiency <= 0 || efficiency > 1) {
    fail(`${cell.name}: рабочий КПД должен быть больше 0 и не больше 100%; автоматическое ограничение не применяется`);
  }
  return { efficiency, concentrationEfficiencyFactor, temperatureEfficiencyFactor };
}
