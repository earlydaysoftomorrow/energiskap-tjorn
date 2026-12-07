"use client";

/**
 * Beredskaps- & Off-grid-analys — det skarpa verktyget.
 * Monterar hela verktyget som en klient-komponent. Kan laddas med en
 * sparad analys via `initialAnalysis` eller starta på default-demo.
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DAYLIGHT, DEFAULT_OPEN_GROUPS, DEFAULT_ROOMS, DEFAULT_ROOM_ID,
  GROUP_ORDER, MONTHS, SECTION_ORDER, SOLAR_FACTOR, buildCatalog,
} from "./catalog";
import {
  itemDailyConsumption, itemElectricProduction, itemHeatOutput, totals,
} from "./calc";
import type {
  Catalog, CatalogLoad, CatalogSource, Item, ItemCategory,
  ModalKind, Room, SavedAnalysis, SavedState,
} from "./types";
import styles from "./beredskap.module.css";
import { BeredskapChart } from "./BeredskapChart";
import {
  SolarConfigModal, WindConfigModal, LoadConfigModal,
  CustomLoadModal, CustomSourceModal,
  RoomEditModal, RoomDeleteModal,
  SaveAnalysisModal, ShareModal, ErrorModal,
} from "./BeredskapModals";

// ─────────────────────────────────────────────────────────────
// Demo-state (används när inget sparats laddats)
// ─────────────────────────────────────────────────────────────

function demoState(): SavedState {
  return {
    _v: 1,
    month: 5,
    items: [
      { uid: 1, cat: "sources",   catId: "sol-generic", zone: "productionZone",
        config: { area: 15, orientation: "S", tilt: 30 } },
      { uid: 2, cat: "batteries", catId: "batt-10",     zone: "productionZone" },
      { uid: 3, cat: "loads",     catId: "kyl",         zone: "consumptionZone", roomId: "kok" },
      { uid: 4, cat: "loads",     catId: "frys",        zone: "consumptionZone", roomId: "kok" },
      { uid: 5, cat: "loads",     catId: "kaffe",       zone: "consumptionZone", roomId: "kok" },
      { uid: 6, cat: "loads",     catId: "led",         zone: "consumptionZone", roomId: "vardag" },
      { uid: 7, cat: "loads",     catId: "tv",          zone: "consumptionZone", roomId: "vardag" },
      { uid: 8, cat: "loads",     catId: "dator",       zone: "consumptionZone", roomId: "vardag" },
      { uid: 9, cat: "loads",     catId: "router",      zone: "consumptionZone", roomId: "hus" },
      { uid: 10, cat: "loads",    catId: "varmvatten",  zone: "consumptionZone", roomId: "hus" },
      { uid: 11, cat: "loads",    catId: "vp-luft",     zone: "consumptionZone", roomId: "hus" },
    ],
    rooms: DEFAULT_ROOMS.map(r => ({ ...r })),
    defaultRoomId: DEFAULT_ROOM_ID,
    openGroups: [...DEFAULT_OPEN_GROUPS],
    customSources: [],
    customLoads: [],
  };
}

// ─────────────────────────────────────────────────────────────
// LocalStorage helpers (edit-tokens per slug)
// ─────────────────────────────────────────────────────────────

const LS_TOKENS_KEY = "beredskap:tokens";

function readTokens(): Record<string, string> {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(LS_TOKENS_KEY) : null;
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch { return {}; }
}
function writeToken(slug: string, token: string) {
  try {
    const tokens = readTokens();
    tokens[slug] = token;
    localStorage.setItem(LS_TOKENS_KEY, JSON.stringify(tokens));
  } catch { /* ignore */ }
}
function getToken(slug: string | null): string | null {
  if (!slug) return null;
  return readTokens()[slug] || null;
}

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

interface Props {
  initialAnalysis?: SavedAnalysis;
}

export function BeredskapTool({ initialAnalysis }: Props) {
  const initial: SavedState = initialAnalysis?.state ?? demoState();

  // ─ State ─
  const [month, setMonth] = useState<number>(initial.month);
  const [items, setItems] = useState<Item[]>(initial.items);
  const [rooms, setRooms] = useState<Room[]>(initial.rooms);
  const [defaultRoomId, setDefaultRoomId] = useState<string>(initial.defaultRoomId);
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(initial.openGroups));
  const [customSources, setCustomSources] = useState<CatalogSource[]>(initial.customSources);
  const [customLoads, setCustomLoads] = useState<CatalogLoad[]>(initial.customLoads);

  const [slug, setSlug] = useState<string | null>(initialAnalysis?.slug ?? null);
  const [analysisName, setAnalysisName] = useState<string>(initialAnalysis?.name ?? "");
  const [editToken, setEditToken] = useState<string | null>(null);
  const [savedState, setSavedState] = useState<string>(JSON.stringify(initial));

  const [modal, setModal] = useState<ModalKind | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // UID counters (not persisted; computed from items at load)
  const uidRef = useRef<number>(Math.max(1, ...items.map(i => i.uid)) + 1);
  const roomUidRef = useRef<number>(100);
  const customUidRef = useRef<number>(1);

  // Load edit-token for the current slug from localStorage on mount
  useEffect(() => {
    if (slug) {
      const tok = getToken(slug);
      if (tok) setEditToken(tok);
    }
  }, [slug]);

  // Catalog = base + custom
  const catalog: Catalog = useMemo(
    () => buildCatalog(customSources, customLoads),
    [customSources, customLoads],
  );

  // Totals
  const t = useMemo(() => totals(items, catalog, month), [items, catalog, month]);

  // Dirty check
  const currentState: SavedState = useMemo(() => ({
    _v: 1 as const, month, items, rooms, defaultRoomId,
    openGroups: Array.from(openGroups), customSources, customLoads,
  }), [month, items, rooms, defaultRoomId, openGroups, customSources, customLoads]);
  const isDirty = useMemo(() => JSON.stringify(currentState) !== savedState, [currentState, savedState]);

  const isOwner = !slug || (!!editToken && !!slug);

  // ─ Item operations ─

  const addItemToZone = useCallback((cat: ItemCategory, catId: string, zone: "productionZone" | "consumptionZone", roomId?: string) => {
    const catList = (catalog[cat] as Array<{ id: string; configurable?: boolean; defaults?: Record<string, string | number> }>);
    const catItem = catList.find(c => c.id === catId);
    if (!catItem) return;
    const newItem: Item = { uid: uidRef.current++, cat, catId, zone };
    if (catItem.configurable) newItem.config = { ...catItem.defaults };
    if (cat === "loads" && zone === "consumptionZone") {
      const target = rooms.find(r => r.id === roomId) ?? rooms.find(r => r.id === defaultRoomId) ?? rooms[0];
      if (target) {
        newItem.roomId = target.id;
        if (!target.open) {
          setRooms(prev => prev.map(r => r.id === target.id ? { ...r, open: true } : r));
        }
      }
    }
    setItems(prev => [...prev, newItem]);
  }, [catalog, rooms, defaultRoomId]);

  const removeItem = useCallback((uid: number) => {
    setItems(prev => prev.filter(i => i.uid !== uid));
  }, []);

  const toggleEnabled = useCallback((uid: number) => {
    setItems(prev => prev.map(i => i.uid === uid ? { ...i, enabled: i.enabled === false ? true : false } : i));
  }, []);

  const moveItemToRoom = useCallback((uid: number, roomId: string) => {
    setItems(prev => prev.map(i => i.uid === uid ? { ...i, roomId } : i));
    setRooms(prev => prev.map(r => r.id === roomId && !r.open ? { ...r, open: true } : r));
  }, []);

  const saveItemConfig = useCallback((uid: number, config: Record<string, string | number>) => {
    setItems(prev => prev.map(i => i.uid === uid ? { ...i, config } : i));
  }, []);

  // ─ Rooms ─

  const toggleRoom = useCallback((id: string) => {
    setRooms(prev => prev.map(r => r.id === id ? { ...r, open: !r.open } : r));
  }, []);

  const saveRoom = useCallback((id: string | undefined, name: string, size: number | null) => {
    if (id) {
      setRooms(prev => prev.map(r => r.id === id ? { ...r, name, size } : r));
    } else {
      const newId = `room_${roomUidRef.current++}`;
      setRooms(prev => [...prev, { id: newId, name, open: true, size }]);
    }
  }, []);

  const deleteRoom = useCallback((id: string) => {
    const room = rooms.find(r => r.id === id);
    if (!room) return;
    const itemsInRoom = items.filter(i => i.roomId === id);
    const otherRoom = rooms.find(r => r.id !== id);
    if (rooms.length === 1 && itemsInRoom.length > 0) return;
    if (itemsInRoom.length > 0 && otherRoom) {
      setItems(prev => prev.map(i => i.roomId === id ? { ...i, roomId: otherRoom.id } : i));
      if (defaultRoomId === id) setDefaultRoomId(otherRoom.id);
    } else if (defaultRoomId === id && otherRoom) {
      setDefaultRoomId(otherRoom.id);
    }
    setRooms(prev => prev.filter(r => r.id !== id));
  }, [rooms, items, defaultRoomId]);

  // ─ Custom items ─

  const addCustomLoad = useCallback((item: CatalogLoad) => {
    customUidRef.current++;
    setCustomLoads(prev => [...prev, item]);
    setOpenGroups(prev => { const s = new Set(prev); s.add(item.group); return s; });
  }, []);

  const addCustomSource = useCallback((item: CatalogSource) => {
    customUidRef.current++;
    setCustomSources(prev => [...prev, item]);
    setOpenGroups(prev => { const s = new Set(prev); s.add("Egna"); return s; });
  }, []);

  // ─ Catalog group toggle ─

  const toggleGroup = useCallback((group: string) => {
    setOpenGroups(prev => {
      const s = new Set(prev);
      if (s.has(group)) s.delete(group); else s.add(group);
      return s;
    });
  }, []);

  // ─ Save & share ─

  const openSaveModal = () => { setSaveError(null); setModal({ type: "save" }); };

  const doSave = useCallback(async (name: string) => {
    setSaveBusy(true); setSaveError(null);
    try {
      const body: {
        name: string;
        state: SavedState;
        slug?: string;
        edit_token?: string;
      } = { name, state: currentState };
      if (slug && editToken) {
        body.slug = slug;
        body.edit_token = editToken;
      }
      const res = await fetch("/api/beredskap/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data: { slug: string; edit_token: string } = await res.json();
      writeToken(data.slug, data.edit_token);
      setSlug(data.slug);
      setEditToken(data.edit_token);
      setAnalysisName(name);
      setSavedState(JSON.stringify(currentState));
      // Update URL without remounting the component (preserves state)
      if (typeof window !== "undefined" && window.location.pathname !== `/beredskap/${data.slug}`) {
        window.history.replaceState(null, "", `/beredskap/${data.slug}`);
      }
      // After successful save, show share dialog if this was a first save
      if (!slug) setModal({ type: "share" }); else setModal(null);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaveBusy(false);
    }
  }, [currentState, slug, editToken]);

  const shareUrl = useMemo(() => {
    if (!slug || typeof window === "undefined") return "";
    return `${window.location.origin}/beredskap/${slug}`;
  }, [slug]);

  // Fork to own copy — clear slug and token so next save creates new
  const forkToCopy = useCallback(() => {
    setSlug(null);
    setEditToken(null);
    setAnalysisName(analysisName ? `${analysisName} (kopia)` : "");
    setSavedState(""); // force dirty
  }, [analysisName]);

  // ─ Derived view helpers ─

  const prodItems = useMemo(() => items.filter(i => i.zone === "productionZone"), [items]);
  const consItems = useMemo(() => items.filter(i => i.zone === "consumptionZone"), [items]);

  // Ensure every load has a valid roomId
  useEffect(() => {
    let changed = false;
    const fixed = items.map(it => {
      if (it.cat === "loads" && (!it.roomId || !rooms.find(r => r.id === it.roomId))) {
        changed = true;
        return { ...it, roomId: defaultRoomId || rooms[0]?.id };
      }
      return it;
    });
    if (changed) setItems(fixed);
  }, [items, rooms, defaultRoomId]);

  // ─ Render ─

  const monthLow = MONTHS[month].toLowerCase();

  return (
    <div className={styles.root}>
      {/* HEADER */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Link href="/" className={styles.brand} style={{ textDecoration: "none", display: "inline-block" }}>
            ← Energiskap Tjörn · Verktyg
          </Link>
          <h1>Beredskaps- & Off-grid-analys</h1>
          <p>
            Bygg ihop ditt energisystem genom att dra energikällor åt vänster och förbrukare åt höger.
            Boxarnas storlek speglar kWh per dygn. Månadssliden visar hur samma system klarar sig över året.
          </p>
        </div>
        <div className={styles.headerActions}>
          {slug && analysisName && (
            <span className={styles.analysisName}>
              <strong>{analysisName}</strong>
              {!isDirty && " · sparat"}
              {isDirty && " · ändrat"}
            </span>
          )}
          {slug && !isOwner && (
            <button className={styles.btn} onClick={forkToCopy}>Spara som egen kopia</button>
          )}
          {slug && (
            <button className={styles.btn} onClick={() => setModal({ type: "share" })}>Dela</button>
          )}
          <button
            className={`${styles.btn} ${isDirty || !slug ? styles.btnPrimary : ""}`}
            onClick={openSaveModal}>
            {slug && isOwner ? (isDirty ? "Spara ändringar" : "Sparad") : "Spara analys"}
          </button>
        </div>
      </header>

      {/* CONTROLS */}
      <div className={styles.controls}>
        <div className={styles.monthPill}>
          <span className={styles.ml}>Månad</span>
          <span className={styles.mv}>{MONTHS[month]}</span>
        </div>
        <div className={styles.monthSliderWrap}>
          <input type="range" min={0} max={11} value={month} className={styles.monthSlider}
            onChange={(e) => setMonth(+e.target.value)} />
          <div className={styles.monthTicks}>
            {["Jan","Feb","Mar","Apr","Maj","Jun","Jul","Aug","Sep","Okt","Nov","Dec"].map(m =>
              <span key={m}>{m}</span>
            )}
          </div>
        </div>
        <div className={styles.sunInfo}>
          <strong>{DAYLIGHT[month].toFixed(1)} h</strong> dagsljus · solproduktion{" "}
          <strong>{(SOLAR_FACTOR[month] * 100).toFixed(0)} %</strong>
        </div>
      </div>

      {/* SUMMARY */}
      <section className={styles.summary}>
        <SummarySection t={t} items={items} month={month} />
      </section>

      {/* WORKSPACE */}
      <section className={styles.workspace}>
        <ProductionZone
          items={prodItems} catalog={catalog} month={month}
          onAddItem={addItemToZone} onRemove={removeItem}
          onToggleEnabled={toggleEnabled}
          onOpenConfig={(uid) => {
            const it = items.find(x => x.uid === uid); if (!it) return;
            const cat = catalog.sources.find(s => s.id === it.catId); if (!cat) return;
            if (cat.kind === "solar") setModal({ type: "solar-config", uid });
            else if (cat.kind === "wind") setModal({ type: "wind-config", uid });
          }}
        />
        <Catalog
          catalog={catalog}
          openGroups={openGroups} onToggleGroup={toggleGroup}
          onAddCustomLoad={() => setModal({ type: "custom-load" })}
          onAddCustomSource={() => setModal({ type: "custom-source" })}
        />
        <ConsumptionZone
          items={consItems} catalog={catalog} month={month} rooms={rooms}
          onAddItem={addItemToZone} onRemove={removeItem}
          onToggleEnabled={toggleEnabled}
          onMoveItem={moveItemToRoom}
          onToggleRoom={toggleRoom}
          onEditRoom={(roomId) => setModal({ type: "room-edit", roomId })}
          onDeleteRoom={(roomId) => setModal({ type: "room-delete", roomId })}
          onAddRoom={() => setModal({ type: "room-edit", roomId: undefined })}
          onOpenConfig={(uid) => {
            const it = items.find(x => x.uid === uid); if (!it) return;
            const cat = catalog.loads.find(l => l.id === it.catId); if (!cat) return;
            if (cat.configurable && cat.cfgKind === "quantity") setModal({ type: "load-config", uid });
          }}
        />
      </section>

      {/* CHART */}
      <section className={styles.chartSection}>
        <div className={styles.chartWrap}>
          <div className={styles.chartHead}>
            <h3>Över dygnet i {monthLow}</h3>
            <span className={styles.chartSub}>kW per timme · batteri som procent av kapacitet</span>
          </div>
          <BeredskapChart items={items} catalog={catalog} month={month} />
          <div className={styles.chartLegend}>
            <span><span className={styles.lgSwatch} style={{ background: "var(--b-prod)" }} />Produktion</span>
            <span><span className={styles.lgSwatch} style={{ background: "var(--b-cons)" }} />Förbrukning</span>
            <span><span className={`${styles.lgSwatch} ${styles.lgSwatchDashed}`} />Batterinivå</span>
          </div>
        </div>

        <Tip items={items} catalog={catalog} totals={t} month={month} />

        <div className={styles.explainer}>
          <h3>Så läser du verktyget</h3>
          <p>
            <strong>Boxarnas area</strong> är proportionell mot kWh/dygn.
            Dra månadssliden från juni mot december och se hur solcellsrutan krymper,
            värmepumpen växer och balansen slår om.
          </p>
          <p>
            <strong>Klicka</strong> på en konfigurerbar post (solcellsystem, vindkraft, lampor m.m.)
            för att anpassa yta/riktning/vindläge/antal. <strong>Släck</strong> en apparat med ⏻ för att
            se scenario utan den utan att radera posten.
          </p>
          <p>
            <strong>Spara analysen</strong> via knappen uppe till höger. Du får en länk att återvända till
            eller dela med andra — perfekt för att diskutera i gruppen eller lämna till en rådgivare.
          </p>
        </div>
      </section>

      {/* MODALS */}
      {modal?.type === "solar-config" && (() => {
        const it = items.find(x => x.uid === modal.uid);
        const cat = it && catalog.sources.find(s => s.id === it.catId);
        if (!it || !cat) return null;
        return (
          <SolarConfigModal item={it} cat={cat} month={month}
            onSave={(config) => { saveItemConfig(modal.uid, config); setModal(null); }}
            onClose={() => setModal(null)}
          />
        );
      })()}
      {modal?.type === "wind-config" && (() => {
        const it = items.find(x => x.uid === modal.uid);
        const cat = it && catalog.sources.find(s => s.id === it.catId);
        if (!it || !cat) return null;
        return (
          <WindConfigModal item={it} cat={cat} month={month}
            onSave={(config) => { saveItemConfig(modal.uid, config); setModal(null); }}
            onClose={() => setModal(null)}
          />
        );
      })()}
      {modal?.type === "load-config" && (() => {
        const it = items.find(x => x.uid === modal.uid);
        const cat = it && catalog.loads.find(l => l.id === it.catId);
        if (!it || !cat) return null;
        return (
          <LoadConfigModal item={it} cat={cat} catalog={catalog} month={month}
            onSave={(config) => { saveItemConfig(modal.uid, config); setModal(null); }}
            onClose={() => setModal(null)}
          />
        );
      })()}
      {modal?.type === "custom-load" && (
        <CustomLoadModal nextUid={customUidRef.current}
          onSave={(item) => { addCustomLoad(item); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "custom-source" && (
        <CustomSourceModal nextUid={customUidRef.current}
          onSave={(item) => { addCustomSource(item); setModal(null); }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "room-edit" && (() => {
        const room = modal.roomId ? rooms.find(r => r.id === modal.roomId) : undefined;
        return (
          <RoomEditModal room={room}
            onSave={(name, size) => { saveRoom(modal.roomId, name, size); setModal(null); }}
            onClose={() => setModal(null)}
          />
        );
      })()}
      {modal?.type === "room-delete" && (() => {
        const room = rooms.find(r => r.id === modal.roomId);
        if (!room) return null;
        const itemsInRoom = items.filter(i => i.roomId === modal.roomId);
        const otherRoom = rooms.find(r => r.id !== modal.roomId);
        const canDelete = !(rooms.length === 1 && itemsInRoom.length > 0);
        return (
          <RoomDeleteModal room={room} itemCount={itemsInRoom.length} otherRoom={otherRoom}
            canDelete={canDelete}
            onConfirm={() => { deleteRoom(modal.roomId); setModal(null); }}
            onClose={() => setModal(null)}
          />
        );
      })()}
      {modal?.type === "save" && (
        <SaveAnalysisModal
          initialName={analysisName || `Analys ${new Date().toLocaleDateString("sv-SE")}`}
          isUpdate={!!slug && isOwner}
          busy={saveBusy} error={saveError}
          onSave={doSave}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "share" && slug && (
        <ShareModal url={shareUrl} isOwner={isOwner} onClose={() => setModal(null)} />
      )}
      {modal?.type === "error" && (
        <ErrorModal title={modal.title} message={modal.message} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Summary section
// ─────────────────────────────────────────────────────────────

function SummarySection({
  t, items, month,
}: {
  t: ReturnType<typeof totals>;
  items: Item[];
  month: number;
}) {
  const consCount = items.filter(i => i.cat === "loads").length;
  const maxBB = Math.max(t.prod, t.cons, 0.1);
  const ssPct = t.cons > 0 ? Math.min(999, (t.prod / t.cons) * 100) : 0;
  const deficit = t.prod - t.cons;
  const autonomy = t.cons > 0 ? t.battery / t.cons : 0;

  const tileSSClass = t.cons > 0 ? (ssPct >= 100 ? styles.statTileGood : ssPct >= 60 ? styles.statTileWarn : styles.statTileBad) : "";
  const tileDClass = items.length > 0 ? (deficit >= 0 ? styles.statTileGood : deficit > -t.cons * 0.4 ? styles.statTileWarn : styles.statTileBad) : "";
  const tileAClass = (t.battery > 0 && t.cons > 0) ? (autonomy >= 2 ? styles.statTileGood : autonomy >= 1 ? styles.statTileWarn : styles.statTileBad) : "";

  const monthLow = MONTHS[month].toLowerCase();

  let verdict: { cls: string; title: string; text: React.ReactNode };
  if (items.length === 0) {
    verdict = { cls: "", title: "Lägg till källor och förbrukare för att se analysen.", text: "Dra från katalogen i mitten." };
  } else if (t.cons === 0 && t.consRaw === 0) {
    verdict = { cls: styles.verdictWarn, title: "Ingen förbrukning än.", text: "Dra in apparater och funktioner åt höger." };
  } else if (t.prod === 0 && t.cons > 0) {
    verdict = { cls: styles.verdictFail, title: `Ingen elproduktion i ${monthLow}.`, text: "Lägg till källor eller flytta sliden till en ljusare månad." };
  } else if (t.prod >= t.cons && t.cons > 0) {
    verdict = {
      cls: styles.verdictOk,
      title: `✓ Det går ihop i ${monthLow}.`,
      text: <>Produktion <strong>{t.prod.toFixed(1)} kWh</strong> täcker förbrukning <strong>{t.cons.toFixed(1)} kWh</strong>.
        {t.heatReplaced > 0 && <> Vedvärme sparar {t.heatReplaced.toFixed(1)} kWh el.</>}</>,
    };
  } else {
    const pct = (t.prod / t.cons * 100).toFixed(0);
    verdict = {
      cls: styles.verdictWarn,
      title: `Underskott i ${monthLow}: ${(t.cons - t.prod).toFixed(1)} kWh/dygn.`,
      text: <>Produktion täcker <strong>{pct} %</strong> av behovet.
        {t.heatReplaced > 0 && <> Vedvärme har redan sparat {t.heatReplaced.toFixed(1)} kWh el.</>}</>,
    };
  }

  return (
    <div className={styles.summaryTop}>
      <div className={styles.summaryLeft}>
        <div className={styles.balanceRows}>
          <div className={styles.balanceRow}>
            <span className={styles.brLabel}>Förbrukning</span>
            <div className={styles.brBar}>
              <div className={`${styles.brFill} ${styles.brFillCons}`} style={{ width: `${(t.cons / maxBB) * 100}%` }} />
            </div>
            <span className={`${styles.brValue} ${styles.brValueCons}`}>
              {t.cons > 0 ? `${t.cons.toFixed(1)} kWh/d` : "—"}
            </span>
          </div>
          <div className={styles.balanceRow}>
            <span className={styles.brLabel}>Produktion</span>
            <div className={styles.brBar}>
              <div className={`${styles.brFill} ${styles.brFillProd}`} style={{ width: `${(t.prod / maxBB) * 100}%` }} />
            </div>
            <span className={`${styles.brValue} ${styles.brValueProd}`}>
              {t.prod > 0 ? `${t.prod.toFixed(1)} kWh/d` : "—"}
            </span>
          </div>
        </div>
        <div className={`${styles.verdict} ${verdict.cls}`}>
          <h3>{verdict.title}</h3>
          <p>{verdict.text}</p>
        </div>
      </div>
      <div className={styles.summaryRight}>
        <div className={`${styles.statTile} ${tileSSClass}`}>
          <div className={styles.stLabel}>Självförsörjning</div>
          <div className={styles.stValue}>{t.cons > 0 ? ssPct.toFixed(0) : "—"}<span className={styles.stUnit}>%</span></div>
          <div className={styles.stHint}>av dagsbehovet</div>
        </div>
        <div className={`${styles.statTile} ${tileDClass}`}>
          <div className={styles.stLabel}>Balans</div>
          <div className={styles.stValue}>
            {items.length > 0 ? `${deficit >= 0 ? "+" : ""}${deficit.toFixed(1)}` : "—"}
            <span className={styles.stUnit}>kWh/d</span>
          </div>
          <div className={styles.stHint}>prod. – förbr.</div>
        </div>
        <div className={`${styles.statTile} ${tileAClass}`}>
          <div className={styles.stLabel}>Autonomi</div>
          <div className={styles.stValue}>
            {(t.battery > 0 && t.cons > 0) ? autonomy.toFixed(1) : "—"}
            <span className={styles.stUnit}>dygn</span>
          </div>
          <div className={styles.stHint}>batteriet räcker</div>
        </div>
        <div className={styles.statTile}>
          <div className={styles.stLabel}>Investering</div>
          <div className={styles.stValue} style={{ fontSize: 20 }}>
            {t.cost.toLocaleString("sv-SE")}<span className={styles.stUnit}>kr</span>
          </div>
          <div className={styles.stHint}>{consCount} förbrukare · komponenter</div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Production zone (with drop handling + items)
// ─────────────────────────────────────────────────────────────

function ProductionZone({
  items, catalog, month, onAddItem, onRemove, onToggleEnabled, onOpenConfig,
}: {
  items: Item[]; catalog: Catalog; month: number;
  onAddItem: (cat: ItemCategory, catId: string, zone: "productionZone" | "consumptionZone", roomId?: string) => void;
  onRemove: (uid: number) => void;
  onToggleEnabled: (uid: number) => void;
  onOpenConfig: (uid: number) => void;
}) {
  const [dragOver, setDragOver] = useState(false);

  const totals = useMemo(() => {
    let prod = 0, battery = 0;
    items.forEach(it => {
      if (it.cat === "sources" && it.enabled !== false) {
        prod += itemElectricProduction(it, catalog, month);
      }
      if (it.cat === "batteries") {
        const cat = catalog.batteries.find(b => b.id === it.catId);
        battery += cat?.capacity || 0;
      }
    });
    return { prod, battery };
  }, [items, catalog, month]);

  // compute max for sizing
  const maxV = useMemo(() => {
    let m = 1;
    items.forEach(it => {
      let v = 0;
      if (it.cat === "sources") {
        const cat = catalog.sources.find(s => s.id === it.catId);
        v = Math.max(itemElectricProduction(it, catalog, month), itemHeatOutput(it, catalog, month));
        if (cat?.kind === "fuel") v = 0;
      }
      if (it.cat === "batteries") {
        const cat = catalog.batteries.find(b => b.id === it.catId);
        v = cat?.capacity || cat?.thermalStore || 0;
      }
      if (v > m) m = v;
    });
    return m;
  }, [items, catalog, month]);

  return (
    <div className={`${styles.zone} ${styles.zoneProduction}`}>
      <div className={styles.zoneHeader}>
        <h2>Produktion & lagring</h2>
        <div className={styles.zhSub}>← Dra hit energikällor och batterier</div>
        <div className={styles.zoneTotals}>
          <div className={styles.zt}><span className={styles.ztLabel}>Elproduktion</span>
            <span className={styles.ztValue}>{totals.prod.toFixed(1)}<span className="unit">kWh/d</span></span>
          </div>
          <div className={styles.zt}><span className={styles.ztLabel}>Batteri</span>
            <span className={styles.ztValue}>{totals.battery.toFixed(0)}<span className="unit">kWh</span></span>
          </div>
        </div>
      </div>
      <div
        className={`${styles.dropArea} ${items.length === 0 ? styles.dropAreaEmpty : ""} ${dragOver ? styles.dropAreaDragOver : ""}`}
        data-empty="Dra solpaneler, vindkraft, ved­kaminer eller batterier hit"
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setDragOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false); }}
        onDrop={(e) => {
          e.preventDefault(); setDragOver(false);
          try {
            const data = JSON.parse(e.dataTransfer.getData("text/plain"));
            if (data.moveUid) return;
            if (!data.cat || !["sources","batteries"].includes(data.cat)) return;
            onAddItem(data.cat, data.catId, "productionZone");
          } catch { /* */ }
        }}
      >
        {items.map(it => (
          <WsItem key={it.uid} item={it} catalog={catalog} month={month}
            maxV={maxV}
            onRemove={onRemove} onToggleEnabled={onToggleEnabled}
            onClick={() => {
              const cat = catalog.sources.find(s => s.id === it.catId);
              if (cat?.configurable) onOpenConfig(it.uid);
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Consumption zone with rooms
// ─────────────────────────────────────────────────────────────

function ConsumptionZone({
  items, catalog, month, rooms, onAddItem, onRemove, onToggleEnabled, onMoveItem,
  onToggleRoom, onEditRoom, onDeleteRoom, onAddRoom, onOpenConfig,
}: {
  items: Item[]; catalog: Catalog; month: number; rooms: Room[];
  onAddItem: (cat: ItemCategory, catId: string, zone: "consumptionZone", roomId?: string) => void;
  onRemove: (uid: number) => void;
  onToggleEnabled: (uid: number) => void;
  onMoveItem: (uid: number, roomId: string) => void;
  onToggleRoom: (id: string) => void;
  onEditRoom: (id: string) => void;
  onDeleteRoom: (id: string) => void;
  onAddRoom: () => void;
  onOpenConfig: (uid: number) => void;
}) {
  const [zoneDragOver, setZoneDragOver] = useState(false);

  const cons = useMemo(() => {
    let total = 0;
    items.forEach(it => { total += itemDailyConsumption(it, catalog, month); });
    return total;
  }, [items, catalog, month]);

  const maxV = useMemo(() => {
    let m = 1;
    items.forEach(it => {
      const v = itemDailyConsumption({ ...it, enabled: true }, catalog, month);
      if (v > m) m = v;
    });
    return m;
  }, [items, catalog, month]);

  const totalSize = rooms.reduce((s, r) => s + (r.size || 0), 0);
  const sizedCount = rooms.filter(r => r.size).length;

  return (
    <div className={`${styles.zone} ${styles.zoneConsumption}`}>
      <div className={styles.zoneHeader}>
        <h2>Förbrukning</h2>
        <div className={styles.zhSub}>Dra hit apparater och funktioner →</div>
        <div className={styles.zoneTotals}>
          <div className={styles.zt}><span className={styles.ztLabel}>Totalt</span>
            <span className={styles.ztValue}>{cons.toFixed(1)}<span className="unit">kWh/d</span></span>
          </div>
          <div className={styles.zt}><span className={styles.ztLabel}>Antal poster</span>
            <span className={styles.ztValue}>{items.length}<span className="unit">st</span></span>
          </div>
        </div>
      </div>
      <div
        className={`${styles.dropArea} ${zoneDragOver ? styles.dropAreaDragOver : ""}`}
        onDragOver={(e) => {
          e.preventDefault(); e.dataTransfer.dropEffect = "copy";
          if (!(e.target as HTMLElement).closest(`.${styles.roomDrop}`)) setZoneDragOver(true);
        }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setZoneDragOver(false); }}
        onDrop={(e) => {
          if ((e.target as HTMLElement).closest(`.${styles.roomDrop}`)) return;
          e.preventDefault(); setZoneDragOver(false);
          try {
            const data = JSON.parse(e.dataTransfer.getData("text/plain"));
            if (data.moveUid) return;
            if (data.cat !== "loads") return;
            onAddItem("loads", data.catId, "consumptionZone");
          } catch { /* */ }
        }}
      >
        {rooms.map(room => (
          <RoomBlock key={room.id} room={room} items={items} catalog={catalog} month={month}
            maxV={maxV}
            onToggleRoom={() => onToggleRoom(room.id)}
            onEdit={() => onEditRoom(room.id)}
            onDelete={() => onDeleteRoom(room.id)}
            onDropItem={(data) => {
              if (data.moveUid) onMoveItem(data.moveUid, room.id);
              else if (data.cat === "loads" && data.catId) onAddItem("loads", data.catId, "consumptionZone", room.id);
            }}
            onRemoveItem={onRemove}
            onToggleEnabled={onToggleEnabled}
            onOpenConfig={onOpenConfig}
          />
        ))}
        <button className={styles.addRoomBtn} onClick={onAddRoom}>+ Lägg till rum</button>
        {totalSize > 0 && (
          <div className={styles.houseTotal}>
            <span>Summerad hushållsyta ({sizedCount} av {rooms.length} rum angivna)</span>
            <strong>{totalSize} m²</strong>
          </div>
        )}
      </div>
    </div>
  );
}

function RoomBlock({
  room, items, catalog, month, maxV,
  onToggleRoom, onEdit, onDelete, onDropItem, onRemoveItem, onToggleEnabled, onOpenConfig,
}: {
  room: Room; items: Item[]; catalog: Catalog; month: number; maxV: number;
  onToggleRoom: () => void; onEdit: () => void; onDelete: () => void;
  onDropItem: (data: { moveUid?: number; cat?: string; catId?: string }) => void;
  onRemoveItem: (uid: number) => void;
  onToggleEnabled: (uid: number) => void;
  onOpenConfig: (uid: number) => void;
}) {
  const [over, setOver] = useState(false);
  const roomLoads = items.filter(i => i.roomId === room.id);
  const roomKwh = roomLoads.reduce((s, it) => s + itemDailyConsumption(it, catalog, month), 0);

  return (
    <div className={`${styles.room} ${room.open ? styles.roomOpen : styles.roomClosed}`}>
      <div className={styles.roomHead} onClick={(e) => {
        if ((e.target as HTMLElement).closest(`.${styles.roomActions}`)) return;
        onToggleRoom();
      }}>
        <span className={styles.chev}>▸</span>
        <span className={styles.roomName}>{room.name}</span>
        <span className={styles.roomStats}>
          {room.size && <span className={styles.roomSize}>{room.size} m²</span>}
          {roomLoads.length} st · <strong>{roomKwh.toFixed(1)} kWh/d</strong>
        </span>
        <div className={styles.roomActions}>
          <button className={styles.roomBtn} onClick={(e) => { e.stopPropagation(); onEdit(); }} title="Redigera">✎</button>
          <button className={`${styles.roomBtn} ${styles.roomBtnDelete}`} onClick={(e) => { e.stopPropagation(); onDelete(); }} title="Ta bort">×</button>
        </div>
      </div>
      <div
        className={`${styles.roomDrop} ${roomLoads.length === 0 && room.open ? styles.roomDropEmpty : ""} ${over ? styles.dragOver : ""}`}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
        onDrop={(e) => {
          e.preventDefault(); e.stopPropagation(); setOver(false);
          try {
            const data = JSON.parse(e.dataTransfer.getData("text/plain"));
            onDropItem(data);
          } catch { /* */ }
        }}
      >
        {room.open && roomLoads.map(it => (
          <WsItem key={it.uid} item={it} catalog={catalog} month={month} maxV={maxV}
            onRemove={onRemoveItem} onToggleEnabled={onToggleEnabled}
            onClick={() => {
              const cat = catalog.loads.find(l => l.id === it.catId);
              if (cat?.configurable) onOpenConfig(it.uid);
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Catalog (middle column)
// ─────────────────────────────────────────────────────────────

function Catalog({
  catalog, openGroups, onToggleGroup, onAddCustomLoad, onAddCustomSource,
}: {
  catalog: Catalog;
  openGroups: Set<string>;
  onToggleGroup: (g: string) => void;
  onAddCustomLoad: () => void;
  onAddCustomSource: () => void;
}) {
  return (
    <aside className={styles.catalog}>
      <div className={styles.catalogHead}>
        <h2>Katalog</h2>
        <div className={styles.chSub}>← dra åt vänster för produktion · dra åt höger för förbrukning →</div>
      </div>

      {SECTION_ORDER.map((section, sidx) => {
        const list = catalog[section.key];
        return (
          <div key={section.key}>
            <div className={`${styles.catSectionHead} ${sidx === 0 ? styles.catSectionHeadFirst : ""}`}>
              {section.title}
              <span className={styles.arrow}>
                {section.key === "loads" ? "dra →" : "dra ←"}
              </span>
            </div>
            {GROUP_ORDER[section.key].map(groupName => {
              const groupItems = (list as Array<{ group: string; id: string }>)
                .filter(i => i.group === groupName);
              if (groupItems.length === 0) return null;
              const isOpen = openGroups.has(groupName);
              return (
                <div key={groupName} className={`${styles.catGroup} ${isOpen ? styles.catGroupOpen : ""}`}>
                  <div className={styles.catGroupHead} onClick={() => onToggleGroup(groupName)}>
                    <span className={styles.chev}>▸</span>
                    <span>{groupName}</span>
                    <span className={styles.count}>{groupItems.length}</span>
                  </div>
                  <div className={styles.catGroupItems}>
                    {groupItems.map(i => (
                      <CatalogItem key={i.id} section={section.key} item={i as never} />
                    ))}
                  </div>
                </div>
              );
            })}
            {(section.key === "sources" || section.key === "loads") && (
              <button className={styles.addCustomBtn}
                onClick={section.key === "sources" ? onAddCustomSource : onAddCustomLoad}>
                {section.key === "sources" ? "+ Lägg till egen energikälla" : "+ Lägg till egen apparat"}
              </button>
            )}
          </div>
        );
      })}
    </aside>
  );
}

function CatalogItem({ section, item }: {
  section: ItemCategory;
  item: { id: string; name: string; icon: string; shortSpec?: string; cost?: number; costPerM2?: number; kind?: string };
}) {
  const badge = section === "sources"
    ? (item.kind === "wood-heat" || item.kind === "solar-thermal"
        ? styles.catItemHeating : styles.catItemSource)
    : section === "batteries" ? styles.catItemBattery : styles.catItemLoad;

  const costText = item.cost != null ? `${(item.cost / 1000).toFixed(0)}k kr`
    : item.costPerM2 ? `~${item.costPerM2}/m²`
    : "";

  return (
    <div className={`${styles.catItem} ${badge}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", JSON.stringify({ catId: item.id, cat: section }));
        e.dataTransfer.effectAllowed = "copy";
      }}>
      <div className={styles.ciIcon}>{item.icon}</div>
      <div className={styles.ciMain}>
        <div className={styles.ciName}>{item.name}</div>
        <div className={styles.ciSpec}>{item.shortSpec || ""}</div>
      </div>
      <div className={styles.ciCost}>{costText}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Workspace item
// ─────────────────────────────────────────────────────────────

function WsItem({
  item, catalog, month, maxV, onRemove, onToggleEnabled, onClick,
}: {
  item: Item; catalog: Catalog; month: number; maxV: number;
  onRemove: (uid: number) => void;
  onToggleEnabled: (uid: number) => void;
  onClick?: () => void;
}) {
  const catList = catalog[item.cat] as Array<{
    id: string; icon: string; name: string; configurable?: boolean;
    defaults?: Record<string, string | number>;
    shortSpec?: string;
    kind?: string;
    peak?: number; cost?: number; capacity?: number; thermalStore?: number;
    cfgKind?: string; powerEach?: number; hoursPerDay?: number; unitName?: string;
  }>;
  const cat = catList.find(c => c.id === item.catId);
  if (!cat) return null;

  let val = 0, displayVal = 0, specText = "", type = "", unit = "/d";

  if (item.cat === "sources") {
    const elec = itemElectricProduction(item, catalog, month);
    const heat = itemHeatOutput(item, catalog, month);
    if (cat.kind === "wood-heat" || cat.kind === "solar-thermal") {
      val = heat; displayVal = heat;
      type = styles.wsHeating;
      specText = (cat.shortSpec || "") + " · värme";
    } else {
      val = elec; displayVal = elec;
      type = styles.wsSource;
      if (cat.configurable && cat.kind === "solar") {
        const c = item.config || cat.defaults;
        specText = `${c?.area} m² · ${c?.orientation} · ${c?.tilt}°`;
      } else if (cat.configurable && cat.kind === "wind") {
        const c = item.config || cat.defaults;
        specText = `Vindläge: ${c?.wind}`;
      } else {
        specText = cat.shortSpec || "";
      }
      if (cat.kind === "fuel") type = styles.wsFuel;
    }
  } else if (item.cat === "batteries") {
    val = (cat.capacity || cat.thermalStore || 0);
    displayVal = val;
    type = styles.wsBattery;
    specText = cat.shortSpec || "";
    unit = cat.thermalStore ? " termisk" : " lagring";
  } else if (item.cat === "loads") {
    val = itemDailyConsumption({ ...item, enabled: true }, catalog, month);
    displayVal = val;
    type = styles.wsLoad;
    if (cat.configurable && cat.cfgKind === "quantity") {
      const c = (item.config || cat.defaults) as { quantity?: number };
      specText = `${c?.quantity ?? 1} ${cat.unitName || "st"} · ${cat.powerEach} W × ${cat.hoursPerDay} h`;
    } else {
      specText = cat.shortSpec || "";
    }
  }

  const ratio = Math.min(1, val / maxV);
  const minArea = 6000, maxArea = 54000;
  const area = minArea + (maxArea - minArea) * ratio;
  const aspectRatio = 1.5;
  const h = Math.round(Math.sqrt(area / aspectRatio));
  const w = Math.round(h * aspectRatio);

  const disabled = item.enabled === false;
  const small = area < 11000;
  const offSeason = item.cat === "sources" && val < 0.005 && cat.kind !== "fuel";

  const classNames = [
    styles.wsItem, type,
    small ? styles.wsSmall : "",
    disabled ? styles.wsDisabled : "",
    offSeason ? styles.wsOffSeason : "",
    cat.configurable ? styles.wsConfigurable : "",
  ].filter(Boolean).join(" ");

  const valFormat = displayVal < 10 ? displayVal.toFixed(2) : displayVal.toFixed(1);

  return (
    <div className={classNames}
      style={{ width: w + "px", height: h + "px" }}
      draggable={item.cat === "loads"}
      onDragStart={(e) => {
        if (item.cat !== "loads") return;
        e.dataTransfer.setData("text/plain", JSON.stringify({ moveUid: item.uid }));
        e.dataTransfer.effectAllowed = "move";
        (e.currentTarget as HTMLElement).style.opacity = "0.4";
      }}
      onDragEnd={(e) => { (e.currentTarget as HTMLElement).style.opacity = ""; }}
      onClick={onClick}
    >
      <div className={styles.wiControls}>
        {(item.cat === "loads" || item.cat === "sources") && (
          <button className={`${styles.wiBtn} ${styles.wiBtnToggle}`}
            onClick={(e) => { e.stopPropagation(); onToggleEnabled(item.uid); }}
            title={disabled ? "Aktivera" : "Släck"}>⏻</button>
        )}
        {cat.configurable && (
          <button className={styles.wiBtn}
            onClick={(e) => { e.stopPropagation(); onClick?.(); }}
            title="Anpassa">⚙</button>
        )}
        <button className={`${styles.wiBtn} ${styles.wiBtnRemove}`}
          onClick={(e) => { e.stopPropagation(); onRemove(item.uid); }}
          title="Ta bort">×</button>
      </div>
      <div className={styles.wiHead}>
        <div className={styles.wiName}>{cat.icon} {cat.name}</div>
      </div>
      <div className={styles.wiKwh}>{valFormat}<span className="unit">kWh{unit}</span></div>
      <div className={styles.wiSpec}>{specText}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Tip
// ─────────────────────────────────────────────────────────────

function Tip({
  items, catalog, totals: t, month,
}: {
  items: Item[]; catalog: Catalog;
  totals: ReturnType<typeof totals>;
  month: number;
}) {
  if (items.length < 2) return null;
  const isWinter = month <= 1 || month >= 10;
  const hasHeat = items.some(i => { const c = catalog.loads.find(l => l.id === i.catId); return c?.profile === "heat"; });
  const hasBattery = t.battery > 0;
  const hasSolar = items.some(i => { const c = catalog.sources.find(s => s.id === i.catId); return c?.kind === "solar" || c?.kind === "solar-fixed"; });
  const hasWind = items.some(i => { const c = catalog.sources.find(s => s.id === i.catId); return c?.kind === "wind"; });
  const hasWood = items.some(i => { const c = catalog.sources.find(s => s.id === i.catId); return c?.kind === "wood-heat" || c?.kind === "wood-teg"; });

  let text: React.ReactNode | null = null;
  if (isWinter && hasHeat && hasSolar && !hasWind && !hasWood) {
    text = <>Värmepumpen är din tyngsta post vintertid — samtidigt som solen är som lägst.
      Komplettera med <strong>vindkraft</strong> (peakar tvärtom på vintern) eller <strong>vedeldning</strong>.</>;
  } else if (hasSolar && !hasBattery) {
    text = <>Du har solceller men inget batteri — överskottet dagtid försvinner och kvällen blir utan ström.
      <strong> Lägg till ett batteri</strong>.</>;
  } else if (hasBattery && t.cons > 0 && (t.battery / t.cons) < 0.8) {
    text = <>Batteriet är litet i förhållande till förbrukningen — mindre än ett dygns autonomi.
      Vid strömavbrott räcker det inte natten ut.</>;
  }

  if (!text) return null;
  return <div className={styles.tip}><strong>Tips:</strong> {text}</div>;
}
