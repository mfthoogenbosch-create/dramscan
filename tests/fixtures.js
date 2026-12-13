// Gedeelde opzet: elke test krijgt een pagina met de nagemaakte Claude-omgeving,
// en faalt als er een JavaScript-fout op de pagina optreedt.
const base=require('@playwright/test');const fs=require('fs');const path=require('path');
const MOCK=fs.readFileSync(path.join(__dirname,'mock-claude.js'),'utf8');
const test=base.test.extend({
  claude:[true,{option:true}],
  page:async({page,claude},use)=>{
    if(claude)await page.addInitScript({content:MOCK});
    const errs=[];page.on('pageerror',e=>errs.push(e.message));
    await use(page);
    base.expect(errs,'JavaScript-fouten op de pagina').toEqual([]);
  },
});
/* Start de app met een schone opslag en sla de kennismaking over. */
async function openApp(page,{store,user}={}){
  await page.goto('index.html');
  await page.evaluate(({store,user})=>{localStorage.clear();if(user){localStorage.setItem('mockadmin',user.admin?'1':'0');localStorage.setItem('mockuid',user.id)}
    localStorage.setItem('stillwood-v1',JSON.stringify({intro:true,wish:{},coll:{},ratings:{},recent:[],...store}))},{store:store||{},user});
  await page.reload();await page.waitForSelector('#nav');
}
async function search(page,q){
  await page.click('#nav [data-tab=search]');await page.fill('#q',q);await page.waitForTimeout(250);
  return page.$$eval('#res [data-open] b',x=>x.map(y=>y.textContent));
}
module.exports={test,expect:base.expect,openApp,search};
