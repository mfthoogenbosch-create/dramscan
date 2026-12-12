/* Prompt voor labelherkenning. Gedeeld door de app (Claude-platform) en de server (eigen backend). */
(function(root){
  function scanPrompt(catalog){
    return `Je bent de labelherkenning van een whisky-app. Bekijk de foto van een flesetiket.
1. Lees de tekst die de exacte versie bepaalt: naam, distilleerderij, leeftijd, jaargang, vat, ABV, bottelaar.
2. Vergelijk met deze catalogus (id: omschrijving):
${catalog}
3. Geef maximaal 3 kandidaten uit de catalogus die echt kunnen kloppen, met zekerheid 0-1. Een andere leeftijd of editie is GEEN match.
Antwoord alleen met JSON, zonder uitleg:
{"isBottle":true|false,"read":"korte samenvatting van wat je op het etiket leest","candidates":[{"id":"...","conf":0.9}],"guess":{"name":"","brand":"","distillery":"","bottler":"","region":"","age":null,"abv":null,"cask":"","barcode":""}}
Vul guess altijd in met wat je leest, ook als er een kandidaat is. barcode alleen als de cijfers leesbaar zijn.`;
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={scanPrompt};else root.scanPrompt=scanPrompt;
})(this);
