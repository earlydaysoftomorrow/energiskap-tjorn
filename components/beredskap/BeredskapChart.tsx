"use client";

import { useEffect, useRef } from "react";
import { DAYLIGHT } from "./catalog";
import { batteryTrace, hourlyProfiles } from "./calc";
import type { Catalog, Item } from "./types";

interface Props {
  items: Item[];
  catalog: Catalog;
  month: number;
}

export function BeredskapChart({ items, catalog, month }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth;
    const cssH = 220;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padL = 42, padR = 16, padT = 14, padB = 28;
    const w = cssW - padL - padR;
    const h = cssH - padT - padB;

    ctx.clearRect(0, 0, cssW, cssH);

    const { prod, cons } = hourlyProfiles(items, catalog, month);
    const { trace, cap } = batteryTrace(items, catalog, month);
    const maxVal = Math.max(0.5, ...prod, ...cons);

    // grid
    ctx.strokeStyle = "#e8e2d4";
    ctx.fillStyle = "#9d9383";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const y = padT + h * (1 - i / 4);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + w, y);
      ctx.stroke();
      ctx.fillText((maxVal * i / 4).toFixed(1) + " kW", padL - 6, y);
    }

    // night shading
    const daylight = DAYLIGHT[month];
    const sunrise = 12 - daylight / 2;
    const sunset = 12 + daylight / 2;
    ctx.fillStyle = "rgba(74, 95, 138, 0.06)";
    if (sunrise > 0) ctx.fillRect(padL, padT, (w * sunrise) / 24, h);
    if (sunset < 24) ctx.fillRect(padL + (w * sunset) / 24, padT, (w * (24 - sunset)) / 24, h);

    // hour labels
    ctx.fillStyle = "#9d9383";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let hh = 0; hh <= 24; hh += 3) {
      const x = padL + (w * hh) / 24;
      ctx.fillText(String(hh).padStart(2, "0"), x, padT + h + 6);
    }

    // production area
    ctx.fillStyle = "rgba(90, 139, 62, 0.22)";
    ctx.strokeStyle = "#5a8b3e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let hh = 0; hh < 24; hh++) {
      const x = padL + (w * (hh + 0.5)) / 24;
      const y = padT + h * (1 - prod[hh] / maxVal);
      if (hh === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.lineTo(padL + (w * 23.5) / 24, padT + h);
    ctx.lineTo(padL + (w * 0.5) / 24, padT + h);
    ctx.closePath();
    ctx.fill();

    // consumption line
    ctx.strokeStyle = "#b8622e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let hh = 0; hh < 24; hh++) {
      const x = padL + (w * (hh + 0.5)) / 24;
      const y = padT + h * (1 - cons[hh] / maxVal);
      if (hh === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // battery trace (dashed)
    if (cap > 0) {
      ctx.strokeStyle = "#3a6ea5";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let hh = 0; hh < 24; hh++) {
        const x = padL + (w * (hh + 0.5)) / 24;
        const frac = trace[hh] / cap;
        const y = padT + h * (1 - frac);
        if (hh === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [items, catalog, month]);

  // Redraw on resize
  useEffect(() => {
    const onResize = () => {
      const c = canvasRef.current;
      if (c) {
        const evt = new Event("redraw");
        c.dispatchEvent(evt);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return <canvas ref={canvasRef} />;
}
