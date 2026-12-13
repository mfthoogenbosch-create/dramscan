// Gegevenscontrole van products.json en distilleries.json (node --test, geen browser nodig).
const test=require('node:test');const assert=require('node:assert');const fs=require('fs');const path=require('path');
const R=f=>path.join(__dirname,'..',f);
const P=JSON.parse(fs.readFileSync(R('products.json')));const D=JSON.parse(fs.readFileSync(R('distilleries.json')));
test('elke barcode komt één keer voor',()=>{
  const all=P.flatMap(p=>[p.ean,...(p.alt||[])]);assert.strictEqual(new Set(all).size,all.length);
});
test('elke productfoto bestaat',()=>{
  const miss=P.filter(p=>p.img&&!fs.existsSync(R(p.img))).map(p=>p.ean);assert.deepStrictEqual(miss,[]);
});
test('alcoholpercentage tussen 30 en 75',()=>{
  assert.deepStrictEqual(P.filter(p=>p.abv!=null&&(p.abv<30||p.abv>75)).map(p=>p.n),[]);
});
test('namen en ids van distilleerderijen zijn uniek',()=>{
  assert.strictEqual(new Set(D.map(d=>d.id)).size,D.length);
});
test('geen twee zichtbare producten met dezelfde naam',()=>{
  const c={};for(const p of P.filter(p=>!p.generic)){const k=p.n.toLowerCase();c[k]=(c[k]||0)+1}
  assert.deepStrictEqual(Object.keys(c).filter(k=>c[k]>1),[]);
});
test('voorbeeldflessen verwijzen naar een bestaand product',()=>{
  const src=fs.readFileSync(R('js/data.js'),'utf8');const eans=[...src.matchAll(/ean:'(\d+)'/g)].map(m=>m[1]);
  const have=new Set(P.map(p=>p.ean));assert.deepStrictEqual(eans.filter(e=>!have.has(e)),[]);
});
test('elke distilleerderijfoto bestaat en heeft naamsvermelding',()=>{
  const bad=D.filter(d=>d.photo).filter(d=>!fs.existsSync(R(d.photo.f))||!(d.photo.c<d.photo.cols&&d.photo.r<d.photo.rows)||!d.photo.by||!/CC|public domain|PD|GFDL/i.test(d.photo.license)||!/^https:\/\/commons\.wikimedia\.org\//.test(d.photo.page));
  assert.deepStrictEqual(bad.map(d=>d.name),[]);
});
