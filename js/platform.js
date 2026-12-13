/* Platform-laag: kiest per omgeving hoe opslag en labelherkenning werken.
   - In Claude (artifact): opslag in het account en herkenning via Claude.
   - Met eigen backend (server/): herkenning via /api/scan.
   - Anders: opslag in de browser, geen herkenning. */
const Platform=(()=>{
  const claudeUse=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
  const API=String(window.STILLWOOD_API||window.DRAMSCAN_API||'').replace(/\/$/,'');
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
        const image=await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]);fr.onerror=no;fr.readAsDataURL(blob)});
        const r=await fetch(API+'/api/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image,mediaType:blob.type||'image/jpeg',catalog})});
        const j=await r.json().catch(()=>({}));
        if(!r.ok){const e=new Error(j.error||'Scan mislukt');e.code=r.status===429?'rate_limited':'backend';throw e}
        return j.text;
      }
    };
    return null;
  }
  /* Gedeelde beheerdata (alleen in Claude): db, wie kijkt en of die mag beheren. */
  async function shared(){
    const [db,user]=await Promise.all([claudeUse('db'),claudeUse('user')]);
    if(!db)return null;
    let uid=null,admin=false;
    if(user){try{uid=await user.id()}catch(e){}try{admin=!!(await user.canEdit())}catch(e){}}
    return{db,uid,admin};
  }
  return{storage,recognizer,shared};
})();
