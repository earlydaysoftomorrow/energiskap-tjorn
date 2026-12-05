# Energiskap Tjörn

Publik sajt och PWA för föreningen Energiskap Tjörn. Next.js 16 App Router +
Supabase + Tailwind + @dnd-kit.

## Migreringar

Kör i ordning i Supabase SQL Editor:

1. `0001_init_common.sql`
2. `0002_init_energiskap_tjorn.sql`
3. `0003_projects_groups_activities.sql`
4. `0004_storage.sql`
5. `0005_hero_styling_and_rich_blocks.sql`
6. `0006_navigation_status_columns_home.sql`
7. `0007_site_settings_layout_blocks.sql`
8. `0008_fonts_buttons_footer.sql`

Efter 0002: **Settings › Data API › Exposed schemas** → `common, energiskap_tjorn`.

## Sajtinställningar (`/admin/installningar`)

- Namn + rubrik i toppmenyn
- Egen logga (PNG/SVG)
- **Typsnitt** — välj mellan 4 rubrikfonts (Fraunces, Playfair Display, DM Serif
  Display, Space Grotesk) och 4 bodyfonts (Inter, Manrope, Lora, Source Sans 3).
  Alla är Google Fonts, bytet slår igenom på hela sajten vid nästa laddning.
- **Knappstil** — form (pill/rundad/rak), bakgrund, text, ram. Appliceras på
  knappar med klassen `site-btn` (hero-CTA, "Bli medlem", "Logga in").
- Standardbakgrund (sajtgemensam)
- **Sidfotens bakgrund**

## Per-sida layout

Admin-pill "Layout: Smal/Bred/Full" på varje detalj­sida:
- Innehållsbredd
- Bakgrundsfärg per sida — med tydlig "Använd sajtens standard"-knapp när färg
  är satt. Lämnas den oset används site-värdet.

## Dra-och-släpp mellan kolumner

Du kan dra block **in i**, **ut ur** och **mellan** kolumner i kolumn-blocket.
Tomma kolumner markerar sig med orangea högdagrer när du drar över dem. Själva
kolumn-blocket kan inte hamna inuti en annan kolumn.

## Nya block-typer

- **Dokument** — admin laddar upp PDF/DOC/XLSX, visas som lista med öppna-knappar
- **Instagram** — profilkort + upp till 6 embeddade inlägg via officiell iframe

## Aktiviteter

- Period (start + slut)
- **Utvald omslagsbild** visas som en stor 192×auto-thumbnail till vänster i
  kalendern (tidigare liten 80×64). Samma bild som används på detaljsidans hero.
- Separata "utvalda bilder"-bildstrip på detaljsidan
- "Lägg till i kalender"-knapp (Google + .ics)

## Startsidan

- Pågående projekt-sektionen är nu kompakt (kvadratiska 2-5 kolumners-kort), så
  det tar mindre plats.
- Sektioner är konfigurerbara (drag, rubrik, antal, synlighet)

## Lokal utveckling

```sh
cp .env.example .env.local
npm install
npm run dev
```

## Kommer i Steg 7

- Flexibel block­placering (bredd per block — ersätter behovet av kolumn-block
  i de flesta fall)
- Verktyget **Tjörns energikarta** (Fas 1)
- Användarhantering-UI för admin
- ActivityPub
