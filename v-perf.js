/* ============ Performance · L&D ============ */
const PF={dept:'',st:'',q:''};
function vPerf(v){
  const cyc=S.settings.cycle;const cycles=S.settings.cycles||[cyc];
  const aps=list('apprs').filter(a=>a.cycle===cyc).map(a=>({...a,e:S.emps.get(a.empId),s:apprSummary(a)})).filter(a=>a.e);
  const done=aps.filter(a=>a.status==='Completed');
  const avg=k=>{const v=done.map(a=>a.s[k]).filter(x=>x!=null);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:null};
  const bandOrder=['Significantly Above Target','Above Target','On Target','Below Target','Significantly Below Target'];
  const bands=bandOrder.map(b=>[b,done.filter(a=>a.s.band&&a.s.band[0]===b).length]);
  const byDept=[...new Set(done.map(a=>a.e.dept))].map(d=>{const v=done.filter(a=>a.e.dept===d).map(a=>a.s.main).filter(x=>x!=null);return [d,v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):0]}).sort((a,b)=>b[1]-a[1]);
  setTop('Performance',`Appraisals with your BSC KPI form (Part A) and competency forms (Part B)`,`<select id="cy" style="width:auto">${opt(cycles,cyc)}</select><button class="btn" id="nc">${ic('plus')}Cycle</button><button class="btn" id="imp">${ic('up')}Upload scores</button><button class="btn pri" id="asg">Assign forms</button>`);
  v.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Completion · ${esc(cyc)}</div><div class="v">${pct(done.length,aps.length)}%</div><div class="n">${done.length} of ${aps.length} appraisals</div></div><div class="kpi"><div class="l">Average KPI achievement</div><div class="v">${avg('kpi')!=null?avg('kpi')+'%':'—'}</div><div class="n">Part A · BSC weighted</div></div><div class="kpi"><div class="l">Average competency score</div><div class="v">${avg('comp')!=null?avg('comp')+'%':'—'}</div><div class="n">Part B and blue-collar forms</div></div><div class="kpi"><div class="l">Not started</div><div class="v">${aps.filter(a=>a.status==='Assigned').length}</div><div class="n">${aps.filter(a=>a.status==='Draft').length} in draft</div></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Rating distribution</h3>${done.length?barsHTML(bands):'<div class="empty small">Results show once appraisals are completed.</div>'}</div><div class="card pad"><h3>Average score by department</h3>${byDept.length?barsHTML(byDept,{max:110,fmt:v=>v+'%'}):'<div class="empty small">No completed appraisals yet.</div>'}</div></div>
  <div class="filters"><input class="search" id="q" placeholder="Search employee" value="${esc(PF.q)}"><select id="dp"><option value="">All departments</option>${opt(uniq(aps.map(a=>a.e.dept)),PF.dept)}</select><select id="st"><option value="">All statuses</option>${opt(['Assigned','Draft','Completed'],PF.st)}</select><span style="flex:1"></span><button class="btn" id="xl">${ic('dl')}Excel</button><button class="btn" id="rp">${ic('pdf')}Report</button></div><div id="ptab"></div>`;
  const draw=()=>{const q=norm(PF.q);const rows=aps.filter(a=>(!PF.dept||a.e.dept===PF.dept)&&(!PF.st||a.status===PF.st)&&(!q||norm(a.e.name).includes(q))).sort((a,b)=>String(a.e.dept).localeCompare(String(b.e.dept))||String(a.e.name).localeCompare(String(b.e.name)));
    $('#ptab',v).innerHTML=rows.length?`<div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Department</th><th>Form</th><th>KPI %</th><th>Competency %</th><th>Rating</th><th>Status</th></tr></thead><tbody>${rows.map(a=>`<tr class="click" data-id="${esc(a._id)}"><td><span class="nm">${esc(a.e.name)}</span><div class="muted small">${esc(a.e.title)}</div></td><td>${esc(a.e.dept)}</td><td>${esc(FORM_LABEL[a.form]||'')}</td><td>${a.s.kpi!=null?a.s.kpi+'%':'—'}</td><td>${a.s.comp!=null?a.s.comp+'%':'—'}</td><td>${a.s.band&&a.status!=='Assigned'?chip(a.s.band[0],a.s.band[1]):'—'}</td><td>${chip(a.status,a.status==='Completed'?'good':a.status==='Draft'?'warn':'')}</td></tr>`).join('')}</tbody></table></div></div>`
    :`<div class="card pad empty"><b>No appraisals in ${esc(cyc)} yet</b>Press “Assign forms” to give every active employee their form, or upload a scores sheet.</div>`;
    $$('tr.click',v).forEach(r=>r.onclick=()=>openAppraisal(r.dataset.id))};
  draw();
  let t;$('#q',v).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{PF.q=e.target.value;draw()},200)};$('#dp',v).onchange=e=>{PF.dept=e.target.value;draw()};$('#st',v).onchange=e=>{PF.st=e.target.value;draw()};
  $('#cy').onchange=e=>saveSettings({cycle:e.target.value});
  $('#nc').onclick=()=>{const m=openModal({title:'New appraisal cycle',body:fld('Cycle name',inp('c',`${new Date().getFullYear()+1} Annual`)),foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Create</button>`});$('#ok',m).onclick=async()=>{const c=$('[name=c]',m).value.trim();if(!c)return;await saveSettings({cycles:uniq([...(S.settings.cycles||[]),c]),cycle:c});closeModal(m)}};
  $('#asg').onclick=async()=>{const es=activeEmps().filter(e=>!S.apprs.get(apprId(e._id,cyc)));if(!es.length){toast('Everyone already has a form in this cycle');return}
    if(!await confirmBox('Assign appraisal forms',`Create <b>${es.length}</b> appraisals in <b>${esc(cyc)}</b>, each with the form chosen in OD (or suggested from the job title)?`,'Assign'))return;
    let i=0;for(const e of es){const f=e.formType||suggestForm(e.title);await put('appraisals',apprId(e._id,cyc),{empId:e._id,cycle:cyc,form:f,status:'Assigned',kpis:{},comp:{},roleComp:[{name:'',indicator:'',rating:null},{name:'',indicator:'',rating:null}],comments:{},assignedAt:Date.now()});i++;if(i%20===0)toast(`${i} of ${es.length}…`)}
    log(`${es.length} appraisal forms assigned for ${cyc}`);toast('Forms assigned')};
  $('#imp').onclick=()=>scoresImportDialog();
  $('#xl',v).onclick=()=>downloadXLSX(`Appraisals ${cyc}.xlsx`,[{name:'Appraisals',rows:aps.map(apprRow)}]);
  $('#rp',v).onclick=()=>openReport('appraisals');
}
const apprRow=a=>({Code:a.e.code,Name:a.e.name,'Job title':a.e.title,Department:a.e.dept,Branch:a.e.branch,Cycle:a.cycle,Form:FORM_LABEL[a.form]||'','KPI %':a.s.kpi??'','Competency %':a.s.comp??'',Rating:a.s.band?a.s.band[0]:'',Status:a.status,Reviewer:a.reviewer||'','Review date':a.reviewDate||''});

function openAppraisal(aid){
  const src=S.apprs.get(aid);if(!src)return;
  const A=JSON.parse(JSON.stringify(src));const e=S.emps.get(A.empId)||{name:'(unknown)'};
  A.kpis=A.kpis||{};A.comp=A.comp||{};A.comments=A.comments||{};A.roleComp=A.roleComp||[];
  const seg=(vals,cur,attr)=>`<span class="seg" ${attr}>${vals.map(([v,l])=>`<button type="button" data-v="${v}" class="${String(cur)===String(v)?'on':''}" aria-label="${esc(l)}">${esc(l)}</button>`).join('')}</span>`;
  const R5=[1,2,3,4,5].map(n=>[n,String(n)]);const KR=Object.keys(KPI_PTS).map(k=>[k,k]);
  const comps=A.form==='blue'?COMPETENCIES.blue:COMPETENCIES[A.form]||COMPETENCIES.ic;
  const body=()=>{
    let partA='';
    if(A.form!=='blue')partA=`<h3 style="font-size:16px;margin:6px 0 4px">Part A · KPIs & objectives</h3><p class="muted small" style="margin:0 0 10px">Linked to the bonus scheme. BSC weights (board-approved): People 30% · Finance 30% · Process 20% · Customers 20%. SBT 40 · BT 65 · OT 85 · AT 95 · SAT 110 points.</p>${PERSP.map(([k,l,w])=>`<div class="persp" data-p="${k}"><div class="ph">${l} <span class="muted small">${w*100}%</span><span class="sp"></span><span class="pv small" data-pv="${k}"></span></div>${(A.kpis[k]||[]).map((o,i)=>`<div class="obj" data-i="${i}"><input data-obj value="${esc(o.obj||'')}" placeholder="Objective / KPI">${seg(KR,o.rating,'data-kr')}<button class="x" data-rm aria-label="Remove">×</button></div>`).join('')}<div style="padding:8px 14px;border-top:1px solid var(--line)"><button class="btn sm" data-addobj>${ic('plus')}Objective</button></div></div>`).join('')}`;
    let groups=[];let last=null;comps.forEach((c,i)=>{const g=c.cluster||c.competency;if(g!==last){groups.push([g,[]]);last=g}groups[groups.length-1][1].push([c,i])});
    const partB=`<h3 style="font-size:16px;margin:18px 0 4px">${A.form==='blue'?'Competency evaluation':'Part B · Competency assessment'}</h3><p class="muted small" style="margin:0 0 6px">1 Never · 2 Rarely · 3 Sometimes · 4 Most of the time · 5 All of the time</p>
      ${groups.map(([g,items])=>`<div class="clh">${esc(g)}</div>${items.map(([c,i])=>`<div class="comp"><div><div class="cn">${esc(c.theme||c.competency)}</div><div class="ci">${esc(c.indicator)}</div></div>${seg(R5,A.comp[i],`data-ci="${i}"`)}</div>`).join('')}`).join('')}
      ${A.form!=='blue'?`<div class="clh">Role-specific (one or two)</div>${A.roleComp.map((r,i)=>`<div class="comp"><div class="grid g2"><input data-rn="${i}" value="${esc(r.name||'')}" placeholder="Competency"><input data-ri="${i}" value="${esc(r.indicator||'')}" placeholder="Behavioral indicator"></div>${seg(R5,r.rating,`data-rr="${i}"`)}</div>`).join('')}`:''}`;
    const cm=A.form==='blue'?[['strengths','Key strengths'],['dev','Key development areas'],['idp','Development actions — area, action, support needed, target date']]:[['strengths','Key strengths'],['dev','Development areas'],['idp','IDP actions / next steps'],['promotion','Promotion readiness notes']];
    return `<div class="grid g4" style="margin-bottom:12px"><dl style="margin:0"><dt class="muted small">Employee</dt><dd style="margin:0;font-weight:600">${esc(e.name)}</dd></dl><dl style="margin:0"><dt class="muted small">Job title</dt><dd style="margin:0">${esc(e.title||'')} · ${esc(e.dept||'')}</dd></dl>${fld('Form',`<select data-form>${opt(Object.entries(FORM_LABEL),A.form)}</select>`)}${fld('Reviewer',`<input data-rev value="${esc(A.reviewer||'')}">`)}</div>
    <div class="sumbar" id="sumbar"></div>${partA}${partB}
    <h3 style="font-size:16px;margin:18px 0 8px">Direct manager comments</h3><div class="grid g2">${cm.map(([k,l])=>fld(l,`<textarea data-cm="${k}">${esc(A.comments[k]||'')}</textarea>`)).join('')}</div>`;
  };
  const m=openModal({title:`Appraisal · ${A.cycle}`,wide:true,body:body(),foot:`<span class="muted small" style="margin-inline-end:auto">Status: <b id="stx">${esc(A.status)}</b></span><button class="btn" id="rp">${ic('pdf')}Report</button><button class="btn" id="sv">Save draft</button><button class="btn pri" id="cp">${ic('check')}Complete</button>`});
  const mb=$('.mb',m);
  const sumbar=()=>{const s=apprSummary(A);$('#sumbar',m).innerHTML=A.form==='blue'?`<div><div class="k">Overall performance</div><div class="v">${s.comp!=null?s.comp+'%':'—'}</div></div><div>${s.band?chip(s.band[0],s.band[1]):''}</div><span class="muted small">Total ÷ (items rated × 5)</span>`:`<div><div class="k">KPI achievement (Part A)</div><div class="v">${s.kpi!=null?s.kpi+'%':'—'}</div></div><div>${s.band?chip(s.band[0],s.band[1]):''}</div><div><div class="k">Competencies (Part B)</div><div class="v">${s.comp!=null?s.comp+'%':'—'}</div></div><div>${s.cband?chip(s.cband[0],s.cband[1]):''}</div>`;
    if(A.form!=='blue'){const k=kpiScore(A);PERSP.forEach(([p])=>{const el=$(`[data-pv=${p}]`,m);if(el)el.textContent=k.per[p]!=null?Math.round(k.per[p]*1000)/10+'% achieved':''})}};
  const bind=()=>{
    mb.oninput=ev=>{const t=ev.target;
      if(t.dataset.obj!==undefined){const p=t.closest('[data-p]').dataset.p,i=+t.closest('[data-i]').dataset.i;A.kpis[p][i].obj=t.value}
      else if(t.dataset.rn!==undefined)A.roleComp[+t.dataset.rn].name=t.value;
      else if(t.dataset.ri!==undefined)A.roleComp[+t.dataset.ri].indicator=t.value;
      else if(t.dataset.cm)A.comments[t.dataset.cm]=t.value;
      else if(t.dataset.rev!==undefined)A.reviewer=t.value;};
    mb.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const sg=b.closest('.seg');
      if(sg){const v=b.dataset.v;const was=b.classList.contains('on');$$('button',sg).forEach(x=>x.classList.remove('on'));if(!was)b.classList.add('on');const val=was?null:v;
        if(sg.dataset.kr!==undefined){const p=sg.closest('[data-p]').dataset.p,i=+sg.closest('[data-i]').dataset.i;A.kpis[p][i].rating=val}
        else if(sg.dataset.ci!==undefined){if(val==null)delete A.comp[sg.dataset.ci];else A.comp[sg.dataset.ci]=+val}
        else if(sg.dataset.rr!==undefined)A.roleComp[+sg.dataset.rr].rating=val==null?null:+val;
        sumbar();return}
      if(b.dataset.addobj!==undefined){const p=b.closest('[data-p]').dataset.p;A.kpis[p]=[...(A.kpis[p]||[]),{obj:'',rating:null}];rerender();const ins=$$(`[data-p=${p}] [data-obj]`,m);ins[ins.length-1].focus()}
      if(b.dataset.rm!==undefined){const p=b.closest('[data-p]').dataset.p,i=+b.closest('[data-i]').dataset.i;A.kpis[p].splice(i,1);rerender()}};
    const fs=$('[data-form]',m);fs.onchange=()=>{A.form=fs.value;rerender()};
  };
  const rerender=()=>{const st=mb.scrollTop;mb.innerHTML=body();bind();sumbar();mb.scrollTop=st};
  bind();sumbar();
  const save=async status=>{A.status=status;if(status==='Completed'){A.completedAt=Date.now();A.reviewDate=A.reviewDate||todayISO()}const s=apprSummary(A);A.kpiScore=s.kpi??null;A.compScore=s.comp??null;await put('appraisals',aid,A);$('#stx',m).textContent=status};
  $('#sv',m).onclick=async()=>{await save(A.status==='Completed'?'Completed':'Draft');toast('Saved')};
  $('#cp',m).onclick=async()=>{const s=apprSummary(A);if(s.main==null&&s.comp==null){toast('Rate at least one item first');return}await save('Completed');log(`Appraisal completed: ${e.name} (${A.cycle})${s.main!=null?' — '+s.main+'%':''}`);closeModal(m);toast('Appraisal completed')};
  $('#rp',m).onclick=async()=>{await save(A.status==='Assigned'?'Draft':A.status);openReport('appraisal',{id:aid})};
}
function scoresImportDialog(){
  const cyc=S.settings.cycle;
  const m=openModal({title:`Upload scores · ${cyc}`,body:`<p class="muted small" style="margin-top:0">Use the template: one row per employee with <b>Code</b>, <b>KPI %</b> and/or <b>Competency %</b>, and an optional <b>Rating</b> and <b>Comments</b>. Rows are matched by employee code. Uploaded scores are saved as completed appraisals.</p><div class="drop" id="dz"><b>Drop the Excel file here</b><span class="muted small">or click to choose (.xlsx or .csv)</span><input type="file" accept=".xlsx,.xls,.csv" hidden></div><div id="res" style="margin-top:12px"></div>`,foot:`<button class="btn" id="tpl">${ic('dl')}Template</button><button class="btn" data-close>Close</button>`});
  $('#tpl',m).onclick=()=>downloadXLSX(`Scores template ${cyc}.xlsx`,[{name:'Scores',rows:activeEmps().sort((a,b)=>String(a.dept).localeCompare(b.dept)).map(e=>({Code:e.code,Name:e.name,Department:e.dept,Form:FORM_LABEL[e.formType||suggestForm(e.title)],'KPI %':'','Competency %':'',Rating:'',Comments:''}))}]);
  dropzone($('#dz',m),async file=>{const rows=await readSheet(file);if(!rows)return;const res=await importScores(rows);$('#res',m).innerHTML=`<div class="banner" style="background:var(--good-bg)">${res}</div>`});
}
async function importScores(rows){
  const cyc=S.settings.cycle;const byCode=new Map(list('emps').map(e=>[String(e.code).toLowerCase(),e]));let ok=0,miss=[];
  const get=(r,...ks)=>{for(const k of Object.keys(r)){const nk=norm(k);if(ks.some(x=>nk.includes(x)))return r[k]}return ''};
  for(const r of rows){let code=String(get(r,'code')).trim();if(/^\d+$/.test(code))code='EG-'+code.padStart(3,'0');const e=byCode.get(code.toLowerCase());if(!e){if(code)miss.push(code);continue}
    const num=v=>{if(v===''||v==null)return null;let n=parseFloat(String(v).replace('%',''));if(isNaN(n))return null;if(n>0&&n<=1.5&&!String(v).includes('%'))n*=100;return Math.round(n*10)/10};
    const k=num(get(r,'kpi')),c=num(get(r,'competenc'));if(k==null&&c==null)continue;
    const aid=apprId(e._id,cyc);const cur=S.apprs.get(aid)||{empId:e._id,cycle:cyc,form:e.formType||suggestForm(e.title),kpis:{},comp:{},comments:{},roleComp:[]};
    await put('appraisals',aid,{...cur,status:'Completed',imported:{kpi:k,comp:c,rating:String(get(r,'rating')||'')},kpiScore:k,compScore:c,comments:{...(cur.comments||{}),strengths:cur.comments&&cur.comments.strengths||String(get(r,'comment')||'')},completedAt:Date.now()});ok++}
  log(`${ok} appraisal scores uploaded for ${cyc}`);
  return `${ok} scores saved to ${esc(cyc)}.${miss.length?` ${miss.length} codes not found: ${esc(miss.slice(0,8).join(', '))}${miss.length>8?'…':''}`:''}`;
}
/* imported scores override computed ones */
const _apprSummary=apprSummary;
apprSummary=function(a){if(a&&a.imported){const k=a.imported.kpi,c=a.imported.comp;if(a.form==='blue'){const v=c??k;return {status:a.status,comp:v,band:blueBand(v),main:v}}return {status:a.status,kpi:k,comp:c,band:kpiBand(k),cband:compBand(c),main:k??c}}return _apprSummary(a)};

/* ---------------- L&D ---------------- */
const LD={tab:'trainings'};
function vLD(v,sub){
  if(sub)LD.tab=sub;
  const yr=String(new Date().getFullYear());const tr=list('trains');const ty=tr.filter(t=>(t.date||'').startsWith(yr));
  const idp=list('apprs').filter(a=>a.status==='Completed'&&a.comments&&(a.comments.idp||a.comments.dev)&&!a.idpPlanned);
  setTop('Learning & Development','Training records and development plans coming from appraisals',`<button class="btn pri" id="nt">${ic('plus')}Training</button>`);
  const hrs=ty.reduce((s,t)=>s+(+t.hours||0)*((t.attendees||[]).length||1),0);const cost=ty.reduce((s,t)=>s+(+t.cost||0),0);
  const people=new Set(ty.flatMap(t=>t.attendees||[]));
  v.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Trainings ${yr}</div><div class="v">${ty.length}</div><div class="n">${ty.filter(t=>t.status==='Completed').length} completed</div></div><div class="kpi"><div class="l">Training hours ${yr}</div><div class="v">${Math.round(hrs)}</div><div class="n">Hours × attendees</div></div><div class="kpi"><div class="l">Employees trained</div><div class="v">${people.size}</div><div class="n">${pct(people.size,activeEmps().length)}% of headcount</div></div><div class="kpi"><div class="l">Cost ${yr}</div><div class="v">${cost?cost.toLocaleString():'—'}</div><div class="n">As entered (EGP)</div></div></div>
  <div class="tabs">${[['trainings','Training records'],['idp','Development plans']].map(([k,l])=>`<button data-t="${k}" class="${LD.tab===k?'on':''}">${l}${k==='idp'&&idp.length?`<span class="cnt">${idp.length}</span>`:''}</button>`).join('')}</div><div id="ldv"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='trainings'?'ld':'ld-idp');
  $('#nt').onclick=()=>editTraining();
  const w=$('#ldv');
  if(LD.tab==='trainings'){
    const rows=tr.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const byDept=countBy(ty.flatMap(t=>(t.attendees||[]).map(id=>S.emps.get(id)).filter(Boolean)),e=>e.dept);
    w.innerHTML=`${ty.length?`<div class="grid g2" style="margin-bottom:14px"><div class="card pad"><h3>Participants by department · ${yr}</h3>${barsHTML(byDept.slice(0,10))}</div><div class="card pad"><h3>By training type</h3>${barsHTML(countBy(ty,t=>t.type))}</div></div>`:''}
    <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Training</th><th>Type</th><th>Date</th><th>Hours</th><th>Attendees</th><th>Status</th></tr></thead><tbody>${rows.map(t=>`<tr class="click" data-id="${esc(t._id)}"><td><span class="nm">${esc(t.title)}</span><div class="muted small">${esc(t.provider||'')}${t.competency?' · '+esc(t.competency):''}</div></td><td>${esc(t.type||'')}</td><td>${fd(t.date)}</td><td>${t.hours||'—'}</td><td>${(t.attendees||[]).length}</td><td>${chip(t.status||'Planned',t.status==='Completed'?'good':'gold')}</td></tr>`).join('')||`<tr><td colspan="6"><div class="empty"><b>No training records yet</b>Add one, or plan from the development plans of completed appraisals.</div></td></tr>`}</tbody></table></div><div class="pager"><button class="btn sm" id="xl">${ic('dl')}Excel</button><button class="btn sm" id="rp">${ic('pdf')}Report</button></div></div>`;
    $$('tr.click',w).forEach(r=>r.onclick=()=>editTraining(r.dataset.id));
    $('#xl',w).onclick=()=>downloadXLSX('Training records.xlsx',[{name:'Trainings',rows:rows.map(t=>({Training:t.title,Type:t.type||'',Provider:t.provider||'',Competency:t.competency||'',Date:t.date||'',Hours:t.hours||'',Cost:t.cost||'',Status:t.status||'',Attendees:(t.attendees||[]).map(id=>(S.emps.get(id)||{}).name).filter(Boolean).join(', ')}))}]);
    $('#rp',w).onclick=()=>openReport('training');
  }else{
    w.innerHTML=idp.length?`<div class="grid g2">${idp.map(a=>{const e=S.emps.get(a.empId)||{};return `<div class="card pad"><div class="row"><h3 style="margin:0">${esc(e.name||'')}</h3><span class="sp"></span>${chip(a.cycle)}</div><div class="muted small">${esc(e.title||'')} · ${esc(e.dept||'')}</div>${a.comments.dev?`<p class="small"><b>Development areas:</b> ${esc(a.comments.dev)}</p>`:''}${a.comments.idp?`<p class="small"><b>IDP actions:</b> ${esc(a.comments.idp)}</p>`:''}<div class="row"><span class="sp"></span><button class="btn sm" data-skip="${esc(a._id)}">No training needed</button><button class="btn sm pri" data-plan="${esc(a._id)}">${ic('plus')}Plan training</button></div></div>`}).join('')}</div>`
      :`<div class="card pad empty"><b>No open development plans</b>Development areas and IDP actions from completed appraisals land here.</div>`;
    $$('[data-plan]',w).forEach(b=>b.onclick=()=>{const a=S.apprs.get(b.dataset.plan);editTraining(null,{title:(a.comments.idp||a.comments.dev||'').split(/[\n.;]/)[0].slice(0,90),attendees:[a.empId],status:'Planned',fromAppraisal:a._id})});
    $$('[data-skip]',w).forEach(b=>b.onclick=()=>patch('appraisals',b.dataset.skip,{idpPlanned:true}));
  }
}
function editTraining(id,preset){
  const t=id?S.trains.get(id):{status:'Planned',type:'Internal',date:todayISO(),attendees:[],...preset};
  let att=new Set(t.attendees||[]);
  const comps=uniq(Object.values(COMPETENCIES).flat().map(c=>c.theme||c.competency));
  const m=openModal({title:id?'Training':'New training',wide:true,body:`<div class="grid g3">${fld('Title',inp('title',t.title,'text','required'))}${fld('Type',sel('type',['Internal','External','Online','On-the-job','Conference'],t.type))}${fld('Provider / trainer',inp('provider',t.provider))}${fld('Date',inp('date',t.date,'date'))}${fld('Hours',inp('hours',t.hours,'number','min="0" step="0.5"'))}${fld('Cost (EGP)',inp('cost',t.cost,'number','min="0"'))}${fld('Competency developed',`<input name="competency" list="cpl" value="${esc(t.competency||'')}"><datalist id="cpl">${comps.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`)}${fld('Status',sel('status',['Planned','Completed','Cancelled'],t.status))}</div>
  <div class="sec" style="margin-top:16px"><h4>Attendees <span id="ac" class="chip teal">${att.size}</span><span class="sp"></span><input id="as" placeholder="Search employees" style="max-width:260px;min-height:34px"></h4><div id="al" style="max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px"></div></div>`,
  foot:`${id?`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const drawA=()=>{const q=norm($('#as',m).value);const es=activeEmps().filter(e=>att.has(e._id)||!q||norm(e.name+' '+e.dept).includes(q)).sort((a,b)=>(att.has(b._id)-att.has(a._id))||String(a.name).localeCompare(b.name)).slice(0,150);$('#al',m).innerHTML=es.map(e=>`<label class="row" style="padding:5px 6px;cursor:pointer;flex-wrap:nowrap"><input type="checkbox" data-e="${esc(e._id)}" ${att.has(e._id)?'checked':''} style="width:18px;min-height:0;height:18px"><span style="flex:1">${esc(e.name)}</span><span class="muted small">${esc(e.dept)} · ${esc(e.branch)}</span></label>`).join('');$$('[data-e]',m).forEach(c=>c.onchange=()=>{c.checked?att.add(c.dataset.e):att.delete(c.dataset.e);$('#ac',m).textContent=att.size})};
  $('#as',m).oninput=drawA;drawA();
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.title){toast('Title is required');return}await put('trainings',id||null,{...t,...f,attendees:[...att]});if(t.fromAppraisal&&!id)await patch('appraisals',t.fromAppraisal,{idpPlanned:true});closeModal(m);toast('Training saved');if(!id)log(`Training ${f.status.toLowerCase()}: ${f.title} (${att.size} attendees)`)};
  const r=$('#rm',m);if(r)r.onclick=async()=>{if(await confirmBox('Delete training',`Delete <b>${esc(t.title)}</b>?`,'Delete',true)){await del('trainings',id);closeModal(m)}};
}
