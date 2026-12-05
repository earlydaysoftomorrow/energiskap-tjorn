import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Escape text per RFC 5545
function escape(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function fmtDate(iso: string): string {
  // Format: YYYYMMDDTHHMMSSZ (UTC)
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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("activities")
    .select("id, slug, title, description, lead, starts_at, ends_at, location")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return new NextResponse("Not found", { status: 404 });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://energiskap.se";
  const url = `${siteUrl}/tjorn/aktiviteter/${data.slug}`;
  const uid = `${data.id}@energiskap.se`;
  const dtStart = fmtDate(data.starts_at);
  const dtEnd = data.ends_at
    ? fmtDate(data.ends_at)
    : fmtDate(new Date(new Date(data.starts_at).getTime() + 60 * 60 * 1000).toISOString());

  const descParts: string[] = [];
  if (data.lead) descParts.push(data.lead);
  if (data.description) descParts.push(data.description);
  descParts.push(url);
  const description = escape(descParts.join("\n\n"));

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Energiskap Tjörn//Aktiviteter//SV",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${fmtDate(new Date().toISOString())}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escape(data.title)}`,
    data.location ? `LOCATION:${escape(data.location)}` : null,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${data.slug}.ics"`,
    },
  });
}
