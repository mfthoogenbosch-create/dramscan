/* Voorbeelddata: 15 flessen met smaakprofiel, slijterijen, acties en sponsoring.
   ean: de barcode van dezelfde fles in products.json; de app voegt ze samen tot één fles (foto, barcodes en inhouden van het product). */
const CAT=[
 {id:'sb15',n:'Springbank 15',d:'Springbank',reg:'Campbeltown',age:15,abv:46,cask:'Sherry',rrp:125,sc:90,t:[2,4,3,3,4],liq:'#9a4a1c',lab:'#f2ead8',val:[150,190,9,'nov 2026']},
 {id:'sb10',n:'Springbank 10',d:'Springbank',reg:'Campbeltown',age:10,abv:46,cask:'Bourbon/sherry',rrp:75,sc:87,t:[2,3,3,2,3],liq:'#c88a3a',lab:'#f2ead8',val:[80,105,14,'nov 2026']},
 {id:'lag16',ean:'5000281003627',n:'Lagavulin 16',d:'Lagavulin',reg:'Islay',age:16,abv:43,cask:'Bourbon',rrp:79,sc:88,t:[5,2,3,2,3],liq:'#8a3d14',lab:'#efe4c8',val:null},
 {id:'ard10',ean:'5010494195286',n:'Ardbeg 10',d:'Ardbeg',reg:'Islay',age:10,abv:46,cask:'Bourbon',rrp:52,sc:87,t:[5,2,2,3,2],liq:'#d9c46a',lab:'#1f3a24',val:null},
 {id:'lap10',ean:'5010019640260',n:'Laphroaig 10',d:'Laphroaig',reg:'Islay',age:10,abv:40,cask:'Bourbon',rrp:42,sc:84,t:[5,1,2,2,2],liq:'#c99a3e',lab:'#f5f1e6',val:null},
 {id:'tal10',ean:'5000281038094',n:'Talisker 10',d:'Talisker',reg:'Skye',age:10,abv:45.8,cask:'Bourbon',rrp:45,sc:85,t:[4,2,2,4,2],liq:'#c9802e',lab:'#2b2b2b',val:null},
 {id:'gfc15',ean:'5018066154617',n:'Glenfarclas 15',d:'Glenfarclas',reg:'Speyside',age:15,abv:46,cask:'Sherry',rrp:72,sc:86,t:[1,4,4,3,3],liq:'#9b4b1a',lab:'#e8dcc2',val:null},
 {id:'gd12',ean:'5060088791646',n:'GlenDronach 12',d:'GlenDronach',reg:'Highland',age:12,abv:43,cask:'Sherry',rrp:55,sc:84,t:[0,4,4,2,3],liq:'#8f3e17',lab:'#2a1f1a',val:null},
 {id:'hp12',n:'Highland Park 12',d:'Highland Park',reg:'Orkney',age:12,abv:40,cask:'Sherry',rrp:40,sc:83,t:[2,3,3,2,2],liq:'#c07a30',lab:'#7a1f1f',val:null},
 {id:'gm10',ean:'5010494560282',n:'Glenmorangie 10',d:'Glenmorangie',reg:'Highland',age:10,abv:40,cask:'Bourbon',rrp:39,sc:82,t:[0,4,3,1,2],liq:'#e3b250',lab:'#f3ead6',val:null},
 {id:'bun12',ean:'5029704217366',n:'Bunnahabhain 12',d:'Bunnahabhain',reg:'Islay',age:12,abv:46.3,cask:'Sherry',rrp:55,sc:86,t:[1,3,3,2,3],liq:'#b8692a',lab:'#e6d7b3',val:null},
 {id:'kmb',ean:'5060210700522',n:'Kilchoman Machir Bay',d:'Kilchoman',reg:'Islay',age:null,abv:46,cask:'Bourbon/sherry',rrp:50,sc:85,t:[4,3,2,2,2],liq:'#e0bf6a',lab:'#f4efe3',val:null},
 {id:'rb12',ean:'5011007008345',n:'Redbreast 12',d:'Midleton',reg:'Ierland',age:12,abv:40,cask:'Sherry',rrp:58,sc:86,t:[0,4,3,3,3],liq:'#c27a2c',lab:'#9e1b1b',val:null},
 {id:'nftb',ean:'3700597302378',n:'Nikka From the Barrel',d:'Nikka',reg:'Japan',age:null,abv:51.4,cask:'Blend',rrp:42,sc:85,t:[1,3,3,4,3],liq:'#b0602a',lab:'#e9e4d8',val:null},
 {id:'aab',n:"Aberlour A'bunadh",d:'Aberlour',reg:'Speyside',age:null,abv:60.5,cask:'Oloroso',rrp:78,sc:87,t:[0,4,4,4,4],liq:'#7d2c10',lab:'#d9c08a',val:[85,120,6,'okt 2026']}
];
const TASTE=['Rook','Fruit','Zoet','Kruid','Hout'];
const TAGS=['vanille','honing','rozijn','turf','zilt','citrus','chocolade','peper','noten','appel'];
const SHOPS=[
 {n:'Slijterij De Eikenhoek',c:'Den Haag',km:1.2},
 {n:'Wijn & Gedistilleerd Vos',c:'Den Haag',km:2.8},
 {n:'Slijterij Het Vat',c:'Zoetermeer',km:9.4},
 {n:'Dram & Co',c:'Rotterdam',km:21},
 {n:'Malt Corner',c:'Antwerpen',km:96}
];
/* Promoties van slijterijen: >25% korting wordt niet getoond (Alcoholwet) */
const PROMO=[{b:'ard10',s:1,pct:15},{b:'lag16',s:0,pct:30}];
const SPONSOR={b:'bun12',by:'Importeur (demo)'};
