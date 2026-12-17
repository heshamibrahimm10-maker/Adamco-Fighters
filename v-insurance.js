/* ============ Personnel: Social insurance · Medical insurance (from the HR Master columns) ============ */
const INS={q:'',f:'',br:''};
const insOf=e=>{const I=S.insurance.get('main');return (I&&I.emps&&I.emps[e.code])||{}};
async function saveIns(code,body){const I=S.insurance.get('main')||{emps:{}};const emps={...I.emps,[code]:{...(I.emps[code]||{}),...body}};Object.keys(emps[code]).forEach(k=>{if(emps[code][k]===''||emps[code][k]==null)delete emps[code][k]});await put('insurance','main',{...I,emps})}
const isEgy=e=>/egypt|مصر/i.test(e.branch||'')||/egypt/i.test(e.nationality||'');

function insRows(kind){
  return list('emps').map(e=>({e,i:insOf(e)})).filter(({e})=>(!INS.br||e.branch===INS.br)&&(!INS.q||norm(`${e.name} ${e.code} ${e.title}`).includes(norm(INS.q))));
}
function peSocial(w){
  const all=list('emps').map(e=>({e,i:insOf(e)}));const act=all.filter(x=>x.e.status!=='Resigned');
  const st=x=>x.i.si||'—';
  const alerts=[...act.filter(x=>isEgy(x.e)&&x.i.si!=='Insured'&&!x.i.siReason).map(x=>({x,t:'Active in Egypt — not insured and no reason recorded'})),
    ...all.filter(x=>x.e.status==='Resigned'&&x.i.si==='Insured').map(x=>({x,t:`Resigned ${x.e.resignDate?fd(x.e.resignDate):''} — still shown as insured (exit insurance)`})),
    ...act.filter(x=>x.i.gov==='Insured'&&x.i.govReceived==='Undelivered').map(x=>({x,t:'Government insurance form not delivered'}))];
  const filt={'':'All',Insured:'Insured','Exited Insurance':'Exited insurance','Not Insured':'Not insured','—':'No status',alerts:'Needs action'};
  const draw=keep=>{const set=new Set(alerts.map(a=>a.x.e._id));
    const rows=insRows().filter(x=>INS.f==='alerts'?set.has(x.e._id):(!INS.f||st(x)===INS.f)).sort((a,b)=>(a.e.status==='Resigned')-(b.e.status==='Resigned')||String(a.e.name).localeCompare(b.e.name));
    const html=`<div class="kpis"><div class="kpi hero"><div class="l">Insured now</div><div class="v">${act.filter(x=>x.i.si==='Insured').length}</div><div class="n">of ${act.length} active employees</div></div><div class="kpi"><div class="l">Not insured</div><div class="v">${act.filter(x=>x.i.si==='Not Insured').length}</div><div class="n">${act.filter(x=>x.i.siReason).length} with a reason</div></div><div class="kpi"><div class="l">Exited insurance</div><div class="v">${all.filter(x=>x.i.si==='Exited Insurance').length}</div></div><div class="kpi"><div class="l">Gov. form undelivered</div><div class="v">${act.filter(x=>x.i.govReceived==='Undelivered').length}</div></div><div class="kpi"><div class="l">Needs action</div><div class="v" style="color:${alerts.length?'var(--crit)':'inherit'}">${alerts.length}</div></div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Social insurance</th><th>Insured job title</th><th>Insured from</th><th>Exit</th><th>Gov. insurance</th><th>Medical</th></tr></thead><tbody>
    ${rows.map(({e,i})=>{const al=alerts.find(a=>a.x.e._id===e._id);return `<tr class="click" data-id="${esc(e._id)}"><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.code)} · ${esc(e.title||'')}${e.status==='Resigned'?' · resigned':''}</div>${al?`<div class="small" style="color:var(--crit)">${esc(al.t)}</div>`:''}</td><td>${esc(e.branch||'')}</td><td>${i.si?chip(i.si,i.si==='Insured'?'good':i.si==='Not Insured'?'crit':''):'—'}${i.siReason?`<div class="muted small">${esc(i.siReason)}</div>`:''}</td><td dir="auto">${esc(i.siTitle||'')}</td><td>${i.siJoin?fd(i.siJoin):''}</td><td>${i.siExit?fd(i.siExit):''}${i.siExitReason?`<div class="muted small">${esc(i.siExitReason)}</div>`:''}</td><td>${esc(i.gov||'')}${i.govReceived?`<div class="muted small">${esc(i.govReceived)}</div>`:''}</td><td>${esc(i.med||'')}</td></tr>`}).join('')||`<tr><td colspan="8"><div class="empty"><b>No one here</b></div></td></tr>`}</tbody></table></div></div>
    <p class="muted small">From the “Social Insurance” columns of the HR Master. Insurance numbers and insured wages are not kept in the system.</p>`;
    if(keep)$('#iw',w).innerHTML=html;else{w.innerHTML=`<div class="filters"><select id="if">${opt(Object.entries(filt),INS.f)}</select><select id="ib"><option value="">All branches</option>${opt(uniq(list('emps').map(e=>e.branch)),INS.br)}</select><input class="search" id="iq" placeholder="Search name or code" value="${esc(INS.q)}"><button class="btn" id="ix">${ic('dl')}Excel</button></div><div id="iw">${html}</div>`;
      $('#if',w).onchange=e=>{INS.f=e.target.value;draw(true)};$('#ib',w).onchange=e=>{INS.br=e.target.value;draw(true)};let t;$('#iq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{INS.q=e.target.value;draw(true)},200)};
      $('#ix',w).onclick=()=>downloadXLSX('Social Insurance.xlsx',[{name:'Social insurance',rows:rows.map(({e,i})=>({Code:e.code,Name:e.name,Branch:e.branch,Department:e.dept,'Job title':e.title,Status:e.status,'Social insurance':i.si||'','Insured job title':i.siTitle||'','Reason not insured':i.siReason||'','Insured from':i.siJoin||'','Insurance exit':i.siExit||'','Exit reason':i.siExitReason||'','Gov. insurance':i.gov||'','Gov. form':i.govReceived||'','Medical insurance':i.med||''}))}]);}
    $$('#iw tr[data-id]',w).forEach(r=>r.onclick=()=>editIns(S.emps.get(r.dataset.id)));
  };draw();
}
function peMedical(w){
  const act=activeEmps().map(e=>({e,i:insOf(e)}));
  const f={'':'All active','Insured':'Insured','Not Insured':'Not insured','—':'No status'};
  const draw=keep=>{
    const rows=insRows().filter(x=>x.e.status!=='Resigned').filter(x=>!INS.mf||(INS.mf==='—'?!x.i.med:x.i.med===INS.mf)).sort((a,b)=>String(a.e.name).localeCompare(b.e.name));
    const byB=countBy(act.filter(x=>x.i.med==='Insured'),x=>x.e.branch);
    const html=`<div class="kpis"><div class="kpi hero"><div class="l">Medically insured</div><div class="v">${act.filter(x=>x.i.med==='Insured').length}</div><div class="n">${pct(act.filter(x=>x.i.med==='Insured').length,act.length)}% of active employees</div></div><div class="kpi"><div class="l">Not insured</div><div class="v">${act.filter(x=>x.i.med==='Not Insured').length}</div></div><div class="kpi"><div class="l">No status recorded</div><div class="v">${act.filter(x=>!x.i.med).length}</div></div><div class="kpi"><div class="l">Joined in the last 90 days, not insured</div><div class="v">${act.filter(x=>x.e.hireDate&&daysBetween(x.e.hireDate,todayISO())<=90&&x.i.med!=='Insured').length}</div></div></div>
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Insured by branch</h3>${barsHTML(byB)}</div><div class="card pad"><h3>Status</h3>${barsHTML(countBy(act,x=>x.i.med||'No status'))}</div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Hiring date</th><th>Medical insurance</th><th>Class / card</th><th>Insured since</th></tr></thead><tbody>
    ${rows.map(({e,i})=>`<tr class="click" data-id="${esc(e._id)}"><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.code)} · ${esc(e.title||'')}</div></td><td>${esc(e.branch||'')}</td><td>${fd(e.hireDate)}</td><td>${i.med?chip(i.med,i.med==='Insured'?'good':'crit'):'—'}</td><td>${esc(i.medClass||'')}${i.medCard?`<div class="muted small">${esc(i.medCard)}</div>`:''}</td><td>${i.medFrom?fd(i.medFrom):''}</td></tr>`).join('')}</tbody></table></div></div>`;
    if(keep)$('#mw',w).innerHTML=html;else{w.innerHTML=`<div class="filters"><select id="mf">${opt(Object.entries(f),INS.mf||'')}</select><select id="ib"><option value="">All branches</option>${opt(uniq(list('emps').map(e=>e.branch)),INS.br)}</select><input class="search" id="iq" placeholder="Search name or code" value="${esc(INS.q)}"><button class="btn" id="ix">${ic('dl')}Excel</button></div><div id="mw">${html}</div>`;
      $('#mf',w).onchange=e=>{INS.mf=e.target.value;draw(true)};$('#ib',w).onchange=e=>{INS.br=e.target.value;draw(true)};let t;$('#iq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{INS.q=e.target.value;draw(true)},200)};
      $('#ix',w).onclick=()=>downloadXLSX('Medical Insurance.xlsx',[{name:'Medical insurance',rows:rows.map(({e,i})=>({Code:e.code,Name:e.name,Branch:e.branch,Department:e.dept,'Job title':e.title,'Hiring date':e.hireDate,'Medical insurance':i.med||'',Class:i.medClass||'','Card no.':i.medCard||'','Insured since':i.medFrom||'',Notes:i.medNotes||''}))}]);}
    $$('#mw tr[data-id]',w).forEach(r=>r.onclick=()=>editIns(S.emps.get(r.dataset.id),'medical'));
  };draw();
}
function editIns(e,focus){
  const i=insOf(e);
  const m=openModal({title:`Insurance · ${e.name}`,wide:true,body:`<p class="muted small" style="margin-top:0">${esc(e.code)} · ${esc(e.title||'')} · ${esc(e.branch||'')} · hired ${fd(e.hireDate)}${e.status==='Resigned'?` · resigned ${fd(e.resignDate)}`:''}</p>
   <h3 style="font-size:14px">Social insurance</h3><div class="grid g3">${fld('Status',sel('si',[['','—'],'Insured','Not Insured','Exited Insurance'],i.si))}${fld('Insured job title',inp('siTitle',i.siTitle))}${fld('Reason not insured',`<input name="siReason" list="isr" value="${esc(i.siReason||'')}"><datalist id="isr">${['Non Egyptian','Over Age','Insured by another company','Probation'].map(x=>`<option value="${x}">`).join('')}</datalist>`)}
   ${fld('Insured from',inp('siJoin',/^\d{4}-/.test(i.siJoin||'')?i.siJoin:'','date'))}${fld('Insurance exit date',inp('siExit',/^\d{4}-/.test(i.siExit||'')?i.siExit:'','date'))}${fld('Exit reason',inp('siExitReason',i.siExitReason))}
   ${fld('Gov. insurance',sel('gov',[['','—'],'Insured','Not Insured','Uneeded'],i.gov))}${fld('Gov. form',sel('govReceived',[['','—'],'Delivered','Undelivered'],i.govReceived))}</div>
   <h3 style="font-size:14px;margin-top:16px">Medical insurance</h3><div class="grid g3">${fld('Status',sel('med',[['','—'],'Insured','Not Insured'],i.med))}${fld('Class',inp('medClass',i.medClass))}${fld('Card no.',inp('medCard',i.medCard))}${fld('Insured since',inp('medFrom',i.medFrom,'date'))}${fld('Notes',inp('medNotes',i.medNotes))}</div>`,
   foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('check')}Save</button>`});
  if(focus==='medical')setTimeout(()=>$('[name=med]',m).focus(),50);
  $('#ok',m).onclick=async()=>{const f=formData(m);await saveIns(e.code,f);closeModal(m);toast('Insurance saved');log(`Insurance updated: ${e.name}${f.si?' · social '+f.si:''}${f.med?' · medical '+f.med:''}`)};
}
/* Personnel to-dos */
{const _t=todoItems;todoItems=function(){const T=_t();const I=S.insurance.get('main');if(!I)return T;
  list('emps').forEach(e=>{const i=insOf(e);const go=()=>{location.hash='personnel-insurance';setTimeout(()=>editIns(S.emps.get(e._id)),300)};
    if(e.status==='Resigned'&&i.si==='Insured')T.push({key:'insx:'+e._id,role:'Personnel',pri:'med',text:`Exit social insurance — ${e.name}`,sub:`Resigned ${fd(e.resignDate)}`,go});
    else if(e.status!=='Resigned'&&e.hireDate&&daysBetween(e.hireDate,todayISO())<=60&&isEgy(e)&&!i.si)T.push({key:'insn:'+e._id,role:'Personnel',pri:'med',text:`Register social & medical insurance — ${e.name}`,sub:`Joined ${fd(e.hireDate)}`,go})});
  return T.filter(t=>forRole(t.role))}}
