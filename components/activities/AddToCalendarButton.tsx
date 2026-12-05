"use client";

import { useState } from "react";

interface Props {
  slug: string | null;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  description: string;
  lead: string;
}

function toGoogleDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

export function AddToCalendarButton(props: Props) {
  const [open, setOpen] = useState(false);
  const icsUrl = props.slug ? `/api/activities/${props.slug}/ics` : null;

  const end =
    props.endsAt ??
    new Date(new Date(props.startsAt).getTime() + 60 * 60 * 1000).toISOString();

  const details = encodeURIComponent([props.lead, props.description].filter(Boolean).join("\n\n"));
  const text = encodeURIComponent(props.title);
  const loc = encodeURIComponent(props.location ?? "");
  const googleUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${toGoogleDate(props.startsAt)}/${toGoogleDate(end)}&details=${details}&location=${loc}`;

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-4 py-2.5 border-[1.5px] border-skin-ink rounded-full text-[13.5px] font-semibold text-skin-ink"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
          <path d="M3 10h18M8 3v4M16 3v4M12 14v4M10 16h4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
        Lägg till i kalender
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-skin-border rounded-[12px] p-1.5 shadow-xl z-30">
          <a
            href={googleUrl}
            target="_blank"
            rel="noreferrer"
            className="block px-3 py-2 rounded-[8px] hover:bg-skin-cream text-[13px] font-semibold text-skin-ink no-underline"
            onClick={() => setOpen(false)}
          >
            Google Calendar
          </a>
          {icsUrl && (
            <>
              <a
                href={icsUrl}
                className="block px-3 py-2 rounded-[8px] hover:bg-skin-cream text-[13px] font-semibold text-skin-ink no-underline"
                onClick={() => setOpen(false)}
              >
                Apple / Outlook (.ics)
              </a>
              <div className="px-3 pt-1 pb-2 text-[11px] text-skin-muted">
                Laddar ner en .ics-fil som du öppnar i din kalender­app.
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
