/* ============ Forms & links · submissions inbox · turning forms into records ============ */
const FV={tab:'forms',f:'',st:'new'};
const FORM_KEYS=['application','hiring-request','candidate-eval','final-eval','exit-interview'];
const FORM_USE={'application':'Candidates fill it and attach their CV','hiring-request':'Managers request a new hire','candidate-eval':'One interviewer scores a candidate','final-eval':'HR + 2 technical interviewers, tests and final approval','exit-interview':'Leavers fill it on their last days'};
function vForms(v,sub){
  if(sub)FV.tab=sub;
  const subs=S.subs||[];const nNew=subs.filter(s=>s.status==='new').length;
  setTop('Forms','Every Adamco form as a link — fill online, keep the answers, download in the original layout');
  v.innerHTML=`<div class="tabs">${[['forms','Forms & links'],['inbox','Filled forms']].map(([k,l])=>`<button data-t="${k}" class="${FV.tab===k?'on':''}">${l}${k==='inbox'&&nNew?`<span class="cnt">${nNew}</span>`:''}</button>`).join('')}</div><div id="fvv"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='forms'?'forms':'forms-inbox');
  const w=$('#fvv');
  if(FV.tab==='forms'){
    w.innerHTML=`${BE.mode==='claude'?`<div class="banner">Here inside Claude you fill the forms for people. The public links (send to a candidate, a manager or a leaver) work in the GitHub version.</div>`:''}<div class="rcards">${FORM_KEYS.flatMap(k=>Object.entries(FORMS.DEFS[k].langs).map(([lg,lab])=>`<div class="rcard" style="cursor:default"><i>${esc(lab)}</i><b>${esc(FORMS.DEFS[k].title)}</b><span>${esc(FORM_USE[k])}</span><div class="row" style="margin-top:12px;gap:6px"><button class="btn sm pri" data-fill="${k}|${lg}">Fill now</button>${BE.mode==='supabase'?`<button class="btn sm" data-cp="${esc(formLink(k,{lang:lg}))}">Copy link</button><a class="btn sm" href="${esc(formLink(k,{lang:lg}))}" target="_blank" rel="noopener">Open</a>`:''}<button class="btn sm" data-blank="${k}|${lg}">${ic('pdf')}Blank</button></div></div>`)).join('')}</div>`;
    $$('[data-fill]',w).forEach(b=>b.onclick=()=>{const [k,lg]=b.dataset.fill.split('|');fillForm(k,{lang:lg})});
    $$('[data-cp]',w).forEach(b=>b.onclick=()=>copyText(b.dataset.cp));
    $$('[data-blank]',w).forEach(b=>b.onclick=async()=>{const [k,lg]=b.dataset.blank.split('|');const el=document.createElement('div');el.innerHTML=FORMS.html(k,{mode:'view',lang:lg,logo:await getLogo()});await downloadPDF(`${FORMS.DEFS[k].title}.pdf`,el.firstElementChild,{raw:true})});
  }else{
    const rows=subs.filter(s=>(!FV.f||s.form===FV.f)&&(FV.st==='all'||s.status===FV.st)).sort((a,b)=>b.created_at-a.created_at);
    w.innerHTML=`<div class="filters"><select id="ff"><option value="">All forms</option>${opt(FORM_KEYS.map(k=>[k,FORMS.DEFS[k].title]),FV.f)}</select><select id="fs">${opt([['new','New'],['processed','Done'],['all','All']],FV.st)}</select></div>
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Received</th><th>Form</th><th>Details</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(s=>`<tr class="click" data-id="${esc(s.id)}"><td>${esc(fdt(s.created_at))}</td><td>${esc(FORMS.DEFS[s.form]?FORMS.DEFS[s.form].title:s.form)}</td><td>${esc(FORMS.DEFS[s.form]?FORMS.DEFS[s.form].summary(s.data||{}):'')}</td><td>${s.status==='new'?chip('New','gold'):chip('Done','good')}</td><td style="text-align:end"><button class="btn sm">Open</button></td></tr>`).join('')||`<tr><td colspan="5"><div class="empty"><b>Nothing here</b>Filled forms appear here as soon as someone sends one.</div></td></tr>`}</tbody></table></div></div>`;
    $('#ff',w).onchange=e=>{FV.f=e.target.value;vForms(v)};$('#fs',w).onchange=e=>{FV.st=e.target.value;vForms(v)};
    $$('tr[data-id]',w).forEach(r=>r.onclick=()=>viewSubmission(rows.find(x=>x.id===r.dataset.id)));
  }
}
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Link copied')}catch(e){toast('Select the link and copy it')}}

/* fill a form inside the system */
async function fillForm(key,{lang,values={},ref=null,onSaved,title}={}){
  const logo=await getLogo();const d=FORMS.DEFS[key];
  const m=openModal({title:title||d.title,wide:true,body:`<div style="background:var(--panel2);padding:10px;border-radius:12px;overflow:auto">${FORMS.html(key,{mode:'edit',values,lang,logo})}</div>`,
    foot:`<span class="muted small" style="margin-inline-end:auto">Answers are saved under Forms → Filled forms${ref?' and on the person’s file':''}.</span><button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('check')}Save</button>`});
  const root=$('.fx',m);FORMS.liveTotals(root);
  $('#ok',m).onclick=async()=>{const data=FORMS.collect(root);const req=$$('[required]',root).find(el=>el.type!=='file'&&!el.value&&el.type!=='checkbox');if(req){req.focus();toast('Please fill the required fields');return}
    const btn=$('#ok',m);btn.disabled=true;
    try{const id=await SUBS.insert({form:key,lang:root.dataset.lang,ref:ref&&ref.id||null,refKind:ref&&ref.kind||null,job:data.position||data.jobTitle||null,data,by:S.me.id||null});
      closeModal(m);toast('Form saved');log(`${d.title} saved: ${d.summary(data)}`);
      if(onSaved)await onSaved({id,form:key,data,lang:root.dataset.lang,ref:ref&&ref.id,status:'new',created_at:Date.now()});
    }catch(e){btn.disabled=false;toast('Could not save the form')}};
}

/* view a filled form */
async function viewSubmission(s){
  if(!s)return;const logo=await getLogo();const d=FORMS.DEFS[s.form];const cv=(s.files||[])[0];
  const cvLink=cv?`<a href="#" data-asset="${esc(cv.asset)}">${esc(cv.name||'CV')}</a>`:'';
  const actions={application:s.status==='new'?`<button class="btn pri" id="act">${ic('plus')}Add to pipeline</button>`:'',
    'hiring-request':s.status==='new'?`<button class="btn pri" id="act">${ic('plus')}Open as a job</button>`:'',
    'candidate-eval':s.status==='new'?`<button class="btn pri" id="act">Record on candidate</button>`:'',
    'final-eval':s.status==='new'?`<button class="btn pri" id="act">Record on candidate</button>`:'',
    'exit-interview':s.status==='new'?`<button class="btn pri" id="act">Save as exit interview</button>`:''}[s.form]||'';
  const m=openModal({title:`${d?d.title:s.form} · ${fdt(s.created_at)}`,wide:true,body:`<div style="background:var(--panel2);padding:10px;border-radius:12px;overflow:auto" id="pv">${FORMS.html(s.form,{mode:'view',values:s.data||{},lang:s.lang,logo,cv:cvLink})}</div>`,
    foot:`<button class="btn ghost" id="del" style="margin-inline-end:auto">${ic('trash')}Delete</button>${cv?`<button class="btn" data-asset="${esc(cv.asset)}">${ic('dl')}CV</button>`:''}<button class="btn" id="pdf">${ic('pdf')}PDF</button>${s.status==='new'?`<button class="btn" id="done">Mark done</button>`:''}${actions}`});
  $('#pdf',m).onclick=()=>downloadPDF(`${d?d.title:'Form'} - ${(d&&d.who(s.data||{}))||''}.pdf`.replace(/[^\w .\-]/g,''),$('.fx',m),{raw:true});
  const dn=$('#done',m);if(dn)dn.onclick=async()=>{await SUBS.update(s.id,{status:'processed'});closeModal(m);toast('Marked done')};
  $('#del',m).onclick=async()=>{if(await confirmBox('Delete form',`Delete this filled form? This can't be undone.`,'Delete',true)){await SUBS.remove(s.id);closeModal(m)}};
  const a=$('#act',m);if(a)a.onclick=async()=>{closeModal(m);({application:processApplication,'hiring-request':processHiringRequest,'candidate-eval':processEval,'final-eval':processFinal,'exit-interview':processExit})[s.form](s)};
}

/* ---------- turn forms into records ---------- */
const ageFrom=dob=>{const d=pd(dob);return d?Math.floor((new Date()-d)/31557600000):null};
async function processApplication(s){
  const d=s.data||{};const cv=(s.files||[])[0];const v=(s.refKind==='vacancy'&&S.vacs.get(s.ref))||list('vacs').find(x=>norm(x.position)===norm(d.position||s.job));
  const cid=await put('candidates',null,{name:d.fullName||'—',job:v?v.position:(d.position||s.job||''),vacancyId:v?v._id:'',country:v?v.country:'',dept:v?v.dept:'',recruiter:v?v.owner||'':'',mobile:d.mobile||'',email:d.email||'',nationality:d.nationality||'',age:ageFrom(d.dob),channel:d.heard==='Other'?(d.heardOther||'Other'):(d.heard||'Application form'),
    expectedSalary:d.expectedSalary||'',stages:[],status:'Phone Screen',phoneDate:todayISO(),source:'Application form',applicationId:s.id,createdAt:Date.now()});
  if(cv)await put('documents',null,{name:cv.name||'CV',ext:extOf(cv.name||'pdf').toUpperCase(),assetId:cv.asset,size:cv.size,link:{kind:'candidate',id:cid,label:d.fullName},tag:'CV',module:'recruitment',ts:Date.now(),by:S.me.id||null});
  await SUBS.update(s.id,{status:'processed',candidateId:cid});log(`Application → pipeline: ${d.fullName} for ${d.position||''}`);toast('Added to the pipeline');openCand(cid);
}
async function processHiringRequest(s){
  const d=s.data||{};
  editVac(null,{position:d.jobTitle||'',dept:d.department||'',country:/niger/i.test(d.location)?'Niger':/burkina/i.test(d.location)?'Burkina':/mali/i.test(d.location)?'Mali':'Egypt',headcount:+d.numToHire||1,hiringType:d.requestType==='Replacement'?'Replacement':'New',status:'Open',justification:[d.reasons,d.requestType==='Replacement'&&d.replacementFor?'Replacement for: '+d.replacementFor:'',d.education?'Education: '+d.education:'',d.experience?'Experience: '+d.experience:''].filter(Boolean).join(' · '),source:'Hiring request',requestId:s.id});
  await SUBS.update(s.id,{status:'processed'});
}
function pickCandidate(title,guess,cb){
  const pool=list('cands').filter(c=>ACTIVE_ST.includes(c.status)||c.status==='Hired').sort((a,b)=>(norm(b.name)===norm(guess))-(norm(a.name)===norm(guess))||String(a.name).localeCompare(b.name));
  const m=openModal({title,body:fld('Candidate',`<select name="c">${opt(pool.map(c=>[c._id,`${c.name} — ${c.job}`]),(pool.find(c=>norm(c.name)===norm(guess))||{})._id)}</select>`),foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Record</button>`});
  $('#ok',m).onclick=()=>{const id=$('[name=c]',m).value;closeModal(m);cb(id)};
}
async function processEval(s,candId){
  const d=s.data||{};
  const go=async cid=>{const c=S.cands.get(cid);const tot=FORMS.evalTotal(d);
    const label=d.stage&&d.stage!=='Other'?(d.stage==='Tech. 1'?'Technical 1':d.stage==='Tech. 2'?'Technical 2':d.stage):'Interview';
    const stages=[...(c.stages||[]),{label,interviewer:d.interviewer||'',result:d.decision||'',score:tot.n?tot.sum:null,date:d.date||todayISO(),notes:d.comments||'',formId:s.id}];
    let status=c.status;if(d.decision==='Rejected')status='Rejected';else if(d.decision==='Hold')status='Hold';else if(d.decision==='Accepted'&&['Phone Screen','Scheduled','Hold'].includes(status))status='Interviewing';
    await patch('candidates',cid,{stages,status});await SUBS.update(s.id,{status:'processed',ref:cid,refKind:'candidate'});log(`Evaluation recorded: ${c.name} — ${label} ${tot.n?tot.sum+'/100':''} ${d.decision||''}`);toast('Recorded on the candidate');};
  if(candId)return go(candId);pickCandidate('Record evaluation on…',d.name,go);
}
async function processFinal(s,candId){
  const d=s.data||{};
  const go=async cid=>{const c=S.cands.get(cid);const col=k=>{let t=0,n=0;for(let j=1;j<=20;j++){const x=+d[k+j];if(x){t+=x;n++}}return n?t:null};
    const add=[['HR','hr','decHR','decHRName'],['Technical 1','t1','decT1','decT1Name'],['Technical 2','t2','decT2','decT2Name']].filter(([,k,dk])=>col(k)!=null||d[dk]).map(([label,k,dk,nk])=>({label,interviewer:d[nk]||'',result:d[dk]||'',score:col(k),date:todayISO(),formId:s.id}));
    if(d.harrison)add.push({label:'Harrison',result:'',score:+d.harrison,date:todayISO(),formId:s.id});
    if(d.frSpeaking||d.frWriting)add.push({label:'French Test',result:'',notes:`S ${d.frSpeaking||'-'} · L ${d.frListening||'-'} · W ${d.frWriting||'-'} · R ${d.frReading||'-'}`,date:todayISO(),formId:s.id});
    if(d.decCOO)add.push({label:'COO',interviewer:d.cooName||'',result:d.decCOO,date:todayISO(),formId:s.id});
    if(d.decCEO)add.push({label:'CEO',result:d.decCEO,date:todayISO(),formId:s.id});
    let stages=[...(c.stages||[])];add.forEach(a=>{const i=stages.findIndex(x=>stageCol(x.label)&&stageCol(x.label)===stageCol(a.label));if(i>=0)stages[i]={...stages[i],...a};else stages.push(a)});
    let status=c.status;const all=add.map(a=>a.result).filter(Boolean);if(all.includes('Rejected'))status='Rejected';else if(d.decCEO==='Accepted')status='Offer';else if(all[all.length-1]==='Hold')status='Hold';else if(all.length)status='Interviewing';
    await patch('candidates',cid,{stages,status});await SUBS.update(s.id,{status:'processed',ref:cid,refKind:'candidate'});log(`Final evaluation recorded: ${c.name}`);toast('Recorded on the candidate — the MAP is updated')};
  if(candId)return go(candId);pickCandidate('Record final evaluation on…',d.name,go);
}
async function processExit(s){
  const d=s.data||{};const avg=(a,b)=>{const v=[];for(let i=a;i<=b;i++){const x=+d['e'+i];if(x)v.push(x)}return v.length?Math.round(v.reduce((p,q)=>p+q,0)/v.length*10)/10:undefined};
  const scores={'Job & Career':avg(1,4),'Direct Manager':avg(5,8),'Pay & Benefits':avg(9,11),'Training & Development':avg(12,13),'Work Climate':avg(14,16)};Object.keys(scores).forEach(k=>scores[k]===undefined&&delete scores[k]);
  const emp=list('emps').find(e=>(d.code&&String(e.code)===String(d.code))||nameMatch(e.name,d.name||''));
  const reasons=FORMS.EXIT_REASONS.filter((_,k)=>d['rsn'+k]);if(d.rsnOther)reasons.push(d.rsnOtherText||'أخرى');
  await put('exits',null,{name:d.name||'',title:d.title||'',dept:d.department||'',branch:d.location||'',hireDate:d.hireDate||null,date:d.lastDay||todayISO(),reason:d.mainReason||reasons[0]||d.endType||'',reasons,endType:d.endType||'',scores,total80:FORMS.exitTotal(d).sum||null,whyLeave:d.q1||'',liked:d.q2||'',disliked:d.q3||'',suggestions:d.q4||'',hrView:d.hrNotes||'',formId:s.id,empId:emp?emp._id:null});
  await SUBS.update(s.id,{status:'processed'});log(`Exit interview saved: ${d.name}`);toast('Saved to exit interviews');
}

/* ---------- hooks on candidate & employee files ---------- */
function candFormsHTML(c){
  const fs=(S.subs||[]).filter(s=>s.ref===c._id||s.candidateId===c._id||(c.applicationId&&s.id===c.applicationId));
  return `<div class="sec"><h4>Forms<span class="sp"></span><button class="btn sm" data-cf="candidate-eval">Evaluation form</button><button class="btn sm" data-cf="final-eval">Final evaluation</button></h4>${fs.map(s=>`<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(FORMS.DEFS[s.form].title)}<br><span class="muted small">${esc(FORMS.DEFS[s.form].summary(s.data||{}))} · ${esc(fdt(s.created_at))}</span></span><button class="btn sm" data-sv="${esc(s.id)}">Open</button></div>`).join('')||'<span class="muted small">No forms yet</span>'}</div>`;
}
function bindCandForms(d,c){
  $$('[data-cf]',d).forEach(b=>b.onclick=()=>{const k=b.dataset.cf;fillForm(k,{values:{name:c.name,position:c.job,department:c.dept,age:c.age,source:c.channel,location:c.country,date:todayISO()},ref:{kind:'candidate',id:c._id},onSaved:async sub=>{k==='candidate-eval'?await processEval(sub,c._id):await processFinal(sub,c._id);refreshDrawer()}})});
  $$('[data-sv]',d).forEach(b=>b.onclick=()=>viewSubmission((S.subs||[]).find(s=>s.id===b.dataset.sv)));
}
function exitFormFor(e){
  const vals={name:e.name,code:e.code,title:e.title,department:e.dept,location:e.branch,hireDate:e.hireDate,lastDay:e.resignDate||todayISO(),sigEmpName:e.name};
  if(BE.mode==='supabase'){const link=formLink('exit-interview',{lang:'ar',ref:e._id,...Object.fromEntries(Object.entries(vals).filter(([,x])=>x).map(([k,x])=>['p_'+k,x]))});
    const m=openModal({title:`Exit interview · ${e.name}`,body:`<p class="muted small" style="margin-top:0">Send the link to ${esc(e.name)} to fill it themselves, or fill it now with them.</p><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(link)}"><button class="btn" id="cp">Copy</button></div>`,foot:`<button class="btn" data-close>Close</button><button class="btn pri" id="fn">Fill now</button>`});
    $('#cp',m).onclick=()=>copyText(link);$('#fn',m).onclick=()=>{closeModal(m);fillForm('exit-interview',{values:vals,ref:{kind:'employee',id:e._id},onSaved:processExit})};return}
  fillForm('exit-interview',{values:vals,ref:{kind:'employee',id:e._id},onSaved:processExit});
}

/* ---------- backup: move everything between the Claude copy and the GitHub copy ---------- */
const BK_COLS=COLS;
async function exportBackup(){
  const out={app:'Adamco Fighters',version:2,exported:new Date().toISOString(),settings:S.settings,collections:{}};
  BK_COLS.forEach(c=>{out.collections[c]={};S[MAPS[c]].forEach((d,id)=>{const x={...d};delete x._id;out.collections[c][id]=x})});
  out.collections.submissions={};(S.subs||[]).forEach(s=>{out.collections.submissions[s.id]=s});
  await saveFile(`Adamco Fighters backup ${todayISO()}.json`,new Blob([JSON.stringify(out)],{type:'application/json'}));
}
async function importBackup(file,prog){
  const j=JSON.parse(await file.text());if(!j.collections)throw new Error('Not an Adamco Fighters backup');
  let n=0;const total=Object.values(j.collections).reduce((s,c)=>s+Object.keys(c).length,0);
  if(BE.mode==='supabase'){
    for(const [col,docs] of Object.entries(j.collections)){if(col==='submissions')continue;const rows=Object.entries(docs).map(([id,data])=>({col,id,data,updated_by:BE.uid}));
      for(let i=0;i<rows.length;i+=400){const {error}=await BE.sb.from('docs').upsert(rows.slice(i,i+400));if(error)throw error;n+=Math.min(400,rows.length-i);prog&&prog(n,total)}}
    const subs=Object.values(j.collections.submissions||{}).map(s=>{const {id,created_at,...r}=s;return {...r,created_at:new Date(created_at||Date.now()).toISOString()}});
    for(let i=0;i<subs.length;i+=200){await BE.sb.from('submissions').insert(subs.slice(i,i+200))}
  }else{
    for(const [col,docs] of Object.entries(j.collections)){if(col==='submissions')continue;for(const [id,data] of Object.entries(docs)){await put(col,id,data);n++;if(n%25===0&&prog)prog(n,total)}}
  }
  if(j.settings)await saveSettings({...j.settings,roles:S.settings.roles||{}});
  log(`Backup restored: ${n} records`);return n;
}
function backupDialog(){
  const m=openModal({title:'Backup & move data',body:`<p class="muted small" style="margin-top:0">Download a full copy of the system (employees, candidates, jobs, org chart, appraisals, training, files list, filled forms). Load it into another copy — for example from Claude into the GitHub version.</p><div class="row"><button class="btn pri" id="ex">${ic('dl')}Download backup</button></div><div class="drop" id="dz" style="margin-top:14px"><b>Restore a backup</b><span class="muted small">Drop the .json file here — existing records with the same id are replaced</span><input type="file" hidden accept=".json,application/json"></div><p id="bp" class="small" style="min-height:1.4em"></p>`,foot:`<button class="btn" data-close>Close</button>`});
  $('#ex',m).onclick=exportBackup;
  dropzone($('#dz',m),async f=>{if(!await confirmBox('Restore backup',`Load <b>${esc(f.name)}</b> into this copy? Records with the same id will be replaced.`,'Restore'))return;
    const p=$('#bp',m);p.textContent='Loading…';try{const n=await importBackup(f,(a,b)=>p.textContent=`Loading… ${a} of ${b}`);p.textContent=`Done — ${n} records loaded.`;toast('Backup restored')}catch(e){console.error(e);p.textContent='This file could not be loaded: '+(e.message||e)}});
}
