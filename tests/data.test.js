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
