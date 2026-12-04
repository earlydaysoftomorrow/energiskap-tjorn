"use client";

import { useState } from "react";

const PRESETS = [
  "#142028", // ink
  "#1E5B7A", // sea
  "#2F7A62", // forest
  "#E8A33D", // sun
  "#C76A3F", // terra
  "#5A6B74", // muted
  "#F5EEE0", // cream
  "#FFFFFF",
];

interface Props {
  value: string | undefined;
  onChange: (hex: string | undefined) => void;
  label?: string;
  allowClear?: boolean;
}

export function ColorPicker({ value, onChange, label = "Färg", allowClear = true }: Props) {
  const [custom, setCustom] = useState(value ?? "#142028");
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[11px] font-semibold text-skin-ink">{label}</span>
      <div className="flex gap-1">
        {PRESETS.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            aria-label={`Välj ${hex}`}
            aria-pressed={value?.toLowerCase() === hex.toLowerCase()}
            className={`w-6 h-6 rounded-full border-2 ${
              value?.toLowerCase() === hex.toLowerCase()
                ? "border-skin-ink"
                : "border-skin-border"
            }`}
            style={{ background: hex }}
          />
        ))}
      </div>
      <label className="flex items-center gap-1 text-[11px] text-skin-muted">
        <input
          type="color"
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            onChange(e.target.value);
          }}
          className="w-6 h-6 rounded cursor-pointer border border-skin-border"
        />
        egen
      </label>
      {allowClear && value !== undefined && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="text-[11px] text-skin-muted underline underline-offset-2"
        >
          rensa
        </button>
      )}
    </div>
  );
}
