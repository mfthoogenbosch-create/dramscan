/* Dramscan-beheeromgeving. Schrijft de data die js/live.js beschrijft. */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=v=>'€ '+(+v).toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const newId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)};

let C=null;            // {db, uid, admin}
let D={shops:[],prices:[],promos:[],catalog:[],sponsor:null,subs:[]};
let PROD=[];           // producten uit products.json
let view='home',q='',edit=null,priceShop='',pick={};
const ICO={'home':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>', 'subs':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z"/></svg>', 'prod':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4v4l2 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3Z"/><path d="M8 12h8v5H8"/></svg>', 'shops':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v10h16V10"/><path d="M3 4h18l-1 6H4Z"/><path d="M10 20v-5h4v5"/></svg>', 'prices':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="8" cy="8" r="1.5"/></svg>', 'promos':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>', 'sponsor':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4h4l6 5V5L7 10Z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>'};
const TABS=[['home','Overzicht'],['subs','Inzendingen'],['prod','Producten'],['shops','Slijterijen'],['prices','Prijzen'],['promos','Acties'],['sponsor','Sponsoring']];
const STOCK={in:'Op voorraad',low:'Laatste flessen',out:'Uitverkocht'};

/* ---------- data ---------- */
const base=()=>[...CAT.map(b=>({id:b.id,n:b.n,d:b.d,reg:b.reg,age:b.age,abv:b.abv,demo:true})),...PROD];
const products=()=>{
  const cat=new Map(D.catalog.map(c=>[c.id,c]));
  const list=base().map(b=>{const c=cat.get(b.id);return c&&!c.new?{...b,...c,id:b.id,hidden:!!c.hidden,fixed:true}:b});
  for(const c of D.catalog)if(c.new)list.push({...c,approved:true});
  return list;
};
const prod=id=>products().find(p=>p.id===id);
const pname=id=>prod(id)?.n||id;
const shop=id=>D.shops.find(s=>s.id===id);
const pending=()=>D.subs.flatMap(s=>Object.entries(s.items||{}).map(([id,it])=>({uid:s.id,id,...it}))).filter(x=>x.status==='pending');

async function loadAll(){
  const [live,subs]=await Promise.all([LiveData.load(C.db),C.db.collection('submissions').get()]);
  D={...live,subs:subs.docs.map(d=>({id:d.id,...d.data()}))};
}
async function write(fn,ok){
  try{await fn();await loadAll();render();if(ok)toast(ok)}
  catch(e){toast(e?.code==='invalid_argument'?'Opslaan geweigerd: geen beheerrechten of ongeldige invoer':e?.code==='quota_exceeded'?'Database vol: verwijder eerst oude gegevens':'Opslaan mislukt, probeer het opnieuw')}
}

/* ---------- views ---------- */
const V={};
V.home=()=>{
  const live=D.shops.some(s=>s.active!==false),day=today();
  const k=[['subs',pending().length,'Inzendingen wachten',pending().length>0],['shops',D.shops.length,'Slijterijen'],['prices',D.prices.length,'Prijzen ingevoerd'],
    ['promos',D.promos.filter(x=>LiveData.promoActive(x,day)).length,'Acties actief'],['prod',D.catalog.filter(c=>!c.new).length,'Productcorrecties'],['prod',D.catalog.filter(c=>c.new).length,'Goedgekeurde nieuwe flessen']];
  return `<h2>Overzicht</h2>
  <p class="status ${live?'live':''}">${live?'De app toont de slijterijen, prijzen en acties uit deze beheeromgeving.':'Er zijn nog geen actieve slijterijen. De app toont daarom nog voorbeeldprijzen bij verzonnen slijterijen.'}</p>
  <div class="kpis">${k.map(([v,n,l,hot])=>`<button data-go="${v}" class="${hot?'hot':''}"><b>${n}</b><span>${l}</span></button>`).join('')}</div>
  <p class="note">${PROD.length} producten uit Open Food Facts en ${CAT.length} voorbeeldflessen. Wijzigingen zijn direct zichtbaar voor iedereen die de app opnieuw opent.</p>
  ${D.shops.length?'':`<div class="form"><p class="full" style="margin:0">Nog leeg? Neem de ${SHOPS.length} voorbeeldslijterijen over als startpunt; je kunt ze daarna aanpassen of verwijderen.</p><div class="act"><button class="btn sec sm" data-act="seedshops">Voorbeeldslijterijen overnemen</button></div></div>`}`;
};
V.subs=()=>{
  const p=pending(),done=D.subs.flatMap(s=>Object.values(s.items||{})).filter(x=>x.status!=='pending').length;
  return `<h2>Inzendingen</h2><p class="lead">Flessen die gebruikers toevoegen als de scan ze niet kent. Goedgekeurd komen ze in de catalogus voor iedereen.</p>
  ${p.length?`<div class="wrap"><table class="stack"><thead><tr><th>Fles</th><th>Distilleerderij</th><th>Regio</th><th>Leeftijd</th><th>ABV</th><th>Ingestuurd</th><th></th></tr></thead><tbody>
  ${p.map(x=>`<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.d)}</td><td>${esc(x.reg)}</td><td>${x.age?esc(x.age)+' jaar':''}</td><td>${x.abv&&x.abv!=='?'?esc(x.abv)+'%':''}</td><td>${esc(x.date)}</td>
   <td><div class="row"><button class="btn sm" data-act="approve" data-uid="${esc(x.uid)}" data-id="${esc(x.id)}">Goedkeuren</button><button class="btn sm danger" data-act="reject" data-uid="${esc(x.uid)}" data-id="${esc(x.id)}">Afwijzen</button></div></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="empty">Geen inzendingen die wachten.</p>'}
  <p class="note">${done} eerder afgehandeld. Corrigeer een goedgekeurde fles daarna onder Producten.</p>`;
};
V.prod=()=>{
  const ql=norm(q);
  const r=products().filter(p=>!ql||norm(p.n+' '+p.d+' '+(p.ean||'')+' '+p.id).includes(ql));
  return `<h2>Producten</h2><p class="lead">Corrigeer gegevens of verberg een product. Correcties overschrijven de bron; "Herstellen" haalt ze weg.</p>
  <div class="${edit?.type==='prod'?'split':''}">${edit?.type==='prod'?'<div class="sp-f">'+prodForm(prod(edit.id))+'</div>':''}<div class="sp-l">
  <input type="search" id="q" placeholder="Zoek op naam, merk of barcode" value="${esc(q)}" aria-label="Zoek product">
  <div class="wrap" style="margin-top:10px"><table class="stack"><thead><tr><th>Product</th><th>Merk</th><th>Soort/regio</th><th>ABV</th><th>Status</th><th></th></tr></thead><tbody>
  ${r.slice(0,60).map(p=>`<tr><td><b>${esc(p.n)}</b>${p.ean?`<br><span class="note">${esc(p.ean)}</span>`:''}</td><td>${esc(p.d)}</td><td>${esc(p.reg)}</td><td>${p.abv?esc(p.abv)+'%':''}</td>
   <td>${p.hidden?'<span class="pill w">Verborgen</span>':p.approved?'<span class="pill ok">Ingestuurd</span>':p.fixed?'<span class="pill">Gecorrigeerd</span>':p.demo?'<span class="pill">Voorbeeld</span>':''}</td>
   <td><button class="btn sec sm" data-act="editprod" data-id="${esc(p.id)}">Bewerken</button></td></tr>`).join('')}
  </tbody></table></div>${r.length>60?`<p class="note">${r.length-60} meer; verfijn je zoekopdracht.</p>`:''}</div></div>`;
};
function prodForm(p){
  if(!p)return'';
  return `<form class="form" id="fprod"><h3 class="full" style="font-size:20px">${esc(p.n)}</h3>
  ${[['n','Naam','text'],['d','Merk of distilleerderij','text'],['reg','Soort of regio','text'],['age','Leeftijd (jaar)','number'],['abv','ABV %','number'],['ml','Inhoud (ml)','number']].map(([k,l,t])=>
   `<div><label class="f" for="p_${k}">${l}</label><input type="${t}" id="p_${k}" value="${esc(p[k]??'')}" ${t==='number'?'step="any" inputmode="decimal"':''}></div>`).join('')}
  <label class="chk full"><input type="checkbox" id="p_hidden" ${p.hidden?'checked':''}> Verbergen in de app</label>
  <div class="act"><button class="btn" type="submit">Opslaan</button><button class="btn sec" type="button" data-act="cancel">Annuleren</button>
  ${p.fixed||p.approved?`<button class="btn danger" type="button" data-act="resetprod" data-id="${esc(p.id)}">${p.approved?'Uit catalogus halen':'Herstellen'}</button>`:''}</div></form>`;
}
V.shops=()=>`<h2>Slijterijen</h2><p class="lead">Winkels waarvan de app prijs en voorraad toont. Inactieve winkels blijven bewaard maar zijn onzichtbaar.</p>
  <div class="split"><div class="sp-f">${shopForm(edit?.type==='shop'?shop(edit.id):null)}</div><div class="sp-l">
  ${D.shops.length?`<div class="wrap"><table class="stack"><thead><tr><th>Naam</th><th>Plaats</th><th>Afstand</th><th>Prijzen</th><th>Status</th><th></th></tr></thead><tbody>
  ${D.shops.slice().sort((a,b)=>String(a.n).localeCompare(b.n)).map(s=>`<tr><td><b>${esc(s.n)}</b></td><td>${esc(s.c)}</td><td class="num">${esc(String(s.km??'').replace('.',','))} km</td><td class="num">${D.prices.filter(x=>x.shop===s.id).length}</td>
   <td>${s.active===false?'<span class="pill">Inactief</span>':'<span class="pill ok">Actief</span>'}</td>
   <td><div class="row"><button class="btn sec sm" data-act="editshop" data-id="${esc(s.id)}">Bewerken</button><button class="btn sm danger" data-act="delshop" data-id="${esc(s.id)}">Verwijderen</button></div></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="empty">Nog geen slijterijen.</p>'}</div></div>
  <p class="note">Afstand is voorlopig een vaste waarde vanaf de startregio; met locatie van de gebruiker wordt dit later echte afstand.</p>`;
function shopForm(s){
  return `<form class="form" id="fshop" data-id="${esc(s?.id||'')}"><h3 class="full" style="font-size:20px">${s?'Slijterij bewerken':'Slijterij toevoegen'}</h3>
  <div><label class="f" for="s_n">Naam</label><input type="text" id="s_n" required value="${esc(s?.n||'')}"></div>
  <div><label class="f" for="s_c">Plaats</label><input type="text" id="s_c" value="${esc(s?.c||'')}"></div>
  <div><label class="f" for="s_km">Afstand (km)</label><input type="number" id="s_km" min="0" step="0.1" inputmode="decimal" value="${esc(s?.km??'')}"></div>
  <label class="chk"><input type="checkbox" id="s_active" ${s?.active===false?'':'checked'}> Actief</label>
  <p class="err" id="s_err"></p>
  <div class="act"><button class="btn" type="submit">${s?'Opslaan':'Toevoegen'}</button>${s?'<button class="btn sec" type="button" data-act="cancel">Annuleren</button>':''}</div></form>`;
}
V.prices=()=>{
  if(!D.shops.length)return `<h2>Prijzen</h2><p class="empty">Voeg eerst een slijterij toe.</p><button class="btn" data-go="shops">Naar slijterijen</button>`;
  if(!shop(priceShop))priceShop=D.shops[0].id;
  const list=D.prices.filter(x=>x.shop===priceShop).sort((a,b)=>pname(a.product).localeCompare(pname(b.product)));
  return `<h2>Prijzen</h2><p class="lead">Prijs en voorraad per slijterij. De app toont alleen flessen die op voorraad zijn of bijna op.</p>
  <div class="split"><div class="sp-f"><label class="f" for="pshop">Slijterij</label><select id="pshop">${D.shops.map(s=>`<option value="${esc(s.id)}" ${s.id===priceShop?'selected':''}>${esc(s.n)} (${esc(s.c)})</option>`).join('')}</select>
  <form class="form" id="fprice"><h3 class="full" style="font-size:20px">Prijs invoeren of wijzigen</h3>
  <div class="full">${picker('price')}</div>
  <div><label class="f" for="pr_p">Prijs (€)</label><input type="number" id="pr_p" min="0" step="0.01" inputmode="decimal" value="${esc(edit?.type==='price'?edit.price:'')}"></div>
  <div><label class="f" for="pr_s">Voorraad</label><select id="pr_s">${Object.entries(STOCK).map(([k,l])=>`<option value="${k}" ${edit?.type==='price'&&edit.stock===k?'selected':''}>${l}</option>`).join('')}</select></div>
  <p class="err" id="pr_err"></p>
  <div class="act"><button class="btn" type="submit">Opslaan</button></div></form></div><div class="sp-l">
  ${list.length?`<div class="wrap"><table class="stack"><thead><tr><th>Product</th><th>Prijs</th><th>Voorraad</th><th>Bijgewerkt</th><th></th></tr></thead><tbody>
  ${list.map(x=>`<tr><td><b>${esc(pname(x.product))}</b></td><td class="num">${eur(x.price)}</td><td>${STOCK[x.stock]||''}</td><td>${esc(x.updated||'')}</td>
   <td><div class="row"><button class="btn sec sm" data-act="editprice" data-id="${esc(x.id)}">Wijzigen</button><button class="btn sm danger" data-act="delprice" data-id="${esc(x.id)}">Verwijderen</button></div></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="empty">Nog geen prijzen voor deze slijterij.</p>'}</div></div>`;
};
V.promos=()=>{
  const day=today();
  return `<h2>Acties</h2><p class="lead">Kortingsacties van slijterijen. Meer dan ${LiveData.MAX_PCT}% korting op alcohol is buiten de horeca niet toegestaan (Alcoholwet) en kan hier niet worden opgeslagen.</p>
  <div class="split"><div class="sp-f">${D.shops.length?`<form class="form" id="fpromo"><h3 class="full" style="font-size:20px">Actie toevoegen</h3>
  <div class="full">${picker('promo')}</div>
  <div><label class="f" for="pm_s">Slijterij</label><select id="pm_s">${D.shops.map(s=>`<option value="${esc(s.id)}">${esc(s.n)}</option>`).join('')}</select></div>
  <div><label class="f" for="pm_pct">Korting %</label><input type="number" id="pm_pct" min="1" max="100" step="1" inputmode="numeric"></div>
  <div><label class="f" for="pm_from">Van</label><input type="date" id="pm_from" value="${day}"></div>
  <div><label class="f" for="pm_to">Tot en met</label><input type="date" id="pm_to"></div>
  <p class="err" id="pm_err"></p>
  <div class="act"><button class="btn" type="submit">Actie opslaan</button></div></form>`:'<p class="empty">Voeg eerst een slijterij toe.</p>'}</div><div class="sp-l">
  ${D.promos.length?`<div class="wrap"><table class="stack"><thead><tr><th>Product</th><th>Slijterij</th><th>Korting</th><th>Periode</th><th>Status</th><th></th></tr></thead><tbody>
  ${D.promos.map(x=>`<tr><td><b>${esc(pname(x.product))}</b></td><td>${esc(shop(x.shop)?.n||'?')}</td><td class="num">${esc(x.pct)}%</td><td>${esc(x.from||'')} – ${esc(x.to||'open')}</td>
   <td>${+x.pct>LiveData.MAX_PCT?'<span class="pill w">Te hoog, verborgen</span>':LiveData.promoActive(x,day)?'<span class="pill ok">Actief</span>':'<span class="pill">Niet actief</span>'}</td>
   <td><button class="btn sm danger" data-act="delpromo" data-id="${esc(x.id)}">Verwijderen</button></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="empty">Geen acties.</p>'}</div></div>`;
};
V.sponsor=()=>{
  const s=D.sponsor;
  return `<h2>Sponsoring</h2><p class="lead">Eén gesponsorde fles bovenaan Zoeken, altijd gelabeld "Gesponsord" en alleen zichtbaar voor geverifieerde 18+ gebruikers. Sponsoring beïnvloedt nooit scores of volgorde.</p>
  <p class="status ${s?.active?'live':''}">${s?.active?`Nu gesponsord: <b>${esc(pname(s.product))}</b> door ${esc(s.by||'onbekend')}.`:'Er is nu geen gesponsorde fles.'}</p>
  <form class="form" id="fsponsor"><div class="full">${picker('sponsor')}</div>
  <div><label class="f" for="sp_by">Adverteerder</label><input type="text" id="sp_by" value="${esc(s?.by||'')}"></div>
  <label class="chk"><input type="checkbox" id="sp_active" ${s?.active?'checked':''}> Actief</label>
  <p class="err" id="sp_err"></p>
  <div class="act"><button class="btn" type="submit">Opslaan</button></div></form>`;
};

/* Productkiezer: zoekveld met treffers; de keuze staat in pick[key]. */
function picker(key){
  const id=pick[key];
  return `<label class="f" for="pk_${key}">Product</label>
  ${id?`<div class="picked">${esc(pname(id))} <button type="button" class="btn sec sm" data-act="unpick" data-key="${key}">Ander product</button></div>`:
  `<input type="search" id="pk_${key}" data-pick="${key}" placeholder="Zoek op naam, merk of barcode" autocomplete="off"><div class="hits" id="hits_${key}"></div>`}`;
}
function hits(key,val){
  const ql=norm(val),box=$('#hits_'+key);if(!box)return;
  if(ql.length<2){box.innerHTML='';return}
  box.innerHTML=products().filter(p=>!p.hidden&&norm(p.n+' '+p.d+' '+(p.ean||'')).includes(ql)).slice(0,12)
    .map(p=>`<button type="button" data-act="pick" data-key="${key}" data-id="${esc(p.id)}">${esc(p.n)}${p.ean?' · '+esc(p.ean):''}</button>`).join('')||'<p class="note">Niets gevonden.</p>';
}

/* ---------- shell ---------- */
function render(){
  $('#tabs').innerHTML=C?.admin?TABS.map(([k,l])=>`<button data-go="${k}" ${k===view?'aria-current="page"':''}>${ICO[k]}<span>${l}</span>${k==='subs'&&pending().length?`<span class="n">${pending().length}</span>`:''}</button>`).join(''):'';
  $('#main').innerHTML=V[view]();
  document.querySelectorAll('#main table.stack').forEach(t=>{const h=[...t.tHead.rows[0].cells].map(c=>c.textContent);t.querySelectorAll('tbody tr').forEach(r=>[...r.cells].forEach((c,i)=>c.dataset.l=h[i]||''))});
  const qi=$('#q');if(qi)qi.oninput=()=>{q=qi.value;const p=qi.selectionStart;render();const j=$('#q');j.focus();j.setSelectionRange(p,p)};
  const ps=$('#pshop');if(ps)ps.onchange=()=>{priceShop=ps.value;edit=null;render()};
  document.querySelectorAll('[data-pick]').forEach(i=>i.oninput=()=>hits(i.dataset.pick,i.value));
}
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:null};

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-go],[data-act]');if(!t)return;
  if(t.dataset.go){view=t.dataset.go;edit=null;pick={};render();scrollTo(0,0);return}
  const a=t.dataset.act,id=t.dataset.id,db=C.db;
  switch(a){
   case 'cancel':edit=null;render();break;
   case 'pick':pick[t.dataset.key]=id;render();break;
   case 'unpick':delete pick[t.dataset.key];render();break;
   case 'seedshops':write(async()=>{for(const s of SHOPS)await db.collection('shops').doc(newId('s')).set({n:s.n,c:s.c,km:s.km,active:true})},'Voorbeeldslijterijen overgenomen');break;
   case 'approve':{
     const sub=D.subs.find(s=>s.id===t.dataset.uid),it=sub?.items?.[id];if(!it)break;
     write(async()=>{
       await db.doc('catalog/'+id).set({new:true,n:it.n,d:it.d||'',reg:it.reg||'',age:it.age||null,abv:num(it.abv),cask:it.cask||'',approved:today()});
       await db.doc('submissions/'+sub.id).update({items:{[id]:{status:'approved',handled:today()}}});
     },'Goedgekeurd en toegevoegd aan de catalogus');break}
   case 'reject':{
     const sub=D.subs.find(s=>s.id===t.dataset.uid);if(!sub)break;
     write(()=>db.doc('submissions/'+sub.id).update({items:{[id]:{status:'rejected',handled:today()}}}),'Afgewezen');break}
   case 'editprod':edit={type:'prod',id};render();scrollTo(0,0);break;
   case 'resetprod':if(!confirmTwice(t))break;write(()=>db.doc('catalog/'+id).delete(),'Correctie verwijderd');edit=null;break;
   case 'editshop':edit={type:'shop',id};render();scrollTo(0,0);break;
   case 'delshop':if(!confirmTwice(t))break;write(async()=>{
       for(const x of D.prices.filter(x=>x.shop===id))await db.doc('prices/'+x.id).delete();
       for(const x of D.promos.filter(x=>x.shop===id))await db.doc('promos/'+x.id).delete();
       await db.doc('shops/'+id).delete()},'Slijterij en haar prijzen verwijderd');break;
   case 'editprice':{const x=D.prices.find(p=>p.id===id);if(!x)break;edit={type:'price',price:x.price,stock:x.stock};pick.price=x.product;render();break}
   case 'delprice':write(()=>db.doc('prices/'+id).delete(),'Prijs verwijderd');break;
   case 'delpromo':write(()=>db.doc('promos/'+id).delete(),'Actie verwijderd');break;
  }
});
/* Verwijderen vraagt een tweede klik op dezelfde knop (confirm() werkt niet in de viewer). */
function confirmTwice(b){if(b.dataset.sure)return true;b.dataset.sure='1';const o=b.textContent;b.textContent='Zeker weten?';setTimeout(()=>{if(b.isConnected){b.textContent=o;delete b.dataset.sure}},4000);return false}

document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,db=C.db;
  if(f.id==='fprod'){
    const p=prod(edit.id),o={};
    for(const k of ['n','d','reg']){const v=$('#p_'+k).value.trim();if(v&&v!==String(p[k]??''))o[k]=v}
    for(const k of ['age','abv','ml']){const v=num($('#p_'+k).value);if(v!==null&&v!==p[k])o[k]=v}
    const hidden=$('#p_hidden').checked;
    if(p.approved)return write(()=>db.doc('catalog/'+p.id).update({...o,hidden}),'Opgeslagen').then(()=>{edit=null;render()});
    const prev=D.catalog.find(c=>c.id===p.id)||{};
    const next={...prev,...o,hidden};delete next.id;
    return write(()=>db.doc('catalog/'+p.id).set(next),'Correctie opgeslagen').then(()=>{edit=null;render()});
  }
  if(f.id==='fshop'){
    const n=$('#s_n').value.trim();if(!n){$('#s_err').textContent='Geef de slijterij een naam.';return}
    const km=num($('#s_km').value);
    const id=f.dataset.id||newId('s');
    return write(()=>db.doc('shops/'+id).set({n,c:$('#s_c').value.trim(),km:km??0,active:$('#s_active').checked}),'Slijterij opgeslagen').then(()=>{edit=null;render()});
  }
  if(f.id==='fprice'){
    const product=pick.price,price=num($('#pr_p').value);
    if(!product){$('#pr_err').textContent='Kies een product.';return}
    if(!(price>0)){$('#pr_err').textContent='Vul een prijs in.';return}
    return write(()=>db.doc('prices/'+LiveData.priceId(priceShop,product)).set({shop:priceShop,product,price:Math.round(price*100)/100,stock:$('#pr_s').value,updated:today()}),'Prijs opgeslagen').then(()=>{edit=null;delete pick.price;render()});
  }
  if(f.id==='fpromo'){
    const product=pick.promo,pct=num($('#pm_pct').value),from=$('#pm_from').value,to=$('#pm_to').value;
    const err=m=>{$('#pm_err').textContent=m};
    if(!product)return err('Kies een product.');
    if(!(pct>0))return err('Vul een kortingspercentage in.');
    if(pct>LiveData.MAX_PCT)return err(`Niet toegestaan: de Alcoholwet staat buiten de horeca maximaal ${LiveData.MAX_PCT}% korting toe.`);
    if(to&&from&&to<from)return err('De einddatum ligt voor de begindatum.');
    return write(()=>db.collection('promos').doc(newId('a')).set({product,shop:$('#pm_s').value,pct,from,to,active:true}),'Actie opgeslagen').then(()=>{delete pick.promo;render()});
  }
  if(f.id==='fsponsor'){
    const product=pick.sponsor||D.sponsor?.product,active=$('#sp_active').checked;
    if(active&&!product){$('#sp_err').textContent='Kies een product.';return}
    return write(()=>db.doc('settings/sponsor').set({product:product||null,by:$('#sp_by').value.trim(),active}),'Sponsoring opgeslagen').then(()=>{delete pick.sponsor;render()});
  }
});

/* ---------- start ---------- */
V.nodb=()=>`<div class="gate"><h2>Beheer niet beschikbaar</h2><p>De beheeromgeving werkt in de Claude-versie van Dramscan, waar de gedeelde database draait. In de versie met eigen server komt beheer later.</p><a class="btn sec" href="index.html">Naar de app</a></div>`;
V.noaccess=()=>`<div class="gate"><h2>Geen toegang</h2><p>Alleen de eigenaar en mensen die als Editor zijn uitgenodigd kunnen Dramscan beheren.</p><a class="btn sec" href="index.html">Naar de app</a></div>`;
V.loaderr=()=>`<div class="gate"><h2>Laden mislukt</h2><p>De beheerdata kon niet worden gelezen. Probeer de pagina later opnieuw.</p></div>`;
(async()=>{
  const timer=setTimeout(()=>{if(!C){$('#main').innerHTML='<p class="note">Verbinden met de database duurt lang…</p>'}},10000);
  C=await Platform.shared();clearTimeout(timer);
  if(!C){view='nodb';return render()}
  if(!C.admin){view='noaccess';return render()}
  try{
    const [,p]=await Promise.all([loadAll(),fetch('products.json').then(r=>r.json()).catch(()=>[])]);
    PROD=p.map(x=>({id:'p'+x.ean,n:x.brand&&!norm(x.n).includes(norm(x.brand).split(' ')[0])?x.brand+' '+x.n:x.n,d:x.brand,reg:x.type,age:x.age,abv:x.abv,ml:x.ml,ean:x.ean}));
  }catch(e){view='loaderr'}
  render();
})();
}
