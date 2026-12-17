/* ============ Personnel: Leaves 2026 (as the HR Master sheet) · Travel & tickets ============ */
const LV={q:'',branch:'',sort:'remaining'};
const LV_COLOR={'ح':'#e9ecef','ي':'#2a9d8f','م':'#e76f51','رسمية':'#adb5bd','عيد':'#B5873A','ض':'#264653','ذ':'#6c757d','غ':'#DA2228','ع':'#f4a261','ل':'#8d99ae','ت':'#6a4c93','تت':'#6a4c93'};
const LV_NAME={'ح':'Present','ي':'Annual leave','م':'Sick','رسمية':'Official holiday','عيد':'Eid','ض':'Weekly rest','ذ':'Permission','غ':'Absence','ع':'Casual','ل':'Late','نص':'Half day','ربع':'Quarter day','ت':'Delay','تت':'Delay'};
function leaveOf(e){const L=S.leaves.get('2026');if(!L)return null;const code=String(e.code||'');return L.emps[code]||Object.values(L.emps).find(x=>nameMatch(e.name,x.name))||null}

const PE_EXTRA=[['leaves','Leaves',()=>peLeaves],['travel','Travel & tickets',()=>peTravel],['insurance','Social insurance',()=>peSocial],['medical','Medical insurance',()=>peMedical]];
const _vPersonnelBase=vPersonnel;
vPersonnel=function(v,sub){
  const ex=PE_EXTRA.find(x=>x[0]===sub);
  if(ex){
    PE.tab=sub;setTop('Personnel','Hand-overs, employee files, leaves, travel, insurance and exits',`<button class="btn pri" id="addEmp">${ic('plus')}Employee</button>`);
    v.innerHTML=`<div class="tabs">${[['onboarding','Hand-overs'],['employees','Employees'],...PE_EXTRA.map(x=>[x[0],x[1]]),['alerts','Contracts & probation'],['exits','Exit interviews']].map(([k,l])=>`<button data-t="${k}" class="${PE.tab===k?'on':''}">${l}</button>`).join('')}</div><div id="pev"></div>`;
    $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='onboarding'?'personnel':'personnel-'+b.dataset.t);$('#addEmp').onclick=()=>editEmp();
    return ex[2]()($('#pev'));
  }
  _vPersonnelBase(v,sub);
  const tabs=$('.tabs',v);if(tabs&&!$('[data-t=leaves]',tabs)){const after=$('[data-t=employees]',tabs);after.insertAdjacentHTML('afterend',PE_EXTRA.map(x=>`<button data-t="${x[0]}">${x[1]}</button>`).join(''));$$(PE_EXTRA.map(x=>`[data-t=${x[0]}]`).join(','),tabs).forEach(b=>b.onclick=()=>location.hash='personnel-'+b.dataset.t)}
};
function peLeaves(w){
  const L=S.leaves.get('2026');
  if(!L){w.innerHTML=`<div class="card pad empty"><b>No leave sheet loaded</b>Upload the HR Master in Files & imports.</div>`;return}
  const rows=Object.entries(L.emps).map(([code,x])=>({code,...x}));const br=uniq(rows.map(r=>r.branch));
  const draw=keep=>{const q=norm(LV.q);
    const rs=rows.filter(r=>(!LV.branch||r.branch===LV.branch)&&(!q||norm(r.name+' '+r.code+' '+r.dept).includes(q))).sort((a,b)=>LV.sort==='name'?String(a.name).localeCompare(b.name):LV.sort==='absence'?(b.absence-a.absence):(a.remaining-b.remaining));
    const tot=k=>rs.reduce((s,r)=>s+(+r[k]||0),0);
    const html=`<div class="kpis"><div class="kpi hero"><div class="l">Employees on the leave sheet</div><div class="v">${rs.length}</div><div class="n">${esc(L.source)}</div></div><div class="kpi"><div class="l">Annual days taken</div><div class="v">${tot('annual')}</div></div><div class="kpi"><div class="l">Sick days</div><div class="v">${tot('sick')}</div></div><div class="kpi"><div class="l">Balance remaining</div><div class="v">${tot('remaining')}</div><div class="n">days, all employees</div></div><div class="kpi"><div class="l">Absence days</div><div class="v">${tot('absence')}</div></div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Entitled</th><th>Taken</th><th>Remaining</th><th>Annual</th><th>Casual</th><th>Sick</th><th>Permission</th><th>Absence</th></tr></thead><tbody>
    ${rs.map(r=>`<tr class="click" data-c="${esc(r.code)}"><td><span class="nm">${esc(r.name)}</span><div class="muted small">${esc(r.code)} · ${esc(r.title||'')}</div></td><td>${esc(r.branch||'')}</td><td>${r.entitled}</td><td>${r.granted}</td><td><b style="color:${r.remaining<=2?'var(--crit)':'inherit'}">${r.remaining}</b></td><td>${r.annual}</td><td>${r.casual}</td><td>${r.sick}</td><td>${r.perm}</td><td>${r.absence?`<b style="color:var(--crit)">${r.absence}</b>`:0}</td></tr>`).join('')}</tbody></table></div></div>`;
    if(keep)$('#lw',w).innerHTML=html;else{w.innerHTML=`<div class="filters"><select id="lb"><option value="">All branches</option>${opt(br,LV.branch)}</select><select id="ls">${opt([['remaining','Lowest balance first'],['absence','Most absence first'],['name','By name']],LV.sort)}</select><input class="search" id="lq" placeholder="Search name or code" value="${esc(LV.q)}"><button class="btn" id="lx">${ic('dl')}Excel</button></div><div id="lw">${html}</div>`;
      $('#lb',w).onchange=e=>{LV.branch=e.target.value;draw(true)};$('#ls',w).onchange=e=>{LV.sort=e.target.value;draw(true)};let t;$('#lq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{LV.q=e.target.value;draw(true)},200)};
      $('#lx',w).onclick=()=>downloadXLSX('Leaves 2026.xlsx',[{name:'Leaves 2026',rows:rs.map(r=>({Code:r.code,Name:r.name,Title:r.title,Dept:r.dept,Branch:r.branch,'Hiring date':r.hire,Entitled:r.entitled,Balance:r.balance,Taken:r.granted,Remaining:r.remaining,Annual:r.annual,Casual:r.casual,Sick:r.sick,'Quarter day':r.q,'Half day':r.half,Permission:r.perm,Absence:r.absence,'Family situations':r.family}))}]);}
    $$('#lw tr[data-c]',w).forEach(tr=>tr.onclick=()=>leaveCalendar(tr.dataset.c));
  };draw();
}
function leaveCalendar(code){
  const L=S.leaves.get('2026');const r=L.emps[code];const days=r.days||'';
  const months=[0,1,2,3,4,5,6,7,8,9,10,11].map(mi=>{const n=new Date(2026,mi+1,0).getDate();const start=Math.round((new Date(2026,mi,1)-new Date(2026,0,1))/864e5);
    return `<div style="display:grid;grid-template-columns:44px 1fr;gap:6px;align-items:center;margin-bottom:3px"><b class="small">${MON[mi]}</b><div class="lvgrid">${Array.from({length:31},(_,d)=>{if(d>=n)return '<i style="background:transparent"></i>';const ch=days[start+d];const k=ch&&ch!=='.'?L.codes[ch.charCodeAt(0)-48]:'';const col=LV_COLOR[k]||(k?'#457b9d':'#f8f9fa');return `<i title="${d+1} ${MON[mi]}: ${esc(LV_NAME[k]||k||'—')}" style="background:${col};color:${k==='ح'||!k?'#adb5bd':'#fff'}">${k&&k!=='ح'?esc(k.slice(0,2)):''}</i>`}).join('')}</div></div>`}).join('');
  const used=countBy([...days].filter(c=>c!=='.').map(c=>L.codes[c.charCodeAt(0)-48]).filter(k=>k&&k!=='ح'),x=>LV_NAME[x]||x);
  openModal({title:`Leaves 2026 · ${r.name}`,wide:true,body:`<div class="kpis"><div class="kpi hero"><div class="l">Remaining</div><div class="v">${r.remaining}</div><div class="n">of ${r.entitled} entitled</div></div><div class="kpi"><div class="l">Annual</div><div class="v">${r.annual}</div></div><div class="kpi"><div class="l">Sick</div><div class="v">${r.sick}</div></div><div class="kpi"><div class="l">Absence</div><div class="v">${r.absence}</div></div></div>
  <div class="card pad" style="overflow:auto">${months}</div><div class="row small" style="gap:10px;margin-top:10px">${Object.entries(LV_NAME).slice(0,8).map(([k,n])=>`<span><i class="dot" style="background:${LV_COLOR[k]||'#457b9d'}"></i>${esc(k)} ${n}</span>`).join('')}</div>
  <div class="card pad" style="margin-top:12px"><h3>Days by type</h3>${barsHTML(used.slice(0,10))}</div>`,foot:`<button class="btn" data-close>Close</button>`});
}
function peTravel(w){
  const T=S.travel.get('main');
  if(!T){w.innerHTML=`<div class="card pad empty"><b>No travel data</b>Upload the HR Master in Files & imports.</div>`;return}
  const now=todayISO();
  w.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Tickets on record</div><div class="v">${T.tickets.length}</div></div><div class="kpi"><div class="l">Away now</div><div class="v">${T.tickets.filter(t=>t.departure&&t.departure<=now&&(!t.return||t.return>=now)).length}</div></div><div class="kpi"><div class="l">Employees with travel history</div><div class="v">${T.history.length}</div></div></div>
  <div class="card"><h3 style="padding:14px 16px 0">Tickets</h3><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Job</th><th>Hiring date</th><th>Departure</th><th>Return</th></tr></thead><tbody>${T.tickets.sort((a,b)=>String(b.departure).localeCompare(String(a.departure))).map(t=>`<tr><td class="nm">${esc(t.name)}<div class="muted small">${esc(t.code||'')}</div></td><td>${esc(t.branch)}</td><td>${esc(t.title)}</td><td>${fd(t.hire)}</td><td>${fd(t.departure)}</td><td>${fd(t.return)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:14px"><h3 style="padding:14px 16px 0">Travel history (expats)</h3><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Contract end</th><th>Trips (out → back)</th><th>Notes</th></tr></thead><tbody>${T.history.map(h=>`<tr><td class="nm">${esc(h.name)}</td><td>${fd(h.contractEnd)}</td><td class="small">${h.trips.map(([a,b])=>`${fd(a)} → ${fd(b)}`).join('<br>')||'—'}</td><td class="small" dir="auto">${h.notes.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
