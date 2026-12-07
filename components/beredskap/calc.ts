/**
 * Pure calculation functions for Beredskapsanalys. No React, no DOM.
 */

import {
  SOLAR_FACTOR, WIND_FACTOR, HEAT_FACTOR, LIGHT_FACTOR, DAYLIGHT,
  ORI_FACTOR, WIND_QUALITY, tiltFactor,
} from "./catalog";
import type { Catalog, Item, CatalogSource } from "./types";

type Cfg = Record<string, string | number> | undefined;

function cfgNum(cfg: Cfg, key: string, fallback: number): number {
  if (!cfg) return fallback;
  const v = cfg[key];
  return typeof v === "number" ? v : fallback;
}
function cfgStr(cfg: Cfg, key: string, fallback: string): string {
  if (!cfg) return fallback;
  const v = cfg[key];
  return typeof v === "string" ? v : fallback;
}

export function solarYield(area: number, orientation: string, tilt: number, month: number): number {
  const base = 1.0;
  const oriF = ORI_FACTOR[orientation] ?? 1.0;
  const tiltF = tiltFactor(tilt);
  return area * base * SOLAR_FACTOR[month] * oriF * tiltF;
}

export function windYield(nominal: number, quality: string, month: number): number {
  const qf = WIND_QUALITY[quality] ?? 1.0;
  return nominal * WIND_FACTOR[month] * qf;
}

export function itemElectricProduction(it: Item, catalog: Catalog, month: number): number {
  const cat = catalog.sources.find(s => s.id === it.catId);
  if (!cat) return 0;

  if (cat.kind === "solar" && cat.configurable) {
    const cfg = it.config || cat.defaults;
    const area = cfgNum(cfg, "area", 10);
    const orient = cfgStr(cfg, "orientation", "S");
    const tilt = cfgNum(cfg, "tilt", 30);
    return solarYield(area, orient, tilt, month);
  }
  if (cat.kind === "solar-fixed") return (cat.nominal ?? 0) * SOLAR_FACTOR[month];
  if (cat.kind === "solar-thermal") return 0;
  if (cat.kind === "wind" && cat.configurable) {
    const cfg = it.config || cat.defaults;
    return windYield(cat.nominal ?? 0, cfgStr(cfg, "wind", "medel"), month);
  }
  if (cat.kind === "wind") return (cat.nominal ?? 0) * WIND_FACTOR[month];
  if (cat.kind === "hydro") return cat.nominal ?? 0;
  if (cat.kind === "wood-teg") return (cat.nominal ?? 0) * HEAT_FACTOR[month];
  if (cat.kind === "wood-heat") return 0;
  if (cat.kind === "fuel") return 0;
  return 0;
}

export function itemHeatOutput(it: Item, catalog: Catalog, month: number): number {
  const cat = catalog.sources.find(s => s.id === it.catId);
  if (!cat) return 0;
  if (cat.kind === "solar-thermal") return (cat.nominal ?? 0) * SOLAR_FACTOR[month];
  if (cat.kind === "wood-heat") return (cat.heatOutput ?? 0) * HEAT_FACTOR[month];
  return 0;
}

export function itemDailyConsumption(it: Item, catalog: Catalog, month: number): number {
  if (it.enabled === false) return 0;
  const cat = catalog.loads.find(l => l.id === it.catId);
  if (!cat) return 0;
  let factor = 1;
  if (cat.profile === "heat")  factor = HEAT_FACTOR[month];
  if (cat.profile === "light") factor = LIGHT_FACTOR[month];
  let base: number;
  if (cat.configurable && cat.cfgKind === "quantity") {
    const q = cfgNum(it.config || cat.defaults, "quantity", 1);
    base = (q * (cat.powerEach ?? 0) * (cat.hoursPerDay ?? 0)) / 1000;
  } else {
    base = cat.daily ?? 0;
  }
  return base * factor;
}

export interface Totals {
  prod: number;
  cons: number;        // effective (after wood-heat offset)
  consRaw: number;
  battery: number;
  cost: number;
  heatOut: number;
  heatReplaced: number;
}

export function totals(items: Item[], catalog: Catalog, month: number): Totals {
  let prod = 0, cons = 0, battery = 0, cost = 0, heatOut = 0, heatDemand = 0;

  items.forEach(it => {
    const catList = catalog[it.cat] as Array<CatalogSource | { id: string; cost?: number; capacity?: number; thermalStore?: number; costPerM2?: number; configurable?: boolean; defaults?: Cfg }>;
    const cat = catList.find(i => i.id === it.catId);
    if (!cat) return;

    // Cost: counted even if disabled
    const srcCat = cat as CatalogSource;
    if (it.cat === "sources" && srcCat.configurable && srcCat.costPerM2) {
      const area = cfgNum(it.config || srcCat.defaults, "area", 0);
      cost += area * srcCat.costPerM2;
    } else {
      cost += (cat as { cost?: number }).cost ?? 0;
    }

    if (it.enabled === false) return;

    if (it.cat === "sources") {
      prod += itemElectricProduction(it, catalog, month);
      heatOut += itemHeatOutput(it, catalog, month);
    }
    if (it.cat === "batteries") {
      const batt = cat as { capacity?: number };
      battery += batt.capacity ?? 0;
    }
    if (it.cat === "loads") {
      const v = itemDailyConsumption(it, catalog, month);
      cons += v;
      const loadCat = catalog.loads.find(l => l.id === it.catId);
      if (loadCat?.profile === "heat") heatDemand += v;
    }
  });

  const heatReplaced = Math.min(heatOut, heatDemand);
  const consEff = Math.max(0, cons - heatReplaced);

  return { prod, cons: consEff, consRaw: cons, battery, cost, heatOut, heatReplaced };
}

export interface HourlyProfiles {
  prod: number[];
  cons: number[];
}

export function hourlyProfiles(items: Item[], catalog: Catalog, month: number): HourlyProfiles {
  const prod = new Array<number>(24).fill(0);
  const cons = new Array<number>(24).fill(0);

  const daylight = DAYLIGHT[month];
  const sunrise = 12 - daylight/2;
  const sunset  = 12 + daylight/2;

  items.filter(i => i.cat === "sources" && i.enabled !== false).forEach(it => {
    const cat = catalog.sources.find(s => s.id === it.catId);
    if (!cat) return;
    const total = itemElectricProduction(it, catalog, month);
    if (total < 0.001) return;

    if (cat.kind === "solar" || cat.kind === "solar-fixed") {
      const shares = new Array<number>(24).fill(0);
      let totalShare = 0;
      for (let h = 0; h < 24; h++) {
        const hc = h + 0.5;
        if (hc >= sunrise && hc <= sunset) {
          const t = (hc - sunrise) / daylight;
          const bell = Math.sin(t * Math.PI);
          shares[h] = bell * bell;
          totalShare += shares[h];
        }
      }
      for (let h = 0; h < 24; h++) {
        prod[h] += total * (shares[h] / (totalShare || 1));
      }
    } else if (cat.kind === "wind") {
      const base = total / 24;
      for (let h = 0; h < 24; h++) {
        prod[h] += base * (1 + 0.2 * Math.cos((h - 3) * Math.PI / 12));
      }
    } else if (cat.kind === "wood-teg") {
      const peakHours = [7,8,18,19,20,21,22];
      const perHour = total / peakHours.length;
      peakHours.forEach(h => { prod[h] += perHour; });
    } else if (cat.kind === "hydro") {
      for (let h = 0; h < 24; h++) prod[h] += total / 24;
    }
  });

  items.filter(i => i.cat === "loads" && i.enabled !== false).forEach(it => {
    const cat = catalog.loads.find(l => l.id === it.catId);
    if (!cat) return;
    const total = itemDailyConsumption(it, catalog, month);
    if (cat.profile === "always") {
      const perHour = total / 24;
      for (let h = 0; h < 24; h++) cons[h] += perHour;
    } else if (cat.peakHours && cat.peakHours.length > 0) {
      const perHour = total / cat.peakHours.length;
      cat.peakHours.forEach(h => { cons[h] += perHour; });
    } else {
      for (let h = 7; h < 22; h++) cons[h] += total / 15;
    }
  });

  return { prod, cons };
}

export function batteryTrace(items: Item[], catalog: Catalog, month: number): { trace: number[]; cap: number } {
  const { prod, cons } = hourlyProfiles(items, catalog, month);
  const cap = totals(items, catalog, month).battery;
  const trace = new Array<number>(24).fill(0);
  let level = cap * 0.5;
  for (let h = 0; h < 24; h++) {
    const net = prod[h] - cons[h];
    level = Math.max(0, Math.min(cap, level + net));
    trace[h] = level;
  }
  return { trace, cap };
}
