# Changelog

Alle noemenswaardige wijzigingen aan Stillwood (tot 0.33.0: Dramscan) staan hier, nieuwste bovenaan.
Versienummers volgen [Semantic Versioning](https://semver.org/lang/nl/): `MAJOR.MINOR.PATCH`. Zolang de app een prototype is, blijft MAJOR op 0.

## [Unreleased]

## [0.33.0] - 2026-12-13

### Gewijzigd
- De app heet nu **Stillwood** (was Dramscan): naam in de kop, titel, startscherm, kennismaking, profiel, privacy, beheer, manifest (naam op het beginscherm), server en documentatie.
- Bewaarde gegevens (wensenlijst, collectie, beoordelingen, meldingen en de offline flessenlijst) staan nu onder `stillwood-v1` en `stillwood-cat`. Bij de eerste start worden ze automatisch overgezet van de oude Dramscan-namen; er gaat niets verloren.
- Instellingen heten nu `STILLWOOD_MODEL`, `STILLWOOD_SCANS_PER_MIN`, `STILLWOOD_PHOTOS` en `window.STILLWOOD_API`; de oude `DRAMSCAN_`-namen werken nog.
- De offline cache heet `stillwood-…`; oude `dramscan-`-caches worden opgeruimd.

### Bekend
- De GitHub-repository heet nog `dramscan`, en het app-icoon (glas met scankader) is ongewijzigd.

## [0.32.0] - 2026-12-13

### Toegevoegd
- Prijsmeldingen: maximaal 10 per dag per gebruiker. Daarna: "Je kunt 10 prijzen per dag melden. Morgen kan het weer."
- Een prijs die sterk afwijkt van wat de app kent (minder dan 40% of meer dan 250% van de middelste winkelprijs, of van de marktwaarde als er geen winkelprijzen zijn; omgerekend naar dezelfde inhoud) moet je eerst bevestigen. Zo'n melding krijgt het kenmerk "Melder bevestigde afwijking".
- Beheer, Prijsmeldingen: afwijking ten opzichte van de mediaan van alle winkels voor die fles (bijvoorbeeld "62% onder de mediaan van 4 winkels"), en per melder het aantal meldingen, hoeveel vandaag en hoeveel afgewezen. Meer dan 10 op een dag, of de helft of meer afgewezen (vanaf 3), staat in rood.

### Gewijzigd
- "Wijkt veel af" in beheer vergeleek alleen met de huidige prijs van dezelfde winkel; nu met alle winkels.

### Bekend
- De daglimiet wordt in de app gecontroleerd. De database van het artifact kan per gebruiker niet tellen; beheer ziet daarom ook zelf hoeveel iemand op een dag meldt. Een harde limiet op de server kan pas met een eigen database (de eigen backend doet nu alleen etiketherkenning).

## [0.31.0] - 2026-12-13

### Toegevoegd
- Barcode scannen met de camera ("Of scan de barcode" op het scanscherm). Werkt op het toestel zelf en dus ook offline: de app gebruikt de BarcodeDetector van de browser als die er is (Chrome op Android), en anders een eigen decoder in `js/barcode.js` (EAN-13, UPC-A en EAN-8, met controle van het controlecijfer). Geen camera of geen toestemming: kies een foto van de barcode.
- Elke foto bij "Scan etiket" wordt eerst op een barcode gecontroleerd. Staat de fles in de database, dan opent hij meteen, zonder etiketherkenning (sneller en zonder kosten).
- Onbekende barcode: melding "Deze barcode kennen we nog niet"; een fles die je dan toevoegt, bewaart de barcode, zodat hij de volgende keer direct gevonden wordt.
- Tests: decoder op gemaakte beelden (klein, ruis, onscherp, scheef, rechtop; geen valse treffers in ruis) en in de browser (foto, live camera met nagemaakt beeld, andere inhoud, onbekende barcode, geen toestemming). Toegankelijkheidscontrole ook op het barcodescherm en distilleerderijen.

### Gerepareerd
- Een barcode die de etiketherkenning las, vond geen voorbeeldflessen meer sinds 0.27.0 (zoals Lagavulin 16): er werd alleen in de productlijst gezocht. Alle barcodes gaan nu via één zoekfunctie over alle flessen, ook andere inhouden en eigen flessen.

## [0.30.1] - 2026-12-13

### Gewijzigd
- Distilleerderijfoto's staan nu in 9 vellen van 4×4 tegels (`t/d/s0.webp` …) in plaats van één bestand per foto: het artifact mag maximaal 512 bestanden hebben, en 136 losse tegels pasten daar niet meer in. 0.30.0 is daarom niet in het artifact verschenen.
- 139 foto's (3 meer na een nieuwe downloadronde).

## [0.30.0] - 2026-12-13

### Toegevoegd
- Foto's bij 136 van de 291 distilleerderijen, in de lijst en bovenaan de detailpagina. Alleen foto's met een vrije licentie (CC, publiek domein) van Wikimedia Commons; onder elke foto staan fotograaf, licentie en een link naar de bron.
- `scripts/dist_photos.py` haalt de foto's op (via de Wikidata-SPARQL-dienst en de Commons-API), bewaart de licentiegegevens in `data/raw/commons.json` en maakt tegels van 400×250 in `t/d/`. Wikimedia beperkt het aantal downloads; opnieuw draaien vult de rest aan.
- Gegevenstest: elke distilleerderijfoto bestaat en heeft fotograaf, vrije licentie en bronlink.

### Gewijzigd
- De tekst "Foto's volgen" bij distilleerderijen is vervangen door de bronvermelding.

## [0.29.0] - 2026-12-13

### Toegevoegd
- `scripts/enrich.py` vult producten aan via de Open Food Facts-API: landen waar de fles verkocht wordt (49 aangevuld) en winkels waar hij gezien is (146 flessen). Antwoorden worden bewaard, zodat opnieuw draaien snel is.
- Bij een fles staat nu "Verkocht in" en "Gezien bij" (bijvoorbeeld Delhaize, Carrefour).
- Flessen die in de Benelux verkocht worden, staan bij gelijke score eerder in de lijst.

### Gewijzigd
- Regio bekend voor 276 in plaats van 234 flessen: blends (Johnnie Walker, Chivas Regal, Ballantine's, ...), Amerikaanse merken, en nieuwe regio's Canada, India, Taiwan en Frankrijk.

### Bekend
- 153 flessen hebben geen alcoholpercentage. Open Food Facts heeft het ook niet; de app toont dan "—" in plaats van een gok.

## [0.28.0] - 2026-12-13

### Toegevoegd
- Zoeken in gewone taal: smaakwoorden ("rokerig", "turf", "fruitig", "zoet", "kruidig", "houtig"), leeftijd ("12 jaar", "18 years") en prijs ("onder 50 euro", "vanaf 80", "goedkoop") werken als filter. Boven de resultaten staat hoe de zoekvraag is begrepen ("Gezocht op: rook · 12 jaar").
- Flessen zonder smaakprofiel tellen als rokerig als ze van Islay komen of van een bekende turfmaker (Laphroaig, Ardbeg, Lagavulin, Caol Ila, Kilchoman, Bowmore, Talisker en andere).

### Gewijzigd
- De soort weegt zwaarder dan het vat: "bourbon" toont eerst echte bourbons, niet Schotse whisky op bourbonvaten.

## [0.27.0] - 2026-12-13

### Gerepareerd
- Geen dubbele flessen meer. Elf voorbeeldflessen (zoals Lagavulin 16 en Ardbeg 10) stonden er ook als product in; ze zijn nu één fles, met de echte foto, barcodes en inhouden. Oude ids in wensenlijst, collectie en scores blijven werken.
- "Black Label" zonder merk hoort nu bij Johnnie Walker; "Ardbeg Ten Years Old" en "Ardbeg 10" zijn één fles; regionamen in de productnaam (Speyside, Highland) maken geen aparte fles meer. 416 → 407 producten.
- Prijzen, acties en meldingen die op het product-id staan, verschijnen bij de samengevoegde fles; in beheer staat elke fles ook maar één keer.
- `scripts/tiles.py` en `scripts/clean.py` geven na elkaar exact hetzelfde `products.json`.

### Toegevoegd
- Automatische tests in de repo (`tests/`, `npm test`): 18 browsertests voor app, beheer, prijs melden en goedkeuren, prijsalerts, offline, toegankelijkheid in licht en donker, en onveilige invoer; plus gegevenscontroles (`npm run test:data`).
- GitHub Actions draait alle tests bij elke push en pull request, met de servertests en een controle dat het opschonen stabiel is.

## [0.26.0] - 2026-12-13

### Toegevoegd
- Privacyverklaring onder Profiel → Privacy: wat Dramscan bewaart, waar, wie het ziet, wat er met etiketfoto's gebeurt, en hoe je alles wist. Werkdocument voor de lancering in `docs/PRIVACY.md`, met wat nog juridisch getoetst moet worden.
- Matigingsboodschap "Geniet, maar drink met mate. Niet onder de 18." onder een gesponsorde fles, onder prijzen met een actie en in Profiel.

### Gewijzigd
- Lettertypes (Inter, Young Serif) staan nu in de app zelf (`fonts/`, `css/fonts.css`). Er gaat geen verzoek meer naar Google Fonts, en de app laadt geen enkel bestand meer van een andere site.
- De leeftijdscheck blijft uit zoals afgesproken; `docs/PRIVACY.md` noemt hem als punt voor de lancering.

## [0.25.0] - 2026-12-13

### Toegevoegd
- Werkt offline: buiten Claude bewaart een service worker (`sw.js`) de app, de lijsten en bekeken foto's, zodat de app zonder verbinding opent.
- De flessenlijst wordt ook in de browser bewaard. Lukt laden niet, dan zie je de laatst bewaarde lijst met de melding "Offline: je ziet de flessenlijst van …" en een knop Vernieuwen.
- Lukt laden niet en is er nog geen bewaarde lijst, dan staat er een duidelijke melding met "Opnieuw proberen" in plaats van stil alleen 15 voorbeeldflessen. Komt de verbinding terug, dan laadt de lijst vanzelf opnieuw.

## [0.24.0] - 2026-12-13

### Gewijzigd
- Productfoto's staan niet meer in zeven grote fotobladen (samen 5,8 MB, ca. 0,9 MB per blad), maar als één klein bestand per fles (`t/<ean>.webp`, gemiddeld 7 kB, samen 3,1 MB). De app laadt een foto pas als de fles in beeld komt. Zoeken en scrollen door 60 flessen kost nu ca. 0,23 MB aan foto's in plaats van een of meer bladen van 0,9 MB.
- `scripts/tiles.py` maakt de tegels per product en zet het pad in `products.json`; `scripts/sprite.py` en de map `sp/` zijn weg.

## [0.23.0] - 2026-12-13

### Toegevoegd
- Prijsalerts in de app: zakt een fles op je wensenlijst onder jouw grens, dan zie je dat in een melding op de startpagina, een teller bij Wensen en een korte melding bij het openen.

### Gewijzigd
- Beloftes kloppen nu met wat de app doet: "krijg een seintje" is "zie meteen wanneer een fles onder jouw prijs zakt" (berichten op je telefoon vragen een eigen server en komen later); de startpagina belooft niet meer "waar hij het goedkoopst is".
- Prijzen op de wensenlijst met centen.

## [0.22.0] - 2026-12-13

### Toegevoegd
- Prijs melden: bij elke fles kun je een prijs doorgeven die je in een winkel zag (winkel uit de lijst of een nieuwe met naam en plaats, prijs, inhoud, voorraad). Je ziet je eigen melding en de status: wacht op controle, goedgekeurd of niet overgenomen.
- Beheer → Inzendingen: nieuwe lijst "Prijsmeldingen" met de huidige prijs ernaast en een waarschuwing bij meer dan 30% verschil. Goedkeuren zet de prijs in de app; een onbekende winkel wordt daarbij aangemaakt. Het rode getal bij Inzendingen telt prijsmeldingen mee.

### Gewijzigd
- Winkelprijzen worden met centen getoond (€ 34,95 in plaats van € 35); een winkel zonder bekende afstand toont geen "0 km".

## [0.21.0] - 2026-12-13

### Toegevoegd
- Whiskyregio voor 241 flessen uit de productlijst, via een vaste koppeling van merk naar regio in `scripts/clean.py` (Wikidata geeft alleen bestuurlijke regio's zoals "Moray"). Voorbeeld: Islay telt nu 29 flessen in plaats van 5.
- Nieuwe regiotegels Lowland en Amerika (bourbon, Tennessee, rye).

### Gewijzigd
- Het regiofilter groepeert de rest als Blend, Schotland of Overig in plaats van vage keuzes als "Whisky" en "Scotch".
- In de flesdetails staat het type (bijv. Bourbon, Blend) los van de regio.

## [0.20.0] - 2026-12-13

### Gewijzigd
- Zoeken vergeeft typfouten: "lagavullin", "laphroig", "glenlivit", "bowmor" en "cardu" vinden de juiste fles. Ook losse woorden ("glen livet") en bekende varianten ("johnny walker", "jack daniels", "jd", "ierse") werken.
- Letterlijke treffers staan bovenaan, treffers bij benadering daaronder. Ook voor distilleerderijen.

## [0.19.0] - 2026-12-13

### Gewijzigd
- Productlijst opgeschoond met het nieuwe `scripts/clean.py` (673 → 416 producten):
  - 59 producten weg die geen whisky zijn: frisdrankmixen en blikjes, gearomatiseerde likeuren (honey, apple, fire), sauzen, koekjes, muesli.
  - 198 dubbele flessen samengevoegd: dezelfde fles in een andere inhoud is nu één product met alle inhouden (bijv. "5 cl – 1,5 l"). Alle barcodes blijven vindbaar.
  - Merknamen gelijkgetrokken (JACK DANIEL'S, Jack Daniel‘s → Jack Daniel's) en 28 ontbrekende merken aangevuld uit de naam.
  - Namen zonder inhoud, percentage of etiketresten ("sans âge 150 cl", "( 36,32 Eur / Liter)", "12-ročná").
  - Leeftijd uit de naam gehaald waar die erin stond ("Chivas Regal 12").
  - 79 producten zonder merk of herkenbare naam ("Whisky") staan niet meer in lijsten, maar zijn wel te vinden op barcode.
- Wensen, collectie en beoordelingen van samengevoegde flessen worden automatisch overgezet naar de samengevoegde fles.
- Beheer: prijzenimport en zoeken herkennen ook de barcodes van samengevoegde inhouden.

## [0.18.1] - 2026-12-13

### Opgelost
- De ronde scanknop onderin opent nu direct de camera, vanaf elk tabblad. Eerder schakelde hij alleen naar de startpagina en deed hij daar niets.

## [0.18.0] - 2026-12-13

### Toegankelijkheid
- Vensters (fles, beoordelen, filters) hebben een naam voor schermlezers, zetten de focus erin, maken de achtergrond onbereikbaar zolang ze open zijn en geven de focus bij sluiten terug aan de knop waarmee je ze opende.
- Kennismaking: focus start op "Volgende", bladeren kan met de pijltoetsen, de rest van de app is onbereikbaar tot je verder gaat. De leeftijdsvraag zet de focus op het eerste veld.
- Beoordelingsschuif leest score én woord voor ("88, Erg goed").
- "Minder beweging" in iOS zet animaties en vloeiend scrollen uit; hoog-contrastmodus krijgt zichtbare randen.
- Gecontroleerd met axe-core (WCAG 2.2 AA) op alle schermen, licht en donker: geen fouten meer. Contrast van hulpteksten voldoet.

### Toegevoegd
- `docs/TESTPLAN.md`: testplan voor echte iPhone en iPad (eerste start, navigatie, camera, zoeken, beoordelen, beginscherm, beheer, toegankelijkheid) met meldformulier.

## [0.17.0] - 2026-12-13

### Toegevoegd
- Beheer → Prijzen: prijzen importeren uit een CSV-bestand of door cellen uit Excel te plakken. Herkent kolommen (product/barcode, prijs, voorraad, slijterij), puntkomma, komma of tab, euroteken en Nederlandse notatie (1.125,00), UTF-8 en Windows-codering.
- Controle vóór opslaan: per regel het gevonden product en de status (nieuw, wijzigt met oude prijs, gelijk, dubbel, fout met reden). Alleen nieuwe en gewijzigde regels worden opgeslagen.
- Voorbeeldbestand om te downloaden; op de telefoon wordt de controle als kaarten getoond.

## [0.16.0] - 2026-12-13

### Gewijzigd
- Minder prototype-teksten in beeld: geen "voorbeelddata"-regels meer onder de startpagina en flessen, geen "(demo)" in knoppen en meldingen.
- Alles over wat echt, voorbeeld of nagebootst is staat nu op één plek: Profiel → "Over deze proefversie", als korte lijst.
- Collector en verificatie tonen één bescheiden regel dat er niets wordt afgerekend of dat de verificatie wordt nagebootst.

## [0.15.0] - 2026-12-13

### Toegevoegd
- Kennismaking: drie korte introschermen (scannen, prijzen, collectie) met eigen illustraties, punten, "Volgende" en "Overslaan". Wordt eenmalig getoond.
- Vernieuwde leeftijdscheck: geboortedatum met keuzelijsten (dag, maand, jaar), controle op 18+ en een duidelijke melding.

### Opmerking
- De leeftijdscheck staat nog uit, zoals gevraagd. Bekijken kan met `?leeftijd` achter het adres.

## [0.14.0] - 2026-12-13

### Gewijzigd
- Beoordelen vernieuwd: grote scorering met een woord erbij (van "Niet voor mij" tot "Uitzonderlijk"), een dikke schuif met kleurverloop en − / + knoppen voor één punt, smaakwoorden als grote knoppen met vinkje, notities met voorbeelden.
- De knoppenbalk onderaan formulieren sluit nu precies aan op de onderrand.

## [0.13.0] - 2026-12-13

### Toegevoegd
- Zoekfilters: "Op voorraad", Soort of regio, Leeftijd (10+, 12+, 15+, 18+) en Prijs in de buurt. Elk filter opent een keuzevenster met grote knoppen en aantallen; keuzes zonder resultaten zijn uitgeschakeld.
- Aantal resultaten boven de lijst, met "Filters wissen"; een lege uitkomst legt uit wat je kunt doen.

### Gewijzigd
- Regiotegels op het startscherm zetten nu het regiofilter in plaats van een zoekterm.

## [0.12.0] - 2026-12-13

### Gewijzigd
- Eén lijn in flesafbeeldingen: alle 673 productfoto's opnieuw opgebouwd (`scripts/tiles.py`) met de hele fles in beeld op een lichte tegel; witte achtergronden weggeknipt, andere foto's afgerond met schaduw en bijgestelde helderheid. Getekende flessen staan op dezelfde tegel.
- Productnamen uit de database opgeschoond: geen woorden in hoofdletters meer en geen herhaald alcoholpercentage of inhoud aan het eind.
- Lange waarden in het feitenblok (zoals "Tennessee") worden kleiner gezet in plaats van midden in het woord af te breken.

## [0.11.0] - 2026-12-13

### Gewijzigd
- Scannen: de foto staat in een zoeker met hoekmarkeringen en een bewegende scanlijn tijdens het lezen; het resultaat staat bovenaan in plaats van onder de introductie.
- Kandidaten tonen een zekerheidsbalk; wat op het etiket gelezen is staat apart.
- Mislukte scan: duidelijke melding met knoppen "Opnieuw scannen" en "Zoeken".

## [0.10.0] - 2026-12-13

### Toegevoegd
- Collectie: verdeling per regio als gekleurde balk.
- Profiel: tellers voor wensenlijst, collectie en beoordelingen (tik om te openen); "Past bij jou" met matchringen.

### Gewijzigd
- Wensenlijst toont hoeveel de prijs nog boven je alert zit.
- Collectie toont "Geen waarde" in plaats van een streepje.
- "Over deze app" is inklapbaar; "Alles wissen" is als gevaarlijke actie gemarkeerd.

## [0.9.0] - 2026-12-13

### Toegevoegd
- Distilleerderijpagina met een kop in huisstijl en een getekende koperen pot still (zolang er geen foto is).
- Whiskyglas naast de fles in de introductie op het startscherm.

### Gewijzigd
- De kop van een flespagina krijgt de kleur van de whisky.
- Lege wensenlijst en collectie leggen uit waar ze voor zijn en hebben knoppen naar Zoeken en Scannen.

## [0.8.0] - 2026-12-13

### Toegevoegd
- Startscherm: "Ontdek per regio" met gekleurde regiotegels (tik = zoeken op die regio) en een schuifbare rij "Hoogst gewaardeerd" met flessenkaarten.
- Scores als ring in zoekresultaten, kaarten en op de flespagina.
- Bij prijzen in de buurt springt de laagste prijs eruit met een label en groene prijs.

## [0.7.0] - 2026-12-13

### Toegevoegd
- Beheeromgeving op iPad en tablet: zijbalk met iconen en grote knoppen, een bredere werkruimte, en op een liggende iPad het formulier naast de lijst (slijterijen, prijzen, acties, product bewerken).
- Iconen bij de onderdelen van de beheeromgeving.

### Gewijzigd
- Tabellen in de beheeromgeving worden kaarten met grote knoppen als er weinig ruimte is (telefoon, staande iPad), zodat je niet meer zijwaarts hoeft te scrollen.

## [0.6.0] - 2026-12-13

### Toegevoegd
- iPad- en tabletindeling (vanaf 768 px): zijbalk met grote knoppen en een opvallende Scan-knop bovenaan, bredere inhoud, flessenlijsten in twee kolommen (vanaf 1000 px) en vensters in het midden van het scherm.

### Gewijzigd
- Duidelijkere knoppen op de telefoon: grote Scan- en Zoek-knop op het startscherm, drie grote actieknoppen met icoon bij een fles (Beoordelen, Wensenlijst, Collectie) die laten zien of de fles al bewaard is, en Opslaan/Annuleren in een vaste balk onderaan formulieren.
- Grotere aanraakvlakken voor tabbalk, sorteerknoppen, smaaktags en sluitknop.

## [0.5.0] - 2026-12-13

### Toegevoegd
- Eigen logo en app-icoon (`icons/`), favicon en een webmanifest, zodat de app als app op het beginscherm kan worden gezet.
- Openingsscherm met logo.

### Gewijzigd
- Nieuwe huisstijl: vaste bovenbalk met logo, accountknop en opslagstatus; tabbalk met een ronde scanknop in het midden; lijsten als gegroepeerde kaarten; bladvenster met greep; profiel als instellingenlijst met iconen.
- Beheeromgeving in dezelfde stijl, met logo.

## [0.4.0] - 2026-12-12

### Toegevoegd
- Beheeromgeving (`admin.html`) voor de eigenaar en Editors: overzicht, inzendingen modereren, producten corrigeren of verbergen, slijterijen, prijzen en voorraad, acties en sponsoring.
- Acties boven 25% korting kunnen niet worden opgeslagen (Alcoholwet).
- De app leest slijterijen, prijzen, acties, sponsoring en catalogus uit de beheeromgeving; zonder beheerdata blijft de voorbeelddata staan.
- Nieuwe flessen van gebruikers gaan naar de moderatie.
- Link naar de beheeromgeving onder Profiel, alleen voor beheerders.

### Gewijzigd
- Niet-geverifieerde gebruikers zien de gewone prijs; de actieprijs pas na leeftijdsverificatie.

## [0.3.0] - 2026-12-12

### Toegevoegd
- 291 whiskydistilleerderijen uit Wikidata (land, streek of eiland, oprichtingsjaar, eigenaar, website, Wikipedia), te zoeken onder Zoeken.
- Fleskaart toont de bijbehorende distilleerderij; de distilleerderij toont haar flessen in de database.
- `scripts/dist.py` kan met `DRAMSCAN_PHOTOS=0` alleen de gegevens ophalen.

### Bekend
- Nog geen foto's van distilleerderijen: Wikimedia Commons beperkte de verzoeken. Het script haalt ze op met maker en licentie zodra het wel lukt.

## [0.2.0] - 2026-12-12

### Toegevoegd
- Eigen backend (`server/`): serveert de app en doet labelherkenning via de Claude API (`/api/scan`), met limiet per IP-adres en tests.
- CHANGELOG en versienummer in de app (Profiel).
- Werkwijze voor versiebeheer in de README.
- Platform-laag (`js/platform.js`): kiest per omgeving opslag (account in Claude of browser) en labelherkenning (Claude of eigen backend).

### Gewijzigd
- Code opgesplitst in `css/app.css`, `js/data.js`, `js/scan-prompt.js`, `js/platform.js` en `js/app.js`.

## [0.1.0] - 2026-12-12

### Toegevoegd
- Prototype van de app: labelscan met beeldherkenning, fleskaart met smaakprofiel, prijzen bij slijterijen, beoordelen, wensenlijst met prijsalert, collectie met marktwaarde, Collector-abonnement (demo).
- Reclameregels: gesponsorde content en aanbiedingen pas na leeftijdsverificatie, acties boven 25% korting verborgen.
- Productdatabase met 673 whiskyflessen en foto's uit Open Food Facts; zoeken op naam, merk, soort en barcode.
- Scripts om de data opnieuw op te bouwen.

### Gewijzigd
- Leeftijdspagina bij de start tijdelijk uitgezet.

[Unreleased]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.33.0...HEAD
[0.33.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.32.0...v0.33.0
[0.32.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.31.0...v0.32.0
[0.31.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.30.1...v0.31.0
[0.30.1]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.30.0...v0.30.1
[0.30.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.25.0...v0.26.0
[0.25.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.18.1...v0.19.0
[0.18.1]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.18.0...v0.18.1
[0.18.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mfthoogenbosch-create/dramscan/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/mfthoogenbosch-create/dramscan/releases/tag/v0.1.0
