const {test,expect,openApp}=require('./fixtures');

test('flessenlijst laadt niet: melding met Opnieuw proberen',async({page})=>{
  let fail=true;await page.route('**/products.json',r=>fail?r.fulfill({status:500,body:'x'}):r.continue());
  await openApp(page);
  await expect(page.locator('.alert[role=alert]')).toContainText('De flessenlijst kon niet laden');
  fail=false;await page.click('[data-act=retrydata]');
  await expect(page.locator('.alert[role=alert]')).toHaveCount(0);
  await page.click('#nav [data-tab=search]');
  await expect(page.locator('[data-mode=b]')).not.toHaveText('Flessen (15)');
});

test('flessenlijst laadt niet maar is bewaard: offline-melding met datum',async({page})=>{
  await openApp(page);
  await page.route('**/products.json',r=>r.fulfill({status:500,body:'x'}));
  await page.reload();
  await expect(page.locator('.offl')).toContainText('Offline: je ziet de flessenlijst van');
});

test.describe('buiten Claude',()=>{
  test.use({claude:false});
  test('service worker: app opent zonder verbinding',async({page,context})=>{
    await page.goto('index.html');
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await page.reload();
    expect(await page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);await page.reload();
    await expect(page.locator('#nav')).toBeVisible();
    await context.setOffline(false);
  });
});
