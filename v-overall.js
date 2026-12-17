/* ============ Evaluation form at every MAP stage · automatic Overall Evaluation before the CEO ============ */
const EVAL_STAGES=['HR','Tech. 1','Tech. 2','COO'];   // stages that use the Candidate Evaluation Form (the CEO decides on the Overall form)
const OVERALL_PARTS=['HR','Tech. 1','Tech. 2','COO'];      // interview scores that make the Overall (before the CEO)
if(!MAP_COLS.includes('Overall'))MAP_COLS.splice(MAP_COLS.indexOf('CEO'),0,'Overall');
const STAGE_LABEL={'HR':'HR','Tech. 1':'Technical 1','Tech. 2':'Technical 2','COO':'COO','CEO':'CEO'};

function overallOf(c){
  const parts=OVERALL_PARTS.filter(k=>!(c.mapNA||[]).includes(k)).map(k=>{const s=_cellOfBase(c,k);return s&&s.score!=null&&s.score!==''?{k,score:+s.score,result:s.result,by:s.interviewer}:null}).filter(Boolean);
  if(!parts.length)return null;
  return {score:Math.round(parts.reduce((a,p)=>a+p.score,0)/parts.length),parts,rejected:parts.some(p=>p.result==='Rejected')};
}
const _cellOfBase=cellOf;
cellOf=function(c,col){if(col!=='Overall')return _cellOfBase(c,col);const o=overallOf(c);return o?{label:'Overall',score:o.score,result:'',notes:o.parts.map(p=>`${p.k} ${p.score}%`).join(' · '),auto:true}:null};
const _mapCellHTMLBase=mapCellHTML;
mapCellHTML=function(c,col,o){
  if(col!=='Overall')return _mapCellHTMLBase(c,col,o);
  const v=overallOf(c);
  return `<td class="mc mov" data-k="Overall" title="${esc(v?v.parts.map(p=>`${p.k}: ${p.score}%`).join(' · '):'Fills itself from the stage evaluations')}">${v?`<b>${v.score}%</b>`:''}</td>`;
};

function stageForms(c){return (S.subs||[]).filter(s=>s.form==='candidate-eval'&&(s.ref===c._id||s.candidateId===c._id)).sort((a,b)=>(a.created_at||0)-(b.created_at||0))}
function stageForm(c,col){const fs=stageForms(c).filter(s=>(s.data||{}).stage===col);return fs[fs.length-1]||null}
function fillStageEval(c,col){
  const s=_cellOfBase(c,col);
  fillForm('candidate-eval',{title:`${STAGE_LABEL[col]} evaluation · ${c.name}`,values:{name:c.name,position:c.job,department:c.dept,age:c.age,source:c.channel,location:c.country,residence:c.residence,date:todayISO(),stage:col,interviewer:s&&s.interviewer||''},ref:{kind:'candidate',id:c._id},onSaved:async sub=>{await processEval(sub,c._id);if(typeof refreshDrawer==='function')refreshDrawer()}});
}

/* record an evaluation on its MAP stage (replaces that stage's cell instead of adding a duplicate) */
processEval=async function(s,candId){
  const d=s.data||{};
  const go=async cid=>{const c=S.cands.get(cid);const tot=FORMS.evalTotal(d);
    const col=[...EVAL_STAGES,'CEO'].includes(d.stage)?d.stage:null;const label=col?STAGE_LABEL[col]:'Interview';
    const body={label,interviewer:d.interviewer||'',result:d.decision||'',score:tot.n?tot.sum:null,date:d.date||todayISO(),notes:d.comments||'',formId:s.id};
    const stages=[...(c.stages||[])];const ex=col?_cellOfBase(c,col):null;
    if(ex)stages[ex.i]={...stages[ex.i],...body,label:stages[ex.i].label};else stages.push(body);
    const mapNA=(c.mapNA||[]).filter(x=>x!==col);
    let status=c.status;if(d.decision==='Rejected')status='Rejected';else if(d.decision==='Hold')status='Hold';else if(col==='CEO'&&d.decision==='Accepted')status='Offer';else if(d.decision==='Accepted'&&['Phone Screen','Scheduled','Hold'].includes(status))status='Interviewing';
    await patch('candidates',cid,{stages,status,mapNA});await SUBS.update(s.id,{status:'processed',ref:cid,refKind:'candidate'});
    const o=overallOf({...c,stages,mapNA});
    log(`Evaluation recorded: ${c.name} — ${label} ${tot.n?tot.sum+'/100':''} ${d.decision||''}${o&&col!=='CEO'?` · overall now ${o.score}%`:''}`);toast(`Recorded on the MAP${o?` · overall ${o.score}%`:''}`)};
  if(candId)return go(candId);pickCandidate('Record evaluation on…',d.name,go);
};

/* MAP cell: evaluation form for interview stages, Overall opens the combined form */
const _mapCellDialogBase=mapCellDialog;
mapCellDialog=function(id,col){
  const c=S.cands.get(id);
  if(col==='Overall')return overallDialog(c);
  if(col==='CEO')return overallDialog(c,{ceo:true});
  _mapCellDialogBase(id,col);
  if(!EVAL_STAGES.includes(col))return;
  const m=modalStack[modalStack.length-1];if(!m)return;
  const f=stageForm(c,col);const o=col==='CEO'?overallOf(c):null;
  $('.mb',m).insertAdjacentHTML('afterbegin',`${o?`<div class="banner" style="margin-bottom:12px"><b>Overall evaluation before the CEO: ${o.score}%</b> — ${o.parts.map(p=>`${esc(p.k)} ${p.score}%`).join(' · ')} <a href="#" id="ovl">Open</a></div>`:''}
  <div class="row" style="gap:8px;margin-bottom:14px;padding:10px;border:1px dashed var(--line);border-radius:12px"><span style="flex:1" class="small"><b>${STAGE_LABEL[col]} evaluation form</b><br><span class="muted">${f?`Filled by ${esc(f.data.interviewer||'—')} · ${FORMS.evalTotal(f.data).sum}/100 · ${esc(f.data.decision||'')}`:'The interviewer rates the 20 competencies — the score and result fill this cell by themselves'}</span></span>${f?`<button class="btn sm" id="sfv">Open form</button>`:''}<button class="btn sm pri" id="sff">${f?'Fill again':'Fill evaluation form'}</button></div>`);
  $('#sff',m).onclick=()=>{closeModal(m);fillStageEval(c,col)};
  const v=$('#sfv',m);if(v)v.onclick=()=>viewSubmission(f);
  const ol=$('#ovl',m);if(ol)ol.onclick=e=>{e.preventDefault();overallDialog(c)};
};

/* Overall Evaluation: built automatically from the stage forms (HR · Tech. 1 · Tech. 2), tests and COO */
function overallValues(c){
  const v={name:c.name,position:c.job,department:c.dept,age:c.age,source:c.channel,location:c.country,residence:c.residence};
  [['HR','hr','decHR'],['Tech. 1','t1','decT1'],['Tech. 2','t2','decT2']].forEach(([col,k,dk])=>{
    const f=stageForm(c,col),s=_cellOfBase(c,col);
    if(f){for(let i=1;i<=20;i++)if(f.data['q'+i])v[k+i]=f.data['q'+i]}
    if(s){if(s.result)v[dk]=s.result;if(s.interviewer)v[dk+'Name']=s.interviewer}
  });
  const h=_cellOfBase(c,'Harrison');if(h&&h.score!=null)v.harrison=h.score;
  const coo=_cellOfBase(c,'COO');if(coo){if(coo.result)v.decCOO=coo.result;if(coo.interviewer)v.cooName=coo.interviewer}
  const ceo=_cellOfBase(c,'CEO');if(ceo&&ceo.result)v.decCEO=ceo.result;
  return v;
}
async function overallDialog(c,opt={}){
  const logo=await getLogo();const o=overallOf(c);const vals=overallValues(c);const ceo=_cellOfBase(c,'CEO');
  const rows=MAP_COLS.filter(k=>k!=='Overall'&&k!=='CEO').map(k=>{const na=(c.mapNA||[]).includes(k);const s=_cellOfBase(c,k);const f=EVAL_STAGES.includes(k)?stageForm(c,k):null;
    return `<tr><td><b>${esc(k)}</b>${OVERALL_PARTS.includes(k)?'':` <span class="muted small">not in the average</span>`}</td><td>${na?'<span class="muted">Not needed</span>':s?`${s.result?chip(s.result,s.result==='Accepted'?'good':s.result==='Rejected'?'crit':'warn'):''} ${s.score!=null?`<b>${s.score}%</b>`:''} <span class="muted small">${esc(s.interviewer||'')}</span>`:'<span class="muted">—</span>'}</td><td style="text-align:end">${f?`<button class="btn sm" data-of="${esc(f.id)}">Form</button>`:''}${EVAL_STAGES.includes(k)&&!na?` <button class="btn sm" data-ff="${esc(k)}">${f?'Fill again':'Fill'}</button>`:''}</td></tr>`}).join('');
  const hired=!!c.hire;const ceoOK=ceo&&ceo.result==='Accepted';
  const m=openModal({title:opt.ceo?`CEO decision · ${c.name}`:`Overall evaluation · ${c.name}`,wide:true,body:`<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="kpi hero"><div class="l">Overall evaluation</div><div class="v">${o?o.score+'%':'—'}</div><div class="n">${o?`average of ${o.parts.map(p=>`${p.k} ${p.score}%`).join(' · ')}`:'fills itself as the stage forms come in'}</div></div><div class="kpi"><div class="l">Job</div><div class="v" style="font-size:16px">${esc(c.job||'—')}</div><div class="n">${esc(c.country||'')}</div></div>${o&&o.rejected?`<div class="kpi"><div class="l">Note</div><div class="v" style="font-size:16px;color:var(--crit)">A stage rejected</div></div>`:''}</div>
    <div class="card pad" style="margin:12px 0;border:2px solid var(--teal)"><h3 style="margin-top:0">CEO decision</h3><div class="row" style="gap:14px">${['Accepted','Hold','Rejected'].map(x=>`<label class="row small" style="gap:6px;cursor:pointer"><input type="radio" name="ceoDec" value="${x}" ${ceo&&ceo.result===x?'checked':''} style="width:18px;min-height:0;height:18px">${x}</label>`).join('')}<input name="ceoNote" placeholder="Comment" value="${esc(ceo&&ceo.notes||'')}" style="flex:1;min-width:180px"><input name="ceoDate" type="date" value="${esc(ceo&&ceo.date||todayISO())}" style="width:160px"></div>
    <div class="row" style="margin-top:10px"><span class="muted small">${ceo&&ceo.result?`Recorded: ${esc(ceo.result)} · ${fd(ceo.date)}`:'The CEO sees all the evaluations below before deciding'}</span><span class="sp"></span><button class="btn pri" id="ceoSave">${ic('check')}Save CEO decision</button>${hired?chip('Sent to Personnel','good'):`<button class="btn ${ceoOK?'pri':''}" id="hireGo" ${ceoOK?'':'title="Usually after the CEO accepts"'}>${ic('send')}Hire → Personnel</button>`}</div></div>
    <div class="card" style="margin:12px 0"><div class="tbl-wrap"><table><thead><tr><th>Stage</th><th>Result</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <div style="background:var(--panel2);padding:10px;border-radius:12px;overflow:auto">${FORMS.html('final-eval',{mode:'view',values:vals,logo})}</div>`,
    foot:`<span class="muted small" style="margin-inline-end:auto">Collected automatically from every stage form on the MAP.</span><button class="btn" data-close>Close</button><button class="btn" id="pdf">${ic('pdf')}PDF</button>`});
  $('#pdf',m).onclick=()=>downloadPDF(`Overall Evaluation - ${c.name}.pdf`.replace(/[^\w .\-]/g,''),$('.fx',m),{raw:true});
  $$('[data-of]',m).forEach(b=>b.onclick=()=>viewSubmission((S.subs||[]).find(s=>s.id===b.dataset.of)));
  $$('[data-ff]',m).forEach(b=>b.onclick=()=>{closeModal(m);fillStageEval(c,b.dataset.ff)});
  $('#ceoSave',m).onclick=async()=>{const r=$('[name=ceoDec]:checked',m);if(!r){toast('Choose Accepted, Hold or Rejected');return}
    const cur=S.cands.get(c._id);const stages=[...(cur.stages||[])];const ex=_cellOfBase(cur,'CEO');
    const body={label:'CEO',interviewer:'CEO',result:r.value,score:null,date:$('[name=ceoDate]',m).value||todayISO(),notes:$('[name=ceoNote]',m).value.trim(),overall:o?o.score:null};
    if(ex)stages[ex.i]={...stages[ex.i],...body};else stages.push(body);
    const status=r.value==='Accepted'?'Offer':r.value==='Rejected'?'Rejected':'Hold';
    await patch('candidates',c._id,{stages,status,mapNA:(cur.mapNA||[]).filter(x=>x!=='CEO')});log(`CEO decision: ${c.name} — ${r.value}${o?` (overall ${o.score}%)`:''}`);closeModal(m);toast(`CEO decision saved — ${r.value}`);
    if(r.value==='Accepted')overallDialog({...cur,stages,status},opt)};
  const h=$('#hireGo',m);if(h)h.onclick=()=>{closeModal(m);hireDialog(c._id)};
}

/* candidate file: one button per stage + the overall */
candFormsHTML=function(c){
  const fs=(S.subs||[]).filter(s=>s.ref===c._id||s.candidateId===c._id||(c.applicationId&&s.id===c.applicationId));const o=overallOf(c);
  return `<div class="sec"><h4>Evaluation forms<span class="sp"></span><button class="btn sm" data-ov>Overall${o?' '+o.score+'%':''}</button><button class="btn sm pri" data-ceo>CEO decision</button></h4>
  <div class="row" style="gap:6px;margin-bottom:8px">${EVAL_STAGES.filter(k=>!(c.mapNA||[]).includes(k)).map(k=>{const s=_cellOfBase(c,k);return `<button class="btn sm" data-st="${esc(k)}">${esc(k)}${s&&s.score!=null?` · ${s.score}%`:s&&s.result?' · '+RES[s.result]:''}</button>`}).join('')}</div>
  ${fs.map(s=>`<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(FORMS.DEFS[s.form].title)}${s.data&&s.data.stage?` · ${esc(s.data.stage)}`:''}<br><span class="muted small">${esc(FORMS.DEFS[s.form].summary(s.data||{}))} · ${esc(fdt(s.created_at))}</span></span><button class="btn sm" data-sv="${esc(s.id)}">Open</button></div>`).join('')||'<span class="muted small">No forms yet</span>'}</div>`;
};
bindCandForms=function(d,c){
  $$('[data-st]',d).forEach(b=>b.onclick=()=>fillStageEval(c,b.dataset.st));
  const ov=$('[data-ov]',d);if(ov)ov.onclick=()=>overallDialog(c);const ce=$('[data-ceo]',d);if(ce)ce.onclick=()=>overallDialog(c,{ceo:true});
  $$('[data-sv]',d).forEach(b=>b.onclick=()=>viewSubmission((S.subs||[]).find(s=>s.id===b.dataset.sv)));
};
