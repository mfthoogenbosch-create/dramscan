# Stillwood

Prototype van een whisky-app voor de Benelux: scan een etiket, zie de fles, vergelijk prijzen bij slijterijen in de buurt en beheer je collectie met marktwaarde.

Voorheen Dramscan; de GitHub-repository heet nog `dramscan`. Werktitel; merkcheck volgt.

## Wat erin zit

- `index.html`: de pagina; laadt `css/app.css` en de scripts in `js/`.
- `admin.html`, `js/admin.js`, `css/admin.css`: de beheeromgeving. `js/live.js`: de beheerdata die app en beheer delen.
- `icons/`, `manifest.webmanifest`: logo en app-icoon (SVG als bron, PNG's in 180, 192 en 512 px).
- `js/app.js`: schermen en logica. `js/data.js`: voorbeelddata. `js/platform.js`: opslag en herkenning per omgeving. `js/scan-prompt.js`: de herkenningsprompt, gedeeld met de server.
- `products.json`: 673 echte whiskyflessen met barcode, merk, soort, ABV, inhoud en foto, uit Open Food Facts.
- `distilleries.json`: 291 whiskydistilleerderijen met land, streek of eiland, oprichtingsjaar en eigenaar, uit Wikidata. Foto's uit Wikimedia Commons volgen.
- `docs/PRIVACY.md`: privacy en regels voor alcoholreclame, met wat er voor de lancering nog moet.
- `fonts/`: zelf gehoste lettertypes (SIL Open Font License).
- `sw.js`: service worker voor offline gebruik (alleen buiten Claude). Verhoog `CACHE` bij elke release.
- `t/`: één kleine fototegel per product (`<ean>.webp`, 200×260), gemaakt met `python3 scripts/tiles.py`; de app laadt ze pas als ze in beeld komen.
- `scripts/`: de scripts waarmee de data is opgehaald en opgeschoond.

## Functies

- Labelscan met beeldherkenning en barcode-match, top-3 kandidaten, nieuwe fles toevoegen.
- Barcode scannen met de camera of van een foto, op het toestel zelf en dus ook offline (`js/barcode.js`: BarcodeDetector als de browser die heeft, anders een eigen EAN-13/UPC-A/EAN-8-decoder).
- Fleskaart met smaakprofiel, prijzen bij slijterijen (sorteren op prijs of afstand) en marktwaarde als bandbreedte.
- Beoordelen met neus, smaak, afdronk en tags; "past bij jou"-match.
- Wensenlijst met prijsalert, collectie met waarde, Collector-abonnement (demo).
- Reclameregels: gesponsorde content en aanbiedingen pas na leeftijdsverificatie, maximaal één gesponsord item per scherm, acties boven 25% korting worden verborgen (Alcoholwet).
- Leeftijdspagina bij de start staat tijdelijk uit (`GATE=false` in `index.html`).

## Wat echt is en wat voorbeelddata

| Onderdeel | Status |
| --- | --- |
| Productdatabase (673 flessen) en foto's | Echt, Open Food Facts |
| Distilleerderijen | Echt, Wikidata (foto's volgen) |
| 15 flessen met smaakprofiel en score | Voorbeelddata |
| Slijterijen, prijzen, acties, sponsoring | Uit de beheeromgeving; zolang die leeg is voorbeelddata (verzonnen slijterijen) |
| Veilingwaarden | Voorbeelddata |
| Leeftijdsverificatie (iDIN/itsme), betaling | Nagebootst |

## Draaien

Lokaal: `python3 -m http.server` in deze map en open `http://localhost:8000`.

De app draait volledig in Claude als artifact. Twee onderdelen gebruiken daar het Claude-platform en werken buiten Claude (bijvoorbeeld op GitHub Pages) niet vanzelf:

- **Labelherkenning** (`claude.use('sample')`): buiten Claude gebruikt de app de eigen backend in `server/` (zie hieronder).
- **Opslaan in je account** (`claude.use('db')`): buiten Claude valt de app terug op opslag in de browser (localStorage). Voor echte accounts is een backend nodig, bijvoorbeeld Supabase of Firebase.

## Beheeromgeving (`admin.html`)

Voor de eigenaar en mensen die als Editor zijn gedeeld. Bereikbaar via Profiel → Beheer in de app, of direct via `admin.html`.

| Onderdeel | Wat je doet |
| --- | --- |
| Overzicht | Kerncijfers en of de app live data of voorbeelddata toont |
| Inzendingen | Flessen en prijsmeldingen van gebruikers goedkeuren of afwijzen; afwijkende prijzen en drukke melders staan in rood (max. 10 meldingen per dag per gebruiker) |
| Producten | Gegevens corrigeren of een product verbergen |
| Slijterijen | Winkels toevoegen, wijzigen, (de)activeren of verwijderen |
| Prijzen | Prijs en voorraad per slijterij en product |
| Acties | Kortingsacties; meer dan 25% wordt geweigerd (Alcoholwet) |
| Sponsoring | De ene gesponsorde fles kiezen of uitzetten |

De data staat in de gedeelde database van het Claude-platform (paden in `js/live.js`). Toegangsregels: iedereen leest, alleen beheerders schrijven; elke gebruiker schrijft alleen zijn eigen gegevens en inzendingen, en alleen beheerders lezen alle inzendingen. In de versie met eigen server is beheer nog niet beschikbaar.

### Prijzen importeren

Onder **Prijzen** staat "Prijzen importeren". Kies een CSV-bestand (in Excel: Bestand → Opslaan als → CSV) of plak cellen rechtstreeks uit Excel. Kolommen, met of zonder kopregel:

| Kolom | Verplicht | Voorbeeld |
| --- | --- | --- |
| product | ja | `5099873089798` (barcode) of `Springbank 15` (naam) |
| prijs | ja | `39,95`, `€ 1.125,00` of `17.99` |
| voorraad | nee | `op voorraad`, `laatste`, `uitverkocht` (leeg = op voorraad) |
| slijterij | nee | naam uit de lijst; leeg = de gekozen slijterij |

Je ziet eerst een controle per regel (nieuw, wijzigt, gelijk, fout met reden). Alleen nieuwe en gewijzigde regels worden opgeslagen. Barcode is het betrouwbaarst: veel flessen delen dezelfde naam met een andere inhoud.

## Eigen backend (`server/`)

Met de server werkt scannen ook buiten Claude. Hij serveert de app en heeft twee endpoints:

- `GET /api/health`: controle of de server draait.
- `POST /api/scan`: ontvangt de foto (JSON met base64) en vraagt Claude (`claude-opus-5-5`) om het etiket te lezen. De prompt staat in `js/scan-prompt.js` en is dezelfde als in de artifact-versie.

```bash
cd server
npm install
ant auth login        # of: export ANTHROPIC_API_KEY=...
npm start             # http://localhost:8787
npm test              # tests zonder API-aanroep
```

Instellingen via omgevingsvariabelen: `PORT` (standaard 8787), `STILLWOOD_MODEL`, `STILLWOOD_SCANS_PER_MIN` (standaard 10 per IP-adres).
De app vindt de server vanzelf als hij van dezelfde server komt. Draait de app ergens anders (bijvoorbeeld GitHub Pages), zet dan vóór de scripts `<script>window.STILLWOOD_API='https://jouw-server'</script>` in `index.html`; de server moet dan nog CORS toestaan.

Elke scan is een betaalde API-aanroep. Opslag van accounts zit nog niet in de server; de app bewaart dan in de browser.

## Data opnieuw opbouwen

```bash
mkdir -p data/raw img/p img/d
# 1. Open Food Facts-export filteren op whisky (ca. 1 GB, wordt gestreamd)
curl -sL https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz | gunzip | python3 scripts/filt.py
# 2. Opschonen en productfoto's downloaden
python3 scripts/prod.py
# 2b. Opschonen: geen-whisky eruit, merken en namen recht, zelfde fles in andere inhoud samenvoegen
python3 scripts/clean.py
# 2c. Aanvullen via de Open Food Facts-API: landen, winkels, alcoholpercentage (cache in data/raw/off)
python3 scripts/enrich.py
# 3. Distilleerderijen uit Wikidata
curl -s -G -H "Accept: application/sparql-results+json" --data-urlencode query@scripts/distilleries.rq https://query.wikidata.org/sparql -o data/raw/r2.json
STILLWOOD_PHOTOS=0 python3 scripts/dist.py   # alleen de gegevens
# 3b. Foto's van distilleerderijen (vrije licentie, met naamsvermelding) als vellen van 4x4 in t/d/
python3 scripts/dist_photos.py
# 4. Eén fototegel per product (t/<ean>.webp, hele fles op lichte tegel)
python3 scripts/tiles.py
```

Wikimedia beperkt het aantal verzoeken. `dist_photos.py` slaat een foto over als de server weigert; draai het later nog eens om de rest aan te vullen (licentiegegevens staan dan al in de cache).

## Automatische tests

```bash
npm install          # eenmalig: Playwright en axe-core
npx playwright install chromium   # eenmalig, als er nog geen Chromium is
npm run test:data    # gegevens (unieke barcodes, foto's, alcoholpercentage) en de barcodedecoder
npm test             # app, beheer, offline, toegankelijkheid (licht en donker), beveiliging
```

De tests staan in `tests/` en draaien de app in Chromium tegen een nagemaakte Claude-omgeving (`tests/mock-claude.js`). Op GitHub draaien ze bij elke push naar `main` en bij elke pull request (`.github/workflows/test.yml`), samen met de servertests en een controle dat `scripts/clean.py` stabiel is.

## Testen op iPhone en iPad

Zie [docs/TESTPLAN.md](docs/TESTPLAN.md): een afvinklijst van ongeveer 30 minuten per toestel, met een meldformulier voor gevonden fouten.

## Versiebeheer

- `main` bevat altijd een werkende versie.
- Nieuw werk gebeurt op een eigen branch (`feature/...`, `fix/...`, `chore/...`) en gaat via een merge naar `main`.
- Elke wijziging komt onder `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md).
- Een release krijgt een tag `vX.Y.Z`; het versienummer staat ook in `index.html` (`VERSION`) en is te zien onder Profiel.

## Bronnen en licenties

- **Open Food Facts**: data onder de [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/), foto's onder [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Bron: bijdragers van [Open Food Facts](https://world.openfoodfacts.org). De data is door vrijwilligers ingevoerd en kan fouten bevatten.
- **Wikidata**: data onder [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Wikimedia Commons**: elke foto heeft een eigen maker en licentie (CC BY, CC BY-SA of publiek domein). Die staan per distilleerderij in `distilleries.json` en worden in de app onder de foto getoond.

Productfoto's van fabrikanten zelf zijn bewust niet gebruikt: die vallen onder auteursrecht en vragen toestemming, bijvoorbeeld via de perskits van merken.

De code van de app zelf heeft nog geen licentie gekregen.
