/**
 * Catalog data and seasonal/location constants for Beredskapsanalys.
 * Calibrated for Tjörn (~58° N, western Sweden).
 */

import type { Catalog, CatalogSource, CatalogLoad } from "./types";

export const MONTHS = [
  "Januari","Februari","Mars","April","Maj","Juni",
  "Juli","Augusti","September","Oktober","November","December",
] as const;

// Factors are indexed Jan..Dec and are relative to the peak month.
export const SOLAR_FACTOR = [0.07, 0.17, 0.42, 0.75, 0.96, 1.00, 0.95, 0.78, 0.52, 0.27, 0.10, 0.05] as const;
export const WIND_FACTOR  = [1.40, 1.30, 1.15, 0.95, 0.80, 0.70, 0.65, 0.70, 0.90, 1.10, 1.28, 1.42] as const;
export const HEAT_FACTOR  = [1.60, 1.55, 1.25, 0.70, 0.30, 0.10, 0.05, 0.10, 0.45, 0.95, 1.35, 1.60] as const;
export const LIGHT_FACTOR = [1.50, 1.30, 1.00, 0.65, 0.40, 0.30, 0.30, 0.50, 0.85, 1.20, 1.45, 1.55] as const;
export const DAYLIGHT     = [7.5, 9.3, 11.5, 13.9, 16.0, 17.3, 16.7, 14.8, 12.5, 10.3, 8.1, 6.8] as const;

export const ORI_FACTOR: Record<string, number> = {
  "N":0.50, "NÖ":0.65, "Ö":0.82, "SÖ":0.93,
  "S":1.00, "SV":0.93, "V":0.82, "NV":0.65,
};
export const WIND_QUALITY: Record<string, number> = {
  "dåligt":0.4, "medel":0.7, "bra":1.0, "utmärkt":1.5,
};

export function tiltFactor(tilt: number): number {
  const opt = 40;
  const diff = Math.abs(tilt - opt);
  return Math.max(0.6, 1.0 - Math.pow(diff / 70, 2) * 0.35);
}

export const BASE_CATALOG: Catalog = {
  sources: [
    // ─ Sol ─
    { id:"sol-generic", group:"Sol", icon:"☀", name:"Solcellsystem (konfigurerbart)", kind:"solar",
      configurable:true, defaults:{area:10, orientation:"S", tilt:30},
      shortSpec:"Panel: 1 kWh/m²/d juni (söder 40°)", costPerM2:3200,
      desc:"Standardpaneler. Yta, riktning och lutning ställs in efter placering." },
    { id:"sol-paket-3", group:"Sol", icon:"☀", name:"Färdigt solpaket 3 kW", kind:"solar-fixed",
      area:15, peak:3000, nominal:15, cost:48000,
      shortSpec:"15 m² · söder 30°", desc:"8 paneler + växelriktare + montage." },
    { id:"sol-paket-6", group:"Sol", icon:"☀", name:"Färdigt solpaket 6 kW", kind:"solar-fixed",
      area:30, peak:6000, nominal:30, cost:85000,
      shortSpec:"30 m² · söder 30°", desc:"16 paneler. Täcker villahushåll sommartid." },
    { id:"solfangare", group:"Sol", icon:"🔆", name:"Solfångare (termisk)", kind:"solar-thermal",
      area:6, nominal:12, heating:true, cost:35000,
      shortSpec:"6 m² termisk", desc:"Varmvatten direkt från solen — ersätter VVB-el." },

    // ─ Vind ─
    { id:"vind-liten", group:"Vind", icon:"🌬", name:"Småvindkraftverk 600W", kind:"wind",
      configurable:true, defaults:{wind:"medel"}, nominal:1.8, peak:600, cost:28000,
      shortSpec:"5 m mast · 600W toppeffekt", desc:"Billig insteg. Kräver fritt vindläge." },
    { id:"vind-medel", group:"Vind", icon:"🌬", name:"Vindkraftverk 3 kW", kind:"wind",
      configurable:true, defaults:{wind:"bra"}, nominal:9, peak:3000, cost:85000,
      shortSpec:"12 m mast · 3 kW", desc:"Kompletterar sol fint vintertid." },
    { id:"vind-tak", group:"Vind", icon:"🌬", name:"Takvindsnurra 200W", kind:"wind",
      configurable:true, defaults:{wind:"medel"}, nominal:0.5, peak:200, cost:12000,
      shortSpec:"Horisontell · takmonterad", desc:"Litet komplement, låg höjd." },

    // ─ Vatten ─
    { id:"mikroturbin", group:"Vatten", icon:"💧", name:"Mikroturbin (bäck)", kind:"hydro",
      nominal:3, peak:300, cost:40000,
      shortSpec:"~300 W kontinuerligt", desc:"Jämnast produktion av alla — om du har ett vattendrag året runt." },

    // ─ Ved & biobränsle ─
    { id:"vedkamin-teg", group:"Ved & biobränsle", icon:"🔥", name:"Vedkamin med TEG 60W", kind:"wood-teg",
      nominal:0.8, peak:60, cost:22000,
      shortSpec:"60 W el när kaminen eldas", desc:"Termoelektrisk generator. Både värme och lite el." },
    { id:"vedpanna", group:"Ved & biobränsle", icon:"🔥", name:"Vedpanna 25 kW", kind:"wood-heat",
      heatOutput:30, cost:65000, nominal:0,
      shortSpec:"Värmer hus + VV", desc:"Ingen el. Ersätter värmepump vintertid helt." },
    { id:"pelletskamin", group:"Ved & biobränsle", icon:"🔥", name:"Pelletskamin", kind:"wood-heat",
      heatOutput:8, cost:35000, nominal:0,
      shortSpec:"Automatisk matning", desc:"Ersätter stor del av värmebehovet. Lite el för matning." },
    { id:"pelletspanna", group:"Ved & biobränsle", icon:"🔥", name:"Pelletspanna 20 kW", kind:"wood-heat",
      heatOutput:25, cost:85000, nominal:0,
      shortSpec:"Villahuvudvärme", desc:"Helt automatisk, bulkförvaring." },
    { id:"vedspis", group:"Ved & biobränsle", icon:"🔥", name:"Vedspis (mat + värme)", kind:"wood-heat",
      heatOutput:6, cost:18000, nominal:0,
      shortSpec:"Matlagning + sekundärvärme", desc:"Klassisk järnspis. Ersätter spis och viss värme." },

    // ─ Reservkraft ─
    { id:"bensin", group:"Reservkraft", icon:"⛽", name:"Bensinaggregat 2 kW", kind:"fuel",
      nominal:0, peak:2000, cost:5500,
      shortSpec:"Portabel · 2 kW", desc:"0 kWh i grundläge — aktiveras vid behov." },
    { id:"diesel", group:"Reservkraft", icon:"⛽", name:"Dieselverk 5 kW", kind:"fuel",
      nominal:0, peak:5000, cost:28000,
      shortSpec:"Fast installation · 5 kW", desc:"För längre strömavbrott." },
    { id:"gasol", group:"Reservkraft", icon:"⛽", name:"Gasolgenerator 3 kW", kind:"fuel",
      nominal:0, peak:3000, cost:18000,
      shortSpec:"Tyst · 3 kW", desc:"Snällare grannskap." },
  ],

  batteries: [
    { id:"batt-5",  group:"Elektrisk lagring", icon:"🔋", name:"Batteri 5 kWh",  capacity:5,  cost:32000, shortSpec:"LiFePO4" },
    { id:"batt-10", group:"Elektrisk lagring", icon:"🔋", name:"Batteri 10 kWh", capacity:10, cost:58000, shortSpec:"LiFePO4" },
    { id:"batt-20", group:"Elektrisk lagring", icon:"🔋", name:"Batteri 20 kWh", capacity:20, cost:105000, shortSpec:"LiFePO4" },
    { id:"batt-40", group:"Elektrisk lagring", icon:"🔋", name:"Batteri 40 kWh (off-grid)", capacity:40, cost:195000, shortSpec:"Dubbel LiFePO4-bank" },
    { id:"acku-300", group:"Termisk lagring", icon:"♨", name:"Ackumulatortank 300L", thermalStore:17, cost:18000, shortSpec:"17 kWh termiskt" },
    { id:"acku-1000", group:"Termisk lagring", icon:"♨", name:"Ackumulatortank 1000L", thermalStore:58, cost:45000, shortSpec:"58 kWh termiskt" },
  ],

  loads: [
    // ─ Belysning ─
    { id:"led", group:"Belysning", icon:"💡", name:"LED-belysning",
      configurable:true, cfgKind:"quantity", defaults:{quantity:6}, powerEach:8, hoursPerDay:4, unitName:"lampor",
      profile:"light", peakHours:[7,8,17,18,19,20,21], shortSpec:"8 W × 4 h per lampa" },
    { id:"incandescent", group:"Belysning", icon:"💡", name:"Glödlampor (jämförelse)",
      configurable:true, cfgKind:"quantity", defaults:{quantity:6}, powerEach:60, hoursPerDay:4, unitName:"lampor",
      profile:"light", peakHours:[7,8,17,18,19,20,21], shortSpec:"60 W × 4 h per lampa" },

    // ─ Kyla ─
    { id:"kyl", group:"Kyla", icon:"🧊", name:"Kylskåp A++", power:150, hours:6.7, daily:1.0, profile:"always", shortSpec:"~1 kWh/d cyklande" },
    { id:"frys", group:"Kyla", icon:"❄", name:"Frys", power:200, hours:5, daily:1.0, profile:"always", shortSpec:"~1 kWh/d" },
    { id:"kyl-frys", group:"Kyla", icon:"🧊", name:"Kyl+frys-kombi", power:200, hours:9, daily:1.8, profile:"always", shortSpec:"~1.8 kWh/d" },

    // ─ Matlagning ─
    { id:"spis", group:"Matlagning", icon:"🍳", name:"Spis & häll", power:2000, hours:1, daily:2.0, profile:"peak", peakHours:[17,18,19], shortSpec:"2 kW × 1 h" },
    { id:"ugn", group:"Matlagning", icon:"🔥", name:"Ugn", power:2500, hours:0.5, daily:1.0, profile:"peak", peakHours:[17,18], shortSpec:"2.5 kW × 30 min" },
    { id:"mikro", group:"Matlagning", icon:"🍲", name:"Mikrovågsugn", power:900, hours:0.25, daily:0.2, profile:"peak", peakHours:[8,12,18], shortSpec:"0.9 kW × 15 min" },
    { id:"kaffe", group:"Matlagning", icon:"☕", name:"Kaffebryggare", power:1000, hours:0.25, daily:0.25, profile:"peak", peakHours:[7], shortSpec:"1 kW × 15 min" },
    { id:"vattenkokare", group:"Matlagning", icon:"🫖", name:"Vattenkokare", power:2200, hours:0.1, daily:0.2, profile:"peak", peakHours:[7,12,18], shortSpec:"2.2 kW × 6 min" },

    // ─ Tvätt & disk ─
    { id:"tvatt", group:"Tvätt & disk", icon:"🧺", name:"Tvättmaskin", power:500, hours:1.5, daily:0.5, profile:"peak", peakHours:[10,11], shortSpec:"500 W × 1.5 h" },
    { id:"disk", group:"Tvätt & disk", icon:"🍽", name:"Diskmaskin", power:1800, hours:1, daily:1.5, profile:"peak", peakHours:[19,20], shortSpec:"1.8 kW × 1 h" },
    { id:"torktumlare", group:"Tvätt & disk", icon:"🌀", name:"Torktumlare", power:2500, hours:1, daily:1.5, profile:"peak", peakHours:[11,12], shortSpec:"2.5 kW × 1 h" },

    // ─ IT & underhållning ─
    { id:"tv", group:"IT & underhållning", icon:"📺", name:"TV", power:80, hours:4, daily:0.3, profile:"peak", peakHours:[19,20,21,22], shortSpec:"80 W × 4 h" },
    { id:"dator", group:"IT & underhållning", icon:"💻", name:"Dator (hem)", power:150, hours:6, daily:0.9, profile:"peak", peakHours:[9,10,11,13,14,15], shortSpec:"150 W × 6 h" },
    { id:"router", group:"IT & underhållning", icon:"📡", name:"Router & internet", power:10, hours:24, daily:0.24, profile:"always", shortSpec:"10 W dygnet runt" },
    { id:"spelkonsol", group:"IT & underhållning", icon:"🎮", name:"Spelkonsol", power:150, hours:3, daily:0.45, profile:"peak", peakHours:[18,19,20,21], shortSpec:"150 W × 3 h" },
    { id:"mobilladdning", group:"IT & underhållning", icon:"📱", name:"Mobilladdning",
      configurable:true, cfgKind:"quantity", defaults:{quantity:2}, powerEach:20, hoursPerDay:2, unitName:"enheter",
      profile:"peak", peakHours:[22,23,0,1], shortSpec:"20 W × 2 h per enhet" },

    // ─ Ventilation ─
    { id:"ftx", group:"Ventilation", icon:"🌀", name:"FTX-ventilation", power:100, hours:24, daily:2.4, profile:"always", shortSpec:"100 W kontinuerligt" },
    { id:"koksfl", group:"Ventilation", icon:"🌀", name:"Köksfläkt", power:150, hours:1, daily:0.15, profile:"peak", peakHours:[17,18,19], shortSpec:"150 W × 1 h" },
    { id:"badrumsfl", group:"Ventilation", icon:"🌀", name:"Badrumsfläkt", power:15, hours:2, daily:0.03, profile:"peak", peakHours:[7,8,21,22], shortSpec:"15 W × 2 h" },
    { id:"spiskapa", group:"Ventilation", icon:"🌀", name:"Spiskåpa", power:100, hours:0.5, daily:0.05, profile:"peak", peakHours:[17,18], shortSpec:"100 W × 30 min" },

    // ─ Värme ─
    { id:"vp-luft", group:"Värme", icon:"🌡", name:"Luftvärmepump", power:1000, hours:8, daily:8.0, profile:"heat", peakHours:[6,7,8,16,17,18,19,20], shortSpec:"1 kW snitt × 8 h" },
    { id:"vp-berg", group:"Värme", icon:"🏔", name:"Bergvärmepump", power:2000, hours:12, daily:24.0, profile:"heat", peakHours:[5,6,7,8,16,17,18,19,20,21], shortSpec:"2 kW × 12 h" },
    { id:"elradiator", group:"Värme", icon:"🔥", name:"Elradiator",
      configurable:true, cfgKind:"quantity", defaults:{quantity:1}, powerEach:1500, hoursPerDay:4, unitName:"radiatorer",
      profile:"heat", peakHours:[6,7,17,18,19,20], shortSpec:"1.5 kW × 4 h per radiator" },
    { id:"golvvarme", group:"Värme", icon:"♨", name:"Golvvärme (el)", power:400, hours:14, daily:5.6, profile:"heat", peakHours:[0,1,2,3,4,5,6,7,22,23], shortSpec:"400 W × 14 h" },

    // ─ Vatten ─
    { id:"vattenpump", group:"Vatten", icon:"💧", name:"Vattenpump (brunn)", power:400, hours:1, daily:0.4, profile:"peak", peakHours:[7,8,19,20], shortSpec:"400 W × 1 h" },
    { id:"varmvatten", group:"Vatten", icon:"🚿", name:"Varmvattenberedare", power:2000, hours:1.5, daily:3.0, profile:"peak", peakHours:[6,7,20,21], shortSpec:"2 kW × 1.5 h" },

    // ─ Fastighetsel ─
    { id:"jfb", group:"Fastighetsel", icon:"⚡", name:"Jordfelsbrytare", power:5, hours:24, daily:0.12, profile:"always", shortSpec:"5 W dygnet runt" },
    { id:"elcentral", group:"Fastighetsel", icon:"⚡", name:"Elcentral (standby)", power:15, hours:24, daily:0.36, profile:"always", shortSpec:"15 W standby" },
    { id:"utebelys", group:"Fastighetsel", icon:"💡", name:"Utomhusbelysning", power:30, hours:8, daily:0.24, profile:"light", peakHours:[6,7,16,17,18,19,20,21,22,23], shortSpec:"30 W × 8 h (säsong)" },
    { id:"tradgard", group:"Fastighetsel", icon:"🏡", name:"Trädgårdsbelysning", power:50, hours:4, daily:0.2, profile:"light", peakHours:[19,20,21,22], shortSpec:"50 W × 4 h" },
    { id:"garage", group:"Fastighetsel", icon:"🚪", name:"Garageportsmotor", power:400, hours:0.05, daily:0.02, profile:"peak", peakHours:[7,17], shortSpec:"400 W × 3 min" },
    { id:"larm", group:"Fastighetsel", icon:"🔔", name:"Larm & övervakning", power:10, hours:24, daily:0.24, profile:"always", shortSpec:"10 W kontinuerligt" },

    // ─ Transport ─
    { id:"elbil-3f", group:"Transport", icon:"🚗", name:"Elbil 3-fas 11 kW", power:11000, hours:1, daily:11.0, profile:"peak", peakHours:[23,0,1,2,3], shortSpec:"11 kW × 1 h" },
    { id:"elbil-1f", group:"Transport", icon:"🚙", name:"Elbil 1-fas 3.6 kW", power:3600, hours:3, daily:10.8, profile:"peak", peakHours:[22,23,0,1,2], shortSpec:"3.6 kW × 3 h" },
    { id:"elcykel", group:"Transport", icon:"🚲", name:"Elcykel", power:400, hours:0.3, daily:0.12, profile:"peak", peakHours:[20,21], shortSpec:"400 W × 20 min" },
  ],
};

export const SECTION_ORDER = [
  { key: "sources"   as const, title: "Energikällor" },
  { key: "batteries" as const, title: "Lagring" },
  { key: "loads"     as const, title: "Förbrukning" },
];

export const GROUP_ORDER: Record<"sources" | "batteries" | "loads", string[]> = {
  sources: ["Sol","Vind","Vatten","Ved & biobränsle","Reservkraft","Egna"],
  batteries: ["Elektrisk lagring","Termisk lagring"],
  loads: ["Belysning","Kyla","Matlagning","Tvätt & disk","IT & underhållning","Ventilation","Värme","Vatten","Fastighetsel","Transport","Egna"],
};

export const DEFAULT_OPEN_GROUPS = ["Sol","Elektrisk lagring","Belysning","Kyla","Ventilation","Värme","Fastighetsel"];

export const DEFAULT_ROOMS = [
  { id: "kok",    name: "Kök",        open: true,  size: 15 },
  { id: "vardag", name: "Vardagsrum", open: true,  size: 25 },
  { id: "sovrum", name: "Sovrum",     open: false, size: 14 },
  { id: "hus",    name: "Hela huset", open: true,  size: null as number | null },
];
export const DEFAULT_ROOM_ID = "hus";

/**
 * Merge user's custom items into the catalog. Custom items are stored
 * separately so they can be serialized with saved analyses and injected
 * on load.
 */
export function buildCatalog(customSources: CatalogSource[], customLoads: CatalogLoad[]): Catalog {
  return {
    sources: [...BASE_CATALOG.sources, ...customSources],
    batteries: BASE_CATALOG.batteries,
    loads: [...BASE_CATALOG.loads, ...customLoads],
  };
}

export const CUSTOM_LOAD_GROUPS = [
  "Egna","Belysning","Kyla","Matlagning","Tvätt & disk","IT & underhållning",
  "Ventilation","Värme","Vatten","Fastighetsel","Transport",
];

export const CUSTOM_SOURCE_KINDS = [
  { value: "solar" as const, label: "Sol — följer solens årstider" },
  { value: "wind"  as const, label: "Vind — peakar vintertid" },
  { value: "hydro" as const, label: "Konstant — samma året runt" },
];
