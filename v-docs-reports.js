/* ============ Files & imports · Reports ============ */
function docsList(docs){
  if(!docs.length)return `<span class="muted small">No files yet</span>`;
  return docs.sort((a,b)=>b.ts-a.ts).map(d=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap">${chip(d.ext||'file','teal')}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.name)}${d.tag?` <span class="muted small">· ${esc(d.tag)}</span>`:''}</span><span class="muted small">${esc(fdt(d.ts))}</span>${d.assetId?`<a class="btn sm" href="#" data-asset="${esc(d.assetId)}">Open</a>`:''}</div>`).join('');
}
function dropzone(el,onFile){
  const fi=el.querySelector('input[type=file]');
  el.onclick=e=>{if(e.target!==fi)fi.click()};fi.onchange=()=>{if(fi.files[0])onFile(fi.files[0]);fi.value=''};
  el.ondragover=e=>{e.preventDefault();el.classList.add('over')};el.ondragleave=()=>el.classList.remove('over');
  el.ondrop=e=>{e.preventDefault();el.classList.remove('over');const f=e.dataTransfer.files[0];if(f)onFile(f)};
}
const extOf=n=>(String(n).split('.').pop()||'').toLowerCase();
async function storeFile(file,{link=null,tag='',module=''}={}){
  if(!S.assets){toast('Only editors of the system can upload files');return null}
  const ext=extOf(file.name);let blob=file,name=file.name,note='';
  if(['xlsx','xls'].includes(ext)&&!BE.anyFileType){ // workbooks are kept as CSV (one per first sheet) — the asset store does not take .xlsx
    await lib('xlsx');const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
    const csv=wb.SheetNames.map(sn=>`### ${sn}\n`+XLSX.utils.sheet_to_csv(wb.Sheets[sn])).join('\n\n');
    blob=new Blob([csv],{type:'text/csv'});name=file.name.replace(/\.xlsx?$/i,'')+'.csv';note=`Saved as CSV (${wb.SheetNames.length} sheets)`;
  }
  const type=blob.type||({pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',csv:'text/csv',txt:'text/plain',webp:'image/webp'}[ext]||'');
  if(!BE.anyFileType&&!/pdf|image|csv|text|json|markdown/.test(type)){toast('This file type can’t be stored — use PDF, Excel, CSV or an image');return null}
  try{
    const up=await S.assets.upload(blob instanceof File?blob:new File([blob],name,{type}));
    const doc={name:file.name,ext:ext.toUpperCase(),assetId:up.id,size:up.sizeBytes,contentType:up.contentType,link,tag,module,note,ts:Date.now(),by:S.me.id||null};
    const id=await put('documents',null,doc);log(`File uploaded: ${file.name}${link&&link.label?' → '+link.label:''}`);
    return {...doc,id};
  }catch(e){toast(e&&e.code==='unsupported_type'?(e.message||'This file type is not allowed'):'Upload failed — please try again');return null}
}
function uploadDialog({kind,id,label,tag='',onDone}){
  const m=openModal({title:`Upload file · ${label}`,body:`${fld('What is it?',`<input id="tg" list="tgl" value="${esc(tag)}"><datalist id="tgl">${['CV','Job description','KPIs','Contract','ID / Passport','Offer letter','Certificate','Appraisal','Other'].map(x=>`<option value="${x}">`).join('')}</datalist>`)}<div class="drop" id="dz" style="margin-top:12px"><b>Drop a PDF, Excel or image here</b><span class="muted small">or click to choose</span><input type="file" hidden accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.webp,.doc,.docx"></div>`,foot:`<button class="btn" data-close>Close</button>`});
  dropzone($('#dz',m),async f=>{$('#dz',m).innerHTML='<span class="spin"></span> Uploading…';const d=await storeFile(f,{link:{kind,id,label},tag:$('#tg',m).value});closeModal(m);if(d){toast('File uploaded');if(onDone)await onDone(d);refreshDrawer()}});
}
async function readSheet(file,sheetName,wbIn){
  try{await lib('xlsx')}catch(e){toast('Excel library could not load');return null}
  const wb=wbIn||XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
  const ws=wb.Sheets[sheetName||wb.SheetNames[0]];const aoa=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});
  let h=0,best=0;aoa.slice(0,15).forEach((r,i)=>{const n=r.filter(c=>typeof c==='string'&&c.trim()&&c.length<40).length;if(n>best){best=n;h=i}});
  const head=aoa[h].map((x,i)=>String(x||'').trim()||`Col${i+1}`);
  return aoa.slice(h+1).filter(r=>r.some(c=>c!==''&&c!=null)).map(r=>{const o={};head.forEach((k,i)=>{let v=r[i];if(v instanceof Date)v=`${v.getFullYear()}-${pad(v.getMonth()+1)}-${pad(v.getDate())}`;o[k]=v});return o});
}
function detectKind(rows){
  const K=new Set(Object.keys(rows[0]||{}).map(norm));const has=k=>K.has(k);const starts=p=>[...K].some(k=>k.startsWith(p));
  if(has('code')&&(starts('kpi')||starts('competenc')))return 'scores';
  if(has('candidate')&&has('job'))return 'candidates';
  if(has('position')&&has('headcount'))return 'vacancies';
  if(has('code')&&has('name')&&(has('job title')||has('department')))return 'employees';
  return null;
}
const KIND_LABEL={employees:'Employees (HR Master format)',candidates:'Candidates (recruitment database format)',vacancies:'Vacancies (manpower plan format)',scores:'Appraisal scores'};
async function importRows(kind,rows,prog){
  const g=(r,...ks)=>{for(const key of Object.keys(r)){const nk=norm(key);if(ks.some(x=>nk===x||nk.startsWith(x)))return r[key]}return ''};
  const iso=v=>{if(!v)return null;if(/^\d{4}-\d{2}-\d{2}/.test(v))return String(v).slice(0,10);const m=String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?`${m[3]}-${pad(m[2])}-${pad(m[1])}`:null};
  let add=0,upd=0,i=0;
  if(kind==='scores')return importScores(rows);
  if(kind==='employees'){const byCode=new Map(list('emps').map(e=>[e.code,e]));
    for(const r of rows){let code=String(g(r,'code')).trim();const name=String(g(r,'name')).trim();if(!code||!name)continue;if(/^\d+$/.test(code))code='EG-'+code.padStart(3,'0');
      const cur=byCode.get(code);const st=String(g(r,'status')).trim();
      const body={code,name,branch:String(g(r,'branch')).trim(),region:String(g(r,'region')).trim(),dept:String(g(r,'department')).trim(),title:String(g(r,'job title')).trim(),hireDate:iso(g(r,'hiring date'))||(cur&&cur.hireDate)||null,status:/resign/i.test(st)?'Resigned':'Active',contractEnd:iso(g(r,'last date of contract')),contractType:String(g(r,'type of last contract')||'').trim(),birthDate:iso(g(r,'date of birth')),gender:/^f/i.test(g(r,'gender'))?'Female':/^m/i.test(g(r,'gender'))?'Male':'',nationality:String(g(r,'nationality')).trim()};
      Object.keys(body).forEach(k=>{if(body[k]===''||body[k]==null)delete body[k]});
      await put('employees',cur?cur._id:'emp-'+code.replace(/[^A-Za-z0-9-]/g,''),{...(cur||{source:'Excel import'}),...body});cur?upd++:add++;if(++i%25===0&&prog)prog(i)}
  }else if(kind==='candidates'){const have=new Set(list('cands').map(c=>norm(c.name)+'|'+norm(c.job)));
    for(const r of rows){const name=String(g(r,'candidate','name')).trim(),job=String(g(r,'job')).trim();if(!name||have.has(norm(name)+'|'+norm(job)))continue;
      const stages=[];['1st','2nd','3rd','4th','5th','6th'].forEach((o,k)=>{const iv=String(g(r,o+' interview')||'').trim(),ev=String(g(r,'eval '+(k+1))||'').trim();if(iv||ev)stages.push({label:`Interview ${k+1}`,interviewer:iv,result:{A:'Accepted',ACCEPTED:'Accepted',R:'Rejected',REJECTED:'Rejected',H:'Hold',HOLD:'Hold'}[ev.toUpperCase()]||'',score:null})});
      const res=stages.map(s=>s.result).filter(Boolean);
      await put('candidates',null,{name,job,dept:String(g(r,'department','dept')).trim(),country:String(g(r,'hiring for','country')).trim(),recruiter:String(g(r,'p i by','recruiter')).trim(),channel:String(g(r,'source')).trim(),mobile:String(g(r,'mob')).trim(),phoneDate:iso(g(r,'p i date','date')),interviewDate:iso(g(r,'interview date')),stages,status:res.includes('Rejected')?'Rejected':res[res.length-1]==='Hold'?'Hold':stages.length?'Interviewing':'Phone Screen',notes:String(g(r,'comment')).trim(),source:'Excel import',createdAt:Date.now()});have.add(norm(name)+'|'+norm(job));add++;if(++i%25===0&&prog)prog(i)}
  }else if(kind==='vacancies'){const have=new Set(list('vacs').map(v=>norm(v.position)+'|'+norm(v.country)));
    for(const r of rows){const p=String(g(r,'position')).trim();if(!p||/^total$/i.test(p))continue;const c=String(g(r,'country')).trim();if(have.has(norm(p)+'|'+norm(c)))continue;
      await put('vacancies',null,{position:p,dept:String(g(r,'department')).trim(),country:c,headcount:+g(r,'headcount')||1,targetMonth:iso(g(r,'hiring month','target')),hiringType:String(g(r,'hiring type')).trim(),status:'Planned',justification:String(g(r,'justification')).trim(),source:'Excel import'});have.add(norm(p)+'|'+norm(c));add++}
  }
  log(`Excel import: ${add} new and ${upd} updated ${kind}`);
  return `${add} added${upd?`, ${upd} updated`:''}.`;
}
const DC={q:'',mod:''};
function vDocs(v){
  let ds=list('docs');
  setTop('Files & imports','Upload any Excel or PDF — attach it to a person, or load its data into the system',`<button class="btn" id="bkp">Backup & move data</button>`);$('#bkp').onclick=backupDialog;
  v.innerHTML=`<div class="grid g2" style="margin-bottom:16px"><div class="drop" id="dz"><b>Drop an Excel or PDF file here</b><span class="muted small">Excel files from HR Master, the recruitment database, the manpower plan or a scores sheet are recognised and can be loaded straight in.</span><input type="file" hidden accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.webp"></div><div class="card pad" id="imp"><h3>What happens next</h3><p class="muted small" style="margin:0">Pick a file to see what it contains. PDFs and images are stored and can be linked to an employee or candidate. Excel files can be stored, imported, or both.</p></div></div>
  <div class="filters"><input class="search" id="q" placeholder="Search files" value="${esc(DC.q)}"><select id="md"><option value="">All files</option>${opt([['employee','Employee files'],['candidate','Candidate files'],['general','General']],DC.mod)}</select></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>File</th><th>Linked to</th><th>Type</th><th>Uploaded</th><th></th></tr></thead><tbody id="dl"></tbody></table></div></div>`;
  const draw=()=>{ds=list('docs');const q=norm(DC.q);const rows=ds.filter(d=>(!q||norm(d.name+' '+(d.tag||'')+' '+(d.link&&d.link.label||'')).includes(q))&&(!DC.mod||(DC.mod==='general'?!d.link:d.link&&d.link.kind===DC.mod))).sort((a,b)=>b.ts-a.ts);
    $('#dl',v).innerHTML=rows.map(d=>`<tr><td><span class="nm">${esc(d.name)}</span>${d.note?`<div class="muted small">${esc(d.note)}</div>`:''}</td><td>${d.link?`<a href="#" data-l="${esc(d.link.kind)}|${esc(d.link.id)}">${esc(d.link.label||'')}</a>`:'<span class="muted">—</span>'}</td><td>${chip(d.ext||'',`teal`)} ${d.tag?esc(d.tag):''}</td><td>${esc(fdt(d.ts))}</td><td style="text-align:end">${d.assetId?`<a class="btn sm" href="#" data-asset="${esc(d.assetId)}">Open</a>`:''} <button class="btn sm ghost" data-del="${esc(d._id)}" aria-label="Delete">${ic('trash')}</button></td></tr>`).join('')||`<tr><td colspan="5"><div class="empty"><b>No files yet</b>Uploaded CVs, JDs, KPIs and other files will be listed here.</div></td></tr>`;
    $$('[data-l]',v).forEach(a=>a.onclick=e=>{e.preventDefault();const [k,id]=a.dataset.l.split('|');k==='employee'?openEmp(id):openCand(id)});
    $$('[data-del]',v).forEach(b=>b.onclick=async()=>{const d=S.docs.get(b.dataset.del);if(await confirmBox('Delete file',`Delete <b>${esc(d.name)}</b>?`,'Delete',true)){try{if(d.assetId&&S.assets)await S.assets.delete(d.assetId)}catch(e){}await del('documents',d._id)}})};
  v._refresh=draw;draw();let t;$('#q',v).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{DC.q=e.target.value;draw()},200)};$('#md',v).onchange=e=>{DC.mod=e.target.value;draw()};
  dropzone($('#dz',v),file=>handleUpload(file,$('#imp',v)));
}
async function handleUpload(file,box){
  const ext=extOf(file.name);const isX=['xlsx','xls','csv'].includes(ext);
  const linkSel=`${fld('Link to a person (optional)',`<input id="lk" list="lkl" placeholder="Type an employee or candidate name"><datalist id="lkl">${[...activeEmps().map(e=>`<option value="${esc(e.name)} · employee">`),...list('cands').filter(c=>ACTIVE_ST.includes(c.status)).map(c=>`<option value="${esc(c.name)} · candidate">`)].join('')}</datalist>`)}${fld('What is it?',`<input id="tg" list="tgl"><datalist id="tgl">${['CV','Job description','KPIs','Contract','Policy','Report','Appraisal','Other'].map(x=>`<option value="${x}">`).join('')}</datalist>`)}`;
  if(!isX){box.innerHTML=`<h3>${esc(file.name)}</h3><div class="grid">${linkSel}</div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn pri" id="st">${ic('up')}Store file</button></div>`;
    $('#st',box).onclick=async()=>{const b=$('#st',box);b.disabled=true;const d=await storeFile(file,{link:resolveLink($('#lk',box).value),tag:$('#tg',box).value});if(d){toast('File stored');box.innerHTML=`<h3>Stored ✓</h3><p class="muted small">${esc(file.name)}</p>`}else b.disabled=false};return}
  box.innerHTML=`<div class="loading"><span class="spin"></span>Reading ${esc(file.name)}…</div>`;
  try{await lib('xlsx')}catch(e){box.innerHTML='Excel library could not load';return}
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
  const sheets=wb.SheetNames;
  const show=async sn=>{const rows=await readSheet(file,sn,wb);const kind=detectKind(rows||[]);
    box.innerHTML=`<h3>${esc(file.name)}</h3>${sheets.length>1?fld('Sheet',`<select id="sh">${opt(sheets,sn)}</select>`):''}<p class="small" style="margin:10px 0">${rows.length} rows · columns: <span class="muted">${esc(Object.keys(rows[0]||{}).slice(0,8).join(', '))}${Object.keys(rows[0]||{}).length>8?'…':''}</span></p>${kind?`<div class="banner" style="background:var(--good-bg)">Recognised as <b>${esc(KIND_LABEL[kind])}</b>.</div>`:`<div class="banner">Not a format the system loads automatically — it can still be stored.</div>`}<div class="grid">${linkSel}</div><div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn" id="st">${ic('up')}Store only</button>${kind?`<button class="btn pri" id="im">Import ${rows.length} rows${kind!=='scores'?' & store':''}</button>`:''}</div><div id="res" class="small" style="margin-top:8px"></div>`;
    const sh=$('#sh',box);if(sh)sh.onchange=()=>show(sh.value);
    $('#st',box).onclick=async()=>{const d=await storeFile(file,{link:resolveLink($('#lk',box).value),tag:$('#tg',box).value});if(d)$('#res',box).textContent='Stored ✓ '+(d.note||'')};
    const im=$('#im',box);if(im)im.onclick=async()=>{im.disabled=true;$('#res',box).textContent='Importing…';const r=await importRows(kind,rows,n=>$('#res',box).textContent=`Importing… ${n} rows done`);if(kind!=='scores')await storeFile(file,{tag:'Import: '+kind});$('#res',box).innerHTML=`<b>Done:</b> ${r}`;toast('Import finished')}};
  let first=sheets[0],bestN=-1;for(const sn of sheets){if(/^(calc|lists?|lookup|helper|keys)/i.test(sn.trim()))continue;const r=await readSheet(file,sn,wb);if(r&&r.length>bestN&&detectKind(r)){first=sn;bestN=r.length}}
  show(first);
}
function resolveLink(v){if(!v)return null;const [n,k]=v.split(' · ');if(k==='employee'){const e=activeEmps().find(x=>x.name===n);if(e)return {kind:'employee',id:e._id,label:e.name}}if(k==='candidate'){const c=list('cands').find(x=>x.name===n);if(c)return {kind:'candidate',id:c._id,label:c.name}}return null}

/* ---------------- REPORTS ---------------- */
const REPORTS=[
 ['headcount','Workforce','Headcount report','Active employees by country, department, gender and service'],
 ['recruitment','Recruitment','Recruitment pipeline','Every candidate in process with stage results and scores'],
 ['candidate','Recruitment','Candidate evaluation','One candidate’s full hiring journey and scores'],
 ['vacancies','Recruitment','Vacancies & open seats','Open vacancies and vacant seats on the Org Chart'],
 ['onboarding','Personnel','Onboarding status','Hand-overs waiting and new joiners with their OD status'],
 ['alerts','Personnel','Contracts & probation','Expired and ending contracts, probation ending'],
 ['exits','Personnel','Exit interview analysis','Scores by area and reasons for leaving'],
 ['employee','Personnel','Employee 360°','One employee’s profile, appraisals and training'],
 ['od','OD','JD, KPIs & forms coverage','Who has a JD, KPIs and an appraisal form'],
 ['appraisals','Performance','Appraisal results','Results for a cycle by department and rating'],
 ['appraisal','Performance','Individual appraisal','The full form for one employee, ready to sign'],
 ['training','L&D','Training report','Trainings, hours and attendees'],
];
function vReports(v){
  setTop('Reports','Formatted, ready to download as PDF or Excel');
  const groups=uniq(REPORTS.map(r=>r[1]));
  v.innerHTML=groups.map(g=>`<h3 style="font-size:14px;color:var(--ink2);margin:6px 0 10px">${esc(g)}</h3><div class="rcards" style="margin-bottom:18px">${REPORTS.filter(r=>r[1]===g).map(([k,,t,d])=>`<button class="rcard" data-r="${k}"><i>${esc(g)}</i><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join('')}</div>`).join('');
  $$('[data-r]',v).forEach(b=>b.onclick=()=>openReport(b.dataset.r));
}
const RF={branch:'',dept:'',cycle:null};
async function openReport(kind,params={}){
  const logo=await getLogo();
  const needs={candidate:'cand',employee:'emp',appraisal:'appr'}[kind];
  const pickList=()=>needs==='cand'?list('cands').filter(c=>ACTIVE_ST.includes(c.status)||c.status==='Hired').sort((a,b)=>a.name.localeCompare(b.name)).map(c=>[c._id,`${c.name} — ${c.job}`]):needs==='emp'?activeEmps().sort((a,b)=>a.name.localeCompare(b.name)).map(e=>[e._id,`${e.name} — ${e.title}`]):list('apprs').filter(a=>S.emps.get(a.empId)).map(a=>[a._id,`${S.emps.get(a.empId).name} — ${a.cycle}`]).sort((a,b)=>a[1].localeCompare(b[1]));
  if(needs&&!params.id){const l=pickList();params.id=l[0]&&l[0][0]}
  const filt=['headcount','recruitment','od','appraisals','alerts','training','onboarding'].includes(kind);
  const m=openModal({title:(REPORTS.find(r=>r[0]===kind)||[])[2]||'Report',wide:true,body:`<div class="filters" id="rf">${needs?`<select id="pk" style="flex:1">${opt(pickList(),params.id)}</select>`:''}${filt?`<select id="fb"><option value="">All branches</option>${opt(uniq(list('emps').map(e=>e.branch)),RF.branch)}</select><select id="fdp"><option value="">All departments</option>${opt(uniq(activeEmps().map(e=>e.dept)),RF.dept)}</select>`:''}${kind==='appraisals'?`<select id="fc">${opt(S.settings.cycles||[],RF.cycle||S.settings.cycle)}</select>`:''}</div><div id="paperwrap" style="background:var(--panel2);padding:16px;border-radius:12px;overflow:auto"></div>`,
    foot:`<button class="btn" data-close>Close</button><button class="btn" id="rx">${ic('dl')}Excel</button><button class="btn pri" id="rpd">${ic('pdf')}Download PDF</button>`});
  let cur=null;
  const draw=()=>{cur=buildReport(kind,params);if(!cur){$('#paperwrap',m).innerHTML='<div class="empty"><b>Nothing to show</b></div>';return}
    $('#paperwrap',m).innerHTML=`<div class="paper" id="paper"><div class="rh"><img src="${logo}" alt=""><div class="t"><h2>${esc(cur.title)}</h2><div class="m">${esc(cur.sub||'')}</div><div class="m">Adamco Fighters · HR · ${fd(todayISO())}</div></div></div>${cur.html}<div class="ft"><span>Adamco Pharm — Confidential</span><span>Generated ${fd(todayISO())}</span></div></div>`};
  const pk=$('#pk',m);if(pk)pk.onchange=()=>{params.id=pk.value;draw()};
  const fb=$('#fb',m);if(fb)fb.onchange=()=>{RF.branch=fb.value;draw()};const fdp=$('#fdp',m);if(fdp)fdp.onchange=()=>{RF.dept=fdp.value;draw()};
  const fc=$('#fc',m);if(fc)fc.onchange=()=>{RF.cycle=fc.value;draw()};
  draw();
  const fname=()=>`${cur.title}${cur.who?' - '+cur.who:''}`.replace(/[^A-Za-z0-9 \-_.]/g,'').replace(/\s+/g,' ').trim();
  $('#rpd',m).onclick=()=>cur&&downloadPDF(fname()+'.pdf',$('#paper',m));
  $('#rx',m).onclick=()=>cur&&downloadXLSX(fname()+'.xlsx',cur.sheets||[{name:'Report',rows:[]}]);
}
function rTable(cols,rows){return `<table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c??'')}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}">None</td></tr>`}</tbody></table>`}
const rK=items=>`<div class="rk">${items.map(([l,v])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const fEmp=e=>(!RF.branch||e.branch===RF.branch)&&(!RF.dept||e.dept===RF.dept);
const fSub=()=>[RF.branch||'All branches',RF.dept||'All departments'].join(' · ');
function buildReport(kind,p){
  const now=todayISO();
  if(kind==='headcount'){const es=activeEmps().filter(fEmp);const fem=es.filter(e=>e.gender==='Female').length;const svc=es.map(e=>yrs(e.hireDate)).filter(x=>x!=null);
    const byB=countBy(es,e=>e.branch),byD=countBy(es,e=>e.dept);
    return {title:'Headcount report',sub:fSub(),html:rK([['Active employees',es.length],['Female',pct(fem,es.length)+'%'],['Average service',svc.length?(svc.reduce((a,b)=>a+b,0)/svc.length).toFixed(1)+' yrs':'—'],['Branches',byB.length]])+`<h3>By branch</h3>${barsHTML(byB)}<h3>By department</h3>${barsHTML(byD)}<h3>Employee list</h3>`+rTable(['Code','Name','Job title','Department','Branch','Hired'],es.sort((a,b)=>String(a.dept).localeCompare(b.dept)).map(e=>[e.code,e.name,e.title,e.dept,e.branch,fd(e.hireDate)])),
      sheets:[{name:'By branch',rows:byB.map(([k,n])=>({Branch:k,Employees:n}))},{name:'By department',rows:byD.map(([k,n])=>({Department:k,Employees:n}))},{name:'Employees',rows:es.map(empRow)}]}}
  if(kind==='recruitment'){const cs=list('cands').filter(c=>ACTIVE_ST.includes(c.status)&&(!RF.branch||norm(c.country).includes(norm(RF.branch)))&&(!RF.dept||norm(c.dept)===norm(RF.dept)));const byJ=countBy(cs,c=>c.job);
    return {title:'Recruitment pipeline',sub:fSub(),html:rK([['Candidates in process',cs.length],['Jobs',byJ.length],['At offer',cs.filter(c=>/Offer/.test(c.status)).length],['On hold',cs.filter(c=>c.status==='Hold').length]])+`<h3>Candidates by job</h3>${barsHTML(byJ.slice(0,15))}<h3>Candidates</h3>`+rTable(['Candidate','Job','Country','Recruiter','Stages passed','Avg score','Status'],cs.sort((a,b)=>String(a.job).localeCompare(b.job)).map(c=>[c.name,c.job,c.country,c.recruiter,`${(c.stages||[]).filter(s=>s.result==='Accepted').length}/${(c.stages||[]).length}`,candScore(c)!=null?candScore(c)+'%':'—',c.status])),sheets:[{name:'Pipeline',rows:cs.map(candRow)}]}}
  if(kind==='candidate'){const c=S.cands.get(p.id);if(!c)return null;
    return {title:'Candidate evaluation',who:c.name,sub:`${c.name} · ${c.job}`,html:rK([['Status',c.status],['Average score',candScore(c)!=null?candScore(c)+'%':'—'],['Stages',(c.stages||[]).length],['Recruiter',c.recruiter||'—']])+`<h3>Details</h3>`+rTable(['Field','Value'],[['Job',c.job],['Department',c.dept],['Hiring for',c.country],['Mobile',c.mobile],['Age',c.age],['Nationality',c.nationality],['Channel',c.channel],['Phone screen',fd(c.phoneDate)],['Interview',fd(c.interviewDate)]].filter(r=>r[1]&&r[1]!=='—'))+`<h3>Hiring journey</h3>`+rTable(['#','Stage','Interviewer','Date','Result','Score','Comments'],(c.stages||[]).map((s,i)=>[i+1,s.label,s.interviewer,s.date?fd(s.date):'',s.result||'Pending',s.score!=null?s.score+'%':'',s.notes]))+(c.notes?`<h3>Notes</h3><p>${esc(c.notes)}</p>`:'')+`<div class="sig"><div>TA Section Head</div><div>Head of HR</div></div>`,sheets:[{name:'Candidate',rows:[candRow(c)]}]}}
  if(kind==='vacancies'){const vs=list('vacs').filter(v=>['Open','Planned','On hold'].includes(v.status));const seats=list('org').filter(o=>o.group!=='Proposals & old').flatMap(o=>o.nodes.filter(n=>n.kind==='vacant').map(n=>[n.title,o.name]));
    return {title:'Vacancies & open seats',sub:'Open and planned vacancies · vacant seats on current charts',html:rK([['Vacancies',vs.length],['Headcount needed',vs.reduce((s,v)=>s+(+v.headcount||1)-(v.filled||0),0)],['Vacant seats on chart',seats.length],['Filled this year',list('vacs').filter(v=>v.status==='Filled').length]])+`<h3>Vacancies</h3>`+rTable(['Position','Department','Country','HC','Target','Owner','Status'],vs.map(v=>[v.position,v.dept,v.country,v.headcount,v.targetMonth?MON[pd(v.targetMonth).getMonth()]+' '+pd(v.targetMonth).getFullYear():'',v.owner,v.status]))+`<h3>Vacant seats on the Org Chart</h3>`+rTable(['Seat','Chart'],seats),sheets:[{name:'Vacancies',rows:vs.map(v=>({Position:v.position,Department:v.dept,Country:v.country,Headcount:v.headcount,Target:v.targetMonth||'',Owner:v.owner||'',Status:v.status}))},{name:'Vacant seats',rows:seats.map(([s,c])=>({Seat:s,Chart:c}))}]}}
  if(kind==='onboarding'){const pend=list('cands').filter(c=>c.hire&&!c.hire.receivedAt);const nj=list('emps').filter(e=>e.od&&e.status!=='Resigned'&&fEmp(e)).sort((a,b)=>String(b.hireDate).localeCompare(a.hireDate));
    return {title:'Onboarding status',sub:fSub(),html:rK([['Waiting for Personnel',pend.length],['New joiners tracked',nj.length],['OD complete',nj.filter(e=>e.od.completedAt).length],['OD open',nj.filter(e=>!e.od.completedAt).length]])+`<h3>Waiting for Personnel</h3>`+rTable(['Name','Position','Country','Joining','Checklist'],pend.map(c=>[c.name,c.hire.title,c.hire.country,fd(c.hire.joinDate),`${CHECK.filter(([k])=>(c.hire.checklist||{})[k]).length}/${CHECK.length}`]))+`<h3>New joiners — OD status</h3>`+rTable(['Name','Job title','Department','Joined','JD','KPIs','Form'],nj.map(e=>[e.name,e.title,e.dept,fd(e.hireDate),e.jd&&e.jd.status==='done'?'✓':'Pending',e.kpis&&e.kpis.status==='done'?'✓':'Pending',S.apprs.get(apprId(e._id,S.settings.cycle))?'✓ '+FORM_LABEL[e.formType]:'Pending'])),sheets:[{name:'Waiting',rows:pend.map(c=>({Name:c.name,Position:c.hire.title,Country:c.hire.country,Joining:c.hire.joinDate}))},{name:'New joiners',rows:nj.map(e=>({Name:e.name,'Job title':e.title,Department:e.dept,Joined:e.hireDate,JD:e.jd&&e.jd.status==='done'?'Done':'Pending',KPIs:e.kpis&&e.kpis.status==='done'?'Done':'Pending',Form:FORM_LABEL[e.formType]||''}))}]}}
  if(kind==='alerts'){const a=activeEmps().filter(fEmp);const ex=a.filter(e=>e.contractEnd&&e.contractEnd<now),en=a.filter(e=>e.contractEnd&&e.contractEnd>=now&&daysBetween(now,e.contractEnd)<=60),pr=a.filter(e=>e.probationEnd&&e.probationEnd>=now&&daysBetween(now,e.probationEnd)<=30);
    const t=l=>l.map(e=>[e.code,e.name,e.title,e.branch,e.contractType,fd(e.contractEnd)]);
    return {title:'Contracts & probation',sub:fSub(),html:rK([['Contracts expired',ex.length],['Ending ≤ 60 days',en.length],['Probation ending ≤ 30 days',pr.length],['Active employees',a.length]])+`<h3>Contracts expired</h3>`+rTable(['Code','Name','Job title','Branch','Type','Ended'],t(ex))+`<h3>Contracts ending within 60 days</h3>`+rTable(['Code','Name','Job title','Branch','Type','Ends'],t(en))+`<h3>Probation ending within 30 days</h3>`+rTable(['Code','Name','Job title','Branch','Probation ends'],pr.map(e=>[e.code,e.name,e.title,e.branch,fd(e.probationEnd)])),sheets:[{name:'Expired',rows:ex.map(empRow)},{name:'Ending soon',rows:en.map(empRow)},{name:'Probation',rows:pr.map(empRow)}]}}
  if(kind==='exits'){const ex=list('exits');const avg=EXIT_DIMS.map(d=>{const v=ex.map(x=>x.scores&&x.scores[d]).filter(n=>typeof n==='number');return [d,v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:0]});
    return {title:'Exit interview analysis',sub:`${ex.length} exit interviews`,html:rK([['Interviews',ex.length],['Lowest area',[...avg].sort((a,b)=>a[1]-b[1])[0]?.[0]||'—'],['Highest area',[...avg].sort((a,b)=>b[1]-a[1])[0]?.[0]||'—'],['Top reason',countBy(ex,x=>x.reason)[0]?.[0]||'—']])+`<h3>Average score by area (1–5)</h3>${barsHTML(avg,{max:5,fmt:v=>v.toFixed(1)})}<h3>Reasons for leaving</h3>${barsHTML(countBy(ex,x=>x.reason))}<h3>Interviews</h3>`+rTable(['Name','Job','Branch','Date','Reason','Suggestion'],ex.map(x=>[x.name,x.title,x.branch,fd(x.date),x.reason,x.suggestions])),sheets:[{name:'By area',rows:avg.map(([a,v])=>({Area:a,'Average (1-5)':v}))},{name:'Interviews',rows:ex.map(x=>({Name:x.name,Job:x.title,Branch:x.branch,Date:x.date,Reason:x.reason,...x.scores,'Why left':x.whyLeave,Liked:x.liked,Disliked:x.disliked,Suggestions:x.suggestions}))}]}}
  if(kind==='employee'){const e=S.emps.get(p.id);if(!e)return null;const aps=list('apprs').filter(a=>a.empId===e._id);const trs=list('trains').filter(t=>(t.attendees||[]).includes(e._id));const oc=findOnChart(e);const boss=oc&&oc.n.parent&&oc.p.nodes.find(n=>n.id===oc.n.parent);
    return {title:'Employee 360°',who:e.name,sub:`${e.name} · ${e.code}`,html:rK([['Years of service',e.hireDate?yrs(e.hireDate).toFixed(1):'—'],['Status',e.status],['Appraisals',aps.length],['Trainings',trs.length]])+`<h3>Profile</h3>`+rTable(['Field','Value'],[['Job title',e.title],['Department',e.dept],['Branch',e.branch],['Reports to',boss?(boss.name||boss.title):''],['Hiring date',fd(e.hireDate)],['Contract',`${e.contractType||''} ${e.contractEnd?'· ends '+fd(e.contractEnd):''}`],['Gender',e.gender],['Nationality',e.nationality],['Education',e.education],['JD',e.jd&&e.jd.status==='done'?'Delivered':'Pending'],['KPIs',e.kpis&&e.kpis.status==='done'?'Set':'Pending'],['Appraisal form',FORM_LABEL[e.formType]||'']].filter(r=>r[1]))+`<h3>Appraisals</h3>`+rTable(['Cycle','Form','KPI %','Competency %','Rating','Status'],aps.map(a=>{const s=apprSummary(a);return [a.cycle,FORM_LABEL[a.form],s.kpi??'—',s.comp??'—',s.band?s.band[0]:'',a.status]}))+`<h3>Training</h3>`+rTable(['Training','Date','Hours','Status'],trs.map(t=>[t.title,fd(t.date),t.hours,t.status])),sheets:[{name:'Employee',rows:[empRow(e)]},{name:'Appraisals',rows:aps.map(a=>({Cycle:a.cycle,Form:FORM_LABEL[a.form],'KPI %':apprSummary(a).kpi??'','Competency %':apprSummary(a).comp??'',Status:a.status}))}]}}
  if(kind==='od'){const es=activeEmps().filter(fEmp);const byD=[...new Set(es.map(e=>e.dept))].map(d=>{const l=es.filter(e=>e.dept===d);return [d,l.length,l.filter(e=>e.jd&&e.jd.status==='done').length,l.filter(e=>e.kpis&&e.kpis.status==='done').length,l.filter(e=>e.formType).length]});
    return {title:'JD, KPIs & forms coverage',sub:fSub(),html:rK([['Employees',es.length],['JD delivered',pct(es.filter(e=>e.jd&&e.jd.status==='done').length,es.length)+'%'],['KPIs set',pct(es.filter(e=>e.kpis&&e.kpis.status==='done').length,es.length)+'%'],['Form chosen',pct(es.filter(e=>e.formType).length,es.length)+'%']])+`<h3>By department</h3>`+rTable(['Department','Employees','JD','KPIs','Form'],byD.map(r=>[r[0],r[1],`${r[2]} (${pct(r[2],r[1])}%)`,`${r[3]} (${pct(r[3],r[1])}%)`,`${r[4]} (${pct(r[4],r[1])}%)`]))+`<h3>Missing items</h3>`+rTable(['Name','Job title','Department','Missing'],es.filter(e=>!(e.jd&&e.jd.status==='done')||!(e.kpis&&e.kpis.status==='done')||!e.formType).map(e=>[e.name,e.title,e.dept,[!(e.jd&&e.jd.status==='done')&&'JD',!(e.kpis&&e.kpis.status==='done')&&'KPIs',!e.formType&&'Form'].filter(Boolean).join(', ')])),sheets:[{name:'Coverage',rows:es.map(e=>({Code:e.code,Name:e.name,'Job title':e.title,Department:e.dept,JD:e.jd&&e.jd.status==='done'?'Delivered':'Pending',KPIs:e.kpis&&e.kpis.status==='done'?'Set':'Pending',Form:FORM_LABEL[e.formType]||''}))}]}}
  if(kind==='appraisals'){const cyc=RF.cycle||S.settings.cycle;const aps=list('apprs').filter(a=>a.cycle===cyc).map(a=>({...a,e:S.emps.get(a.empId),s:apprSummary(a)})).filter(a=>a.e&&fEmp(a.e));const done=aps.filter(a=>a.status==='Completed');
    const bands=['Significantly Above Target','Above Target','On Target','Below Target','Significantly Below Target'].map(b=>[b,done.filter(a=>a.s.band&&a.s.band[0]===b).length]);
    const byD=[...new Set(done.map(a=>a.e.dept))].map(d=>{const v=done.filter(a=>a.e.dept===d).map(a=>a.s.main).filter(x=>x!=null);return [d,v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):0]}).sort((a,b)=>b[1]-a[1]);
    return {title:'Appraisal results',sub:`${cyc} · ${fSub()}`,html:rK([['Appraisals',aps.length],['Completed',`${done.length} (${pct(done.length,aps.length)}%)`],['Avg KPI',(()=>{const v=done.map(a=>a.s.kpi).filter(x=>x!=null);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length)+'%':'—'})()],['Avg competency',(()=>{const v=done.map(a=>a.s.comp).filter(x=>x!=null);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length)+'%':'—'})()]])+`<h3>Rating distribution</h3>${barsHTML(bands)}<h3>Average by department</h3>${barsHTML(byD,{max:110,fmt:v=>v+'%'})}<h3>Results</h3>`+rTable(['Name','Department','Form','KPI %','Comp. %','Rating','Status'],aps.sort((a,b)=>String(a.e.dept).localeCompare(b.e.dept)).map(a=>[a.e.name,a.e.dept,FORM_LABEL[a.form],a.s.kpi??'—',a.s.comp??'—',a.status==='Completed'&&a.s.band?a.s.band[0]:'',a.status])),sheets:[{name:'Results',rows:aps.map(apprRow)},{name:'By department',rows:byD.map(([d,v])=>({Department:d,'Average %':v}))}]}}
  if(kind==='appraisal'){const a=S.apprs.get(p.id);if(!a)return null;const e=S.emps.get(a.empId)||{};const s=apprSummary(a);const comps=a.form==='blue'?COMPETENCIES.blue:COMPETENCIES[a.form]||[];
    const partA=a.form==='blue'?'':`<h3>Part A · KPIs & objectives (BSC)</h3>`+rTable(['Perspective','Weight','Objective','Rating','Points'],PERSP.flatMap(([k,l,w])=>(a.kpis&&a.kpis[k]||[]).map(o=>[l,w*100+'%',o.obj,o.rating||'',o.rating?KPI_PTS[o.rating]:''])))+`<p><b>Total weighted KPI achievement: ${s.kpi!=null?s.kpi+'%':'—'}</b>${s.band?' — '+esc(s.band[0]):''}</p>`;
    const partB=`<h3>${a.form==='blue'?'Competency evaluation':'Part B · Competencies'}</h3>`+rTable(['Competency','Behavioral indicator','Rating'],comps.map((c,i)=>[c.theme||c.competency,c.indicator,a.comp&&a.comp[i]||'']).concat((a.roleComp||[]).filter(r=>r.name).map(r=>[r.name,r.indicator,r.rating||''])))+`<p><b>Competency score: ${s.comp!=null?s.comp+'%':'—'}</b>${a.form!=='blue'&&s.cband?' — '+esc(s.cband[0]):''}${a.form==='blue'&&s.band?' — '+esc(s.band[0]):''}</p>`;
    const cm=a.comments||{};
    return {title:'Performance appraisal',who:e.name,sub:`${e.name} · ${a.cycle} · ${FORM_LABEL[a.form]}`,html:rTable(['Employee','Job title','Department','Reviewer','Review date'],[[e.name,e.title,e.dept,a.reviewer||'',fd(a.reviewDate)]])+(a.imported?`<p><i>Scores uploaded from a sheet.</i></p>`:'')+partA+partB+`<h3>Direct manager comments</h3>`+rTable(['','Comment'],[['Key strengths',cm.strengths],['Development areas',cm.dev],['IDP actions',cm.idp],['Promotion readiness',cm.promotion]].filter(r=>r[1]))+`<div class="sig"><div>Employee signature & date</div><div>Direct manager signature & date</div></div>`,
      sheets:[{name:'Summary',rows:[{Employee:e.name,Cycle:a.cycle,Form:FORM_LABEL[a.form],'KPI %':s.kpi??'','Competency %':s.comp??'',Rating:s.band?s.band[0]:'',Status:a.status}]},{name:'Competencies',rows:comps.map((c,i)=>({Competency:c.theme||c.competency,Indicator:c.indicator,Rating:a.comp&&a.comp[i]||''}))}]}}
  if(kind==='training'){const tr=list('trains').filter(t=>!RF.branch&&!RF.dept||(t.attendees||[]).some(id=>{const e=S.emps.get(id);return e&&fEmp(e)}));
    return {title:'Training report',sub:fSub(),html:rK([['Trainings',tr.length],['Completed',tr.filter(t=>t.status==='Completed').length],['Hours × attendees',Math.round(tr.reduce((s,t)=>s+(+t.hours||0)*((t.attendees||[]).length||1),0))],['People trained',new Set(tr.flatMap(t=>t.attendees||[])).size]])+`<h3>Trainings</h3>`+rTable(['Training','Type','Date','Hours','Attendees','Status'],tr.map(t=>[t.title,t.type,fd(t.date),t.hours,(t.attendees||[]).length,t.status])),sheets:[{name:'Trainings',rows:tr.map(t=>({Training:t.title,Type:t.type,Date:t.date,Hours:t.hours,Cost:t.cost,Status:t.status,Attendees:(t.attendees||[]).map(id=>(S.emps.get(id)||{}).name).join(', ')}))}]}}
  return null;
}
