const {test,expect,openApp,search}=require('./fixtures');
const X='<img src=x onerror="window.__x=1">"\'><b>';

test('invoer wordt als tekst getoond, nooit als code',async({page})=>{
  await openApp(page,{user:{id:'u_eve',admin:false}});
  await search(page,X);
  await search(page,'lagavulin');await page.click('#res [data-open]');await page.click('[data-act=reportprice]');
  if(await page.$('select#rp_s'))await page.selectOption('#rp_s',{value:''});
  await page.fill('#rp_n',X);await page.fill('#rp_c',X);await page.fill('#rp_p','40');await page.click('#frep button[type=submit]');
  expect(await page.evaluate(()=>window.__x)).toBeUndefined();
  await page.evaluate(()=>{localStorage.setItem('mockadmin','1');localStorage.setItem('mockuid','u_owner')});
  await page.setViewportSize({width:1194,height:834});await page.goto('admin.html');await page.click('[data-go=subs]');
  await expect(page.locator('body')).toContainText('onerror');
  expect(await page.evaluate(()=>window.__x)).toBeUndefined();
});
