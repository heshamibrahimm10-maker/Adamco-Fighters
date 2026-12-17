/* ============ Recruitment: Jobs · MAP · Applications (replaces the earlier tabs) ============ */
const MAP_COLS=['HR','French','Tech. 1','Tech. 2','COO','Harrison','CEO'];
function stageCol(label){const l=norm(label);
  if(!l||/^interview \d$/.test(l))return null;
  if(/french/.test(l))return 'French';if(/harrison/.test(l))return 'Harrison';
  if(/\bceo\b/.test(l))return 'CEO';
  if(/\bcoo\b|c level|deputy|\barm\b/.test(l))return 'COO';
  if(/tech\w* ?2|dept head|department head|country manager/.test(l))return 'Tech. 2';
  if(/tech|direct manager/.test(l))return 'Tech. 1';
  if(/\bhr\b|recruiter|ta section|head of hr|phone/.test(l))return 'HR';
  return null}
const onMap=c=>c.onMap===true||(c.onMap===undefined&&c.source==='TA Map'&&c.status!=='Hired');
function cellOf(c,col){const st=(c.stages||[]).map((s,i)=>({...s,i})).filter(s=>stageCol(s.label)===col);return st[st.length-1]||null}
function recruiters(){return uniq([...(S.settings.recruiters||[]),...list('vacs').map(v=>v.owner),...list('cands').filter(c=>ACTIVE_ST.includes(c.status)).map(c=>c.recruiter),'Lougine','Mira','Rodaina','Samir','Sara','Mane','Prosper'].filter(x=>x&&x.length<30))}
const vacJoin=v=>v.joiningDate||v.targetMonth||'';

function vRecruit(v,sub){
  if(sub)TA.tab=sub;else if(!['jobs','map','board','applications','candidates','analytics'].includes(TA.tab))TA.tab='jobs';
  const nApp=(S.subs||[]).filter(s=>s.form==='application'&&s.status==='new').length;
  setTop('Recruitment','Jobs, the Talent Acquisition MAP, candidates and scores — from application to hand-over',`<button class="btn" id="addVac">${ic('plus')}Job</button><button class="btn pri" id="addCand">${ic('plus')}Candidate</button>`);
  const tabs=[['jobs','Jobs'],['map','MAP'],['board','Pipeline'],['applications','Applications'],['candidates','All candidates'],['analytics','Dashboard']];
  v.innerHTML=`<div class="tabs">${tabs.map(([k,l])=>`<button data-t="${k}" class="${TA.tab===k?'on':''}">${l}${k==='applications'&&nApp?`<span class="cnt">${nApp}</span>`:''}</button>`).join('')}</div><div id="tav"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>{location.hash=b.dataset.t==='jobs'?'recruitment':'recruitment-'+b.dataset.t});
  $('#addCand').onclick=()=>editCand();$('#addVac').onclick=()=>editVac();
  const w=$('#tav');
  ({jobs:taJobs,map:taMap,board:taBoard,applications:taApps,candidates:taTable,analytics:taDash})[TA.tab](w);
}

/* ---------------- JOBS ---------------- */
const JB={st:'Open'};
function taJobs(w){
  const all=list('vacs');const recs=recruiters();
  const rows=all.filter(x=>JB.st==='All'||x.status===JB.st).sort((a,b)=>(a.order??999)-(b.order??999)||String(a.position).localeCompare(String(b.position)));
  const hiring=list('cands').filter(c=>c.status==='Hired'||c.status==='Offer Accepted').sort((a,b)=>String((a.hire&&a.hire.joinDate)||a.joiningDate||'').localeCompare(String((b.hire&&b.hire.joinDate)||b.joiningDate||'')));
  const cnt=s=>all.filter(x=>x.status===s).length;
  w.innerHTML=`<div class="filters">${['Open','Planned','On hold','Filled','All'].map(s=>`<button class="btn sm ${JB.st===s?'pri':''}" data-js="${s}">${s}${s!=='All'?` · ${cnt(s)}`:''}</button>`).join('')}<span style="flex:1"></span><button class="btn sm" id="recs">Recruiters</button><button class="btn sm" id="jx">${ic('dl')}Excel</button><button class="btn sm" id="jp">${ic('pdf')}PDF</button></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Job</th><th>No.</th><th>Nationality</th><th>Location</th><th>Recruiter</th><th>Offer</th><th>Joining</th><th>Notes</th><th>On MAP</th><th></th></tr></thead><tbody>
  ${rows.map((x,i)=>{const nMap=list('cands').filter(c=>onMap(c)&&(c.vacancyId===x._id)).length;return `<tr data-id="${esc(x._id)}"><td>${i+1}</td><td><a href="#" data-ed class="nm">${esc(x.position)}</a><div class="muted small">${esc(x.dept||'')}${x.status!=='Open'?' · '+esc(x.status):''}</div></td><td>${+x.headcount||1}</td><td>${esc(x.nationality||'—')}</td><td>${esc(x.country||'')}</td>
   <td><select data-own style="min-height:34px;padding:4px 8px;font-size:13px;width:auto;max-width:150px"><option value="">— choose —</option>${opt(recs,x.owner)}</select></td><td>${x.offerDate?fd(x.offerDate):'—'}</td><td>${vacJoin(x)?fd(vacJoin(x)):'—'}</td><td class="small">${esc(x.justification||'')}</td><td>${nMap||'—'}</td>
   <td style="white-space:nowrap"><button class="btn sm" data-link title="Application link">${ic('send')}Apply link</button></td></tr>`}).join('')||`<tr><td colspan="11"><div class="empty"><b>No ${JB.st==='All'?'':JB.st.toLowerCase()+' '}jobs</b>Add a job, or open one from a Hiring Request.</div></td></tr>`}</tbody></table></div></div>
  <h3 style="font-size:15px;margin:22px 0 10px">Hiring</h3>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Name</th><th>Job</th><th>Location</th><th>Joining date</th><th>Notes</th></tr></thead><tbody>${hiring.map((c,i)=>`<tr class="click" data-c="${esc(c._id)}"><td>${i+1}</td><td class="nm">${esc(c.name)}</td><td>${esc((c.hire&&c.hire.title)||c.job)}</td><td>${esc((c.hire&&c.hire.country)||c.country||'')}</td><td>${fd((c.hire&&c.hire.joinDate)||c.joiningDate)}</td><td class="small">${c.hire&&!c.hire.receivedAt?'Waiting for Personnel':c.hire?'Joined':esc(c.notes||'')}</td></tr>`).join('')||'<tr><td colspan="6" class="muted small">No one at offer-accepted or hired yet</td></tr>'}</tbody></table></div></div>`;
  $$('[data-js]',w).forEach(b=>b.onclick=()=>{JB.st=b.dataset.js;taJobs(w)});
  $$('tr[data-id]',w).forEach(r=>{const id=r.dataset.id;
    $('[data-ed]',r).onclick=e=>{e.preventDefault();editVac(id)};
    $('[data-own]',r).onchange=async e=>{await patch('vacancies',id,{owner:e.target.value});const x=S.vacs.get(id);log(`${x.position}: recruiter → ${e.target.value||'none'}`);toast('Recruiter saved — the MAP is updated')};
    $('[data-link]',r).onclick=()=>applyLinkDialog(S.vacs.get(id))});
  $$('tr[data-c]',w).forEach(r=>r.onclick=()=>openCand(r.dataset.c));
  $('#recs',w).onclick=recruitersDialog;
  $('#jx',w).onclick=()=>jobsXlsx(rows,hiring);
  $('#jp',w).onclick=()=>downloadPDF('Jobs.pdf',jobsPaper(rows,hiring),{landscape:true});
}
function recruitersDialog(){
  let r=recruiters();
  const m=openModal({title:'Recruiters',body:`<p class="muted small" style="margin-top:0">The names you pick from when giving a job to a recruiter.</p><div id="rl"></div><div class="row" style="margin-top:10px"><input id="rn" placeholder="Add a recruiter"><button class="btn pri" id="ra">Add</button></div>`,foot:`<button class="btn" data-close>Close</button>`});
  const draw=()=>{$('#rl',m).innerHTML=r.map(n=>`<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(n)}</span><button class="btn sm ghost" data-x="${esc(n)}">×</button></div>`).join('');$$('[data-x]',m).forEach(b=>b.onclick=async()=>{r=r.filter(x=>x!==b.dataset.x);await saveSettings({recruiters:r});draw()})};
  $('#ra',m).onclick=async()=>{const n=$('#rn',m).value.trim();if(!n)return;r=uniq([...r,n]);await saveSettings({recruiters:r});$('#rn',m).value='';draw()};draw();
}
function applyLinkDialog(x){
  const gh=BE.mode==='supabase';
  const en=formLink('application',{lang:'en',job:x.position,v:x._id}),fr=formLink('application',{lang:'fr',job:x.position,v:x._id});
  const m=openModal({title:`Application link · ${x.position}`,body:gh?`<p class="muted small" style="margin-top:0">Send this to candidates. They fill the application on any phone or laptop and attach their CV. It lands in Recruitment → Applications.</p>${[['English',en],['Français',fr]].map(([l,u])=>`<label class="f" style="margin-bottom:10px"><span>${l}</span><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(u)}"><button class="btn" data-cp="${esc(u)}">Copy</button><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Open</a></div></label>`).join('')}`:`<div class="banner">Public links for candidates work in the GitHub version of Adamco Fighters (it has its own database for outside submissions). Here inside Claude you can still fill the application for a candidate: Forms → Job Application → Fill now.</div>`,foot:`<button class="btn" data-close>Close</button>`});
  $$('[data-cp]',m).forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.cp);toast('Link copied')}catch(e){b.previousElementSibling.select();toast('Select and copy the link')}});
}

/* ---------------- MAP ---------------- */
const MP={own:'',hired:false};
function mapGroups(){
  const cs=list('cands').filter(c=>onMap(c)&&(MP.hired||c.status!=='Hired'));
  const groups=new Map;
  cs.forEach(c=>{const v=c.vacancyId&&S.vacs.get(c.vacancyId);const key=v?'v:'+v._id:'j:'+norm(c.job)+'|'+norm(c.country);
    if(!groups.has(key))groups.set(key,{key,v,job:v?v.position:c.job,loc:v?v.country:c.country,owner:(v&&v.owner)||c.recruiter||'',cands:[]});groups.get(key).cands.push(c)});
  return [...groups.values()].filter(g=>!MP.own||g.owner===MP.own).sort((a,b)=>String(a.owner).localeCompare(String(b.owner))||String(a.job).localeCompare(String(b.job)));
}
function mapCellHTML(c,col,{print=false}={}){
  const na=(c.mapNA||[]).includes(col);const s=cellOf(c,col);
  if(na)return `<td class="mna" data-k="${esc(col)}"></td>`;
  if(!s)return `<td class="mc" data-k="${esc(col)}"></td>`;
  const r=RES[s.result]||'';const sc=s.score!=null?s.score+'%':'';
  return `<td class="mc r${r}" data-k="${esc(col)}" title="${esc([s.label,s.interviewer,s.notes].filter(Boolean).join(' · '))}"><b>${r}</b>${sc?` <span>${sc}</span>`:''}${!r&&!sc&&s.notes?`<span>${esc(s.notes)}</span>`:''}</td>`;
}
function mapTableHTML(groups,{print=false}={}){
  let n=0;
  return `<table class="mapt"><thead><tr><th style="width:34px">#</th><th>Job</th><th>Location</th><th>Owner</th><th>Candidate</th>${MAP_COLS.map(c=>`<th class="mcol">${c}</th>`).join('')}<th>Notes</th></tr></thead><tbody>
  ${groups.map(g=>{n++;return g.cands.map((c,i)=>`<tr data-id="${esc(c._id)}">${i===0?`<td rowspan="${g.cands.length}" class="gc">${n}</td><td rowspan="${g.cands.length}" class="gc gj">${esc(g.job)}</td><td rowspan="${g.cands.length}" class="gc">${esc(g.loc||'')}</td><td rowspan="${g.cands.length}" class="gc">${esc(g.owner||'—')}</td>`:''}<td class="cn">${print?esc(c.name):`<a href="#" data-open>${esc(c.name)}</a>`}</td>${MAP_COLS.map(col=>mapCellHTML(c,col,{print})).join('')}<td class="nt" data-note>${esc(c.mapNote??c.notes??'')}</td></tr>`).join('')}).join('')||`<tr><td colspan="${6+MAP_COLS.length}"><div class="empty"><b>The MAP is empty</b>Add shortlisted candidates with “Add to MAP”.</div></td></tr>`}</tbody></table>`;
}
function taMap(w){
  const gs=mapGroups();const owners=uniq(mapGroups.call(null).map(g=>g.owner));
  w.innerHTML=`<div class="filters"><select id="mo"><option value="">All recruiters</option>${opt(uniq([...recruiters(),...owners]),MP.own)}</select><label class="row small" style="gap:6px;cursor:pointer"><input type="checkbox" id="mh" ${MP.hired?'checked':''} style="width:18px;min-height:0;height:18px">Show hired</label><span style="flex:1"></span><span class="legend small"><span><i class="dot" style="background:var(--good)"></i>A accepted</span><span><i class="dot" style="background:var(--crit)"></i>R rejected</span><span><i class="dot" style="background:var(--warn)"></i>H hold</span><span><i class="dot" style="background:#bfbfbf"></i>Not needed</span></span><button class="btn sm pri" id="madd">${ic('plus')}Add to MAP</button><button class="btn sm" id="mx">${ic('dl')}Excel</button><button class="btn sm" id="mp">${ic('pdf')}PDF</button></div>
  <div class="card"><div class="tbl-wrap">${mapTableHTML(gs)}</div></div><p class="muted small">Click a score cell to record the result, the percentage, or mark the stage as not needed. Click the notes to edit them.</p>`;
  $('#mo',w).onchange=e=>{MP.own=e.target.value;taMap(w)};$('#mh',w).onchange=e=>{MP.hired=e.target.checked;taMap(w)};
  $$('tr[data-id]',w).forEach(r=>{const id=r.dataset.id;const a=$('[data-open]',r);if(a)a.onclick=e=>{e.preventDefault();openCand(id)};
    $$('td[data-k]',r).forEach(td=>td.onclick=()=>mapCellDialog(id,td.dataset.k));
    $('[data-note]',r).onclick=()=>{const c=S.cands.get(id);const m=openModal({title:`Notes · ${c.name}`,body:fld('Notes on the MAP',`<textarea name="n">${esc(c.mapNote??c.notes??'')}</textarea>`),foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});$('#ok',m).onclick=async()=>{await patch('candidates',id,{mapNote:$('[name=n]',m).value});closeModal(m)}}});
  $('#madd',w).onclick=addToMapDialog;
  $('#mx',w).onclick=()=>mapXlsx(gs);
  $('#mp',w).onclick=()=>{const p=document.createElement('div');p.className='paper land';p.innerHTML=`<div class="rh"><img src="${logoData||'logo.png'}" alt=""><div class="t"><h2>Talent Acquisition Map</h2><div class="m">Adamco Fighters · ${fd(todayISO())}${MP.own?' · '+esc(MP.own):''}</div></div></div>${mapTableHTML(gs,{print:true})}`;getLogo().then(()=>downloadPDF('Talent Acquisition Map.pdf',p,{landscape:true}))};
}
function mapCellDialog(id,col){
  const c=S.cands.get(id);const s=cellOf(c,col);const na=(c.mapNA||[]).includes(col);
  const m=openModal({title:`${c.name} · ${col}`,body:`<div class="grid g2">${fld('Result',sel('result',[['','—'],['Accepted','A · Accepted'],['Rejected','R · Rejected'],['Hold','H · Hold']],s&&s.result))}${fld('Score %',inp('score',s&&s.score!=null?s.score:'','number','min="0" max="100"'))}${fld('Interviewer',inp('interviewer',s&&s.interviewer))}${fld('Date',inp('date',(s&&s.date)||todayISO(),'date'))}</div><div style="margin-top:10px">${fld('Note',inp('notes',s&&s.notes))}</div><label class="row small" style="margin-top:12px;gap:8px;cursor:pointer"><input type="checkbox" name="na" ${na?'checked':''} style="width:18px;min-height:0;height:18px">This stage isn't needed for this candidate (grey cell)</label>`,
    foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);let stages=[...(c.stages||[])];
    const label=col==='Harrison'?'Harrison':col==='French'?'French Test':col==='Tech. 1'?'Technical 1':col==='Tech. 2'?'Technical 2':col;
    if(f.score!=null)f.score=Math.max(0,Math.min(100,Math.round(f.score>0&&f.score<=1?f.score*100:f.score)));
    const body={label:s?s.label:label,interviewer:f.interviewer,result:f.result,score:f.score,date:f.date,notes:f.notes};
    if(s)stages[s.i]={...stages[s.i],...body};else if(f.result||f.score!=null||f.notes)stages.push(body);
    let mapNA=(c.mapNA||[]).filter(x=>x!==col);if(f.na)mapNA.push(col);
    let status=c.status;if(f.result==='Rejected')status='Rejected';else if(f.result==='Hold')status='Hold';else if(f.result==='Accepted'&&['Phone Screen','Scheduled','Rejected','Hold'].includes(status))status='Interviewing';
    await patch('candidates',id,{stages,mapNA,status});closeModal(m);toast('MAP updated');if(f.result)log(`${c.name}: ${label} — ${f.result}${f.score!=null?' ('+f.score+'%)':''}`)};
}
function addToMapDialog(){
  const pool=list('cands').filter(c=>!onMap(c)&&ACTIVE_ST.includes(c.status)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const vacs=list('vacs').filter(v=>['Open','Planned'].includes(v.status));
  const m=openModal({title:'Add to MAP',body:`<div class="grid g2">${fld('Job',`<select name="vac"><option value="">— keep the candidate's job —</option>${opt(vacs.map(v=>[v._id,`${v.position} · ${v.country}${v.owner?' · '+v.owner:''}`]))}</select>`)}${fld('Search candidates',`<input id="q" placeholder="Name or job">`)}</div><div id="pl" style="max-height:320px;overflow:auto;margin-top:12px;border:1px solid var(--line);border-radius:10px;padding:6px"></div><p class="muted small">Not in the list? Add them with “+ Candidate”, then add them here.</p>`,foot:`<button class="btn" data-close>Close</button>`});
  const draw=()=>{const q=norm($('#q',m).value);$('#pl',m).innerHTML=pool.filter(c=>!q||norm(c.name+' '+c.job).includes(q)).slice(0,80).map(c=>`<div class="row" style="padding:6px;border-bottom:1px solid var(--line);flex-wrap:nowrap"><span style="flex:1"><b>${esc(c.name)}</b><br><span class="muted small">${esc(c.job)} · ${esc(c.status)}</span></span><button class="btn sm pri" data-a="${esc(c._id)}">Add</button></div>`).join('')||'<div class="muted small" style="padding:8px">No candidates in process match.</div>';
    $$('[data-a]',m).forEach(b=>b.onclick=async()=>{const vac=$('[name=vac]',m).value;const v=vac&&S.vacs.get(vac);await patch('candidates',b.dataset.a,{onMap:true,...(v?{vacancyId:v._id,job:v.position,country:v.country,recruiter:v.owner||S.cands.get(b.dataset.a).recruiter}:{})});b.closest('.row').remove();toast('Added to the MAP')})};
  $('#q',m).oninput=draw;draw();
}

/* ---------------- APPLICATIONS (from the public form) ---------------- */
function taApps(w){
  const apps=(S.subs||[]).filter(s=>s.form==='application').sort((a,b)=>b.created_at-a.created_at);
  w.innerHTML=`${BE.mode==='claude'?`<div class="banner">Candidates apply through the public link in the GitHub version. Applications filled here appear in this list too.</div>`:''}
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Received</th><th>Candidate</th><th>Job</th><th>Mobile</th><th>CV</th><th>Status</th><th></th></tr></thead><tbody>
  ${apps.map(s=>{const d=s.data||{};const cv=(s.files||[])[0];return `<tr data-id="${esc(s.id)}"><td>${esc(fdt(s.created_at))}</td><td class="nm">${esc(d.fullName||'—')}<div class="muted small">${esc(d.email||'')}</div></td><td>${esc(d.position||s.job||'')}</td><td>${esc(d.mobile||'')}</td><td>${cv?`<a href="#" data-asset="${esc(cv.asset)}">${ic('pdf','width="15" height="15" style="vertical-align:-3px"')} CV</a>`:'—'}</td><td>${s.status==='new'?chip('New','gold'):chip('In pipeline','good')}</td><td style="text-align:end"><button class="btn sm" data-v>View</button>${s.status==='new'?` <button class="btn sm pri" data-p>Add to pipeline</button>`:''}</td></tr>`}).join('')||`<tr><td colspan="7"><div class="empty"><b>No applications yet</b>Send the “Apply link” of a job to candidates (Jobs tab).</div></td></tr>`}</tbody></table></div></div>`;
  $$('tr[data-id]',w).forEach(r=>{const s=apps.find(x=>x.id===r.dataset.id);$('[data-v]',r).onclick=()=>viewSubmission(s);const p=$('[data-p]',r);if(p)p.onclick=()=>processApplication(s)});
}

/* ---------------- exports in the same layout ---------------- */
async function xlWorkbook(){try{await lib('exceljs')}catch(e){toast('Excel library could not load');return null}const wb=new ExcelJS.Workbook();wb.creator='Adamco Fighters';return wb}
const XB={top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}};
const XDash={top:{style:'dashed'},left:{style:'thin'},bottom:{style:'dashed'},right:{style:'thin'}};
const xHead=(cell)=>{cell.font={bold:true,name:'Calibri',size:11};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFBFBFBF'}};cell.alignment={vertical:'middle',horizontal:'center',wrapText:true};cell.border=XB};
async function xLogo(wb,ws,col=0,row=0,w=110,h=40){try{const d=await getLogo();ws.addImage(wb.addImage({base64:d,extension:'png'}),{tl:{col,row},ext:{width:w,height:h}})}catch(e){}}
async function xSave(wb,name){const buf=await wb.xlsx.writeBuffer();await saveFile(name,new Blob([buf]))}
async function jobsXlsx(rows,hiring){
  const wb=await xlWorkbook();if(!wb)return;const ws=wb.addWorksheet('Jobs',{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
  ws.columns=[{width:5},{width:26},{width:6},{width:12},{width:11},{width:12},{width:13},{width:13},{width:40}];
  ws.mergeCells('B1:I1');const t=ws.getCell('B1');t.value='Jobs';t.font={name:'Times New Roman',size:18};t.alignment={horizontal:'center',vertical:'middle'};ws.getRow(1).height=34;await xLogo(wb,ws,0,0,90,32);
  const hr=ws.getRow(2);['#','Job','No.','Nationality','Location','Owner','Offer','Joining','Notes'].forEach((h,i)=>{const c=hr.getCell(i+1);c.value=h;xHead(c)});hr.height=20;
  rows.forEach((x,i)=>{const r=ws.getRow(3+i);[i+1,x.position,+x.headcount||1,x.nationality||'',x.country||'',x.owner||'',x.offerDate?fd(x.offerDate):'',vacJoin(x)?fd(vacJoin(x)):'',x.justification||''].forEach((v,k)=>{const c=r.getCell(k+1);c.value=v;c.alignment={horizontal:k===8?'left':'center',vertical:'middle',wrapText:true};c.border=XDash;c.font={name:'Calibri',size:11}});r.getCell(2).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9D9D9'}}});
  let r0=3+rows.length+2;ws.mergeCells(r0,1,r0,9);const h2=ws.getCell(r0,1);h2.value='Hiring';xHead(h2);
  const hh=ws.getRow(r0+1);['#','Name','','Job','','Location','Joining Date','','Notes'].forEach((h,i)=>{const c=hh.getCell(i+1);c.value=h;xHead(c)});ws.mergeCells(r0+1,2,r0+1,3);ws.mergeCells(r0+1,4,r0+1,5);ws.mergeCells(r0+1,7,r0+1,8);
  hiring.forEach((c,i)=>{const rr=r0+2+i;const r=ws.getRow(rr);ws.mergeCells(rr,2,rr,3);ws.mergeCells(rr,4,rr,5);ws.mergeCells(rr,7,rr,8);[[1,i+1],[2,c.name],[4,(c.hire&&c.hire.title)||c.job],[6,(c.hire&&c.hire.country)||c.country||''],[7,fd((c.hire&&c.hire.joinDate)||c.joiningDate)],[9,c.hire&&!c.hire.receivedAt?'Waiting for Personnel':'']].forEach(([k,v])=>{const cc=r.getCell(k);cc.value=v;cc.alignment={horizontal:'center',vertical:'middle'}});for(let k=1;k<=9;k++)r.getCell(k).border=XB});
  await xSave(wb,'Talent Acquisition - Jobs.xlsx');
}
async function mapXlsx(groups){
  const wb=await xlWorkbook();if(!wb)return;const ws=wb.addWorksheet('Talent Acquisition Map',{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
  const nC=5+MAP_COLS.length*2+1;
  ws.columns=[{width:4},{width:24},{width:10},{width:10},{width:20},...MAP_COLS.flatMap(c=>c==='Harrison'||c==='CEO'?[{width:4},{width:6}]:[{width:4},{width:7}]),{width:30}];
  ws.mergeCells(1,2,1,nC);const t=ws.getCell(1,2);t.value='Talent Acquisition Map';t.font={name:'Times New Roman',size:18};t.alignment={horizontal:'center',vertical:'middle'};ws.getRow(1).height=34;await xLogo(wb,ws,0,0,90,32);
  const hr=ws.getRow(2);['#','Job','Location','Owner','Candidate'].forEach((h,i)=>{const c=hr.getCell(i+1);c.value=h;xHead(c)});
  MAP_COLS.forEach((h,i)=>{const col=6+i*2;ws.mergeCells(2,col,2,col+1);const c=hr.getCell(col);c.value=h;xHead(c);xHead(hr.getCell(col+1))});const nc=hr.getCell(nC);nc.value='Notes';xHead(nc);
  let row=3;
  groups.forEach((g,gi)=>{const start=row;g.cands.forEach(c=>{const r=ws.getRow(row);r.getCell(5).value=c.name;
    MAP_COLS.forEach((col,i)=>{const k=6+i*2;const na=(c.mapNA||[]).includes(col);const s=cellOf(c,col);const a=r.getCell(k),b=r.getCell(k+1);
      if(na){[a,b].forEach(x=>x.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFBFBFBF'}})}
      else if(s){a.value=RES[s.result]||'';b.value=s.score!=null?s.score/100:(!s.result&&s.notes?s.notes:'');if(s.score!=null)b.numFmt='0%'}
      [a,b].forEach(x=>{x.alignment={horizontal:'center',vertical:'middle'};x.border=XDash})});
    r.getCell(nC).value=c.mapNote??c.notes??'';r.getCell(nC).alignment={horizontal:'center',vertical:'middle',wrapText:true};
    [5,nC].forEach(k=>r.getCell(k).border=XDash);r.getCell(5).alignment={horizontal:'center',vertical:'middle'};r.getCell(5).font={size:10};row++});
    [[1,gi+1],[2,g.job],[3,g.loc||''],[4,g.owner||'']].forEach(([k,v])=>{if(row-1>start)ws.mergeCells(start,k,row-1,k);const c=ws.getCell(start,k);c.value=v;c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border=XB});
    for(let k=1;k<=nC;k++){ws.getCell(start,k).border={...ws.getCell(start,k).border,top:{style:'medium'}}}});
  await xSave(wb,'Talent Acquisition Map.xlsx');
}
function jobsPaper(rows,hiring){
  const p=document.createElement('div');p.className='paper land';
  p.innerHTML=`<div class="rh"><img src="${logoData||'logo.png'}" alt=""><div class="t"><h2>Jobs</h2><div class="m">Adamco Fighters · Talent Acquisition · ${fd(todayISO())}</div></div></div>
  <table class="mapt"><thead><tr><th>#</th><th>Job</th><th>No.</th><th>Nationality</th><th>Location</th><th>Owner</th><th>Offer</th><th>Joining</th><th>Notes</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${i+1}</td><td class="gj">${esc(x.position)}</td><td>${+x.headcount||1}</td><td>${esc(x.nationality||'')}</td><td>${esc(x.country||'')}</td><td>${esc(x.owner||'')}</td><td>${x.offerDate?fd(x.offerDate):''}</td><td>${vacJoin(x)?fd(vacJoin(x)):''}</td><td>${esc(x.justification||'')}</td></tr>`).join('')}</tbody></table>
  <h3>Hiring</h3><table class="mapt"><thead><tr><th>#</th><th>Name</th><th>Job</th><th>Location</th><th>Joining Date</th><th>Notes</th></tr></thead><tbody>${hiring.map((c,i)=>`<tr><td>${i+1}</td><td>${esc(c.name)}</td><td>${esc((c.hire&&c.hire.title)||c.job)}</td><td>${esc((c.hire&&c.hire.country)||c.country||'')}</td><td>${fd((c.hire&&c.hire.joinDate)||c.joiningDate)}</td><td></td></tr>`).join('')}</tbody></table>`;
  getLogo();return p;
}

/* extend the job editor with the MAP fields */
const _editVac=editVac;
editVac=function(id,preset){
  _editVac(id,preset);const m=modalStack[modalStack.length-1];if(!m)return;const x=id?S.vacs.get(id):{...preset};
  const g=$('.grid',m);g.insertAdjacentHTML('beforeend',`${fld('Nationality',inp('nationality',x.nationality))}${fld('Offer date',inp('offerDate',x.offerDate,'date'))}${fld('Joining date',inp('joiningDate',x.joiningDate||'','date'))}`);
  const o=$('[name=owner]',m);if(o){o.setAttribute('list','recl');o.insertAdjacentHTML('afterend',`<datalist id="recl">${recruiters().map(r=>`<option value="${esc(r)}">`).join('')}</datalist>`)}
};
