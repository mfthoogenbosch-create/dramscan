/* Barcode lezen (EAN-13, EAN-8, UPC-A) zonder externe bibliotheek, dus ook offline.
   Gebruikt BarcodeDetector van de browser als die er is; anders een eigen decoder die
   lijnen door het beeld trekt, de strepen meet en de controlecijfers nakijkt.
   Barcode.decode(imageData) -> '5000281003627' | null
   Barcode.fromFile(file)    -> Promise<string|null>
   Barcode.live(video, cb)   -> stopfunctie; roept cb(code) aan zodra een code twee keer gelezen is. */
(function(){
  // breedtes (ruimte, streep, ruimte, streep) per cijfer, in modules
  const L=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'].map(s=>[...s].map(Number));
  const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
  const sumOK=c=>{const d=[...c].map(Number),k=d.pop();let s=0;d.reverse().forEach((v,i)=>s+=v*(i%2?1:3));return (10-s%10)%10===k};

  // één cijfer: vier runs vergelijken met de patronen; geeft [cijfer, pariteit, fout]
  function digit(r,i,right,m){
    const t=r[i]+r[i+1]+r[i+2]+r[i+3],w=[r[i],r[i+1],r[i+2],r[i+3]].map(x=>x/t*7);
    let best=[-1,'',9];
    for(let d=0;d<10;d++){
      const opts=right?[['R',L[d]]]:[['L',L[d]],['G',[...L[d]].reverse()]];
      for(const [p,pat] of opts){let e=0;for(let k=0;k<4;k++)e+=(w[k]-pat[k])**2;if(e<best[2])best=[d,p,e]}
    }
    return best[2]<.9&&t>m*5&&t<m*9.5?best:null;
  }
  const guard=(r,i,n,m)=>{for(let k=0;k<n;k++)if(r[i+k]<m*.45||r[i+k]>m*1.9)return false;return true};

  // runs beginnen met een streep (donker); r[i] is de breedte van run i
  function tryAt(r,i){
    const m=(r[i]+r[i+1]+r[i+2])/3;
    if(!guard(r,i,3,m)||(i>0&&r[i-1]<m*2.5))return null; // startteken + stille zone
    // EAN-13 / UPC-A: 3 + 24 + 5 + 24 + 3 = 59 runs
    if(i+59<=r.length&&guard(r,i+27,5,m)&&guard(r,i+56,3,m)){
      let par='',ds=[];
      for(let k=0;k<6;k++){const x=digit(r,i+3+k*4,false,m);if(!x)break;ds.push(x[0]);par+=x[1]}
      if(ds.length===6){
        for(let k=0;k<6;k++){const x=digit(r,i+32+k*4,true,m);if(!x)break;ds.push(x[0])}
        const f=PAR.indexOf(par);
        let tot=0;for(let k=0;k<59;k++)tot+=r[i+k];
        if(ds.length===12&&f>=0&&tot>m*80&&tot<m*112){const c=f+ds.join('');if(sumOK(c))return c}
      }
    }
    // EAN-8: 3 + 16 + 5 + 16 + 3 = 43 runs
    if(i+43<=r.length&&guard(r,i+19,5,m)&&guard(r,i+40,3,m)){
      const ds=[];
      for(let k=0;k<4;k++){const x=digit(r,i+3+k*4,false,m);if(!x||x[1]!=='L')break;ds.push(x[0])}
      for(let k=0;k<4&&ds.length>=4;k++){const x=digit(r,i+24+k*4,true,m);if(!x)break;ds.push(x[0])}
      if(ds.length===8){const c=ds.join('');if(sumOK(c))return c}
    }
    return null;
  }

  // één lijn helderheidswaarden -> code of null (beide richtingen)
  function line(v){
    const n=v.length,w=Math.max(8,n>>4),avg=new Float32Array(n);
    let s=0;for(let i=0;i<n;i++){s+=v[i];if(i>=w)s-=v[i-w];avg[i]=s/Math.min(i+1,w)}
    let lo=255,hi=0;for(let i=0;i<n;i++){if(v[i]<lo)lo=v[i];if(v[i]>hi)hi=v[i]}
    if(hi-lo<40)return null;
    const mid=(lo+hi)/2;
    // drempel: mengsel van lokaal gemiddelde (centreert op ±w/2) en globaal midden
    const bits=new Uint8Array(n);
    for(let i=0;i<n;i++){const a=avg[Math.min(n-1,i+(w>>1))];bits[i]=v[i]<(a*.6+mid*.4)?1:0}
    const runs=[];let start=bits.indexOf(1);if(start<0)return null;
    for(let dir=0;dir<2;dir++){
      runs.length=0;let first=dir?n-1:0,step=dir?-1:1,cur=bits[first],len=0,lead=0;
      for(let i=first;i>=0&&i<n;i+=step){if(bits[i]===cur)len++;else{runs.push(cur?len:-len);cur=bits[i];len=1}}
      runs.push(cur?len:-len);
      // runs: positief = donker, negatief = licht. Zet om naar breedtes die met een streep beginnen.
      for(let k=0;k<runs.length;k++){
        if(runs[k]<=0)continue;
        const r=[];lead=k>0?-runs[k-1]:999;
        for(let j=k;j<runs.length&&r.length<60;j++)r.push(Math.abs(runs[j]));
        const res=tryAt([lead,...r],1);
        if(res)return res;
      }
    }
    return null;
  }

  function decode(img){
    const {width:W,height:H,data:D}=img,g=new Uint8Array(W*H);
    for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(D[j]*77+D[j+1]*150+D[j+2]*29)>>8;
    const votes={};
    const hit=c=>{if(!c)return null;votes[c]=(votes[c]||0)+1;return votes[c]>=2?c:null};
    // horizontale lijnen, vanuit het midden naar buiten; daarna verticale (fles op zijn kant)
    const rows=[],cols=[];
    for(let k=0;k<=12;k++){const f=.5+(k%2?1:-1)*Math.ceil(k/2)*.035;rows.push(Math.round(f*(H-1)));cols.push(Math.round(f*(W-1)))}
    // per lijn het gemiddelde van 5 naburige pixelrijen: strepen lopen door, ruis middelt weg
    const row=new Uint8Array(W),col=new Uint8Array(H);
    for(const y of rows){for(let x=0;x<W;x++){let s=0,n=0;for(let d=-2;d<=2;d++){const yy=y+d;if(yy>=0&&yy<H){s+=g[yy*W+x];n++}}row[x]=s/n}const c=hit(line(row));if(c)return c}
    for(const x of cols){for(let y=0;y<H;y++){let s=0,n=0;for(let d=-2;d<=2;d++){const xx=x+d;if(xx>=0&&xx<W){s+=g[y*W+xx];n++}}col[y]=s/n}const c=hit(line(col));if(c)return c}
    return null;
  }

  const FORMATS=['ean_13','ean_8','upc_a','upc_e'];
  let det=null;
  async function detector(){
    if(det!==null)return det;
    try{det=('BarcodeDetector' in window)&&(await BarcodeDetector.getSupportedFormats()).includes('ean_13')?new BarcodeDetector({formats:FORMATS}):false}catch(e){det=false}
    return det;
  }
  function frame(src,max){
    const sw=src.videoWidth||src.width,sh=src.videoHeight||src.height,k=Math.min(1,max/Math.max(sw,sh));
    const c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);
    return x.getImageData(0,0,c.width,c.height);
  }
  async function fromSource(src,max){
    const d=await detector();
    if(d){try{const r=await d.detect(src);if(r[0])return String(r[0].rawValue).replace(/\D/g,'')||null}catch(e){}}
    // eigen decoder: eerst kleiner (sneller, minder ruis), dan groter
    for(const m of max){const c=decode(frame(src,m));if(c)return c}
    return null;
  }
  async function fromFile(file){
    try{const b=await createImageBitmap(file);const r=await fromSource(b,[800,1400]);b.close&&b.close();return r}catch(e){return null}
  }
  function live(video,cb){
    let on=true,last=null;
    (async function tick(){
      while(on){
        if(video.readyState>=2){
          const c=await fromSource(video,[720]).catch(()=>null);
          if(!on)return;
          if(c&&c===last){on=false;cb(c);return}
          last=c;
        }
        await new Promise(r=>setTimeout(r,140));
      }
    })();
    return ()=>{on=false};
  }
  window.Barcode={decode,fromFile,live,detector,_sumOK:sumOK};
})();
