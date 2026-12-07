/**
 * Types for the Beredskaps- & Off-grid-analys tool.
 */

export type ItemCategory = "sources" | "batteries" | "loads";

export type Zone = "productionZone" | "consumptionZone";

export type SourceKind =
  | "solar"
  | "solar-fixed"
  | "solar-thermal"
  | "wind"
  | "hydro"
  | "wood-teg"
  | "wood-heat"
  | "fuel";

export interface CatalogSource {
  id: string;
  group: string;
  icon: string;
  name: string;
  kind: SourceKind;
  configurable?: boolean;
  defaults?: Record<string, string | number>;
  nominal?: number;
  peak?: number;
  area?: number;
  heatOutput?: number;
  cost?: number;
  costPerM2?: number;
  shortSpec?: string;
  desc?: string;
  heating?: boolean;
  custom?: boolean;
}

export interface CatalogBattery {
  id: string;
  group: string;
  icon: string;
  name: string;
  capacity?: number;
  thermalStore?: number;
  cost: number;
  shortSpec?: string;
  desc?: string;
  custom?: boolean;
}

export type LoadProfile = "always" | "peak" | "light" | "heat";

export interface CatalogLoad {
  id: string;
  group: string;
  icon: string;
  name: string;
  configurable?: boolean;
  cfgKind?: "quantity";
  defaults?: { quantity: number };
  powerEach?: number;
  hoursPerDay?: number;
  unitName?: string;
  power?: number;
  hours?: number;
  daily?: number;
  profile: LoadProfile;
  peakHours?: number[];
  shortSpec?: string;
  desc?: string;
  custom?: boolean;
}

export type Catalog = {
  sources: CatalogSource[];
  batteries: CatalogBattery[];
  loads: CatalogLoad[];
};

export interface Item {
  uid: number;
  cat: ItemCategory;
  catId: string;
  zone: Zone;
  roomId?: string;
  config?: Record<string, string | number>;
  enabled?: boolean;
}

export interface Room {
  id: string;
  name: string;
  open: boolean;
  size?: number | null;
}

/**
 * The portion of state that is saved and shared.
 * Does NOT include counters (uid etc.) — those are recomputed on load.
 */
export interface SavedState {
  _v: 1;
  month: number;
  items: Item[];
  rooms: Room[];
  defaultRoomId: string;
  openGroups: string[];
  customSources: CatalogSource[];
  customLoads: CatalogLoad[];
}

export interface SavedAnalysis {
  slug: string;
  name: string;
  state: SavedState;
  created_at: string;
  updated_at: string;
}

export type ModalKind =
  | { type: "solar-config"; uid: number }
  | { type: "wind-config"; uid: number }
  | { type: "load-config"; uid: number }
  | { type: "custom-load" }
  | { type: "custom-source" }
  | { type: "room-edit"; roomId?: string } // undefined = add new
  | { type: "room-delete"; roomId: string }
  | { type: "save" }
  | { type: "share" }
  | { type: "error"; title: string; message: string };
