/* ============ OD: Global Excellence Project · Authority Matrix · Competency Framework · JDs ============ */
const kb=k=>S.kb.get(k)||null;
const OD_TABS=[['joiners','New joiners'],['coverage','Coverage — all employees'],['project','Global Excellence Project'],['authority','Authority Matrix'],['competency','Competency Framework'],['jds','Job descriptions']];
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
  const w=$('#odv');({project:odProject,authority:odAuthority,competency:odCompetency,jds:odJDs})[ODS.tab](w,v);
};
const noData=(what,file)=>`<div class="card pad empty"><b>${what} isn't loaded yet</b>Load the update file in Files & imports → Backup & move data → Restore a backup${file?` (it holds ${esc(file)})`:''}.</div>`;

/* ---------- Global Excellence Project ---------- */
const GP={country:'',dept:'',q:'',del:'',st:''};
const GEP_MARK={done:'√',pending:'✗',na:'N/A','':'—'};
function odProject(w,v){
  const g=kb('gep');if(!g){w.innerHTML=noData('The Global Excellence Project','the project sheet');return}
  const D=g.deliverables;const UP=['sess','jd','kpi','appr'],PT=['pms','tm'];
  const stat=(es,keys)=>{let s=0,d=0;es.forEach(e=>keys.forEach(k=>{if(e[k]&&e[k]!=='na'){s++;if(e[k]==='done')d++}}));return {s,d,p:s?d/s:0}};
  const draw=()=>{const q=norm(GP.q);
    const es=g.emps.filter(e=>(!GP.country||e.country===GP.country)&&(!GP.dept||e.dept===GP.dept)&&(!q||norm(e.name+' '+e.title).includes(q))&&(!GP.del||!GP.st||e[GP.del]===GP.st));
    const up=stat(es,UP),pt=stat(es,PT),all=stat(es,D.map(x=>x[0]));const pend=es.reduce((n,e)=>n+D.filter(([k])=>e[k]==='pending').length,0);
    const byC=uniq(es.map(e=>e.country)).map(c=>[c,Math.round(stat(es.filter(e=>e.country===c),D.map(x=>x[0])).p*100)]);
    const byD=uniq(es.map(e=>e.dept)).map(c=>[c,Math.round(stat(es.filter(e=>e.dept===c),D.map(x=>x[0])).p*100)]).sort((a,b)=>a[1]-b[1]);
    $('#gpw',w).innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Overall project</div><div class="v">${Math.round(all.p*100)}%</div><div class="n">${all.d} of ${all.s} items done</div></div><div class="kpi"><div class="l">Up to appraisal</div><div class="v">${Math.round(up.p*100)}%</div><div class="n">${up.d} of ${up.s} items</div></div><div class="kpi"><div class="l">PMS & Talent Mapping</div><div class="v">${Math.round(pt.p*100)}%</div><div class="n">${pt.d} of ${pt.s} items</div></div><div class="kpi"><div class="l">Pending items</div><div class="v" style="color:${pend?'var(--crit)':'inherit'}">${pend}</div><div class="n">${es.length} employees in view</div></div></div>
    <div class="card" style="margin-bottom:14px"><div class="pad" style="padding:16px 18px 4px"><h3>Progress by deliverable</h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Deliverable</th><th>In scope</th><th>Done √</th><th>Pending ✗</th><th>Out of scope</th><th style="width:30%">Completion</th></tr></thead><tbody>
    ${D.map(([k,l])=>{const s=es.filter(e=>e[k]&&e[k]!=='na').length,d=es.filter(e=>e[k]==='done').length,na=es.filter(e=>e[k]==='na').length;const p=pct(d,s);return `<tr><td><b>${esc(l)}</b></td><td>${s}</td><td>${d}</td><td>${s-d?`<a href="#" data-pend="${k}">${s-d}</a>`:0}</td><td class="muted">${na}</td><td><div class="row" style="flex-wrap:nowrap"><div class="pbar" style="flex:1"><i style="width:${p}%;background:${p>=90?'var(--good)':p>=60?'var(--teal)':p>=30?'var(--warn)':'var(--crit)'}"></i></div><b style="width:42px;text-align:end">${p}%</b></div></td></tr>`}).join('')}</tbody></table></div></div>
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>By country</h3>${barsHTML(byC,{max:100,fmt:x=>x+'%'})}</div><div class="card pad"><h3>By department — lowest first</h3>${barsHTML(byD,{max:100,fmt:x=>x+'%'})}</div></div>
    <div class="card"><div class="pad" style="padding:16px 18px 4px"><h3>Employees <span class="muted small" style="font-weight:400">· click a mark to change it (√ → ✗ → N/A)</span></h3></div><div class="tbl-wrap"><table class="stack gept"><thead><tr><th>#</th><th>Employee</th><th>Country</th><th>Department</th>${D.map(([k,l])=>`<th title="${esc(l)}">${esc({sess:'Sess.',jd:'JDs',kpi:'KPIs',appr:'Appr.',pms:'PMS',tm:'TM'}[k]||l)}</th>`).join('')}<th>Done</th><th>Notes</th></tr></thead><tbody>
    ${es.map(e=>{const s=stat([e],D.map(x=>x[0]));return `<tr data-n="${e.n}"><td class="muted">${e.n}</td><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.title)}</div></td><td>${esc(e.country)}</td><td>${esc(e.dept)}</td>${D.map(([k])=>`<td><button class="gm ${e[k]||'x'}" data-k="${k}" aria-label="${k} ${e[k]||''}">${GEP_MARK[e[k]||'']}</button></td>`).join('')}<td><b>${s.s?Math.round(s.p*100)+'%':'—'}</b></td><td class="small">${esc(e.notes||'')}</td></tr>`}).join('')}</tbody></table></div></div>`;
    $$('[data-pend]',w).forEach(a=>a.onclick=ev=>{ev.preventDefault();GP.del=a.dataset.pend;GP.st='pending';$('#gdel',w).value=GP.del;$('#gst',w).value='pending';draw()});
    $$('.gept tr[data-n]',w).forEach(r=>$$('[data-k]',r).forEach(b=>b.onclick=async()=>{const n=+r.dataset.n,k=b.dataset.k;const nx={done:'pending',pending:'na',na:'done','':'done'};const emps=g.emps.map(e=>e.n===n?{...e,[k]:nx[e[k]||'']}:e);
      try{await put('kb','gep',{...g,emps});}catch(e){}}));
  };
  w.innerHTML=`<div class="filters"><input class="search" id="gq" placeholder="Search employee" value="${esc(GP.q)}"><select id="gc"><option value="">All countries</option>${opt(uniq(g.emps.map(e=>e.country)),GP.country)}</select><select id="gd"><option value="">All departments</option>${opt(uniq(g.emps.map(e=>e.dept)),GP.dept)}</select><select id="gdel"><option value="">Any deliverable</option>${opt(D,GP.del)}</select><select id="gst"><option value="">Any status</option>${opt([['done','Done √'],['pending','Pending ✗'],['na','Out of scope']],GP.st)}</select><span style="flex:1"></span><button class="btn" id="gtk">Tasks & deadlines</button><button class="btn" id="gx">${ic('dl')}Excel</button><button class="btn" id="gpdf">${ic('pdf')}PDF</button></div><div id="gpw"></div>`;
  let t;$('#gq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{GP.q=e.target.value;draw()},200)};
  $('#gc',w).onchange=e=>{GP.country=e.target.value;draw()};$('#gd',w).onchange=e=>{GP.dept=e.target.value;draw()};$('#gdel',w).onchange=e=>{GP.del=e.target.value;draw()};$('#gst',w).onchange=e=>{GP.st=e.target.value;draw()};
  $('#gtk',w).onclick=()=>{TK.proj='Global Excellence Project';TK.st='all';location.hash='tasks'};
  $('#gx',w).onclick=()=>downloadXLSX(`Global Excellence Project ${todayISO()}.xlsx`,[{name:'Employees',rows:g.emps.map(e=>({'#':e.n,Country:e.country,Name:e.name,Department:e.dept,'Job Title':e.title,'Hiring Date':e.hireDate||'',...Object.fromEntries(D.map(([k,l])=>[l,GEP_MARK[e[k]||'']])),Notes:e.notes||''}))},{name:'By deliverable',rows:D.map(([k,l])=>{const s=g.emps.filter(e=>e[k]&&e[k]!=='na').length,d=g.emps.filter(e=>e[k]==='done').length;return {Deliverable:l,'In scope':s,'Done':d,'Pending':s-d,'Out of scope':g.emps.filter(e=>e[k]==='na').length,'Completion %':pct(d,s)}})}]);
  $('#gpdf',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>Global Excellence Project — Analysis & Dashboard</h2><p class="muted">${fd(todayISO())}</p></div></div>${$('#gpw',w).innerHTML}`;downloadPDF('Global Excellence Project.pdf',el,{landscape:true})};
  v._refresh=draw;draw();
}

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

/* ---------- Competency Framework ---------- */
const CF={lvl:1,tab:'core',q:''};
function odCompetency(w,v){
  const c=kb('competency');if(!c){w.innerHTML=noData('The Competency Framework','the Adamco Competency Framework');return}
  const draw=()=>{const L=CF.lvl;const q=norm(CF.q);
    let h='';
    if(CF.tab==='core'){const clusters=uniq(c.core.map(x=>x.cluster));
      h=clusters.map(cl=>`<div class="cfc"><h3 class="cfh">${esc(cl)}</h3>${c.core.filter(x=>x.cluster===cl&&(!q||norm(x.name+' '+x.definition+' '+x.themes.map(t=>t.name+' '+t.effective.join(' ')).join(' ')).includes(q))).map(x=>`<div class="card pad comp-card"><h4>${esc(x.name)}</h4><p class="muted small" style="margin:4px 0 10px">${esc(x.definition)}</p>
        <div class="tbl-wrap"><table class="stack cft"><thead><tr><th style="width:22%">Theme</th><th>Effective — ${esc(c.levels[L])}</th><th>Ineffective</th></tr></thead><tbody>${x.themes.map(t=>`<tr><td><b>${esc(t.name)}</b></td><td class="eff">${esc(t.effective[L]||'')}</td><td class="ineff">${esc(t.ineffective[L]||'')}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}</div>`).join('');
    }else{const fns=uniq(c.role.map(r=>r.function));
      h=`<div class="card"><div class="tbl-wrap"><table class="stack cft"><thead><tr><th>Function</th><th>Role competency</th><th>${esc(c.levels[L])}</th></tr></thead><tbody>${fns.map(fn=>c.role.filter(r=>r.function===fn&&(!q||norm(fn+' '+r.name+' '+r.levels.join(' ')).includes(q))).map((r,i)=>`<tr><td>${i?'':`<b>${esc(fn)}</b>`}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.levels[L]||'')}</td></tr>`).join('')).join('')}</tbody></table></div></div>`}
    $('#cfw',w).innerHTML=h;
  };
  const nT=c.core.reduce((s,x)=>s+x.themes.length,0);
  w.innerHTML=`<div class="kpis"><div class="kpi"><div class="l">Job levels</div><div class="v">${c.levels.length}</div></div><div class="kpi"><div class="l">Clusters</div><div class="v">${uniq(c.core.map(x=>x.cluster)).length}</div></div><div class="kpi"><div class="l">Core competencies</div><div class="v">${c.core.length}</div><div class="n">${nT} themes</div></div><div class="kpi"><div class="l">Role competencies</div><div class="v">${c.role.length}</div><div class="n">${uniq(c.role.map(r=>r.function)).length} functions</div></div></div>
  <div class="filters"><div class="seg">${[['core','Core competencies'],['role','Role competencies']].map(([k,l])=>`<button data-cf="${k}" class="${CF.tab===k?'on':''}">${l}</button>`).join('')}</div><select id="cfl">${opt(c.levels.map((l,i)=>[i,l]),CF.lvl)}</select><input class="search" id="cfq" placeholder="Search competency or behaviour" value="${esc(CF.q)}"><span style="flex:1"></span><button class="btn" id="cfx">${ic('dl')}Excel</button><button class="btn" id="cfp">${ic('pdf')}PDF</button></div><div id="cfw"></div>`;
  $$('[data-cf]',w).forEach(b=>b.onclick=()=>{CF.tab=b.dataset.cf;$$('[data-cf]',w).forEach(x=>x.classList.toggle('on',x===b));draw()});
  $('#cfl',w).onchange=e=>{CF.lvl=+e.target.value;draw()};let t;$('#cfq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{CF.q=e.target.value;draw()},200)};
  $('#cfx',w).onclick=()=>downloadXLSX('Adamco Competency Framework.xlsx',[{name:'Core competencies',rows:c.core.flatMap(x=>x.themes.flatMap(t=>[['Effective',t.effective],['Ineffective',t.ineffective]].map(([k,arr])=>({Cluster:x.cluster,Competency:x.name,Definition:x.definition,Theme:t.name,Indicator:k,...Object.fromEntries(c.levels.map((l,i)=>[l,arr[i]||'']))}))))},{name:'Role competencies',rows:c.role.map(r=>({Function:r.function,'Role Competency':r.name,...Object.fromEntries(c.levels.map((l,i)=>[l,r.levels[i]||'']))}))}]);
  $('#cfp',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>Adamco Competency Framework</h2><p class="muted">${esc(c.levels[CF.lvl])} level</p></div></div>${$('#cfw',w).innerHTML}`;downloadPDF(`Adamco Competency Framework - ${c.levels[CF.lvl]}.pdf`,el)};
  draw();
}

/* ---------- Job descriptions library ---------- */
const JDV={q:'',dept:''};
const JD_ORDER=['Job Purpose','Major Roles and Responsibilities','Interactions & Communication','Job Nature Specifications','Key Performance Indicators','Authority Limits','Specifications'];
const jdHolders=j=>activeEmps().filter(e=>{const a=norm(e.title),b=norm(j.title);return a&&b&&(a===b||a.includes(b)||b.includes(a))});
function odJDs(w,v){
  const all=list('jds');
  const draw=()=>{const q=norm(JDV.q);const rs=all.filter(j=>(!JDV.dept||j.dept===JDV.dept)&&(!q||norm(j.title+' '+j.dept+' '+Object.values(j.sections||{}).join(' ')).includes(q))).sort((a,b)=>String(a.title).localeCompare(b.title));
    $('#jdw',w).innerHTML=rs.length?`<div class="rcards">${rs.map(j=>{const n=jdHolders(j).length;return `<div class="rcard" data-jd="${esc(j._id)}"><i>${esc(j.dept||'—')}${j.lang==='fr'?' · Français':''}</i><b>${esc(j.title)}</b><span>${esc((j.sections&&j.sections['Job Purpose']||'').slice(0,140))}${(j.sections&&j.sections['Job Purpose']||'').length>140?'…':''}</span><div class="row" style="margin-top:10px;gap:6px">${chip(`Reports to: ${String(j.reportsTo||'—').split('(')[0].trim()}`)}${n?chip(n+' employee'+(n>1?'s':''),'teal'):''}</div></div>`}).join('')}</div>`:`<div class="card pad empty"><b>No job descriptions${all.length?' match':' yet'}</b>${all.length?'Change the search.':'Load the update file, or add one with “+ JD”.'}</div>`;
    $$('[data-jd]',w).forEach(c=>c.onclick=()=>openJD(c.dataset.jd));
  };
  w.innerHTML=`<div class="filters"><input class="search" id="jq" placeholder="Search job title or responsibility" value="${esc(JDV.q)}"><select id="jdp"><option value="">All departments</option>${opt(uniq(all.map(j=>j.dept)),JDV.dept)}</select><span style="flex:1"></span>${canEditOD()?`<button class="btn" id="jnew">${ic('plus')}JD</button>`:''}<button class="btn" id="jx">${ic('dl')}Excel list</button></div><div id="jdw"></div>`;
  let t;$('#jq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{JDV.q=e.target.value;draw()},200)};$('#jdp',w).onchange=e=>{JDV.dept=e.target.value;draw()};
  const nb=$('#jnew',w);if(nb)nb.onclick=()=>editJD();
  $('#jx',w).onclick=()=>downloadXLSX('Job descriptions.xlsx',[{name:'JDs',rows:all.map(j=>({'Job title':j.title,Department:j.dept,'Reports to':j.reportsTo,Location:j.location,'Direct reports':j.directReports,Language:j.lang==='fr'?'French':'English','Job purpose':(j.sections||{})['Job Purpose']||'','Employees in this job':jdHolders(j).map(e=>e.name).join(', ')}))}]);
  v._refresh=draw;draw();
}
function jdPaperHTML(j){
  const S_=j.sections||{};const lines=t=>esc(t).split('\n').map(l=>l.trim()?`<div>${/^(•|-|·)/.test(l.trim())||l.length>70?'• '+l.replace(/^[•\-·]\s*/,''):`<b>${l}</b>`}</div>`:'').join('');
  return `<div class="rh"><img src="logo.png" alt=""><div><h2>${esc(j.title)}</h2><p class="muted">Job Description${j.lang==='fr'?' · Fiche de poste':''}</p></div></div>
  <table class="jdh"><tr><td><b>Job title</b><br>${esc(j.title)}</td><td><b>Department</b><br>${esc(j.dept||'—')}</td></tr><tr><td><b>Reports to</b><br>${esc(j.reportsTo||'—')}</td><td><b>Replacement</b><br>${esc(j.replacement||'—')}</td></tr><tr><td><b>Direct reports</b><br>${esc(j.directReports||'—')}</td><td><b>Location</b><br>${esc(j.location||'—')}</td></tr></table>
  ${JD_ORDER.filter(k=>S_[k]).map(k=>`<div class="jds keep"><h3>${esc(k)}</h3><div class="jdb">${lines(S_[k])}</div></div>`).join('')}
  ${(j.competencies||[]).length?`<div class="jds"><h3>Core competencies</h3><table class="stack cft"><thead><tr><th>Competency</th><th>Theme</th><th>Expected behaviour</th></tr></thead><tbody>${j.competencies.map((c,i,a)=>`<tr><td>${i&&a[i-1].name===c.name?'':`<b>${esc(c.name)}</b>`}</td><td>${esc(c.theme)}</td><td>${esc(c.level)}</td></tr>`).join('')}</tbody></table></div>`:''}`;
}
function openJD(id){
  const j=S.jds.get(id);if(!j)return;const holders=jdHolders(j);
  const m=openModal({title:j.title,wide:true,body:`${holders.length?`<p class="small" style="margin-top:0"><b>Employees in this job:</b> ${holders.map(e=>`<a href="#" data-emp="${esc(e._id)}">${esc(e.name)}</a>`).join(', ')}</p>`:''}<div class="paper" id="jdp" style="max-width:none">${jdPaperHTML(j)}</div>`,
    foot:`${canEditOD()?`<button class="btn" id="jed" style="margin-inline-end:auto">${ic('edit')}Edit</button>`:''}<button class="btn" data-close>Close</button><button class="btn pri" id="jpdf">${ic('pdf')}PDF</button>`});
  $('#jpdf',m).onclick=()=>downloadPDF(`${j.title} JD.pdf`,$('#jdp',m));
  const e=$('#jed',m);if(e)e.onclick=()=>{closeModal(m);editJD(id)};
  $$('[data-emp]',m).forEach(a=>a.onclick=ev=>{ev.preventDefault();closeModal(m);openEmp(a.dataset.emp)});
}
function editJD(id){
  const j=id?S.jds.get(id):{lang:'en',sections:{},competencies:[]};
  const m=openModal({title:id?`Edit JD · ${j.title}`:'New job description',wide:true,body:`<div class="grid g2">${fld('Job title',inp('title',j.title,'text','required'))}${fld('Department',inp('dept',j.dept))}${fld('Reports to',inp('reportsTo',j.reportsTo))}${fld('Replacement',inp('replacement',j.replacement))}${fld('Direct reports',inp('directReports',j.directReports))}${fld('Location',inp('location',j.location))}</div>${JD_ORDER.map(k=>`<div style="margin-top:12px">${fld(k,`<textarea name="s:${esc(k)}" rows="${k==='Major Roles and Responsibilities'?8:3}">${esc((j.sections||{})[k]||'')}</textarea>`)}</div>`).join('')}`,
    foot:`${id?`<button class="btn red" id="jdl" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.title){toast('Write the job title');return}const sections={};Object.keys(f).filter(k=>k.startsWith('s:')).forEach(k=>{if(f[k])sections[k.slice(2)]=f[k];delete f[k]});
    const nid=id||'jd-'+norm(f.title).replace(/ /g,'-')+'-'+Date.now().toString(36);await put('jds',nid,{...j,...f,sections});closeModal(m);toast('Job description saved')};
  const d=$('#jdl',m);if(d)d.onclick=async()=>{if(!await confirmBox('Delete JD',`Delete the JD for <b>${esc(j.title)}</b>?`,'Delete',true))return;await del('jds',id);closeModal(m)};
}
