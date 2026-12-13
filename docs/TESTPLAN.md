# Testplan: Stillwood op een echte iPhone en iPad

Dit plan vult aan wat in de browser al automatisch getest wordt. Op een echt toestel kun je dingen zien die een emulator mist: de camera, het toetsenbord, de notch en de thuisbalk, aanraken met je duim, Safari-eigenaardigheden en echte lichtomstandigheden.

**Duur:** ongeveer 30 minuten per toestel.
**Hoe afvinken:** zet een `x` tussen de haakjes, of print de pagina. Noteer bij elke fout het nummer (bijv. **C3**) in het meldformulier onderaan.

## Voorbereiding

- [ ] **V1** Noteer het toestel en de iOS-versie: Instellingen → Algemeen → Info.
- [ ] **V2** Open de app-link in Safari en log in bij Claude.
- [ ] **V3** Test één keer in **licht** en één keer in **donker** (Instellingen → Weergave).
- [ ] **V4** Zet de tekstgrootte één keer op groot (Instellingen → Weergave → Tekstgrootte, twee stappen groter) en loop de hoofdschermen nog eens snel na.
- [ ] **V5** Wil je de kennismaking opnieuw zien, gebruik dan Profiel → Alles wissen.

## A. Eerste start

| # | Doe dit | Verwacht |
| --- | --- | --- |
| A1 | Open de app voor het eerst | Drie introschermen. Vegen en "Volgende" werken allebei, de puntjes lopen mee. |
| A2 | Tik op "Overslaan" | De intro sluit en de startpagina verschijnt. |
| A3 | Herlaad de pagina | De intro komt niet terug. |
| A4 | Open de link met `?leeftijd` erachter | Leeftijdsvraag na de intro. Met een datum onder 18 jaar verschijnt een melding; met een geldige datum ga je verder. |
| A5 | Kijk naar de bovenkant en onderkant van het scherm | Niets valt achter de notch, het Dynamic Island of de thuisbalk. |

## B. Navigatie en layout

| # | Doe dit | Verwacht |
| --- | --- | --- |
| B1 | Tik op alle vijf de knoppen onderin (iPhone) of in de zijbalk (iPad) | Elk tabblad opent direct, het actieve tabblad is gemarkeerd. |
| B2 | Scroll op elk tabblad helemaal naar onderen | De laatste inhoud valt niet onder de navigatiebalk. |
| B3 | Probeer op elk scherm zijwaarts te vegen | Het scherm schuift niet opzij (geen horizontale scroll). |
| B4 | iPad: draai van staand naar liggend en terug | De layout past zich aan; op liggend staan lijsten in twee kolommen. |
| B5 | iPad: gebruik Split View met een andere app (⅓ en ½) | De app schakelt netjes naar telefoonweergave en is bruikbaar. |
| B6 | Tik op knoppen met je duim, ook in de hoeken | Je raakt steeds de bedoelde knop, niet die ernaast. |

## C. Scannen (camera)

| # | Doe dit | Verwacht |
| --- | --- | --- |
| C1 | Tik op "Scan etiket" | De camera opent direct. De eerste keer vraagt iOS om toestemming. |
| C1b | Tik op de ronde scanknop onderin, vanaf elk tabblad | De camera opent direct. |
| C2 | Weiger toestemming of tik in de camera op "Annuleer" | Je staat weer op de startpagina en kunt Zoeken gebruiken. Er blijft geen leeg of vastgelopen scherm achter. |
| C3 | Geef toestemming en fotografeer een fles in goed licht | Je ziet de voortgangsstappen en daarna de fles of een paar kandidaten. |
| C4 | Fotografeer in slecht licht of schuin | Er komt een resultaat met lagere zekerheid, of een nette foutmelding. |
| C5 | Fotografeer een barcode op de fles | Het product wordt gevonden als het in de lijst staat. |
| C6 | Tik op "Nieuwe scan" | Je kunt direct opnieuw scannen. |

## D. Zoeken en filters

| # | Doe dit | Verwacht |
| --- | --- | --- |
| D1 | Tik in het zoekveld | Het toetsenbord bedekt het veld niet, de pagina zoomt niet in. |
| D2 | Typ "lagavulin" | Resultaten verschijnen terwijl je typt. |
| D3 | Zet de filters regio, leeftijd, prijs en "op voorraad" | Het aantal resultaten klopt met de lijst. "Filters wissen" zet alles terug. |
| D4 | Tik op een regio-tegel op de startpagina | Zoeken opent, gefilterd op die regio. |
| D5 | Open een fles en sluit het venster met × of door op de donkere achtergrond te tikken | Het venster sluit en je staat weer in de lijst op dezelfde plek. (Omlaag vegen om te sluiten zit er nog niet in.) |

## E. Fles, beoordelen en lijsten

| # | Doe dit | Verwacht |
| --- | --- | --- |
| E1 | Open een fles | Foto of illustratie, feiten, smaakprofiel en prijzen zijn leesbaar. |
| E2 | Tik op "Beoordelen", sleep de schuif en gebruik − en + | De ring en het woord ("Uitzonderlijk" enz.) lopen mee. |
| E3 | Vul neus en smaak in met het toetsenbord open | De knop "Opslaan" blijft zichtbaar. |
| E4 | Sla op en open de fles opnieuw | Jouw score en notities staan er nog. |
| E5 | Zet een fles op je wensenlijst met een prijsalert | Wensen toont "nog € X tot alert". |
| E6 | Zet een fles in je collectie | De collectie toont de fles, de regio-balk en de waarde. |
| E7 | Sluit Safari helemaal af en open de app opnieuw | Wensen, collectie en beoordelingen zijn bewaard. |

## F. Op het beginscherm

| # | Doe dit | Verwacht |
| --- | --- | --- |
| F1 | Safari → Deel → Zet op beginscherm | Het Stillwood-icoon is scherp en heeft de juiste naam. |
| F2 | Open de app vanaf het beginscherm | Hij opent zonder Safari-balken; de bovenrand heeft de juiste kleur. |

> Let op: in de Claude-weergave draait de app in een kader. Daar geeft "Zet op beginscherm" mogelijk een snelkoppeling naar Claude en geen losse app. Dat is geen fout van Stillwood.

## G. Beheeromgeving (iPad)

| # | Doe dit | Verwacht |
| --- | --- | --- |
| G1 | Open `admin.html` | De zijbalk staat links, alle tabbladen werken. |
| G2 | Voeg een slijterij toe en voer een prijs in | Na opslaan staat de prijs in de lijst. |
| G3 | Plak bij Prijzen → Prijzen importeren een paar regels uit Numbers of Excel | De controletabel toont per regel nieuw, wijzigt of fout. |
| G4 | Kies een CSV-bestand uit Bestanden of iCloud Drive | Het bestand wordt ingelezen. |
| G5 | Probeer een actie met 30% korting | De beheeromgeving weigert dit met de melding over de Alcoholwet. |
| G6 | Open de app en zoek de fles uit G2 | De prijs van de slijterij is zichtbaar. |

## H. Toegankelijkheid (kort)

| # | Doe dit | Verwacht |
| --- | --- | --- |
| H1 | Zet VoiceOver aan (zeg "Hé Siri, zet VoiceOver aan") en veeg door de startpagina | Knoppen hebben begrijpelijke namen, niet "knop" of "afbeelding". |
| H2 | Gebruik grote tekst (zie V4) | Tekst valt nergens af en knoppen overlappen niet. |
| H3 | Lees de grijze hulpteksten buiten in daglicht | Ze zijn nog leesbaar. |

## Meldformulier

Kopieer dit per gevonden probleem:

```
Nummer:        (bijv. C3)
Toestel/iOS:   (bijv. iPhone 15, iOS 26.1)
Licht/donker:
Wat deed je:
Wat zag je:    (schermafbeelding: zijknop + volume omhoog)
Wat verwachtte je:
```

Lever de meldingen in als GitHub-issue in de repository, of plak ze in de chat, dan pakken we ze op.

## Uitslag

| Toestel | iOS | Datum | Licht | Donker | Fouten (nummers) |
| --- | --- | --- | --- | --- | --- |
| | | | ☐ | ☐ | |
| | | | ☐ | ☐ | |
