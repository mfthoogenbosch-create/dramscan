const {test,expect}=require('./fixtures');
test.use({viewport:{width:1194,height:834}});

test.beforeEach(async({page})=>{
  await page.goto('admin.html');await page.evaluate(()=>localStorage.clear());await page.reload();
  await page.click('[data-act=seedshops]');
});

test('prijzen importeren: herkent barcode en naam, weigert fouten, tweede keer ongewijzigd',async({page})=>{
  await page.click('[data-go=prices]');
  const txt=['Artikel\tVerkoopprijs\tVoorraad','5099873089798\t€ 29,95\top voorraad','Springbank 15\t1.125,00\tlaatste flessen',"Ballantine's Finest\t17.99\tuitverkocht",'Onbekende fles 12\t40\t','5010106111956\tabc\t','Springbank 15\t129,00\tja','0000000000000\t20\t','Springbank\t50\t'].join('\n');
  await page.fill('#impText',txt);await page.click('[data-act=impparse]');
  await page.click('[data-act=impgo]');
  await expect(page.locator('.sp-l tbody tr')).toHaveCount(3);
  await page.fill('#impText',txt);await page.click('[data-act=impparse]');
  await expect(page.locator('.imp-sum')).toContainText('0 nieuw');
  await expect(page.locator('.imp-sum')).toContainText('4 fout');
});

test('actie boven 25% korting wordt geweigerd (Alcoholwet)',async({page})=>{
  await page.click('[data-go=promos]');await page.fill('#pk_promo','lagavulin 16');await page.click('#hits_promo button');
  await page.fill('#pm_pct','30');await page.click('#fpromo button[type=submit]');
  await expect(page.locator('#pm_err')).toContainText('25%');
});
