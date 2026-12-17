/* ============ Personnel · Org Chart · OD · Payroll ============ */
const PE={tab:'onboarding',q:'',br:'',dept:'',st:'Active',page:0};
const CHECK=[['contract','Contract signed'],['docs','ID / passport & papers collected'],['social','Social insurance registered'],['medical','Medical insurance'],['payroll','Added to payroll & bank account'],['it','Email, IT & access card'],['induction','Induction / welcome done']];
function vPersonnel(v,sub){
  if(sub)PE.tab=sub;
  const pend=list('cands').filter(c=>c.hire&&!c.hire.receivedAt);
  setTop('Personnel','New-hire hand-overs, employee files, contracts and exits',`<button class="btn pri" id="addEmp">${ic('plus')}Employee</button>`);
  v.innerHTML=`<div class="tabs">${[['onboarding','Hand-overs'],['employees','Employees'],['alerts','Contracts & probation'],['exits','Exit interviews']].map(([k,l])=>`<button data-t="${k}" class="${PE.tab===k?'on':''}">${l}${k==='onboarding'&&pend.length?`<span class="cnt">${pend.length}</span>`:''}</button>`).join('')}</div><div id="pev"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='onboarding'?'personnel':'personnel-'+b.dataset.t);
  $('#addEmp').onclick=()=>editEmp();
  const w=$('#pev');({onboarding:peOnb,employees:peEmps,alerts:peAlerts,exits:peExits})[PE.tab](w);
}
function peOnb(w){
  const pend=list('cands').filter(c=>c.hire&&!c.hire.receivedAt).sort((a,b)=>a.hire.sentAt-b.hire.sentAt);
  const recent=list('cands').filter(c=>c.hire&&c.hire.receivedAt).sort((a,b)=>b.hire.receivedAt-a.hire.receivedAt).slice(0,8);
  w.innerHTML=`${pend.length?`<div class="grid g2">${pend.map(c=>{const ck=c.hire.checklist||{};const done=CHECK.filter(([k])=>ck[k]).length;return `<div class="card pad handoff" data-id="${esc(c._id)}"><div class="row"><div><h3 style="margin:0">${esc(c.name)}</h3><div class="muted small">${esc(c.hire.title)} · ${esc(c.hire.dept||'')} · ${esc(c.hire.country)}</div></div><span class="sp"></span>${chip('Joins '+fd(c.hire.joinDate),'gold')}</div>
    <p class="small muted">Sent by Talent Acquisition ${esc(fdt(c.hire.sentAt))}${candScore(c)!=null?` · interview average ${candScore(c)}%`:''}</p>
    <div class="chk">${CHECK.map(([k,l])=>`<label class="${ck[k]?'done':''}"><input type="checkbox" data-k="${k}" ${ck[k]?'checked':''}>${esc(l)}</label>`).join('')}</div>
    <div class="row" style="margin-top:12px"><span class="muted small">${done} of ${CHECK.length} done</span><span class="sp"></span><button class="btn sm" data-view>Candidate file</button><button class="btn pri" data-rec>${ic('check')}Received — open employee file</button></div></div>`}).join('')}</div>`
    :`<div class="card pad empty"><b>No hand-overs waiting</b>When Talent Acquisition presses “Hire → send to Personnel”, the new hire appears here.</div>`}
    ${recent.length?`<div class="card pad" style="margin-top:16px"><h3>Recently received</h3>${recent.map(c=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(c.name)}</b><span class="muted small">${esc(c.hire.title)}</span><span class="sp"></span><span class="muted small">${esc(fdt(c.hire.receivedAt))}</span>${c.hire.empId?`<button class="btn sm" data-emp="${esc(c.hire.empId)}">Open file</button>`:''}</div>`).join('')}</div>`:''}`;
  $$('.handoff',w).forEach(card=>{const id=card.dataset.id;
    $$('[data-k]',card).forEach(cb=>cb.onchange=async()=>{const c=S.cands.get(id);await patch('candidates',id,{hire:{checklist:{...(c.hire.checklist||{}),[cb.dataset.k]:cb.checked}}})});
    $('[data-view]',card).onclick=()=>openCand(id);$('[data-rec]',card).onclick=()=>receiveHire(id)});
  $$('[data-emp]',w).forEach(b=>b.onclick=()=>openEmp(b.dataset.emp));
}
function receiveHire(cid){
  const c=S.cands.get(cid),h=c.hire;const code=nextCode(h.country);
  const m=openModal({title:`Open employee file · ${c.name}`,body:`<div class="grid g2">${fld('Employee code',inp('code',code))}${fld('Hiring date',inp('hireDate',h.joinDate,'date'))}${fld('Contract type',sel('contractType',['Annuel','CDD','CDI','Part time','Probation'],/egypt/i.test(h.country)?'Annuel':'CDD'))}${fld('Contract end',inp('contractEnd','','date'))}${fld('Gender',sel('gender',['','Male','Female'],''))}${fld('Nationality',inp('nationality',c.nationality))}${fld('Appraisal form (for OD)',sel('formType',Object.entries(FORM_LABEL),suggestForm(h.title)))}${fld('Probation ends',inp('probationEnd',(()=>{const d=pd(h.joinDate);if(!d)return '';d.setMonth(d.getMonth()+3);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`})(),'date'))}</div><p class="small muted">After saving: ${esc(c.name)} is placed on the <b>${esc((S.org.get(h.page)||{}).name||'Org Chart')}</b> chart and OD gets the JD, KPIs and appraisal tasks.</p>`,
    foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('check')}Confirm receipt</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.code){toast('Code is required');return}
    if(list('emps').some(e=>e.code===f.code)){toast('That code is already used');return}
    const btn=$('#ok',m);btn.disabled=true;
    const empId='emp-'+f.code.replace(/[^A-Za-z0-9-]/g,'');
    const emp={code:f.code,name:c.name,branch:h.country,region:h.country==='Egypt'?'Egypt':'Africa',dept:h.dept||c.dept||'',title:h.title,hireDate:f.hireDate,status:'Active',contractType:f.contractType,contractEnd:f.contractEnd||null,probationEnd:f.probationEnd||null,gender:f.gender,nationality:f.nationality,source:'Recruitment',candidateId:cid,
      od:{since:Date.now()},formType:f.formType,jd:{status:'pending'},kpis:{status:'pending'},payroll:{in:'pending'},orgPage:h.page||''};
    try{
      await put('employees',empId,emp);
      await placeOnChart(h.page,h.seat,{name:c.name,title:h.title,empId});
      await patch('candidates',cid,{hire:{receivedAt:Date.now(),receivedBy:S.me.id||null,empId}});
      if(h.vacancyId&&S.vacs.get(h.vacancyId)){const vv=S.vacs.get(h.vacancyId);const filled=(vv.filled||0)+1;await patch('vacancies',h.vacancyId,{filled,status:filled>=(+vv.headcount||1)?'Filled':vv.status})}
      log(`${c.name} joined as ${h.title} (${f.code}) — on the Org Chart, OD notified`,'hire',{kind:'employee',id:empId});
      closeModal(m);toast('Employee file opened · Org Chart updated · OD notified');
    }catch(e){btn.disabled=false}
  };
}
async function placeOnChart(pageId,seat,{name,title,empId}){
  const p=S.org.get(pageId);if(!p||!seat)return;
  const nodes=p.nodes.map(n=>({...n}));const [mode,nid]=seat.split(':');
  if(mode==='fill'){const n=nodes.find(x=>x.id===nid);if(n){n.kind='person';n.name=name;n.title=title||n.title;n.empId=empId;n.isNew=Date.now();n.plannedFor=''}}
  else nodes.push({id:'n'+Date.now().toString(36),name,title,kind:'person',parent:nid,empId,isNew:Date.now()});
  await put('org',pageId,{...p,nodes});
}
function empFilt(){const q=norm(PE.q);return list('emps').filter(e=>(!PE.br||e.branch===PE.br)&&(!PE.dept||e.dept===PE.dept)&&(PE.st==='All'||(PE.st==='Active'?e.status!=='Resigned':e.status==='Resigned'))&&(!q||norm(`${e.name} ${e.code} ${e.title}`).includes(q)))}
function peEmps(w){
  const draw=keep=>{
    const es=empFilt().sort((a,b)=>String(a.branch).localeCompare(String(b.branch))||String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
    const P=50,pg=Math.min(PE.page,Math.max(0,Math.ceil(es.length/P)-1));
    const html=`<div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Code</th><th>Name</th><th>Job title</th><th>Department</th><th>Branch</th><th>Hired</th><th>Status</th></tr></thead><tbody>${es.slice(pg*P,pg*P+P).map(e=>`<tr class="click" data-id="${esc(e._id)}"><td>${esc(e.code)}</td><td><span class="nm">${esc(e.name)}</span>${e.od&&!e.od.completedAt?' '+chip('New','gold'):''}</td><td>${esc(e.title)}</td><td>${esc(e.dept)}</td><td>${esc(e.branch)}</td><td>${fd(e.hireDate)}</td><td>${e.status==='Resigned'?chip('Resigned','crit'):chip('Active','good')}</td></tr>`).join('')||`<tr><td colspan="7"><div class="empty"><b>No employees match</b></div></td></tr>`}</tbody></table></div><div class="pager">${es.length} employees · page ${pg+1} of ${Math.max(1,Math.ceil(es.length/P))}<button class="btn sm" id="pp" ${pg?'':'disabled'}>Previous</button><button class="btn sm" id="pn" ${(pg+1)*P<es.length?'':'disabled'}>Next</button><button class="btn sm" id="xl">${ic('dl')}Excel</button></div></div>`;
    if(keep)$('#ewrap',w).innerHTML=html;else{
      const es0=list('emps');
      w.innerHTML=`<div class="filters"><input class="search" id="fq" placeholder="Search name, code or title" value="${esc(PE.q)}"><select id="fbr"><option value="">All branches</option>${opt(uniq(es0.map(e=>e.branch)),PE.br)}</select><select id="fdp"><option value="">All departments</option>${opt(uniq(es0.map(e=>e.dept)),PE.dept)}</select><select id="fst">${opt(['Active','Resigned','All'],PE.st)}</select></div><div id="ewrap">${html}</div>`;
      let t;$('#fq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{PE.q=e.target.value;PE.page=0;draw(true)},200)};
      $('#fbr',w).onchange=e=>{PE.br=e.target.value;PE.page=0;draw(true)};$('#fdp',w).onchange=e=>{PE.dept=e.target.value;PE.page=0;draw(true)};$('#fst',w).onchange=e=>{PE.st=e.target.value;PE.page=0;draw(true)};
    }
    $$('tr.click',w).forEach(r=>r.onclick=()=>openEmp(r.dataset.id));
    $('#pp',w).onclick=()=>{PE.page=pg-1;draw(true)};$('#pn',w).onclick=()=>{PE.page=pg+1;draw(true)};
    $('#xl',w).onclick=()=>downloadXLSX('Employees.xlsx',[{name:'Employees',rows:es.map(empRow)}]);
  };draw();
}
const empRow=e=>({Code:e.code,Name:e.name,'Job title':e.title,Department:e.dept,Branch:e.branch,Region:e.region,'Hiring date':e.hireDate||'','Years of service':e.hireDate?Math.round(yrs(e.hireDate)*10)/10:'',Status:e.status,'Contract type':e.contractType||'','Contract end':e.contractEnd||'',Gender:e.gender||'',Nationality:e.nationality||'',Education:e.education||'','Resignation date':e.resignDate||'','Resignation reason':e.resignReason||''});
function findOnChart(e){for(const p of list('org')){if(p.group==='Proposals & old')continue;const n=p.nodes.find(n=>n.empId===e._id)||p.nodes.find(n=>n.kind==='person'&&n.name&&nameMatch(n.name,e.name));if(n)return {p,n}}return null}
function nameMatch(a,b){const x=norm(a).split(' '),y=norm(b).split(' ');if(x.length<2||y.length<2)return norm(a)===norm(b);return x[0]===y[0]&&x[1]===y[1]}
function openEmp(id){
  openDrawer(d=>{
    const e=S.emps.get(id);if(!e){closeDrawer();return}
    const oc=findOnChart(e);const boss=oc&&oc.n.parent&&oc.p.nodes.find(n=>n.id===oc.n.parent);
    const aps=list('apprs').filter(a=>a.empId===id).sort((a,b)=>String(b.cycle).localeCompare(String(a.cycle)));
    const trs=list('trains').filter(t=>(t.attendees||[]).includes(id));
    const docs=list('docs').filter(x=>x.link&&x.link.kind==='employee'&&x.link.id===id);
    const st=x=>x&&x.status==='done'?chip('Delivered','good'):chip('Pending','warn');
    d.innerHTML=`<div class="dh"><div style="flex:1"><h2>${esc(e.name)}</h2><div class="muted">${esc(e.title)} · ${esc(e.dept)} · ${esc(e.branch)}</div><div class="row" style="margin-top:8px;gap:6px">${chip(e.code,'teal')}${e.status==='Resigned'?chip('Resigned','crit'):chip('Active','good')}${e.od&&!e.od.completedAt?chip('New joiner','gold'):''}</div></div><button class="x" onclick="closeDrawer()" aria-label="Close">×</button></div>
    <div class="db">
      <div class="sec"><h4>Profile<span class="sp"></span><button class="btn sm" id="ed">${ic('edit')}Edit</button></h4><div class="kv">${[['Hiring date',fd(e.hireDate)],['Years of service',e.hireDate?(Math.round(yrs(e.hireDate)*10)/10)+' yrs':''],['Contract',`${e.contractType||'—'}${e.contractEnd?' · ends '+fd(e.contractEnd):''}`],['Probation ends',e.probationEnd&&fd(e.probationEnd)],['Gender',e.gender],['Nationality',e.nationality],['Education',e.education],['Age',e.birthDate?Math.floor(yrs(e.birthDate)):''],['Reports to',boss?(boss.name||boss.title):''],['Org chart',oc?oc.p.name:'Not placed']].map(([k,x])=>`<dl><dt>${k}</dt><dd>${esc(x||'—')}</dd></dl>`).join('')}</div>${e.status==='Resigned'?`<p class="small" style="margin-top:10px"><b>Left:</b> ${fd(e.resignDate)} — ${esc(e.resignReason||'')}</p>`:''}</div>
      <div class="sec"><h4>OD</h4><div class="kv"><dl><dt>Job description</dt><dd>${st(e.jd)}</dd></dl><dl><dt>KPIs</dt><dd>${st(e.kpis)}</dd></dl><dl><dt>Appraisal form</dt><dd>${esc(FORM_LABEL[e.formType]||'Not set')}</dd></dl></div></div>
      <div class="sec"><h4>Appraisals</h4>${aps.map(a=>{const s=apprSummary(a);return `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(a.cycle)}</b><span class="muted small">${esc(FORM_LABEL[a.form]||'')}</span><span class="sp"></span>${s.main!=null?`<span class="score">${s.main}%</span>`:''}${s.band?chip(s.band[0],s.band[1]):chip(s.status)}<button class="btn sm" data-ap="${esc(a._id)}">Open</button></div>`}).join('')||'<span class="muted small">No appraisals yet</span>'}</div>
      <div class="sec"><h4>Training</h4>${trs.map(t=>`<div class="row" style="padding:4px 0"><span>${esc(t.title)}</span><span class="sp"></span><span class="muted small">${fd(t.date)} · ${t.hours||0} h</span></div>`).join('')||'<span class="muted small">No training records</span>'}</div>
      <div class="sec"><h4>Files<span class="sp"></span><button class="btn sm" id="up">${ic('up')}Upload</button></h4>${docsList(docs)}</div>
    </div>
    <div class="df">${e.status!=='Resigned'?`<button class="btn" id="rs">Record resignation</button>`:''}<button class="btn" id="exf">Exit interview form</button><span style="flex:1"></span><button class="btn" id="rp">${ic('pdf')}Employee report</button></div>`;
    $('#ed',d).onclick=()=>editEmp(id);$('#up',d).onclick=()=>uploadDialog({kind:'employee',id,label:e.name});
    $('#rp',d).onclick=()=>openReport('employee',{id});
    $$('[data-ap]',d).forEach(b=>b.onclick=()=>openAppraisal(b.dataset.ap));
    const r=$('#rs',d);if(r)r.onclick=()=>resignDialog(id);$('#exf',d).onclick=()=>exitFormFor(e);
  });
}
function editEmp(id){
  const e=id?S.emps.get(id):{status:'Active',branch:'Egypt'};
  const m=openModal({title:id?'Edit employee':'New employee',body:`<div class="grid g2">${fld('Full name',inp('name',e.name,'text','required'))}${fld('Branch',sel('branch',['Egypt','Niger','Burkina','Mali'],e.branch))}${fld('Employee code',inp('code',e.code||nextCode(e.branch)))}${fld('Job title',inp('title',e.title))}${fld('Department',`<input name="dept" list="dpl" value="${esc(e.dept||'')}"><datalist id="dpl">${uniq(list('emps').map(x=>x.dept)).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}${fld('Hiring date',inp('hireDate',e.hireDate,'date'))}${fld('Contract type',inp('contractType',e.contractType))}${fld('Contract end',inp('contractEnd',e.contractEnd,'date'))}${fld('Probation ends',inp('probationEnd',e.probationEnd,'date'))}${fld('Date of birth',inp('birthDate',e.birthDate,'date'))}${fld('Gender',sel('gender',['','Male','Female'],e.gender))}${fld('Nationality',inp('nationality',e.nationality))}${fld('Education',inp('education',e.education))}${fld('Appraisal form',sel('formType',[['','—'],...Object.entries(FORM_LABEL)],e.formType||''))}</div>`,
    foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  if(!id)$('[name=branch]',m).onchange=ev=>{$('[name=code]',m).value=nextCode(ev.target.value)};
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name||!f.code){toast('Name and code are required');return}
    if(!id&&list('emps').some(x=>x.code===f.code)){toast('That code is already used');return}
    f.region=f.branch==='Egypt'?'Egypt':'Africa';
    const nid=id||('emp-'+f.code.replace(/[^A-Za-z0-9-]/g,''));await put('employees',nid,{...e,...f,source:e.source||'System'});closeModal(m);toast('Saved');if(!id){log(`Employee added: ${f.name}`);openEmp(nid)}else refreshDrawer()};
}
function resignDialog(id){
  const e=S.emps.get(id);
  const m=openModal({title:`Resignation · ${e.name}`,body:`<div class="grid g2">${fld('Last working day',inp('resignDate',todayISO(),'date'))}${fld('Reason',`<input name="resignReason" list="rrl"><datalist id="rrl">${['Resignation','Another job offer','End of contract','Did not pass probation','Family reasons','Relocation','Termination','Study'].map(x=>`<option value="${x}">`).join('')}</datalist>`)}</div><p class="small muted">Their seat on the Org Chart becomes VACANT and Payroll is told to remove them.</p>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn red" id="ok">Record resignation</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);await patch('employees',id,{status:'Resigned',...f,payroll:{out:'pending'}});
    const oc=findOnChart(e);if(oc){const nodes=oc.p.nodes.map(n=>n.id===oc.n.id?{...n,kind:'vacant',name:'',empId:null,isNew:null,fill:/^#f[ef]f[ef]f[ef]$/i.test(n.fill||'#ffffff')?'#d8d8d8':n.fill}:n);await put('org',oc.p._id,{...oc.p,nodes})}
    log(`${e.name} left — seat set to vacant, Payroll notified`);closeModal(m);toast('Resignation recorded');refreshDrawer()};
}
function peAlerts(w){
  const now=todayISO();const a=activeEmps();
  const sets=[['Contracts expired',a.filter(e=>e.contractEnd&&e.contractEnd<now),'crit',e=>fd(e.contractEnd)],['Contracts ending within 60 days',a.filter(e=>e.contractEnd&&e.contractEnd>=now&&daysBetween(now,e.contractEnd)<=60),'warn',e=>fd(e.contractEnd)+` · ${daysBetween(now,e.contractEnd)} days`],['Probation ending within 30 days',a.filter(e=>e.probationEnd&&e.probationEnd>=now&&daysBetween(now,e.probationEnd)<=30),'gold',e=>fd(e.probationEnd)],['Reaching 60 within a year',a.filter(e=>e.birthDate&&yrs(e.birthDate)>=59&&yrs(e.birthDate)<60),'teal',e=>'Born '+fd(e.birthDate)]];
  w.innerHTML=`<div class="kpis">${sets.map(([t,l,c])=>`<div class="kpi"><div class="l">${t}</div><div class="v" style="color:var(--${c==='crit'?'crit':c==='warn'?'serious':c==='gold'?'gold':'teal'})">${l.length}</div></div>`).join('')}</div>
  <div class="grid g2">${sets.map(([t,l,c,f])=>`<div class="card pad"><h3>${t}<span class="sp"></span>${chip(l.length,c)}</h3>${l.slice(0,40).map(e=>`<div class="row click" data-id="${esc(e._id)}" style="padding:7px 0;border-bottom:1px solid var(--line);cursor:pointer"><span><b>${esc(e.name)}</b><br><span class="muted small">${esc(e.title)} · ${esc(e.branch)}</span></span><span class="sp"></span><span class="small">${esc(f(e))}</span></div>`).join('')||'<span class="muted small">None</span>'}${l.length>40?`<p class="muted small">+${l.length-40} more in the Alerts report</p>`:''}</div>`).join('')}</div>`;
  $$('[data-id]',w).forEach(r=>r.onclick=()=>openEmp(r.dataset.id));
}
const EXIT_DIMS=['Company & Management','Pay & Benefits','Job & Career','Work Climate','Training & Development','HR Policy','Direct Manager','Department Head'];
function peExits(w){
  const ex=list('exits').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const avg=EXIT_DIMS.map(d=>{const v=ex.map(x=>x.scores&&x.scores[d]).filter(n=>typeof n==='number');return [d,v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:0]});
  w.innerHTML=`<div class="row" style="margin-bottom:12px"><span class="muted small">${ex.length} exit interviews · scores 1 (poor) to 5 (excellent)</span><span class="sp"></span><button class="btn" id="ae">${ic('plus')}Exit interview</button><button class="btn" id="rp">${ic('pdf')}Report</button></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Average score by area</h3>${barsHTML(avg,{max:5,fmt:v=>v.toFixed(1)})}</div><div class="card pad"><h3>Why people left</h3>${barsHTML(countBy(ex,x=>x.reason).slice(0,10))}</div></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Name</th><th>Job</th><th>Branch</th><th>Date</th><th>Reason</th><th>Avg</th></tr></thead><tbody>${ex.map(x=>{const v=Object.values(x.scores||{});return `<tr class="click" data-id="${esc(x._id)}"><td class="nm">${esc(x.name)}</td><td>${esc(x.title)}</td><td>${esc(x.branch)}</td><td>${fd(x.date)}</td><td>${esc(x.reason)}</td><td>${v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'—'}</td></tr>`}).join('')}</tbody></table></div></div>`;
  $$('tr.click',w).forEach(r=>r.onclick=()=>editExit(r.dataset.id));$('#ae',w).onclick=()=>editExit();$('#rp',w).onclick=()=>openReport('exits');
}
function editExit(id){
  const x=id?S.exits.get(id):{scores:{},date:todayISO()};
  const m=openModal({title:id?x.name:'New exit interview',wide:true,body:`<div class="grid g3">${fld('Name',inp('name',x.name))}${fld('Job title',inp('title',x.title))}${fld('Branch',inp('branch',x.branch))}${fld('Department',inp('dept',x.dept))}${fld('Date',inp('date',x.date,'date'))}${fld('Reason',inp('reason',x.reason))}</div>
  <div class="grid g4" style="margin-top:14px">${EXIT_DIMS.map(d=>fld(d,sel('s_'+d,[['','—'],1,2,3,4,5],x.scores&&x.scores[d]))).join('')}</div>
  <div class="grid g2" style="margin-top:14px">${[['whyLeave','Why they left'],['liked','What they liked most'],['disliked','What they liked least'],['suggestions','Suggestions'],['hrView','HR view']].map(([k,l])=>fld(l,`<textarea name="${k}">${esc(x[k]||'')}</textarea>`)).join('')}</div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);const scores={};EXIT_DIMS.forEach(d=>{if(f['s_'+d])scores[d]=+f['s_'+d];delete f['s_'+d]});await put('exits',id||null,{...x,...f,scores});closeModal(m);toast('Saved')};
}

/* ---------------- ORG CHART ---------------- */
const OG={page:null,zoom:1,edit:false};
function vOrg(v){
  const pages=list('org').sort((a,b)=>a.order-b.order);
  if(!OG.page||!S.org.get(OG.page))OG.page=(pages.find(p=>p.name==='COO Structure')||pages[0]||{})._id;
  const p=S.org.get(OG.page);
  const cur=list('org').filter(x=>x.group!=='Proposals & old');const allN=cur.flatMap(x=>x.nodes);
  setTop('Org Chart','Live structure — new hires appear here as soon as Personnel receives them',`<button class="btn ${OG.edit?'pri':''}" id="edt">${ic('edit')}${OG.edit?'Done editing':'Edit chart'}</button><button class="btn" id="opdf">${ic('pdf')}PDF</button>`);
  const groups=['Egypt HQ','Africa','Proposals & old'];
  v.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Positions on current charts</div><div class="v">${allN.filter(n=>n.kind!=='group').length}</div></div><div class="kpi"><div class="l">Filled</div><div class="v">${allN.filter(n=>n.kind==='person').length}</div></div><div class="kpi"><div class="l">Vacant</div><div class="v" style="color:var(--red)">${allN.filter(n=>n.kind==='vacant').length}</div></div><div class="kpi"><div class="l">Planned</div><div class="v" style="color:var(--gold)">${allN.filter(n=>n.kind==='planned').length}</div></div><div class="kpi"><div class="l">New via the system</div><div class="v">${allN.filter(n=>n.isNew).length}</div></div></div>
  <div class="orgwrap"><div class="card pad orgnav">${groups.map(g=>`<div class="g">${g}</div>${pages.filter(x=>x.group===g).map(x=>`<button data-p="${esc(x._id)}" class="${x._id===OG.page?'on':''}">${esc(x.name)}${x.nodes.filter(n=>n.kind==='vacant').length?`<span class="v">${x.nodes.filter(n=>n.kind==='vacant').length}</span>`:''}</button>`).join('')}`).join('')}${OG.edit?`<button id="np" style="margin-top:8px;color:var(--teal)">${ic('plus','width="16"')} New chart page</button>`:''}</div>
  <div><div class="row" style="margin-bottom:10px"><h3 style="font-size:17px">${esc(p?p.name:'')}</h3>${p&&p.group==='Proposals & old'?chip('Proposal / old','gold'):''}<span class="sp"></span><span class="legend"><span><i class="dot" style="background:var(--teal)"></i>Filled</span><span><i class="dot" style="background:var(--red)"></i>Vacant</span><span><i class="dot" style="background:var(--gold)"></i>Planned</span></span><button class="btn sm" id="zo" aria-label="Zoom out">${ic('zout')}</button><button class="btn sm" id="zi" aria-label="Zoom in">${ic('zin')}</button></div>
  <div class="orgview" id="ov"><div class="otree" id="otree" style="transform:scale(${OG.zoom})">${p?orgTree(p):''}</div></div>${OG.edit?`<p class="muted small">Editing: click any box to rename, move, mark vacant, add a position under it, or remove it.</p>`:`<p class="muted small">Click a person to open their file, or a vacant seat to start hiring.</p>`}</div></div>`;
  $$('[data-p]',v).forEach(b=>b.onclick=()=>{OG.page=b.dataset.p;vOrg(v)});
  $('#edt').onclick=()=>{OG.edit=!OG.edit;vOrg(v)};
  $('#zi',v).onclick=()=>{OG.zoom=Math.min(1.6,OG.zoom+.1);$('#otree').style.transform=`scale(${OG.zoom})`};
  $('#zo',v).onclick=()=>{OG.zoom=Math.max(.4,OG.zoom-.1);$('#otree').style.transform=`scale(${OG.zoom})`};
  $('#opdf').onclick=()=>orgPDF(p);
  const np=$('#np',v);if(np)np.onclick=()=>newOrgPage();
  $$('.on-node',v).forEach(el=>el.onclick=()=>nodeClick(p,el.dataset.n));
}
function orgTree(p){
  const kids=new Map;p.nodes.forEach(n=>{const k=n.parent||'_root';if(!kids.has(k))kids.set(k,[]);kids.get(k).push(n)});
  const ids=new Set(p.nodes.map(n=>n.id));const roots=p.nodes.filter(n=>!n.parent||!ids.has(n.parent));
  const box=n=>`<div class="on-node ${n.kind}" data-n="${esc(n.id)}">${n.isNew&&Date.now()-n.isNew<90*864e5?'<span class="new">NEW</span>':''}${n.count?`<span class="ct">${n.count}</span>`:''}<div class="a">${n.kind==='vacant'?'VACANT':n.kind==='planned'?esc(n.plannedFor||'Planned'):esc(n.name||n.title)}</div>${n.name||n.kind!=='group'?`<div class="b">${esc(n.kind==='group'?'':n.title)}</div>`:''}</div>`;
  const rec=(n,depth)=>{const ch=kids.get(n.id)||[];if(depth>30)return `<li>${box(n)}</li>`;
    if(!ch.length)return `<li>${box(n)}</li>`;
    const leaves=ch.every(c=>!(kids.get(c.id)||[]).length);
    if(leaves&&ch.length>(depth===0?8:3))return `<li>${box(n)}<div class="leaflist">${ch.map(box).join('')}</div></li>`;
    return `<li>${box(n)}<ul>${ch.map(c=>rec(c,depth+1)).join('')}</ul></li>`};
  return `<ul>${roots.map(r=>rec(r,0)).join('')}</ul>`;
}
function nodeClick(p,nid){
  const n=p.nodes.find(x=>x.id===nid);if(!n)return;
  if(OG.edit)return editNode(p,n);
  if(n.kind==='person'){const e=(n.empId&&S.emps.get(n.empId))||list('emps').find(e=>e.status!=='Resigned'&&nameMatch(e.name,n.name));if(e)openEmp(e._id);else toast(`${n.name} — no matching employee file found`);return}
  if(n.kind==='vacant'||n.kind==='planned'){
    const v=list('vacs').find(x=>x.seat===p.name+'|'+n.id);
    if(v)editVac(v._id);else{const country=/niger/i.test(p.name)?'Niger':/burkina/i.test(p.name)?'Burkina':/mali/i.test(p.name)?'Mali':'Egypt';editVac(null,{position:n.title,dept:p.name,country,headcount:n.count||1,status:n.kind==='planned'?'Planned':'Open',seat:p.name+'|'+n.id,source:'Org Chart'})}
  }
}
function editNode(p,n){
  const others=p.nodes.filter(x=>x.id!==n.id);
  const m=openModal({title:'Edit position',body:`<div class="grid g2">${fld('Status',sel('kind',[['person','Filled'],['vacant','Vacant'],['planned','Planned'],['group','Group / label']],n.kind))}${fld('Name',inp('name',n.name))}${fld('Job title',inp('title',n.title))}${fld('Planned for (e.g. 2027)',inp('plannedFor',n.plannedFor))}${fld('Headcount on the box',inp('count',n.count,'number','min="0"'))}${fld('Reports to',`<select name="parent"><option value="">— top of chart —</option>${opt(others.map(x=>[x.id,`${x.name||(x.kind==='vacant'?'VACANT':'')} — ${x.title}`]),n.parent)}</select>`)}</div>`,
  foot:`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Remove</button><button class="btn" id="add">${ic('plus')}Add position under</button><button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const save=async nodes=>{await put('org',p._id,{...p,nodes});closeModal(m);toast('Chart updated')};
  $('#ok',m).onclick=()=>{const f=formData(m);if(f.kind!=='person')f.name=f.kind==='group'?f.name:'';save(p.nodes.map(x=>x.id===n.id?{...x,...f,count:f.count||null,parent:f.parent||null}:x))};
  $('#add',m).onclick=()=>save([...p.nodes,{id:'n'+Date.now().toString(36),name:'',title:'New position',kind:'vacant',parent:n.id}]);
  $('#rm',m).onclick=async()=>{const kids=p.nodes.filter(x=>x.parent===n.id).length;if(await confirmBox('Remove position',`Remove <b>${esc(n.name||n.title)}</b>?${kids?` Its ${kids} direct report(s) will move up one level.`:''}`,'Remove',true))save(p.nodes.filter(x=>x.id!==n.id).map(x=>x.parent===n.id?{...x,parent:n.parent}:x))};
}
function newOrgPage(){
  const m=openModal({title:'New chart page',body:`<div class="grid g2">${fld('Page name',inp('name',''))}${fld('Group',sel('group',['Egypt HQ','Africa','Proposals & old'],'Egypt HQ'))}${fld('Top position title',inp('title','Head of Department'))}${fld('Top position name',inp('pname',''))}</div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Create</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name)return;const id='org-'+f.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString(36);await put('org',id,{name:f.name,group:f.group,order:Math.max(0,...list('org').map(x=>x.order||0))+1,nodes:[{id:'n1',name:f.pname,title:f.title,kind:f.pname?'person':'vacant',parent:null}]});OG.page=id;closeModal(m)};
}
async function orgPDF(p){
  if(!p)return;toast('Preparing PDF…');
  try{await Promise.all([lib('h2c'),lib('jspdf')])}catch(e){toast('PDF library could not load');return}
  const wrap=document.createElement('div');wrap.style.cssText='position:fixed;left:-20000px;top:0;background:#fff;padding:30px;color:#14212a;color-scheme:light';
  wrap.setAttribute('data-theme','light');
  wrap.innerHTML=`<div style="display:flex;align-items:center;gap:16px;border-bottom:3px solid #007380;padding-bottom:10px;margin-bottom:18px"><img src="${await getLogo()}" style="height:50px"><div style="flex:1;text-align:right"><div style="font:600 20px Poppins;color:#007380">${esc(p.name)} — Organization Chart</div><div style="font-size:12px;color:#5b6870">Adamco Fighters · ${fd(todayISO())}</div></div></div><div class="otree" style="transform:none">${orgTree(p)}</div>`;
  document.documentElement.appendChild(wrap);
  try{const c=await html2canvas(wrap,{scale:2,backgroundColor:'#fff'});const {jsPDF}=window.jspdf;const land=c.width>c.height;const pdf=new jsPDF({unit:'pt',format:'a4',orientation:land?'landscape':'portrait'});const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();const r=Math.min((pw-40)/c.width,(ph-40)/c.height);pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',(pw-c.width*r)/2,20,c.width*r,c.height*r);await saveFile(`Org Chart - ${p.name.replace(/[^A-Za-z0-9 .-]/g,'')}.pdf`,pdf.output('blob'))}catch(e){console.error(e);toast('PDF could not be created')}finally{wrap.remove()}
}

/* ---------------- OD ---------------- */
const ODS={tab:'joiners',q:'',dept:''};
function vOD(v,sub){
  if(sub)ODS.tab=sub;
  const nj=list('emps').filter(e=>e.od&&!e.od.completedAt&&e.status!=='Resigned');
  setTop('Organization Development','Job descriptions, KPIs and appraisal forms for every employee');
  v.innerHTML=`<div class="tabs">${[['joiners','New joiners'],['coverage','Coverage — all employees']].map(([k,l])=>`<button data-t="${k}" class="${ODS.tab===k?'on':''}">${l}${k==='joiners'&&nj.length?`<span class="cnt">${nj.length}</span>`:''}</button>`).join('')}</div><div id="odv"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='joiners'?'od':'od-coverage');
  const w=$('#odv');ODS.tab==='joiners'?odJoiners(w,nj):odCoverage(w);
}
function odJoiners(w,nj){
  w.innerHTML=nj.length?`<div class="grid g2">${nj.map(e=>{const ap=S.apprs.get(apprId(e._id,S.settings.cycle));const items=[['jd','Job description',e.jd],['kpis','KPIs',e.kpis]];
    return `<div class="card pad handoff od" data-id="${esc(e._id)}"><div class="row"><div><h3 style="margin:0">${esc(e.name)}</h3><div class="muted small">${esc(e.title)} · ${esc(e.dept)} · ${esc(e.branch)}</div></div><span class="sp"></span>${chip('Joined '+fd(e.hireDate),'gold')}</div>
    <div class="chk" style="margin-top:12px">${items.map(([k,l,x])=>`<div class="row ${x&&x.status==='done'?'':''}" style="border:1px solid var(--line);border-radius:10px;padding:8px 10px;${x&&x.status==='done'?'background:var(--good-bg);border-color:transparent':''}"><b style="font-size:13.5px">${l}</b>${x&&x.docName?`<span class="muted small">${esc(x.docName)}</span>`:''}<span class="sp"></span>${x&&x.status==='done'?chip('Delivered '+fd(x.date),'good'):`<button class="btn sm" data-up="${k}">${ic('up')}Attach</button><button class="btn sm pri" data-done="${k}">${ic('check')}Delivered</button>`}</div>`).join('')}
    <div class="row" style="border:1px solid var(--line);border-radius:10px;padding:8px 10px;${ap?'background:var(--good-bg);border-color:transparent':''}"><b style="font-size:13.5px">Appraisal form</b><span class="sp"></span>${ap?chip(FORM_LABEL[ap.form]+' · '+ap.cycle,'good'):`<select data-form style="width:auto;min-height:34px;padding:4px 8px;font-size:13px">${opt(Object.entries(FORM_LABEL),e.formType||suggestForm(e.title))}</select><button class="btn sm pri" data-assign>Assign</button>`}</div></div></div>`}).join('')}</div>`
  :`<div class="card pad empty"><b>All new joiners are covered</b>When Personnel receives a new hire, they appear here for JD, KPIs and appraisal form.</div>`;
  $$('[data-id]',w).forEach(card=>{const id=card.dataset.id;
    $$('[data-done]',card).forEach(b=>b.onclick=async()=>{const k=b.dataset.done;const e=S.emps.get(id);await patch('employees',id,{[k]:{...(e[k]||{}),status:'done',date:todayISO()}});await odCheck(id);toast(`${k==='jd'?'JD':'KPIs'} delivered`)});
    $$('[data-up]',card).forEach(b=>b.onclick=()=>{const k=b.dataset.up;const e=S.emps.get(id);uploadDialog({kind:'employee',id,label:e.name,tag:k==='jd'?'Job description':'KPIs',onDone:async doc=>{await patch('employees',id,{[k]:{status:'done',date:todayISO(),docId:doc.id,docName:doc.name}});await odCheck(id)}})});
    const a=$('[data-assign]',card);if(a)a.onclick=async()=>{const form=$('[data-form]',card).value;await assignAppraisal(id,form);await odCheck(id,true)};
  });
}
async function assignAppraisal(empId,form,cycle=S.settings.cycle){
  const e=S.emps.get(empId);const aid=apprId(empId,cycle);
  if(S.apprs.get(aid))return;
  await patch('employees',empId,{formType:form});
  await put('appraisals',aid,{empId,cycle,form,status:'Assigned',kpis:{},comp:{},roleComp:[{name:'',indicator:'',rating:null},{name:'',indicator:'',rating:null}],comments:{},assignedAt:Date.now()});
  toast(`${FORM_LABEL[form]} form assigned to ${e.name}`);
}
async function odCheck(id,assigned=false){await new Promise(r=>setTimeout(r,250));const e=S.emps.get(id);if(!e||!e.od||e.od.completedAt)return;const ap=assigned||S.apprs.get(apprId(id,S.settings.cycle));if(e.jd&&e.jd.status==='done'&&e.kpis&&e.kpis.status==='done'&&ap){await patch('employees',id,{od:{completedAt:Date.now()}});log(`OD hand-over complete for ${e.name}: JD, KPIs and appraisal form`,'od')}}
function odCoverage(w){
  const es=activeEmps();const jd=es.filter(e=>e.jd&&e.jd.status==='done').length,kp=es.filter(e=>e.kpis&&e.kpis.status==='done').length,ft=es.filter(e=>e.formType).length;
  const draw=()=>{const q=norm(ODS.q);const rows=es.filter(e=>(!ODS.dept||e.dept===ODS.dept)&&(!q||norm(e.name+' '+e.title).includes(q))).sort((a,b)=>String(a.dept).localeCompare(String(b.dept)));
    $('#cov',w).innerHTML=`<div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Department</th><th>JD</th><th>KPIs</th><th>Appraisal form</th></tr></thead><tbody>${rows.slice(0,400).map(e=>`<tr data-id="${esc(e._id)}"><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.title)} · ${esc(e.branch)}</div></td><td>${esc(e.dept)}</td><td><button class="btn sm ${e.jd&&e.jd.status==='done'?'':'ghost'}" data-t="jd">${e.jd&&e.jd.status==='done'?'✓ Delivered':'Mark delivered'}</button></td><td><button class="btn sm ${e.kpis&&e.kpis.status==='done'?'':'ghost'}" data-t="kpis">${e.kpis&&e.kpis.status==='done'?'✓ Set':'Mark set'}</button></td><td><select data-f style="min-height:34px;padding:4px 8px;font-size:13px">${opt([['','—'],...Object.entries(FORM_LABEL)],e.formType||'')}</select></td></tr>`).join('')}</tbody></table></div></div>`;
    $$('#cov tr[data-id]',w).forEach(r=>{const id=r.dataset.id;$$('[data-t]',r).forEach(b=>b.onclick=async()=>{const e=S.emps.get(id),k=b.dataset.t;const on=e[k]&&e[k].status==='done';await patch('employees',id,{[k]:{...(e[k]||{}),status:on?'pending':'done',date:on?null:todayISO()}})});$('[data-f]',r).onchange=async ev=>{await patch('employees',id,{formType:ev.target.value})}})};
  w.innerHTML=`<div class="kpis"><div class="kpi"><div class="l">Job descriptions delivered</div><div class="v">${pct(jd,es.length)}%</div><div class="n">${jd} of ${es.length}</div></div><div class="kpi"><div class="l">KPIs set</div><div class="v">${pct(kp,es.length)}%</div><div class="n">${kp} of ${es.length}</div></div><div class="kpi"><div class="l">Appraisal form chosen</div><div class="v">${pct(ft,es.length)}%</div><div class="n">${ft} of ${es.length}</div></div></div>
  <div class="filters"><input class="search" id="q" placeholder="Search employee" value="${esc(ODS.q)}"><select id="dp"><option value="">All departments</option>${opt(uniq(es.map(e=>e.dept)),ODS.dept)}</select><span class="sp" style="flex:1"></span><button class="btn" id="auto">Suggest forms by job title</button><button class="btn" id="rp">${ic('pdf')}Report</button></div><div id="cov"></div>`;
  let t;$('#q',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{ODS.q=e.target.value;draw()},200)};$('#dp',w).onchange=e=>{ODS.dept=e.target.value;draw()};
  $('#rp',w).onclick=()=>openReport('od');
  $('#auto',w).onclick=async()=>{const todo=es.filter(e=>!e.formType);if(!todo.length){toast('Every employee already has a form');return}if(!await confirmBox('Suggest appraisal forms',`Set a form for <b>${todo.length}</b> employees from their job title (drivers & security → Blue Collar, Section Heads → Supervisor, Managers → Middle, Heads/Chiefs → Top, others → Individual Contributor)? You can change any of them after.`))return;let i=0;for(const e of todo){await patch('employees',e._id,{formType:suggestForm(e.title)});i++;if(i%25===0)toast(`${i} of ${todo.length}…`)}toast('Forms suggested')};
  draw();
}

/* ---------------- PAYROLL ---------------- */
const PY={month:todayISO().slice(0,7)};
function vPayroll(v){
  const m=PY.month;const all=list('emps');
  const join=all.filter(e=>(e.hireDate||'').startsWith(m)||(e.payroll&&e.payroll.in==='pending'));
  const leave=all.filter(e=>(e.status==='Resigned'&&(e.resignDate||'').startsWith(m))||(e.payroll&&e.payroll.out==='pending'));
  setTop('Payroll changes','Who to add to and remove from payroll each month — no salary data is kept here',`<input type="month" id="pm" value="${m}" style="width:auto"><button class="btn" id="xl">${ic('dl')}Excel</button>`);
  const row=(e,k)=>{const st=e.payroll&&e.payroll[k];return `<tr data-id="${esc(e._id)}" data-k="${k}"><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.code)} · ${esc(e.title)}</div></td><td>${esc(e.branch)}</td><td>${fd(k==='in'?e.hireDate:e.resignDate)}</td><td>${st==='pending'?chip('To do','warn'):chip('Done','good')}</td><td style="text-align:end">${st==='pending'?`<button class="btn sm pri" data-ok>${ic('check')}Done in payroll</button>`:''}</td></tr>`};
  v.innerHTML=`<div class="kpis"><div class="kpi"><div class="l">Joiners to add</div><div class="v">${join.filter(e=>e.payroll&&e.payroll.in==='pending').length}</div><div class="n">${join.length} joiners listed</div></div><div class="kpi"><div class="l">Leavers to remove</div><div class="v">${leave.filter(e=>e.payroll&&e.payroll.out==='pending').length}</div><div class="n">${leave.length} leavers listed</div></div><div class="kpi"><div class="l">Active headcount</div><div class="v">${activeEmps().length}</div></div></div>
  <div class="grid g2"><div class="card"><div class="pad" style="padding:16px 18px 0"><h3>Joiners · ${esc(MON[+m.slice(5)-1]+' '+m.slice(0,4))}</h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Start</th><th>Payroll</th><th></th></tr></thead><tbody>${join.map(e=>row(e,'in')).join('')||'<tr><td colspan="5" class="muted small">No joiners</td></tr>'}</tbody></table></div></div>
  <div class="card"><div class="pad" style="padding:16px 18px 0"><h3>Leavers · ${esc(MON[+m.slice(5)-1]+' '+m.slice(0,4))}</h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Last day</th><th>Payroll</th><th></th></tr></thead><tbody>${leave.map(e=>row(e,'out')).join('')||'<tr><td colspan="5" class="muted small">No leavers</td></tr>'}</tbody></table></div></div></div>`;
  $('#pm').onchange=e=>{PY.month=e.target.value||PY.month;vPayroll(v)};
  $$('[data-ok]',v).forEach(b=>b.onclick=async()=>{const r=b.closest('tr');const e=S.emps.get(r.dataset.id);await patch('employees',e._id,{payroll:{[r.dataset.k]:'done'}});log(`Payroll: ${e.name} ${r.dataset.k==='in'?'added':'removed'}`)});
  $('#xl').onclick=()=>downloadXLSX(`Payroll changes ${m}.xlsx`,[{name:'Joiners',rows:join.map(e=>({Code:e.code,Name:e.name,'Job title':e.title,Department:e.dept,Branch:e.branch,'Start date':e.hireDate,'Contract type':e.contractType||'',Payroll:e.payroll&&e.payroll.in==='pending'?'To do':'Done'}))},{name:'Leavers',rows:leave.map(e=>({Code:e.code,Name:e.name,'Job title':e.title,Department:e.dept,Branch:e.branch,'Last day':e.resignDate,Reason:e.resignReason||'',Payroll:e.payroll&&e.payroll.out==='pending'?'To do':'Done'}))}]);
}
