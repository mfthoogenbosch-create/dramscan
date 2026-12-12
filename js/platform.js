/* Platform-laag: kiest per omgeving hoe opslag en labelherkenning werken.
   - In Claude (artifact): opslag in het account en herkenning via Claude.
   - Met eigen backend (server/): herkenning via /api/scan.
   - Anders: opslag in de browser, geen herkenning. */
const Platform=(()=>{
  const claudeUse=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  const API=String(window.DRAMSCAN_API||'').replace(/\/$/,'');
  let backendOk=null;
  async function backend(){
    if(backendOk!==null)return backendOk;
    if(window.claude){backendOk=false;return false}
    try{const r=await fetch(API+'/api/health',{cache:'no-store'});backendOk=r.ok&&(await r.json()).ok===true}catch(e){backendOk=false}
    return backendOk;
  }
  async function storage(){
    const [db,user]=await Promise.all([claudeUse('db'),claudeUse('user')]);
    if(!db||!user)return null;
    const ref=db.doc('data/users/'+(await user.id())+'/app/state');
    return{
      name:'account',
      async load(){const s=await ref.get();return s.exists?JSON.parse(s.data().json||'{}'):null},
      async save(o){await ref.set({json:JSON.stringify(o)})}
    };
  }
  async function recognizer(){
    const sample=await claudeUse('sample');
    if(sample)return{
      name:'claude',
      async run({blob,catalog}){return(await sample(scanPrompt(catalog),{images:[blob],modelTier:'default',cache:false})).text}
    };
    if(await backend())return{
      name:'backend',
      async run({blob,catalog}){
        const f=new FormData();f.append('image',blob,'scan.jpg');f.append('catalog',catalog);
        const r=await fetch(API+'/api/scan',{method:'POST',body:f});
        const j=await r.json().catch(()=>({}));
        if(!r.ok){const e=new Error(j.error||'Scan mislukt');e.code=r.status===429?'rate_limited':'backend';throw e}
        return j.text;
      }
    };
    return null;
  }
  return{storage,recognizer};
})();
