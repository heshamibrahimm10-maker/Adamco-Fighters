/* ============ Recruitment: recruiter hires · time to fill / hire · manpower plan · matches for a vacancy · manager links ============ */
const REC_ALIAS={'r.y':'Rodaina Yasser','rodaina':'Rodaina Yasser','rodaina yasser':'Rodaina Yasser','l.t':'Lougine Tarek','lougine':'Lougine Tarek','lougine tarek':'Lougine Tarek','m.s':'Mohamed Samir','mohamed':'Mohamed Samir','samir':'Mohamed Samir','mohamed samir':'Mohamed Samir','mira':'Mira Anwar','mira anwar':'Mira Anwar','m.a':'Mira Anwar','hesham':'Hesham Ibrahim','h.i':'Hesham Ibrahim','sara':'Sara Maher','s.m':'Sara Maher','shahd':'Shahd','mane':'Mani Kane','mani':'Mani Kane','prosper':'Prosper Tindano'};
const recName=r=>{const k=String(r||'').trim().toLowerCase().replace(/\.$/,'');return REC_ALIAS[k]||(r?String(r).trim():'Not recorded')};
const isHired=c=>c.status==='Hired'||c.status==='Offer Accepted'||!!c.hire;
const lastStageDate=c=>(c.stages||[]).map(s=>s.date).filter(Boolean).sort().slice(-1)[0]||null;
const tsISO=t=>{if(!t)return null;const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
function hireDateOf(c){return (c.hire&&(c.hire.joinDate||tsISO(c.hire.sentAt)))||c.hiredAt||lastStageDate(c)||c.interviewDate||c.phoneDate||null}
function joinedEmp(c){if(c.hire&&c.hire.empId&&S.emps.get(c.hire.empId))return S.emps.get(c.hire.empId);return list('emps').find(e=>nameMatch(e.name,c.name))||null}
/* the day the person actually joined (HR Master hiring date), else the hiring decision recorded in the system — never a guess */
function decisionDateOf(c){const e=joinedEmp(c);return (c.hire&&c.hire.joinDate)||(e&&e.hireDate&&e.hireDate>=(startDateOf(c)||'')?e.hireDate:null)||(c.hire&&tsISO(c.hire.sentAt))||c.offerAt||null}
const yearSort=a=>uniq(a).sort((x,y)=>(/^\d{4}$/.test(y)?+y:0)-(/^\d{4}$/.test(x)?+x:0));
const startDateOf=c=>c.phoneDate||c.appliedAt||(c.createdAt?tsISO(c.createdAt):null)||c.interviewDate||null;
const yearOf=c=>c.dbYear||String(hireDateOf(c)||'').slice(0,4);

/* ---------- full recruitment shell with the new tabs ---------- */
const TA_TABS=[['jobs','Jobs'],['calls','Phone interviews'],['week','Interview week'],['map','MAP'],['board','Pipeline'],['applications','Applications'],['database','Database'],['hires','Hires by recruiter'],['ttf','Time to fill & hire'],['manpower','Manpower plan'],['analytics','Dashboard']];
vRecruit=function(v,sub){
  if(sub)TA.tab=sub;
  if(!TA_TABS.some(t=>t[0]===TA.tab))TA.tab=TA.tab==='candidates'?'database':'jobs';
  const nApp=(S.subs||[]).filter(s=>s.form==='application'&&s.status==='new').length;
  const nReq=(S.subs||[]).filter(s=>s.form==='hiring-request'&&s.status==='new').length;
  const wk=weekStart(todayISO());const nWeek=allCalls().filter(c=>c.result==='Accepted'&&c.ivDate&&c.ivDate>=wk&&c.ivDate<=addDays(wk,6)&&!c.attended).length;
  setTop('Recruitment','Jobs, phone interviews, the MAP, hires, time to fill and the manpower plan',`<button class="btn" id="mgrL">${ic('send')}Links for managers</button><button class="btn" id="addVac">${ic('plus')}Job</button><button class="btn" id="addCall">${ic('plus')}Call</button><button class="btn pri" id="addCand">${ic('plus')}Candidate</button>`);
  v.innerHTML=`<div class="tabs">${TA_TABS.map(([k,l])=>`<button data-t="${k}" class="${TA.tab===k?'on':''}">${l}${k==='applications'&&nApp?`<span class="cnt">${nApp}</span>`:''}${k==='manpower'&&nReq?`<span class="cnt">${nReq}</span>`:''}${k==='week'&&nWeek?`<span class="cnt" style="background:var(--teal)">${nWeek}</span>`:''}</button>`).join('')}</div><div id="tav"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>{location.hash=b.dataset.t==='jobs'?'recruitment':'recruitment-'+b.dataset.t});
  $('#addCand').onclick=()=>editCand();$('#addVac').onclick=()=>editVac();$('#addCall').onclick=()=>editCall();$('#mgrL').onclick=managerLinks;
  const w=$('#tav');
  ({jobs:x=>{taJobs(x);addMatchButtons(x)},map:taMap,calls:taCalls,week:taWeek,board:taBoard,applications:taApps,database:taDatabase,hires:taHires,ttf:taTTF,manpower:taManpower,
    analytics:x=>{taDash(x);x.insertAdjacentHTML('afterbegin',`<h3 style="font-size:15px;margin:0 0 10px">Phone interviews</h3>${callsDash()}<h3 style="font-size:15px;margin:16px 0 10px">Interviews database</h3>`)}})[TA.tab](w);
};

/* ---------- links the HR team sends to managers ---------- */
function managerLinks(){
  const live=BE.mode==='supabase';
  const L=[['hiring-request','ar','Hiring Request Form (English + عربي)','Managers ask for a new hire — it lands in Manpower plan'],['hiring-request','fr','Hiring Request Form (English + Français)','For the Africa managers'],['candidate-eval','en','Candidate Evaluation Form (any candidate)','For one candidate, open the candidate on the MAP → stage cell → “Send to manager”']];
  const m=openModal({title:'Links for managers',wide:true,body:`${live?'':`<div class="banner">The links work in the GitHub version of the system.</div>`}${L.map(([f,lg,t,u])=>{const link=formLink(f,{lang:lg});return `<div class="card pad" style="margin-bottom:10px"><b>${esc(t)}</b><div class="muted small" style="margin:2px 0 8px">${esc(u)}</div><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(link)}"><button class="btn" data-cp="${esc(link)}">Copy</button><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Open</a></div></div>`}).join('')}`,foot:`<button class="btn" data-close>Close</button>`});
  $$('[data-cp]',m).forEach(b=>b.onclick=()=>copyText(b.dataset.cp));
}
/* a per-candidate evaluation link for the interviewer of one MAP stage */
function stageLinkDialog(c,col){
  const link=formLink('candidate-eval',{ref:c._id,p_name:c.name||'',p_position:c.job||'',p_department:c.dept||'',p_location:c.country||'',p_stage:col||'',p_date:todayISO()});
  const m=openModal({title:`Send the ${col||''} evaluation to the interviewer`,body:`<p class="muted small" style="margin-top:0">The manager opens this link, rates <b>${esc(c.name)}</b> and presses Send. The score lands in the <b>${esc(col||'')}</b> cell of the MAP by itself.</p><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(link)}"><button class="btn" id="cp">Copy</button></div><p class="small" style="margin-bottom:0"><a href="https://wa.me/?text=${encodeURIComponent(`Please evaluate ${c.name} (${c.job||''}): ${link}`)}" target="_blank" rel="noopener">Send by WhatsApp</a> · <a href="mailto:?subject=${encodeURIComponent('Candidate evaluation · '+c.name)}&body=${encodeURIComponent(`Dear manager,\n\nPlease fill the evaluation for ${c.name} (${c.job||''}):\n${link}\n\nThank you,\nHR`)}">Send by email</a></p>`,foot:`<button class="btn" data-close>Close</button>`});
  $('#cp',m).onclick=()=>copyText(link);
}
// add “Send to manager” to the MAP stage dialog
{const _mcd=mapCellDialog;mapCellDialog=function(id,col,...rest){const r=_mcd(id,col,...rest);setTimeout(()=>{const m=modalStack[modalStack.length-1];const c=S.cands.get(id);if(!m||!c||col==='CEO'||col==='Overall'||$('#sendMgr',m))return;const sff=$('#sff',m);if(sff)sff.insertAdjacentHTML('beforebegin',`<button class="btn sm" id="sendMgr">${ic('send')}Send to manager</button>`);const b=$('#sendMgr',m);if(b)b.onclick=()=>stageLinkDialog(c,col)},30);return r}}
// public evaluations come in with the candidate id — record them on the MAP by themselves
{let busy=false;const seen=new Set;
 function autoEvals(){if(busy||!S.subs||viewOnlyMe()||!(isAdminMe()||myAccess().includes('Talent Acquisition')))return;
  const todo=S.subs.filter(s=>s.form==='candidate-eval'&&s.status==='new'&&s.ref&&S.cands.get(s.ref)&&!seen.has(s.id));if(!todo.length)return;busy=true;
  (async()=>{for(const s of todo){seen.add(s.id);try{await processEval(s,s.ref)}catch(e){console.warn(e)}}busy=false})()}
 const _r=window.render;window.render=function(){_r();setTimeout(autoEvals,400)};}

/* ---------- Hires by recruiter ---------- */
const HR3={year:'',from:'',to:'',rec:'',country:'',open:''};
function taHires(w){
  const hires=allCands().filter(isHired).map(c=>({c,rec:recName(c.recruiter||c.piBy),date:hireDateOf(c),year:yearOf(c)}));
  const years=yearSort(hires.map(h=>h.year));if(!HR3.year&&!HR3.from)HR3.year=years[0]||'';
  const draw=()=>{const rs=hires.filter(h=>(!HR3.year||h.year===HR3.year)&&(!HR3.from||(h.date||'')>=HR3.from)&&(!HR3.to||(h.date||'')<=HR3.to)&&(!HR3.rec||h.rec===HR3.rec)&&(!HR3.country||norm(h.c.country).includes(norm(HR3.country))));
    const by=countBy(rs,h=>h.rec);const top=by[0];
    const byM=new Map;rs.forEach(h=>{const m=String(h.date||'').slice(0,7);if(m)byM.set(m,(byM.get(m)||0)+1)});
    $('#hrw',w).innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Hires</div><div class="v">${rs.length}</div><div class="n">${HR3.year||'selected period'}</div></div><div class="kpi"><div class="l">Recruiters</div><div class="v">${by.length}</div></div><div class="kpi"><div class="l">Top recruiter</div><div class="v" style="font-size:20px">${top?esc(top[0]):'—'}</div><div class="n">${top?top[1]+' hires':''}</div></div><div class="kpi"><div class="l">Average per recruiter</div><div class="v">${by.length?Math.round(rs.length/by.length*10)/10:0}</div></div></div>
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Hires per recruiter</h3>${barsHTML(by)}</div><div class="card pad"><h3>Hires per month</h3>${barsHTML([...byM].sort())}</div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Recruiter</th><th>Hires</th><th>Jobs filled</th><th>Countries</th><th></th></tr></thead><tbody>
    ${by.map(([r,n])=>{const mine=rs.filter(h=>h.rec===r);return `<tr class="click" data-r="${esc(r)}"><td><b>${esc(r)}</b></td><td><b>${n}</b></td><td class="small">${esc(countBy(mine,h=>h.c.job).slice(0,4).map(([j,k])=>`${j}${k>1?' ×'+k:''}`).join(', '))}${countBy(mine,h=>h.c.job).length>4?'…':''}</td><td class="small">${esc(uniq(mine.map(h=>h.c.country)).join(', '))}</td><td style="text-align:end">${HR3.open===r?'▲':'▼'}</td></tr>
     ${HR3.open===r?`<tr><td colspan="5" style="background:var(--panel2)"><table class="stack"><thead><tr><th>Candidate</th><th>Job</th><th>Country</th><th>Hired</th><th>Status</th></tr></thead><tbody>${mine.sort((a,b)=>String(b.date).localeCompare(a.date)).map(h=>`<tr class="click" data-c="${esc(h.c._id)}"><td class="nm">${esc(h.c.name)}</td><td>${esc(h.c.job)}</td><td>${esc(h.c.country||'')}</td><td>${fd(h.date)}</td><td>${stChip(h.c.status)}</td></tr>`).join('')}</tbody></table></td></tr>`:''}`}).join('')||'<tr><td colspan="5"><div class="empty"><b>No hires in this period</b>Hires are candidates marked Offer Accepted or Hired.</div></td></tr>'}</tbody></table></div></div>`;
    $$('[data-r]',w).forEach(r=>r.onclick=()=>{HR3.open=HR3.open===r.dataset.r?'':r.dataset.r;draw()});
    $$('[data-c]',w).forEach(r=>r.onclick=e=>{e.stopPropagation();openCand(r.dataset.c)});
    return rs;
  };
  w.innerHTML=`<div class="filters"><select id="hy"><option value="">All years</option>${opt(years,HR3.year)}</select><label class="small muted">From</label><input type="date" id="hf" value="${HR3.from}" style="width:auto"><label class="small muted">To</label><input type="date" id="ht" value="${HR3.to}" style="width:auto"><select id="hr"><option value="">All recruiters</option>${opt(uniq(hires.map(h=>h.rec)),HR3.rec)}</select><select id="hc"><option value="">All countries</option>${opt(['Egypt','Niger','Burkina','Mali'],HR3.country)}</select><span style="flex:1"></span><button class="btn" id="hx">${ic('dl')}Excel report</button><button class="btn" id="hp">${ic('pdf')}PDF</button></div><div id="hrw"></div>`;
  const go=()=>{HR3.year=$('#hy',w).value;HR3.from=$('#hf',w).value;HR3.to=$('#ht',w).value;HR3.rec=$('#hr',w).value;HR3.country=$('#hc',w).value;draw()};
  ['#hy','#hf','#ht','#hr','#hc'].forEach(s=>$(s,w).onchange=go);
  $('#hx',w).onclick=()=>{const rs=draw();downloadXLSX(`Hires by recruiter ${HR3.year||todayISO()}.xlsx`,[{name:'Summary',rows:countBy(rs,h=>h.rec).map(([r,n])=>({Recruiter:r,Hires:n,'Share %':pct(n,rs.length)}))},{name:'Hires',rows:rs.map(h=>({Recruiter:h.rec,Candidate:h.c.name,Job:h.c.job,Department:h.c.dept||'',Country:h.c.country||'',Channel:h.c.channel||'','First contact':startDateOf(h.c)||'','Hire date':h.date||'',Status:h.c.status,'Days to hire':startDateOf(h.c)&&decisionDateOf(h.c)?Math.max(0,daysBetween(startDateOf(h.c),decisionDateOf(h.c))):''}))}])};
  $('#hp',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>Hires by recruiter</h2><p class="muted">${esc(HR3.year||'')} ${HR3.from?fd(HR3.from)+' → '+fd(HR3.to):''}</p></div></div>${$('#hrw',w).innerHTML}`;downloadPDF('Hires by recruiter.pdf',el)};
  w.closest('section')._refresh=draw;draw();
}

/* ---------- Time to fill & time to hire ---------- */
const TT={year:'',tth:30,ttf:45};
function ttData(){
  const cs=allCands();const hired=cs.filter(isHired);
  // time to hire: first contact with the candidate → hiring decision
  const tth=hired.map(c=>{const a=startDateOf(c),b=decisionDateOf(c);const d=a&&b?daysBetween(a,b):null;return {c,a,b,d:d!=null&&d>=0&&d<400?d:null,year:yearOf(c),rec:recName(c.recruiter||c.piBy),job:c.job,dept:c.dept||'',country:c.country||''}}).filter(x=>x.d!=null);
  // time to fill: the job was opened (vacancy open date, or the first phone interview for that job that year) → hire
  const first=new Map;cs.forEach(c=>{const k=norm(c.job)+'|'+(c.dbYear||String(startDateOf(c)||'').slice(0,4));const a=startDateOf(c);if(a&&(!first.has(k)||a<first.get(k)))first.set(k,a)});
  const ttf=hired.map(c=>{const v=c.vacancyId&&S.vacs.get(c.vacancyId);const open=(v&&(v.openDate||tsISO(v.createdAt)))||first.get(norm(c.job)+'|'+(c.dbYear||String(startDateOf(c)||'').slice(0,4)));const b=decisionDateOf(c);const d=open&&b?daysBetween(open,b):null;return {c,open,b,d:d!=null&&d>=0&&d<500?d:null,src:v&&v.openDate?'Vacancy':'Database',year:yearOf(c),rec:recName(c.recruiter||c.piBy),job:c.job,dept:c.dept||'',country:c.country||''}}).filter(x=>x.d!=null);
  return {tth,ttf};
}
function taTTF(w){
  TT.tth=S.settings.tthTarget||TT.tth;TT.ttf=S.settings.ttfTarget||TT.ttf;
  const {tth,ttf}=ttData();const years=yearSort([...tth,...ttf].map(x=>x.year));
  const avg=a=>a.length?Math.round(a.reduce((s,x)=>s+x.d,0)/a.length):null;const med=a=>{if(!a.length)return null;const s=a.map(x=>x.d).sort((p,q)=>p-q);return s[Math.floor(s.length/2)]};
  const draw=()=>{const H=tth.filter(x=>!TT.year||x.year===TT.year),F=ttf.filter(x=>!TT.year||x.year===TT.year);
    const grp=(a,f)=>{const m=new Map;a.forEach(x=>{const k=f(x)||'—';if(!m.has(k))m.set(k,[]);m.get(k).push(x)});return [...m].map(([k,xs])=>[k,avg(xs),xs.length]).sort((p,q)=>q[1]-p[1])};
    const col=(v,t)=>v==null?'inherit':v<=t?'var(--good)':v<=t*1.3?'var(--warn)':'var(--crit)';
    const aH=avg(H),aF=avg(F);
    const byJob=grp(F,x=>x.job).slice(0,15);
    $('#ttw',w).innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Time to hire · average</div><div class="v" style="color:${col(aH,TT.tth)}">${aH??'—'} <small style="font-size:14px">days</small></div><div class="n">target ${TT.tth} · median ${med(H)??'—'} · ${H.length} hires</div></div><div class="kpi hero"><div class="l">Time to fill · average</div><div class="v" style="color:${col(aF,TT.ttf)}">${aF??'—'} <small style="font-size:14px">days</small></div><div class="n">target ${TT.ttf} · median ${med(F)??'—'} · ${F.length} positions</div></div><div class="kpi"><div class="l">Hires within target</div><div class="v">${pct(H.filter(x=>x.d<=TT.tth).length,H.length)}%</div><div class="n">time to hire ≤ ${TT.tth} days</div></div><div class="kpi"><div class="l">Filled within target</div><div class="v">${pct(F.filter(x=>x.d<=TT.ttf).length,F.length)}%</div><div class="n">time to fill ≤ ${TT.ttf} days</div></div></div>
    <p class="muted small" style="margin:-6px 0 12px"><b>Time to hire</b> = first contact with the candidate (phone interview or application) → the day they joined. <b>Time to fill</b> = the job was opened (vacancy open date; for older records the first phone interview for that job that year) → the day the person joined. Joining dates come from the HR Master; hires without one are left out (${allCands().filter(isHired).length-tth.length} of ${allCands().filter(isHired).length} in all years), so every hire made from now on through “Hire → Personnel” is counted.</p>
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Time to hire by recruiter</h3>${barsHTML(grp(H,x=>x.rec).map(([k,v,n])=>[`${k} (${n})`,v]),{fmt:x=>x+' d'})}</div><div class="card pad"><h3>Time to fill by department</h3>${barsHTML(grp(F,x=>x.dept).map(([k,v,n])=>[`${k} (${n})`,v]),{fmt:x=>x+' d'})}</div></div>
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Time to fill by country</h3>${barsHTML(grp(F,x=>/niger/i.test(x.country)?'Niger':/burkina/i.test(x.country)?'Burkina':/mali/i.test(x.country)?'Mali':x.country?'Egypt':'Not recorded').map(([k,v,n])=>[`${k} (${n})`,v]),{fmt:x=>x+' d'})}</div><div class="card pad"><h3>Slowest jobs to fill</h3>${barsHTML(byJob.map(([k,v,n])=>[`${k} (${n})`,v]),{fmt:x=>x+' d'})}</div></div>
    <div class="card"><div class="pad" style="padding:16px 18px 4px"><h3>Every hire</h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Candidate</th><th>Job</th><th>Recruiter</th><th>Opened</th><th>First contact</th><th>Joined</th><th>Time to fill</th><th>Time to hire</th></tr></thead><tbody>
    ${F.sort((a,b)=>b.d-a.d).slice(0,300).map(x=>{const h=H.find(y=>y.c===x.c);return `<tr class="click" data-c="${esc(x.c._id)}"><td class="nm">${esc(x.c.name)}</td><td>${esc(x.job)}</td><td>${esc(x.rec)}</td><td>${fd(x.open)}</td><td>${fd(startDateOf(x.c))}</td><td>${fd(x.b)}</td><td><b style="color:${col(x.d,TT.ttf)}">${x.d} d</b></td><td>${h?`<b style="color:${col(h.d,TT.tth)}">${h.d} d</b>`:'—'}</td></tr>`}).join('')}</tbody></table></div></div>`;
    $$('[data-c]',w).forEach(r=>r.onclick=()=>openCand(r.dataset.c));
    return {H,F};
  };
  w.innerHTML=`<div class="filters"><select id="tty"><option value="">All years</option>${opt(years,TT.year)}</select><label class="small muted">Target time to hire</label><input type="number" id="t1" value="${TT.tth}" style="width:80px"><label class="small muted">Target time to fill</label><input type="number" id="t2" value="${TT.ttf}" style="width:80px"><span style="flex:1"></span><button class="btn" id="ttx">${ic('dl')}Excel</button><button class="btn" id="ttp">${ic('pdf')}PDF</button></div><div id="ttw"></div>`;
  $('#tty',w).onchange=e=>{TT.year=e.target.value;draw()};
  $('#t1',w).onchange=e=>{TT.tth=+e.target.value||30;saveSettings({tthTarget:TT.tth}).catch(()=>{});draw()};$('#t2',w).onchange=e=>{TT.ttf=+e.target.value||45;saveSettings({ttfTarget:TT.ttf}).catch(()=>{});draw()};
  $('#ttx',w).onclick=()=>{const {H,F}=draw();downloadXLSX(`Time to fill and hire ${TT.year||''}.xlsx`.replace(' .','.'),[{name:'Time to fill',rows:F.map(x=>({Candidate:x.c.name,Job:x.job,Department:x.dept,Country:x.country,Recruiter:x.rec,'Job opened':x.open,'Joined':x.b,'Time to fill (days)':x.d,'Opened from':x.src}))},{name:'Time to hire',rows:H.map(x=>({Candidate:x.c.name,Job:x.job,Department:x.dept,Country:x.country,Recruiter:x.rec,'First contact':x.a,'Joined':x.b,'Time to hire (days)':x.d}))}])};
  $('#ttp',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>Time to fill & time to hire</h2><p class="muted">${esc(TT.year||'All years')}</p></div></div>${$('#ttw',w).innerHTML}`;downloadPDF('Time to fill and hire.pdf',el)};
  draw();
}

/* ---------- Manpower plan (fed by managers' hiring requests) ---------- */
const MPP={country:'',dept:'',st:''};
function taManpower(w){
  const reqs=(S.subs||[]).filter(s=>s.form==='hiring-request').sort((a,b)=>b.created_at-a.created_at);const newR=reqs.filter(s=>s.status==='new');
  const vs=list('vacs');
  const draw=()=>{const rs=vs.filter(x=>(!MPP.country||x.country===MPP.country)&&(!MPP.dept||x.dept===MPP.dept)&&(!MPP.st||x.status===MPP.st)).sort((a,b)=>String(a.targetMonth||'9').localeCompare(String(b.targetMonth||'9')));
    const hc=a=>a.reduce((s,x)=>s+(+x.headcount||1),0);const filled=a=>a.reduce((s,x)=>s+(+x.filled||0)+allCands().filter(c=>c.vacancyId===x._id&&isHired(c)).length*(x.filled?0:1),0);
    const byD=new Map;rs.forEach(x=>byD.set(x.dept||'—',(byD.get(x.dept||'—')||0)+(+x.headcount||1)));
    const byQ=new Map;rs.forEach(x=>{const m=String(x.targetMonth||'').slice(0,7);const k=m?`${m.slice(0,4)} Q${Math.ceil(+m.slice(5)/3)}`:'No date';byQ.set(k,(byQ.get(k)||0)+(+x.headcount||1))});
    $('#mpw',w).innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Planned headcount</div><div class="v">${hc(rs)}</div><div class="n">${rs.length} positions</div></div><div class="kpi"><div class="l">Filled</div><div class="v">${filled(rs)}</div><div class="n">${pct(filled(rs),hc(rs))}% of the plan</div></div><div class="kpi"><div class="l">Open now</div><div class="v">${hc(rs.filter(x=>x.status==='Open'))}</div></div><div class="kpi"><div class="l">New hiring requests</div><div class="v" style="color:${newR.length?'var(--red)':'inherit'}">${newR.length}</div><div class="n">${reqs.length} received</div></div></div>
    ${newR.length?`<div class="card" style="margin-bottom:14px;border-color:var(--gold)"><div class="pad" style="padding:14px 18px 4px"><h3>New hiring requests from managers</h3><p class="muted small" style="margin:2px 0 0">Add each one to the plan — it becomes an open job with its recruiter on the MAP.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Received</th><th>Job</th><th>Department</th><th>Location</th><th>Number</th><th>Type</th><th>Requested by</th><th></th></tr></thead><tbody>${newR.map(s=>{const d=s.data||{};return `<tr><td>${fdt(s.created_at)}</td><td><b>${esc(d.jobTitle||'')}</b></td><td>${esc(d.department||'')}</td><td>${esc(d.location||'')}</td><td>${esc(d.numToHire||1)}</td><td>${esc(d.requestType||'')}${d.replacementFor?' · '+esc(d.replacementFor):''}</td><td>${esc(d.apMgrName||d.apDeptName||'')}</td><td style="text-align:end;white-space:nowrap"><button class="btn sm" data-view="${esc(s.id)}">Open</button> <button class="btn sm pri" data-add="${esc(s.id)}">${ic('plus')}Add to plan</button></td></tr>`}).join('')}</tbody></table></div></div>`:''}
    <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Headcount by department</h3>${barsHTML([...byD].sort((a,b)=>b[1]-a[1]))}</div><div class="card pad"><h3>Headcount by quarter</h3>${barsHTML([...byQ].sort())}</div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Position</th><th>Department</th><th>Country</th><th>Headcount</th><th>Target</th><th>Type</th><th>Source</th><th>Recruiter</th><th>Status</th></tr></thead><tbody>
    ${rs.map(x=>`<tr class="click" data-v="${esc(x._id)}"><td><span class="nm">${esc(x.position)}</span>${x.justification?`<div class="muted small">${esc(String(x.justification).slice(0,90))}</div>`:''}</td><td>${esc(x.dept||'')}</td><td>${esc(x.country||'')}</td><td><b>${x.headcount||1}</b></td><td>${x.targetMonth?esc(MON[+x.targetMonth.slice(5,7)-1]+' '+x.targetMonth.slice(0,4)):'—'}</td><td>${esc(x.hiringType||'')}</td><td class="small">${esc(x.source||'')}</td><td>${esc(x.owner||'—')}</td><td>${chip(x.status||'',x.status==='Open'?'teal':x.status==='Filled'?'good':x.status==='Planned'?'gold':'')}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">No positions</td></tr>'}</tbody></table></div></div>`;
    $$('[data-add]',w).forEach(b=>b.onclick=()=>processHiringRequest(reqs.find(s=>s.id===b.dataset.add)));
    $$('[data-view]',w).forEach(b=>b.onclick=()=>viewSubmission(reqs.find(s=>s.id===b.dataset.view)));
    $$('[data-v]',w).forEach(r=>r.onclick=()=>editVac(r.dataset.v));
    return rs;
  };
  const link=formLink('hiring-request',{lang:'ar'}),linkF=formLink('hiring-request',{lang:'fr'});
  w.innerHTML=`<div class="card pad" style="margin-bottom:14px"><div class="row"><div style="flex:1;min-width:240px"><b>Hiring Request link for managers</b><div class="muted small">Managers fill it — the request appears here, ready to add to the plan.</div></div><button class="btn" data-cp="${esc(link)}">${ic('send')}Copy (EN + عربي)</button><button class="btn" data-cp="${esc(linkF)}">${ic('send')}Copy (EN + FR)</button></div></div>
  <div class="filters"><select id="mc"><option value="">All countries</option>${opt(uniq(vs.map(x=>x.country)),MPP.country)}</select><select id="md"><option value="">All departments</option>${opt(uniq(vs.map(x=>x.dept)),MPP.dept)}</select><select id="ms"><option value="">All statuses</option>${opt(uniq(vs.map(x=>x.status)),MPP.st)}</select><span style="flex:1"></span><button class="btn" id="mpu">${ic('up')}Upload plan (Excel)</button><button class="btn" id="mpx">${ic('dl')}Excel</button></div><div id="mpw"></div>`;
  $$('[data-cp]',w).forEach(b=>b.onclick=()=>copyText(b.dataset.cp));
  $('#mc',w).onchange=e=>{MPP.country=e.target.value;draw()};$('#md',w).onchange=e=>{MPP.dept=e.target.value;draw()};$('#ms',w).onchange=e=>{MPP.st=e.target.value;draw()};
  $('#mpx',w).onclick=()=>{const rs=draw();downloadXLSX(`Manpower plan ${todayISO()}.xlsx`,[{name:'Manpower plan',rows:rs.map(x=>({Position:x.position,Department:x.dept||'',Country:x.country||'',Headcount:x.headcount||1,'Target month':x.targetMonth||'','Hiring type':x.hiringType||'',Justification:x.justification||'',Source:x.source||'',Recruiter:x.owner||'',Status:x.status||''}))},{name:'Hiring requests',rows:reqs.map(s=>{const d=s.data||{};return {Received:new Date(s.created_at).toISOString().slice(0,10),Job:d.jobTitle||'',Department:d.department||'',Location:d.location||'',Number:d.numToHire||'',Type:d.requestType||'','Replacement for':d.replacementFor||'',Education:d.education||'',Experience:d.experience||'',Reasons:d.reasons||'',Status:s.status==='new'?'New':'Added to plan'}})}])};
  $('#mpu',w).onclick=uploadManpower;
  w.closest('section')._refresh=draw;draw();
}
function uploadManpower(){
  const m=openModal({title:'Upload a manpower plan',body:`<p class="muted small" style="margin-top:0">An Excel sheet with columns like <b>Position</b>, <b>Department</b>, <b>Country</b>, <b>Headcount</b>, <b>Target month</b>, <b>Type</b>, <b>Justification</b>. Each row becomes a planned position.</p><div class="drop" id="mdz"><b>Drop the Excel file here</b><span class="muted small">or click to choose</span><input type="file" hidden accept=".xlsx,.xls,.csv"></div><p id="mpm" class="small"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  dropzone($('#mdz',m),async f=>{const rows=await readSheetRows(f);const pick=(r,...ks)=>{for(const k of Object.keys(r)){if(ks.some(x=>norm(k).includes(x)))return r[k]}return ''};
    const items=rows.map(r=>({position:String(pick(r,'position','job','title','وظيف')).trim(),dept:String(pick(r,'department','dept','إدار')).trim(),country:String(pick(r,'country','location','branch')).trim()||'Egypt',headcount:+pick(r,'headcount','number','no','عدد')||1,targetMonth:xlDate(pick(r,'target','month','date')),hiringType:String(pick(r,'type')).trim()||'New',justification:String(pick(r,'justif','reason')).trim(),status:'Planned',source:'Manpower plan upload'})).filter(x=>x.position);
    if(!items.length){$('#mpm',m).textContent='No positions found — check the column names.';return}
    let n=0;for(const it of items){await put('vacancies',null,it);n++}$('#mpm',m).textContent=`${n} positions added to the plan.`;toast('Manpower plan uploaded')});
}
async function readSheetRows(file){await lib('xlsx');const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
  for(const n of wb.SheetNames){const ws=wb.Sheets[n];const aoa=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});const hi=aoa.findIndex(r=>r.filter(x=>String(x).trim()).length>=3);if(hi<0)continue;const hd=aoa[hi].map(x=>String(x).trim());
    const rows=aoa.slice(hi+1).filter(r=>r.some(x=>String(x).trim())).map(r=>Object.fromEntries(hd.map((h,i)=>[h||'col'+i,r[i]])));if(rows.length)return rows}return []}
function xlDate(v){if(!v)return '';if(v instanceof Date)return `${v.getFullYear()}-${pad(v.getMonth()+1)}-${pad(v.getDate())}`;if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const s=String(v).trim();const m=s.match(/(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);if(m)return `${m[1]}-${pad(+m[2])}-${pad(+(m[3]||1))}`;const m2=s.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);if(m2)return `${m2[3]}-${pad(+m2[2])}-${pad(+m2[1])}`;const mi=MON.findIndex(x=>s.toLowerCase().startsWith(x.toLowerCase()));const y=s.match(/\d{4}/);if(mi>=0&&y)return `${y[0]}-${pad(mi+1)}-01`;return ''}

/* ---------- matches from the database for a vacancy ---------- */
const STOP=new Set(['and','of','the','for','senior','sr','jr','junior','assistant','specialist','officer','egypt','africa','french','arabic','english','a','in','to','de','et','la','le']);
const toks=s=>norm(s).split(' ').filter(w=>w.length>1&&!STOP.has(w));
function vacancyMatches(v,limit=30){
  const want=toks(v.position);if(!want.length)return [];const wset=new Set(want);
  const dept=norm(v.dept),fr=/french|fran/i.test(v.position+' '+(v.justification||''));const ctry=norm(v.country);
  const seen=new Set;
  return allCands().filter(c=>c.vacancyId!==v._id&&!['Hired'].includes(c.status)&&!c.hire&&c.status!=='Offer Accepted').map(c=>{
    const ct=toks(c.job);const hit=ct.filter(t=>wset.has(t)).length;if(!hit)return null;
    let s=hit/Math.max(want.length,ct.length)*60;
    if(norm(c.job)===norm(v.position))s+=25;if(dept&&norm(c.dept)===dept)s+=6;
    const res=(c.stages||[]).map(x=>x.result);const acc=res.filter(r=>r==='Accepted').length,rej=res.filter(r=>r==='Rejected').length;
    s+=Math.min(acc,4)*4;if(c.status==='Hold')s+=8;if(c.status==='Rejected'){s-=rej>=2?18:8}
    if(/not qualified|rude|black ?list|unprofessional|غير مناسب/i.test(c.notes||''))s-=25;
    if(fr&&/french|fran/i.test(c.job+' '+(c.notes||'')))s+=8;if(ctry&&norm(c.country).includes(ctry))s+=3;
    const y=+(c.dbYear||String(c.phoneDate||'').slice(0,4))||2020;s+=Math.max(0,(y-2021))*1.5;
    const sc=candScore(c);if(sc!=null)s+=sc/10;
    return {c,s:Math.round(s),acc,why:[norm(c.job)===norm(v.position)?'Same job':'Similar job',acc?`passed ${acc} interview${acc>1?'s':''}`:'',c.status==='Hold'?'on hold':'',sc!=null?`score ${sc}%`:''].filter(Boolean).join(' · ')}}).filter(x=>x&&x.s>20)
    .sort((a,b)=>b.s-a.s).filter(x=>{const k=norm(x.c.name)+'|'+String(x.c.mobile||'').slice(-8);if(seen.has(k))return false;seen.add(k);return true}).slice(0,limit);
}
function addMatchButtons(w){
  $$('tr[data-id]',w).forEach(r=>{const v=S.vacs.get(r.dataset.id);if(!v||!['Open','Planned'].includes(v.status))return;const n=vacancyMatches(v,99).length;if(!n)return;const cell=r.querySelector('td:last-child');if(!cell||cell.querySelector('[data-match]'))return;
    cell.insertAdjacentHTML('afterbegin',`<button class="btn sm gold" data-match title="Candidates from your database who fit this job">★ ${n>=99?"99+":n} matches</button> `);cell.querySelector('[data-match]').onclick=e=>{e.stopPropagation();matchesDrawer(v._id)}});
}
function matchesDrawer(vid){
  openDrawer(d=>{const v=S.vacs.get(vid);if(!v){closeDrawer();return}const ms=vacancyMatches(v);
    d.innerHTML=`<div class="dh"><div style="flex:1"><h2>Matches for ${esc(v.position)}</h2><div class="muted">${esc(v.country||'')} · from ${allCands().length.toLocaleString()} candidates in your database, best first</div></div><button class="x" onclick="closeDrawer()" aria-label="Close">×</button></div>
    <div class="db">${ms.map(x=>`<div class="mcard"><div class="row"><div style="flex:1"><b class="nm">${esc(x.c.name)}</b><div class="muted small">${esc(x.c.job)} · ${esc(x.c.dbYear||String(x.c.phoneDate||'').slice(0,4))} · ${esc(x.c.mobile||'')}</div><div class="small">${esc(x.why)}</div>${x.c.notes?`<div class="muted small">“${esc(String(x.c.notes).slice(0,120))}”</div>`:''}</div><div style="text-align:end"><span class="score" title="How close this candidate is to the job">${Math.min(99,Math.round(x.s/1.4))}% match</span><div style="margin-top:4px">${stChip(x.c.status)}</div></div></div><div class="row" style="margin-top:8px;gap:6px"><button class="btn sm" data-o="${esc(x.c._id)}">Open</button><button class="btn sm pri" data-m="${esc(x.c._id)}">${ic('plus')}Add to MAP for this job</button></div></div>`).join('')||'<div class="empty"><b>No matches yet</b>No one in the database has a similar job title.</div>'}</div>`;
    $$('[data-o]',d).forEach(b=>b.onclick=()=>openCand(b.dataset.o));
    $$('[data-m]',d).forEach(b=>b.onclick=async()=>{const c=S.cands.get(b.dataset.m);await patch('candidates',c._id,{onMap:true,archived:false,vacancyId:v._id,job:v.position,country:v.country,recruiter:v.owner||c.recruiter,status:ACTIVE_ST.includes(c.status)?c.status:'Phone Screen'});log(`${c.name} added to the MAP for ${v.position} (match from the database)`);toast('Added to the MAP');b.disabled=true;b.textContent='On the MAP'});
  });
}
