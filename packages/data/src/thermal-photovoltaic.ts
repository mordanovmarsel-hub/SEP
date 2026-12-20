import type { ThermalEfficiencyParameters } from '@sep/core';

export const CONCENTRATION_MODEL_SOURCE = 'https://courses.ems.psu.edu/eme812/book/export/html/538';
export const SERIES_DIODE_SOURCE = 'https://pvpmc.sandia.gov/modeling-guide/2-dc-module-iv/single-diode-equivalent-circuit-models/';

/**
 * Issue #22 documented estimate, NOT measured concentration performance.
 * PSU §5.2 eq. 5.11, with the sum of ideal thermal voltages for 3 junctions.
 * Constant FF, n=1 per junction, negligible series/shunt losses. See docs/efficiency-model.md.
 * gamma = (dVmp/dT)/Vmp + (dImp/dT)/Imp, first order at 28°C, BOL.
 */
function estimate(efficiency: number, vocV: number, vmpMv: number, impMa: number, dvmpMvPerC: number, dimpMaPerC: number, sourceUrl: string, minTemperatureC: number, maxTemperatureC: number): ThermalEfficiencyParameters {
  const temperatureK = 28 + 273.15;
  const thermalVoltageV = 1.380649e-23 * temperatureK / 1.602176634e-19;
  return {
    referenceTemperatureC: 28,
    gammaPowerPerC: dvmpMvPerC / vmpMv + dimpMaPerC / impMa,
    efficiencyVsConcentration: Array.from({ length: 9 }, (_, index) => {
      const concentration = index + 1;
      return { concentration, efficiency: efficiency * (1 + 3 * thermalVoltageV / vocV * Math.log(concentration)) };
    }),
    minTemperatureC,
    maxTemperatureC,
    approximation: 'Оценка: gamma_P из паспортных Vmp/Imp; КПД(K) по идеальной логарифмической модели (3 перехода, n=1, постоянный FF, без потерь Rs). Постоянный gamma_P при всех K. Не измеренная характеристика концентратора.',
    sourceUrls: [sourceUrl, CONCENTRATION_MODEL_SOURCE, SERIES_DIODE_SOURCE],
  };
}

const AZUR_SOURCE = 'https://www.azurspace.com/media/uploads/file_links/file/bdb_00010891-01-00_tj3g30-advanced_4x8.pdf';
const XTJ_SOURCE = 'https://www.spectrolab.com/photovoltaics/XTJ-Prime_Data_Sheet%20_07.27.22.pdf';

// Manufacturer tables: AM0, 28°C, BOL. Units: mV, mA, mV/°C, mA/°C.
export const AZUR_3G30C_THERMAL = estimate(0.295, 2.700, 2411, 504, -6.7, 0.24, AZUR_SOURCE, 28, 140);
export const AZUR_3G30A_THERMAL = estimate(0.292, 2.700, 2411, 499, -6.7, 0.24, AZUR_SOURCE, 28, 140);
// XTJ uses current density: Jmp=17.5 mA/cm², dJmp/dT=5 µA/cm²/°C = 0.005 mA/cm²/°C.
export const XTJ_PRIME_THERMAL = estimate(0.307, 2.720, 2406, 17.5, -6.3, 0.005, XTJ_SOURCE, 15, 125);
