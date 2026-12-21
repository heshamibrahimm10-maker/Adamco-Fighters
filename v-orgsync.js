/* ============ Org Chart follows Personnel by itself: leavers → VACANT, new joiners → fill a matching vacant seat ============ */
const ORG_SYNC_FROM='2026-12-15'; // the Visio chart date — joiners after it are placed automatically
const greyFill=f=>/^#d8d8d8$|^#bfbfbf$|^#a6a6a6$/i.test(f||'');
{const _place=placeOnChart;placeOnChart=async function(pageId,seat,who){await _place(pageId,seat,who);const p=S.org.get(pageId);if(!p)return;const nodes=p.nodes.map(n=>n.empId===who.empId&&greyFill(n.fill)?{...n,fill:'#ffffff'}:n);await put('org',pageId,{...p,nodes})}}
const curPages=()=>list('org').filter(p=>!(typeof pageInfo==='function'?pageInfo(p).proposal:p.group==='Proposals & old'));
let orgSyncBusy=false,orgSyncAt=0;
async function orgSync(force){
  if(orgSyncBusy||viewOnlyMe()||!(isAdminMe()||['Personnel','Org Chart','OD'].some(r=>myAccess().includes(r))))return;
  if(!force&&Date.now()-orgSyncAt<8000)return;if(S.loaded&&S.loaded.size<COLS.length-2)return;
  orgSyncBusy=true;orgSyncAt=Date.now();const done=[];
  try{
    const emps=list('emps');const active=emps.filter(e=>e.status!=='Resigned');
    for(const p of curPages()){let changed=false;
      const nodes=p.nodes.map(n=>{
        if(n.kind!=='person'||!n.name)return n;
        const e=(n.empId&&S.emps.get(n.empId))||emps.find(x=>nameMatch(x.name,n.name));
        if(!e||e.status!=='Resigned')return n;
        if(!n.empId&&active.some(x=>nameMatch(x.name,n.name)))return n; // someone else with the same name still works here
        changed=true;done.push(`${n.name} left → ${n.title} is VACANT (${p.name})`);
        return {...n,kind:'vacant',name:'',empId:null,isNew:null,leftName:n.name,leftOn:e.resignDate||todayISO(),fill:/^#f[ef]f[ef]f[ef]$/i.test(n.fill||'#ffffff')?'#d8d8d8':n.fill}});
      if(changed)await put('org',p._id,{...p,nodes})}
    // joiners after the chart date who are on no chart yet
    const onChart=new Set(curPages().flatMap(p=>p.nodes.filter(n=>n.kind==='person').map(n=>n.empId||'name:'+norm(n.name))));
    for(const e of active.filter(e=>(e.hireDate||'')>=ORG_SYNC_FROM&&!onChart.has(e._id)&&!onChart.has('name:'+norm(e.name))&&!e.orgSkip)){
      const t=norm(e.title);let hit=null;
      for(const p of curPages()){const n=p.nodes.find(n=>(n.kind==='vacant'||n.kind==='planned')&&norm(n.title)&&(norm(n.title)===t||norm(n.title).startsWith(t)||t.startsWith(norm(n.title))));if(n){hit={p,n};break}}
      if(!hit)continue;
      const p=S.org.get(hit.p._id);await put('org',p._id,{...p,nodes:p.nodes.map(n=>n.id===hit.n.id?{...n,kind:'person',name:e.name,empId:e._id,isNew:Date.now(),plannedFor:'',fill:greyFill(n.fill)?'#ffffff':n.fill}:n)});
      done.push(`${e.name} joined → placed as ${hit.n.title} (${p.name})`)}
    for(const d of done)log('Org Chart: '+d,'info');
    if(done.length)toast(`Org Chart updated: ${done.length} change${done.length>1?'s':''}`);
  }catch(e){console.warn('orgSync',e)}finally{orgSyncBusy=false}
}
{const _r=window.render;window.render=function(){_r();setTimeout(()=>orgSync(),1500)}}
/* the Org Chart page lists joiners that need a seat */
{const _vo=vOrg;vOrg=function(v){_vo(v);const onChart=new Set(curPages().flatMap(p=>p.nodes.filter(n=>n.kind==='person').map(n=>n.empId||'name:'+norm(n.name))));
  const wait=list('emps').filter(e=>e.status!=='Resigned'&&(e.hireDate||'')>=ORG_SYNC_FROM&&!onChart.has(e._id)&&!onChart.has('name:'+norm(e.name))&&!e.orgSkip);
  if(!wait.length)return;const k=$('.kpis',v);if(!k)return;
  k.insertAdjacentHTML('afterend',`<div class="card pad" style="margin-bottom:14px;border-color:var(--gold)"><b>New joiners without a seat on the chart (${wait.length})</b><div class="muted small">No vacant seat with the same title was found. Open “Edit chart”, click the manager and “Add position under”, or press Skip if they shouldn't appear.</div><div class="row" style="margin-top:8px;gap:6px">${wait.map(e=>`<span class="chip">${esc(e.name)} · ${esc(e.title)} <a href="#" data-skip="${esc(e._id)}" style="margin-inline-start:6px">Skip</a></span>`).join('')}</div></div>`);
  $$('[data-skip]',v).forEach(a=>a.onclick=async ev=>{ev.preventDefault();await patch('employees',a.dataset.skip,{orgSkip:true})})}}
/* one-time fix: redraw every connector exactly as in the Visio file, keeping all boxes and people as they are now */
let orgLinksBusy=false;
async function orgLinksFix(){
  const L=S.kb.get('orglinks');if(!L||orgLinksBusy||viewOnlyMe()||!(isAdminMe()||myAccess().includes('Org Chart')))return;orgLinksBusy=true;
  try{let n=0;for(const p of list('org')){const fix=L.pages&&L.pages[p._id];if(!fix||p.linksVer===L.ver)continue;
      const keep=(p.links||[]).filter(k=>!fix.some(f=>f.id===k.id)&&!/^c\d+$/.test(k.id||''));
      await put('org',p._id,{...p,links:[...fix,...keep],linksVer:L.ver});n++}
    if(n){log(`Org Chart: connectors redrawn as in the Visio file on ${n} pages`);toast('Org Chart arrows updated')}}
  catch(e){console.warn(e)}finally{orgLinksBusy=false}
}
{const _r=window.render;window.render=function(){_r();setTimeout(orgLinksFix,900)}}
