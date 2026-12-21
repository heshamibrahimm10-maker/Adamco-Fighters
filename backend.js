/* ============ Backend adapter ============
   One codebase, two homes:
   • inside Claude (window.claude exists)  → Claude's shared database
   • on GitHub Pages / any web host        → Supabase (login, database, file storage, public forms)
   The rest of the app talks to the same small API either way.                                   */
const BE={mode:(window.claude&&window.claude.use)?'claude':'supabase',sb:null,uid:null,profile:null,profiles:new Map,anyFileType:false};
const CFG=window.ADAMCO_CONFIG||{};
const sbReady=()=>/^https:\/\/[^\s"']+\.supabase\.(co|in)\/?$/.test(String(CFG.supabaseUrl||'').trim())&&String(CFG.supabaseAnonKey||'').trim().length>20&&!/YOUR-|PASTE/.test(CFG.supabaseAnonKey);
function sbClient(){if(!BE.sb&&window.supabase&&sbReady())BE.sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true}});return BE.sb}
const rid=()=>(crypto.randomUUID?crypto.randomUUID():(Date.now().toString(36)+Math.random().toString(36).slice(2))).replace(/-/g,'').slice(0,20);
const sbErr=e=>{const m=(e&&(e.message||e.error_description))||'error';const c=(e&&e.code)==='42501'||/row-level security|permission/i.test(m)?'invalid_argument':/fetch|network|timeout/i.test(m)?'unavailable':'invalid_argument';return {code:c,message:m}};

/* ---------- Supabase document store (mirrors the Claude db API used by the app) ---------- */
function makeSbDb(sb){
  const store=new Map;      // col -> Map(id -> data)
  const loaded=new Map;     // col -> Promise
  const subs=new Map;       // col -> Set(fn)
  let chan=null;
  const split=path=>{const p=path.split('/');return {col:p.slice(0,-1).join('/'),id:p[p.length-1]}};
  const colMap=col=>{if(!store.has(col))store.set(col,new Map);return store.get(col)};
  const notify=col=>{clearTimeout((notify.t||(notify.t={}))[col]);notify.t[col]=setTimeout(()=>(subs.get(col)||[]).forEach(f=>{try{f()}catch(e){console.error(e)}}),30)};
  function channel(){
    if(chan)return;
    chan=sb.channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{
      const row=(p.eventType==='DELETE'?p.old:p.new)||{};if(!row.col)return;
      const m=colMap(row.col);
      if(p.eventType==='DELETE')m.delete(row.id);else m.set(row.id,Object.freeze({...(row.data||{})}));
      notify(row.col);
    }).subscribe();
  }
  async function load(col){
    if(loaded.has(col))return loaded.get(col);
    const pr=(async()=>{const m=colMap(col);let from=0;for(;;){const {data,error}=await sb.from('docs').select('id,data').eq('col',col).range(from,from+999);if(error)throw sbErr(error);data.forEach(r=>m.set(r.id,Object.freeze({...(r.data||{})})));if(data.length<1000)break;from+=1000}})();
    loaded.set(col,pr);pr.catch(()=>loaded.delete(col));return pr;
  }
  const snap=(id,d)=>({id,exists:d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}});
  function query(col,ord=null,lim=null){
    const build=()=>{let ds=[...colMap(col)].map(([id,d])=>snap(id,d));if(ord)ds.sort((a,b)=>{const x=a.data()[ord[0]],y=b.data()[ord[0]];return (x>y?1:x<y?-1:0)*(ord[1]==='desc'?-1:1)});if(lim)ds=ds.slice(0,lim);return ds};
    const q={
      path:col,
      orderBy:(f,dir='asc')=>query(col,[f,dir],lim),limit:n=>query(col,ord,n),where:()=>q,
      async get(){await load(col);const docs=build();return {docs,size:docs.length,empty:!docs.length,docChanges:()=>docs.map(d=>({type:'added',doc:d})),metadata:{fromCache:false}}},
      onSnapshot(next,err){
        let prev=new Map;let alive=true;
        const fire=()=>{if(!alive)return;const docs=build();const ch=[];const cur=new Map(docs.map(d=>[d.id,d]));
          docs.forEach(d=>{const p=prev.get(d.id);if(!p)ch.push({type:'added',doc:d});else if(p.data()!==d.data())ch.push({type:'modified',doc:d})});
          prev.forEach((d,id)=>{if(!cur.has(id))ch.push({type:'removed',doc:d})});
          if(ch.length||!prev.size&&!fire.once){fire.once=true;next({docs,size:docs.length,empty:!docs.length,docChanges:()=>ch,metadata:{fromCache:false,hasPendingWrites:false}})}
          prev=cur};
        if(!subs.has(col))subs.set(col,new Set);subs.get(col).add(fire);
        channel();load(col).then(fire).catch(e=>err&&err(e));
        return ()=>{alive=false;subs.get(col).delete(fire)};
      },
      doc:id=>docRef(`${col}/${id||rid()}`),
      async add(data){const r=q.doc();await r.set(data);return r}
    };
    return q;
  }
  function docRef(path){
    const {col,id}=split(path);
    return {id,path,
      async get(){await load(col);return snap(id,colMap(col).get(id))},
      async set(data){const body=JSON.parse(JSON.stringify(data));colMap(col).set(id,Object.freeze(body));notify(col);
        const {error}=await sb.from('docs').upsert({col,id,data:body,updated_at:new Date().toISOString(),updated_by:BE.uid});if(error){throw sbErr(error)}},
      async update(data){await load(col);const cur=colMap(col).get(id);if(!cur)throw {code:'invalid_argument',message:'missing'};return this.set(deepMerge(cur,data))},
      async delete(){colMap(col).delete(id);notify(col);const {error}=await sb.from('docs').delete().eq('col',col).eq('id',id);if(error)throw sbErr(error)},
      onSnapshot(next,err){let last;const f=()=>{const d=colMap(col).get(id);if(d!==last||last===undefined&&!f.once){f.once=true;last=d;next(snap(id,d))}};if(!subs.has(col))subs.set(col,new Set);subs.get(col).add(f);channel();load(col).then(f).catch(e=>err&&err(e));return ()=>subs.get(col).delete(f)},
      collection:c=>query(`${path}/${c}`)};
  }
  return {doc:docRef,collection:c=>query(c)};
}

/* ---------- other capabilities on Supabase ---------- */
function makeSbUser(){
  return {
    async id(){return BE.uid},async isOwner(){return BE.profile&&/(^|,\s*)(Admin|Head of HR)\s*(,|$)/.test(BE.profile.role||'')},async canEdit(){return true},async can(){return true},
    async me(){return {id:BE.uid,name:(BE.profile&&BE.profile.name)||'',email:BE.profile&&BE.profile.email,isOwner:BE.profile&&/(^|,\s*)(Admin|Head of HR)\s*(,|$)/.test(BE.profile.role||''),canEdit:true,avatarUrl:'',color:'#007380'}},
    async profiles(ids){const o={};(Array.isArray(ids)?ids:[ids]).forEach(id=>{const p=BE.profiles.get(id);o[id]={id,name:p?(p.name||p.email||''):'',email:p&&p.email,isMe:id===BE.uid,guest:false,roles:null,avatarUrl:'',color:'#007380'}});return o},
    async search(q){q=String(q||'').toLowerCase();return [...BE.profiles.values()].filter(p=>!q||(p.name||'').toLowerCase().includes(q)||(p.email||'').toLowerCase().includes(q)).slice(0,8).map(p=>({id:p.id,name:p.name||p.email,email:p.email}))}
  };
}
function makeSbAssets(sb){
  return {
    async upload(file){const name=String(file.name||'file').replace(/[^\w.\-]+/g,'_');const path=`${new Date().toISOString().slice(0,10)}/${rid()}-${name}`;const {error}=await sb.storage.from('files').upload(path,file,{contentType:file.type||undefined,upsert:false});if(error)throw sbErr(error);return {id:'sb:files/'+path,url:null,sizeBytes:file.size,contentType:file.type}},
    async delete(id){const [b,...p]=String(id).replace(/^sb:/,'').split('/');await sb.storage.from(b).remove([p.join('/')])},
    async list(){return {assets:[],usage:{}}}
  };
}
const browserDownloads={async save({filename,data}){const blob=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return {status:'saved'}}};

/* open a stored file in a new tab (Claude blob or Supabase signed link) */
async function openAsset(id){
  if(!id)return;
  if(String(id).startsWith('sb:')){const [b,...p]=id.slice(3).split('/');const {data,error}=await BE.sb.storage.from(b).createSignedUrl(p.join('/'),600);if(error){toast('Could not open the file');return}window.open(data.signedUrl,'_blank','noopener');return}
  window.open('/_blob/'+encodeURIComponent(id),'_blank','noopener');
}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-asset]');if(a){e.preventDefault();openAsset(a.dataset.asset)}});

/* ---------- submissions (filled forms, incl. public ones) ---------- */
const SUBS={
  listen(cb){
    if(BE.mode==='claude'){return S.db.collection('submissions').onSnapshot(s=>{cb(s.docs.map(d=>({...d.data(),id:d.id})))},()=>cb([]))}
    const sb=BE.sb;let rows=[];
    const load=async()=>{const {data}=await sb.from('submissions').select('*').order('created_at',{ascending:false}).limit(1000);rows=(data||[]).map(r=>({...r,created_at:Date.parse(r.created_at)}));cb(rows)};
    sb.channel('subs-live').on('postgres_changes',{event:'*',schema:'public',table:'submissions'},()=>load()).subscribe();load();
  },
  async insert(row){
    row={created_at:Date.now(),status:'new',...row};
    if(BE.mode==='claude'){const id=rid();await S.db.collection('submissions').doc(id).set(row);return id}
    const {created_at,...rest}=row;const {data,error}=await sbClient().from('submissions').insert(rest).select('id').single();if(error)throw sbErr(error);return data&&data.id;
  },
  async publicInsert(row){ // public pages can only insert, never read back
    const {error}=await sbClient().from('submissions').insert({status:'new',...row});if(error)throw sbErr(error);
  },
  async update(id,patchObj){
    if(BE.mode==='claude'){const cur=(await S.db.collection('submissions').doc(id).get()).data()||{};return S.db.collection('submissions').doc(id).set({...cur,...patchObj})}
    const {error}=await BE.sb.from('submissions').update(patchObj).eq('id',id);if(error)throw sbErr(error);
  },
  async remove(id){if(BE.mode==='claude')return S.db.collection('submissions').doc(id).delete();const {error}=await BE.sb.from('submissions').delete().eq('id',id);if(error)throw sbErr(error)}
};
async function uploadPublicFile(file,folder='cv'){
  const name=String(file.name||'file').replace(/[^\w.\-]+/g,'_');const path=`${folder}/${new Date().toISOString().slice(0,10)}/${rid()}-${name}`;
  const {error}=await sbClient().storage.from('uploads').upload(path,file,{contentType:file.type||undefined});if(error)throw sbErr(error);
  return {asset:'sb:uploads/'+path,name:file.name,size:file.size};
}
const publicBase=()=>{const u=new URL(location.href);u.hash='';u.search='';return u.href.replace(/[^/]*$/,'')};
const formLink=(f,params={})=>`${publicBase()}form.html?${new URLSearchParams({f,...params}).toString()}`;

/* ---------- start: login gate on Supabase ---------- */
BE.start=async function(){
  if(BE.mode==='claude')return;
  try{return await BE._start()}catch(e){console.error(e);gateScreen('error',(e&&e.message)||String(e));return new Promise(()=>{})}
};
BE._start=async function(){
  BE.anyFileType=true;
  if(!sbReady()){gateScreen('setup');return new Promise(()=>{})}
  if(!window.supabase)throw new Error('lib/supabase.js did not load — check that the lib folder was uploaded');
  const sb=sbClient();
  const {data:{session},error:se}=await sb.auth.getSession();if(se)throw se;
  if(!session){gateScreen('login');return new Promise(()=>{})}
  BE.uid=session.user.id;
  await loadProfiles();
  if(!BE.profile){await sb.from('profiles').upsert({id:BE.uid,email:session.user.email,name:(session.user.user_metadata&&session.user.user_metadata.name)||session.user.email.split('@')[0]});await loadProfiles()}
  if((!BE.profile||!BE.profile.role)&&['hesham.ibrahim@adamcopharm.com'].includes(String(session.user.email||'').toLowerCase())){await sb.from('profiles').upsert({id:BE.uid,email:session.user.email,name:(BE.profile&&BE.profile.name)||'Hesham Ibrahim',role:'Admin'});await loadProfiles()}
  if(!BE.profile||!BE.profile.role){gateScreen('waiting');return new Promise(()=>{})}
  sb.channel('profiles-live').on('postgres_changes',{event:'*',schema:'public',table:'profiles'},()=>loadProfiles().then(()=>{if(typeof renderMe==='function'){renderMe();scheduleRender()}})).subscribe();
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')location.reload()});
  const db=makeSbDb(sb),user=makeSbUser(),assets=makeSbAssets(sb);
  window.claude={use:async n=>({db,user,assets,downloads:browserDownloads})[n]||null};
};
async function loadProfiles(){const {data}=await BE.sb.from('profiles').select('id,email,name,role');BE.profiles=new Map((data||[]).map(p=>[p.id,p]));BE.profile=BE.profiles.get(BE.uid)||null;S.roleMap=Object.fromEntries((data||[]).filter(p=>p.role).map(p=>[p.id,p.role]))}
async function setRole(id,role){const {error}=await BE.sb.from('profiles').update({role:role||null}).eq('id',id);if(error){toast('Only an Admin can change access');return false}await loadProfiles();return true}
async function signOut(){await BE.sb.auth.signOut();location.reload()}

function gateScreen(kind,errMsg){
  const v=document.body;
  const box=document.createElement('div');box.className='gate';
  const logo='<img src="logo.png" alt="Adamco Pharm" style="width:190px;margin:0 auto 6px;display:block">';
  if(kind==='error')box.innerHTML=`<div class="gbox">${logo}<h2>Couldn't start</h2><p class="muted">The system couldn't connect to its database. Check <b>config.js</b> (Project URL and key) and that the <b>lib</b> and <b>js</b> folders are uploaded, then reload.</p><p class="small" style="color:var(--crit);direction:ltr">${String(errMsg||'').replace(/[<>&]/g,'')}</p><button class="btn pri" onclick="location.reload()">Reload</button></div>`;
  else if(kind==='setup')box.innerHTML=`<div class="gbox">${logo}<h2>Almost ready</h2><p class="muted">This copy isn't connected to its database yet. Open <b>config.js</b> (next to index.html) and paste your Supabase <b>Project URL</b> and <b>anon public key</b> (Supabase → Project Settings → API), then reload. The full steps are in <b>README.md</b>.</p></div>`;
  else if(kind==='waiting')box.innerHTML=`<div class="gbox">${logo}<h2>Your account is ready</h2><p class="muted">The Admin needs to give you access before you can open the system. You'll get in as soon as that's done — just reload this page.</p><button class="btn" id="gso" style="margin-top:10px">Sign out</button></div>`;
  else box.innerHTML=`<div class="gbox">${logo}<h2>Adamco Fighters</h2><p class="muted" style="margin-top:-4px">HR System · sign in with your work email</p>
    <form id="gf" class="grid" style="margin-top:14px"><label class="f"><span>Email</span><input name="email" type="email" autocomplete="username" required></label><label class="f" id="nmf" style="display:none"><span>Full name</span><input name="name" autocomplete="name"></label><label class="f"><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="6"></label>
    <button class="btn pri" id="gb" type="submit" style="justify-content:center">Sign in</button><div class="row" style="justify-content:space-between"><a href="#" id="gsw">Create an account</a><a href="#" id="gfp">Forgot password?</a></div><p class="small" id="gm" style="min-height:1.4em;margin:0"></p></form></div>`;
  v.appendChild(box);
  const so=box.querySelector('#gso');if(so)so.onclick=signOut;
  const f=box.querySelector('#gf');if(!f)return;
  let signup=false;const msg=t=>box.querySelector('#gm').textContent=t;
  box.querySelector('#gsw').onclick=e=>{e.preventDefault();signup=!signup;box.querySelector('#nmf').style.display=signup?'':'none';box.querySelector('#gb').textContent=signup?'Create account':'Sign in';e.target.textContent=signup?'I have an account':'Create an account'};
  box.querySelector('#gfp').onclick=async e=>{e.preventDefault();const em=f.email.value.trim();if(!em){msg('Type your email first');return}const {error}=await sbClient().auth.resetPasswordForEmail(em,{redirectTo:location.href.split('#')[0]});msg(error?error.message:'Check your email for a reset link')};
  f.onsubmit=async e=>{e.preventDefault();const sb=sbClient();const em=f.email.value.trim(),pw=f.password.value;msg('Please wait…');
    if(signup){const {data,error}=await sb.auth.signUp({email:em,password:pw,options:{data:{name:f.name.value.trim()},emailRedirectTo:location.href.split('#')[0]}});if(error){msg(error.message);return}if(!data.session){msg('Account created. Confirm it from the email we sent, then sign in.');return}}
    else{const {error}=await sb.auth.signInWithPassword({email:em,password:pw});if(error){msg(error.message==='Invalid login credentials'?'Wrong email or password':error.message);return}}
    location.reload()};
  // password recovery landing
  sbClient().auth.onAuthStateChange(async ev=>{if(ev==='PASSWORD_RECOVERY'){const np=prompt?null:null;box.innerHTML=`<div class="gbox">${logo}<h2>Set a new password</h2><form id="np" class="grid"><label class="f"><span>New password</span><input name="p" type="password" minlength="6" required></label><button class="btn pri" type="submit">Save password</button></form></div>`;box.querySelector('#np').onsubmit=async ev2=>{ev2.preventDefault();const {error}=await sbClient().auth.updateUser({password:ev2.target.p.value});if(!error)location.reload();else alert(error.message)}}});
}
