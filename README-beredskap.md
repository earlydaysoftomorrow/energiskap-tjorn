# Steg 8 — Beredskapsanalys som skarpt verktyg

Nya filer för att göra beredskaps- & off-grid-analysen till ett skarpt verktyg
under `/beredskap` på sajten, med spara- och delafunktion. Packa upp zipen i
roten av `energiskap-tjorn`-repot — alla sökvägar är relativa och det finns
inga kollisioner med existerande filer (Steg 7).

## Filer

```
supabase/migrations/0010_beredskap_analyser.sql     Ny tabell + RLS

app/beredskap/page.tsx                              Verktyget (fresh start)
app/beredskap/[slug]/page.tsx                       Sparad/delad analys
app/api/beredskap/save/route.ts                     POST — skapa/uppdatera
app/api/beredskap/[slug]/route.ts                   GET  — läs analys

components/beredskap/types.ts                       Typer
components/beredskap/catalog.ts                     Katalog + säsongsdata
components/beredskap/calc.ts                        Beräkningar (ren TS)
components/beredskap/beredskap.module.css           Alla stilar
components/beredskap/BeredskapChart.tsx             Canvas-dygnskurva
components/beredskap/BeredskapModals.tsx            Alla modaler
components/beredskap/BeredskapTool.tsx              Huvudkomponenten
```

## Deployflöde

### 1. Kör migreringen

I Supabase SQL-editor, kör `supabase/migrations/0010_beredskap_analyser.sql`.
Den skapar `energiskap_tjorn.analyser`, sätter upp RLS-policies (publik
läs- och skrivrättighet, update/delete bara via API med service-role), och
indexerar `slug`, `owner_id` och `updated_at`.

### 2. Lägg till env-variabler

Både lokalt (`.env.local`) och i Vercel:

```
SUPABASE_SERVICE_ROLE_KEY=<från Supabase → Settings → API>
```

Du har sedan tidigare `NEXT_PUBLIC_SUPABASE_URL` och publishable key.
Service-role-nyckeln behövs för att API:et ska kunna skriva utan RLS och
kolla edit_tokens själv.

### 3. Pusha

```bash
git add .
git commit -m "Steg 8: Beredskapsanalys som skarpt verktyg med spara/dela"
git push
```

## Hur verktyget fungerar

### /beredskap
Verktyget startar med ett demo-system (3 kW sol, 10 kWh batteri, några
apparater fördelade i Kök/Vardagsrum/Hela huset). Allt som i mockupen:
dra-och-släpp, månadsslider, dygnskurva, släckbara apparater,
rumsgruppering med storlek, konfigurerbara solpaneler/vindkraft/lampor,
egna produkter.

### Spara-flödet
1. Klicka **Spara analys** uppe till höger → modal frågar efter namn.
2. API:et genererar en slug (8 tecken, lowercase + siffror, utan
   förväxlingsbara 0/o/1/l) och en 64-tecken edit_token.
3. Slug + token sparas i browserns `localStorage` under nyckeln
   `beredskap:tokens`.
4. URL:en uppdateras via `history.replaceState` till `/beredskap/<slug>`
   (ingen ommontering).
5. Share-modalen öppnas automatiskt med delnings-länken.

### Dela-flödet
- **Dela**-knappen öppnar modal med länken och Kopiera-knapp (använder
  Clipboard API).
- Länken `/beredskap/<slug>` är publik — vem som helst med länken kan läsa.
- Den som har edit-token (från ursprunglig spara) kan uppdatera analysen.
- Andra kan klicka **Spara som egen kopia** för att forka till ny slug.

### Säkerhet
- RLS på `energiskap_tjorn.analyser`: anon/authenticated får `SELECT` och
  `INSERT`. `UPDATE` och `DELETE` sker bara via API med service-role.
- API:et verifierar `edit_token` på update; om tokenen inte stämmer
  returneras 403.
- Stora state-objekt (>500 KB) avvisas.
- Slug är tillräckligt lång för att inte vara brute-forcebar (8 tecken ur
  32-teckens alfabet = ~10¹² möjligheter).
- `robots: { index: false }` på sparade sidor — de kommer inte dyka upp
  i sökmotorer.

## Länka in från navigationen

Verktyget ligger på `/beredskap`. Om du har en nav-länk eller verktygsmeny
som fortfarande pekar på en 404-stub för den sökvägen, börjar den fungera
nu utan ändring. Om du vill lägga till en länk i toppmenyn eller sidfoten
behöver du uppdatera `site_settings.nav_items` eller motsvarande block —
det är inte med i den här zipen eftersom det beror på hur du satt upp
navigationen i Steg 7.

## Nästa steg (ej i denna leverans)

PDF-export är planerat som nästa steg. Tänker mig:

- En **Exportera PDF**-knapp bredvid Dela.
- Server-side rendering med Puppeteer (eller `@react-pdf/renderer` för en
  mer kontrollerad layout), triggad från en egen API-route.
- PDF:en innehåller: verktygets titel + analysens namn, balansstaplarna,
  nyckelsiffror, lista av produktion+lagring och förbrukning per rum, samt
  dygnskurvan som statisk SVG.
- Länk till den skarpa analysen i PDF:en så att läsaren kan gå in och
  pilla själv.

## Kända begränsningar

- Verktyget är en klient-komponent — tung första-laddning (ca 60 KB
  gzippat efter next bundling). Om detta blir ett problem kan vi dela upp
  modalerna till separat chunk med `dynamic`.
- Inga användarkonton är kopplade till sparade analyser än; det går att
  koppla `owner_id` till `auth.users` i framtiden så inloggade användare
  kan se "Mina analyser".
- Browser-tokens är klient-sidiga. Rensar användaren sin cache tappar
  man edit-tokens och kan bara forka vidare. (De sparade analyserna
  försvinner aldrig — bara nyckeln.)

## Testning

Efter deploy, testa:

1. Besök `/beredskap` — demo-systemet dyker upp.
2. Släck luftvärmepumpen, dra sliden till januari, se verdikt-ändring.
3. Klicka **Spara analys**, döp till t.ex. "Vårt scenario".
4. Share-modalen öppnas — kopiera länken.
5. Öppna länken i incognito → analysen laddas, ingen edit-token,
   "Spara som egen kopia"-knappen visas.
6. Gör en ändring → "Ändrat"-indikator visas — klicka **Spara ändringar**
   → ska uppdatera samma slug.
