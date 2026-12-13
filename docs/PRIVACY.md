# Privacy en regels voor alcoholreclame

Dit is een werkdocument voor de lancering. Het is geen juridisch advies: laat de punten met **Nog doen** nakijken door een jurist voordat Stillwood openbaar wordt.

## Privacyverklaring in de app

Onder **Profiel → Privacy** staat een korte privacyverklaring (`showPrivacy()` in `js/app.js`). Daarin staat:

| Gegeven | Waar | Wie ziet het |
| --- | --- | --- |
| Wensenlijst, collectie, beoordelingen, eigen flessen | In het account (in Claude) of alleen in de browser | Alleen de gebruiker |
| Gemelde prijzen (winkel, plaats, prijs, datum) | `submissions/<uid>` | Beheerder; na goedkeuring is de prijs openbaar, zonder naam |
| Toegevoegde flessen | `submissions/<uid>` | Beheerder; na goedkeuring in de gezamenlijke lijst, zonder naam |
| Geboortedatum | Account of browser | Alleen de gebruiker; alleen als de leeftijdscheck aanstaat |
| Foto van een etiket | Niet bewaard | Gaat eenmalig naar Claude (in Claude) of via `server/` naar de Claude API |

Wat Stillwood **niet** doet: geen locatie opvragen, geen volgcookies, geen analysediensten, geen advertentienetwerken. Sinds v0.26.0 staan de lettertypes in de app zelf (`fonts/`), zodat er geen verzoek naar Google Fonts meer gaat (Google zag daarbij het IP-adres van de bezoeker).

Verwijderen: **Alles wissen** in Profiel wist de eigen gegevens. Een gemelde prijs of fles die al is goedgekeurd blijft in de gezamenlijke lijst, zonder naam.

### Nog doen voor de lancering
- Naam, adres en contact-e-mail van de verantwoordelijke in de verklaring zetten (AVG art. 13).
- Grondslag per gegeven vastleggen (uitvoering overeenkomst; voor de leeftijdscheck: wettelijke plicht of gerechtvaardigd belang).
- Verwerkersovereenkomsten met de hosting en met Anthropic (labelherkenning via de API).
- Bewaartermijn voor meldingen bepalen, bijvoorbeeld afgewezen meldingen na 90 dagen wissen.
- Bij eigen hosting: serverlogs (IP-adressen) kort bewaren of anonimiseren.
- Op verzoek inzage en verwijderen van meldingen kunnen regelen in Beheer.

## Leeftijdscheck

De leeftijdscheck staat op verzoek **uit** (`GATE=false` in `js/app.js`; bekijken met `?leeftijd`). Zonder geverifieerde leeftijd ziet een gebruiker geen gesponsorde fles en geen actiekorting: reclame blijft dus achter de leeftijdscheck.

**Nog doen:** de leeftijdscheck aanzetten vóór de lancering. Een geboortedatum invullen geldt in de Reclamecode als minimale drempel; voor de verkoop van alcohol is echte verificatie nodig, maar Stillwood verkoopt zelf niet.

## Alcoholreclame (Nederland en België)

Al geregeld in de app:
- **Kortingen:** acties van meer dan 25% worden niet getoond (Alcoholwet art. 20a, buiten de horeca). De beheeromgeving weigert ze al bij invoer.
- **Gesponsorde fles:** altijd gelabeld als "Gesponsord", maximaal één per scherm, nooit van invloed op scores, alleen zichtbaar na de leeftijdscheck.
- **Matigingsboodschap:** "Geniet, maar drink met mate. Niet onder de 18." staat onder een gesponsorde fles, onder prijzen met een actie en in Profiel (`MOD` in `js/app.js`).

Nog doen (laten toetsen):
- **Nederland:** de Reclamecode voor Alcoholhoudende Dranken (STIVA) vraagt de boodschap "Geniet, maar drink met mate" met het "Niet onder de 18"-logo in alcoholreclame. Controleer de exacte vorm en of het officiële logo nodig is.
- **België:** daar geldt het Convenant over reclame voor alcoholhoudende dranken (de Arnoldus-code). Controleer welke matigingszin daar verplicht is en of die per taal (NL/FR) moet verschillen.
- Geen reclame richten op minderjarigen, en geen claims over gezondheid of prestaties (de app doet dat nu niet).
- Teksten voor adverteerders (gesponsorde flessen, acties) vooraf laten controleren.
