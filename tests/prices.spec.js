const {test,expect,openApp,search}=require('./fixtures');

test('prijs melden: controle, beheer keurt goed, app toont de prijs',async({page})=>{
  await openApp(page,{user:{id:'u_jan',admin:false}});
  await search(page,'laphroaig 10');await page.click('#res [data-open]');
  await page.click('[data-act=reportprice]');
  await page.click('#frep button[type=submit]');await expect(page.locator('#rp_err')).not.toBeEmpty();
  if(await page.$('select#rp_s'))await page.selectOption('#rp_s',{value:''});
  await page.fill('#rp_n','Slijterij De Druif');await page.fill('#rp_c','Utrecht');
  await page.fill('#rp_p','abc');await page.click('#frep button[type=submit]');await expect(page.locator('#rp_err')).not.toBeEmpty();
  await page.fill('#rp_p','€ 34,95');await page.click('#frep button[type=submit]');
  await expect(page.locator('.myrep')).toContainText('wacht op controle');
  // beheer
  await page.evaluate(()=>{localStorage.setItem('mockadmin','1');localStorage.setItem('mockuid','u_owner')});
  await page.setViewportSize({width:1194,height:834});await page.goto('admin.html');
  await expect(page.locator('[data-go=subs] .n')).toHaveText('1');
  await page.click('[data-go=subs]');await page.click('[data-act=approveprice]');
  await expect.poll(()=>page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('mockdb')||'{}')).some(k=>k.startsWith('prices/')))).toBe(true);
  // terug als gebruiker
  await page.evaluate(()=>{localStorage.setItem('mockadmin','0');localStorage.setItem('mockuid','u_jan')});
  await page.setViewportSize({width:390,height:844});await page.goto('index.html');await page.waitForSelector('#nav');
  await search(page,'laphroaig 10');await page.click('#res [data-open]');
  await expect(page.locator('#sheetIn')).toContainText('€ 34,95');
  await expect(page.locator('.myrep')).toContainText('goedgekeurd');
});

test('prijsalert: fles op wensenlijst onder je grens',async({page})=>{
  await openApp(page,{store:{wish:{lag16:{alert:100},sb15:{alert:50}}}});
  await expect(page.locator('.palert')).toContainText('Lagavulin 16');
  await expect(page.locator('#nav .nb')).toHaveText('1');
});
