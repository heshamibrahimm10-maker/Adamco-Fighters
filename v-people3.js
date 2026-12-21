/* ============ Personnel: full employee report · Performance: sales achievement & score sheets · Self-service ============ */
/* ---------- generic sheet helpers ---------- */
function pickCol(hd,pats,skip=[]){const H=hd.map(h=>String(h).toLowerCase().trim());for(const p of pats){const i=H.findIndex((h,k)=>!skip.includes(hd[k])&&(p instanceof RegExp?p.test(h)||p.test(norm(h)):h===p));if(i>=0)return hd[i]}return null}
const num=v=>{if(v===''||v==null)return null;if(typeof v==='number')return v;const s=String(v).replace(/[, %]/g,'');const n=parseFloat(s);return isNaN(n)?null:n};
function findEmp(code,name){code=String(code||'').trim();if(code){const e=list('emps').find(x=>String(x.code).toLowerCase()===code.toLowerCase()||String(x.code).replace(/\D/g,'')===code.replace(/\D/g,'')&&code.replace(/\D/g,''));if(e)return e}if(name){return list('emps').find(x=>nameMatch(x.name,name))||null}return null}

/* ---------- Personnel → Employee report (search by name or code) ---------- */
const ER={id:null,q:''};
if(!PE_EXTRA.some(x=>x[0]==='report'))PE_EXTRA.unshift(['report','Employee report',()=>peReport]);
if(!PE_EXTRA.some(x=>x[0]==='requests'))PE_EXTRA.push(['requests','Self-service requests',()=>peRequests]);
function peReport(w){
  const es=list('emps');
  w.innerHTML=`<div class="card pad" style="margin-bottom:14px"><div class="row"><div style="flex:1;min-width:260px;position:relative"><input class="search" id="erq" placeholder="Type the employee name or code — e.g. EG-015 or Sara" value="${esc(ER.q)}" autocomplete="off" style="width:100%"><div id="ers" class="sugg"></div></div>${ER.id?`<button class="btn" id="erpdf">${ic('pdf')}PDF</button><button class="btn" id="erx">${ic('dl')}Excel</button>`:''}</div></div><div id="erw"></div>`;
  const q=$('#erq',w),box=$('#ers',w);
  const show=()=>{const t=norm(q.value);if(!t){box.innerHTML='';return}const rs=es.filter(e=>norm(e.name+' '+e.code+' '+e.title).includes(t)).slice(0,12);box.innerHTML=rs.map(e=>`<button data-e="${esc(e._id)}"><b>${esc(e.name)}</b> <span class="muted small">${esc(e.code)} · ${esc(e.title)} · ${esc(e.branch)}${e.status==='Resigned'?' · left':''}</span></button>`).join('')||'<div class="muted small" style="padding:8px">No employee found</div>';
    $$('[data-e]',box).forEach(b=>b.onclick=()=>{ER.id=b.dataset.e;ER.q=S.emps.get(ER.id).name;peReport(w)})};
  q.oninput=show;q.onkeydown=e=>{if(e.key==='Enter'){const b=$('[data-e]',box);if(b)b.click()}};
  if(!ER.id){$('#erw',w).innerHTML=`<div class="card pad empty"><b>Search any employee</b>You get everything in one report: personal & job data, contract, leaves, travel, insurance, JD & KPIs, appraisals, performance scores, sales, the Global Excellence Project, training, self-service requests and how they were hired.</div>`;setTimeout(()=>q.focus(),30);return}
  const e=S.emps.get(ER.id);if(!e){ER.id=null;peReport(w);return}
  $('#erw',w).innerHTML=`<div class="paper" id="erp" style="max-width:none">${empReportHTML(e)}</div>`;
  $('#erpdf',w).onclick=()=>downloadPDF(`${e.name} - employee report.pdf`,$('#erp',w));
  $('#erx',w).onclick=()=>downloadXLSX(`${e.name} - employee report.xlsx`,empReportSheets(e));
  $$('[data-cand]',w).forEach(a=>a.onclick=ev=>{ev.preventDefault();openCand(a.dataset.cand)});
  const ed=$('#eredit',w);if(ed)ed.onclick=()=>openEmp(e._id);
}
const INS_LABEL={si:'Social insurance',siTitle:'Insured job title',siJoin:'Insured from',siExit:'Insured until',siExitReason:'Insurance exit reason',gov:'Governmental health insurance',govReceived:'Health insurance card',med:'Medical insurance',medClass:'Medical class',medCard:'Medical card',medJoin:'Medical from',medExit:'Medical until'};
function empFacts(e){
  const ap=list('apprs').filter(a=>a.empId===e._id).sort((a,b)=>String(b.cycle).localeCompare(a.cycle));
  const lv=typeof leaveOf==='function'?leaveOf(e):null;
  const tk=list('tickets').filter(t=>t.empId===e._id||nameMatch(t.name||'',e.name)).sort((a,b)=>String(b.departure||'').localeCompare(a.departure||''));
  const ins=typeof insOf==='function'?insOf(e):{};
  const tr=list('trains').filter(t=>(t.attendees||[]).includes(e._id));
  const ex=list('exits').filter(x=>x.empId===e._id||nameMatch(x.name||'',e.name));
  const cand=allCands().find(c=>c.hire&&c.hire.empId===e._id)||null;
  const g=kb('gep');const gp=g&&g.emps.find(x=>nameMatch(x.name,e.name));
  const req=(S.subs||[]).filter(s=>s.form==='ess'&&s.data&&((s.data.code&&String(s.data.code).toLowerCase()===String(e.code).toLowerCase())||nameMatch(s.data.name||'',e.name)));
  const sales=salesOf(e);const scores=scoresOf(e);const jd=list('jds').find(j=>jdHolders(j).includes(e));
  return {ap,lv,tk,ins,tr,ex,cand,g,gp,req,sales,scores,jd};
}
function empReportHTML(e){
  const F=empFacts(e);const y=yrs(e.hireDate),age=yrs(e.birthDate);
  const kv=(rows)=>`<table class="erkv">${rows.filter(r=>r[1]!==undefined&&r[1]!==null&&r[1]!=='').map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`;
  const sec=(t,body)=>`<div class="ers keep"><h3>${t}</h3>${body}</div>`;
  const none='<span class="muted small">Nothing on record</span>';
  const insS=F.ins.social||F.ins;const parts=[];
  parts.push(`<div class="rh"><img src="logo.png" alt=""><div style="flex:1"><h2>${esc(e.name)}</h2><p class="muted">${esc(e.code)} · ${esc(e.title)} · ${esc(e.dept)} · ${esc(e.branch)}</p></div><div style="text-align:end">${e.status==='Resigned'?chip('Left the company','crit'):chip(e.status||'Active','good')}<div class="muted small" style="margin-top:4px">Report · ${fd(todayISO())}</div></div></div>`);
  parts.push(`<div class="ertiles"><div><b>${y!=null?y.toFixed(1):'—'}</b><span>years with Adamco</span></div><div><b>${age!=null?Math.floor(age):'—'}</b><span>age</span></div><div><b>${F.lv?F.lv.remaining:'—'}</b><span>leave days left</span></div><div><b>${F.ap[0]?(apprSummary(F.ap[0]).main??'—')+(apprSummary(F.ap[0]).main!=null?'%':''):F.scores[0]?F.scores[0].score:'—'}</b><span>last appraisal</span></div>${F.sales.length?`<div><b>${F.sales[0].pct!=null?F.sales[0].pct+'%':'—'}</b><span>sales · ${esc(F.sales[0].period)}</span></div>`:''}</div>`);
  parts.push(`<div class="grid g2">`+sec('Personal & job',kv([['Employee code',esc(e.code)],['Job title',esc(e.title)],['Department',esc(e.dept)],['Branch / country',esc(e.branch)],['Region',esc(e.region||'')],['Hiring date',fd(e.hireDate)],['Gender',esc(e.gender||'')],['Nationality',esc(e.nationality||'')],['Birth date',e.birthDate?fd(e.birthDate):''],['Education',esc(e.education||'')],['Mobile',esc(e.mobile||e.phone||'')],['Email',esc(e.email||'')]]))+
    sec('Contract',kv([['Contract type',esc(e.contractType||'')],['Contract ends',e.contractEnd?fd(e.contractEnd)+(e.contractEnd<todayISO()?' '+chip('Expired','crit'):''):''],['Probation ends',e.probationEnd?fd(e.probationEnd):''],['Status',esc(e.status||'')],['Left on',e.resignDate?fd(e.resignDate):''],['Reason',esc(e.resignReason||'')]])||none)+`</div>`);
  parts.push(`<div class="grid g2">`+sec('Leaves 2026',F.lv?kv([['Entitled',F.lv.entitled],['Taken',F.lv.granted],['Remaining',`<b>${F.lv.remaining}</b>`],['Annual',F.lv.annual],['Casual',F.lv.casual],['Sick',F.lv.sick],['Permissions',F.lv.perm],['Absence',F.lv.absence?`<b style="color:var(--crit)">${F.lv.absence}</b>`:0]]):none)+
    sec('Insurance',(F.ins&&Object.keys(F.ins).length)?kv(Object.entries(F.ins).filter(([k,v])=>typeof v!=='object'&&!/number|no\b|wage|salary|nid|national/i.test(k)).map(([k,v])=>[INS_LABEL[k]||k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()),esc(/^\d{4}-\d{2}-\d{2}$/.test(v)?fd(v):v)])):none)+`</div>`);
  parts.push(sec('OD — job description, KPIs and appraisal form',kv([['Job description',e.jd&&e.jd.status==='done'?chip('Delivered '+(e.jd.date?fd(e.jd.date):''),'good'):chip('Not delivered','warn')],['JD in the library',F.jd?esc(F.jd.title):''],['KPIs',e.kpis&&e.kpis.status==='done'?chip('Set '+(e.kpis.date?fd(e.kpis.date):''),'good'):chip('Not set','warn')],['Appraisal form',e.formType?esc(FORM_LABEL[e.formType]||e.formType):'']])+
    (F.gp?`<p class="small" style="margin:8px 0 2px"><b>Global Excellence Project</b></p><div class="row" style="gap:6px">${F.g.deliverables.map(([k,l])=>chip(`${l}: ${GEP_MARK[F.gp[k]||'']}`,F.gp[k]==='done'?'good':F.gp[k]==='pending'?'crit':'')).join('')}</div>${F.gp.notes?`<p class="muted small">${esc(F.gp.notes)}</p>`:''}`:'')));
  parts.push(sec('Performance',(F.ap.length?`<table class="stack"><thead><tr><th>Cycle</th><th>Form</th><th>KPI %</th><th>Competency %</th><th>Rating</th><th>Status</th></tr></thead><tbody>${F.ap.map(a=>{const s=apprSummary(a);return `<tr><td>${esc(a.cycle)}</td><td>${esc(FORM_LABEL[a.form]||a.form)}</td><td>${s.kpi??'—'}</td><td>${s.comp??'—'}</td><td>${s.band?chip(s.band[0],s.band[1]):'—'}</td><td>${esc(a.status||'')}</td></tr>`}).join('')}</tbody></table>`:'')+
    (F.scores.length?`<table class="stack" style="margin-top:8px"><thead><tr><th>Scores sheet</th><th>Score</th><th>Rating</th></tr></thead><tbody>${F.scores.map(s=>`<tr><td>${esc(s.sheet)}</td><td><b>${esc(s.score??'')}</b></td><td>${esc(s.rating||'')}</td></tr>`).join('')}</tbody></table>`:'')+
    (F.sales.length?`<table class="stack" style="margin-top:8px"><thead><tr><th>Sales period</th><th>Target</th><th>Achieved</th><th>%</th></tr></thead><tbody>${F.sales.map(s=>`<tr><td>${esc(s.period)}</td><td>${s.target!=null?s.target.toLocaleString('en-US'):'—'}</td><td>${s.actual!=null?s.actual.toLocaleString('en-US'):'—'}</td><td><b style="color:${s.pct>=100?'var(--good)':s.pct>=90?'var(--warn)':'var(--crit)'}">${s.pct!=null?s.pct+'%':'—'}</b></td></tr>`).join('')}</tbody></table>`:'')||none));
  parts.push(`<div class="grid g2">`+sec('Training',F.tr.length?`<table class="stack"><tbody>${F.tr.map(t=>`<tr><td>${esc(t.title)}</td><td>${fd(t.date)}</td><td>${esc(t.status||'')}</td></tr>`).join('')}</tbody></table>`:none)+
    sec('Travel & tickets',F.tk.length?`<table class="stack"><tbody>${F.tk.slice(0,8).map(t=>`<tr><td>${esc(t.from||'')} → ${esc(t.to||'')}</td><td>${fd(t.departure)}${t.returnDate?' → '+fd(t.returnDate):''}</td><td>${esc(t.status||'')}</td></tr>`).join('')}</tbody></table>`:none)+`</div>`);
  parts.push(`<div class="grid g2">`+sec('How they were hired',F.cand?kv([['Candidate file',`<a href="#" data-cand="${esc(F.cand._id)}">${esc(F.cand.name)}</a>`],['Recruiter',esc(recName(F.cand.recruiter))],['Channel',esc(F.cand.channel||'')],['First contact',fd(startDateOf(F.cand))],['Hiring decision',fd(decisionDateOf(F.cand))],['Interviews',(F.cand.stages||[]).map(s=>`${esc(s.label)}${s.result?' · '+esc(s.result):''}${s.score!=null?' · '+s.score:''}`).join('<br>')]]):none)+
    sec('Self-service requests',F.req.length?`<table class="stack"><tbody>${F.req.slice(0,10).map(s=>`<tr><td>${fdt(s.created_at)}</td><td>${esc(FORMS.DEFS.ess.summary(s.data||{}))}</td><td>${s.status==='new'?chip('New','gold'):chip('Done','good')}</td></tr>`).join('')}</tbody></table>`:none)+`</div>`);
  if(F.ex.length)parts.push(sec('Exit interview',F.ex.map(x=>kv([['Last day',fd(x.date)],['Reason',esc(x.reason||'')],['Score',x.total80!=null?x.total80+' / 80':''],['Why leaving',esc(x.whyLeave||'')]])).join('')));
  parts.push(`<p class="muted small" style="margin-top:10px">Salaries, national ID and insurance numbers are not kept in the system.</p>`);
  return parts.join('');
}
function empReportSheets(e){const F=empFacts(e);return [
  {name:'Employee',rows:[{Code:e.code,Name:e.name,'Job title':e.title,Department:e.dept,Branch:e.branch,'Hiring date':e.hireDate||'',Status:e.status||'',Contract:e.contractType||'','Contract ends':e.contractEnd||'','Probation ends':e.probationEnd||'',Gender:e.gender||'',Nationality:e.nationality||'',Education:e.education||'','Leave remaining':F.lv?F.lv.remaining:'','JD':e.jd&&e.jd.status==='done'?'Delivered':'','KPIs':e.kpis&&e.kpis.status==='done'?'Set':''}]},
  {name:'Appraisals',rows:F.ap.map(a=>{const s=apprSummary(a);return {Cycle:a.cycle,Form:FORM_LABEL[a.form]||a.form,'KPI %':s.kpi??'','Competency %':s.comp??'',Rating:s.band?s.band[0]:'',Status:a.status||''}}).concat(F.scores.map(s=>({Cycle:s.sheet,Form:'Uploaded sheet','KPI %':s.score??'',Rating:s.rating||''})))},
  {name:'Sales',rows:F.sales.map(s=>({Period:s.period,Target:s.target,Achieved:s.actual,'%':s.pct}))},
  {name:'Tickets',rows:F.tk.map(t=>({From:t.from||'',To:t.to||'',Departure:t.departure||'',Return:t.returnDate||'',Status:t.status||''}))},
  {name:'Training',rows:F.tr.map(t=>({Training:t.title,Date:t.date||'',Status:t.status||''}))}]}

/* ---------- Personnel → Self-service requests (from the employee app) ---------- */
function peRequests(w){
  const rs=(S.subs||[]).filter(s=>s.form==='ess').sort((a,b)=>b.created_at-a.created_at);const link=publicBase()+'employee.html';
  w.innerHTML=`<div class="card pad" style="margin-bottom:14px"><div class="row"><div style="flex:1;min-width:260px"><b>Employee self-service app</b><div class="muted small">Employees open this link on their phone and press <b>Add to Home Screen</b> (iPhone: Share → Add to Home Screen · Android: ⋮ → Install app). Requests land here.</div></div><input readonly value="${esc(link)}" style="max-width:360px"><button class="btn" id="ecp">Copy link</button><a class="btn" href="employee.html" target="_blank" rel="noopener">Open</a></div></div>
  <div class="kpis"><div class="kpi hero"><div class="l">New requests</div><div class="v">${rs.filter(s=>s.status==='new').length}</div></div>${FORMS.ESS_TYPES.slice(0,4).map(t=>`<div class="kpi"><div class="l">${esc(t[1].split('(')[0])}</div><div class="v">${rs.filter(s=>(s.data||{}).type===t[0]).length}</div></div>`).join('')}</div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Received</th><th>Employee</th><th>Request</th><th>Details</th><th>Status</th><th></th></tr></thead><tbody>${rs.map(s=>{const d=s.data||{};const e=findEmp(d.code,d.name);return `<tr><td>${fdt(s.created_at)}</td><td><span class="nm">${esc(d.name||'')}</span><div class="muted small">${esc(d.code||'')} ${e?'':'· not matched'}</div></td><td>${esc((FORMS.ESS_TYPES.find(t=>t[0]===d.type)||[])[1]||d.type||'')}</td><td class="small">${esc([d.leaveType,d.from&&`${d.from} → ${d.to||''}`,d.days&&d.days+' days',d.addressedTo,d.route,d.travelDate,d.amount,d.details].filter(Boolean).join(' · ').slice(0,160))}</td><td>${s.status==='new'?chip('New','gold'):chip('Done','good')}</td><td style="text-align:end;white-space:nowrap"><button class="btn sm" data-v="${esc(s.id)}">Open</button>${s.status==='new'?` <button class="btn sm pri" data-ok="${esc(s.id)}">${d.type==='ticket'?'Book ticket':'Mark done'}</button>`:''}${e?` <button class="btn sm" data-e="${esc(e._id)}">Report</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="6"><div class="empty"><b>No requests yet</b>Share the employee app link.</div></td></tr>'}</tbody></table></div></div>`;
  $('#ecp',w).onclick=()=>copyText(link);
  $$('[data-v]',w).forEach(b=>b.onclick=()=>viewSubmission(rs.find(s=>s.id===b.dataset.v)));
  $$('[data-e]',w).forEach(b=>b.onclick=()=>{ER.id=b.dataset.e;ER.q=S.emps.get(ER.id).name;location.hash='personnel-report'});
  $$('[data-ok]',w).forEach(b=>b.onclick=async()=>{const s=rs.find(x=>x.id===b.dataset.ok);const d=s.data||{};
    if(d.type==='ticket'&&typeof editTicket==='function'){const e=findEmp(d.code,d.name);editTicket({status:'Requested',type:'Annual leave',trip:'Return',requestedAt:Date.now(),name:e?e.name:d.name,empId:e?e._id:null,departure:d.travelDate||'',returnDate:d.returnDate||'',notes:[d.route,d.details].filter(Boolean).join(' · ')})}
    await SUBS.update(s.id,{status:'processed'});log(`Self-service request done: ${d.name} · ${d.type}`);toast('Request marked done')});
}

/* ---------- Performance: tabs for sales achievement and score sheets ---------- */
const PFX={tab:'appraisals'};
const _vPerfBase=vPerf;
vPerf=function(v,sub){
  if(sub)PFX.tab=sub;if(!['appraisals','sales','scores'].includes(PFX.tab))PFX.tab='appraisals';
  const tabs=`<div class="tabs">${[['appraisals','Appraisals'],['sales','Sales achievement'],['scores','Score sheets']].map(([k,l])=>`<button data-t="${k}" class="${PFX.tab===k?'on':''}">${l}</button>`).join('')}</div>`;
  if(PFX.tab==='appraisals'){_vPerfBase(v);v.insertAdjacentHTML('afterbegin',tabs)}
  else{setTop('Performance',PFX.tab==='sales'?'Upload the sales achievement sheet — the system reads it by itself':'Upload any appraisal scores sheet — ratings, distribution and departments in one view');v.innerHTML=tabs+'<div id="pfw"></div>';(PFX.tab==='sales'?perfSales:perfScores)($('#pfw',v))}
  $$('.tabs [data-t]',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='appraisals'?'performance':'performance-'+b.dataset.t);
};
/* sales */
const SL={period:'',country:'',team:''};
function salesOf(e){const s=kb('sales');if(!s)return [];return Object.entries(s.periods||{}).map(([p,P])=>{const r=(P.rows||[]).find(x=>x.empId===e._id||(x.code&&String(x.code).toLowerCase()===String(e.code).toLowerCase())||nameMatch(x.name||'',e.name));return r?{period:p,...r}:null}).filter(Boolean).sort((a,b)=>String(b.period).localeCompare(a.period))}
function perfSales(w){
  const s=kb('sales')||{periods:{}};const ps=Object.keys(s.periods).sort().reverse();if(!SL.period||!s.periods[SL.period])SL.period=ps[0]||'';
  const P=s.periods[SL.period];
  const head=`<div class="filters">${ps.length?`<select id="sp">${opt(ps.map(p=>[p,s.periods[p].label?`${p} · ${s.periods[p].label}`:p]),SL.period)}</select>`:''}${P?`<select id="sc"><option value="">All countries</option>${opt(uniq(P.rows.map(r=>r.country)),SL.country)}</select><select id="st"><option value="">All teams</option>${opt(uniq(P.rows.map(r=>r.team)),SL.team)}</select>`:''}<span style="flex:1"></span><button class="btn pri" id="su">${ic('up')}Upload sales sheet</button>${P?`<button class="btn" id="sx">${ic('dl')}Excel</button><button class="btn" id="sdl">${ic('trash')}</button>`:''}</div>`;
  if(!P){w.innerHTML=head+`<div class="card pad empty"><b>No sales sheet yet</b>Upload an Excel sheet with the reps' <b>name or code</b>, <b>target</b> and <b>achieved</b> (or achievement %). Country, team / manager and product columns are read too.</div>`;$('#su',w).onclick=()=>uploadSales();return}
  const rs=P.rows.filter(r=>(!SL.country||r.country===SL.country)&&(!SL.team||r.team===SL.team));
  const tT=rs.reduce((a,r)=>a+(r.target||0),0),tA=rs.reduce((a,r)=>a+(r.actual||0),0);const tot=tT?Math.round(tA*100/tT):(rs.length?Math.round(rs.reduce((a,r)=>a+(r.pct||0),0)/rs.length):null);
  const band=p=>p==null?'':p>=100?'good':p>=90?'warn':'crit';
  const grp=k=>uniq(rs.map(r=>r[k])).map(g=>{const x=rs.filter(r=>r[k]===g);const t=x.reduce((a,r)=>a+(r.target||0),0),ac=x.reduce((a,r)=>a+(r.actual||0),0);return [g,t?Math.round(ac*100/t):Math.round(x.reduce((a,r)=>a+(r.pct||0),0)/x.length)]}).sort((a,b)=>b[1]-a[1]);
  w.innerHTML=head+`<div class="kpis"><div class="kpi hero"><div class="l">Achievement · ${esc(SL.period)}</div><div class="v" style="color:var(--${band(tot)||'ink'})">${tot??'—'}%</div><div class="n">${tT?`${Math.round(tA).toLocaleString('en-US')} of ${Math.round(tT).toLocaleString('en-US')}`:''}</div></div><div class="kpi"><div class="l">Reps at 100%+</div><div class="v">${rs.filter(r=>r.pct>=100).length}</div><div class="n">of ${rs.length}</div></div><div class="kpi"><div class="l">90–99%</div><div class="v">${rs.filter(r=>r.pct>=90&&r.pct<100).length}</div></div><div class="kpi"><div class="l">Below 90%</div><div class="v" style="color:var(--crit)">${rs.filter(r=>r.pct!=null&&r.pct<90).length}</div></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>By country</h3>${barsHTML(grp('country').filter(x=>x[0]),{fmt:x=>x+'%'})}</div><div class="card pad"><h3>By team / manager</h3>${barsHTML(grp('team').filter(x=>x[0]),{fmt:x=>x+'%'})}</div></div>
  ${ps.length>1?`<div class="card pad" style="margin-bottom:14px"><h3>Trend</h3>${barsHTML(ps.slice().reverse().map(p=>{const x=s.periods[p].rows;const t=x.reduce((a,r)=>a+(r.target||0),0),ac=x.reduce((a,r)=>a+(r.actual||0),0);return [p,t?Math.round(ac*100/t):Math.round(x.reduce((a,r)=>a+(r.pct||0),0)/(x.length||1))]}),{fmt:x=>x+'%'})}</div>`:''}
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Rep</th><th>Country</th><th>Team / manager</th>${P.rows.some(r=>r.product)?'<th>Product</th>':''}<th>Target</th><th>Achieved</th><th>%</th></tr></thead><tbody>${rs.slice().sort((a,b)=>(b.pct??-1)-(a.pct??-1)).map((r,i)=>`<tr class="${r.empId?'click':''}" ${r.empId?`data-e="${esc(r.empId)}"`:''}><td class="muted">${i+1}</td><td><span class="nm">${esc(r.name||'')}</span><div class="muted small">${esc(r.code||'')}${r.empId?'':' · not matched to an employee'}</div></td><td>${esc(r.country||'')}</td><td>${esc(r.team||'')}</td>${P.rows.some(x=>x.product)?`<td>${esc(r.product||'')}</td>`:''}<td>${r.target!=null?r.target.toLocaleString('en-US'):'—'}</td><td>${r.actual!=null?r.actual.toLocaleString('en-US'):'—'}</td><td>${r.pct!=null?chip(r.pct+'%',band(r.pct)):'—'}</td></tr>`).join('')}</tbody></table></div></div><p class="muted small">${esc(P.source||'')} · uploaded ${fd(P.loaded)}</p>`;
  $('#su',w).onclick=()=>uploadSales();
  $('#sp',w).onchange=e=>{SL.period=e.target.value;perfSales(w)};$('#sc',w).onchange=e=>{SL.country=e.target.value;perfSales(w)};$('#st',w).onchange=e=>{SL.team=e.target.value;perfSales(w)};
  $('#sx',w).onclick=()=>downloadXLSX(`Sales achievement ${SL.period}.xlsx`,[{name:'Sales',rows:rs.map(r=>({Rep:r.name,Code:r.code||'',Country:r.country||'',Team:r.team||'',Product:r.product||'',Target:r.target,Achieved:r.actual,'Achievement %':r.pct}))}]);
  $('#sdl',w).onclick=async()=>{if(!await confirmBox('Remove period',`Remove the sales sheet for <b>${esc(SL.period)}</b>?`,'Remove',true))return;const p={...s.periods};delete p[SL.period];await put('kb','sales',{...s,periods:p});SL.period='';perfSales(w)};
  $$('[data-e]',w).forEach(r=>r.onclick=()=>{ER.id=r.dataset.e;ER.q=S.emps.get(ER.id).name;location.hash='personnel-report'});
}
function uploadSales(){
  const m=openModal({title:'Upload a sales achievement sheet',body:`<div class="grid g2">${fld('Period',inp('period',todayISO().slice(0,7),'month'))}${fld('Label (optional)',inp('label','','text','placeholder="e.g. Q4 2026 · Niger"'))}</div><div class="drop" id="sdz" style="margin-top:12px"><b>Drop the Excel sheet here</b><span class="muted small">Columns are found by their names: name / code, target, achieved or actual, %, country, team or manager, product</span><input type="file" hidden accept=".xlsx,.xls,.csv"></div><p id="sm" class="small"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  dropzone($('#sdz',m),async f=>{const rows=await readSheetRows(f);if(!rows.length){$('#sm',m).textContent='The sheet looks empty.';return}const hd=Object.keys(rows[0]);
    const cc=pickCol(hd,[/^(code|emp.* code|employee code|id|matricule|الكود|كود)/,/code/]);const c={code:cc,name:pickCol(hd,[/name|^nom|الاسم|اسم/,/^(rep|employee|med.* rep|mr)/],[cc]),target:pickCol(hd,[/target|objectif|التارجت|المستهدف/]),actual:pickCol(hd,[/^(achieved|actual|sales|réalis|المحقق|المبيعات)/,/^(?!.*%)(?!.*percent).*(achiev|actual|réalis)/]),pct:pickCol(hd,[/%/,/percent|نسبة|taux/]),country:pickCol(hd,[/country|pays|الدولة|branch/]),team:pickCol(hd,[/team|manager|supervisor|district|area|region|المدير|الفريق/]),product:pickCol(hd,[/product|line|brand|المنتج/])};
    if(c.actual&&c.actual===c.pct)c.pct=null;
    if(!c.name&&!c.code){$('#sm',m).textContent='Could not find a name or code column.';return}
    const out=rows.map(r=>{const name=c.name?String(r[c.name]||'').trim():'',code=c.code?String(r[c.code]||'').trim():'';if(!name&&!code)return null;if(/total|الإجمالي|grand/i.test(name))return null;
      const target=c.target?num(r[c.target]):null,actual=c.actual?num(r[c.actual]):null;let p=c.pct?num(r[c.pct]):null;if(p!=null&&p<=3)p=p*100;if(p==null&&target)p=actual!=null?actual*100/target:null;
      const e=findEmp(code,name);return {name:name||(e&&e.name)||'',code:code||(e&&e.code)||'',empId:e?e._id:null,target,actual,pct:p!=null?Math.round(p):null,country:c.country?String(r[c.country]||'').trim():(e?e.branch:''),team:c.team?String(r[c.team]||'').trim():'',product:c.product?String(r[c.product]||'').trim():''}}).filter(Boolean);
    const per=$('[name=period]',m).value||todayISO().slice(0,7);const s=kb('sales')||{periods:{}};
    await put('kb','sales',{...s,periods:{...s.periods,[per]:{label:$('[name=label]',m).value,rows:out,source:f.name,loaded:todayISO()}}});
    SL.period=per;$('#sm',m).innerHTML=`<b>${out.length}</b> reps loaded · ${out.filter(r=>r.empId).length} matched to employees. Columns used: ${Object.entries(c).filter(([,v])=>v).map(([k,v])=>`${k} = “${esc(v)}”`).join(', ')}`;toast('Sales sheet loaded');log(`Sales achievement uploaded: ${per} (${out.length} reps)`)});
}
/* score sheets */
const SC={sheet:'',dept:''};
function scoresOf(e){const s=kb('perfscores');if(!s)return [];return Object.entries(s.sheets||{}).map(([k,P])=>{const r=(P.rows||[]).find(x=>x.empId===e._id||nameMatch(x.name||'',e.name));return r?{sheet:k,...r}:null}).filter(Boolean).sort((a,b)=>String(b.sheet).localeCompare(a.sheet))}
function perfScores(w){
  const s=kb('perfscores')||{sheets:{}};const ks=Object.keys(s.sheets).sort().reverse();if(!SC.sheet||!s.sheets[SC.sheet])SC.sheet=ks[0]||'';const P=s.sheets[SC.sheet];
  const head=`<div class="filters">${ks.length?`<select id="ss">${opt(ks,SC.sheet)}</select>`:''}${P?`<select id="sd"><option value="">All departments</option>${opt(uniq(P.rows.map(r=>r.dept)),SC.dept)}</select>`:''}<span style="flex:1"></span><button class="btn pri" id="su">${ic('up')}Upload scores sheet</button>${P?`<button class="btn" id="sx">${ic('dl')}Excel</button><button class="btn" id="sdl">${ic('trash')}</button>`:''}</div>`;
  if(!P){w.innerHTML=head+`<div class="card pad empty"><b>No score sheet yet</b>Upload the appraisal results (name or code, final score, rating). The system reads the columns by itself and links every row to the employee.</div>`;$('#su',w).onclick=uploadScores;return}
  const rs=P.rows.filter(r=>!SC.dept||r.dept===SC.dept);const sc=rs.map(r=>r.score).filter(x=>x!=null);const avg=sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length*10)/10:null;
  const rating=r=>r.rating||(r.score==null?'':(kpiBand(r.score)||[''])[0]);
  const dist=countBy(rs,rating).filter(x=>x[0]&&x[0]!=='—');
  const byD=uniq(rs.map(r=>r.dept)).map(d=>{const x=rs.filter(r=>r.dept===d).map(r=>r.score).filter(v=>v!=null);return [d,x.length?Math.round(x.reduce((a,b)=>a+b,0)/x.length):0]}).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]);
  w.innerHTML=head+`<div class="kpis"><div class="kpi hero"><div class="l">Average score · ${esc(SC.sheet)}</div><div class="v">${avg??'—'}</div><div class="n">${rs.length} employees</div></div><div class="kpi"><div class="l">Highest</div><div class="v">${sc.length?Math.max(...sc):'—'}</div></div><div class="kpi"><div class="l">Lowest</div><div class="v">${sc.length?Math.min(...sc):'—'}</div></div><div class="kpi"><div class="l">Matched to employees</div><div class="v">${pct(rs.filter(r=>r.empId).length,rs.length)}%</div></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Rating distribution</h3>${barsHTML(dist)}</div><div class="card pad"><h3>Average by department</h3>${barsHTML(byD)}</div></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Employee</th><th>Department</th><th>Score</th><th>Rating</th></tr></thead><tbody>${rs.slice().sort((a,b)=>(b.score??-1)-(a.score??-1)).map((r,i)=>`<tr class="${r.empId?'click':''}" ${r.empId?`data-e="${esc(r.empId)}"`:''}><td class="muted">${i+1}</td><td><span class="nm">${esc(r.name)}</span><div class="muted small">${esc(r.code||'')}${r.empId?'':' · not matched'}</div></td><td>${esc(r.dept||'')}</td><td><b>${r.score??'—'}</b></td><td>${esc(rating(r))}</td></tr>`).join('')}</tbody></table></div></div><p class="muted small">${esc(P.source||'')} · uploaded ${fd(P.loaded)}</p>`;
  $('#su',w).onclick=uploadScores;$('#ss',w).onchange=e=>{SC.sheet=e.target.value;perfScores(w)};$('#sd',w).onchange=e=>{SC.dept=e.target.value;perfScores(w)};
  $('#sx',w).onclick=()=>downloadXLSX(`Performance scores ${SC.sheet}.xlsx`,[{name:'Scores',rows:rs.map(r=>({Employee:r.name,Code:r.code||'',Department:r.dept||'',Score:r.score,Rating:rating(r)}))}]);
  $('#sdl',w).onclick=async()=>{if(!await confirmBox('Remove sheet',`Remove <b>${esc(SC.sheet)}</b>?`,'Remove',true))return;const p={...s.sheets};delete p[SC.sheet];await put('kb','perfscores',{...s,sheets:p});SC.sheet='';perfScores(w)};
  $$('[data-e]',w).forEach(r=>r.onclick=()=>{ER.id=r.dataset.e;ER.q=S.emps.get(ER.id).name;location.hash='personnel-report'});
}
function uploadScores(){
  const m=openModal({title:'Upload a performance scores sheet',body:`${fld('Name of this sheet',inp('nm',`${S.settings.cycle||new Date().getFullYear()+' Annual'}`))}<div class="drop" id="pdz" style="margin-top:12px"><b>Drop the Excel sheet here</b><span class="muted small">Columns are found by their names: name / code, department, score / total / %, rating</span><input type="file" hidden accept=".xlsx,.xls,.csv"></div><p id="pm" class="small"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  dropzone($('#pdz',m),async f=>{const rows=await readSheetRows(f);if(!rows.length){$('#pm',m).textContent='The sheet looks empty.';return}const hd=Object.keys(rows[0]);
    const cc=pickCol(hd,[/^(code|emp.* code|employee code|id|matricule|الكود|كود)/,/code/]);const c={code:cc,name:pickCol(hd,[/name|^nom|الاسم|اسم/,/^(employee|emp)/],[cc]),dept:pickCol(hd,[/dep|إدار|قسم/]),score:pickCol(hd,[/final|overall|total|score|result|%|الدرجة|النتيجة/]),rating:pickCol(hd,[/rating|band|grade|التقدير/])};
    if(!c.name&&!c.code){$('#pm',m).textContent='Could not find a name or code column.';return}
    const out=rows.map(r=>{const name=c.name?String(r[c.name]||'').trim():'',code=c.code?String(r[c.code]||'').trim():'';if(!name&&!code)return null;let sc=c.score?num(r[c.score]):null;if(sc!=null&&sc<=1.5&&sc>0)sc=Math.round(sc*1000)/10;const e=findEmp(code,name);
      return {name:name||(e&&e.name)||'',code:code||(e&&e.code)||'',empId:e?e._id:null,dept:c.dept?String(r[c.dept]||'').trim():(e?e.dept:''),score:sc,rating:c.rating?String(r[c.rating]||'').trim():''}}).filter(Boolean);
    const nm=$('[name=nm]',m).value||f.name;const s=kb('perfscores')||{sheets:{}};await put('kb','perfscores',{...s,sheets:{...s.sheets,[nm]:{rows:out,source:f.name,loaded:todayISO()}}});SC.sheet=nm;
    $('#pm',m).innerHTML=`<b>${out.length}</b> rows loaded · ${out.filter(r=>r.empId).length} matched to employees.`;toast('Scores loaded');log(`Performance scores uploaded: ${nm} (${out.length})`)});
}

/* ---------- Forms page: add the survey + self-service forms to the list ---------- */
if(!FORM_KEYS.includes('ess')){FORM_KEYS.push('ess');FORM_USE.ess='Employees send leave, letter, ticket and data requests from their phone'}
{const _vs=viewSubmission;viewSubmission=async function(s){if(s&&s.form==='survey'){SV.id=s.ref||(s.data||{})._sid;SV.tab='answers';location.hash='surveys';return}return _vs(s)}}
