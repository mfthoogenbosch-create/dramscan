// Toegankelijkheid: axe-core (WCAG 2.2 AA) op de belangrijkste schermen, licht en donker.
const {test,expect,openApp}=require('./fixtures');const fs=require('fs');
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
async function audit(page,name){
  await page.addScriptTag({content:AXE});
  const v=await page.evaluate(async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']})).violations.map(v=>v.id+' ('+v.nodes.length+')'));
  expect(v,name).toEqual([]);
}
for(const scheme of ['light','dark']){
  test.describe(scheme,()=>{
    test.use({colorScheme:scheme});
    test('app-schermen',async({page})=>{
      await openApp(page);await audit(page,'home');
      for(const t of ['search','wish','coll','me']){await page.click(`#nav [data-tab=${t}]`);await audit(page,t)}
      await page.click('#nav [data-tab=search]');await page.click('#res [data-open]');await page.waitForTimeout(400);await audit(page,'fles');
      await page.click('#sheet [data-act=close]');await page.click('#nav [data-tab=search]');await page.click('[data-mode=d]');await page.fill('#q','Bowman');await page.waitForTimeout(300);await audit(page,'distilleerderijen');
      await page.click('[data-dist]');await page.waitForTimeout(400);await audit(page,'distilleerderij met foto');
      await page.click('#sheet [data-act=close]');await page.reload();await page.waitForSelector('#nav');await page.click('[data-act=barcode]');await page.waitForTimeout(400);await audit(page,'barcode');
    });
    test('beheer',async({page})=>{
      await page.setViewportSize({width:1194,height:834});await page.goto('admin.html');await page.waitForSelector('[data-go]');await audit(page,'beheer');
    });
  });
}
