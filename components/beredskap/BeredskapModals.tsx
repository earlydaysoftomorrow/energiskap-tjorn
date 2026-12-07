"use client";

import { useEffect, useRef, useState } from "react";
import {
  CUSTOM_LOAD_GROUPS, CUSTOM_SOURCE_KINDS, MONTHS, ORI_FACTOR,
  WIND_QUALITY, tiltFactor, SOLAR_FACTOR,
} from "./catalog";
import { solarYield, windYield, itemDailyConsumption } from "./calc";
import type {
  Catalog, CatalogLoad, CatalogSource, Item, Room,
} from "./types";
import styles from "./beredskap.module.css";

interface ModalBaseProps {
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

function Modal({ onClose, wide, children }: ModalBaseProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.modalBackdrop} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`${styles.modal} ${wide ? styles.modalWide : ""}`}>{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Solar config
// ─────────────────────────────────────────────────────────────

interface SolarConfigProps {
  item: Item;
  cat: CatalogSource;
  month: number;
  onSave: (config: { area: number; orientation: string; tilt: number }) => void;
  onClose: () => void;
}

export function SolarConfigModal({ item, cat, month, onSave, onClose }: SolarConfigProps) {
  const defaults = (item.config || cat.defaults) as { area: number; orientation: string; tilt: number };
  const [area, setArea] = useState<number>(Number(defaults.area) || 10);
  const [orientation, setOrientation] = useState<string>(String(defaults.orientation) || "S");
  const [tilt, setTilt] = useState<number>(Number(defaults.tilt) || 30);

  const prodPerDay = solarYield(area, orientation, tilt, month);
  const prodYear = Math.round(area * ORI_FACTOR[orientation] * tiltFactor(tilt) * 365 * 0.504);
  const peakKW = (area * 0.2).toFixed(1);
  const cost = Math.round(area * (cat.costPerM2 || 3200));

  const compass: Array<{ pos: string; label: string }> = [
    { pos: "NV", label: "NV" }, { pos: "N",  label: "N" },  { pos: "NÖ", label: "NÖ" },
    { pos: "V",  label: "V" },  { pos: "C",  label: orientation }, { pos: "Ö",  label: "Ö" },
    { pos: "SV", label: "SV" }, { pos: "S",  label: "S" },  { pos: "SÖ", label: "SÖ" },
  ];

  return (
    <Modal onClose={onClose}>
      <h3>{cat.icon} {cat.name}</h3>
      <p className={styles.modalSub}>Anpassa panelens placering. Beräkningen utgår från Tjörn (~58° N).</p>

      <div className={styles.modalField}>
        <label>Yta <span className={styles.mfValue}>{area} m²</span></label>
        <input type="range" min={1} max={50} step={1} value={area}
          onChange={(e) => setArea(+e.target.value)} />
      </div>

      <div className={styles.modalField}>
        <label>Riktning <span className={styles.mfValue}>{orientation}</span></label>
        <div className={styles.compass}>
          {compass.map(c => c.pos === "C" ? (
            <div key="c" className={styles.cctr}>{c.label}</div>
          ) : (
            <button key={c.pos}
              className={`${styles.pill} ${orientation === c.pos ? styles.pillActive : ""}`}
              onClick={() => setOrientation(c.pos)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.modalField}>
        <label>Taklutning <span className={styles.mfValue}>{tilt}°</span></label>
        <input type="range" min={0} max={90} step={5} value={tilt}
          onChange={(e) => setTilt(+e.target.value)} />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10.5px", color: "var(--b-muted)", marginTop: 4 }}>
          <span>Platt tak</span><span>Optimalt ~40°</span><span>Fasad</span>
        </div>
      </div>

      <div className={styles.mOutput}>
        <div>
          <div className={styles.moLabel}>I {MONTHS[month].toLowerCase()}</div>
          <div className={styles.moValue}>{prodPerDay.toFixed(1)}<span className="unit">kWh/d</span></div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className={styles.moLabel}>Peak / År / Investering</div>
          <div style={{ fontSize: 13, color: "var(--b-ink-soft)" }}>
            {peakKW} kW · ~{prodYear} kWh/år · {cost.toLocaleString("sv-SE")} kr
          </div>
        </div>
      </div>

      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={() => onSave({ area, orientation, tilt })}>Klar</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Wind config
// ─────────────────────────────────────────────────────────────

interface WindConfigProps {
  item: Item;
  cat: CatalogSource;
  month: number;
  onSave: (config: { wind: string }) => void;
  onClose: () => void;
}

export function WindConfigModal({ item, cat, month, onSave, onClose }: WindConfigProps) {
  const defaults = (item.config || cat.defaults) as { wind: string };
  const [wind, setWind] = useState(String(defaults.wind) || "medel");
  const prod = windYield(cat.nominal || 0, wind, month);

  return (
    <Modal onClose={onClose}>
      <h3>{cat.icon} {cat.name}</h3>
      <p className={styles.modalSub}>Vindläget avgör hur mycket verket faktiskt producerar. Kust och öppna ytor är bäst.</p>

      <div className={styles.modalField}>
        <label>Vindläge <span className={styles.mfValue}>{wind}</span></label>
        <div className={styles.modalPills}>
          {[
            { v: "dåligt",  d: "tätort, lä" },
            { v: "medel",   d: "lantligt" },
            { v: "bra",     d: "öppet" },
            { v: "utmärkt", d: "kust, höjd" },
          ].map(w => (
            <button key={w.v}
              className={`${styles.pill} ${wind === w.v ? styles.pillActive : ""}`}
              onClick={() => setWind(w.v)}>
              {w.v}<br /><span style={{ fontSize: 10, opacity: .7 }}>{w.d}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.mOutput}>
        <div>
          <div className={styles.moLabel}>I {MONTHS[month].toLowerCase()}</div>
          <div className={styles.moValue}>{prod.toFixed(1)}<span className="unit">kWh/d</span></div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className={styles.moLabel}>Toppeffekt / Faktor</div>
          <div style={{ fontSize: 13, color: "var(--b-ink-soft)" }}>
            {cat.peak} W · ×{WIND_QUALITY[wind].toFixed(2)}
          </div>
        </div>
      </div>

      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={() => onSave({ wind })}>Klar</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Load quantity config
// ─────────────────────────────────────────────────────────────

interface LoadConfigProps {
  item: Item;
  cat: CatalogLoad;
  catalog: Catalog;
  month: number;
  onSave: (config: { quantity: number }) => void;
  onClose: () => void;
}

export function LoadConfigModal({ item, cat, catalog, month, onSave, onClose }: LoadConfigProps) {
  const defaults = (item.config || cat.defaults) as { quantity: number };
  const [quantity, setQuantity] = useState<number>(Number(defaults.quantity) || 1);
  const unitSingular = cat.unitName === "lampor" ? "lampa"
    : cat.unitName === "radiatorer" ? "radiator" : "enhet";
  const daily = itemDailyConsumption({ ...item, config: { quantity }, enabled: true }, catalog, month);

  return (
    <Modal onClose={onClose}>
      <h3>{cat.icon} {cat.name}</h3>
      <p className={styles.modalSub}>
        Sätt antal {cat.unitName || "enheter"} — varje {unitSingular} drar {cat.powerEach} W i {cat.hoursPerDay} h/dygn.
      </p>

      <div className={styles.modalField}>
        <label>Antal {cat.unitName || "enheter"} <span className={styles.mfValue}>{quantity} st</span></label>
        <input type="range" min={1} max={50} step={1} value={quantity}
          onChange={(e) => setQuantity(+e.target.value)} />
      </div>

      <div className={styles.mOutput}>
        <div>
          <div className={styles.moLabel}>I {MONTHS[month].toLowerCase()}</div>
          <div className={styles.moValue} style={{ color: "var(--b-cons-dark)" }}>
            {daily.toFixed(2)}<span className="unit">kWh/d</span>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className={styles.moLabel}>Total effekt</div>
          <div style={{ fontSize: 13, color: "var(--b-ink-soft)" }}>
            {quantity * (cat.powerEach || 0)} W × {cat.hoursPerDay} h
          </div>
        </div>
      </div>

      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={() => onSave({ quantity })}>Klar</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Custom load
// ─────────────────────────────────────────────────────────────

interface CustomLoadProps {
  onSave: (item: CatalogLoad) => void;
  onClose: () => void;
  nextUid: number;
}

export function CustomLoadModal({ onSave, onClose, nextUid }: CustomLoadProps) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Egna");
  const [power, setPower] = useState(1000);
  const [hours, setHours] = useState(1);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTimeout(() => nameRef.current?.focus(), 30); }, []);

  const daily = (power * hours) / 1000;

  return (
    <Modal onClose={onClose} wide>
      <h3>Egen apparat</h3>
      <p className={styles.modalSub}>
        Lägg till en egen post i katalogen. Den dyker upp under vald kategori och kan dras in i rum som vanligt.
      </p>

      <div className={styles.modalField}>
        <label>Namn</label>
        <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)}
          placeholder="t.ex. Robotgräsklippare, Vattenfilter" />
      </div>

      <div className={styles.modalField}>
        <label>Kategori</label>
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          {CUSTOM_LOAD_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      <div className={`${styles.modalField} ${styles.row}`}>
        <div>
          <label>Effekt <span className={styles.mfValue}>{power} W</span></label>
          <input type="range" min={5} max={5000} step={5} value={power}
            onChange={(e) => setPower(+e.target.value)} />
        </div>
        <div>
          <label>Tid per dygn <span className={styles.mfValue}>{hours.toFixed(1)} h</span></label>
          <input type="range" min={0.1} max={24} step={0.1} value={hours}
            onChange={(e) => setHours(+e.target.value)} />
        </div>
      </div>

      <div className={styles.mOutput}>
        <div>
          <div className={styles.moLabel}>Dagsförbrukning</div>
          <div className={styles.moValue} style={{ color: "var(--b-cons-dark)" }}>
            {daily.toFixed(2)}<span className="unit">kWh/d</span>
          </div>
        </div>
      </div>

      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={() => {
          const n = name.trim();
          if (!n) { nameRef.current?.focus(); return; }
          onSave({
            id: `custom_load_${nextUid}`,
            group, icon: "⚡", name: n, custom: true,
            power, hours, daily,
            profile: "peak", peakHours: [7, 8, 12, 18, 19, 20],
            shortSpec: `${power} W × ${hours} h`,
          });
        }}>Lägg till i katalogen</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Custom source
// ─────────────────────────────────────────────────────────────

interface CustomSourceProps {
  onSave: (item: CatalogSource) => void;
  onClose: () => void;
  nextUid: number;
}

export function CustomSourceModal({ onSave, onClose, nextUid }: CustomSourceProps) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"solar" | "wind" | "hydro">("solar");
  const [peak, setPeak] = useState(500);
  const [nominal, setNominal] = useState(2);
  const [costStr, setCostStr] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTimeout(() => nameRef.current?.focus(), 30); }, []);

  const icon = kind === "solar" ? "☀" : kind === "wind" ? "🌬" : "⚡";

  return (
    <Modal onClose={onClose} wide>
      <h3>Egen energikälla</h3>
      <p className={styles.modalSub}>
        Lägg till en egen el- eller värmekälla i katalogen. Beräkningen följer vald typ:
        sol/vind fluktuerar över året, konstant är samma dygn efter dygn.
      </p>

      <div className={styles.modalField}>
        <label>Namn</label>
        <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)}
          placeholder="t.ex. Rapsoljegenerator, Spillvärme" />
      </div>

      <div className={styles.modalField}>
        <label>Typ av produktion</label>
        <select value={kind} onChange={(e) => setKind(e.target.value as "solar" | "wind" | "hydro")}>
          {CUSTOM_SOURCE_KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
        </select>
      </div>

      <div className={`${styles.modalField} ${styles.row}`}>
        <div>
          <label>Toppeffekt <span className={styles.mfValue}>{peak} W</span></label>
          <input type="range" min={50} max={10000} step={50} value={peak}
            onChange={(e) => setPeak(+e.target.value)} />
        </div>
        <div>
          <label>Nominell produktion <span className={styles.mfValue}>{nominal.toFixed(1)} kWh/d</span></label>
          <input type="range" min={0.1} max={50} step={0.1} value={nominal}
            onChange={(e) => setNominal(+e.target.value)} />
        </div>
      </div>
      <p className={styles.modalSub} style={{ marginTop: -8, fontSize: 12 }}>
        För sol: dagsproduktion i juni. För vind: årssnitt vid bra läge. För konstant: dygnsproduktion.
      </p>

      <div className={styles.modalField}>
        <label>Investeringskostnad <span className={styles.mfNote}>— valfritt</span></label>
        <input type="text" inputMode="numeric" value={costStr} onChange={(e) => setCostStr(e.target.value)}
          placeholder="kr" />
      </div>

      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={() => {
          const n = name.trim();
          if (!n) { nameRef.current?.focus(); return; }
          const cost = costStr ? parseInt(costStr.replace(/\s/g, ""), 10) || 0 : 0;
          onSave({
            id: `custom_source_${nextUid}`,
            group: "Egna", icon, name: n, custom: true,
            kind, nominal, peak, cost,
            shortSpec: `${peak} W · ${nominal.toFixed(1)} kWh/d nominellt`,
          });
        }}>Lägg till i katalogen</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Room edit
// ─────────────────────────────────────────────────────────────

interface RoomEditProps {
  room?: Room;
  onSave: (name: string, size: number | null) => void;
  onClose: () => void;
}

export function RoomEditModal({ room, onSave, onClose }: RoomEditProps) {
  const [name, setName] = useState(room?.name || "Nytt rum");
  const [sizeStr, setSizeStr] = useState(room?.size ? String(room.size) : "");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTimeout(() => { nameRef.current?.focus(); nameRef.current?.select(); }, 30); }, []);

  const save = () => {
    const n = name.trim();
    if (!n) { nameRef.current?.focus(); return; }
    const size = sizeStr.trim() ? (parseInt(sizeStr, 10) || null) : null;
    onSave(n, size);
  };

  return (
    <Modal onClose={onClose}>
      <h3>{room ? "Redigera rummet" : "Nytt rum"}</h3>
      <div className={styles.modalField} style={{ marginTop: 14 }}>
        <label>Namn</label>
        <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)}
          placeholder="t.ex. Kök, Verkstad, Uthyrning"
          onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
      </div>
      <div className={styles.modalField}>
        <label>Storlek <span className={styles.mfNote}>— valfritt, summeras till husets yta</span></label>
        <input type="text" inputMode="numeric" value={sizeStr} onChange={(e) => setSizeStr(e.target.value)}
          placeholder="m²"
          onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
      </div>
      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button onClick={save}>{room ? "Spara" : "Skapa"}</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Room delete
// ─────────────────────────────────────────────────────────────

interface RoomDeleteProps {
  room: Room;
  itemCount: number;
  otherRoom?: Room;
  canDelete: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function RoomDeleteModal({ room, itemCount, otherRoom, canDelete, onConfirm, onClose }: RoomDeleteProps) {
  if (!canDelete) {
    return (
      <Modal onClose={onClose}>
        <h3>Kan inte radera rummet</h3>
        <p>Det finns bara ett rum, och det innehåller {itemCount} poster. Lägg till ett rum till och flytta posterna först.</p>
        <div className={styles.modalActions}>
          <button onClick={onClose}>OK</button>
        </div>
      </Modal>
    );
  }
  const hasItems = itemCount > 0;
  return (
    <Modal onClose={onClose}>
      <h3>Ta bort &ldquo;{room.name}&rdquo;?</h3>
      <p>
        {hasItems && otherRoom ? (
          <>Rummet innehåller {itemCount} poster. De flyttas till <strong>&ldquo;{otherRoom.name}&rdquo;</strong> och rummet tas bort.</>
        ) : (
          <>Rummet är tomt.</>
        )}
      </p>
      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose}>Avbryt</button>
        <button className="danger" onClick={onConfirm}>
          {hasItems ? "Flytta & radera" : "Radera"}
        </button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Save analysis
// ─────────────────────────────────────────────────────────────

interface SaveProps {
  initialName: string;
  isUpdate: boolean;
  onSave: (name: string) => void;
  onClose: () => void;
  busy: boolean;
  error: string | null;
}

export function SaveAnalysisModal({ initialName, isUpdate, onSave, onClose, busy, error }: SaveProps) {
  const [name, setName] = useState(initialName);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => { nameRef.current?.focus(); nameRef.current?.select(); }, 30); }, []);

  const save = () => {
    const n = name.trim();
    if (!n) { nameRef.current?.focus(); return; }
    onSave(n);
  };

  return (
    <Modal onClose={onClose}>
      <h3>{isUpdate ? "Spara ändringar" : "Spara analys"}</h3>
      <p className={styles.modalSub}>
        {isUpdate
          ? "Uppdatera den sparade analysen. Länken och alla delningar fortsätter fungera."
          : "Döp analysen. Du får en länk att återvända till eller dela med andra."}
      </p>
      <div className={styles.modalField}>
        <label>Namn</label>
        <input ref={nameRef} type="text" value={name} onChange={(e) => setName(e.target.value)}
          placeholder="t.ex. Vårt skolhus 2027"
          onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
      </div>
      {error && <p style={{ color: "var(--b-warn)", fontSize: 13, margin: "0 0 12px" }}>{error}</p>}
      <div className={styles.modalActions}>
        <button className="secondary" onClick={onClose} disabled={busy}>Avbryt</button>
        <button onClick={save} disabled={busy}>
          {busy ? "Sparar…" : (isUpdate ? "Uppdatera" : "Spara")}
        </button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Share
// ─────────────────────────────────────────────────────────────

interface ShareProps {
  url: string;
  isOwner: boolean;
  onClose: () => void;
}

export function ShareModal({ url, isOwner, onClose }: ShareProps) {
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => inputRef.current?.select(), 30); }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <Modal onClose={onClose}>
      <h3>Dela analysen</h3>
      <p className={styles.modalSub}>
        {isOwner
          ? "Den som får länken kan öppna och se analysen. De kan också göra ändringar och spara som en egen kopia utan att röra din."
          : "Den som får länken kan öppna och se analysen."}
      </p>
      <div className={styles.shareUrl}>
        <input ref={inputRef} type="text" readOnly value={url} />
        <button className={styles.copyBtn} onClick={copy}>{copied ? "Kopierat ✓" : "Kopiera"}</button>
      </div>
      <div className={styles.modalActions}>
        <button onClick={onClose}>Klar</button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
// Generic error
// ─────────────────────────────────────────────────────────────

interface ErrorProps {
  title: string;
  message: string;
  onClose: () => void;
}
export function ErrorModal({ title, message, onClose }: ErrorProps) {
  return (
    <Modal onClose={onClose}>
      <h3>{title}</h3>
      <p>{message}</p>
      <div className={styles.modalActions}>
        <button onClick={onClose}>OK</button>
      </div>
    </Modal>
  );
}

// Touch to keep the import of SOLAR_FACTOR (used by solarYield).
void SOLAR_FACTOR;
