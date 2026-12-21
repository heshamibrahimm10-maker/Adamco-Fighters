/* ============ Adamco HR System – core (data, helpers, UI shell) ============ */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const pd=s=>{if(!s)return null;const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const fd=s=>{const d=pd(s);return d?`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`:'—'};
const fdt=ts=>{if(!ts)return '';const d=new Date(ts);return `${d.getDate()} ${MON[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const daysBetween=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const yrs=s=>{const d=pd(s);return d?((new Date()-d)/31557600000):null};
const pct=(a,b)=>b?Math.round(a*100/b):0;
const uniq=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y)));
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z؀-ۿ0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const countBy=(arr,f)=>{const m=new Map;arr.forEach(x=>{const k=f(x)||'—';m.set(k,(m.get(k)||0)+1)});return [...m].sort((a,b)=>b[1]-a[1])};

const ICON={
 home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 ta:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M17 8h5M19.5 5.5v5"/>',
 per:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.6-2 2-3 3.5-3s2.9 1 3.5 3M15 10h3M15 14h3"/>',
 org:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/>',
 od:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
 perf:'<path d="M3 20h18"/><rect x="5" y="11" width="3" height="7"/><rect x="10.5" y="7" width="3" height="11"/><rect x="16" y="4" width="3" height="14"/>',
 ld:'<path d="M2 8l10-5 10 5-10 5z"/><path d="M6 10v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
 pay:'<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 9.5v.01M18 15.5v.01"/>',
 doc:'<path d="M4 4h6l2 2h8v13a1 1 0 0 1-1 1H4z"/><path d="M12 11v6M9 14l3-3 3 3"/>',
 rep:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 13h6M9 17h6M9 9h2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',dl:'<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',up:'<path d="M12 20V8M7 13l5-5 5 5M5 4h14"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',send:'<path d="M4 12l16-8-6 16-3-7z"/>',check:'<path d="M5 12l5 5L20 7"/>',
 edit:'<path d="M4 20h4L20 8l-4-4L4 16z"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',zin:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6M11 8v6"/>',zout:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6"/>',
 xls:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/>',pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><path d="M9 15h6"/>'
};
const ic=(n,s='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${s}>${ICON[n]||''}</svg>`;

/* ---------- state ---------- */
const S={
  emps:new Map,cands:new Map,vacs:new Map,org:new Map,apprs:new Map,trains:new Map,docs:new Map,exits:new Map,calls:new Map,leaves:new Map,travel:new Map,tickets:new Map,insurance:new Map,tasks:new Map,surveys:new Map,jds:new Map,kb:new Map,notes:new Map,pubsurveys:new Map,emppriv:new Map,acts:[],
  settings:{cycles:['2026 Annual'],cycle:'2026 Annual'},loaded:new Set,me:{id:null,role:'Admin'},db:null,user:null,assets:null,downloads:null,readOnly:false,names:{}
};
const ROLES=['Admin','View all','Talent Acquisition','Personnel','Payroll','OD','Org Chart','Performance','L&D'];
const MODULES=ROLES.slice(2);
const COLS=['employees','candidates','vacancies','org','appraisals','trainings','documents','exits','calls','leaves','travel','tickets','insurance','tasks','surveys','jds','kb','notes','pubsurveys','emppriv'];
const MAPS={employees:'emps',candidates:'cands',vacancies:'vacs',org:'org',appraisals:'apprs',trainings:'trains',documents:'docs',exits:'exits',calls:'calls',leaves:'leaves',travel:'travel',tickets:'tickets',insurance:'insurance',tasks:'tasks',surveys:'surveys',jds:'jds',kb:'kb',notes:'notes',pubsurveys:'pubsurveys',emppriv:'emppriv'};
const list=k=>k==='cands'?[...S.cands.values()].filter(c=>!c.archived):[...S[k].values()];
const allCands=()=>[...S.cands.values()];

let rtimer=null;
function scheduleRender(){clearTimeout(rtimer);rtimer=setTimeout(()=>{try{render()}catch(e){console.error(e)}},60)}

async function boot(){
  const tm=setTimeout(()=>{if(S.loaded.size<COLS.length){$('#netnote').style.display='block'}},10000);
  try{S.db=await claude.use('db')}catch(e){S.db=null}
  if(!S.db){$('#view').innerHTML=`<div class="card pad empty"><b>Sign in to use the HR system</b>The shared database isn't available in this view.</div>`;return}
  try{S.user=await claude.use('user')}catch(e){}
  try{S.assets=await claude.use('assets')}catch(e){}
  try{S.downloads=await claude.use('downloads')}catch(e){}
  if(S.user){
    try{S.me.id=await S.user.id()}catch(e){}
    try{const w=await S.user.can('data.write');if(w===false)S.readOnly=true}catch(e){}
    try{S.isOwner=await S.user.isOwner()}catch(e){}
  }
  if(S.me.id){
    try{const p=await S.db.doc(`data/users/${S.me.id}/profile`).get();if(p.exists&&p.data().role)S.me.role=p.data().role}catch(e){}
    try{const ps=await S.user.profiles([S.me.id]);S.me.name=(ps[S.me.id]&&ps[S.me.id].name)||''}catch(e){}
  }
  COLS.forEach(c=>{
    S.db.collection(c).onSnapshot(snap=>{
      const m=S[MAPS[c]];
      snap.docChanges().forEach(ch=>{if(ch.type==='removed')m.delete(ch.doc.id);else m.set(ch.doc.id,{...ch.doc.data(),_id:ch.doc.id})});
      if(!snap.metadata.fromCache)S.loaded.add(c);
      if(S.loaded.size===COLS.length){clearTimeout(tm);$('#netnote').style.display='none'}
      scheduleRender();
    },e=>{console.warn(c,e);S.loaded.add(c);scheduleRender()});
  });
  try{SUBS.listen(rows=>{S.subs=rows;scheduleRender()})}catch(e){S.subs=[]}
  S.db.collection('activity').orderBy('ts','desc').limit(40).onSnapshot(snap=>{S.acts=snap.docs.map(d=>({...d.data(),_id:d.id}));scheduleRender()},()=>{});
  S.db.doc('settings/main').onSnapshot(s=>{if(s.exists)S.settings={...S.settings,...s.data()};renderMe();scheduleRender()},()=>{});
  if(S.me.id)S.db.doc(`data/users/${S.me.id}/todos`).onSnapshot(s=>{if(s.exists){const d=s.data();S.todo={date:d.date||todayISO(),done:d.date===todayISO()?(d.done||[]):[],mine:d.mine||[]}}scheduleRender()},()=>{});
  renderMe();
}
async function nameOf(id){if(!id)return '';if(S.names[id]!==undefined)return S.names[id];try{const p=await S.user.profiles([id]);S.names[id]=(p[id]&&p[id].name)||''}catch(e){S.names[id]=''}return S.names[id]}
async function resolveNames(ids){ids=uniq(ids).filter(i=>S.names[i]===undefined);if(!ids.length||!S.user)return;try{const p=await S.user.profiles(ids);ids.forEach(i=>S.names[i]=(p[i]&&p[i].name)||'')}catch(e){}}

/* ---------- writes ---------- */
async function put(col,id,data){
  if(S.readOnly||(typeof viewOnlyMe==='function'&&viewOnlyMe())){toast('You have view-only access');throw new Error('ro')}
  const ref=id?S.db.collection(col).doc(id):S.db.collection(col).doc();
  const body={...data};delete body._id;body.updatedAt=Date.now();if(S.me.id)body.updatedBy=S.me.id;
  try{await ref.set(body)}catch(e){
    if(e&&e.code==='unavailable'){await new Promise(r=>setTimeout(r,800+Math.random()*600));await ref.set(body)}
    else{handleErr(e);throw e}
  }
  return ref.id;
}
async function patch(col,id,data){
  const cur=S[MAPS[col]].get(id)||{};
  return put(col,id,deepMerge(cur,data));
}
function deepMerge(a,b){const o={...a};for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))o[k]=deepMerge(a[k],b[k]);else o[k]=b[k]}return o}
async function del(col,id){if(S.readOnly||(typeof viewOnlyMe==='function'&&viewOnlyMe())){toast('You have view-only access');throw new Error('ro')}try{await S.db.collection(col).doc(id).delete()}catch(e){handleErr(e);throw e}}
function handleErr(e){
  const c=e&&e.code;
  if(c==='invalid_argument'){S.readOnly=true;toast('This change could not be saved — your access may be view-only')}
  else if(c==='quota_exceeded')toast('Storage is full: '+(e.message||''));
  else if(c==='resource_exhausted')toast('Too many changes at once — please wait a moment and try again');
  else toast('Could not save — please try again');
}
async function log(text,kind='info',ref=null){
  try{await S.db.collection('activity').doc().set({ts:Date.now(),text,kind,ref,by:S.me.id||null})}catch(e){}
}
async function saveSettings(p){S.settings={...S.settings,...p};const b={...S.settings};try{await S.db.doc('settings/main').set(b)}catch(e){handleErr(e)}}

/* ---------- UI primitives ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),3200)}
let modalStack=[];
function openModal({title,body,foot='',wide=false,onOpen}){
  const m=document.createElement('div');m.className='modal open';
  m.innerHTML=`<div class="scrim open" style="z-index:0;position:absolute"></div><div class="mbox ${wide?'wide':''}" role="dialog" aria-modal="true" style="position:relative;z-index:1"><div class="mh"><h2>${esc(title)}</h2><button class="x" data-close aria-label="Close">×</button></div><div class="mb">${body}</div>${foot?`<div class="mf">${foot}</div>`:''}</div>`;
  document.body.appendChild(m);modalStack.push(m);
  m.addEventListener('click',e=>{if(e.target.closest('[data-close]')||e.target.classList.contains('scrim'))closeModal(m)});
  if(onOpen)onOpen(m);
  const f=m.querySelector('input,select,textarea');if(f&&!f.dataset.nofocus)setTimeout(()=>f.focus(),30);
  return m;
}
function closeModal(m){m=m||modalStack[modalStack.length-1];if(!m)return;m.remove();modalStack=modalStack.filter(x=>x!==m);if(!modalStack.length)scheduleRender()}
function confirmBox(title,text,okLabel='Confirm',danger=false){return new Promise(res=>{const m=openModal({title,body:`<p style="margin:0">${text}</p>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn ${danger?'red':'pri'}" id="okb">${esc(okLabel)}</button>`});m.querySelector('#okb').onclick=()=>{closeModal(m);res(true)};m.addEventListener('click',e=>{if(e.target.closest('[data-close]'))res(false)})})}
let drawerCtx=null;
function openDrawer(renderFn){drawerCtx=renderFn;$('#scrim').classList.add('open');$('#drawer').classList.add('open');renderFn($('#drawer'))}
function refreshDrawer(){if(drawerCtx&&$('#drawer').classList.contains('open'))drawerCtx($('#drawer'))}
function closeDrawer(){drawerCtx=null;$('#scrim').classList.remove('open');$('#drawer').classList.remove('open')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(modalStack.length)closeModal();else closeDrawer()}});

const formData=root=>{const o={};$$('[name]',root).forEach(el=>{o[el.name]=el.type==='checkbox'?el.checked:(el.type==='number'?(el.value===''?null:+el.value):el.value.trim())});return o};
const opt=(arr,sel)=>arr.map(v=>{const [val,lab]=Array.isArray(v)?v:[v,v];return `<option value="${esc(val)}" ${String(val)===String(sel??'')?'selected':''}>${esc(lab)}</option>`}).join('');
const fld=(label,html,cls='')=>`<label class="f ${cls}"><span>${esc(label)}</span>${html}</label>`;
const inp=(name,val='',type='text',extra='')=>`<input name="${name}" type="${type}" value="${esc(val??'')}" ${extra}>`;
const sel=(name,arr,val,extra='')=>`<select name="${name}" ${extra}>${opt(arr,val)}</select>`;
const chip=(t,c='')=>`<span class="chip ${c}">${esc(t)}</span>`;

function barsHTML(rows,{max,fmt=v=>v,color}={}){
  if(!rows.length)return `<div class="empty small">No data yet</div>`;
  const mx=max||Math.max(...rows.map(r=>r[1]),1);
  return `<div class="bars">${rows.map(([l,v])=>`<div class="bar" data-tip="${esc(l)}: ${esc(fmt(v))}"><span class="lb">${esc(l)}</span><span class="t"><i style="width:${Math.max(1.5,v*100/mx)}%;${color?`background:${color}`:''}"></i></span><span class="vv">${esc(fmt(v))}</span></div>`).join('')}</div>`;
}
function pairColsHTML(labels,a,b,na,nb){
  const mx=Math.max(...a,...b,1);
  return `<div class="legend" style="margin-bottom:6px"><span><i class="dot" style="background:var(--teal)"></i>${esc(na)}</span><span><i class="dot" style="background:var(--s2)"></i>${esc(nb)}</span></div>
  <div class="cols">${labels.map((l,i)=>`<div class="c" data-tip="${esc(l)} — ${esc(na)}: ${a[i]}, ${esc(nb)}: ${b[i]}"><div class="pair"><i style="height:${a[i]*100/mx}%;background:var(--teal)"></i><i style="height:${b[i]*100/mx}%;background:var(--s2)"></i></div></div>`).join('')}</div>
  <div class="cols cx" style="height:auto;border:0;padding:4px 0 0">${labels.map(l=>`<span>${esc(l)}</span>`).join('')}</div>`;
}
// tooltip
document.addEventListener('mousemove',e=>{const t=$('#tip');const el=e.target.closest&&e.target.closest('[data-tip]');if(!el){t.style.display='none';return}t.textContent=el.dataset.tip;t.style.display='block';t.style.left=Math.min(e.clientX+14,innerWidth-270)+'px';t.style.top=(e.clientY+14)+'px'});

/* ---------- lazy libraries ---------- */
const LIBS={xlsx:['xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'],h2c:['html2canvas.min.js','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'],jspdf:['jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'],exceljs:['exceljs.min.js','https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'],mammoth:['mammoth.browser.min.js','https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js']};
const libP={};
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{s.remove();rej(new Error(src))};document.head.appendChild(s)});
function lib(k){return libP[k]||(libP[k]=loadScript(LIBS[k][0]).catch(()=>loadScript(LIBS[k][1])).catch(e=>{delete libP[k];throw e}))}
async function saveFile(filename,data){
  if(!S.downloads){toast('Downloads are not available in this view');return false}
  try{await S.downloads.save({filename,data});return true}
  catch(e){if(e&&e.code==='declined')return false;if(e&&e.code==='host_unavailable')toast('Open the system in a browser or on a computer to save files');else toast('Could not save the file');return false}
}
async function downloadXLSX(filename,sheets){
  try{await lib('xlsx')}catch(e){toast('Excel library could not load');return}
  const wb=XLSX.utils.book_new();
  sheets.forEach(({name,rows})=>{const ws=XLSX.utils.json_to_sheet(rows.length?rows:[{}]);const keys=Object.keys(rows[0]||{});ws['!cols']=keys.map(k=>({wch:Math.min(40,Math.max(k.length,...rows.slice(0,200).map(r=>String(r[k]??'').length))+2)}));XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31))});
  const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  await saveFile(filename,new Blob([buf]));
}
let logoData=null;
async function getLogo(){if(logoData)return logoData;try{const b=await (await fetch('logo.png')).blob();logoData=await new Promise(r=>{const fr=new FileReader;fr.onload=()=>r(fr.result);fr.readAsDataURL(b)})}catch(e){logoData='logo.png'}return logoData}
async function downloadPDF(filename,paperEl,opts={}){
  toast('Preparing PDF…');
  try{await Promise.all([lib('h2c'),lib('jspdf')])}catch(e){toast('PDF library could not load');return}
  const W=opts.landscape?1123:794;const clone=paperEl.cloneNode(true);clone.style.cssText=`position:fixed;left:-20000px;top:0;width:${W}px;max-width:none;box-shadow:none;border:0;margin:0`;
  document.body.appendChild(clone);
  try{
    const canvas=await html2canvas(clone,{scale:1.7,backgroundColor:'#ffffff',useCORS:true,windowWidth:W+100});
    const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'pt',format:'a4',orientation:opts.landscape?'landscape':'portrait'});
    const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();
    const pxPerPt=canvas.width/pw, pageH=Math.floor(ph*pxPerPt);
    // break on row boundaries where possible
    const cuts=[];const rows=$$('tr,.keep,h3,.bar,.comp,.sec,.legend,.note,.sig,.decl,.cvbox',clone).map(r=>{const b=r.getBoundingClientRect(),t=clone.getBoundingClientRect();return [(b.top-t.top)*2,(b.bottom-t.top)*2]});
    let y=0;while(y<canvas.height){let end=y+pageH;if(end<canvas.height){const ok=rows.filter(([a,b])=>a<end&&b>end);if(ok.length){const s=Math.min(...ok.map(r=>r[0]));if(s>y+pageH*0.5)end=s}}cuts.push([y,Math.min(end,canvas.height)]);y=end}
    cuts.forEach(([a,b],i)=>{const c=document.createElement('canvas');c.width=canvas.width;c.height=b-a;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(canvas,0,a,canvas.width,b-a,0,0,canvas.width,b-a);if(i)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.85),'JPEG',0,0,pw,(b-a)/pxPerPt)});
    await saveFile(filename,pdf.output('blob'));
  }catch(e){console.error(e);toast('PDF could not be created')}
  finally{clone.remove()}
}

/* ---------- domain helpers ---------- */
const activeEmps=()=>list('emps').filter(e=>e.status!=='Resigned');
const COUNTRY_PREFIX={Egypt:'EG',Niger:'NE',Burkina:'BF','Burkina Faso':'BF',Mali:'ML'};
function nextCode(country){
  const p=COUNTRY_PREFIX[country]||'EG';
  let mx=0;list('emps').forEach(e=>{const m=String(e.code||'').match(new RegExp('^'+p+'-(\\d+)'));if(m)mx=Math.max(mx,+m[1])});
  return `${p}-${String(mx+1).padStart(3,'0')}`;
}
function suggestForm(title){
  const t=String(title||'').toLowerCase();
  if(/driver|security|chef|messenger|office boy|runner|cleaner|worker|guard|cook|buffet|gardener|mosque|stagi/.test(t))return 'blue';
  if(/^(ceo|coo|cfo|cco|cgo|clo|chairman|vice chairman)\b|chief|head of|country manager|regional manager|director|general manager/.test(t))return 'top';
  if(/section head|supervisor|super\.|district|team leader|key acc|chief accountant/.test(t))return 'supervisor';
  if(/manager|head\b/.test(t))return 'middle';
  return 'ic';
}
const FORM_LABEL={top:'Top Management',middle:'Middle Management',supervisor:'Supervisor',ic:'Individual Contributor',blue:'Blue Collar'};
const STATUS_ORDER=['Phone Screen','Scheduled','Interviewing','Hold','Offer','Offer Accepted','Hired','Rejected','Withdrawn'];
const ACTIVE_ST=['Phone Screen','Scheduled','Interviewing','Hold','Offer','Offer Accepted'];
function stChip(s){const c={Rejected:'crit',Withdrawn:'crit',Hold:'warn',Offer:'gold','Offer Accepted':'gold',Hired:'good',Interviewing:'teal'}[s]||'';return chip(s,c)}
function candScore(c){const s=(c.stages||[]).map(x=>x.score).filter(v=>typeof v==='number');return s.length?Math.round(s.reduce((a,b)=>a+b,0)/s.length):null}
const RES={Accepted:'A',Rejected:'R',Hold:'H'};

/* KPI (Part A) scoring — same as the company's Excel form */
const KPI_PTS={SBT:40,BT:65,OT:85,AT:95,SAT:110};
const PERSP=[['people','People',.3],['finance','Finance',.3],['process','Process',.2],['customers','Customers',.2]];
function kpiScore(a){
  const k=a.kpis||{};let tot=0,wsum=0;const per={};
  PERSP.forEach(([key,,w])=>{const rated=(k[key]||[]).filter(o=>o.rating);if(!rated.length){per[key]=null;return}const ach=rated.reduce((s,o)=>s+KPI_PTS[o.rating],0)/(rated.length*100);per[key]=ach;tot+=ach*w;wsum+=w});
  return {per,score:wsum?Math.round(tot/wsum*1000)/10:null};
}
function kpiBand(v){if(v==null)return null;if(v>100)return ['Significantly Above Target','good'];if(v>90)return ['Above Target','good'];if(v>=80)return ['On Target','teal'];if(v>50)return ['Below Target','warn'];return ['Significantly Below Target','crit']}
function compScore(a){const r=Object.values(a.comp||{}).filter(v=>typeof v==='number');const extra=(a.roleComp||[]).map(x=>x.rating).filter(v=>typeof v==='number');const all=[...r,...extra];return all.length?Math.round(all.reduce((s,v)=>s+v,0)/(all.length*5)*1000)/10:null}
function compBand(v){if(v==null)return null;if(v>=90)return ['Role Model','good'];if(v>=75)return ['Proficient','teal'];if(v>=60)return ['Developing','warn'];return ['Significant Development Needed','crit']}
function blueBand(v){if(v==null)return null;if(v>120)return ['Significantly Above Target','good'];if(v>100)return ['Above Target','good'];if(v>=85)return ['On Target','teal'];if(v>50)return ['Below Target','warn'];return ['Significantly Below Target','crit']}
function apprSummary(a){
  if(!a)return {status:'Not assigned'};
  if(a.form==='blue'){const c=compScore(a);return {status:a.status||'Assigned',comp:c,band:blueBand(c),main:c}}
  const k=kpiScore(a).score,c=compScore(a);return {status:a.status||'Assigned',kpi:k,comp:c,band:kpiBand(k),cband:compBand(c),main:k};
}
const apprId=(empId,cycle)=>`${empId}__${String(cycle).replace(/[^A-Za-z0-9]+/g,'-')}`;
