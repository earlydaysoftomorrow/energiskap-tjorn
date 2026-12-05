# Energiskap Tjörn

Publik sajt och PWA för föreningen Energiskap Tjörn. Next.js 16 App Router +
Supabase + Tailwind + @dnd-kit. Delar Supabase-instansen `kooperativen` med
andra kooperativ-sajter via PostgreSQL-scheman (`energiskap_tjorn`).

## Vad finns just nu

**Innehåll**
- `/` — hemsida med redigerbar hero, egna block, konfigurerbara sektioner
- `/tjorn/[slug]` — valfri CMS-sida
- `/tjorn/projekt` + `/[slug]` — projektlista (bred/kompakt) + detaljsidor
- `/tjorn/grupper` + `/[slug]` — lista med "Starta ny grupp"-flow + detaljsidor
- `/tjorn/aktiviteter` + `/[slug]` — kalender (med period) + detaljsidor
- `/admin` + `/admin/ny-sida` + `/admin/installningar`
- `/login`
- `/api/activities/[slug]/ics` — kalender­fil (Apple/Outlook)

**Sajtinställningar (`/admin/installningar`)**
- Sajtens namn (för meta + footer)
- Rubrik i toppmenyn (visas bredvid loggan)
- Egen logga (PNG/SVG, ersätter default-SVG)
- Standardbakgrund för sajten

**Sidfot på alla sidor**
- Inline-redigerbar via vanlig block-editor (text, bild, dokument, instagram …)
- Sparas i `site_settings.footer_blocks`

**Per-sida layout (`PageLayoutSettings` admin-pill)**
- Innehållsbredd: **Smal / Bred / Full**
- Bakgrundsfärg (eller sajtens standard)

**Nya block-typer**
- **Dokument** — admin laddar upp PDF/DOC/XLSX, varje dokument listas med
  typetikett + öppna-knapp
- **Instagram** — profilkort + upp till 6 embeddade inlägg via officiell
  `/embed`-iframe

**Aktiviteter**
- Både start- och sluttid (period)
- **Utvalda bilder** — bildstrip under rubriken, separat från hero
- "Lägg till i kalender"-knapp: Google Calendar + .ics för Apple/Outlook

**Hero-inställningar**
- Byt bild-knappen flyttad under toppnaven (z-40, top-24/28)
- Hero-höjd, rubrikplacering (på/under bild), mjuk botten
- Overlay (färg, styrka, gradient), innehållsruta (position/färg/opacitet)

## Migreringar

Kör i ordning i Supabase SQL Editor:

1. `0001_init_common.sql`
2. `0002_init_energiskap_tjorn.sql`
3. `0003_projects_groups_activities.sql`
4. `0004_storage.sql`
5. `0005_hero_styling_and_rich_blocks.sql`
6. `0006_navigation_status_columns_home.sql`
7. `0007_site_settings_layout_blocks.sql`

## Admin

```sql
update energiskap_tjorn.profiles set role = 'admin' where id = '<din uuid>';
```

## Dokumentuppladdning

Dokument lagras i samma bucket `energiskap-tjorn` under prefix `<sida>/dokument/`.
Publik läs, admin skriv — RLS är satt i migration 0004.

## Instagram-blocket

Vi använder Instagrams officiella embed-iframe (`<url>/embed`). Inget API-konto
behövs. Begränsningar:
- Besökaren måste kunna nå instagram.com (uBlock Origin m.fl. kan blockera)
- Posten måste vara offentlig
- En embed per inlägg; inget "live-flöde" från en profil

## Lokal utveckling

```sh
cp .env.example .env.local
# Fyll i NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Kommer i Steg 6

- Verktyget **Tjörns energikarta** (Fas 1): MapLibre + Lantmäteri-tiles +
  Vindbrukskollen-import + sifferruta med Tjörns elstatistik
- Användarhantering-UI för admin (rolländringar utan SQL)
- ActivityPub (följ, utgående posts, inbox, WebFinger)
