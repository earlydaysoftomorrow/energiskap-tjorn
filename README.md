# Energiskap Tjörn

Publik sajt och PWA för föreningen Energiskap Tjörn. Next.js 16 App Router
+ Supabase + Tailwind + @dnd-kit. Delar Supabase-instansen `kooperativen` med
andra kooperativ-sajter via PostgreSQL-scheman (`energiskap_tjorn`).

## Vad finns just nu

**Innehåll**
- `/` — hemsida med redigerbar hero, egna block, och konfigurerbara sektioner
  (flöde, projekt, aktiviteter, grupper)
- `/tjorn/[slug]` — valfri CMS-sida med egen hero, block, nav-styrning
- `/tjorn/projekt` + `/[slug]` — masonry **eller** kompakt kvadratisk vy
- `/tjorn/grupper` + `/[slug]` — lista + "Starta ny grupp"-flow
- `/tjorn/aktiviteter` + `/[slug]` — kalender med period, detaljsidor
- `/admin` + `/admin/ny-sida`
- `/login`

**Admin-funktioner**
- **Toppmeny byggs automatiskt** från sidor med `in_nav = true` i databasen.
  Varje sida har en toggle "Visas i toppmeny" + sorteringsnummer.
- **Verktyg-dropdown på desktop** — hover öppnar, invisible bridge och 220 ms
  stängningstimeout gör att muspekaren hinner in.
- **Aktiv-markering** på nav baserat på rutt.
- **Hero-inställningar per sida** (hem, projekt, grupper, aktiviteter, CMS-sidor):
  - Hero-höjd (slider)
  - Rubrik på bilden eller under
  - Mjuk övergång i botten
  - Overlay: färg, styrka, gradient
  - Innehållsruta: 9-grid-placering, bredd, rundning, ram, opacitet, färger
- **Textfärg** på alla rubriker och brödtext via flytande toolbar vid fokus
- **Block-editor** med sju block­typer: rubrik, text, bild, bildgalleri,
  faktaruta, knapp, **kolumner** (2 eller 3 kolumner)
- **Drag-n-drop** för att omordna block på en sida (och sektioner på hemmet)
- **Kolumn-block** — placera block till vänster, mitten, höger
- **Visibility** på sidor, projekt, grupper, aktiviteter, inlägg:
  - Synlig / Dold / Arkiverad
  - Radera permanent
  - Duplicera (kopia med `-kopia-<hash>`, visibility=hidden)
- **Period på aktiviteter** — både start och slut (datetime-local)
- **Startsidans sektioner** — admin konfigurerar:
  - Vilka sektioner som visas
  - Rubrik per sektion
  - Antal poster per sektion
  - Ordning (drag-n-drop)
  - Lägg till / ta bort

## Migreringar

Kör i ordning i Supabase SQL Editor:

1. `0001_init_common.sql`
2. `0002_init_energiskap_tjorn.sql`
3. `0003_projects_groups_activities.sql`
4. `0004_storage.sql`
5. `0005_hero_styling_and_rich_blocks.sql`
6. `0006_navigation_status_columns_home.sql`

Efter 0002: **Settings › Data API › Exposed schemas** → `common, energiskap_tjorn`.

## Första admin

```sql
update energiskap_tjorn.profiles set role = 'admin' where id = '<din uuid>';
```

## Lokal utveckling

```sh
cp .env.example .env.local
# Fyll i NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Beroenden tillagda i Steg 4

- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` — drag-n-drop

## Kommer i Steg 5

- ActivityPub (följ, utgående posts, inbox, WebFinger)
- Användarhantering-UI för admin (rolländringar utan SQL)
- Verktygen: Beredskapsanalys, Energikarta, Butik
- Realtid-uppdatering av flödet
- Push notifications
