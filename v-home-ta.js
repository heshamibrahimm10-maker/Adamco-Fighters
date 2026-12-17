/* ============ Home + Talent Acquisition ============ */
function tasks(){
  const t=[];const now=todayISO();const cyc=S.settings.cycle;
  const offers=list('cands').filter(c=>['Offer','Offer Accepted'].includes(c.status));
  const openV=list('vacs').filter(v=>['Open','Planned'].includes(v.status));
  const toReceive=list('cands').filter(c=>c.hire&&!c.hire.receivedAt);
  const ending=activeEmps().filter(e=>e.contractEnd&&daysBetween(now,e.contractEnd)>=0&&daysBetween(now,e.contractEnd)<=30);
  const prob=activeEmps().filter(e=>e.probationEnd&&daysBetween(now,e.probationEnd)>=0&&daysBetween(now,e.probationEnd)<=30);
  const od=list('emps').filter(e=>e.od&&!e.od.completedAt&&e.status!=='Resigned');
  const pay=list('emps').filter(e=>(e.payroll&&e.payroll.in==='pending')||(e.payroll&&e.payroll.out==='pending'));
  const appr=list('apprs').filter(a=>a.cycle===cyc&&a.status!=='Completed');
  const idp=list('apprs').filter(a=>a.status==='Completed'&&(a.comments&&(a.comments.idp||a.comments.dev))&&!a.idpPlanned);
  t.push({role:'Talent Acquisition',n:offers.length,t:'Offers to close',d:'Candidates at offer stage — hire or decline',go:'#recruitment',hot:offers.length>0});
  t.push({role:'Talent Acquisition',n:openV.length,t:'Open positions',d:'Vacancies still being filled',go:'#recruitment-vacancies'});
  t.push({role:'Personnel',n:toReceive.length,t:'New hires to receive',d:'Sent by Talent Acquisition — confirm and open the file',go:'#personnel',hot:toReceive.length>0});
  t.push({role:'Personnel',n:ending.length,t:'Contracts ending ≤ 30 days',d:'Renew or close',go:'#personnel-alerts',hot:ending.length>0});
  t.push({role:'Personnel',n:prob.length,t:'Probation ending ≤ 30 days',d:'Confirm or extend',go:'#personnel-alerts'});
  t.push({role:'OD',n:od.length,t:'New joiners for OD',d:'JD, KPIs and appraisal form to hand over',go:'#od',hot:od.length>0});
  t.push({role:'Payroll',n:pay.length,t:'Payroll changes to confirm',d:'Joiners and leavers to add or remove',go:'#payroll',hot:pay.length>0});
  t.push({role:'Performance',n:appr.length,t:`Appraisals open · ${cyc}`,d:'Assigned but not completed',go:'#performance'});
  t.push({role:'L&D',n:idp.length,t:'Development plans to action',d:'From completed appraisals',go:'#ld-idp',hot:idp.length>0});
  return t;
}
function navCounts(){const t=todoItems().filter(x=>!isDone(x.key));const g=r=>t.filter(x=>x.role===r).length;return {recruitment:g('Talent Acquisition'),personnel:g('Personnel'),od:g('OD'),payroll:g('Payroll'),ld:g('L&D'),performance:g('Performance')}}

/* ---------------- HOME ---------------- */
function vHome(v){
  const emps=activeEmps();const all=list('emps');const yr=String(new Date().getFullYear());
  const hires=all.filter(e=>(e.hireDate||'').startsWith(yr)).length;
  const left=all.filter(e=>e.status==='Resigned'&&(e.resignDate||'').startsWith(yr)).length;
  const avgHC=(emps.length+emps.length+left-hires)/2||1;
  const turnover=Math.round(left/avgHC*1000)/10;
  const openPos=list('vacs').filter(x=>['Open','Planned'].includes(x.status)).reduce((s,x)=>s+(+x.headcount||1)-(x.filled||0),0);
  const activeC=list('cands').filter(c=>ACTIVE_ST.includes(c.status)).length;
  const cyc=S.settings.cycle;const ap=list('apprs').filter(a=>a.cycle===cyc);const done=ap.filter(a=>a.status==='Completed').length;
  const todo=todoItems();const al=myAlerts();
  const byC=countBy(emps,e=>e.branch);const byD=countBy(emps,e=>e.dept).slice(0,10);
  const months=[...Array(12)].map((_,i)=>`${yr}-${pad(i+1)}`);
  const hm=months.map(m=>all.filter(e=>(e.hireDate||'').startsWith(m)).length);
  const lm=months.map(m=>all.filter(e=>e.status==='Resigned'&&(e.resignDate||'').startsWith(m)).length);
  const c26=list('cands').filter(c=>(c.phoneDate||c.interviewDate||c.createdAt&&new Date(c.createdAt).toISOString()||'').startsWith(yr)||c.source!=='Database 2026');
  const fun=[['Candidates',c26.length],['Interviewed',c26.filter(c=>(c.stages||[]).length).length],['Passed ≥1 stage',c26.filter(c=>(c.stages||[]).some(s=>s.result==='Accepted')).length],['Offer',c26.filter(c=>['Offer','Offer Accepted','Hired'].includes(c.status)).length],['Hired',c26.filter(c=>c.status==='Hired').length]];
  setTop('Good '+(new Date().getHours()<12?'morning':'afternoon')+(S.me.name?', '+S.me.name.split(' ')[0]:''),`${fd(todayISO())} · You're working as ${myRole()}`);
  v.innerHTML=`
  <div class="kpis">
    <div class="kpi hero"><div class="l">Active headcount</div><div class="v">${emps.length}</div><div class="n">${byC.map(([k,n])=>`${esc(k)} ${n}`).join(' · ')}</div></div>
    <div class="kpi"><div class="l">Open positions</div><div class="v">${openPos}</div><div class="n">${list('vacs').filter(x=>['Open','Planned'].includes(x.status)).length} vacancies</div></div>
    <div class="kpi"><div class="l">Candidates in process</div><div class="v">${activeC}</div><div class="n">Not yet hired or rejected</div></div>
    <div class="kpi"><div class="l">Hired ${yr}</div><div class="v">${hires}</div><div class="n">Left ${yr}: ${left}</div></div>
    <div class="kpi"><div class="l">Turnover ${yr}</div><div class="v">${turnover}%</div><div class="n">Leavers ÷ average headcount</div></div>
    <div class="kpi"><div class="l">Appraisals · ${esc(cyc)}</div><div class="v">${pct(done,ap.length)}%</div><div class="n">${done} of ${ap.length} completed</div></div>
  </div>
  <div class="row" style="margin-bottom:10px"><h3 style="font-size:16px">All functions</h3><span class="sp"></span><span class="flow"><b>Recruitment</b>→<b>Personnel</b>→<b>Org Chart</b>+<b>OD</b>→<b>Performance</b>→<b>L&D</b></span></div>
  ${functionsHTML()}
  <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr);margin:20px 0 14px" id="tdgrid">
    <div class="card pad" id="todobox">${todoHTML(todo)}</div>
    <div class="card pad"><h3>Alerts<span class="sp"></span>${chip(al.length,al.length?'crit':'good')}</h3>${al.length?`<div class="todo">${al.slice(0,8).map(t=>`<div class="ti" data-k="${esc(t.key)}"><i class="dot" style="background:var(--crit)"></i><button class="tt" type="button"><b>${esc(t.text)}</b><span>${esc(t.sub||'')}</span></button></div>`).join('')}</div>${al.length>8?`<button class="btn sm" id="allal" style="margin-top:8px">See all ${al.length}</button>`:''}`:'<div class="empty small">No urgent alerts for your role.</div>'}</div>
  </div>
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card pad"><h3>Headcount by department</h3>${barsHTML(byD)}</div>
    <div class="card pad"><h3>Hires vs leavers · ${yr}</h3>${pairColsHTML(MON,hm,lm,'Hired','Left')}</div>
  </div>
  <div class="grid g2">
    <div class="card pad"><h3>Recruitment funnel · ${yr}</h3>${barsHTML(fun)}</div>
    <div class="card pad"><h3>Latest activity</h3><div id="acts">${actsHTML()}</div></div>
  </div>`;
  bindTodo($('#todobox'),todo);
  const amap=new Map(al.map(t=>[t.key,t]));$$('#tdgrid .card:last-child .tt').forEach(b=>b.onclick=()=>amap.get(b.closest('.ti').dataset.k).go());
  const aa=$('#allal');if(aa)aa.onclick=openAlerts;
  resolveNames(S.acts.map(a=>a.by)).then(()=>{const el=$('#acts');if(el)el.innerHTML=actsHTML()});
}
function actsHTML(){
  if(!S.acts.length)return `<div class="empty small">Nothing yet — hires, hand-offs and appraisals will show here.</div>`;
  return `<div style="display:flex;flex-direction:column;gap:9px">${S.acts.slice(0,12).map(a=>`<div class="row" style="gap:10px;flex-wrap:nowrap"><i class="dot" style="background:${a.kind==='hire'?'var(--gold)':a.kind==='od'?'var(--teal)':'var(--grey)'}"></i><span style="flex:1;font-size:13.5px">${esc(a.text)}</span><span class="muted small" style="white-space:nowrap">${esc(fdt(a.ts))}${S.names[a.by]?` · ${esc(S.names[a.by])}`:''}</span></div>`).join('')}</div>`;
}

/* ---------------- RECRUITMENT ---------------- */
const TA={tab:'board',q:'',rec:'',job:'',st:'active',page:0};
function vRecruit(v,sub){
  if(sub)TA.tab=sub;
  const cands=list('cands');
  setTop('Recruitment','Candidates, interview scores and hiring — from first call to hand-over',`<button class="btn" id="addVac">${ic('plus')}Vacancy</button><button class="btn pri" id="addCand">${ic('plus')}Candidate</button>`);
  const nOffer=cands.filter(c=>['Offer','Offer Accepted'].includes(c.status)).length;
  v.innerHTML=`<div class="tabs">${[['board','Pipeline'],['candidates','All candidates'],['vacancies','Vacancies'],['analytics','Dashboard']].map(([k,l])=>`<button data-t="${k}" class="${TA.tab===k?'on':''}">${l}${k==='board'&&nOffer?`<span class="cnt">${nOffer}</span>`:''}</button>`).join('')}</div><div id="tav"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>{location.hash=b.dataset.t==='board'?'recruitment':'recruitment-'+b.dataset.t});
  $('#addCand').onclick=()=>editCand();$('#addVac').onclick=()=>editVac();
  const w=$('#tav');
  if(TA.tab==='board')taBoard(w);else if(TA.tab==='candidates')taTable(w);else if(TA.tab==='vacancies')taVacs(w);else taDash(w);
}
function taFilters(w,withStatus){
  const cands=list('cands');
  return `<div class="filters"><input class="search" id="fq" placeholder="Search name, job or mobile" value="${esc(TA.q)}"><select id="frec"><option value="">All recruiters</option>${opt(uniq(cands.map(c=>c.recruiter)),TA.rec)}</select><select id="fjob"><option value="">All jobs</option>${opt(uniq(cands.filter(c=>ACTIVE_ST.includes(c.status)||withStatus).map(c=>c.job)),TA.job)}</select>${withStatus?`<select id="fst">${opt([['active','In process'],['all','All statuses'],...STATUS_ORDER.map(s=>[s,s])],TA.st)}</select>`:''}</div>`;
}
function bindTaFilters(w,re){
  const q=$('#fq',w);let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{TA.q=q.value;TA.page=0;re(true)},200)};
  $('#frec',w).onchange=e=>{TA.rec=e.target.value;TA.page=0;re()};$('#fjob',w).onchange=e=>{TA.job=e.target.value;TA.page=0;re()};
  const s=$('#fst',w);if(s)s.onchange=e=>{TA.st=e.target.value;TA.page=0;re()};
}
function filtCands(withSt){
  const q=norm(TA.q);
  return list('cands').filter(c=>(!TA.rec||c.recruiter===TA.rec)&&(!TA.job||c.job===TA.job)&&(!q||norm(`${c.name} ${c.job} ${c.mobile}`).includes(q))&&(!withSt||TA.st==='all'||(TA.st==='active'?ACTIVE_ST.includes(c.status):c.status===TA.st)));
}
function taBoard(w){
  const draw=(keepFocus)=>{
    const cs=filtCands(false);
    const colsDef=[['Phone Screen',['Phone Screen','Scheduled']],['Interviewing',['Interviewing']],['Hold',['Hold']],['Offer',['Offer','Offer Accepted']]];
    const body=colsDef.map(([t,sts])=>{const items=cs.filter(c=>sts.includes(c.status)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));return `<div class="col"><h4>${esc(t)}<span class="n">${items.length}</span></h4>${items.slice(0,60).map(cardCand).join('')||'<div class="muted small" style="padding:6px">Empty</div>'}${items.length>60?`<div class="muted small">+${items.length-60} more — use All candidates</div>`:''}</div>`}).join('');
    const hired=cs.filter(c=>c.status==='Hired').length,rej=cs.filter(c=>['Rejected','Withdrawn'].includes(c.status)).length;
    const html=`<div class="board">${body}</div><p class="muted small">Also: ${hired} hired · ${rej} rejected or withdrawn (see All candidates).</p>`;
    if(keepFocus){$('#bwrap',w).innerHTML=html}else{w.innerHTML=taFilters(w,false)+`<div id="bwrap">${html}</div>`;bindTaFilters(w,draw)}
    $$('.cc',w).forEach(el=>el.onclick=()=>openCand(el.dataset.id));
  };draw();
}
function cardCand(c){const sc=candScore(c);const last=(c.stages||[]).filter(s=>s.result).slice(-1)[0];
  return `<div class="cc" data-id="${esc(c._id)}"><div class="row" style="gap:6px"><span class="nm">${esc(c.name)}</span><span class="sp"></span>${sc!=null?`<span class="score">${sc}%</span>`:''}</div><div class="jb">${esc(c.job)}${c.country?' · '+esc(c.country):''}</div><div class="row" style="gap:5px">${(c.stages||[]).map(s=>`<span class="dot" title="${esc(s.label)}: ${esc(s.result||'pending')}" style="background:${s.result==='Accepted'?'var(--good)':s.result==='Rejected'?'var(--crit)':s.result==='Hold'?'var(--warn)':'var(--line)'}"></span>`).join('')}<span class="sp"></span><span class="muted small">${esc(c.recruiter||'')}</span></div>${c.status==='Offer Accepted'?`<div style="margin-top:6px">${chip('Ready to hire','gold')}</div>`:''}${last&&last.label?'':''}</div>`}
function taTable(w){
  const draw=(keep)=>{
    const cs=filtCands(true).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)||String(b.interviewDate||b.phoneDate||'').localeCompare(String(a.interviewDate||a.phoneDate||'')));
    const P=50,pg=Math.min(TA.page,Math.max(0,Math.ceil(cs.length/P)-1)),rows=cs.slice(pg*P,pg*P+P);
    const html=`<div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Candidate</th><th>Job</th><th>Country</th><th>Recruiter</th><th>Stages</th><th>Score</th><th>Status</th></tr></thead><tbody>${rows.map(c=>`<tr class="click" data-id="${esc(c._id)}"><td><div class="nm">${esc(c.name)}</div><div class="muted small">${esc(c.mobile||'')}</div></td><td>${esc(c.job)}</td><td>${esc(c.country||'')}</td><td>${esc(c.recruiter||'')}</td><td>${(c.stages||[]).map(s=>`<span class="dot" title="${esc(s.label)}" style="background:${s.result==='Accepted'?'var(--good)':s.result==='Rejected'?'var(--crit)':s.result==='Hold'?'var(--warn)':'var(--line)'}"></span>`).join(' ')}</td><td>${candScore(c)!=null?candScore(c)+'%':'—'}</td><td>${stChip(c.status)}</td></tr>`).join('')||`<tr><td colspan="7"><div class="empty"><b>No candidates match</b>Try another filter.</div></td></tr>`}</tbody></table></div>
    <div class="pager">${cs.length} candidates · page ${pg+1} of ${Math.max(1,Math.ceil(cs.length/P))}<button class="btn sm" id="pp" ${pg?'':'disabled'}>Previous</button><button class="btn sm" id="pn" ${(pg+1)*P<cs.length?'':'disabled'}>Next</button><button class="btn sm" id="xl">${ic('dl')}Excel</button></div></div>`;
    if(keep)$('#twrap',w).innerHTML=html;else{w.innerHTML=taFilters(w,true)+`<div id="twrap">${html}</div>`;bindTaFilters(w,draw)}
    $$('tr.click',w).forEach(r=>r.onclick=()=>openCand(r.dataset.id));
    $('#pp',w).onclick=()=>{TA.page=pg-1;draw(true)};$('#pn',w).onclick=()=>{TA.page=pg+1;draw(true)};
    $('#xl',w).onclick=()=>downloadXLSX('Candidates.xlsx',[{name:'Candidates',rows:cs.map(candRow)}]);
  };draw();
}
function candRow(c){const o={Name:c.name,Job:c.job,Department:c.dept||'',Country:c.country||'',Recruiter:c.recruiter||'',Channel:c.channel||'',Mobile:c.mobile||'','Phone screen':c.phoneDate||'','Interview date':c.interviewDate||'',Status:c.status,'Average score %':candScore(c)??''};(c.stages||[]).forEach((s,i)=>{o[`Stage ${i+1}`]=s.label+(s.interviewer?` (${s.interviewer})`:'');o[`Result ${i+1}`]=s.result||'';o[`Score ${i+1}`]=s.score??''});o.Notes=c.notes||'';return o}

function openCand(id){
  openDrawer(d=>{
    const c=S.cands.get(id);if(!c){closeDrawer();return}
    const sc=candScore(c);const vac=c.vacancyId&&S.vacs.get(c.vacancyId);
    const docs=list('docs').filter(x=>x.link&&x.link.kind==='candidate'&&x.link.id===id);
    d.innerHTML=`<div class="dh"><div style="flex:1"><h2>${esc(c.name)}</h2><div class="muted">${esc(c.job)}${c.country?' · '+esc(c.country):''}</div><div class="row" style="margin-top:8px;gap:6px">${stChip(c.status)}${sc!=null?`<span class="score">Average ${sc}%</span>`:''}${c.hire&&!c.hire.receivedAt?chip('Waiting for Personnel','gold'):''}${c.hire&&c.hire.receivedAt?chip('Joined · file opened','good'):''}</div></div><button class="x" onclick="closeDrawer()" aria-label="Close">×</button></div>
    <div class="db">
      <div class="sec"><h4>Hiring journey<span class="sp"></span><button class="btn sm" id="mtx">Use Interview Matrix</button><button class="btn sm pri" id="addSt">${ic('plus')}Stage</button></h4>
        <div class="journey">${(c.stages||[]).map((s,i)=>`<div class="stp ${RES[s.result]||''}"><span class="b">${RES[s.result]||i+1}</span><div><div class="tt">${esc(s.label)}</div><div class="ds">${[s.interviewer,s.date&&fd(s.date),s.result||'Pending'].filter(Boolean).map(esc).join(' · ')}</div>${s.notes?`<div class="small" style="margin-top:3px">${esc(s.notes)}</div>`:''}</div><div class="row" style="gap:6px;align-items:flex-start">${s.score!=null?`<span class="score">${s.score}%</span>`:''}<button class="btn sm ghost" data-es="${i}" aria-label="Edit stage">${ic('edit')}</button></div></div>`).join('')||`<div class="muted small">No stages yet — add them one by one or load them from the Interview Matrix.</div>`}</div>
      </div>
      <div class="sec"><h4>Details<span class="sp"></span><button class="btn sm" id="edc">${ic('edit')}Edit</button></h4><div class="kv">${[['Recruiter',c.recruiter],['Channel',c.channel],['Mobile',c.mobile],['Age',c.age],['Nationality',c.nationality],['Department',c.dept],['Phone screen',c.phoneDate&&fd(c.phoneDate)],['Interview',c.interviewDate&&fd(c.interviewDate)],['Vacancy',vac?vac.position+' · '+vac.country:''],['Source',c.source]].map(([k,x])=>`<dl><dt>${k}</dt><dd>${esc(x||'—')}</dd></dl>`).join('')}</div>${c.notes?`<p class="small" style="margin-top:10px"><b>Notes:</b> ${esc(c.notes)}</p>`:''}</div>
      ${c.hire?`<div class="sec"><h4>Hand-over</h4><div class="kv">${[['Sent to Personnel',fdt(c.hire.sentAt)],['Joining date',fd(c.hire.joinDate)],['Position',c.hire.title],['Department',c.hire.dept],['Country',c.hire.country],['Received',c.hire.receivedAt?fdt(c.hire.receivedAt):'Not yet']].map(([k,x])=>`<dl><dt>${k}</dt><dd>${esc(x||'—')}</dd></dl>`).join('')}</div></div>`:''}
      ${candFormsHTML(c)}
      <div class="sec"><h4>Files<span class="sp"></span><button class="btn sm" id="upc">${ic('up')}Upload CV / file</button></h4>${docsList(docs)}</div>
    </div>
    <div class="df">${!c.hire&&c.status!=='Rejected'?`<button class="btn pri" id="hire">${ic('send')}Hire → send to Personnel</button>`:''}
      <select id="stSel" style="width:auto">${opt(STATUS_ORDER.filter(s=>s!=='Hired'||c.status==='Hired'),c.status)}</select>
      <button class="btn" id="mapT">${onMap(c)?'Remove from MAP':'Add to MAP'}</button><span class="sp" style="flex:1"></span><button class="btn" id="rep">${ic('pdf')}Report</button><button class="btn ghost" id="dc" aria-label="Delete">${ic('trash')}</button></div>`;
    $$('[data-es]',d).forEach(b=>b.onclick=()=>editStage(id,+b.dataset.es));
    $('#addSt',d).onclick=()=>editStage(id,-1);
    $('#mtx',d).onclick=()=>applyMatrix(id);
    $('#edc',d).onclick=()=>editCand(id);
    $('#upc',d).onclick=()=>uploadDialog({kind:'candidate',id,label:c.name});
    $('#rep',d).onclick=()=>openReport('candidate',{id});
    bindCandForms(d,c);$('#mapT',d).onclick=async()=>{await patch('candidates',id,{onMap:!onMap(c)});toast(onMap(c)?'Removed from the MAP':'Added to the MAP');refreshDrawer()};
    const h=$('#hire',d);if(h)h.onclick=()=>hireDialog(id);
    $('#stSel',d).onchange=async e=>{await patch('candidates',id,{status:e.target.value});log(`${c.name}: status → ${e.target.value}`);toast('Status updated');refreshDrawer()};
    $('#dc',d).onclick=async()=>{if(await confirmBox('Delete candidate',`Delete <b>${esc(c.name)}</b> and their scores? This can't be undone.`,'Delete',true)){await del('candidates',id);closeDrawer();toast('Candidate deleted')}};
  });
}
function editStage(id,i){
  const c=S.cands.get(id);const s=i>=0?c.stages[i]:{label:'',result:'',score:null,date:todayISO()};
  const labels=uniq(['Phone Screen','HR','Recruiter','TA Section Head','Head of HR','Technical','Direct Manager','Dept. Head','Country Manager','Deputy COO / ARM','C-Level','COO','CEO','French Test','Harrison Assessment',...Object.values(MATRIX).flat().flatMap(x=>x.stages)]);
  const m=openModal({title:i>=0?'Edit stage':'Add stage',body:`<div class="grid g2">${fld('Stage',`<input name="label" list="stl" value="${esc(s.label)}" required><datalist id="stl">${labels.map(l=>`<option value="${esc(l)}">`).join('')}</datalist>`)}${fld('Interviewer',inp('interviewer',s.interviewer))}${fld('Result',sel('result',[['','Pending'],'Accepted','Rejected','Hold'],s.result))}${fld('Score %',inp('score',s.score??'','number','min="0" max="100" step="1" placeholder="0–100"'))}${fld('Date',inp('date',s.date,'date'))}</div><div style="margin-top:12px">${fld('Comments',`<textarea name="notes">${esc(s.notes||'')}</textarea>`)}</div>`,
    foot:`${i>=0?`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Remove</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.label){toast('Give the stage a name');return}if(f.score!=null)f.score=Math.max(0,Math.min(100,Math.round(f.score>0&&f.score<=1?f.score*100:f.score)));
    const st=[...(c.stages||[])];if(i>=0)st[i]=f;else st.push(f);
    const res=st.map(x=>x.result).filter(Boolean);let status=c.status;
    if(f.result==='Rejected')status='Rejected';else if(f.result==='Hold')status='Hold';else if(['Phone Screen','Scheduled','Hold','Rejected'].includes(status)&&f.result==='Accepted')status='Interviewing';
    await patch('candidates',id,{stages:st,status});closeModal(m);toast('Stage saved');if(res.length)log(`${c.name}: ${f.label} — ${f.result||'pending'}${f.score!=null?' ('+f.score+'%)':''}`);refreshDrawer()};
  const r=$('#rm',m);if(r)r.onclick=async()=>{const st=[...c.stages];st.splice(i,1);await patch('candidates',id,{stages:st});closeModal(m);refreshDrawer()};
}
function applyMatrix(id){
  const c=S.cands.get(id);const regions=Object.keys(MATRIX);
  const guess=/egypt/i.test(c.country||'')||!c.country?'Egypt':'Africa';
  const m=openModal({title:'Load stages from the Interview Matrix',body:`<div class="grid g2">${fld('Hiring for',sel('reg',regions,guess))}${fld('Job level',`<select name="lvl"></select>`)}</div><div id="mprev" style="margin-top:14px"></div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Add stages</button>`});
  const up=()=>{const r=$('[name=reg]',m).value;const ls=MATRIX[r];const cur=$('[name=lvl]',m).value;$('[name=lvl]',m).innerHTML=opt(ls.map(x=>x.level),cur&&ls.some(x=>x.level===cur)?cur:ls[ls.length>3?3:0].level);prev()};
  const prev=()=>{const r=$('[name=reg]',m).value,l=$('[name=lvl]',m).value;const x=MATRIX[r].find(y=>y.level===l);$('#mprev',m).innerHTML=`<p class="small muted" style="margin:0 0 8px">${esc(x.jobs)}</p><div class="flow">${x.stages.map(s=>`<b>${esc(s)}</b>`).join('→')}</div><p class="small muted">${x.stages.length} rounds · time to hire ${x.tth} days · time to fill ${x.ttf} days${x.french?` · +${x.french} days if French is needed`:''}</p>`};
  $('[name=reg]',m).onchange=up;$('[name=lvl]',m).onchange=prev;up();
  $('#ok',m).onclick=async()=>{const r=$('[name=reg]',m).value,l=$('[name=lvl]',m).value;const x=MATRIX[r].find(y=>y.level===l);const have=new Set((c.stages||[]).map(s=>norm(s.label)));const add=x.stages.filter(s=>!have.has(norm(s))).map(s=>({label:s,result:'',score:null}));await patch('candidates',id,{stages:[...(c.stages||[]),...add],level:l,region:r});closeModal(m);toast(`${add.length} stages added`);refreshDrawer()};
}
function editCand(id){
  const c=id?S.cands.get(id):{status:'Phone Screen',phoneDate:todayISO(),recruiter:''};
  const vacs=list('vacs').filter(v=>['Open','Planned'].includes(v.status)||v._id===c.vacancyId);
  const recs=uniq([...list('cands').map(x=>x.recruiter),'Lougine','Mira','Rodaina','Mohamed Samir']);
  const m=openModal({title:id?'Edit candidate':'New candidate',body:`<div class="grid g2">${fld('Full name',inp('name',c.name,'text','required'))}${fld('Mobile',inp('mobile',c.mobile))}${fld('Job',`<input name="job" list="jbl" value="${esc(c.job||'')}"><datalist id="jbl">${uniq([...list('vacs').map(v=>v.position),...list('cands').map(x=>x.job)]).map(j=>`<option value="${esc(j)}">`).join('')}</datalist>`)}${fld('Vacancy',`<select name="vacancyId"><option value="">— not linked —</option>${opt(vacs.map(v=>[v._id,`${v.position} · ${v.country}`]),c.vacancyId)}</select>`)}${fld('Department',inp('dept',c.dept))}${fld('Hiring for (country)',`<input name="country" list="ctl" value="${esc(c.country||'')}"><datalist id="ctl"><option value="Egypt"><option value="Niger"><option value="Burkina"><option value="Mali"><option value="Africa"></datalist>`)}${fld('Recruiter',`<input name="recruiter" list="rcl" value="${esc(c.recruiter||'')}"><datalist id="rcl">${recs.map(r=>`<option value="${esc(r)}">`).join('')}</datalist>`)}${fld('Channel',`<input name="channel" list="chl" value="${esc(c.channel||'')}"><datalist id="chl">${['LinkedIn','Wuzzuf','Facebook','Recommendation','Indeed','Bayt','Headhunting'].map(r=>`<option value="${r}">`).join('')}</datalist>`)}${fld('Age',inp('age',c.age,'number'))}${fld('Nationality',inp('nationality',c.nationality))}${fld('Phone screen date',inp('phoneDate',c.phoneDate,'date'))}${fld('Interview date',inp('interviewDate',c.interviewDate,'date'))}${fld('Status',sel('status',STATUS_ORDER.filter(s=>s!=='Hired'||c.status==='Hired'),c.status))}</div><div style="margin-top:12px">${fld('Notes',`<textarea name="notes">${esc(c.notes||'')}</textarea>`)}</div>`,
    foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('[name=vacancyId]',m).onchange=e=>{const v=S.vacs.get(e.target.value);if(v){const j=$('[name=job]',m);if(!j.value)j.value=v.position;const ct=$('[name=country]',m);if(!ct.value)ct.value=v.country;const dp=$('[name=dept]',m);if(!dp.value)dp.value=v.dept||''}};
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name){toast('Name is required');return}const body={...(c._id?c:{}),...f,stages:c.stages||[],source:c.source||'System'};if(!id)body.createdAt=Date.now();const nid=await put('candidates',id||null,body);closeModal(m);toast('Saved');if(!id){log(`New candidate: ${f.name} for ${f.job||'—'}`);openCand(nid)}else refreshDrawer()};
}
function hireDialog(id){
  const c=S.cands.get(id);const v=c.vacancyId&&S.vacs.get(c.vacancyId);
  const pages=list('org').sort((a,b)=>a.order-b.order).filter(p=>p.group!=='Proposals & old');
  const ctry=String(c.country||'');const dep=norm(c.dept||v&&v.dept||'');
  const KEY={sales:'commercial',commercial:'commercial','medical promotion':'commercial',marketing:'marketing',finance:'finance',hr:'hr','human':'hr',admin:'admin','supply':'supply',logistics:'supply','regulatory':'reg','it':'it',legal:'legal','audit':'audit','ceo':'ceo'};
  const kw=Object.entries(KEY).find(([k])=>dep.includes(k));
  const afr=/niger|burkina|mali|africa/i.test(ctry);
  const guessPage=(afr?pages.find(p=>norm(p.name).includes(norm(ctry).split(' ')[0])&&(!kw||kw[1]!=='admin'||/admin/i.test(p.name))):null)||(kw&&pages.find(p=>p.group==='Egypt HQ'&&norm(p.name).includes(kw[1])))||pages.find(p=>p.name==='COO Structure');
  const m=openModal({title:`Hire ${c.name}`,body:`<p class="muted small" style="margin-top:0">This sends ${esc(c.name)} to Personnel. Once Personnel confirms, the employee file opens, they appear on the Org Chart and OD is asked for the JD, KPIs and appraisal form.</p>
   <div class="grid g2">${fld('Job title',inp('title',c.job))}${fld('Department',inp('dept',c.dept||v&&v.dept))}${fld('Country / branch',sel('country',['Egypt','Niger','Burkina','Mali'],/niger/i.test(c.country)?'Niger':/burkina/i.test(c.country)?'Burkina':/mali/i.test(c.country)?'Mali':'Egypt'))}${fld('Joining date',inp('joinDate',c.joiningDate||'','date'))}${fld('Vacancy',`<select name="vacancyId"><option value="">— none —</option>${opt(list('vacs').filter(x=>['Open','Planned'].includes(x.status)).map(x=>[x._id,`${x.position} · ${x.country}`]),c.vacancyId)}</select>`)}${fld('Org chart page',`<select name="page">${opt(pages.map(p=>[p._id,p.name]),guessPage&&guessPage._id)}</select>`)}</div>
   <div style="margin-top:12px">${fld('Place on the chart',`<select name="seat"></select>`)}</div>`,
   foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('send')}Send to Personnel</button>`});
  const seats=()=>{const p=S.org.get($('[name=page]',m).value);if(!p)return;const vac=p.nodes.filter(n=>n.kind==='vacant'||n.kind==='planned');const ppl=p.nodes.filter(n=>n.kind==='person');const t=norm($('[name=title]',m).value);const best=vac.find(n=>norm(n.title).split(' ')[0]===t.split(' ')[0]);
    $('[name=seat]',m).innerHTML=`<optgroup label="Fill a vacant seat">${opt(vac.map(n=>['fill:'+n.id,`${n.title} (${n.kind==='planned'?'planned '+(n.plannedFor||''):'vacant'})`]),best?'fill:'+best.id:'')}</optgroup><optgroup label="New position reporting to">${opt(ppl.map(n=>['under:'+n.id,`${n.name} — ${n.title}`]))}</optgroup>`};
  $('[name=page]',m).onchange=seats;seats();
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.joinDate){toast('Add the joining date');return}
    const hire={...f,sentAt:Date.now(),sentBy:S.me.id||null,checklist:{}};
    await patch('candidates',id,{status:'Hired',hire,vacancyId:f.vacancyId||c.vacancyId||''});
    log(`${c.name} hired as ${f.title} — sent to Personnel`,'hire',{kind:'candidate',id});closeModal(m);toast('Sent to Personnel');refreshDrawer()};
}

/* vacancies */
function taVacs(w){
  const vs=list('vacs').sort((a,b)=>String(a.status).localeCompare(String(b.status))||String(a.targetMonth||'').localeCompare(String(b.targetMonth||'')));
  const vacSeats=list('org').filter(p=>p.group!=='Proposals & old').flatMap(p=>p.nodes.filter(n=>n.kind==='vacant').map(n=>({...n,page:p.name})));
  const hired=id=>list('cands').filter(c=>c.vacancyId===id&&c.status==='Hired').length;
  const inproc=id=>list('cands').filter(c=>c.vacancyId===id&&ACTIVE_ST.includes(c.status)).length;
  w.innerHTML=`<div class="card" style="margin-bottom:16px"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Position</th><th>Department</th><th>Country</th><th>HC</th><th>Hired</th><th>In process</th><th>Target</th><th>Owner</th><th>Status</th></tr></thead><tbody>${vs.map(x=>`<tr class="click" data-id="${esc(x._id)}"><td><div class="nm">${esc(x.position)}</div><div class="muted small">${esc(x.source||'')}${x.hiringType?' · '+esc(x.hiringType):''}</div></td><td>${esc(x.dept||'')}</td><td>${esc(x.country||'')}</td><td>${+x.headcount||1}</td><td>${hired(x._id)}</td><td>${inproc(x._id)}</td><td>${x.targetMonth?esc(MON[pd(x.targetMonth).getMonth()]+' '+pd(x.targetMonth).getFullYear()):'—'}</td><td>${esc(x.owner||'—')}</td><td>${chip(x.status,x.status==='Filled'?'good':x.status==='Open'?'teal':x.status==='Cancelled'?'crit':'gold')}</td></tr>`).join('')||`<tr><td colspan="9"><div class="empty"><b>No vacancies yet</b>Add one, or create them from vacant seats on the Org Chart.</div></td></tr>`}</tbody></table></div><div class="pager"><button class="btn sm" id="xl">${ic('dl')}Excel</button></div></div>
  <div class="card pad"><h3>Vacant seats on the Org Chart <span class="chip crit">${vacSeats.length}</span><span class="sp"></span></h3><p class="muted small" style="margin-top:-6px">Seats marked VACANT on the current charts. Turn any of them into a vacancy with one click.</p><div class="tbl-wrap"><table class="stack"><thead><tr><th>Seat</th><th>Chart</th><th></th></tr></thead><tbody>${vacSeats.map(n=>`<tr><td>${esc(n.title)}</td><td>${esc(n.page)}</td><td style="text-align:end">${list('vacs').some(v=>v.seat===n.page+'|'+n.id)?chip('Vacancy open','teal'):`<button class="btn sm" data-mk="${esc(n.page)}|${esc(n.id)}">${ic('plus')}Create vacancy</button>`}</td></tr>`).join('')}</tbody></table></div></div>`;
  $$('tr.click',w).forEach(r=>r.onclick=()=>editVac(r.dataset.id));
  $('#xl',w).onclick=()=>downloadXLSX('Vacancies.xlsx',[{name:'Vacancies',rows:vs.map(x=>({Position:x.position,Department:x.dept||'',Country:x.country||'',Headcount:+x.headcount||1,Hired:hired(x._id),'In process':inproc(x._id),'Target month':x.targetMonth||'','Hiring type':x.hiringType||'',Owner:x.owner||'',Status:x.status,Justification:x.justification||'',Source:x.source||''}))}]);
  $$('[data-mk]',w).forEach(b=>b.onclick=()=>{const [pg,nid]=b.dataset.mk.split('|');const p=list('org').find(x=>x.name===pg);const n=p.nodes.find(x=>x.id===nid);const country=/niger/i.test(pg)?'Niger':/burkina/i.test(pg)?'Burkina':/mali/i.test(pg)?'Mali':'Egypt';editVac(null,{position:n.title,dept:pg,country,headcount:1,status:'Open',seat:pg+'|'+nid,source:'Org Chart'})});
}
function editVac(id,preset){
  const x=id?S.vacs.get(id):{status:'Open',headcount:1,...preset};
  const m=openModal({title:id?'Vacancy':'New vacancy',body:`<div class="grid g2">${fld('Position',inp('position',x.position,'text','required'))}${fld('Department',inp('dept',x.dept))}${fld('Country',sel('country',['Egypt','Niger','Burkina','Mali','Africa'],x.country))}${fld('Headcount',inp('headcount',x.headcount,'number','min="1"'))}${fld('Target month',inp('targetMonth',x.targetMonth,'date'))}${fld('Hiring type',sel('hiringType',['New','Replacement'],x.hiringType))}${fld('Owner (recruiter)',inp('owner',x.owner))}${fld('Status',sel('status',['Planned','Open','On hold','Filled','Cancelled'],x.status))}</div><div style="margin-top:12px">${fld('Justification / notes',`<textarea name="justification">${esc(x.justification||'')}</textarea>`)}</div>
  ${id?`<div class="sec" style="margin-top:16px"><h4>Candidates linked</h4>${list('cands').filter(c=>c.vacancyId===id).map(c=>`<div class="row" style="padding:5px 0"><a href="#" data-c="${esc(c._id)}">${esc(c.name)}</a><span class="sp"></span>${stChip(c.status)}</div>`).join('')||'<span class="muted small">None yet</span>'}</div>`:''}`,
  foot:`${id?`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $$('[data-c]',m).forEach(a=>a.onclick=e=>{e.preventDefault();closeModal(m);openCand(a.dataset.c)});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.position){toast('Position is required');return}await put('vacancies',id||null,{...x,...f,source:x.source||'System'});closeModal(m);toast('Vacancy saved');if(!id)log(`New vacancy: ${f.position} · ${f.country}`)};
  const r=$('#rm',m);if(r)r.onclick=async()=>{if(await confirmBox('Delete vacancy',`Delete <b>${esc(x.position)}</b>?`,'Delete',true)){await del('vacancies',id);closeModal(m)}};
}
function taDash(w){
  const cs=list('cands');const dec=cs.filter(c=>['Rejected','Hired','Offer','Offer Accepted'].includes(c.status)||(c.stages||[]).some(s=>s.result));
  const passHR=cs.filter(c=>(c.stages||[])[0]&&c.stages[0].result==='Accepted').length;
  const scored=cs.map(candScore).filter(v=>v!=null);
  const stageStats=new Map;cs.forEach(c=>(c.stages||[]).forEach(s=>{if(!s.result)return;const k=s.label.replace(/^Interview \d$/,'Interview round');const o=stageStats.get(k)||{a:0,n:0};o.n++;if(s.result==='Accepted')o.a++;stageStats.set(k,o)}));
  const passRates=[...stageStats].filter(([,o])=>o.n>=3).map(([k,o])=>[k,Math.round(o.a*100/o.n)]).sort((a,b)=>b[1]-a[1]).slice(0,10);
  w.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Candidates on file</div><div class="v">${cs.length}</div><div class="n">${cs.filter(c=>ACTIVE_ST.includes(c.status)).length} in process now</div></div><div class="kpi"><div class="l">Passed first interview</div><div class="v">${pct(passHR,cs.filter(c=>(c.stages||[])[0]&&c.stages[0].result).length)}%</div><div class="n">of those with a first result</div></div><div class="kpi"><div class="l">Average stage score</div><div class="v">${scored.length?Math.round(scored.reduce((a,b)=>a+b,0)/scored.length)+'%':'—'}</div><div class="n">${scored.length} scored candidates</div></div><div class="kpi"><div class="l">Hired through the system</div><div class="v">${cs.filter(c=>c.status==='Hired').length}</div><div class="n">Sent to Personnel</div></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Candidates by status</h3>${barsHTML(countBy(cs,c=>c.status))}</div><div class="card pad"><h3>Candidates by recruiter</h3>${barsHTML(countBy(cs,c=>c.recruiter).slice(0,10))}</div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Best channels (candidates)</h3>${barsHTML(countBy(cs.filter(c=>c.channel),c=>c.channel).slice(0,8))}</div><div class="card pad"><h3>Pass rate by stage</h3>${barsHTML(passRates,{max:100,fmt:v=>v+'%'})}</div></div>
  <div class="card pad"><h3>Most-recruited jobs</h3>${barsHTML(countBy(cs,c=>c.job).slice(0,12))}</div>`;
}
