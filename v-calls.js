/* ============ Phone interviews (per recruiter) · Interview week board · Database (as the sheets) ============ */
const CL={rec:'',month:'',res:'',q:'',page:0,week:null};
try{CL.rec=localStorage.getItem('af-rec')||''}catch(e){}
function allCalls(){const out=[];S.calls.forEach((ch,id)=>(ch.items||[]).forEach(c=>out.push({...c,_chunk:id})));return out}
const recSlug=r=>String(r||'na').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'na';
async function saveCall(call,prevChunk){
  const id=`${recSlug(call.recruiter)}-${String(call.date||todayISO()).slice(0,7)}`;
  if(prevChunk&&prevChunk!==id){const old=S.calls.get(prevChunk);if(old)await put('calls',prevChunk,{...old,items:(old.items||[]).filter(x=>x.id!==call.id)})}
  const ch=S.calls.get(id)||{recruiter:call.recruiter,month:id.slice(-7),items:[]};
  const items=(ch.items||[]).filter(x=>x.id!==call.id);const c={...call};delete c._chunk;items.push(c);
  await put('calls',id,{...ch,recruiter:call.recruiter,month:id.slice(-7),items:items.sort((a,b)=>String(a.date).localeCompare(String(b.date)))});
}
async function deleteCall(call){const ch=S.calls.get(call._chunk);if(ch)await put('calls',call._chunk,{...ch,items:(ch.items||[]).filter(x=>x.id!==call.id)})}
const CALL_CATS=['Interview Scheduled / Follow-up','Positive / Good Fit','No Answer / Unreachable','Not Interested / Withdrew','Over Budget','Experience / Profile Mismatch','Location / Travel / Relocation','Language','Attitude / Stability','Notice Period','Other / Background Notes','No Comment'];
const SOURCES=['LinkedIn','Wuzzuf','Facebook','Recommendation','Indeed','Bayt','Headhunting','Database'];

function taCalls(w){
  const all=allCalls();const recs=uniq(all.map(c=>c.recruiter).concat(recruiters()));
  const months=uniq(all.map(c=>String(c.date).slice(0,7))).reverse();
  const draw=keep=>{
    const q=norm(CL.q);
    const rows=all.filter(c=>(!CL.rec||c.recruiter===CL.rec)&&(!CL.month||String(c.date).startsWith(CL.month))&&(!CL.res||(CL.res==='Pending'?!c.result:c.result===CL.res))&&(!q||norm(`${c.name} ${c.mobile} ${c.job}`).includes(q))).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id)));
    const acc=rows.filter(c=>c.result==='Accepted').length,rej=rows.filter(c=>c.result==='Rejected').length,na=rows.filter(c=>/No Answer/.test(c.category||'')).length;
    const P=50,pg=Math.min(CL.page,Math.max(0,Math.ceil(rows.length/P)-1));
    const html=`<div class="kpis"><div class="kpi hero"><div class="l">Phone calls</div><div class="v">${rows.length}</div><div class="n">${esc(CL.rec||'All recruiters')}${CL.month?' · '+esc(CL.month):''}</div></div><div class="kpi"><div class="l">Accepted for interview</div><div class="v">${acc}</div><div class="n">${pct(acc,acc+rej)}% of decided calls</div></div><div class="kpi"><div class="l">Rejected</div><div class="v">${rej}</div></div><div class="kpi"><div class="l">No answer</div><div class="v">${pct(na,rows.length)}%</div><div class="n">${na} calls</div></div><div class="kpi"><div class="l">Jobs covered</div><div class="v">${uniq(rows.map(c=>c.job)).length}</div></div></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Date</th><th>Candidate</th><th>Job</th><th>Source</th><th>Exp.</th><th>Current → Expected</th><th>Phone interview comments</th><th>Acc / Rej</th><th>Interview</th></tr></thead><tbody>
    ${rows.slice(pg*P,pg*P+P).map(c=>`<tr class="click" data-id="${esc(c.id)}"><td style="white-space:nowrap">${fd(c.date)}<div class="muted small">${esc(c.recruiter||'')}</div></td><td><span class="nm">${esc(c.name)}</span><div class="muted small">${esc(c.mobile||'')}${c.age?' · '+esc(c.age):''}${c.residence?' · '+esc(c.residence):''}</div></td><td>${esc(c.job||'')}<div class="muted small">${esc(c.dept||'')}${c.language?' · '+esc(c.language):''}</div></td><td>${esc(c.source||'')}${c.adhh?` <span class="muted small">${esc(c.adhh)}</span>`:''}</td><td>${esc(c.exp||'')}</td><td class="small">${esc(c.curSal||'—')} → ${esc(c.expSal||'—')}</td><td class="small" style="max-width:280px">${esc(c.comments||'')}${c.category?`<div class="muted" style="font-size:11.5px">${esc(c.category)}</div>`:''}</td><td>${c.result==='Accepted'?chip('Accepted','good'):c.result==='Rejected'?chip('Rejected','crit'):'—'}</td><td style="white-space:nowrap">${c.ivDate?`${fd(c.ivDate)}<div class="muted small">${esc(c.ivTime||'')}${c.attended==='yes'?' · came':c.attended==='no'?' · no show':''}</div>`:'—'}</td></tr>`).join('')||`<tr><td colspan="9"><div class="empty"><b>No calls</b>Log a call with “+ Call”.</div></td></tr>`}</tbody></table></div>
    <div class="pager">${rows.length} calls · page ${pg+1} of ${Math.max(1,Math.ceil(rows.length/P))}<button class="btn sm" id="pp" ${pg?'':'disabled'}>Previous</button><button class="btn sm" id="pn" ${(pg+1)*P<rows.length?'':'disabled'}>Next</button></div></div>`;
    if(keep)$('#cw',w).innerHTML=html;else{
      w.innerHTML=`<div class="filters"><select id="cr"><option value="">All recruiters</option>${opt(recs,CL.rec)}</select><select id="cm"><option value="">All months</option>${opt(months.map(m=>[m,MON[+m.slice(5)-1]+' '+m.slice(0,4)]),CL.month)}</select><select id="cs">${opt([['','All results'],['Accepted','Accepted'],['Rejected','Rejected'],['Pending','Not decided']],CL.res)}</select><input class="search" id="cq" placeholder="Search name, mobile or job" value="${esc(CL.q)}"><button class="btn pri" id="nc">${ic('plus')}Call</button><button class="btn" id="cx">${ic('dl')}Excel</button></div><div id="cw">${html}</div>`;
      $('#cr',w).onchange=e=>{CL.rec=e.target.value;try{localStorage.setItem('af-rec',CL.rec)}catch(x){}CL.page=0;draw(true)};$('#cm',w).onchange=e=>{CL.month=e.target.value;CL.page=0;draw(true)};$('#cs',w).onchange=e=>{CL.res=e.target.value;CL.page=0;draw(true)};
      let t;$('#cq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{CL.q=e.target.value;CL.page=0;draw(true)},200)};
      $('#nc',w).onclick=()=>editCall();$('#cx',w).onclick=()=>callsXlsx();
    }
    $$('#cw tr[data-id]',w).forEach(r=>r.onclick=()=>editCall(all.find(c=>c.id===r.dataset.id)));
    $('#pp',w).onclick=()=>{CL.page=pg-1;draw(true)};$('#pn',w).onclick=()=>{CL.page=pg+1;draw(true)};
  };draw();
}
function editCall(c){
  const isNew=!c;c=c||{id:'c'+Date.now().toString(36),date:todayISO(),recruiter:CL.rec||(S.me.name||'').split(' ')[0]||''};
  const vacs=list('vacs').filter(v=>['Open','Planned'].includes(v.status));
  const m=openModal({title:isNew?'Log a phone call':`Call · ${c.name}`,wide:true,body:`<div class="grid g4">${fld('Date',inp('date',c.date,'date'))}${fld('Recruiter',`<input name="recruiter" list="rl" value="${esc(c.recruiter||'')}"><datalist id="rl">${recruiters().map(r=>`<option value="${esc(r)}">`).join('')}</datalist>`)}${fld('Source',`<input name="source" list="sl" value="${esc(c.source||'')}"><datalist id="sl">${SOURCES.map(r=>`<option value="${r}">`).join('')}</datalist>`)}${fld('Ad / HH',sel('adhh',['','Ad','HH'],c.adhh))}
   ${fld('Job',`<input name="job" list="jl" value="${esc(c.job||'')}"><datalist id="jl">${uniq([...vacs.map(v=>v.position),...allCalls().map(x=>x.job)]).map(j=>`<option value="${esc(j)}">`).join('')}</datalist>`)}${fld('Department',inp('dept',c.dept))}${fld('Language',sel('language',['','Arabic','English','French'],c.language))}${fld('Name',inp('name',c.name,'text','required'))}
   ${fld('Mobile',inp('mobile',c.mobile,'tel'))}${fld('Age',inp('age',c.age))}${fld('Nationality',inp('nationality',c.nationality))}${fld('Residence',inp('residence',c.residence))}
   ${fld('Years of experience',inp('exp',c.exp))}${fld('Current salary',inp('curSal',c.curSal))}${fld('Benefits',inp('benefit',c.benefit))}${fld('Expected salary',inp('expSal',c.expSal))}</div>
   <div style="margin-top:12px">${fld('Phone interview comments',`<textarea name="comments">${esc(c.comments||'')}</textarea>`)}</div>
   <div class="grid g4" style="margin-top:12px">${fld('Acc / Rej',sel('result',[['','—'],'Accepted','Rejected'],c.result))}${fld('Reason',inp('reason',c.reason))}${fld('Interview date',inp('ivDate',c.ivDate,'date'))}${fld('Interview time',inp('ivTime',c.ivTime,'time'))}${fld('Comment category',sel('category',[['',''],...CALL_CATS],c.category))}${fld('Hiring for',sel('hiringFor',['','Egypt','Niger','Burkina','Mali'],c.hiringFor))}</div>
   ${c.candidateId?`<p class="small" style="margin-top:10px">${chip('In the database','good')} <a href="#" id="oc">Open candidate</a></p>`:''}`,
   foot:`${isNew?'':`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Delete</button>`}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('[name=job]',m).onchange=e=>{const v=vacs.find(x=>x.position===e.target.value);if(v){const d=$('[name=dept]',m);if(!d.value)d.value=v.dept||'';const h=$('[name=hiringFor]',m);if(!h.value)h.value=v.country||''}};
  const oc=$('#oc',m);if(oc)oc.onclick=e=>{e.preventDefault();closeModal(m);openCand(c.candidateId)};
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name){toast('Name is required');return}if(f.result==='Accepted'&&!f.ivDate){toast('Add the interview date so it shows on the week board')}
    const call={...c,...f};Object.keys(call).forEach(k=>{if(call[k]===''||call[k]==null)delete call[k]});
    await saveCall(call,c._chunk);closeModal(m);toast('Call saved');if(isNew&&f.result==='Accepted')log(`${f.name} booked for interview ${f.ivDate?fd(f.ivDate):''} ${f.ivTime||''} — ${f.job||''}`)};
  const r=$('#rm',m);if(r)r.onclick=async()=>{if(await confirmBox('Delete call',`Delete the call with <b>${esc(c.name)}</b>?`,'Delete',true)){await deleteCall(c);closeModal(m)}};
}

/* ---------- Interview week board ---------- */
function weekStart(d){const x=pd(d)||new Date();const day=x.getDay();x.setDate(x.getDate()-day);return `${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`} // Sunday
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
function taWeek(w){
  if(!CL.week)CL.week=weekStart(todayISO());
  const days=[0,1,2,3,4,5,6].map(i=>addDays(CL.week,i));
  const calls=allCalls().filter(c=>c.result==='Accepted'&&c.ivDate&&c.ivDate>=days[0]&&c.ivDate<=days[6]&&(!CL.rec||c.recruiter===CL.rec));
  const cands=list('cands').filter(c=>c.interviewDate&&c.interviewDate>=days[0]&&c.interviewDate<=days[6]&&!calls.some(k=>k.candidateId===c._id)&&(!CL.rec||c.recruiter===CL.rec));
  const items=d=>[...calls.filter(c=>c.ivDate===d).map(c=>({t:c.ivTime||'',k:'call',c})),...cands.filter(c=>c.interviewDate===d).map(c=>({t:c.interviewTime||'',k:'cand',c}))].sort((a,b)=>String(a.t).localeCompare(String(b.t)));
  const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const total=calls.length+cands.length;
  w.innerHTML=`<div class="filters"><button class="btn sm" id="wp">‹ Previous week</button><b style="font-size:15px">${fd(days[0])} – ${fd(days[6])}</b><button class="btn sm" id="wn">Next week ›</button><button class="btn sm" id="wt">This week</button><select id="wr"><option value="">All recruiters</option>${opt(recruiters(),CL.rec)}</select><span style="flex:1"></span>${chip(`${total} interviews`,'teal')}</div>
  <div class="board" style="grid-auto-columns:minmax(200px,1fr)">${days.map((d,i)=>{const it=items(d);const today=d===todayISO();return `<div class="col" style="${today?'border-color:var(--teal);box-shadow:0 0 0 2px var(--teal-l)':''}${i>=5?';opacity:.85':''}"><h4>${DN[i]} ${pd(d).getDate()} ${MON[pd(d).getMonth()]}${today?' · today':''}<span class="n">${it.length}</span></h4>
    ${it.map(({t,k,c})=>k==='call'?`<div class="cc" data-call="${esc(c.id)}"><div class="row" style="gap:6px"><b style="color:var(--teal)">${esc(t||'—')}</b><span class="sp"></span>${c.attended==='yes'?chip('Came','good'):c.attended==='no'?chip('No show','crit'):''}</div><div class="nm">${esc(c.name)}</div><div class="jb">${esc(c.job||'')} · ${esc(c.recruiter||'')}</div><div class="muted small">${esc(c.mobile||'')}</div>${!c.attended?`<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm pri" data-came>Came ✓</button><button class="btn sm" data-ns>No show</button></div>`:c.candidateId?`<a href="#" data-oc="${esc(c.candidateId)}" class="small">Open in database</a>`:''}</div>`
      :`<div class="cc" data-cand="${esc(c._id)}"><div class="row"><b style="color:var(--teal)">${esc(t||'—')}</b><span class="sp"></span>${stChip(c.status)}</div><div class="nm">${esc(c.name)}</div><div class="jb">${esc(c.job)} · ${esc(c.recruiter||'')}</div></div>`).join('')||'<div class="muted small" style="padding:6px">No interviews</div>'}</div>`}).join('')}</div>
  <p class="muted small">Everyone accepted on a phone call with an interview date shows here. Press “Came ✓” when they arrive — they move into the interviews database with their phone-call details.</p>`;
  $('#wp',w).onclick=()=>{CL.week=addDays(CL.week,-7);taWeek(w)};$('#wn',w).onclick=()=>{CL.week=addDays(CL.week,7);taWeek(w)};$('#wt',w).onclick=()=>{CL.week=weekStart(todayISO());taWeek(w)};
  $('#wr',w).onchange=e=>{CL.rec=e.target.value;taWeek(w)};
  const byId=new Map(calls.map(c=>[c.id,c]));
  $$('[data-call]',w).forEach(el=>{const c=byId.get(el.dataset.call);el.onclick=e=>{if(e.target.closest('button,a'))return;editCall(c)};
    const cm=$('[data-came]',el);if(cm)cm.onclick=()=>cameToInterview(c);const ns=$('[data-ns]',el);if(ns)ns.onclick=async()=>{await saveCall({...c,attended:'no'},c._chunk);toast('Marked as no show')};
    const o=$('[data-oc]',el);if(o)o.onclick=e=>{e.preventDefault();openCand(o.dataset.oc)}});
  $$('[data-cand]',w).forEach(el=>el.onclick=()=>openCand(el.dataset.cand));
}
async function cameToInterview(c){
  const v=list('vacs').find(x=>norm(x.position)===norm(c.job));
  const ini=String(c.recruiter||'').split(/\s+/).map(x=>x[0]).join('.').toUpperCase();
  const existing=list('cands').find(x=>norm(x.name)===norm(c.name)&&norm(x.job)===norm(c.job));
  const body={name:c.name,job:c.job||'',dept:c.dept||'',mobile:c.mobile||'',age:+c.age||c.age||null,nationality:c.nationality||'',country:c.hiringFor||(v&&v.country)||'Egypt',recruiter:c.recruiter||'',piBy:ini,channel:c.source||'',adhh:c.adhh||'',phoneDate:c.date,interviewDate:c.ivDate,interviewTime:c.ivTime||'',vacancyId:v?v._id:'',
    stages:existing?existing.stages||[]:[],status:'Interviewing',notes:[c.comments,c.expSal?'Expected: '+c.expSal:''].filter(Boolean).join(' · '),source:'Phone interview',callId:c.id,createdAt:Date.now()};
  const cid=await put('candidates',existing?existing._id:null,existing?{...existing,...body,stages:existing.stages||[]}:body);
  await saveCall({...c,attended:'yes',candidateId:cid},c._chunk);
  log(`${c.name} came to the interview — added to the database (${c.job||''})`);toast('In the database — add the interview results');openCand(cid);
}

/* ---------- Database: candidates exactly as the Database sheet ---------- */
function taDatabase(w){
  const yrs=uniq(list('cands').map(c=>String(c.interviewDate||c.phoneDate||'').slice(0,4)).filter(Boolean)).reverse();
  const yr=CL.dbYear||yrs[0]||String(new Date().getFullYear());
  const draw=keep=>{
    const q=norm(TA.q);
    const rows=list('cands').filter(c=>String(c.interviewDate||c.phoneDate||'').startsWith(yr)||(!c.interviewDate&&!c.phoneDate&&yr===String(new Date().getFullYear()))).filter(c=>(!TA.rec||c.recruiter===TA.rec)&&(!q||norm(`${c.name} ${c.job} ${c.mobile}`).includes(q))).sort((a,b)=>String(a.phoneDate||a.interviewDate||'').localeCompare(String(b.phoneDate||b.interviewDate||'')));
    const P=50,pg=Math.min(TA.page,Math.max(0,Math.ceil(rows.length/P)-1));
    const html=`<div class="card"><div class="tbl-wrap"><table class="mapt" style="font-size:12px"><thead><tr><th>#</th><th>P.I. date</th><th>P.I. by</th><th>Source</th><th>Ad / HH</th><th>Job</th><th>Department</th><th>Candidate</th><th>Mob.</th><th>Age</th><th>Nationality</th><th>Interview date</th><th>Hiring For</th>${[1,2,3,4,5,6].map(i=>`<th>${['1st','2nd','3rd','4th','5th','6th'][i-1]} Interview</th><th>Eval. ${i}</th>`).join('')}<th>Comment</th></tr></thead><tbody>
    ${rows.slice(pg*P,pg*P+P).map((c,i)=>`<tr class="click" data-id="${esc(c._id)}" style="cursor:pointer"><td>${pg*P+i+1}</td><td>${c.phoneDate?fd(c.phoneDate):''}</td><td>${esc(c.piBy||c.recruiter||'')}</td><td>${esc(c.channel||'')}</td><td>${esc(c.adhh||'')}</td><td>${esc(c.job||'')}</td><td>${esc(c.dept||'')}</td><td style="text-align:start;font-weight:600">${esc(c.name)}</td><td>${esc(c.mobile||'')}</td><td>${esc(c.age||'')}</td><td>${esc(c.nationality||'')}</td><td>${c.interviewDate?fd(c.interviewDate):''}</td><td>${esc(c.country||'')}</td>${[0,1,2,3,4,5].map(k=>{const s=(c.stages||[])[k];return s?`<td>${esc(s.interviewer||s.label)}</td><td class="${s.result==='Accepted'?'rA':s.result==='Rejected'?'rR':s.result==='Hold'?'rH':''}"><b>${esc(s.result||'')}</b>${s.score!=null?' '+s.score+'%':''}</td>`:'<td></td><td></td>'}).join('')}<td style="text-align:start;max-width:220px">${esc(c.notes||'')}</td></tr>`).join('')}</tbody></table></div>
    <div class="pager">${rows.length} candidates in ${yr} · page ${pg+1} of ${Math.max(1,Math.ceil(rows.length/P))}<button class="btn sm" id="pp" ${pg?'':'disabled'}>Previous</button><button class="btn sm" id="pn" ${(pg+1)*P<rows.length?'':'disabled'}>Next</button></div></div>`;
    if(keep)$('#dw',w).innerHTML=html;else{
      w.innerHTML=`<div class="filters"><select id="dy">${opt(yrs.length?yrs:[yr],yr)}</select><select id="dr"><option value="">All recruiters</option>${opt(uniq(list('cands').map(c=>c.recruiter)),TA.rec)}</select><input class="search" id="dq" placeholder="Search name, job or mobile" value="${esc(TA.q)}"><button class="btn" id="dx">${ic('dl')}Excel (as the Database sheet)</button></div><div id="dw">${html}</div>`;
      $('#dy',w).onchange=e=>{CL.dbYear=e.target.value;TA.page=0;taDatabase(w)};$('#dr',w).onchange=e=>{TA.rec=e.target.value;TA.page=0;draw(true)};
      let t;$('#dq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{TA.q=e.target.value;TA.page=0;draw(true)},200)};
      $('#dx',w).onclick=()=>databaseXlsx(rows,yr);
    }
    $$('#dw tr[data-id]',w).forEach(r=>r.onclick=()=>openCand(r.dataset.id));
    $('#pp',w).onclick=()=>{TA.page=pg-1;draw(true)};$('#pn',w).onclick=()=>{TA.page=pg+1;draw(true)};
  };draw();
}
async function databaseXlsx(rows,yr){
  const wb=await xlWorkbook();if(!wb)return;const ws=wb.addWorksheet(String(yr));
  const H=['#','P.I. date','P.I. by','Source','Ad / HH','Job','Department','Candidate','Mob.','Age','Nationality','interview date','Time','Hiring For',...[1,2,3,4,5,6].flatMap(i=>[`${['1st','2nd','3rd','4th','5th','6th'][i-1]} Interview`,`Eval. ${i}`]),'Comment'];
  ws.columns=H.map(h=>({width:/Candidate|Job|Comment/.test(h)?24:/Interview/.test(h)?16:11}));
  const hr=ws.getRow(1);H.forEach((h,i)=>{const c=hr.getCell(i+1);c.value=h;xHead(c)});ws.views=[{state:'frozen',ySplit:1}];
  rows.forEach((c,i)=>{const r=ws.getRow(i+2);const st=c.stages||[];[i+1,c.phoneDate?pd(c.phoneDate):'',c.piBy||c.recruiter||'',c.channel||'',c.adhh||'',c.job||'',c.dept||'',c.name,c.mobile||'',c.age||'',c.nationality||'',c.interviewDate?pd(c.interviewDate):'',c.interviewTime||'',c.country||'',...[0,1,2,3,4,5].flatMap(k=>st[k]?[st[k].interviewer||st[k].label,st[k].result||'']:['','']),c.notes||''].forEach((v,k)=>{const cell=r.getCell(k+1);cell.value=v;cell.border=XB;if(v instanceof Date)cell.numFmt='dd/mm/yyyy'})});
  await xSave(wb,`Database Master ${yr}.xlsx`);
}
async function callsXlsx(){
  const wb=await xlWorkbook();if(!wb)return;const all=allCalls();
  const H=['#','Date','Recruiter','Source','Ad/HH','Job','Dept.','Language','Name','Mobile','Age','Nationality','Residence','Y. of Exp.','Current Salary','Benefit','Expected Salary','Phone interview Comments','Acc / Rej','Reason','Interview Time','Interview Date','Comment Category'];
  const sheet=(name,rows)=>{const ws=wb.addWorksheet(name.slice(0,31));ws.columns=H.map(h=>({width:/Comments/.test(h)?40:/Name|Job/.test(h)?22:12}));const hr=ws.getRow(1);H.forEach((h,i)=>{const c=hr.getCell(i+1);c.value=h;xHead(c)});ws.views=[{state:'frozen',ySplit:1}];
    rows.forEach((c,i)=>{const r=ws.getRow(i+2);[i+1,pd(c.date),c.recruiter,c.source,c.adhh,c.job,c.dept,c.language,c.name,c.mobile,c.age,c.nationality,c.residence,c.exp,c.curSal,c.benefit,c.expSal,c.comments,c.result,c.reason,c.ivTime,c.ivDate?pd(c.ivDate):'',c.category].forEach((v,k)=>{const cell=r.getCell(k+1);cell.value=v??'';cell.border=XB;if(v instanceof Date)cell.numFmt='dd/mm/yyyy'})})};
  const sorted=all.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  sheet('All Interviews',sorted);uniq(sorted.map(c=>c.recruiter)).forEach(r=>sheet(r,sorted.filter(c=>c.recruiter===r)));
  await xSave(wb,'Phone Interviews Database.xlsx');
}
function callsDash(){
  const all=allCalls();const dec=all.filter(c=>c.result);const acc=all.filter(c=>c.result==='Accepted');
  return `<div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Phone calls by recruiter</h3>${barsHTML(countBy(all,c=>c.recruiter))}</div><div class="card pad"><h3>Call outcomes</h3>${barsHTML(countBy(all.filter(c=>c.category),c=>c.category).slice(0,10))}</div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Accepted for interview by channel</h3>${barsHTML(countBy(acc,c=>c.source).slice(0,8))}</div><div class="card pad"><h3>Calls per month</h3>${barsHTML(countBy(all,c=>String(c.date).slice(0,7)).sort((a,b)=>a[0].localeCompare(b[0])).map(([m,n])=>[MON[+m.slice(5)-1]+' '+m.slice(0,4),n]))}</div></div>
  <p class="muted small">${all.length} phone calls · ${pct(acc.length,dec.length)}% accepted of decided calls.</p>`;
}

/* recruitment tabs with phone calls, week board and database */
const _vRecruitBase=vRecruit;
vRecruit=function(v,sub){
  if(sub)TA.tab=sub;
  const okTabs=['jobs','map','calls','week','board','applications','database','analytics'];if(!okTabs.includes(TA.tab))TA.tab=TA.tab==='candidates'?'database':'jobs';
  const nApp=(S.subs||[]).filter(s=>s.form==='application'&&s.status==='new').length;
  const wk=weekStart(todayISO());const nWeek=allCalls().filter(c=>c.result==='Accepted'&&c.ivDate&&c.ivDate>=wk&&c.ivDate<=addDays(wk,6)&&!c.attended).length;
  setTop('Recruitment','Jobs, phone interviews, the interview week, the MAP and the database — from first call to hand-over',`<button class="btn" id="addVac">${ic('plus')}Job</button><button class="btn" id="addCall">${ic('plus')}Call</button><button class="btn pri" id="addCand">${ic('plus')}Candidate</button>`);
  const tabs=[['jobs','Jobs'],['calls','Phone interviews'],['week','Interview week'],['map','MAP'],['board','Pipeline'],['applications','Applications'],['database','Database'],['analytics','Dashboard']];
  v.innerHTML=`<div class="tabs">${tabs.map(([k,l])=>`<button data-t="${k}" class="${TA.tab===k?'on':''}">${l}${k==='applications'&&nApp?`<span class="cnt">${nApp}</span>`:''}${k==='week'&&nWeek?`<span class="cnt" style="background:var(--teal)">${nWeek}</span>`:''}</button>`).join('')}</div><div id="tav"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>{location.hash=b.dataset.t==='jobs'?'recruitment':'recruitment-'+b.dataset.t});
  $('#addCand').onclick=()=>editCand();$('#addVac').onclick=()=>editVac();$('#addCall').onclick=()=>editCall();
  const w=$('#tav');
  ({jobs:taJobs,map:taMap,calls:taCalls,week:taWeek,board:taBoard,applications:taApps,database:taDatabase,analytics:x=>{taDash(x);x.insertAdjacentHTML('afterbegin',`<h3 style="font-size:15px;margin:0 0 10px">Phone interviews</h3>${callsDash()}<h3 style="font-size:15px;margin:16px 0 10px">Interviews database</h3>`)}})[TA.tab](w);
};
