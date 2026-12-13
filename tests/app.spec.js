const {test,expect,openApp,search}=require('./fixtures');

test('start: startpagina met regio\'s en geen verzoeken naar andere sites',async({page})=>{
  const ext=[];page.on('request',r=>{if(!r.url().startsWith('http://localhost:8765/'))ext.push(r.url())});
  await openApp(page);
  await expect(page.locator('.reg').first()).toBeVisible();
  await expect(page.locator('.reg',{hasText:'Islay'})).toContainText('flessen');
  expect(ext).toEqual([]);
});

test('start: eerste keer laden blijft klein',async({page})=>{
  let bytes=0;page.on('response',async r=>{try{bytes+=(await r.body()).length}catch(e){}});
  await openApp(page);await page.waitForLoadState('networkidle');
  expect(bytes).toBeLessThan(700_000);
});

test('zoeken: typfouten, bijnamen en barcode',async({page})=>{
  await openApp(page);
  expect((await search(page,'lagavullin'))[0]).toMatch(/Lagavulin/);
  expect((await search(page,'laphroig'))[0]).toMatch(/Laphroaig/);
  expect((await search(page,'johnny walker')).join()).toMatch(/Johnnie Walker/);
  expect(await search(page,'5099873089798')).toEqual([expect.stringMatching(/Jack Daniel/)]);
  expect(await search(page,'qqqzzz')).toEqual([]);
  await expect(page.locator('#res .empty')).toContainText('Geen flessen gevonden');
});

test('fles: openen, op wensenlijst zetten en sluiten',async({page})=>{
  await openApp(page);await search(page,'jameson');
  await page.click('#res [data-open]');
  await expect(page.locator('#sheet')).toHaveClass(/on/);
  await expect(page.locator('#sheetIn h2').first()).toContainText('Jameson');
  await page.click('#sheetIn [data-act=wish]');await page.fill('#wa','30');await page.click('[data-act=savewish]');
  await page.click('#sheet [data-act=close] >> nth=0');
  await page.click('#nav [data-tab=wish]');
  await expect(page.locator('#main')).toContainText('Jameson');
});

test('profiel: privacyverklaring, matigingsboodschap en versie',async({page})=>{
  await openApp(page);await page.click('#nav [data-tab=me]');
  await expect(page.locator('.mod')).toHaveText('Geniet, maar drink met mate. Niet onder de 18.');
  const v=require('fs').readFileSync(require('path').join(__dirname,'../js/app.js'),'utf8').match(/const VERSION='([^']+)'/)[1];
  await expect(page.locator('#main')).toContainText('versie '+v);
  await page.click('[data-act=privacy]');
  await expect(page.locator('#sheetIn')).toContainText('We bewaren de foto niet');
});

test('leeftijdscheck staat uit, maar is te bekijken met ?leeftijd',async({page})=>{
  await page.goto('index.html');await page.evaluate(()=>{localStorage.clear();localStorage.setItem('stillwood-v1',JSON.stringify({intro:true}))});
  await page.reload();await expect(page.locator('#gate')).not.toHaveClass(/on/);
  await page.goto('index.html?leeftijd');await expect(page.locator('#gate')).toHaveClass(/on/);
});

test('dubbele flessen: voorbeeldfles en product zijn één fles met foto en barcode',async({page})=>{
  await openApp(page);
  const r=await search(page,'lagavulin 16');
  expect(r.filter(n=>/Lagavulin 16/.test(n))).toEqual(['Lagavulin 16']);
  expect(await search(page,'5000281003627')).toEqual(['Lagavulin 16']);
  expect((await search(page,'black label')).filter(n=>n==='Black Label')).toEqual([]);
  await search(page,'lagavulin 16');await page.click('#res [data-open]');
  await expect(page.locator('#sheetIn img.ph').first()).toBeVisible();
  await expect(page.locator('#sheetIn')).toContainText('Barcode 5000281003627');
});

test('oude ids van samengevoegde flessen blijven werken',async({page})=>{
  await openApp(page,{store:{wish:{p5000281003627:{alert:null}}}});
  await page.click('#nav [data-tab=wish]');
  await expect(page.locator('#main')).toContainText('Lagavulin 16');
});

test('zoeken in gewone taal: smaak, leeftijd, prijs en soort',async({page})=>{
  await openApp(page);
  const rook=await search(page,'rokerig');
  expect(rook.slice(0,3).join()).toMatch(/Lagavulin|Ardbeg|Laphroaig/);
  await expect(page.locator('.qwhy')).toContainText('rook');
  expect(rook.join()).not.toMatch(/Glenfarclas/);
  const twaalf=await search(page,'12 jaar');expect(twaalf.length).toBeGreaterThan(5);
  expect(twaalf.every(n=>/12/.test(n))).toBe(true);
  expect((await search(page,'islay 12')).every(n=>/12/.test(n))).toBe(true);
  const bourbon=await search(page,'bourbon');expect(bourbon[0]).toMatch(/Bourbon|Turkey|Beam|Bulleit|Maker|Buffalo|Knob|Four Roses|Woodford/);
  const prijs=await search(page,'onder 60 euro');expect(prijs.length).toBeGreaterThan(0);
  await expect(page.locator('.qwhy')).toContainText('tot € 60');
  expect(await search(page,'onder 5 euro')).toEqual([]);
  await expect(page.locator('#res .empty')).toContainText('bekende prijs');
});

test('gegevens van Dramscan worden overgezet naar Stillwood',async({page})=>{
  await page.goto('index.html');
  await page.evaluate(()=>{localStorage.clear();localStorage.setItem('dramscan-v1',JSON.stringify({intro:true,wish:{lag16:{alert:60}},coll:{},ratings:{},recent:[]}))});
  await page.reload();await page.waitForSelector('#nav');
  await page.click('#nav [data-tab=wish]');
  await expect(page.locator('#main')).toContainText('Lagavulin 16');
  const keys=await page.evaluate(()=>Object.keys(localStorage));
  expect(keys).toContain('stillwood-v1');expect(keys).not.toContain('dramscan-v1');
  await expect(page.locator('header h1')).toHaveText('Stillwood');
});
