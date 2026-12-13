// Barcode scannen: foto met barcode, live camera (nagemaakt camerabeeld), onbekende barcode, geen camera.
const {test,expect,openApp}=require('./fixtures');
const {modules}=require('./barcode-gen.js');

/* PNG van een barcode, getekend in de browser zelf */
async function png(page,code,{scale=4,w=900,h=700}={}){
  const url=await page.evaluate(({m,scale,w,h})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    x.fillStyle='#e9e2d6';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(w/2-m.length*scale/2-40,h*.25,m.length*scale+80,h*.5);x.fillStyle='#111';
    [...m].forEach((b,i)=>{if(b==='1')x.fillRect(w/2-m.length*scale/2+i*scale,h*.3,scale,h*.4)});return c.toDataURL('image/png')},{m:modules(code),scale,w,h});
  return {name:'barcode.png',mimeType:'image/png',buffer:Buffer.from(url.split(',')[1],'base64')};
}

test('foto met barcode opent direct de juiste fles, zonder etiketherkenning',async({page})=>{
  await openApp(page);
  await page.setInputFiles('#file',await png(page,'5000281003627'));
  await expect(page.locator('#sheet.on h2')).toContainText('Lagavulin 16');
  await page.click('#sheet [data-act=close]');
  await expect(page.locator('.read')).toContainText('5000281003627');
});

test('barcode van een andere inhoud (alt) vindt dezelfde fles',async({page})=>{
  await openApp(page);
  const alt=await page.evaluate(async()=>{const p=await (await fetch('products.json')).json();const x=p.find(x=>x.alt&&x.alt.length&&x.n);return x.alt[0]});
  await page.setInputFiles('#file',await png(page,alt.length===12?'0'+alt:alt));
  await expect(page.locator('#sheet.on h2')).toBeVisible();
  await expect(page.locator('#sheet.on')).toContainText('andere');
});

test('onbekende barcode: melding en toevoegen bewaart de barcode',async({page})=>{
  await openApp(page);
  await page.setInputFiles('#file',await png(page,'8710625001307'));
  await expect(page.locator('#main')).toContainText('Deze barcode kennen we nog niet');
  await page.click('[data-act=newbottle]');await page.fill('#nn','Testfles Huismerk');await page.click('[data-act=savenew]');
  await page.click('#sheet [data-act=close]');
  await page.click('[data-act=clearscan]');
  await page.setInputFiles('#file',await png(page,'8710625001307'));
  await expect(page.locator('#sheet.on h2')).toContainText('Testfles Huismerk');
});

test('live camera leest een barcode en stopt de camera daarna',async({page})=>{
  await page.addInitScript(()=>{
    // nagemaakte camera: een canvas met een barcode als videostroom
    window.__camStopped=false;
    navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');
      const draw=()=>{x.fillStyle='#ddd';x.fillRect(0,0,640,480);x.fillStyle='#111';[...window.__mods].forEach((b,i)=>{if(b==='1')x.fillRect(130+i*4,150,4,180)})};
      draw();setInterval(draw,100);const s=c.captureStream(15);s.getTracks().forEach(t=>{const o=t.stop.bind(t);t.stop=()=>{window.__camStopped=true;o()}});return s};
  });
  await page.addInitScript(m=>{window.__mods=m},modules('5010494195286'));
  await openApp(page);
  await page.click('[data-act=barcode]');
  await expect(page.locator('#sheet.on h2')).toContainText('Ardbeg',{timeout:8000});
  expect(await page.evaluate(()=>window.__camStopped)).toBe(true);
});

test('zonder camera: duidelijke melding en foto kiezen werkt',async({page})=>{
  await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{const e=new Error('nee');e.name='NotAllowedError';throw e}});
  await openApp(page);
  await page.click('[data-act=barcode]');
  await expect(page.locator('#bcm')).toContainText('Geen toegang tot de camera');
  await page.setInputFiles('#bcfile',await png(page,'5000281003627'));
  await expect(page.locator('#sheet.on h2')).toContainText('Lagavulin 16');
});
