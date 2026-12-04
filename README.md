# Energiskap Tjörn

Publik sajt och PWA för föreningen Energiskap Tjörn. Next.js 16 App Router
+ Supabase + Tailwind. Delar Supabase-instansen `kooperativen` med andra
kooperativ-sajter via PostgreSQL-scheman (`energiskap_tjorn`).

## Vad finns just nu

**Innehåll**
- `/` — hemsidan med redigerbar hero + flöde av publicerade inlägg
- `/tjorn/[slug]` — valfri CMS-sida (om-foreningen etc.), inline-redigerbar
- `/tjorn/projekt` + `/tjorn/projekt/[slug]` — masonry grid och detaljsidor
- `/tjorn/grupper` + `/tjorn/grupper/[slug]` — lista och detaljsidor
- `/tjorn/aktiviteter` + `/tjorn/aktiviteter/[slug]` — kalender och detaljsidor
- `/admin` + `/admin/ny-sida` — admin-dashboard och skapa sida
- `/login`

**Admin / inline-redigering**
- Aktiv-markering i topp- och bottenmeny baserat på rutt
- Funktionell Verktyg-dropdown på desktop (hover/klick)
- Hero-ruta (ersätter pratbubblan) med inline-inställningar: position (9-grid),
  avstånd X/Y, max-bredd, rundning, ram, opacitet, bakgrundsfärg, textfärg
- Overlay över bakgrundsbilden: färg, styrka, gradient (jämn/mörk topp/
  mörk botten/vinjett)
- Textfärg på rubriker och brödtext — flytande färgpalett dyker upp när
  textblock är fokuserat
- Block-editor för projekt-, grupp- och aktivitetssidor med sex block­typer:
  rubrik, text, bild, bildgalleri, faktaruta, knapp
- Full-bredd hero-bild på projekt-, grupp- och aktivitetsdetalj (täcker
  toppen men inte hela sidhöjden)
- Ingress som egen inline-redigerbar text under rubrik
- Flera bilder via bildblock och galleri­block
- Faktaruta med rubrik + rader med etikett + värde
- Skapa ny sida, nytt projekt, ny grupp, ny aktivitet — alla med slug + omslag

## Migreringar

Kör i ordning i Supabase SQL Editor:

1. `0001_init_common.sql` — delade helpers
2. `0002_init_energiskap_tjorn.sql` — profiles, pages, posts
3. `0003_projects_groups_activities.sql` — projekt/grupper/aktiviteter
4. `0004_storage.sql` — Storage-bucket + policies
5. `0005_hero_styling_and_rich_blocks.sql` — hero_box/hero_overlay + ingress
   och body-blocks på aktiviteter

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

## Kommer i Steg 4

- ActivityPub-stöd (följ, utgående posts, inbox, WebFinger)
- Användarhantering-UI för admin
- Verktygen: Beredskapsanalys, Energikarta, Butik
- Realtid-uppdatering av flödet
- Push notifications

## Filstruktur

```
app/
├── page.tsx                            ← Hem
├── tjorn/
│   ├── [slug]/                         ← CMS-sidor (om-foreningen, nya)
│   ├── projekt/ + [slug]/
│   ├── grupper/ + [slug]/
│   └── aktiviteter/ + [slug]/
├── admin/ + ny-sida/
├── (auth)/login/
components/
├── site/                               ← TopNav (active + dropdown), BottomTools, AdminBar
├── home/                               ← Hero, HeroBox, HeroOverlay, HeroBackground, HeroSettingsPanel, Feed
├── cms/                                ← BlockRenderer, BlockListEditor, EditableText, ColorPicker, EditablePage
├── posts/                              ← ComposeButton, ComposePostDialog
├── projects/                           ← ProjectCard, ProjectHeroCover, NewProjectDialog, EditableSummary
├── groups/                             ← GroupCard, GroupHeroCover, StartGroupFlow
├── activities/                         ← CalendarView, ActivityHeroCover, EditableActivityLead, NewActivityDialog
├── media/                              ← ImageUpload
├── admin/                              ← NewPageForm
└── auth/                               ← LoginForm
lib/
├── supabase/                           ← Client, server, middleware
├── cms/                                ← Blocks (6 typer + HeroBox/Overlay), fetchPage
├── auth/                               ← getUserWithRole
├── media/                              ← Storage URLs + bildkomprimering
└── types/database.ts
```
