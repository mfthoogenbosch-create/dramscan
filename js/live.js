/* Beheerdata die de app leest en de beheeromgeving schrijft.
   Opslag: Claude db. Paden:
   shops/<id>             {n, c, km, active}
   prices/<shop>__<prod>  {shop, product, price, stock: 'in'|'low'|'out', updated}
   promos/<id>            {shop, product, pct, from, to, active}
   catalog/<prod>         correctie {n?, d?, reg?, age?, abv?, ml?, hidden?} of nieuw product {new:true, ...}
   settings/sponsor       {product, by, active}
   submissions/<uid>      {items: {<id>: {n, d, reg, age, abv, cask, status, date}},
                           prices: {<prod>__<winkel>: {product, pname, shopId?, shopName, city, price, ml, stock, date, status}}}
                          (eigen inzendingen en prijsmeldingen) */
const LiveData=(()=>{
  const MAX_PCT=25; // Alcoholwet: buiten de horeca max. 25% korting
  const rows=snap=>snap.docs.map(d=>({id:d.id,...d.data()}));
  async function load(db){
    const [shops,prices,promos,catalog,sponsor]=await Promise.all([
      db.collection('shops').get(),db.collection('prices').get(),db.collection('promos').get(),
      db.collection('catalog').get(),db.doc('settings/sponsor').get()
    ]);
    return{shops:rows(shops),prices:rows(prices),promos:rows(promos),catalog:rows(catalog),sponsor:sponsor.exists?sponsor.data():null};
  }
  const priceId=(shop,product)=>shop+'__'+product;
  const promoActive=(x,day)=>x.active!==false&&(!x.from||x.from<=day)&&(!x.to||x.to>=day);
  /* Pas correcties toe, verberg producten en voeg goedgekeurde nieuwe toe. */
  function applyCatalog(base,catalog){
    const byId=new Map(catalog.map(c=>[c.id,c]));
    const out=[];
    for(const b of base){const c=byId.get(b.id);if(c?.hidden)continue;out.push(c&&!c.new?{...b,...pick(c)}:b)}
    for(const c of catalog)if(c.new&&!c.hidden)out.push({...pick(c),id:c.id,custom:false,approved:true,liq:'#b8692a',lab:'#efe6d2',val:null});
    return out;
  }
  const FIELDS=['n','d','reg','age','abv','ml','cask'];
  function pick(c){const o={};for(const k of FIELDS)if(c[k]!==undefined&&c[k]!==null&&c[k]!=='')o[k]=c[k];return o}
  return{MAX_PCT,load,priceId,promoActive,applyCatalog,FIELDS};
})();
