// Eigen barcodedecoder (js/barcode.js) op gemaakte beelden: scherp, klein, ruis, onscherp, scheef, rechtop.
const test=require('node:test');const assert=require('node:assert');
global.window={};require('../js/barcode.js');const B=window.Barcode;
const {image}=require('./barcode-gen.js');
const CODES=['5000281003627','5010494195286','8710625001307','0082184090442','96385074','5029704217366'];
const CASES=[{},{scale:2},{scale:1.6},{noise:40},{blur:2},{blur:3,noise:30},{scale:2,noise:50,blur:1},{tilt:.1},{vertical:true,W:480,H:640}];
test('leest EAN-13, UPC-A en EAN-8 onder verschillende omstandigheden',()=>{
  const bad=[];for(const c of CODES)for(const o of CASES){const r=B.decode(image(c,o));if(r!==c)bad.push(c+' '+JSON.stringify(o)+' -> '+r)}
  assert.deepStrictEqual(bad,[]);
});
test('geen valse barcode in ruis',()=>{
  let hits=0;for(let s=1;s<120;s++)if(B.decode(image('5000281003627',{scale:0,noise:120,seed:s})))hits++;
  assert.strictEqual(hits,0);
});
test('controlecijfer',()=>{assert.ok(B._sumOK('5000281003627'));assert.ok(!B._sumOK('5000281003628'))});
