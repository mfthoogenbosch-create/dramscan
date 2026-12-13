/* Maakt een testafbeelding van een EAN-13/EAN-8 (voor tests van js/barcode.js). */
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const G=L.map(p=>[...p].map(b=>b==='1'?'0':'1').reverse().join(''));
const R=L.map(p=>[...p].map(b=>b==='1'?'0':'1').join(''));
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function modules(code){
  if(code.length===8)return '101'+[...code.slice(0,4)].map(d=>L[d]).join('')+'01010'+[...code.slice(4)].map(d=>R[d]).join('')+'101';
  const p=PAR[code[0]];
  return '101'+[...code.slice(1,7)].map((d,i)=>(p[i]==='L'?L:G)[d]).join('')+'01010'+[...code.slice(7)].map(d=>R[d]).join('')+'101';
}
/* image {width,height,data}: barcode op lichte achtergrond, met schaal, ruis, onscherpte en kanteling */
function image(code,{scale=3,W=640,H=480,noise=0,blur=0,vertical=false,tilt=0,seed=1}={}){
  const m=modules(code),bw=m.length*scale,x0=Math.round((W-bw)/2),y0=Math.round(H*.3),y1=Math.round(H*.7);
  let rnd=seed;const rand=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
  const v=new Float32Array(W*H).fill(225);
  for(let y=y0;y<y1;y++)for(let x=0;x<bw;x++){const xx=Math.round(x0+x+(y-H/2)*tilt);if(xx>=0&&xx<W&&m[Math.floor(x/scale)]==='1')v[y*W+xx]=35}
  let u=v;
  for(let b=0;b<blur;b++){const o=new Float32Array(W*H);for(let i=0;i<u.length;i++)o[i]=(u[i-1]??u[i])*.25+u[i]*.5+(u[i+1]??u[i])*.25;u=o}
  const out=new Uint8ClampedArray(W*H*4);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const src=vertical?u[(x%H)*W+(y%W)]:u[y*W+x];
    const g=Math.max(0,Math.min(255,src+(rand()-.5)*2*noise)),j=(y*W+x)*4;
    out[j]=g;out[j+1]=g;out[j+2]=g;out[j+3]=255;
  }
  return {width:W,height:H,data:out};
}
module.exports={modules,image};
