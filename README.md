# Energiskap Tjörn

Publik sajt och PWA för den ideella föreningen Energiskap Tjörn. Byggd i
Next.js 16 App Router + Supabase + Tailwind.

Delar en Supabase-instans (`kooperativen`) med andra kooperativ-sajter via
PostgreSQL-scheman.

## Steg 1-leveransen innehåller

- **Supabase-schema** för Energiskap Tjörn (migration 0001 + 0002)
  - `common` — delade helpers (`has_role`, `touch_updated_at`)
  - `energiskap_tjorn` — `profiles`, `pages`, `posts` med RLS och seeds
- **Next.js-skelett** som bygger och deployar till Vercel
- **Hemsidan** (`/`) i den design vi tog fram
- **Om föreningen** (`/om-foreningen`) med inline-redigering per block
- **Inloggning** (`/login`) med Supabase Auth (lösenord)
- **Admin-redigering** när inloggad som `editor` eller `admin`:
  - Penn-indikator på rubriker och brödtext
  - `contentEditable`, sparar på blur till `pages.blocks` jsonb
  - Svart admin-bar högst upp när aktiv
- **PWA** — manifest, service worker, installerbar

## Komma igång

### 1. Skapa Supabase-projekt `kooperativen`

Skapa projektet i Supabase-konsolen (Pro-tier). Kör sedan migrationerna i
ordning i SQL Editor:

1. `supabase/migrations/0001_init_common.sql`
2. `supabase/migrations/0002_init_energiskap_tjorn.sql`

Gå till **Settings › API › Exposed schemas** och lägg till:

```
public, common, energiskap_tjorn
```

### 2. Första admin-användaren

Supabase › Authentication › Users › Add user. Skapa med e-post + lösenord.
Trigga `on_auth_user_created_energiskap_tjorn` lägger en `profiles`-rad
automatiskt med rollen `member`. Uppgradera till `admin`:

```sql
update energiskap_tjorn.profiles set role = 'admin' where id = '<uuid>';
```

### 3. Lokal utveckling

```sh
cp .env.example .env.local
# Fyll i NEXT_PUBLIC_SUPABASE_URL och NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

### 4. Vercel

- Importera repot
- Env vars enligt `.env.example`
- Produktionsdomän: `energiskaptjorn.se`

## Kommer i Steg 2

- Flöde: inlägg, grupper, projekt, aktiviteter med inloggad skrivning
- Enkel admin-vy för användarhantering (sätta roll, hantera medlemmar)
- Sidor för Projekt, Grupper, Aktiviteter

## Filstruktur

```
app/
├── page.tsx                    ← Hem
├── (public)/om-foreningen/     ← Om-sidan (CMS)
├── (auth)/login/               ← Inloggning
components/
├── site/                       ← TopNav, BottomTools, AdminBar
├── home/                       ← Hero, Feed
├── cms/                        ← EditablePage, EditableText
├── auth/                       ← LoginForm
lib/
├── supabase/                   ← Client, server, middleware
├── cms/                        ← Block-typer, fetchPage
├── auth/                       ← getUserWithRole, canEdit
├── types/database.ts           ← Hand-skrivet innan auto-gen
supabase/migrations/            ← 0001, 0002
```

## Mönster från Familjeappen som återanvänds

- Skin-tokens via CSS-variabler (`--skin-*`) → Tailwind `bg-skin-primary` etc.
- SSR-kokbok för Supabase i `lib/supabase/{client,server,middleware}.ts`
- Service worker med tre cache-lager (STATIC/MEDIA/PAGE)
- Inga magic links — bara lösenord
- Explicit `for insert/update/delete to authenticated` i RLS
