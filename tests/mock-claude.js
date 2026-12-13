// Nagemaakte window.claude met db en user, gedeeld via localStorage zodat app en admin dezelfde data zien.
(()=>{
  const K='mockdb',load=()=>JSON.parse(localStorage.getItem(K)||'{}'),save=o=>localStorage.setItem(K,JSON.stringify(o));
  const ADMIN=localStorage.getItem('mockadmin')!=='0',UID=localStorage.getItem('mockuid')||'u_owner';
  const merge=(a,b)=>{const o={...a};for(const[k,v]of Object.entries(b))o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]==='object'?merge(o[k],v):v;return o};
  const snap=(id,d)=>({id,exists:!!d,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}});
  const docRef=path=>({id:path.split('/').pop(),path,
    get:async()=>snap(path.split('/').pop(),load()[path]),
    set:async d=>{const s=load();s[path]=JSON.parse(JSON.stringify(d));save(s)},
    update:async d=>{const s=load();if(!s[path])throw{code:'invalid_argument'};s[path]=merge(s[path],d);save(s)},
    delete:async()=>{const s=load();delete s[path];save(s)},
    collection:c=>colRef(path+'/'+c)});
  const colRef=path=>({path,doc:id=>docRef(path+'/'+(id||Math.random().toString(36).slice(2))),
    get:async()=>{const s=load(),pre=path+'/';const docs=Object.keys(s).filter(k=>k.startsWith(pre)&&!k.slice(pre.length).includes('/')).sort().map(k=>snap(k.slice(pre.length),s[k]));return{docs,size:docs.length,empty:!docs.length}}});
  const db={doc:docRef,collection:colRef};
  const user={id:async()=>UID,canEdit:async()=>ADMIN,isOwner:async()=>ADMIN,can:async()=>true};
  window.claude={use:async n=>n==='db'?db:n==='user'?user:null};
})();
