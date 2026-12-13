/* Stillwood-app. Leest data.js, platform.js en scan-prompt.js. */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=v=>'€ '+Math.round(v).toLocaleString('nl-NL');
const eur2=v=>'€ '+(+v).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%9973;return h};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- state ---------- */
const VERSION='0.33.0';
const KEY='stillwood-v1';
/* Voorheen Dramscan: bewaarde gegevens onder de oude namen één keer overzetten. */
try{for(const [o,n] of [['dramscan-v1',KEY],['dramscan-cat','stillwood-cat']]){const v=localStorage.getItem(o);if(v!==null){if(localStorage.getItem(n)===null)localStorage.setItem(n,v);localStorage.removeItem(o)}}}catch(e){}
let S={dob:null,verified:false,ratings:{},wish:{},coll:{},custom:{},recent:[],collector:false};
try{const l=JSON.parse(localStorage.getItem(KEY)||'null');if(l)S={...S,...l}}catch(e){}
let store=null,dbReady=false,saving=false,again=false;
let ALIAS=new Map(),PROD=[],DIST=[],dataState='loading',LIVE=null,SH=null,BASE=null;
/* Catalogus: voorbeeldflessen + Open Food Facts + goedgekeurde inzendingen, met correcties uit beheer. */
/* list(): wat je in lijsten ziet (zonder producten zonder merk of naam); all(): alles, ook voor barcode en opgeslagen ids. */
const list=()=>all().filter(b=>!b.generic);
const all=()=>[...(BASE??=LIVE?LiveData.applyCatalog([...CAT,...PROD],LIVE.catalog):[...CAT,...PROD]),...Object.values(S.custom)];
const liveShops=()=>LIVE&&LIVE.shops.some(x=>x.active!==false);
const own=()=>[...CAT,...Object.values(S.custom)];
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function spr(r,w,ar,rad=10){
  if(typeof r==='string')return `<img class="ph" src="${esc(r)}" alt="" loading="lazy" decoding="async" width="200" height="260" style="width:${w};aspect-ratio:${ar};border-radius:${rad}px">`;
  const x=r.cols>1?r.c/(r.cols-1)*100:0,y=r.rows>1?r.r/(r.rows-1)*100:0;
  return `<span aria-hidden="true" style="display:block;flex:none;width:${w};aspect-ratio:${ar};border-radius:${rad}px;background:#f6f1ec url('${esc(r.f)}') ${x}% ${y}%/${r.cols*100}% ${r.rows*100}% no-repeat"></span>`;
}
const STILL='<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><rect width="44" height="44" rx="8" fill="var(--card)"/><path d="M14 36h16v-3c0-6-4-9-4-13v-3h3l6-5" fill="none" stroke="var(--sh2)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 36h20" stroke="var(--sh2)" stroke-width="2.2" stroke-linecap="round"/><path d="M18 17v3c0 4-4 7-4 13" fill="none" stroke="var(--sh2)" stroke-width="2.2" stroke-linecap="round"/></svg>';
const dthumb=d=>d.photo?spr(d.photo,'44px','400/250',8):STILL;
const dkey=d=>d._k??=norm(d.name).replace(/\b(distillery|distilleries|distillerie|destillerie|single malt|whisky|whiskey|scotch|co|ltd)\b/g,' ').replace(/\s+/g,' ').trim();
const dplace=d=>[d.area,d.region,d.country].filter((v,i,a)=>v&&a.indexOf(v)===i);
function distOf(b){if(!DIST.length)return null;const k=' '+norm(b.d+' '+b.n)+' ';return DIST.find(d=>{const w=dkey(d);return w.length>3&&k.includes(' '+w+' ')})||null}
/* Tidy database names: no SHOUTING words, no repeated strength or volume at the end. */
const KEEP=/^(J&B|VAT|XO|VSOP|USA|UK|NAS|II|III|IV)$/;
function tidy(n){
  let t=String(n||'').replace(/\s+/g,' ').trim();
  for(let i=0;i<3;i++)t=t.replace(/[\s,\-–]*(\d+([.,]\d+)?\s*%\s*(vol\.?|alc\.?)?|\d+([.,]\d+)?\s*(cl|ml|l|ltr|liter)\b\.?)\s*$/i,'').trim();
  return t.split(' ').map(w=>w.length>2&&/^[A-ZÀ-Ý'’.\-]+$/.test(w)&&/[A-Z]{3}/.test(w)&&!KEEP.test(w)?w[0]+w.slice(1).toLowerCase():w).join(' ')||String(n||'');
}
/* Flessenlijst laden. Lukt dat niet, dan de laatst bewaarde kopie (offline), anders een duidelijke melding met "Opnieuw proberen". */
const CATKEY='stillwood-cat';
/* Verkrijgbaar in de Benelux: volgens Open Food Facts verkocht in NL, BE of LU, of gezien bij een Benelux-winkel. */
const BNL=x=>(x.sold||[]).some(c=>c==='NL'||c==='BE'||c==='LU')||(x.stores||[]).some(s=>/delhaize|albert heijn|jumbo|colruyt|gall|mitra|cora|okay|spar\b/i.test(s));
const LAND={NL:'Nederland',BE:'België',LU:'Luxemburg',FR:'Frankrijk',DE:'Duitsland',GB:'Verenigd Koninkrijk',ES:'Spanje',IT:'Italië',US:'Verenigde Staten',CH:'Zwitserland',AU:'Australië',IE:'Ierland',JP:'Japan',IN:'India',CA:'Canada'};
const getJSON=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
async function loadData(){
  if(dataState!=='ok'){dataState='loading';if(PROD.length||tab==='search')render()}
  const [pr,dr]=await Promise.allSettled([getJSON('products.json'),getJSON('distilleries.json')]);
  let p=pr.status==='fulfilled'&&Array.isArray(pr.value)&&pr.value.length?pr.value:null,d=dr.status==='fulfilled'?dr.value:null,from='ok';
  let c=null;try{c=JSON.parse(localStorage.getItem(CATKEY)||'null')}catch(e){}
  if(p){try{localStorage.setItem(CATKEY,JSON.stringify({at:Date.now(),p,d:d||c?.d||[]}))}catch(e){}}
  else if(c?.p?.length){p=c.p;d=d||c.d;from='cache';dataAt=c.at}
  if(!p){dataState='err';render();return}
  PROD=p.map(x=>({id:'p'+x.ean,n:tidy(x.brand&&!norm(x.n).includes(norm(x.brand).split(' ')[0])?x.brand+' '+x.n:x.n),d:tidy(x.brand),reg:x.region||x.type,kind:x.type,age:x.age,abv:x.abv,ml:x.ml,ean:x.ean,alt:x.alt||[],sizes:x.sizes,generic:!!x.generic,img:x.img,src:x.src,sold:x.sold,stores:x.stores||[],bnl:BNL(x),prod:true}));
  ALIAS=new Map(PROD.flatMap(b=>b.alt.map(e=>['p'+e,b.id])));
  /* Voorbeeldfles en echt product zijn dezelfde fles: de voorbeeldfles krijgt foto, barcodes en inhouden; het product verdwijnt uit de lijst. */
  const byEan=new Map(CAT.filter(c=>c.ean).map(c=>[c.ean,c]));
  PROD=PROD.filter(b=>{const c=byEan.get(b.ean);if(!c)return true;
    Object.assign(c,{alt:b.alt,img:b.img,sizes:b.sizes,ml:b.ml,kind:b.kind,src:b.src,sold:b.sold,stores:b.stores,bnl:b.bnl});
    for(const id of [b.id,...b.alt.map(e=>'p'+e)])ALIAS.set(id,c.id);return false});
  migrateIds();
  DIST=d||[];dataState=from;BASE=null;
  render();
}
let dataAt=0;
addEventListener('online',()=>{if(dataState!=='ok')loadData()});
function dataBanner(){
  if(dataState==='err')return`<div class="alert" role="alert"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg><div><b>De flessenlijst kon niet laden</b><p>${navigator.onLine===false?'Je bent offline.':'Er ging iets mis met de verbinding.'} Je ziet nu alleen ${list().length} voorbeeldflessen.</p><div class="row"><button class="btn sm" data-act="retrydata">Opnieuw proberen</button></div></div></div>`;
  if(dataState==='cache')return`<p class="offl" role="status">Offline: je ziet de flessenlijst van ${new Date(dataAt).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}. <button class="link" data-act="retrydata">Vernieuwen</button></p>`;
  return'';
}
const pid=id=>ALIAS.get(id)||id;
const get=id=>{id=pid(id);return all().find(b=>b.id===id)};
/* Samengevoegde flessen (zelfde fles, andere inhoud): oude ids in wensen, collectie, scores en recent omzetten. */
function migrateIds(){if(!ALIAS.size)return;let ch=false;const m=id=>{const n=ALIAS.get(id);if(n)ch=true;return n||id};
  for(const k of ['wish','coll','ratings']){const o=S[k];if(!o)continue;const n={};for(const [id,v] of Object.entries(o)){const t=m(id);n[t]=n[t]&&k==='coll'?{...n[t],qty:(n[t].qty||1)+(v.qty||1)}:(n[t]||v)}S[k]=n}
  if(S.recent)S.recent=[...new Set(S.recent.map(m))];if(ch)save()}
const fmtMl=v=>v>=1000?String(v/1000).replace('.',',')+' l':v%10===0?v/10+' cl':v+' ml';
const sizeTxt=b=>b.sizes?.length>1?fmtMl(b.sizes[0])+' – '+fmtMl(b.sizes[b.sizes.length-1]):b.ml?fmtMl(b.ml):'';
async function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(!store||!dbReady)return;
  if(saving){again=true;return}
  saving=true;
  try{await store.save(S)}catch(e){}
  saving=false;if(again){again=false;save()}
}
async function initDb(){
  try{
    const st=await Platform.storage();
    if(!st)return;
    store=st;
    const v=await st.load();
    if(v){S={...S,...v};migrateIds();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
    if(S.intro&&$('#intro').classList.contains('on')){$('#intro').classList.remove('on');overlays()}
    dbReady=true;
    if(!v&&S.dob)save();
    const w=$('#who');w.title='Opgeslagen in je account';w.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8Z"/><path d="m9.5 13.5 2 2 3.5-3.5"/></svg><span>Opgeslagen</span>';
    gate();render();
  }catch(e){}
}

/* ---------- prices ---------- */
const STOCK={in:'Op voorraad',low:'Laatste flessen'};
function prices(b){
  if(liveShops()){
    const day=today();
    return LIVE.prices.filter(x=>pid(x.product)===b.id&&STOCK[x.stock||'in']).map(x=>{
      const s=LIVE.shops.find(y=>y.id===x.shop);if(!s||s.active===false||!(+x.price>0))return null;
      let p=+x.price,tag=null,hidden=null;
      const pr=LIVE.promos.find(y=>pid(y.product)===b.id&&y.shop===x.shop&&LiveData.promoActive(y,day));
      let promo=false;
      if(pr){if(+pr.pct>LiveData.MAX_PCT)hidden=+pr.pct;else{promo=true;if(S.verified){p=p*(1-pr.pct/100);tag='Actie −'+(+pr.pct)+'%'}}}
      return{s:{n:s.n,c:s.c||'',km:+s.km||0},p:Math.round(p*100)/100,stock:STOCK[x.stock||'in'],tag,hidden,promo};
    }).filter(Boolean);
  }
  if(!b.rrp)return[];
  return SHOPS.map((s,i)=>{
    const h=hash(b.id+s.n);
    if(h%5===0)return null;
    let p=b.rrp*(0.93+(h%14)/100);
    const pr=PROMO.find(x=>x.b===b.id&&x.s===i);
    let tag=null,hidden=null;
    let promo=false;
    if(pr){if(pr.pct>25)hidden=pr.pct;else{promo=true;if(S.verified){p=p*(1-pr.pct/100);tag='Actie −'+pr.pct+'%'}}}
    return{s,p:Math.round(p*100)/100,stock:h%3?'Op voorraad':'Laatste flessen',tag,hidden,promo}
  }).filter(Boolean);
}
const low=b=>{const p=prices(b);return p.length?Math.min(...p.map(x=>x.p)):null};

/* ---------- drawing ---------- */
function bottle(b,h=110,tile=false){
  if(b.img)return spr(b.img,Math.round(h*200/260)+'px','200/260',h<60?8:14);
  if(tile)return `<span class="tile" style="width:${Math.round(h*200/260)}px;border-radius:${h<60?8:14}px">${bottle(b,Math.round(h*.86))}</span>`;
  const liq=b.liq||'#b8692a',lab=b.lab||'#efe6d2';
  const dark=parseInt(lab.slice(1,3),16)<100;
  return `<svg viewBox="0 0 60 120" height="${h}" aria-hidden="true">
  <ellipse cx="30" cy="118" rx="22" ry="2.5" fill="rgba(0,0,0,.18)"/>
  <rect x="24" y="2" width="12" height="11" rx="2" fill="#2a1a14"/>
  <rect x="25" y="13" width="10" height="20" fill="${liq}" opacity=".75"/>
  <path d="M25 33 Q10 42 10 56 V112 Q10 118 16 118 H44 Q50 118 50 112 V56 Q50 42 35 33Z" fill="${liq}"/>
  <path d="M38 40 Q46 48 46 58 V110 Q46 114 43 115 H38Z" fill="rgba(0,0,0,.16)"/>
  <path d="M15 58 Q15 46 23 40 V112 H16 Q15 112 15 110Z" fill="rgba(255,255,255,.22)"/>
  <rect x="13" y="62" width="34" height="38" rx="2" fill="${lab}"/>
  <rect x="17" y="70" width="26" height="3" rx="1" fill="${dark?'#e8d9b5':'#5a1a22'}"/>
  <rect x="20" y="78" width="20" height="2" rx="1" fill="${dark?'#bfb39a':'#8a7a70'}"/>
  <rect x="22" y="84" width="16" height="2" rx="1" fill="${dark?'#bfb39a':'#8a7a70'}"/>
  <text x="30" y="96" text-anchor="middle" font-size="6" font-family="Georgia,serif" fill="${dark?'#e8d9b5':'#5a1a22'}">${b.age?esc(b.age):''}</text>
  </svg>`;
}
const ICON={
 bar:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12" stroke-width="1.6"/><path d="M10 6v12M18.5 6v12" stroke-width="2.6"/></svg>',
 scan:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.5"/></svg>',
 search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
 wish:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
 coll:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V9M10 20V5M16 20V9M3 20h18"/></svg>',
 me:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>'
};
const TABS=[['search','Zoeken'],['wish','Wensen'],['scan','Scan'],['coll','Collectie'],['me','Profiel']];
let tab='scan';

/* ---------- shell ---------- */
function navR(){
  const nA=alertHits().length;
  $('#nav').innerHTML=TABS.map(([k,l])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}${k==='scan'?' class="fab"':''}>${k==='scan'?'<i>'+ICON[k]+'</i>':ICON[k]}${l}${k==='wish'&&nA?`<span class="nb" aria-label="${nA} onder je prijsalert">${nA}</span>`:''}</button>`).join('');
  if(nA&&!alertToast&&LIVE){alertToast=true;toast(nA===1?'Prijsalert: een fles op je wensenlijst is onder je grens':'Prijsalert: '+nA+' flessen onder je grens')}
}
function render(){navR();$('#main').innerHTML=V[tab]();after[tab]?.()}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
/* Prijsalerts: flessen op je wensenlijst die nu onder jouw grens zijn. */
function alertHits(){return Object.entries(S.wish).map(([id,w])=>{const b=get(id),l=b&&low(b);return b&&w.alert&&l!=null&&l<=w.alert?{b,l,a:w.alert}:null}).filter(Boolean)}
function alertBanner(){const h=alertHits();if(!h.length)return'';const x=h[0];
  return `<button class="palert" data-tab="wish"><span class="pi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg></span><span><b>Prijsalert</b>${esc(x.b.n)} is nu ${eur2(x.l)} (jouw grens ${eur2(x.a)})${h.length>1?` · nog ${h.length-1} ${h.length===2?'fles':'flessen'}`:''}</span></button>`}
let alertToast=false;
function itemRow(b,right=''){
  return `<button class="item" data-open="${esc(b.id)}">${bottle(b,44,true)}<div><b>${esc(b.n)}</b><span>${[b.reg,b.age&&b.age+' jaar',b.abv&&b.abv+'%',sizeTxt(b)].filter(Boolean).map(esc).join(' · ')}</span></div><div class="r">${right}</div></button>`;
}

/* score ring: 50..100 fills the circle */
function ring(sc,sz=44,lo=50,col='var(--acc)'){const r=18,c=2*Math.PI*r,f=Math.max(0,Math.min(1,(sc-lo)/(100-lo)));
  return `<svg class="ring" viewBox="0 0 44 44" width="${sz}" height="${sz}" role="img" aria-label="Score ${esc(sc)}"><circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="22" cy="22" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 22 22)"/><text x="22" y="26.5" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${esc(sc)}</text></svg>`}
const REG=[['Islay','#40606b','#1c2d33'],['Speyside','#c27a2c','#6e3810'],['Highland','#7a5288','#38213f'],['Campbeltown','#b0603a','#5a2a16'],['Ierland','#2f7a52','#163a27'],['Japan','#b83c3c','#5a1616'],['Skye','#4d6a8a','#22324a'],['Orkney','#6d7a50','#33391f'],['Lowland','#8a7a3c','#3f3718'],['Amerika','#9a4a2a','#4a2010']];
const HILLS='<svg viewBox="0 0 160 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V26q20-14 40-6t38-10q22-12 44 2t38 4v24Z" fill="rgba(255,255,255,.10)"/><path d="M0 40V32q26-10 52-2t50-6q30-8 58 4v12Z" fill="rgba(0,0,0,.18)"/></svg>';
function regTiles(){return REG.map(([r,a,b])=>{const n=list().filter(x=>norm(x.reg||'')===norm(r)).length;return n?`<button class="reg" data-act="region" data-r="${esc(r)}" style="background:linear-gradient(160deg,${a},${b})"><b>${esc(r)}</b><span>${n} fles${n===1?'':'sen'}</span>${HILLS}</button>`:''}).join('')}
function card(b){const l=low(b);return `<button class="card" data-open="${esc(b.id)}" data-rec="1"><div class="cb">${bottle(b,120,true)}</div><div class="ct"><b>${esc(b.n)}</b><span>${esc(b.reg||'')}</span><div class="cf">${b.sc?ring(b.sc,36):''}<em>${l?'v.a. '+eur(l):''}</em></div></div></button>`}

/* ---------- views ---------- */
let scanState=null; // {img, status:'busy'|'done'|'err', res}
const V={};const after={};
V.scan=()=>{
  let body='';
  if(scanState){
    const st=scanState;
    body=`<div class="sec-t"><h3>Je scan</h3><button class="link" data-act="clearscan">Wissen</button></div>
    ${st.url?`<div class="vf${st.status==='busy'?' busy':''}"><img src="${esc(st.url)}" alt="Je foto"><span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span>${st.status==='busy'?'<i class="line"></i>':''}</div>`:''}`;
    if(st.status==='busy')body+=`<div class="steps" role="status"><div class="spin sm"></div><div><b>Etiket lezen…</b><span>Fles, leeftijd, alcoholpercentage en bottelaar</span></div></div>`;
    else if(st.status==='err')body+=`<div class="alert" role="alert"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg><div><b>Dat lukte niet</b><p>${esc(st.msg)}</p><div class="row"><button class="btn sm" data-act="pick">Opnieuw scannen</button><button class="btn sec sm" data-act="barcode">Barcode</button><button class="btn sec sm" data-tab="search">Zoeken</button></div></div></div>`;
    else{
      const r=st.res;
      body+=`<p class="read"><span>${r.code?'Barcode':'Gelezen op het etiket'}</span>${esc(r.read||'—')}</p>`;
      if(r.cands.length){
        body+=`<div class="sec-t"><h3>Is dit je fles?</h3><small>top ${r.cands.length}</small></div><div class="cands">${r.cands.map(c=>itemRow(get(c.id),`<span class="conf"><i style="width:${Math.round(c.conf*100)}%"></i></span><small>${Math.round(c.conf*100)}% zeker</small>`)).join('')}</div>`;
      }
      body+=`<div class="sec-t"><h3>${r.cands.length?'Geen van deze?':'Niet in onze database'}</h3></div>
      <p class="note">${r.code&&!r.cands.length?'Deze barcode kennen we nog niet. ':''}Voeg de fles toe; na moderatie komt hij in de database.</p>
      <button class="btn sec" data-act="newbottle" style="width:100%">Nieuwe fles toevoegen${r.guess?.name?': '+esc(r.guess.name):''}</button>`;
    }
  }
  const rec=S.recent.map(get).filter(Boolean).slice(0,6);
  if(scanState)return `${body}
  <div class="row" style="margin-top:16px"><button class="btn lg" data-act="pick" style="flex:1">${ICON.scan.replace('<svg','<svg width="24" height="24"')}Nieuwe scan</button></div>
  <div class="sec-t"><h3>Ontdek per regio</h3></div>
  <div class="car regs">${regTiles()}</div>`;
  return `<section class="hero"><span class="glass"></span>
    <div><h2>Wat staat er in de schap?</h2><p>Fotografeer het etiket. Je ziet de fles, de score en prijzen van slijterijen in de buurt.</p>
    <div class="row"><button class="btn lg" data-act="pick">${ICON.scan.replace('<svg','<svg width="24" height="24"')}Scan etiket</button><button class="btn ghost lg" data-tab="search">${ICON.search.replace('<svg','<svg width="22" height="22"')}Zoek op naam</button></div>
    <button class="link bcl-go" data-act="barcode">${ICON.bar}Of scan de barcode</button></div>
    <div class="hb">${bottle(CAT[0],170)}<svg class="hglass" viewBox="0 0 60 84" aria-hidden="true"><defs><linearGradient id="hgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c06a"/><stop offset="1" stop-color="#c36f17"/></linearGradient></defs><ellipse cx="30" cy="81" rx="20" ry="2.5" fill="rgba(0,0,0,.25)"/><path d="M19 4c0 11-11 20-11 34 0 11 8 18 18 19v12l-11 3h30l-11-3V57c10-1 18-8 18-19C52 24 41 15 41 4Z" fill="rgba(255,255,255,.22)" stroke="rgba(255,255,255,.75)" stroke-width="1.5"/><path d="M9.5 36h41c0 10-8 17-20.5 17S9.5 46 9.5 36Z" fill="url(#hgw)"/><path d="M14 33c1-8 4-14 7-21" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/></svg></div>
  </section>${dataBanner()}${alertBanner()}
  ${body}
  ${scanAvail===false?'<p class="note">Etiketherkenning is in deze weergave niet beschikbaar. De barcode scannen werkt wel, net als de voorbeelden hieronder en Zoeken.</p>':''}
  <div class="sec-t"><h3>Ontdek per regio</h3></div>
  <div class="car regs">${regTiles()}</div>
  <div class="sec-t"><h3>Hoogst gewaardeerd</h3><button class="link" data-act="topall">Alles bekijken</button></div>
  <div class="car">${CAT.slice().sort((a,b)=>(b.sc||0)-(a.sc||0)).slice(0,8).map(card).join('')}</div>
  <div class="sec-t"><h3>${rec.length?'Recent gescand':'Probeer een voorbeeld'}</h3></div>
  ${rec.length?`<div class="list">${rec.map(b=>itemRow(b,low(b)?eur(low(b))+'<small>laagste</small>':'')).join('')}</div>`:
   `<div class="hrow">${[CAT[2],CAT[6],CAT[12]].map(b=>`<button data-open="${b.id}" data-rec="1">${bottle(b,104,true)}${esc(b.n)}</button>`).join('')}</div>`}`;
};
let q='',sort='score',mode='b',more=60;
/* search filters */
const F={reg:null,age:null,price:null,stock:false};
const gkey=r=>{const n=norm(r||'');return /ier/.test(n)?'Ierland':/japan/.test(n)?'Japan':/blend/.test(n)?'Blend':/^(scotch|single malt)$/.test(n)?'Schotland':/^(whisky|whiskey)$/.test(n)?'Overig':r||''};
const AGES=[[10,'10 jaar en ouder'],[12,'12 jaar en ouder'],[15,'15 jaar en ouder'],[18,'18 jaar en ouder']];
const PRICES=[['lo','Tot € 40',0,40],['mid','€ 40 – € 80',40,80],['hi','Vanaf € 80',80,1e9]];
function fpass(b,skip){
  if(skip!=='reg'&&F.reg&&gkey(b.reg)!==F.reg)return false;
  if(skip!=='age'&&F.age&&!((+b.age||0)>=F.age))return false;
  if(skip!=='price'&&F.price){const P=PRICES.find(x=>x[0]===F.price),l=low(b);if(l==null||l<P[2]||l>=P[3])return false}
  if(skip!=='stock'&&F.stock&&low(b)==null)return false;
  return true;
}
const FICON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function fbar(){
  const lab={reg:F.reg||'Soort',age:F.age?F.age+'+ jaar':'Leeftijd',price:F.price?PRICES.find(x=>x[0]===F.price)[1]:'Prijs'};
  return `<div class="fbar" role="group" aria-label="Filters"><button class="chip${F.stock?' on':''}" data-act="fstock" aria-pressed="${F.stock}">Op voorraad</button>${['reg','age','price'].map(k=>`<button class="chip${F[k]?' on':''}" data-act="fopen" data-f="${k}">${esc(lab[k])}${FICON}</button>`).join('')}</div>`;
}
function fsheet(k){
  const base=list().filter(b=>fpass(b,k)&&(!q||norm(b.n+' '+b.d+' '+b.reg).includes(norm(q))));
  let opts;
  if(k==='reg'){const c={};base.forEach(b=>{const g=gkey(b.reg);if(g)c[g]=(c[g]||0)+1});opts=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([g,n])=>[g,g,n])}
  if(k==='age')opts=AGES.map(([a,l])=>[a,l,base.filter(b=>(+b.age||0)>=a).length]);
  if(k==='price')opts=PRICES.map(([id,l,a,z])=>[id,l,base.filter(b=>{const v=low(b);return v!=null&&v>=a&&v<z}).length]);
  const title={reg:'Soort of regio',age:'Leeftijd',price:'Prijs in de buurt'}[k];
  sheet(`<h2 class="lt" style="font-size:30px">${title}</h2><div class="opts">
   <button class="opt${F[k]==null?' on':''}" data-act="fset" data-f="${k}" data-v=""><span>Alles</span><small>${base.length}</small></button>
   ${opts.map(([v,l,n])=>`<button class="opt${String(F[k])===String(v)?' on':''}" data-act="fset" data-f="${k}" data-v="${esc(v)}" ${n?'':'disabled'}><span>${esc(l)}</span><small>${n}</small></button>`).join('')}</div>`);
}
/* Zoeken dat typfouten vergeeft: elk zoekwoord moet (bijna) voorkomen. 2 = letterlijk, 1 = bij benadering, 0 = niet. */
const SYN={johnny:'johnnie',jhonnie:'johnnie',jd:'jack daniel',jw:'johnnie walker',daniels:'daniel',ballantines:'ballantine',glen:'glen',
  macallan:'macallan',whiskey:'whisky',whiskeys:'whisky',ierse:'irish',ierland:'irish',japanse:'japans',schotse:'scotch'};
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=Array.from({length:b.length+1},(_,i)=>i),pp=null;
  for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
    if(pp&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],pp[j-2]+1);lo=Math.min(lo,c[j])}if(lo>max)return max+1;pp=p;p=c}return p[b.length]}
const qwords=ql=>norm(ql.split(' ').map(w=>SYN[w]||w).join(' ')).split(' ').filter(Boolean);
function wordHit(w,toks,joined){if(joined.includes(w))return true;const max=w.length>=8?2:w.length>=4?1:0;if(!max)return false;
  if(toks.some(t=>t.length>=3&&lev(w,t.length>w.length+1?t.slice(0,w.length+1):t,max)<=max))return true;
  return false}
function qscore(text,ql){if(!ql)return 2;const t=norm(text);if(t.includes(ql))return 2;const ws=qwords(ql),toks=t.split(' ');
  const glued=t.replace(/ /g,'');if(ws.every(w=>glued.includes(w)))return 1.5;
  return ws.every(w=>wordHit(w,toks,t)||glued.includes(w))?1:0}
/* Zoekvraag in gewone taal: smaakwoorden, leeftijd en prijs worden filters, de rest blijft zoektekst.
   "rokerig 12 jaar onder 60 euro" -> smaak Rook, leeftijd 12, prijs tot 60. */
const TWORDS=[[0,/^(rokerig\w*|rook|rookt|turf\w*|peat\w*|smok\w*)$/],[1,/^(fruitig\w*|fruit\w*)$/],[2,/^(zoet\w*|sweet|honing\w*)$/],[3,/^(kruidig\w*|spic\w*|pittig\w*|peper\w*)$/],[4,/^(houtig\w*|eik\w*|oak\w*|wood\w*)$/]];
const PEATED=/\b(laphroaig|ardbeg|lagavulin|caol ila|kilchoman|bowmore|port charlotte|octomore|talisker|ledaig|connemara|islay|peat\w*|smok\w*|turf)\b/;
function parseQ(ql){
  const o={taste:null,age:null,max:null,min:null,cheap:false,why:[]};let t=' '+ql+' ';
  t=t.replace(/\s(\d{1,2})\s*(jaar|jr|years?|year old|yo|y)\s/,(m,a)=>{o.age=+a;o.why.push(a+' jaar');return ' '});
  t=t.replace(/\s(onder|tot|max|maximaal|minder dan|beneden)\s(euro\s)?(\d{1,4})(\s(euro|eur))?\s/,(m,w,e,n)=>{o.max=+n;o.why.push('tot € '+n);return ' '});
  t=t.replace(/\s(boven|vanaf|meer dan|minimaal)\s(euro\s)?(\d{1,4})(\s(euro|eur))?\s/,(m,w,e,n)=>{o.min=+n;o.why.push('vanaf € '+n);return ' '});
  t=t.replace(/\s(goedkoop|goedkope|goedkoopste|betaalbaar|betaalbare|budget)\s/,()=>{o.cheap=true;o.why.push('laagste prijs eerst');return ' '});
  t=t.split(' ').filter(w=>{const h=TWORDS.find(([,re])=>re.test(w));if(h&&o.taste==null){o.taste=h[0];o.why.push(TASTE[h[0]].toLowerCase());return false}return true}).join(' ');
  o.rest=norm(t);return o;
}
const tasteOf=(b,i)=>b.t?b.t[i]:i===0&&PEATED.test(norm(b.n+' '+(b.d||'')+' '+(b.reg||'')))?4:null;
function qpass(b,o){
  if(o.age&&+b.age!==o.age)return false;
  if(o.max!=null||o.min!=null||o.cheap){const l=low(b);if(l==null)return false;if(o.max!=null&&l>o.max)return false;if(o.min!=null&&l<o.min)return false}
  if(o.taste!=null){const v=tasteOf(b,o.taste);if(v==null||v<3)return false}
  return true;
}
V.search=()=>{
  const ql=norm(q);
  const seg=`<div class="seg" role="group" aria-label="Soort" style="margin-bottom:12px"><button data-mode="b" aria-pressed="${mode==='b'}">Flessen (${list().length})</button><button data-mode="d" aria-pressed="${mode==='d'}">Distilleerderijen (${DIST.length})</button></div>`;
  if(mode==='d'){
    const r=DIST.map(d=>[d,qscore(d.name+' '+dplace(d).join(' ')+' '+(d.owner||''),ql)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    return `<h2 class="lt">Zoeken</h2>${dataBanner()}${seg}
    <input type="search" id="q" placeholder="Distilleerderij, land of eigenaar" value="${esc(q)}" aria-label="Zoeken">
    <div class="list" style="margin-top:12px">${r.slice(0,more).map(d=>`<button class="item" data-dist="${esc(d.id)}">${dthumb(d)}<div><b>${esc(d.name)}</b><span>${dplace(d).map(esc).join(' · ')}</span></div><div class="r">${d.founded?esc(d.founded)+'<small>opgericht</small>':''}</div></button>`).join('')||'<p class="empty">Niets gevonden.</p>'}</div>
    ${r.length>more?`<button class="btn sec" data-act="more" style="width:100%;margin-top:12px">Toon meer (${r.length-more})</button>`:''}
    <p class="note" style="margin-top:16px">Gegevens: Wikidata (CC0). Foto's: Wikimedia Commons, met naamsvermelding per foto.</p>`;
  }
  const code=/^\d{8,14}$/.test(ql)?ql.replace(/^0+/,''):null,Q=parseQ(ql);
  let r=code?all().filter(b=>[b.ean,...(b.alt||[])].some(e=>e&&String(e).replace(/^0+/,'')===code)):list().filter(b=>fpass(b)&&qpass(b,Q)&&(b._q=qscore(b.n+' '+b.d+' '+b.reg+' '+(b.kind||'')+' '+(b.cask||''),Q.rest))).map(b=>(Q.rest&&qwords(Q.rest).some(w=>norm(b.kind||'').split(' ').includes(w))&&(b._q+=1),b));
  const nf=(F.reg?1:0)+(F.age?1:0)+(F.price?1:0)+(F.stock?1:0);
  r.sort((a,b)=>(code?0:(b._q||0)-(a._q||0))||(Q.taste!=null?(tasteOf(b,Q.taste)||0)-(tasteOf(a,Q.taste)||0):0)||(sort==='price'||Q.cheap?(low(a)??1e9)-(low(b)??1e9):(b.sc||0)-(a.sc||0))||(b.bnl?1:0)-(a.bnl?1:0));
  const spId=LIVE?.sponsor?(LIVE.sponsor.active?LIVE.sponsor.product:null):(liveShops()?null:SPONSOR.b);
  const sp=S.verified&&!ql&&spId?get(spId):null;
  return `<h2 class="lt">Zoeken</h2>${seg}
  <input type="search" id="q" placeholder="Fles, merk, soort of barcode" value="${esc(q)}" aria-label="Zoeken">
  ${fbar()}
  ${Q.why.length&&!code?`<p class="qwhy">Gezocht op: ${Q.why.map(esc).join(' · ')}${Q.rest?' · “'+esc(Q.rest)+'”':''}</p>`:''}
  <div class="rbar"><span><b>${r.length}</b> fles${r.length===1?'':'sen'}${nf?` · <button class="link" data-act="fclear">Filters wissen</button>`:''}</span><div class="seg" role="group" aria-label="Sorteren">
    <button data-sort="score" aria-pressed="${sort==='score'}">Score</button><button data-sort="price" aria-pressed="${sort==='price'}">Prijs</button></div></div>
  ${sp?`<div style="margin-bottom:8px">${itemRow(sp,'<span class="pill sp">Gesponsord</span>')}</div>`:''}
  <div class="list" id="res">${r.slice(0,more).map(b=>itemRow(b,(b.sc?ring(b.sc,38):'')+'<small>'+(low(b)?'v.a. '+eur(low(b)):'')+'</small>')).join('')||`<div class="empty"><p><b>Geen flessen gevonden</b>Probeer een andere zoekterm${nf?' of minder filters':''}.${Q.max!=null||Q.min!=null||Q.cheap?' Bij een prijs tellen alleen flessen met een bekende prijs mee.':''}</p>${nf?'<div class="row" style="justify-content:center;margin-top:14px"><button class="btn sec" data-act="fclear">Filters wissen</button></div>':''}</div>`}</div>
  ${r.length>more?`<button class="btn sec" data-act="more" style="width:100%;margin-top:12px">Toon meer (${r.length-more})</button>`:''}
  ${dataState==='loading'?'<p class="note">Productdatabase laden…</p>':''}
  <p class="note" style="margin-top:16px">${PROD.filter(b=>!b.generic).length} flessen uit Open Food Facts (ODbL; foto's CC BY-SA). ${S.verified?'Eén gesponsorde fles per scherm, altijd gelabeld. Scores worden er nooit door beïnvloed.':'Je ziet geen reclame: je leeftijd is nog niet geverifieerd.'}</p>${sp?MOD:''}`;
};
after.search=()=>{const i=$('#q');i.oninput=()=>{q=i.value;more=60;const p=i.selectionStart;render();const j=$('#q');j.focus();j.setSelectionRange(p,p)}};
V.wish=()=>{
  const w=Object.keys(S.wish).map(get).filter(Boolean);
  const lim=S.collector?Infinity:10;
  if(!w.length)return `<h2 class="lt">Wensenlijst</h2><div class="empty">${bottle({liq:'#d8cfc8',lab:'#eee'},90)}<p><b>Nog niets op je wensenlijst</b>Bewaar flessen die je wilt proberen en zie meteen wanneer de prijs onder jouw grens zakt.</p><div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-tab="search">${ICON.search.replace('<svg','<svg width="20" height="20"')}Zoek een fles</button><button class="btn sec" data-act="pick">${ICON.scan.replace('<svg','<svg width="20" height="20"')}Scan etiket</button></div></div>`;
  return `<h2 class="lt">Wensenlijst</h2><p class="note">${w.length} van ${lim===Infinity?'onbeperkt':lim} flessen</p>
  <div class="list">${w.map(b=>{const a=S.wish[b.id].alert,l=low(b);const hit=a&&l&&l<=a;
   return itemRow(b,(l?eur2(l):'—')+`<small>${a?(hit?'onder je alert':l?'nog '+eur2(l-a)+' tot alert':'alert '+eur(a)):'geen alert'}</small>`+(hit?'<span class="pill ok">Onder alert</span>':''))}).join('')}</div>`;
};
V.coll=()=>{
  const c=Object.entries(S.coll).map(([id,v])=>({b:get(id),v})).filter(x=>x.b);
  let lo=0,hi=0,paid=0,nov=0,n=0;
  c.forEach(({b,v})=>{n+=v.qty;paid+=(v.paid||0)*v.qty;if(b.val){lo+=b.val[0]*v.qty;hi+=b.val[1]*v.qty}else nov+=v.qty});
  const lim=S.collector?Infinity:25;
  if(!c.length)return `<h2 class="lt">Collectie</h2><div class="empty">${bottle({liq:'#d8cfc8',lab:'#eee'},90)}<p><b>Je collectie is nog leeg</b>Houd bij wat je in huis hebt en zie wat je flessen waard zijn.</p><div class="row" style="justify-content:center;margin-top:16px"><button class="btn" data-tab="search">${ICON.search.replace('<svg','<svg width="20" height="20"')}Zoek een fles</button><button class="btn sec" data-act="pick">${ICON.scan.replace('<svg','<svg width="20" height="20"')}Scan etiket</button></div></div>`;
  return `<h2 class="lt">Collectie</h2>
  <div class="bigv"><span>Geschatte marktwaarde</span><b>${lo?eur(lo)+' – '+eur(hi):'Nog geen waarde'}</b>
  <span>${n} fles${n===1?'':'sen'}${paid?' · aankoop '+eur(paid):''}${nov?' · '+nov+' zonder betrouwbare waarde':''}</span></div>
  ${(()=>{const rg={};c.forEach(({b,v})=>{const k=b.reg||'Overig';rg[k]=(rg[k]||0)+v.qty});const e=Object.entries(rg).sort((a,b)=>b[1]-a[1]);const pal=['#8a3440','#d98a22','#40606b','#7a5288','#2f7a52','#b0603a'];const cl=(r,i)=>(REG.find(x=>x[0]===r)||[0,pal[i%pal.length]])[1];
   return `<div class="dist"><div class="sec-t" style="margin-top:4px"><h3>Per regio</h3></div><div class="dbar">${e.map(([r,k],i)=>`<i style="width:${k/n*100}%;background:${cl(r,i)}"></i>`).join('')}</div><div class="dleg">${e.map(([r,k],i)=>`<span><i style="background:${cl(r,i)}"></i>${esc(r)} <b>${k}</b></span>`).join('')}</div></div>`})()}
  ${S.collector?'':`<p class="note">${n} van ${lim} flessen in de gratis versie. Volledige waarde met historie zit in Collector.</p>`}
  <div class="list">${c.map(({b,v})=>itemRow(b,(b.val?eur(b.val[0])+'–'+eur(b.val[1]).replace('€ ',''):'<span class="nv">Geen waarde</span>')+`<small>${v.qty}× · ${v.open?'open':'dicht'}</small>`)).join('')}</div>
  <div class="row" style="margin-top:16px"><button class="btn sec sm" data-act="copycoll">Kopieer overzicht</button>${S.collector?'':'<button class="btn sm" data-act="collector">Collector bekijken</button>'}</div>
  <p class="note" style="margin-top:12px">Waarde = mediaan van recente hamerprijzen voor deze botteling, met spreiding. Te weinig verkopen: geen waarde in plaats van een gok. Geen beleggingsadvies.</p>`;
};
V.me=()=>{
  const nR=Object.keys(S.ratings).length;
  return `<h2 class="lt">Profiel</h2>
  <div class="me"><div class="av">${ICON.me}</div><div><b>Jouw Stillwood</b><span>${dbReady?'Opgeslagen in je account':'Opgeslagen in deze browser'} · ${S.collector?'Collector':'Gratis'}</span></div></div>
  <div class="stats"><button data-tab="wish"><b>${Object.keys(S.wish).length}</b><span>Wensenlijst</span></button><button data-tab="coll"><b>${Object.values(S.coll).reduce((n,v)=>n+(v.qty||1),0)}</b><span>In collectie</span></button><div><b>${nR}</b><span>Beoordeeld</span></div></div>
  <div class="list set">
   <div class="item"><span class="ic g"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6Z"/><path d="m9 12 2 2 4-4"/></svg></span><div><b>Leeftijd</b><span>${S.verified?'Geverifieerd 18+':'18+ opgegeven, niet geverifieerd'}</span></div>
   ${S.verified?'<span class="pill ok">Geverifieerd</span>':'<button class="btn sm" data-act="verify">Verifieer</button>'}</div>
   <div class="item"><span class="ic a"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg></span><div><b>Abonnement</b><span>${S.collector?'Collector':'Gratis'}</span></div>
   <button class="btn sec sm" data-act="collector">${S.collector?'Beheren':'Collector'}</button></div>
   <div class="item"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3h8l-1 6a3 3 0 0 1-6 0Z"/><path d="M12 12v6M8 21h8"/></svg></span><div><b>Beoordelingen</b><span>${nR} fles${nR===1?'':'sen'} beoordeeld</span></div><span></span></div>
   ${SH?.admin?'<a class="item" href="admin.html"><span class="ic s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg></span><div><b>Beheeromgeving</b><span>Slijterijen, prijzen en inzendingen</span></div><span></span></a>':''}
  </div>
  ${smaak()}
  <details class="about"><summary>Over deze proefversie</summary><ul class="abl">
   <li><b>Echt</b>Labelscan met beeldherkenning en barcode; ${PROD.filter(b=>!b.generic).length} flessen uit Open Food Facts; ${DIST.length} distilleerderijen uit Wikidata.</li>
   <li><b>Voorbeeld</b>De 15 uitgelichte flessen (smaak, scores, veilingwaarde)${liveShops()?'':', en slijterijen en prijzen tot ze in beheer zijn ingevoerd'}.</li>
   <li><b>Nagebootst</b>Leeftijdsverificatie en betaling voor Collector.</li>
   <li><b>Opslag</b>In je account als dat kan, anders in deze browser.</li></ul></details>
  <button class="btn sec" data-act="privacy" style="width:100%;margin-top:16px">Privacy</button>
  <button class="btn danger" data-act="reset" style="width:100%;margin-top:10px">Alles wissen</button>
  <p class="note" style="text-align:center;margin-top:12px">Stillwood versie ${VERSION}</p>${MOD}`;
};
/* Matigingsboodschap (Reclamecode voor Alcoholhoudende dranken): onder reclame en in het profiel. */
const MOD='<p class="mod">Geniet, maar drink met mate. Niet onder de 18.</p>';
/* Privacyverklaring (concept; contactgegevens en verwerkersafspraken invullen voor de lancering, zie docs/PRIVACY.md). */
function showPrivacy(){sheet(`<div class="prv"><h2 class="lt" style="font-size:30px">Privacy</h2>
 <p>Stillwood verzamelt zo min mogelijk. Er zijn geen advertentienetwerken, geen volgcookies en geen analysediensten.</p>
 <h3>Wat we bewaren</h3><ul>
  <li><b>Je wensenlijst, collectie, beoordelingen en eigen flessen.</b> ${window.claude?'In je account, zodat je ze op elk apparaat terugziet.':'Alleen in deze browser, op dit apparaat.'}</li>
  <li><b>Prijzen die je meldt.</b> Met winkel, plaats en datum. De beheerder ziet ze om ze te controleren; een goedgekeurde prijs is voor iedereen zichtbaar, zonder je naam.</li>
  <li><b>Flessen die je toevoegt.</b> De beheerder kan ze in de gezamenlijke lijst opnemen, zonder je naam.</li>
  <li><b>Je geboortedatum.</b> Alleen als je de leeftijdscheck doet.</li></ul>
 <h3>Foto's van etiketten</h3><p>Een foto wordt alleen gebruikt om het etiket te lezen${window.claude?' (via Claude)':' (via de Stillwood-server en de Claude API van Anthropic)'}. We bewaren de foto niet.</p>
 <h3>Locatie</h3><p>Stillwood vraagt niet om je locatie. Afstanden tot winkels zijn vaste gegevens van de winkel.</p>
 <h3>Wat je zelf kunt doen</h3><p>Met <b>Alles wissen</b> onder Profiel verwijder je al je gegevens. Wil je weten wat er over je bewaard is, of iets laten verwijderen dat je gemeld hebt, neem dan contact op.</p>
 <p class="note">Versie ${VERSION}. Lettertypes en foto's komen van Stillwood zelf, niet van derden. Gegevens over flessen: Open Food Facts (ODbL), distilleerderijen: Wikidata (CC0).</p>
 <button class="btn sec" data-act="close" style="width:100%;margin-top:8px">Sluiten</button></div>`)}
function smaak(){
  const r=Object.entries(S.ratings).filter(([id])=>get(id));
  if(r.length<2)return `<div class="sec-t"><h3>Jouw smaak</h3></div><p class="note">Beoordeel minstens twee flessen; dan zie je hier je smaakprofiel en wat bij je past.</p>`;
  const w=[0,0,0,0,0];let tw=0;
  r.forEach(([id,v])=>{const b=get(id);if(!b.t)return;const k=Math.max(0.1,(v.score-60)/40);tw+=k;b.t.forEach((x,i)=>w[i]+=x*k)});
  const p=w.map(x=>tw?x/tw:0);
  const tip=CAT.filter(b=>!S.ratings[b.id]).map(b=>({b,m:match(b,p)})).sort((a,b)=>b.m-a.m).slice(0,3);
  return `<div class="sec-t"><h3>Jouw smaak</h3><small>${r.length} beoordelingen</small></div>
  <div class="taste">${TASTE.map((t,i)=>`<div><span>${t}</span><div class="bar"><i style="width:${p[i]/5*100}%"></i></div></div>`).join('')}</div>
  <div class="sec-t"><h3>Past bij jou</h3></div><div class="list">${tip.map(x=>itemRow(x.b,ring(x.m,38,0,'var(--ok)')+'<small>match</small>')).join('')}</div>`;
}
const myP=()=>{const r=Object.entries(S.ratings).filter(([id])=>get(id)?.t);if(r.length<2)return null;const w=[0,0,0,0,0];let tw=0;r.forEach(([id,v])=>{const k=Math.max(.1,(v.score-60)/40);tw+=k;get(id).t.forEach((x,i)=>w[i]+=x*k)});return w.map(x=>x/tw)};
function match(b,p){if(!b.t||!p)return null;const d=Math.sqrt(b.t.reduce((s,x,i)=>s+(x-p[i])**2,0));return Math.max(0,Math.round(100-d*14))}

/* ---------- bottle sheet ---------- */
let psort='price',open=null;
/* Vensters: naam uit de eerste kop, focus erin, achtergrond inert, focus terug bij sluiten. */
let opener=null;
function modal(el,on){for(const c of document.body.children)if((!el||c!==el)&&c.tagName!=='SCRIPT'&&c.id!=='toast')c.inert=on}
function sheet(html){camStop&&camStop();const sh=$('#sheet'),was=sh.classList.contains('on');
  $('#sheetIn').innerHTML=`<div class="sh-top"><button class="x" data-act="close" aria-label="Sluiten">×</button></div>`+html;
  const h=$('#sheetIn').querySelector('h1,h2,h3');if(h){h.id='sheetT';h.tabIndex=-1;sh.setAttribute('aria-labelledby','sheetT');sh.removeAttribute('aria-label')}else{sh.removeAttribute('aria-labelledby');sh.setAttribute('aria-label','Venster')}
  if(!was)opener=document.activeElement;sh.classList.add('on');modal(sh,true);(h||$('#sheetIn .x')).focus({preventScroll:true})}
function closeSheet(){camStop&&camStop();const sh=$('#sheet');if(!sh.classList.contains('on'))return;sh.classList.remove('on');open=null;modal(sh,false);
  if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null}
function showBottle(id){
  const b=get(id);if(!b)return;open=id;
  let ps=prices(b);ps.sort(psort==='price'?(a,c)=>a.p-c.p:(a,c)=>a.s.km-c.s.km);
  const hid=ps.find(x=>x.hidden);
  const rt=S.ratings[id],w=S.wish[id],c=S.coll[id];
  const m=match(b,myP());
  sheet(`<div class="bhead" style="--liq:${/^#[0-9a-f]{6}$/i.test(b.liq||'')?b.liq:'#b8692a'}">${bottle(b,150)}<div><p class="note" style="margin:0">${esc(b.d||'')}${b.custom?' · wacht op moderatie':''}</p><h2>${esc(b.n)}</h2>
   <div class="row" style="margin-top:8px">${b.sc?`<span class="score">${ring(b.sc,52)}<small>Community<br>score</small></span>`:''}${m!=null?`<span class="pill ok">${m}% match</span>`:''}${rt?`<span class="pill">Jij: ${rt.score}</span>`:''}</div></div></div>
  <div class="facts"><div><b>${b.age?esc(b.age)+' j':'—'}</b><span>Leeftijd</span></div><div><b>${b.abv?esc(b.abv)+'%':'—'}</b><span>ABV</span></div>${b.prod?`<div><b>${esc(sizeTxt(b)||'—')}</b><span>${b.sizes?.length>1?'Inhouden':'Inhoud'}</span></div><div><b class="${String(b.kind||b.reg).length>8?'sm':''}">${esc(b.kind||b.reg)}</b><span>Soort</span></div>`:`<div><b class="${String(b.cask||'—').length>8?'sm':''}">${esc(b.cask||'—')}</b><span>Vat</span></div><div><b class="${String(b.reg||'—').length>8?'sm':''}">${esc(b.reg||'—')}</b><span>Regio</span></div>`}</div>
  ${(()=>{const d=distOf(b);return d?`<button class="item" data-dist="${esc(d.id)}" style="margin-bottom:12px">${dthumb(d)}<div><b>${esc(d.name)}</b><span>${dplace(d).map(esc).join(' · ')}</span></div><div class="r"><small>Distilleerderij</small></div></button>`:''})()}
  <div class="acts"><button class="btn" data-act="rate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg><span>${rt?'Jouw score: '+rt.score:'Beoordelen'}</span></button>
   <button class="btn sec${w?' on':''}" data-act="wish" aria-pressed="${!!w}">${ICON.wish}<span>${w?'Op wensenlijst':'Wensenlijst'}</span></button>
   <button class="btn sec${c?' on':''}" data-act="addcoll" aria-pressed="${!!c}">${ICON.coll}<span>${c?'In collectie ('+c.qty+')':'Collectie'}</span></button></div>
  ${b.t?`<div class="sec-t"><h3>Smaakprofiel</h3></div><div class="taste">${TASTE.map((t,i)=>`<div><span>${t}</span><div class="bar"><i style="width:${b.t[i]/5*100}%"></i></div></div>`).join('')}</div>`:''}
  <div class="sec-t"><h3>Bij jou in de buurt</h3><div class="seg" role="group" aria-label="Sorteer prijzen"><button data-ps="price" aria-pressed="${psort==='price'}">Prijs</button><button data-ps="km" aria-pressed="${psort==='km'}">Afstand</button></div></div>
  ${ps.length?`<div class="list">${ps.map(x=>`<div class="item${x.p===Math.min(...ps.map(y=>y.p))&&ps.length>1?' best':''}" style="grid-template-columns:minmax(0,1fr) auto"><div>${x.p===Math.min(...ps.map(y=>y.p))&&ps.length>1?'<span class="pill ok">Laagste prijs</span>':''}<b>${esc(x.s.n)}</b><span>${[x.s.c,x.s.km?String(x.s.km).replace('.',',')+' km':'',x.stock].filter(Boolean).map(esc).join(' · ')}</span>${x.tag?` <span class="pill sp">${x.tag}</span>`:''}</div><div class="r">${eur2(x.p)}<small><a href="#" data-act="go" style="color:inherit">Naar slijterij</a></small></div></div>`).join('')}</div>${ps.some(x=>x.tag)?MOD:''}`:'<p class="note">Nog geen prijzen voor deze fles.</p>'}
  ${myReports(b.id).map(r=>`<p class="myrep">${ICON.tag||''}Jouw melding: <b>${eur2(r.price)}</b> bij ${esc(r.shopName)}${r.city?' ('+esc(r.city)+')':''} · ${r.status==='approved'?'goedgekeurd':r.status==='rejected'?'niet overgenomen':'wacht op controle'}</p>`).join('')}
  <button class="btn sec sm repbtn" data-act="reportprice">${ps.length?'Andere prijs gezien? Meld hem':'Prijs gezien in de winkel? Meld hem'}</button>
  ${hid?`<p class="note">Een actie van ${hid.hidden}% korting wordt niet getoond: de Alcoholwet staat buiten de horeca maximaal 25% toe.</p>`:''}
  ${!S.verified&&ps.some(x=>x.promo)?'<p class="note">Aanbiedingen zie je na leeftijdsverificatie (Profiel).</p>':''}
  ${b.val?`<div class="sec-t"><h3>Marktwaarde</h3></div><div class="bigv"><b>${eur(b.val[0])} – ${eur(b.val[1])}</b><span>${b.val[2]} verkopen op veilingen · laatste: ${esc(b.val[3])}</span></div>`:
   `<div class="sec-t"><h3>Marktwaarde</h3></div><p class="note">Geen betrouwbare waarde: te weinig recente veilingverkopen van deze botteling.</p>`}
  ${rt&&(rt.nose||rt.pal||rt.fin)?`<div class="sec-t"><h3>Jouw notities</h3></div><p style="margin:0">${[rt.nose&&'Neus: '+esc(rt.nose),rt.pal&&'Smaak: '+esc(rt.pal),rt.fin&&'Afdronk: '+esc(rt.fin)].filter(Boolean).join('<br>')}</p>`:''}
  ${b.ean?`<p class="note" style="margin-top:20px">Barcode ${esc(b.ean)}${b.alt?.length?` (en ${b.alt.length} andere ${b.alt.length===1?'barcode':'barcodes'} voor andere inhouden)`:''}. Foto en gegevens: bijdragers van <a href="${esc(b.src)}" style="color:inherit">Open Food Facts</a> (foto CC BY-SA 3.0, data ODbL); door vrijwilligers ingevoerd, kan fouten bevatten. Prijzen ontbreken nog: die komen via slijterijen.</p>${b.sold?.length||b.stores?.length?`<p class="note">${b.sold?.length?'Verkocht in: '+b.sold.slice().sort((x,y)=>(LAND[x]?0:1)-(LAND[y]?0:1)).slice(0,6).map(c=>esc(LAND[c]||c)).join(', ')+'.':''}${b.stores?.length?' Gezien bij: '+b.stores.slice(0,5).map(esc).join(', ')+'.':''}</p>`:''}`:''}`);
}
const WORD=v=>v>=95?'Uitzonderlijk':v>=90?'Uitstekend':v>=85?'Erg goed':v>=80?'Goed':v>=70?'Redelijk':v>=60?'Matig':'Niet voor mij';
function showRate(id){
  const b=get(id),r=S.ratings[id]||{score:85,tags:[]};
  sheet(`<div class="rhead">${bottle(b,64,true)}<div><small>Beoordeel</small><h2>${esc(b.n)}</h2></div></div>
  <div class="rscore"><div id="rring">${ring(r.score,132)}</div><b id="rlab">${WORD(r.score)}</b></div>
  <div class="rslide"><button class="step" data-act="rstep" data-d="-1" aria-label="Eén punt lager">−</button>
   <input type="range" id="rs" min="50" max="100" value="${r.score}" aria-label="Score van 50 tot 100" aria-valuetext="${r.score}, ${WORD(r.score)}" style="--p:${(r.score-50)*2}%">
   <button class="step" data-act="rstep" data-d="1" aria-label="Eén punt hoger">+</button></div>
  <div class="rscale" aria-hidden="true">${[50,70,85,100].map(v=>`<span style="left:${(v-50)*2}%">${v}</span>`).join('')}</div>
  <div class="sec-t"><h3>Wat proef je?</h3><small>tik wat past</small></div>
  <div class="tags" id="rt">${TAGS.map(t=>`<button data-tag="${t}" aria-pressed="${(r.tags||[]).includes(t)}">${t}</button>`).join('')}</div>
  <div class="sec-t"><h3>Notities</h3><small>optioneel</small></div>
  <div class="notes">
   <label for="rn">Neus</label><input type="text" id="rn" placeholder="Bijvoorbeeld rook, vanille, peer" value="${esc(r.nose||'')}">
   <label for="rp">Smaak</label><input type="text" id="rp" placeholder="Bijvoorbeeld zoet, peper, eik" value="${esc(r.pal||'')}">
   <label for="rf">Afdronk</label><input type="text" id="rf" placeholder="Kort of lang, droog of warm" value="${esc(r.fin||'')}"></div>
  <div class="formbar"><button class="btn" data-act="saverate">Opslaan</button><button class="btn sec" data-act="back">Annuleren</button>${S.ratings[id]?'<button class="btn danger" data-act="delrate">Verwijderen</button>':''}</div>`);
  const rs=$('#rs');rs.oninput=()=>rateShow(+rs.value);
}
function rateShow(v){const rs=$('#rs');rs.value=v;rs.setAttribute('aria-valuetext',v+', '+WORD(v));rs.style.setProperty('--p',(v-50)*2+'%');$('#rring').innerHTML=ring(v,132);$('#rlab').textContent=WORD(v)}
function showColl(id){
  const b=get(id),c=S.coll[id]||{qty:1,open:false,paid:'',loc:''};
  sheet(`<h2 style="font-size:26px;margin-bottom:4px">In collectie</h2><p class="note" style="margin:0">${esc(b.n)}</p>
  <label class="f" for="cq">Aantal</label><input type="number" id="cq" min="1" value="${c.qty}" inputmode="numeric">
  <label class="f" for="cp">Aankoopprijs per fles (€)</label><input type="number" id="cp" min="0" step="0.01" value="${esc(c.paid)}" inputmode="decimal">
  <label class="f" for="cl">Locatie</label><input type="text" id="cl" value="${esc(c.loc||'')}" placeholder="Bijv. kast woonkamer">
  <label class="f" for="co">Status</label><select id="co"><option value="0" ${!c.open?'selected':''}>Dicht</option><option value="1" ${c.open?'selected':''}>Open</option></select>
  <div class="formbar"><button class="btn" data-act="savecoll">Opslaan</button><button class="btn sec" data-act="back">Annuleren</button>${S.coll[id]?'<button class="btn sec" data-act="delcoll">Uit collectie</button>':''}</div>`);
}
function showWish(id){
  const b=get(id),w=S.wish[id],l=low(b);
  sheet(`<h2 style="font-size:26px;margin-bottom:4px">Wensenlijst</h2><p class="note" style="margin:0">${esc(b.n)}${l?' · nu v.a. '+eur(l):''}</p>
  <label class="f" for="wa">Prijsalert: laat het me weten onder (€)</label><input type="number" id="wa" min="0" value="${w?.alert??(l?Math.floor(l*0.9):'')}" inputmode="decimal">
  <p class="fine" style="text-align:left">Je ziet het bovenaan de startpagina en bij Wensen zodra een slijterij de fles voor dat bedrag of minder heeft. Berichten op je telefoon komen later.</p>
  <div class="formbar"><button class="btn" data-act="savewish">Bewaren</button><button class="btn sec" data-act="back">Annuleren</button>${w?'<button class="btn sec" data-act="delwish">Verwijderen</button>':''}</div>`);
}
function showNew(g){
  g=g||{};
  sheet(`<h2 style="font-size:26px;margin-bottom:4px">Nieuwe fles</h2><p class="note">Controleer wat we van het etiket lazen.</p>
  <label class="f" for="nn">Naam</label><input type="text" id="nn" value="${esc(g.name||'')}">
  <label class="f" for="nd">Distilleerderij of bottelaar</label><input type="text" id="nd" value="${esc(g.distillery||g.bottler||'')}">
  <label class="f" for="nr">Regio of land</label><input type="text" id="nr" value="${esc(g.region||'')}">
  <div class="row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="f" for="na">Leeftijd</label><input type="number" id="na" value="${esc(g.age||'')}"></div><div><label class="f" for="nb">ABV %</label><input type="number" step="0.1" id="nb" value="${esc(g.abv||'')}"></div></div>
  <label class="f" for="nc">Vat</label><input type="text" id="nc" value="${esc(g.cask||'')}">
  <div class="formbar"><button class="btn" data-act="savenew">Toevoegen</button><button class="btn sec" data-act="close">Annuleren</button></div>`);
}
function showDist(id){
  const d=DIST.find(x=>x.id===id);if(!d)return;
  const bs=list().filter(b=>distOf(b)===d).slice(0,12);
  const ln=(u,t)=>u&&/^https:\/\//.test(u)?`<a class="btn sec sm" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`:'';
  sheet(`${d.photo?`${spr(d.photo,'100%','400/250',16)}
  <p class="note" style="margin:4px 0 0">Foto: ${esc(d.photo.by)} · ${esc(d.photo.license)} · <a href="${esc(d.photo.page)}" style="color:inherit">Wikimedia Commons</a></p>
  <h2 style="font-size:30px;margin:14px 0 4px">${esc(d.name)}</h2>
  <p class="note" style="margin:0">${dplace(d).map(esc).join(' · ')}</p>`:`<div class="dhead"><div><small>Distilleerderij</small><h2>${esc(d.name)}</h2><p>${dplace(d).map(esc).join(' · ')}</p></div><svg class="still" viewBox="0 0 170 120" aria-hidden="true"><defs><linearGradient id="cu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e59a5a"/><stop offset=".55" stop-color="#b8612b"/><stop offset="1" stop-color="#6e3313"/></linearGradient></defs><ellipse cx="72" cy="114" rx="56" ry="4" fill="rgba(0,0,0,.25)"/><rect x="138" y="34" width="16" height="74" rx="4" fill="#8c8f93"/><rect x="141" y="34" width="4" height="74" fill="rgba(255,255,255,.3)"/><path d="M73 22Q76 10 90 10L142 36" fill="none" stroke="url(#cu)" stroke-width="5" stroke-linecap="round"/><path d="M66 48Q68 30 70 22h7q2 8 4 26Z" fill="url(#cu)"/><path d="M42 112Q22 112 22 92Q22 66 54 58Q64 55 66 46H81Q83 55 93 58Q125 66 125 92Q125 112 105 112Z" fill="url(#cu)"/><path d="M34 90Q34 70 56 63" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="4" stroke-linecap="round"/><g fill="rgba(0,0,0,.22)"><circle cx="30" cy="96" r="1.4"/><circle cx="39" cy="96" r="1.4"/><circle cx="48" cy="96" r="1.4"/><circle cx="57" cy="96" r="1.4"/><circle cx="66" cy="96" r="1.4"/><circle cx="75" cy="96" r="1.4"/><circle cx="84" cy="96" r="1.4"/><circle cx="93" cy="96" r="1.4"/><circle cx="102" cy="96" r="1.4"/><circle cx="111" cy="96" r="1.4"/><circle cx="120" cy="96" r="1.4"/></g><rect x="58" y="78" width="30" height="12" rx="2" fill="#3a1a0c" opacity=".55"/></svg></div>`}
  <div class="facts" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>${esc(d.founded||'—')}</b><span>Opgericht</span></div><div><b style="font-size:15px">${esc(d.owner||'—')}</b><span>Eigenaar</span></div></div>
  <div class="row">${ln(d.site,'Website')}${ln(d.wiki,'Wikipedia')}${ln('https://www.wikidata.org/wiki/'+d.id,'Wikidata')}</div>
  ${bs.length?`<div class="sec-t"><h3>Flessen in de database</h3></div><div class="list">${bs.map(b=>itemRow(b)).join('')}</div>`:''}
  <p class="note" style="margin-top:20px">Gegevens: Wikidata (CC0).</p>`);
}
function showCollector(){
  sheet(`<h2 style="font-size:28px;margin-bottom:8px">Stillwood Collector</h2><p>Zekerheid over de waarde van je collectie.</p>
  <div class="list">${['Onbeperkte collectie en wensenlijst','Volledige marktwaarde met prijshistorie','Veilingvolger: melding bij nieuwe kavels en hamerprijzen','Verzekeringsrapport (PDF) met waarde en foto\'s','Vatenregister','Geen reclame'].map(t=>`<div class="item" style="grid-template-columns:minmax(0,1fr)"><b>${t}</b></div>`).join('')}</div>
  <div class="bigv" style="margin-top:12px"><b>€ 4,99 / maand</b><span>of € 49 per jaar</span></div>
  <button class="btn" data-act="togglecoll" style="width:100%">${S.collector?'Collector uitzetten':'Probeer Collector'}</button>
  <p class="fine">Proefversie: er wordt niets afgerekend.</p>`);
}
function showVerify(){
  sheet(`<h2 style="font-size:28px;margin-bottom:8px">Leeftijd verifiëren</h2>
  <p>Na verificatie zie je aanbiedingen van slijterijen en gesponsorde flessen. Zonder verificatie werkt de app gewoon, zonder reclame.</p>
  <p class="note">In de echte app gaat dit via iDIN (NL) of itsme (BE). We bewaren alleen “18+ ja/nee”, geen kopie van je ID.</p>
  <button class="btn" data-act="doverify" style="width:100%">Verifieer</button>
  <p class="fine">Proefversie: de verificatie wordt nagebootst.</p>`);
}

/* ---------- scan ---------- */
let rec=null,scanAvail=null;
async function shrink(file){
  const img=await createImageBitmap(file);
  const k=Math.min(1,1280/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.85));
}
async function doScan(file){
  const url=URL.createObjectURL(file);
  scanState={url,status:'busy'};tab='scan';render();
  // Eerst de barcode, op het toestel: snel, gratis en ook offline.
  const code=window.Barcode?await Barcode.fromFile(file):null;
  if(code&&(byCode(code)||scanAvail===false)){foundCode(code,url);return}
  if(!rec){
    if(code){foundCode(code,url);return}
    scanState={url,status:'err',msg:'Fotoherkenning is in deze weergave niet beschikbaar. Scan de barcode of zoek de fles via Zoeken.'};render();return;
  }
  try{
    const blob=await shrink(file);
    const list=own().map(b=>`${b.id}: ${b.n} (${b.d}, ${b.age?b.age+' jaar':'geen leeftijd'}, ${b.abv}%)`).join('\n');

    const text=await rec.run({blob,catalog:list});
    const m=String(text||'').match(/\{[\s\S]*\}/);
    const j=JSON.parse(m?m[0]:'{}');
    if(j.isBottle===false){scanState={url,status:'err',msg:'Op deze foto zien we geen flesetiket. Probeer het etiket recht en scherp te fotograferen.'};render();return}
    let cands=(j.candidates||[]).filter(c=>get(c.id)).map(c=>({id:c.id,conf:Math.max(0,Math.min(1,+c.conf||0))}));
    cands=[...cands,...dbMatch(j.guess||{})].sort((a,b)=>b.conf-a.conf).filter((c,i,a)=>a.findIndex(x=>x.id===c.id)===i).slice(0,3);
    const guess={...(j.guess||{}),...(code?{barcode:code}:{})};
    scanState={url,status:'done',res:{read:j.read||'',cands,guess}};
    render();
    if(cands[0]&&cands[0].conf>=.85){addRecent(cands[0].id);showBottle(cands[0].id)}
  }catch(e){
    scanState={url,status:'err',msg:e&&e.code==='rate_limited'?'Even te veel scans. Probeer het zo opnieuw.':e&&e.code==='not_granted'?'Geen toestemming voor herkenning. Zoek de fles via Zoeken.':'Herkennen lukte niet. Probeer een scherpere foto of zoek de fles via Zoeken.'};render();
  }
}
/* Fles bij een barcode: voorbeeldflessen, producten (ook andere inhouden) en eigen flessen. Voorloopnullen tellen niet (UPC-A = EAN-13 met 0). */
const digits=c=>String(c||'').replace(/\D/g,'').replace(/^0+/,'');
function byCode(code){const c0=digits(code);if(c0.length<6)return null;return all().find(b=>[b.ean,...(b.alt||[])].some(e=>e&&digits(e)===c0))||null}
function foundCode(code,url){
  try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}
  const b=byCode(code);
  scanState={url:url||null,status:'done',res:{read:code,code:true,cands:b?[{id:b.id,conf:1}]:[],guess:{barcode:code}}};tab='scan';closeSheet();render();
  if(b){addRecent(b.id);showBottle(b.id)}
}
/* Barcode met de camera: BarcodeDetector als de browser die heeft, anders js/barcode.js. Alles gebeurt op het toestel. */
let camStop=null;
const bcMsg=m=>{const e=$('#bcm');if(e)e.textContent=m};
async function showBarcode(){
  sheet(`<h2 style="font-size:26px;margin-bottom:4px">Barcode scannen</h2><p class="note" style="margin:0 0 12px">Houd de streepjescode op de fles in het kader. Dit werkt ook zonder internet.</p>
  <div class="bcv"><video id="bcv" playsinline muted autoplay aria-label="Camerabeeld"></video><span class="bcf" aria-hidden="true"></span></div>
  <p class="note" id="bcm" role="status" aria-live="polite">Camera starten…</p>
  <input type="file" id="bcfile" accept="image/*" hidden>
  <div class="row"><button class="btn sec" data-act="bcphoto">Foto kiezen</button><button class="btn sec" data-act="close">Annuleren</button></div>`);
  $('#bcfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;bcMsg('Barcode zoeken op de foto…');
    const c=window.Barcode&&await Barcode.fromFile(f);if(c){camStop&&camStop();foundCode(c,URL.createObjectURL(f))}else bcMsg('Geen barcode gevonden op deze foto. Fotografeer de streepjescode van dichtbij en scherp, of scan het etiket.')};
  if(!window.Barcode||!navigator.mediaDevices?.getUserMedia){bcMsg('Deze browser geeft geen camerabeeld. Kies een foto van de barcode.');return}
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}
  catch(e){bcMsg(e&&e.name==='NotAllowedError'?'Geen toegang tot de camera. Geef toestemming in je browser, of kies een foto van de barcode.':'De camera is niet beschikbaar. Kies een foto van de barcode.');return}
  const v=$('#bcv');if(!v||!$('#sheet').classList.contains('on')){stream.getTracks().forEach(t=>t.stop());return}
  v.srcObject=stream;await v.play().catch(()=>{});
  bcMsg('Zoeken naar een barcode…');
  const stopLive=Barcode.live(v,c=>{camStop&&camStop();foundCode(c)});
  camStop=()=>{stopLive();stream.getTracks().forEach(t=>t.stop());camStop=null};
}
function dbMatch(g){
  const p=byCode(g.barcode);if(p)return[{id:p.id,conf:.97}];
  const want=norm([g.brand,g.distillery,g.name].join(' ')).split(' ').filter(w=>w.length>1);
  if(!want.length)return[];
  const W=new Set(want);
  return PROD.filter(b=>!b.generic).map(b=>{const t=new Set(norm(b.d+' '+b.n).split(' ').filter(w=>w.length>1));let hit=0;W.forEach(w=>t.has(w)&&hit++);
    let sc=hit/Math.max(W.size,t.size);if(g.age&&b.age&&+g.age!==b.age)sc*=.3;if(g.age&&b.age&&+g.age===b.age)sc=Math.min(1,sc+.15);return{id:b.id,conf:Math.min(.9,sc)}})
   .filter(x=>x.conf>=.35).sort((a,b)=>b.conf-a.conf).slice(0,3);
}
/* Prijs melden: de gebruiker geeft een winkelprijs door; beheer keurt hem goed. */
/* Grenzen voor prijsmeldingen: per dag een maximum, en een sterk afwijkende prijs moet je bevestigen. */
const REP_DAY=10;
function refPrice(b){const ps=prices(b).filter(x=>!x.hidden).map(x=>x.p).sort((a,c)=>a-c);
  if(ps.length)return{med:ps[ps.length>>1],n:ps.length};return b.val?{med:(b.val[0]+b.val[1])/2,n:0}:null}
const myReports=id=>Object.values(S.reports||{}).filter(r=>pid(r.product)===id).slice(-3);
function reportShops(){return liveShops()?LIVE.shops.filter(x=>x.active!==false).map(x=>({id:x.id,n:x.n,c:x.c||''})):[]}
function showReport(id){const b=get(id);if(!b)return;const sh=reportShops();
  const sz=b.sizes?.length>1?b.sizes:b.ml?[b.ml]:[];
  sheet(`<h2 style="font-size:26px;margin-bottom:4px">Prijs melden</h2><p class="note" style="margin:0">${esc(b.n)}</p>
  <form id="frep" novalidate>
   ${sh.length?`<label class="f" for="rp_s">Winkel</label><select id="rp_s">${sh.map(x=>`<option value="${esc(x.id)}">${esc(x.n)}${x.c?' · '+esc(x.c):''}</option>`).join('')}<option value="">Andere winkel…</option></select>`:'<input type="hidden" id="rp_s" value="">'}
   <div id="rp_new" ${sh.length?'hidden':''}><label class="f" for="rp_n">Naam winkel</label><input type="text" id="rp_n" autocomplete="organization" placeholder="Bijv. Slijterij De Druif"><label class="f" for="rp_c">Plaats</label><input type="text" id="rp_c" autocomplete="address-level2"></div>
   <div class="two"><div><label class="f" for="rp_p">Prijs (€)</label><input type="text" id="rp_p" inputmode="decimal" placeholder="39,95"></div>
   ${sz.length?`<div><label class="f" for="rp_ml">Inhoud</label><select id="rp_ml">${sz.map(v=>`<option value="${v}" ${v===(b.ml||700)?'selected':''}>${fmtMl(v)}</option>`).join('')}</select></div>`:''}</div>
   <label class="f" for="rp_st">Voorraad</label><select id="rp_st"><option value="in">Op voorraad</option><option value="low">Laatste flessen</option></select>
   <p class="err" id="rp_err" role="alert"></p>
   <p class="fine" style="text-align:left">Je melding wordt gecontroleerd voordat hij zichtbaar is. Meld alleen prijzen die je zelf hebt gezien.</p>
   <div class="formbar"><button class="btn" type="submit">Versturen</button><button class="btn sec" type="button" data-act="back">Annuleren</button></div></form>`);
  const sel=$('#rp_s');if(sel.tagName==='SELECT')sel.onchange=()=>{$('#rp_new').hidden=!!sel.value};
  $('#rp_p').oninput=()=>{delete $('#frep').dataset.ok};
  $('#frep').onsubmit=e=>{e.preventDefault();sendReport(b)}}
async function sendReport(b){const err=m=>{$('#rp_err').textContent=m};
  const sid=$('#rp_s').value,shop=reportShops().find(x=>x.id===sid);
  const shopName=shop?shop.n:$('#rp_n').value.trim(),city=shop?shop.c:$('#rp_c').value.trim();
  let t=$('#rp_p').value.replace(/[€\s]/g,'');if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.');const price=Math.round(parseFloat(t)*100)/100;
  if(!shopName)return err('Kies een winkel of vul de naam in.');
  if(!(price>0)||!/^\d+(\.\d+)?$/.test(t))return err('Vul een geldige prijs in, bijvoorbeeld 39,95.');
  if(price>10000)return err('Dat bedrag lijkt te hoog. Controleer de prijs.');
  const r={product:b.id,pname:b.n,shopId:shop?.id||null,shopName:shopName.slice(0,80),city:city.slice(0,60),price,ml:+($('#rp_ml')?.value||b.ml||0)||null,stock:$('#rp_st').value,date:today(),status:'pending'};
  const key=(b.id+'__'+(shop?.id||norm(shopName).replace(/ /g,'-'))).slice(0,180);
  const todayN=Object.entries(S.reports||{}).filter(([k,x])=>x.date===r.date&&k!==key).length;
  if(todayN>=REP_DAY)return err(`Je kunt ${REP_DAY} prijzen per dag melden. Morgen kan het weer.`);
  const ref=refPrice(b),per=price*((b.ml||700)/(r.ml||b.ml||700));
  if(ref&&(per<ref.med*.4||per>ref.med*2.5)){
    if(!$('#frep').dataset.ok){$('#frep').dataset.ok='1';return err(`Deze prijs wijkt sterk af van wat we kennen (rond ${eur2(ref.med)}${ref.n?'':', marktwaarde'}). Klopt hij toch? Druk nogmaals op Versturen.`)}
    r.odd=true;
  }
  S.reports={...(S.reports||{}),[key]:r};save();
  if(!SH?.uid){toast('Bewaard. Melden aan Stillwood kan alleen met een account.');showBottle(b.id);return}
  try{const ref=SH.db.doc('submissions/'+SH.uid),snap=await ref.get();
    if(snap.exists)await ref.update({prices:{[key]:r}});else await ref.set({prices:{[key]:r}});
    toast('Bedankt! Je melding wordt gecontroleerd.')}catch(e){toast('Versturen lukte niet. Probeer het later opnieuw.')}
  showBottle(b.id)}
/* Nieuwe fles naar de moderatie (alleen in Claude); de gebruiker ziet hem meteen zelf. */
async function submit(b){
  if(!SH?.uid){toast('Toegevoegd aan je eigen lijst');return}
  try{
    const ref=SH.db.doc('submissions/'+SH.uid);
    const item={n:b.n,d:b.d,reg:b.reg,age:b.age,abv:b.abv,cask:b.cask,status:'pending',date:today()};
    const snap=await ref.get();
    if(snap.exists)await ref.update({items:{[b.id]:item}});else await ref.set({items:{[b.id]:item}});
    toast('Toegevoegd; wacht op moderatie');
  }catch(e){toast('Toegevoegd aan je eigen lijst; insturen lukte niet')}
}
function addRecent(id){S.recent=[id,...S.recent.filter(x=>x!==id)].slice(0,12);save()}

/* ---------- gate ---------- */
/* Leeftijdscheck: staat voorlopig uit. Bekijken kan met ?leeftijd achter het adres. */
const GATE=false||/[?&]leeftijd\b/.test(location.search);
function overlays(){const o=['#intro','#gate'].map(q=>$(q)).find(x=>x.classList.contains('on'));modal(o,!!o);return o}
function gate(){const g=$('#gate'),was=g.classList.contains('on');g.classList.toggle('on',GATE&&!S.dob&&!$('#intro').classList.contains('on'));overlays();if(!was&&g.classList.contains('on'))$('#dd').focus({preventScroll:true})}
{const y=$('#dy'),n=new Date().getFullYear();for(let v=n-18;v>=n-100;v--){const o=document.createElement('option');o.textContent=v;y.append(o)}}
$('#gateOk').onclick=()=>{
  const d=+$('#dd').value,m=+$('#dm').value,y=+$('#dy').value,msg=$('#gateMsg');
  if(!d||!m||!y){msg.textContent='Kies je dag, maand en jaar van geboorte.';return}
  const dt=new Date(y,m-1,d);if(dt.getMonth()!==m-1){msg.textContent='Die datum bestaat niet. Controleer de dag.';return}
  const n=new Date();let a=n.getFullYear()-y;if(n.getMonth()+1<m||(n.getMonth()+1===m&&n.getDate()<d))a--;
  if(a<18){msg.textContent='Sorry, Stillwood is alleen voor 18 jaar en ouder.';return}
  S.dob=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;save();gate();
};
/* Kennismaking: drie schermen bij het eerste gebruik. */
const INTRO=$('#intro'),SL=$('#slides');
function introStep(){return Math.round(SL.scrollLeft/Math.max(1,SL.clientWidth))}
function introSync(){const k=introStep();[...$('#dots').children].forEach((x,i)=>x.classList.toggle('on',i===k));$('#introNext').textContent=k>=2?'Aan de slag':'Volgende'}
function introDone(){S.intro=true;save();INTRO.classList.remove('on');overlays();gate();$('#main').focus?.({preventScroll:true})}
SL.addEventListener('scroll',()=>introSync(),{passive:true});
INTRO.addEventListener('click',e=>{const b=e.target.closest('[data-intro]');if(!b)return;
  if(b.dataset.intro==='skip')return introDone();
  const k=introStep();if(k>=2)return introDone();
  SL.scrollTo({left:(k+1)*SL.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});setTimeout(introSync,350)});
if(!S.intro){INTRO.classList.add('on');overlays();setTimeout(()=>$('#introNext').focus({preventScroll:true}),50)}
SL.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();SL.scrollTo({left:(introStep()+d)*SL.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-tab],[data-open],[data-act],[data-sort],[data-ps],[data-tag],[data-mode],[data-dist]');if(!t)return;
  if(t.dataset.mode){mode=t.dataset.mode;more=60;render();return}
  if(t.dataset.dist){showDist(t.dataset.dist);return}
  if(t.dataset.tab){
    // De ronde scanknop in de navigatie opent direct de camera (in dezelfde tik, anders blokkeert iOS dat).
    if(t.dataset.tab==='scan'&&t.closest('#nav'))$('#file').click();
    tab=t.dataset.tab;closeSheet();render();scrollTo(0,0);return}
  if(t.dataset.open){if(t.dataset.rec||tab==='scan')addRecent(t.dataset.open);showBottle(t.dataset.open);if(tab==='scan')render();return}
  if(t.dataset.sort){sort=t.dataset.sort;render();return}
  if(t.dataset.ps){psort=t.dataset.ps;showBottle(open);return}
  if(t.dataset.tag){t.setAttribute('aria-pressed',t.getAttribute('aria-pressed')!=='true');return}
  const a=t.dataset.act,id=open;
  switch(a){
   case 'more':more+=60;render();break;
   case 'fstock':F.stock=!F.stock;more=60;render();break;
   case 'fopen':fsheet(t.dataset.f);break;
   case 'fset':{const k=t.dataset.f,v=t.dataset.v;F[k]=v===''?null:k==='age'?+v:v;more=60;closeSheet();render();break}
   case 'fclear':F.reg=F.age=F.price=null;F.stock=false;more=60;render();break;
   case 'region':q='';F.age=F.price=null;F.stock=false;F.reg=gkey(t.dataset.r);mode='b';sort='score';more=60;tab='search';render();scrollTo(0,0);break;
   case 'topall':q='';F.reg=F.age=F.price=null;F.stock=false;mode='b';sort='score';more=60;tab='search';render();scrollTo(0,0);break;
   case 'pick':$('#file').click();break;
   case 'barcode':showBarcode();break;
   case 'bcphoto':$('#bcfile').click();break;
   case 'close':closeSheet();break;
   case 'back':showBottle(id);break;
   case 'privacy':showPrivacy();break;
   case 'retrydata':loadData();break;
   case 'clearscan':scanState=null;render();break;
   case 'rate':showRate(id);break;
   case 'saverate':S.ratings[id]={score:+$('#rs').value,nose:$('#rn').value.trim(),pal:$('#rp').value.trim(),fin:$('#rf').value.trim(),tags:[...document.querySelectorAll('#rt [aria-pressed=true]')].map(x=>x.dataset.tag),date:today()};save();toast('Beoordeling opgeslagen');showBottle(id);render();break;
   case 'rstep':{const v=Math.max(50,Math.min(100,+$('#rs').value+(+t.dataset.d)));rateShow(v);break}
   case 'delrate':delete S.ratings[id];save();showBottle(id);render();break;
   case 'reportprice':showReport(id);break;
   case 'wish':
     if(!S.wish[id]&&!S.collector&&Object.keys(S.wish).length>=10){toast('Gratis versie: maximaal 10 flessen');showCollector();break}
     showWish(id);break;
   case 'savewish':{const v=parseFloat($('#wa').value);S.wish[id]={alert:isFinite(v)&&v>0?v:null,added:today()};save();toast('Op je wensenlijst');showBottle(id);render();break}
   case 'delwish':delete S.wish[id];save();showBottle(id);render();break;
   case 'addcoll':
     if(!S.coll[id]&&!S.collector&&Object.values(S.coll).reduce((s,v)=>s+v.qty,0)>=25){toast('Gratis versie: maximaal 25 flessen');showCollector();break}
     showColl(id);break;
   case 'savecoll':{const q=Math.max(1,parseInt($('#cq').value)||1),p=parseFloat($('#cp').value);S.coll[id]={qty:q,paid:isFinite(p)?p:'',loc:$('#cl').value.trim(),open:$('#co').value==='1',added:S.coll[id]?.added||today()};save();toast('Collectie bijgewerkt');showBottle(id);render();break}
   case 'delcoll':delete S.coll[id];save();showBottle(id);render();break;
   case 'go':e.preventDefault();toast('In de echte app ga je hier naar de webshop van de slijterij');break;
   case 'newbottle':showNew(scanState?.res?.guess);break;
   case 'savenew':{const n=$('#nn').value.trim();if(!n){toast('Geef de fles een naam');break}
     const nid='u'+Date.now().toString(36);
     S.custom[nid]={id:nid,n,d:$('#nd').value.trim(),reg:$('#nr').value.trim(),age:parseInt($('#na').value)||null,abv:parseFloat($('#nb').value)||'?',cask:$('#nc').value.trim(),ean:scanState?.res?.guess?.barcode||undefined,custom:true,liq:'#b8692a',lab:'#efe6d2',val:null};
     addRecent(nid);save();render();showBottle(nid);submit(S.custom[nid]);break}
   case 'copycoll':{const lines=Object.entries(S.coll).map(([i,v])=>{const b=get(i);return b?`${v.qty}× ${b.n}${v.paid?' (aankoop '+eur(v.paid)+')':''}${b.val?' — waarde '+eur(b.val[0])+'–'+eur(b.val[1]):''}`:''}).filter(Boolean).join('\n');
     navigator.clipboard?.writeText('Mijn whiskycollectie\n'+lines).then(()=>toast('Overzicht gekopieerd'),()=>toast('Kopiëren lukte niet'));break}
   case 'collector':showCollector();break;
   case 'togglecoll':S.collector=!S.collector;save();closeSheet();render();toast(S.collector?'Collector staat aan':'Terug naar gratis');break;
   case 'verify':showVerify();break;
   case 'doverify':S.verified=true;save();closeSheet();render();toast('Geverifieerd als 18+');break;
   case 'reset':S={dob:S.dob,intro:true,verified:false,ratings:{},wish:{},coll:{},custom:{},recent:[],collector:false};save();render();toast('Alles gewist');break;
  }
});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
$('#file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)doScan(f)};

render();gate();loadData();
/* Offline werken: alleen buiten Claude (daar regelt de omgeving zelf het laden) en via http(s). */
if('serviceWorker' in navigator&&!window.claude&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
Platform.shared().then(async c=>{
  if(!c)return;SH=c;
  try{LIVE=await LiveData.load(c.db);BASE=null}catch(e){}
  // status van eigen prijsmeldingen bijwerken (goedgekeurd/afgewezen in beheer)
  try{if(c.uid&&S.reports){const d=(await c.db.doc('submissions/'+c.uid).get()).data()?.prices||{};let ch=false;
    for(const [k,r] of Object.entries(S.reports))if(d[k]?.status&&d[k].status!==r.status){S.reports[k]={...r,status:d[k].status};ch=true}if(ch)save()}}catch(e){}
  render();
});
Platform.recognizer().then(r=>{rec=r;scanAvail=!!r;if(tab==='scan')render()}).catch(()=>{scanAvail=false});
initDb();
}
