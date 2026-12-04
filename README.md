# Energiskap Tjörn

Publik sajt och PWA för föreningen Energiskap Tjörn. Next.js 16 App Router
+ Supabase + Tailwind. Delar Supabase-instansen `kooperativen` med andra
kooperativ-sajter via PostgreSQL-scheman (`energiskap_tjorn`).

## Vad finns just nu

**Innehåll**
- `/` — hemsidan med redigerbar hero + flöde av publicerade inlägg
- `/tjorn/[slug]` — valfri CMS-sida (om-foreningen etc.), inline-redigerbar
- `/tjorn/projekt` — masonry grid av projekt + admin kan skapa nytt
- `/tjorn/projekt/[slug]` — projektsida med omslagsbild + redigerbar brödtext
- `/tjorn/grupper` — lista + "Starta ny grupp"-flow för medlemmar
- `/tjorn/grupper/[slug]` — gruppsida
- `/tjorn/aktiviteter` — kalender över kommande aktiviteter
- `/admin` — enkel admin-vy med sidor, projekt, grupper, medlemmar
- `/admin/ny-sida` — skapa ny CMS-sida
- `/login` — Supabase Auth (lösenord)

**Admin-funktioner**
- Inline-redigering (pennor på rubriker och brödtext, sparar på blur)
- Byt bakgrundsbild på hero (upload till Storage)
- Skapa nya sidor
- Skapa nya projekt
- Byt omslagsbild på projekt och grupper
- Medlemmar kan skriva inlägg via "Nytt inlägg"-knapp i toppnav
- Medlemmar kan föreslå nya grupper via `/tjorn/grupper`
- Medlemmar kan skapa aktiviteter

## Migreringar

Kör i ordning i Supabase SQL Editor:

1. `supabase/migrations/0001_init_common.sql` — delade helpers
2. `supabase/migrations/0002_init_energiskap_tjorn.sql` — profiles, pages, posts
3. `supabase/migrations/0003_projects_groups_activities.sql` — projekt/grupper/aktiviteter
4. `supabase/migrations/0004_storage.sql` — Storage-bucket + policies

Efter 0002: **Settings › Data API › Exposed schemas** → lägg till `common, energiskap_tjorn`.

## Första admin

```sql
update energiskap_tjorn.profiles set role = 'admin' where id = '<din uuid>';
```

Rolländringar sker tills vidare via SQL — ett riktigt användarhanterings-UI
kommer i Steg 3.

## Lokal utveckling

```sh
cp .env.example .env.local
# Fyll i NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

## Kommer i Steg 3

- Användarhantering-UI (rolländring, avatars)
- ActivityPub-stödet (följ, utgående posts, inbox)
- Rikare block-editor (bilder, listor, knappar, flytta block)
- Verktygen: Beredskapsanalys, Energikarta, Butik
- Realtid-uppdatering av flödet

## Filstruktur

```
app/
├── page.tsx                            ← Hem
├── tjorn/
│   ├── [slug]/                         ← CMS-sidor (om-foreningen, nya)
│   ├── projekt/ + [slug]/
│   ├── grupper/ + [slug]/
│   └── aktiviteter/
├── admin/
│   ├── page.tsx                        ← Dashboard
│   └── ny-sida/                        ← Skapa CMS-sida
├── (auth)/login/
components/
├── site/                               ← TopNav, BottomTools, AdminBar
├── home/                               ← Hero, HeroBackground, Feed
├── cms/                                ← EditablePage, EditableText
├── posts/                              ← ComposeButton, ComposePostDialog
├── projects/                           ← ProjectCard, ProjectCover, NewProjectDialog, EditableProjectBody
├── groups/                             ← GroupCard, GroupCover, StartGroupFlow, EditableGroupBody
├── activities/                         ← CalendarView, NewActivityDialog
├── media/                              ← ImageUpload
├── admin/                              ← NewPageForm
└── auth/                               ← LoginForm
lib/
├── supabase/                           ← Client, server, middleware
├── cms/                                ← Blocks, fetchPage
├── auth/                               ← getUserWithRole
├── media/                              ← Storage URLs + bildkomprimering
└── types/database.ts
```
