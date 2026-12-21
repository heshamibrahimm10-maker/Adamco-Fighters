/* ============ OD: Global Excellence Project · Authority Matrix · Competency Framework · JDs ============ */
const kb=k=>S.kb.get(k)||null;
const OD_TABS=[['joiners','New joiners'],['coverage','Coverage — all employees'],['project','Global Excellence Project'],['authority','Authority Matrix'],['competency','Competency Framework'],['jds','Job descriptions'],['exits','Exit interviews']];
const _vODBase=vOD;
vOD=function(v,sub){
  if(sub)ODS.tab=sub;
  if(!OD_TABS.some(t=>t[0]===ODS.tab))ODS.tab='joiners';
  if(['joiners','coverage'].includes(ODS.tab)){_vODBase(v,ODS.tab);
    const tb=$('.tabs',v);if(tb){tb.insertAdjacentHTML('beforeend',OD_TABS.slice(2).map(([k,l])=>`<button data-t="${k}">${l}</button>`).join(''));$$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='joiners'?'od':'od-'+b.dataset.t)}
    return}
  setTop('Organization Development','Project, authority matrix, competency framework, JDs, KPIs and appraisal forms');
  const nj=list('emps').filter(e=>e.od&&!e.od.completedAt&&e.status!=='Resigned');
  v.innerHTML=`<div class="tabs">${OD_TABS.map(([k,l])=>`<button data-t="${k}" class="${ODS.tab===k?'on':''}">${l}${k==='joiners'&&nj.length?`<span class="cnt">${nj.length}</span>`:''}</button>`).join('')}</div><div id="odv"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='joiners'?'od':'od-'+b.dataset.t);
  const w=$('#odv');({project:odProject,authority:odAuthority,competency:odCompetency,jds:odJDs,exits:x=>peExits(x)})[ODS.tab](w,v);
};
const noData=(what,file)=>`<div class="card pad empty"><b>${what} isn't loaded yet</b>Load the update file in Files & imports → Backup & move data → Restore a backup${file?` (it holds ${esc(file)})`:''}.</div>`;

/* ---------- Authority Matrix ---------- */
const AMV={tab:'matrix',q:'',type:'',area:''};
function odAuthority(w,v){
  const a=kb('authority');if(!a){w.innerHTML=noData('The Authority Matrix','the HR Authority Matrix');return}
  const areas=uniq(a.matrix.map(r=>r.area)),types=uniq(a.matrix.map(r=>r.type));
  const draw=()=>{const q=norm(AMV.q);const f=r=>(!AMV.type||r.type===AMV.type)&&(!AMV.area||r.area===AMV.area)&&(!q||norm(Object.values(r).join(' ')).includes(q));
    const usd=x=>x&&!isNaN(+x)?(+x).toLocaleString('en-US')+' $':esc(x||'—');
    const egp=x=>x&&!isNaN(+x)&&a.limits&&a.limits['EGP per 1 USD']?Math.round(+x*a.limits['EGP per 1 USD']).toLocaleString('en-US')+' EGP':'';
    let h='';
    if(AMV.tab==='matrix'){const rs=a.matrix.filter(f);
      h=`<div class="card"><div class="tbl-wrap"><table class="stack amt"><thead><tr><th>#</th><th>Type</th><th>Decision area</th><th>Decision / activity</th><th>Responsible</th><th>Accountable</th><th>Authority level</th><th>Threshold</th><th>Approval</th><th>Escalation</th><th>Notes</th>${canEditOD()?'<th></th>':''}</tr></thead><tbody>
      ${rs.map(r=>`<tr data-n="${r.n}"><td class="muted">${r.n}</td><td>${chip(r.type,r.type==='Finance'?'gold':r.type==='Compliance'?'crit':'teal')}</td><td>${esc(r.area)}</td><td><b>${esc(r.activity)}</b></td><td>${esc(r.responsible)}</td><td>${esc(r.accountable)}</td><td>${esc(r.level)}</td><td style="white-space:nowrap">${usd(r.usd)}<div class="muted small">${egp(r.usd)}</div></td><td>${esc(r.approval)}</td><td>${esc(r.escalation)}</td><td class="small">${esc(r.notes)}</td>${canEditOD()?`<td><button class="btn sm" data-ed="${r.n}">${ic('edit')}</button></td>`:''}</tr>`).join('')||'<tr><td colspan="12" class="muted">Nothing matches</td></tr>'}</tbody></table></div></div>`}
    else if(AMV.tab==='doa'){const rs=a.doa.filter(f);
      h=`<div class="note small" style="margin-bottom:10px"><b>P</b> prepares · <b>R</b> reviews & recommends · <b>A</b> approves · <b>A*</b> approves only when the condition applies · two or more A = joint approval</div><div class="card"><div class="tbl-wrap"><table class="stack amt doa"><thead><tr><th>#</th><th>Decision / activity</th><th>Limit (USD)</th><th>Prepared by</th>${a.doaRoles.map(r=>`<th class="rot"><span>${esc(r)}</span></th>`).join('')}<th>Type</th><th>Escalation</th><th>Conditions</th></tr></thead><tbody>
      ${rs.map(r=>`<tr><td class="muted">${r.n}</td><td><b>${esc(r.activity)}</b><div class="muted small">${esc(r.area)} · ${esc(r.type)}</div></td><td>${usd(r.usd)}</td><td>${esc(r.prepared)}</td>${r.roles.map(x=>`<td class="rc ${x.startsWith('A')?'a':x==='R'?'r':x==='P'?'p':''}">${esc(x)}</td>`).join('')}<td>${esc(r.approvalType)}</td><td>${esc(r.escalation)}</td><td class="small">${esc(r.notes)}</td></tr>`).join('')}</tbody></table></div></div>`}
    else if(AMV.tab==='raci'){
      h=`<div class="note small" style="margin-bottom:10px"><b>A</b> accountable · <b>R</b> responsible · <b>C</b> consulted · <b>I</b> informed</div><div class="card"><div class="tbl-wrap"><table class="stack amt doa"><thead><tr><th>#</th><th>HR process area</th><th>Activities</th>${a.raciRoles.map(r=>`<th class="rot"><span>${esc(r)}</span></th>`).join('')}</tr></thead><tbody>
      ${(()=>{let g='';return a.raci.filter(r=>!q||norm(r.area+' '+r.group).includes(q)).map(r=>{const gh=r.group!==g?`<tr class="grp"><td colspan="${3+a.raciRoles.length}">${esc(r.group)}</td></tr>`:'';g=r.group;return gh+`<tr><td class="muted">${r.n}</td><td><b>${esc(r.area)}</b></td><td>${esc(r.count)}</td>${r.cells.map(x=>`<td class="rc ${/A/.test(x)?'a':/R/.test(x)?'r':''}">${esc(x)}</td>`).join('')}</tr>`}).join('')})()}</tbody></table></div></div>`}
    else{const tot=a.budget.reduce((s,r)=>s+(+r.totalUsd||0),0);
      h=`<div class="kpis">${Object.entries(a.limits||{}).map(([k,x])=>`<div class="kpi"><div class="l">${esc(k)}</div><div class="v">${(+x).toLocaleString('en-US')}</div></div>`).join('')}<div class="kpi hero"><div class="l">HR budget total</div><div class="v">${Math.round(tot).toLocaleString('en-US')} $</div></div></div>
      <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Activity</th><th>Cost (USD)</th><th>Qty / year</th><th>Total (USD)</th><th>Total (EGP)</th></tr></thead><tbody>${a.budget.filter(r=>!q||norm(r.activity).includes(q)).map(r=>`<tr><td class="muted">${r.n}</td><td>${esc(r.activity)}</td><td>${(+r.usd||0).toLocaleString('en-US')}</td><td>${r.qty||0}</td><td><b>${(+r.totalUsd||0).toLocaleString('en-US')}</b></td><td>${(+r.totalEgp||0).toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table></div></div>`}
    $('#amw',w).innerHTML=h;
    $$('[data-ed]',w).forEach(b=>b.onclick=()=>editAM(+b.dataset.ed));
  };
  w.innerHTML=`<div class="row" style="margin-bottom:12px"><div class="seg">${[['matrix','Authority Matrix'],['doa','Delegation of Authority'],['raci','RACI summary'],['budget','HR budget & limits']].map(([k,l])=>`<button data-am="${k}" class="${AMV.tab===k?'on':''}">${l}</button>`).join('')}</div><span class="sp"></span><span class="muted small">${esc(a.title)} · ${a.matrix.length} activities</span></div>
   <div class="filters"><input class="search" id="aq" placeholder="Search activity, role or note" value="${esc(AMV.q)}"><select id="at"><option value="">All types</option>${opt(types,AMV.type)}</select><select id="aa"><option value="">All decision areas</option>${opt(areas,AMV.area)}</select><span style="flex:1"></span>${canEditOD()?`<button class="btn" id="anew">${ic('plus')}Activity</button>`:''}<button class="btn" id="ax">${ic('dl')}Excel</button><button class="btn" id="apdf">${ic('pdf')}PDF</button></div><div id="amw"></div>`;
  $$('[data-am]',w).forEach(b=>b.onclick=()=>{AMV.tab=b.dataset.am;$$('[data-am]',w).forEach(x=>x.classList.toggle('on',x===b));draw()});
  let t;$('#aq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{AMV.q=e.target.value;draw()},200)};
  $('#at',w).onchange=e=>{AMV.type=e.target.value;draw()};$('#aa',w).onchange=e=>{AMV.area=e.target.value;draw()};
  const nb=$('#anew',w);if(nb)nb.onclick=()=>editAM(null);
  $('#ax',w).onclick=()=>downloadXLSX(`Authority Matrix - HR Department ${todayISO()}.xlsx`,[
    {name:'Authority Matrix',rows:a.matrix.map(r=>({'#':r.n,'Authority Type':r.type,'Decision Area':r.area,'Decision / Activity':r.activity,'Responsible':r.responsible,'Accountable':r.accountable,'Authority Level (Role)':r.level,'Thresholds (USD)':r.usd,'Approval Required':r.approval,'Escalation Level':r.escalation,'Note / Conditions':r.notes}))},
    {name:'Delegation of Authority',rows:a.doa.map(r=>({'#':r.n,'AM Ref.':r.ref,'Authority Type':r.type,'Decision Area':r.area,'Decision / Activity':r.activity,'Financial Limit (USD)':r.usd,'Prepared by':r.prepared,...Object.fromEntries(a.doaRoles.map((x,i)=>[x,r.roles[i]||''])),'Approval Type':r.approvalType,'Escalation':r.escalation,'Conditions / Notes':r.notes}))},
    {name:'RACI Summary',rows:a.raci.map(r=>({'#':r.n,'Group':r.group,'HR Process Area':r.area,'# of Activities':r.count,...Object.fromEntries(a.raciRoles.map((x,i)=>[x,r.cells[i]||'']))}))},
    {name:'Budget',rows:a.budget.map(r=>({'#':r.n,Activity:r.activity,'Cost (USD)':r.usd,'Qty / Year':r.qty,'Total (USD)':r.totalUsd,'Total (EGP)':r.totalEgp}))}]);
  $('#apdf',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>${esc(a.title)}</h2><p class="muted">${fd(todayISO())}</p></div></div>${$('#amw',w).innerHTML}`;downloadPDF(`${a.title}.pdf`,el,{landscape:true})};
  v._refresh=draw;draw();
}
const canEditOD=()=>!viewOnlyMe()&&(isAdminMe()||myAccess().includes('OD'));
function editAM(n){
  const a=kb('authority');const r=n?a.matrix.find(x=>x.n===n):{n:Math.max(0,...a.matrix.map(x=>x.n))+1,type:'Process'};
  const roles=uniq(a.matrix.flatMap(x=>[x.responsible,x.accountable,x.level,x.approval,x.escalation]).flatMap(x=>String(x).split('/').map(s=>s.trim())));
  const dl=`<datalist id="amr">${roles.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  const m=openModal({title:n?`Edit activity #${n}`:'New activity',wide:true,body:`${dl}<div class="grid g2">${fld('Decision / activity',inp('activity',r.activity,'text','required'),'span2')}${fld('Authority type',sel('type',['Finance','Process','Compliance'],r.type))}${fld('Decision area',`<input name="area" list="ama" value="${esc(r.area||'')}"><datalist id="ama">${uniq(a.matrix.map(x=>x.area)).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}${fld('Responsible',`<input name="responsible" list="amr" value="${esc(r.responsible||'')}">`)}${fld('Accountable',`<input name="accountable" list="amr" value="${esc(r.accountable||'')}">`)}${fld('Authority level (role)',`<input name="level" list="amr" value="${esc(r.level||'')}">`)}${fld('Threshold (USD)',inp('usd',r.usd))}${fld('Approval required',`<input name="approval" list="amr" value="${esc(r.approval||'')}">`)}${fld('Escalation level',`<input name="escalation" list="amr" value="${esc(r.escalation||'')}">`)}</div><div style="margin-top:12px">${fld('Notes / conditions',`<textarea name="notes">${esc(r.notes||'')}</textarea>`)}</div>`,
    foot:`${n?`<button class="btn red" id="amd" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.activity){toast('Write the activity');return}const row={...r,...f};const matrix=n?a.matrix.map(x=>x.n===n?row:x):[...a.matrix,row];await put('kb','authority',{...a,matrix});closeModal(m);toast('Authority Matrix saved');log(`Authority Matrix: ${f.activity} ${n?'updated':'added'}`)};
  const d=$('#amd',m);if(d)d.onclick=async()=>{if(!await confirmBox('Delete activity',`Delete <b>${esc(r.activity)}</b> from the Authority Matrix?`,'Delete',true))return;await put('kb','authority',{...a,matrix:a.matrix.filter(x=>x.n!==n)});closeModal(m)};
}


/* ---------- Global Excellence Project (editable, whole-project analysis) ---------- */
const GP={country:'',dept:'',q:'',del:'',st:''};
const GEP_MARK={done:'√',pending:'✗',na:'N/A','':'—'};
const gpStat=(es,keys)=>{let s=0,d=0;es.forEach(e=>keys.forEach(k=>{if(e[k]&&e[k]!=='na'){s++;if(e[k]==='done')d++}}));return {s,d,p:s?d/s:0,pend:s-d}};
const pctCol=p=>p>=90?'var(--good)':p>=60?'var(--teal)':p>=30?'var(--warn)':'var(--crit)';
async function saveGep(g){await put('kb','gep',g)}
function odProject(w,v){
  const g=kb('gep');if(!g){w.innerHTML=noData('The Global Excellence Project','the project sheet')+(canEditOD()?`<div class="row" style="margin-top:10px"><button class="btn pri" id="gup">${ic('up')}Upload the project sheet</button></div>`:'');const u=$('#gup',w);if(u)u.onclick=()=>uploadGep();return}
  const D=g.deliverables;const K=D.map(x=>x[0]);const ed=canEditOD();
  const tasks=list('tasks').filter(t=>t.project===g.name&&t.status!=='Cancelled');const tDone=tasks.filter(t=>t.status==='Done').length;const tLate=tasks.filter(t=>taskDue(t).k==='late').length;
  const draw=()=>{const q=norm(GP.q);
    const all=g.emps;const A=gpStat(all,K);
    const es=all.filter(e=>(!GP.country||e.country===GP.country)&&(!GP.dept||e.dept===GP.dept)&&(!q||norm(e.name+' '+e.title).includes(q))&&(!GP.del||!GP.st||e[GP.del]===GP.st));
    const V=gpStat(es,K);const filtered=es.length!==all.length;
    const per=D.map(([k,l])=>{const x=gpStat(all,[k]);return {k,l,...x,na:all.filter(e=>e[k]==='na').length}});
    const worst=per.filter(x=>x.s).sort((a,b)=>a.p-b.p)[0];
    const byC=uniq(all.map(e=>e.country)).map(c=>{const x=gpStat(all.filter(e=>e.country===c),K);return [c,Math.round(x.p*100),x]});
    const byD=uniq(all.map(e=>e.dept)).map(c=>{const x=gpStat(all.filter(e=>e.dept===c),K);return [c,Math.round(x.p*100),x]}).sort((a,b)=>a[1]-b[1]);
    const topPend=all.map(e=>({e,n:K.filter(k=>e[k]==='pending').length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
    $('#gpw',w).innerHTML=`
    <div class="gp-top"><div class="gp-ring" style="--p:${Math.round(A.p*100)}"><b>${Math.round(A.p*100)}%</b><span>whole project</span></div>
      <div class="gp-kp"><div><b>${A.d}</b><span>items done of ${A.s}</span></div><div><b style="color:var(--crit)">${A.pend}</b><span>items pending</span></div><div><b>${all.length}</b><span>employees</span></div><div><b>${tasks.length?pct(tDone,tasks.length)+'%':'—'}</b><span>targets done${tLate?` · <i style="color:var(--crit);font-style:normal">${tLate} late</i>`:''}</span></div>${filtered?`<div><b>${Math.round(V.p*100)}%</b><span>in your filter (${es.length})</span></div>`:''}</div>
      <div class="gp-ins"><b>Analysis</b><ul>${worst?`<li>Biggest gap: <b>${esc(worst.l)}</b> — ${Math.round(worst.p*100)}% (${worst.pend} pending)</li>`:''}${byC.length?`<li>Country furthest behind: <b>${esc(byC.slice().sort((a,b)=>a[1]-b[1])[0][0])}</b> ${byC.slice().sort((a,b)=>a[1]-b[1])[0][1]}%</li>`:''}${byD.length?`<li>Department furthest behind: <b>${esc(byD[0][0])}</b> ${byD[0][1]}% (${byD[0][2].pend} pending)</li>`:''}<li>Up to appraisal: <b>${Math.round(gpStat(all,K.slice(0,4)).p*100)}%</b> · PMS & TM: <b>${Math.round(gpStat(all,K.slice(4)).p*100)}%</b></li>${topPend.length?`<li>${topPend.filter(x=>x.n>=2).length} employees have 2+ items pending</li>`:''}</ul></div></div>
    <div class="grid g3c">
      <div class="card pad"><h3>By deliverable</h3>${per.map(x=>`<div class="gp-row"><span>${esc(x.l)}</span><div class="pbar"><i style="width:${Math.round(x.p*100)}%;background:${pctCol(x.p*100)}"></i></div><b>${Math.round(x.p*100)}%</b><a href="#" class="muted small" data-pend="${x.k}" title="Show pending">${x.pend} ✗</a></div>`).join('')}</div>
      <div class="card pad"><h3>By country</h3>${byC.map(([c,p,x])=>`<div class="gp-row"><span>${esc(c)}</span><div class="pbar"><i style="width:${p}%;background:${pctCol(p)}"></i></div><b>${p}%</b><span class="muted small">${x.pend} ✗</span></div>`).join('')}</div>
      <div class="card pad"><h3>By department</h3><div style="max-height:230px;overflow:auto">${byD.map(([c,p,x])=>`<div class="gp-row"><span>${esc(c)}</span><div class="pbar"><i style="width:${p}%;background:${pctCol(p)}"></i></div><b>${p}%</b><span class="muted small">${x.pend} ✗</span></div>`).join('')}</div></div>
    </div>
    <div class="card" style="margin-top:12px"><div class="tbl-wrap"><table class="stack gept cmp"><thead><tr><th>#</th><th>Employee</th><th>Country</th><th>Department</th>${D.map(([k,l])=>`<th title="${esc(l)}">${esc(l.replace(/Project |Job Descriptions \(JDs\)|Appraisal Forms|Awareness Session|Talent Mapping/g,m=>({'Project ':'','Job Descriptions (JDs)':'JDs','Appraisal Forms':'Appr.','Awareness Session':'Sess.','Talent Mapping':'TM'}[m])).trim())}</th>`).join('')}<th>Done</th><th>Notes</th>${ed?'<th></th>':''}</tr></thead><tbody>
    ${es.map(e=>{const s=gpStat([e],K);return `<tr data-n="${e.n}"><td class="muted">${e.n}</td><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.title)}</div></td><td>${esc(e.country)}</td><td>${esc(e.dept)}</td>${D.map(([k])=>`<td><button class="gm ${e[k]||'x'}" data-k="${k}" ${ed?'':'disabled'}>${GEP_MARK[e[k]||'']}</button></td>`).join('')}<td><b style="color:${pctCol(s.p*100)}">${s.s?Math.round(s.p*100)+'%':'—'}</b></td><td class="small">${esc(e.notes||'')}</td>${ed?`<td><button class="btn sm" data-ed>${ic('edit')}</button></td>`:''}</tr>`}).join('')||`<tr><td colspan="${7+D.length}" class="muted">Nothing matches</td></tr>`}</tbody></table></div></div>`;
    $$('[data-pend]',w).forEach(a=>a.onclick=ev=>{ev.preventDefault();GP.del=a.dataset.pend;GP.st='pending';$('#gdel',w).value=GP.del;$('#gst',w).value='pending';draw()});
    $$('.gept tr[data-n]',w).forEach(r=>{const n=+r.dataset.n;
      $$('[data-k]',r).forEach(b=>b.onclick=async()=>{const k=b.dataset.k;const nx={done:'pending',pending:'na',na:'done','':'done'};const cur=kb('gep');await saveGep({...cur,emps:cur.emps.map(e=>e.n===n?{...e,[k]:nx[e[k]||'']}:e)})});
      const eb=$('[data-ed]',r);if(eb)eb.onclick=()=>editGepEmp(n)});
  };
  w.innerHTML=`<div class="row" style="margin-bottom:10px"><h3 style="margin:0;font-size:17px">${esc(g.name)}</h3>${ed?`<button class="btn sm ghost" id="gren" title="Rename">${ic('edit')}</button>`:''}<span class="sp"></span><span class="muted small">${esc(g.source||'')}${g.loaded?' · '+fd(g.loaded):''}</span></div>
  <div class="filters"><input class="search" id="gq" placeholder="Search employee" value="${esc(GP.q)}"><select id="gc"><option value="">All countries</option>${opt(uniq(g.emps.map(e=>e.country)),GP.country)}</select><select id="gd"><option value="">All departments</option>${opt(uniq(g.emps.map(e=>e.dept)),GP.dept)}</select><select id="gdel"><option value="">Any deliverable</option>${opt(D,GP.del)}</select><select id="gst"><option value="">Any status</option>${opt([['done','Done √'],['pending','Pending ✗'],['na','Out of scope']],GP.st)}</select><span style="flex:1"></span>
   ${ed?`<button class="btn" id="gadd">${ic('plus')}Employee</button><button class="btn" id="gdl">Deliverables</button><button class="btn" id="gup">${ic('up')}Upload sheet</button>`:''}<button class="btn" id="gtk">Targets</button><button class="btn" id="gx">${ic('dl')}Excel</button><button class="btn" id="gpdf">${ic('pdf')}PDF</button></div><div id="gpw"></div>`;
  let t;$('#gq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{GP.q=e.target.value;draw()},200)};
  $('#gc',w).onchange=e=>{GP.country=e.target.value;draw()};$('#gd',w).onchange=e=>{GP.dept=e.target.value;draw()};$('#gdel',w).onchange=e=>{GP.del=e.target.value;draw()};$('#gst',w).onchange=e=>{GP.st=e.target.value;draw()};
  $('#gtk',w).onclick=()=>{TK.proj=g.name;TK.st='all';location.hash='tasks'};
  if(ed){$('#gadd',w).onclick=()=>editGepEmp(null);$('#gdl',w).onclick=editGepDeliverables;$('#gup',w).onclick=uploadGep;
    $('#gren',w).onclick=async()=>{const n=prompt('Project name',g.name);if(n&&n.trim()){const old=g.name;await saveGep({...kb('gep'),name:n.trim()});for(const tk of list('tasks').filter(x=>x.project===old))await patch('tasks',tk._id,{project:n.trim()})}}}
  $('#gx',w).onclick=()=>{const g2=kb('gep');downloadXLSX(`${g2.name} ${todayISO()}.xlsx`,[{name:'Employees',rows:g2.emps.map(e=>({'#':e.n,Country:e.country,Name:e.name,Department:e.dept,'Job Title':e.title,'Hiring Date':e.hireDate||'',...Object.fromEntries(g2.deliverables.map(([k,l])=>[l,GEP_MARK[e[k]||'']])),'Done %':gpStat([e],g2.deliverables.map(x=>x[0])).s?Math.round(gpStat([e],g2.deliverables.map(x=>x[0])).p*100):'',Notes:e.notes||''}))},{name:'By deliverable',rows:g2.deliverables.map(([k,l])=>{const x=gpStat(g2.emps,[k]);return {Deliverable:l,'In scope':x.s,Done:x.d,Pending:x.pend,'Out of scope':g2.emps.filter(e=>e[k]==='na').length,'Completion %':Math.round(x.p*100)}})},{name:'By country',rows:uniq(g2.emps.map(e=>e.country)).map(c=>{const x=gpStat(g2.emps.filter(e=>e.country===c),g2.deliverables.map(y=>y[0]));return {Country:c,Done:x.d,'In scope':x.s,'Completion %':Math.round(x.p*100)}})},{name:'By department',rows:uniq(g2.emps.map(e=>e.dept)).map(c=>{const x=gpStat(g2.emps.filter(e=>e.dept===c),g2.deliverables.map(y=>y[0]));return {Department:c,Done:x.d,'In scope':x.s,'Completion %':Math.round(x.p*100)}})}])};
  $('#gpdf',w).onclick=()=>{const el=document.createElement('div');el.className='paper land';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>${esc(g.name)} — Analysis & Dashboard</h2><p class="muted">${fd(todayISO())}</p></div></div>${$('#gpw',w).innerHTML}`;$$('.gm',el).forEach(b=>b.replaceWith(b.textContent));downloadPDF(`${g.name}.pdf`,el,{landscape:true})};
  v._refresh=draw;draw();
}
function editGepEmp(n){
  const g=kb('gep');const e=n!=null?g.emps.find(x=>x.n===n):{n:Math.max(0,...g.emps.map(x=>x.n))+1,country:'Egypt'};const emps=list('emps');
  const m=openModal({title:n!=null?`Edit · ${e.name}`:'Add employee to the project',body:`<div class="grid g2">${fld('Name',`<input name="name" list="gel" value="${esc(e.name||'')}" required><datalist id="gel">${emps.filter(x=>x.status!=='Resigned').map(x=>`<option value="${esc(x.name)}">${esc(x.title)}</option>`).join('')}</datalist>`)}${fld('Country',sel('country',['Egypt','Niger','Burkina','Mali'],e.country))}${fld('Department',`<input name="dept" list="gdl2" value="${esc(e.dept||'')}"><datalist id="gdl2">${uniq(g.emps.map(x=>x.dept)).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}${fld('Job title',inp('title',e.title))}${g.deliverables.map(([k,l])=>fld(l,sel(k,[['','—'],['done','√ Done'],['pending','✗ Pending'],['na','N/A Out of scope']],e[k]||''))).join('')}</div><div style="margin-top:12px">${fld('Notes',`<textarea name="notes">${esc(e.notes||'')}</textarea>`)}</div>`,
    foot:`${n!=null?`<button class="btn red" id="gdel2" style="margin-inline-end:auto">${ic('trash')}Remove</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('[name=name]',m).onchange=ev=>{const x=emps.find(y=>norm(y.name)===norm(ev.target.value));if(x){if(!$('[name=title]',m).value)$('[name=title]',m).value=x.title||'';if(!$('[name=dept]',m).value)$('[name=dept]',m).value=x.dept||'';$('[name=country]',m).value=/niger/i.test(x.branch)?'Niger':/burkina/i.test(x.branch)?'Burkina':/mali/i.test(x.branch)?'Mali':'Egypt'}};
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name){toast('Write the name');return}const cur=kb('gep');const row={...e,...f};await saveGep({...cur,emps:n!=null?cur.emps.map(x=>x.n===n?row:x):[...cur.emps,row]});closeModal(m);toast('Saved')};
  const d=$('#gdel2',m);if(d)d.onclick=async()=>{if(!await confirmBox('Remove',`Remove <b>${esc(e.name)}</b> from the project?`,'Remove',true))return;const cur=kb('gep');await saveGep({...cur,emps:cur.emps.filter(x=>x.n!==n)});closeModal(m)};
}
function editGepDeliverables(){
  const g=kb('gep');let D=g.deliverables.map(x=>[...x]);
  const body=()=>`<p class="muted small" style="margin-top:0">Rename, add or remove what the project tracks for every employee.</p>${D.map(([k,l],i)=>`<div class="row" style="margin-bottom:6px;flex-wrap:nowrap"><input data-i="${i}" value="${esc(l)}"><button class="btn sm" data-rm="${i}">${ic('trash')}</button></div>`).join('')}<button class="btn sm" id="dadd">${ic('plus')}Deliverable</button>`;
  const m=openModal({title:'Project deliverables',body:`<div id="dlw">${body()}</div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const bind=()=>{$$('[data-i]',m).forEach(i=>i.oninput=()=>D[+i.dataset.i][1]=i.value);$$('[data-rm]',m).forEach(b=>b.onclick=()=>{D.splice(+b.dataset.rm,1);$('#dlw',m).innerHTML=body();bind()});$('#dadd',m).onclick=()=>{D.push(['d'+Date.now().toString(36),'New deliverable']);$('#dlw',m).innerHTML=body();bind()}};bind();
  $('#ok',m).onclick=async()=>{await saveGep({...kb('gep'),deliverables:D.filter(x=>x[1].trim())});closeModal(m);toast('Deliverables saved')};
}
function uploadGep(){
  const m=openModal({title:'Upload the project sheet',body:`<p class="muted small" style="margin-top:0">The “Employees” sheet of the Global Excellence Project file (#, Country, Name, Department, Job Title, then √ / ✗ / N/A per deliverable). It replaces the employee list here; the targets stay in Tasks & deadlines.</p><div class="drop" id="gdz"><b>Drop the Excel file here</b><input type="file" hidden accept=".xlsx,.xls"></div><p id="gm" class="small"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  dropzone($('#gdz',m),async f=>{await lib('xlsx');const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});const ws=wb.Sheets[wb.SheetNames.find(n=>/employee/i.test(n))||wb.SheetNames[0]];const aoa=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
    const hi=aoa.findIndex(r=>r.map(x=>String(x).trim()).includes('Name')&&r.map(x=>String(x).trim()).includes('#'));if(hi<0){$('#gm',m).textContent='Could not find the header row (#, Name …).';return}
    const H=aoa[hi].map(x=>String(x).trim());const col=k=>H.indexOf(k);const old=kb('gep');
    const MAPK={'Sess.':'sess','JDs':'jd','KPIs':'kpi','Appr.':'appr','PMS':'pms','TM':'tm'};const dels=H.map((h,i)=>[h,i]).filter(([h])=>MAPK[h]);
    const st=v=>({'√':'done','✗':'pending','N/A':'na'}[String(v).trim()]||'');
    const emps=aoa.slice(hi+1).filter(r=>/^\d+$/.test(String(r[col('#')]).trim())&&String(r[col('Name')]).trim()).map(r=>({n:+r[col('#')],country:String(r[col('Country')]||'').trim(),name:String(r[col('Name')]).trim(),dept:String(r[col('Department')]||'').trim(),title:String(r[col('Job Title')]||'').trim(),hireDate:r[col('Hiring Date')] instanceof Date?xlDate(r[col('Hiring Date')]):'',notes:col('Notes')>=0?String(r[col('Notes')]||'').trim():'',...Object.fromEntries(dels.map(([h,i])=>[MAPK[h],st(r[i])]))}));
    if(!emps.length){$('#gm',m).textContent='No employees found.';return}
    await saveGep({...(old||{name:'Global Excellence Project',deliverables:[['sess','Project Awareness Session'],['jd','Job Descriptions (JDs)'],['kpi','KPIs'],['appr','Appraisal Forms'],['pms','PMS Awareness Session'],['tm','Talent Mapping']]}),emps,source:f.name,loaded:todayISO()});
    $('#gm',m).innerHTML=`<b>${emps.length}</b> employees loaded.`;toast('Project sheet loaded')});
}

/* ---------- Competency Framework (all levels, editable) ---------- */
const CF={lvl:'all',tab:'core',q:'',ind:'both'};
function odCompetency(w,v){
  {const c0=kb('competency');if(c0&&c0.core.some(x=>/^competencies$/i.test(String(x.name).trim()))&&canEditOD())put('kb','competency',{...c0,core:c0.core.filter(x=>!/^competencies$/i.test(String(x.name).trim()))}).catch(()=>{})}
  const c=kb('competency');if(!c){w.innerHTML=noData('The Competency Framework','the Adamco Competency Framework');return}
  const ed=canEditOD();
  const draw=()=>{const c=kb('competency');const q=norm(CF.q);const lv=CF.lvl==='all'?c.levels.map((_,i)=>i):[+CF.lvl];
    let h='';
    if(CF.tab==='core'){const clusters=uniq(c.core.map(x=>x.cluster));
      h=clusters.map(cl=>`<div class="cfc"><h3 class="cfh">${esc(cl)}</h3>${c.core.map((x,ci)=>[x,ci]).filter(([x])=>x.cluster===cl&&(!q||norm(x.name+' '+x.definition+' '+x.themes.map(t=>t.name+' '+t.effective.join(' ')+' '+t.ineffective.join(' ')).join(' ')).includes(q))).map(([x,ci])=>`<div class="card comp-card"><div class="pad" style="padding:14px 16px 8px"><div class="row"><h4 style="flex:1">${esc(x.name)}</h4>${ed?`<button class="btn sm" data-ce="${ci}">${ic('edit')}Edit</button>`:''}</div><p class="muted small" style="margin:4px 0 0">${esc(x.definition)}</p></div>
        <div class="tbl-wrap"><table class="stack cft cfall"><thead><tr><th style="width:13%">Theme</th><th style="width:8%">Indicator</th>${lv.map(i=>`<th>${esc(c.levels[i])}</th>`).join('')}</tr></thead><tbody>${x.themes.map(t=>[['Effective','effective','eff'],['Ineffective','ineffective','ineff']].filter(([,k])=>CF.ind==='both'||CF.ind===k).map(([lab,k,cls],j,arr)=>`<tr class="${cls}">${j===0?`<td rowspan="${arr.length}"><b>${esc(t.name)}</b></td>`:''}<td class="ind">${lab}</td>${lv.map(i=>`<td>${esc(t[k][i]||'')}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div></div>`).join('')}</div>`).join('');
    }else{const fns=uniq(c.role.map(r=>r.function));
      h=`<div class="card"><div class="tbl-wrap"><table class="stack cft cfall"><thead><tr><th>Function</th><th>Role competency</th>${lv.map(i=>`<th>${esc(c.levels[i])}</th>`).join('')}${ed?'<th></th>':''}</tr></thead><tbody>${fns.map(fn=>c.role.map((r,ri)=>[r,ri]).filter(([r])=>r.function===fn&&(!q||norm(fn+' '+r.name+' '+r.levels.join(' ')).includes(q))).map(([r,ri],i)=>`<tr><td>${i?'':`<b>${esc(fn)}</b>`}</td><td><b>${esc(r.name)}</b></td>${lv.map(k=>`<td>${esc(r.levels[k]||'')}</td>`).join('')}${ed?`<td><button class="btn sm" data-re="${ri}">${ic('edit')}</button></td>`:''}</tr>`).join('')).join('')}</tbody></table></div></div>`}
    $('#cfw',w).innerHTML=h;
    $$('[data-ce]',w).forEach(b=>b.onclick=()=>editComp(+b.dataset.ce));$$('[data-re]',w).forEach(b=>b.onclick=()=>editRoleComp(+b.dataset.re));
  };
  const nT=c.core.reduce((s,x)=>s+x.themes.length,0);
  w.innerHTML=`<div class="kpis"><div class="kpi"><div class="l">Job levels</div><div class="v">${c.levels.length}</div></div><div class="kpi"><div class="l">Clusters</div><div class="v">${uniq(c.core.map(x=>x.cluster)).length}</div></div><div class="kpi"><div class="l">Core competencies</div><div class="v">${c.core.length}</div><div class="n">${nT} themes</div></div><div class="kpi"><div class="l">Role competencies</div><div class="v">${c.role.length}</div><div class="n">${uniq(c.role.map(r=>r.function)).length} functions</div></div></div>
  <div class="filters"><div class="seg">${[['core','Core competencies'],['role','Role competencies']].map(([k,l])=>`<button data-cf="${k}" class="${CF.tab===k?'on':''}">${l}</button>`).join('')}</div><select id="cfl">${opt([['all','All 4 levels'],...c.levels.map((l,i)=>[i,l])],CF.lvl)}</select><select id="cfi">${opt([['both','Effective + ineffective'],['effective','Effective only'],['ineffective','Ineffective only']],CF.ind)}</select><input class="search" id="cfq" placeholder="Search competency or behaviour" value="${esc(CF.q)}"><span style="flex:1"></span>${ed?`<button class="btn" id="cfn">${ic('plus')}Competency</button>`:''}<button class="btn" id="cfx">${ic('dl')}Excel</button><button class="btn" id="cfp">${ic('pdf')}PDF</button></div><div id="cfw"></div>`;
  $$('[data-cf]',w).forEach(b=>b.onclick=()=>{CF.tab=b.dataset.cf;$$('[data-cf]',w).forEach(x=>x.classList.toggle('on',x===b));draw()});
  $('#cfl',w).onchange=e=>{CF.lvl=e.target.value;draw()};$('#cfi',w).onchange=e=>{CF.ind=e.target.value;draw()};let t;$('#cfq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{CF.q=e.target.value;draw()},200)};
  const nb=$('#cfn',w);if(nb)nb.onclick=()=>CF.tab==='core'?editComp(null):editRoleComp(null);
  $('#cfx',w).onclick=()=>{const c=kb('competency');downloadXLSX('Adamco Competency Framework.xlsx',[{name:'Core competencies',rows:c.core.flatMap(x=>x.themes.flatMap(t=>[['Effective',t.effective],['Ineffective',t.ineffective]].map(([k,arr])=>({Cluster:x.cluster,Competency:x.name,Definition:x.definition,Theme:t.name,Indicator:k,...Object.fromEntries(c.levels.map((l,i)=>[l,arr[i]||'']))}))))},{name:'Role competencies',rows:c.role.map(r=>({Function:r.function,'Role Competency':r.name,...Object.fromEntries(c.levels.map((l,i)=>[l,r.levels[i]||'']))}))}])};
  $('#cfp',w).onclick=()=>{const el=document.createElement('div');el.className='paper land';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>Adamco Competency Framework</h2><p class="muted">${CF.lvl==='all'?'All levels':esc(c.levels[+CF.lvl])}</p></div></div>${$('#cfw',w).innerHTML}`;$$('button',el).forEach(b=>b.remove());downloadPDF(`Adamco Competency Framework.pdf`,el,{landscape:CF.lvl==='all'})};
  v._refresh=draw;draw();
}
function editComp(ci){
  const c=kb('competency');const x=ci!=null?JSON.parse(JSON.stringify(c.core[ci])):{cluster:uniq(c.core.map(y=>y.cluster))[0]||'',name:'',definition:'',themes:[{name:'',effective:['','','',''],ineffective:['','','','']}]};
  const tHTML=()=>x.themes.map((t,ti)=>`<div class="card pad" style="margin-top:10px"><div class="row">${fld('Theme',`<input data-t="${ti}" data-f="name" value="${esc(t.name)}">`)}<button class="btn sm" data-trm="${ti}">${ic('trash')}</button></div><div class="tbl-wrap"><table class="stack"><thead><tr><th></th>${c.levels.map(l=>`<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${['effective','ineffective'].map(k=>`<tr><td><b>${k==='effective'?'Effective':'Ineffective'}</b></td>${c.levels.map((_,i)=>`<td><textarea rows="3" data-t="${ti}" data-f="${k}" data-i="${i}">${esc(t[k][i]||'')}</textarea></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`).join('');
  const m=openModal({title:ci!=null?`Edit · ${x.name}`:'New competency',wide:true,body:`<div class="grid g2">${fld('Cluster',`<input name="cluster" list="cfcl" value="${esc(x.cluster)}"><datalist id="cfcl">${uniq(c.core.map(y=>y.cluster)).map(y=>`<option value="${esc(y)}">`).join('')}</datalist>`)}${fld('Competency',inp('name',x.name))}</div><div style="margin-top:10px">${fld('Definition',`<textarea name="definition">${esc(x.definition)}</textarea>`)}</div><div id="tw">${tHTML()}</div><button class="btn sm" id="tadd" style="margin-top:10px">${ic('plus')}Theme</button>`,
    foot:`${ci!=null?`<button class="btn red" id="cdel" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const grab=()=>{$$('[data-t]',m).forEach(el=>{const t=x.themes[+el.dataset.t];if(!t)return;if(el.dataset.f==='name')t.name=el.value;else t[el.dataset.f][+el.dataset.i]=el.value})};
  const bind=()=>{$$('[data-trm]',m).forEach(b=>b.onclick=()=>{grab();x.themes.splice(+b.dataset.trm,1);$('#tw',m).innerHTML=tHTML();bind()})};bind();
  $('#tadd',m).onclick=()=>{grab();x.themes.push({name:'',effective:['','','',''],ineffective:['','','','']});$('#tw',m).innerHTML=tHTML();bind()};
  $('#ok',m).onclick=async()=>{grab();const f=formData(m);const y={...x,cluster:f.cluster,name:f.name,definition:f.definition,themes:x.themes.filter(t=>t.name)};if(!y.name){toast('Write the competency name');return}const cur=kb('competency');const core=[...cur.core];if(ci!=null)core[ci]=y;else core.push(y);await put('kb','competency',{...cur,core});closeModal(m);toast('Competency saved')};
  const d=$('#cdel',m);if(d)d.onclick=async()=>{if(!await confirmBox('Delete',`Delete <b>${esc(x.name)}</b>?`,'Delete',true))return;const cur=kb('competency');await put('kb','competency',{...cur,core:cur.core.filter((_,i)=>i!==ci)});closeModal(m)};
}
function editRoleComp(ri){
  const c=kb('competency');const r=ri!=null?c.role[ri]:{function:'',name:'',levels:['','','','']};
  const m=openModal({title:ri!=null?`Edit · ${r.name}`:'New role competency',wide:true,body:`<div class="grid g2">${fld('Function',`<input name="function" list="rfl" value="${esc(r.function)}"><datalist id="rfl">${uniq(c.role.map(y=>y.function)).map(y=>`<option value="${esc(y)}">`).join('')}</datalist>`)}${fld('Role competency',inp('name',r.name))}${c.levels.map((l,i)=>fld(l,`<textarea name="l${i}" rows="3">${esc(r.levels[i]||'')}</textarea>`)).join('')}</div>`,
    foot:`${ri!=null?`<button class="btn red" id="rdel" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name){toast('Write the name');return}const y={function:f.function,name:f.name,levels:c.levels.map((_,i)=>f['l'+i]||'')};const cur=kb('competency');const role=[...cur.role];if(ri!=null)role[ri]=y;else role.push(y);await put('kb','competency',{...cur,role});closeModal(m)};
  const d=$('#rdel',m);if(d)d.onclick=async()=>{const cur=kb('competency');await put('kb','competency',{...cur,role:cur.role.filter((_,i)=>i!==ri)});closeModal(m)};
}

/* ---------- Job descriptions library (kept exactly as the Word file) ---------- */
/* ---------- Job descriptions library ---------- */
const JDV={q:'',dept:''};
const JD_ORDER=['Job Purpose','Major Roles and Responsibilities','Interactions & Communication','Job Nature Specifications','Key Performance Indicators','Authority Limits','Specifications'];
const jdHolders=j=>activeEmps().filter(e=>{const a=norm(e.title),b=norm(j.title);return a&&b&&(a===b||a.includes(b)||b.includes(a))});

function odJDs(w,v){
  const all=list('jds');const ed=canEditOD();
  const draw=()=>{const q=norm(JDV.q);const rs=list('jds').filter(j=>(!JDV.dept||j.dept===JDV.dept)&&(!q||norm(j.title+' '+j.dept+' '+(j.html||Object.values(j.sections||{}).join(' ')).replace(/<[^>]+>/g,' ')).includes(q))).sort((a,b)=>String(a.title).localeCompare(b.title));
    $('#jdw',w).innerHTML=rs.length?`<div class="rcards">${rs.map(j=>{const n=jdHolders(j).length;const pur=(j.sections&&j.sections['Job Purpose'])||'';return `<div class="rcard" data-jd="${esc(j._id)}"><i>${esc(j.dept||'—')}${j.lang==='fr'?' · Français':''}</i><b>${esc(j.title)}</b><span>${esc(pur.slice(0,140))}${pur.length>140?'…':''}</span><div class="row" style="margin-top:10px;gap:6px">${j.reportsTo?chip(`Reports to: ${String(j.reportsTo).split('(')[0].trim()}`):''}${n?chip(n+' employee'+(n>1?'s':''),'teal'):''}</div></div>`}).join('')}</div>`:`<div class="card pad empty"><b>No job descriptions${all.length?' match':' yet'}</b>${all.length?'Change the search.':'Upload a JD Word file.'}</div>`;
    $$('[data-jd]',w).forEach(c=>c.onclick=()=>openJD(c.dataset.jd));
  };
  w.innerHTML=`<div class="filters"><input class="search" id="jq" placeholder="Search job title or responsibility" value="${esc(JDV.q)}"><select id="jdp"><option value="">All departments</option>${opt(uniq(all.map(j=>j.dept)),JDV.dept)}</select><span style="flex:1"></span>${ed?`<button class="btn pri" id="jup">${ic('up')}Upload JD (Word)</button>`:''}<button class="btn" id="jx">${ic('dl')}Excel list</button></div><div id="jdw"></div>`;
  let t;$('#jq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{JDV.q=e.target.value;draw()},200)};$('#jdp',w).onchange=e=>{JDV.dept=e.target.value;draw()};
  const ub=$('#jup',w);if(ub)ub.onclick=uploadJD;
  $('#jx',w).onclick=()=>downloadXLSX('Job descriptions.xlsx',[{name:'JDs',rows:list('jds').map(j=>({'Job title':j.title,Department:j.dept,'Reports to':j.reportsTo,Location:j.location,'Direct reports':j.directReports,Language:j.lang==='fr'?'French':'English','Job purpose':(j.sections||{})['Job Purpose']||'','Employees in this job':jdHolders(j).map(e=>e.name).join(', ')}))}]);
  v._refresh=draw;draw();
}
const JD_SEC_RX=/^(job purpose|major roles and responsibilities|roles and responsibilities|major responsibilities|interactions? (&|and) communication|internal & external relations|job nature|kpis|key performance indicators|authority limits|specifications|job specifications|qualifications, experience|core competencies|objectif du poste|rôles et responsabilit|interactions et communication|nature du poste|indicateurs cl|limites d'autorit|spécifications du poste|compétences)/i;
function jdBodyHTML(j){
  if(j.html)return `<div class="jdx">${j.html}</div>`;
  const S_=j.sections||{};
  return `<div class="jdx"><table><tr><td><p><strong>Job Title: </strong>${esc(j.title)}</p></td><td><p><strong>Department: </strong>${esc(j.dept||'')}</p></td></tr><tr><td><p><strong>Report to: </strong>${esc(j.reportsTo||'')}</p></td><td><p><strong>Replacement: </strong>${esc(j.replacement||'')}</p></td></tr></table>${JD_ORDER.filter(k=>S_[k]).map(k=>`<table><tr><td><p>${esc(k)}</p></td></tr><tr><td>${esc(S_[k]).split('\n').map(l=>`<p>${l}</p>`).join('')}</td></tr></table>`).join('')}</div>`;
}
function styleJD(root){ // shade the section title rows exactly like the Word file
  $$('.jdx table',root).forEach((t,i)=>{if(i===0)t.classList.add('jdhead');$$('tr',t).forEach(tr=>{const c=tr.children;const tx=(tr.textContent||'').trim();if(c.length===1&&tx.length<80&&JD_SEC_RX.test(tx))tr.classList.add('jdsec');if(/^(COMPETENC|COMPÉTENC)/.test(tx)&&c.length>=3)tr.classList.add('jdsec')})});
  $$('.jdx p',root).forEach(p=>{if(!p.closest('table')&&/^(Core Competencies|Compétences fondamentales)/i.test(p.textContent.trim()))p.classList.add('jdcap')});
}
function jdPaperHTML(j){return `<div class="rh"><img src="logo.png" alt=""><div><h2>${esc(j.title)}</h2><p class="muted">Job Description${j.lang==='fr'?' · Fiche de poste':''}</p></div></div>${jdBodyHTML(j)}`}
function openJD(id){
  const j=S.jds.get(id);if(!j)return;const holders=jdHolders(j);const ed=canEditOD();
  const m=openModal({title:j.title,wide:true,body:`${holders.length?`<p class="small" style="margin-top:0"><b>Employees in this job:</b> ${holders.map(e=>`<a href="#" data-emp="${esc(e._id)}">${esc(e.name)}</a>`).join(', ')}</p>`:''}<div id="jdbar"></div><div class="paper" id="jdp" style="max-width:none">${jdPaperHTML(j)}</div>`,
    foot:`${ed?`<button class="btn red" id="jdl">${ic('trash')}</button><button class="btn" id="jed" style="margin-inline-end:auto">${ic('edit')}Edit text</button>`:''}<button class="btn" data-close>Close</button><button class="btn pri" id="jpdf">${ic('pdf')}PDF</button>`});
  styleJD($('#jdp',m));
  $('#jpdf',m).onclick=()=>downloadPDF(`${j.title} JD.pdf`,$('#jdp',m));
  $$('[data-emp]',m).forEach(a=>a.onclick=ev=>{ev.preventDefault();closeModal(m);openEmp(a.dataset.emp)});
  const e=$('#jed',m);if(e)e.onclick=async()=>{const box=$('.jdx',m);if(box.isContentEditable){const cur=S.jds.get(id);await put('jds',id,{...cur,html:box.innerHTML.replace(/ class="jd(sec|head|cap)"/g,'').replace(/ contenteditable="true"/g,'')});box.contentEditable='false';e.innerHTML=`${ic('edit')}Edit text`;$('#jdbar',m).innerHTML='';toast('JD saved')}else{box.contentEditable='true';box.focus();e.innerHTML=`${ic('check')}Save changes`;$('#jdbar',m).innerHTML=`<div class="banner" style="margin-bottom:8px">Click anywhere in the JD and type — like Word. Press “Save changes” when you finish.</div>`}};
  const d=$('#jdl',m);if(d)d.onclick=async()=>{if(!await confirmBox('Delete JD',`Delete the JD for <b>${esc(j.title)}</b>?`,'Delete',true))return;await del('jds',id);closeModal(m)};
}
function uploadJD(){
  const m=openModal({title:'Upload job descriptions',body:`<p class="muted small" style="margin-top:0">Drop one or more JD Word files (.docx). Each one is kept exactly as written — every table, heading and bullet. A JD with the same title is replaced.</p><div class="drop" id="jdz"><b>Drop the Word files here</b><span class="muted small">or click to choose</span><input type="file" hidden multiple accept=".docx"></div><p id="jm" class="small"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  const inp_=$('#jdz input',m);inp_.multiple=true;
  const go=async files=>{try{await lib('mammoth')}catch(e){$('#jm',m).textContent='The Word reader could not load.';return}let n=0;
    for(const f of files){const {value}=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()},{convertImage:mammoth.images.imgElement(()=>Promise.resolve({src:''}))});
      const html=value.replace(/<img[^>]*>/g,'');const tmp=document.createElement('div');tmp.innerHTML=html;const txt=tmp.innerText;
      const g=rx=>{const mm=txt.match(rx);return mm?mm[1].trim():''};
      const title=g(/(?:Job Title|Intitulé du poste|Titre du poste)\s*:\s*([^\n]+)/i)||f.name.replace(/\.docx$/i,'').replace(/_/g,' ');
      const lang=/Titre du poste|Rapporte à|Objectif du poste/i.test(txt)?'fr':'en';
      const sections={};const pm=txt.match(/(?:Job Purpose|Objectif du poste)\s*:?\s*\n+([^\n]+)/i);if(pm)sections['Job Purpose']=pm[1].trim();
      const existing=list('jds').find(x=>norm(x.title)===norm(title)&&(x.lang||'en')===lang);
      const id=existing?existing._id:'jd-'+norm(title).replace(/ /g,'-')+(lang==='fr'?'-fr':'')+'-'+Date.now().toString(36);
      await put('jds',id,{...(existing||{}),title,lang,dept:g(/(?:Department|Département)\s*:\s*([^\n]+)/i),reportsTo:g(/(?:Report to|Rapporte à)\s*:\s*([^\n]+)/i),location:g(/(?:Job Location|Lieu)\s*:\s*([^\n]+)/i),directReports:g(/(?:No\. Of Direct Report|Nombre de subordonnés directs)\s*:\s*([^\n]+)/i),replacement:g(/(?:Replacement|Remplaçant)\s*:\s*([^\n]+)/i),sections:{...((existing||{}).sections||{}),...sections},html,file:f.name,loaded:todayISO()});n++}
    $('#jm',m).innerHTML=`<b>${n}</b> job description${n>1?'s':''} saved.`;toast('JDs uploaded')};
  dropzone($('#jdz',m),f=>go([f]));inp_.onchange=()=>go([...inp_.files]);
  $('#jdz',m).ondrop=e=>{e.preventDefault();$('#jdz',m).classList.remove('over');go([...e.dataTransfer.files])};
}

/* exit interviews live in OD now */
{const _vp=vPersonnel;vPersonnel=function(v,sub){if(sub==='exits'){location.replace('#od-exits');return}_vp(v,sub);const b=$('.tabs [data-t=exits]',v);if(b)b.remove()}}
