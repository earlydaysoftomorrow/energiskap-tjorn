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
9. `0009_forms_and_typography.sql`

## Nytt i Steg 7

**Friare blockplacering (Variant 1)**
- Varje block har en bredd: **Full / 3/4 / 2/3 / 1/2 / 1/3 / 1/4**
- Blocken flödar i ett 12-kolumners CSS-grid med wrap
- Bredd-dropdown i blockets admin-toolbar (hover)

**Nya block-typer**
- **Avdelare** — linje, mellanrum eller ornament (med färg + storlek)
- **Formulär** — referens till återanvändbara formulär

**Formulär (anmälningsformulär)**
- Egen admin-vy: `/admin/formular` — skapa, redigera, dela formulär
- Egen admin-vy: `/admin/anmalningar` — inkomna anmälningar med filter per formulär
- Block-typen `Formulär` kan antingen välja befintligt eller skapa nytt inline
- Fälttyper: text, textyta, e-post, telefon, siffra, rullista, radio, kryssruta
- Admin-inställningar: notifierings-mail, svarsmail (ämne + innehåll), bekräftelse­text
- Lagras i tabellen `forms` + inkomna i `form_submissions`
- E-post skickas via Resend om `RESEND_API_KEY` är satt i env (annars sparas bara)

**Typografi i sajtinställningar**
- Rubrik-font (4 val), body-font (4 val)
- Brödtextens storlek (12–22 px) + rubrikskala (0.7×–1.5×)
- **Brödtextens färg** (gäller all text)
- **Sidfotens textfärg**
- Live-förhandsvisning

**Sajtinställningar reorganiserade**
- Fyra tabbar: Identitet · Typografi · Färger · Knappar
- Tydliga kort med rubrik + förklaringstext per inställning

**Övriga fixar**
- Sidfoten går hela sidbredden
- Horisontell linje + copyright-rad i sidfoten borttagen
- Home sections (projekt, flöde, aktiviteter, grupper) har nu `max-w-6xl mx-auto`
- Hem-sidans block-editor matchar sektionernas bredd — inga mer "vänstercentrerade" block

## E-postinställningar (valfritt)

För att formulär ska skicka notifierings- och bekräftelsemail behöver
du sätta:

```
RESEND_API_KEY=re_...
FORM_EMAIL_FROM=info@energiskap.se
```

i Vercel-projektets env vars. Utan dessa sparas anmälningarna bara i DB
och syns under `/admin/anmalningar`.

Resend-kontot behöver verifierad avsändar­domän. Alternativ: använd
Supabase Edge Functions med SMTP — kräver mer setup.

## Lokal utveckling

```sh
cp .env.example .env.local
npm install
npm run dev
```

## Kommer i Steg 8

- Verktyget **Tjörns energikarta** (Fas 1)
- Användarhantering-UI för admin (rolländringar utan SQL)
- ActivityPub (följ, utgående posts, inbox)
