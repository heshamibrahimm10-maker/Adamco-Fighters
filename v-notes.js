/* ============ Personnel notes → OD & TA (maternity leave, resignation, new hire, transfer…) ============ */
S.notes=S.notes||new Map;if(!COLS.includes('notes')){COLS.push('notes');MAPS.notes='notes'}
const NOTE_TYPES=[['maternity','Maternity leave','إجازة وضع'],['resign','Resignation','استقالة'],['hired','New hire joined','تعيين جديد'],['longleave','Long leave / unpaid','إجازة طويلة / بدون أجر'],['return','Back from leave','عودة من إجازة'],['transfer','Transfer / promotion','نقل / ترقية'],['termination','End of contract','إنهاء تعاقد'],['other','Other','أخرى']];
const NOTE_TEAMS=[['OD','OD'],['Talent Acquisition','TA']];
const noteType=k=>(NOTE_TYPES.find(t=>t[0]===k)||NOTE_TYPES[7]);
const noteList=()=>list('notes').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
const openFor=(n,team)=>(n.to||[]).includes(team)&&!((n.done||{})[team]);
function editNote(preset={}){
  const emps=list('emps').sort((a,b)=>String(a.name).localeCompare(b.name));
  const def=preset.type||'resign';const to=t=>({maternity:['OD','Talent Acquisition'],resign:['OD','Talent Acquisition'],hired:['OD'],longleave:['OD','Talent Acquisition'],return:['OD'],transfer:['OD'],termination:['OD','Talent Acquisition']}[t]||['OD','Talent Acquisition']);
  const m=openModal({title:'Note to OD & TA',body:`<div class="grid g2">${fld('What happened',sel('type',NOTE_TYPES.map(t=>[t[0],`${t[1]} · ${t[2]}`]),def))}${fld('Employee',`<input name="emp" list="nel" value="${esc(preset.empName||'')}" placeholder="Name or code"><datalist id="nel">${emps.map(e=>`<option value="${esc(e.name)}">${esc(e.code)} · ${esc(e.title)}</option>`).join('')}</datalist>`)}${fld('From',inp('from',preset.from||todayISO(),'date'))}${fld('Until (if known)',inp('until',preset.until||'','date'))}</div>
   <div style="margin-top:12px">${fld('Comment',`<textarea name="text" rows="3" placeholder="e.g. Maternity leave 3 months — her tasks go to …, please plan a temporary replacement">${esc(preset.text||'')}</textarea>`)}</div>
   <div class="row" style="margin-top:12px;gap:16px"><b class="small">Send to</b>${NOTE_TEAMS.map(([k,l])=>`<label class="ck"><input type="checkbox" name="to_${k}" ${to(def).includes(k)?'checked':''}> ${l}</label>`).join('')}</div>`,
   foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('send')}Send</button>`});
  $('[name=type]',m).onchange=e=>{const t=to(e.target.value);NOTE_TEAMS.forEach(([k])=>$(`[name="to_${k}"]`,m).checked=t.includes(k))};
  $('#ok',m).onclick=async()=>{const f=formData(m);const e=emps.find(x=>norm(x.name)===norm(f.emp)||String(x.code).toLowerCase()===String(f.emp).toLowerCase());
    const toT=NOTE_TEAMS.map(t=>t[0]).filter(k=>f['to_'+k]);if(!f.emp&&!f.text){toast('Choose the employee or write the comment');return}if(!toT.length){toast('Choose OD, TA or both');return}
    const id='nt-'+Date.now().toString(36);
    await put('notes',id,{type:f.type,empId:e?e._id:null,empName:e?e.name:f.emp,empCode:e?e.code:'',title:e?e.title:'',dept:e?e.dept:'',branch:e?e.branch:'',from:f.from,until:f.until,text:f.text,to:toT,done:{},replies:[],by:(BE.profile&&BE.profile.name)||S.me.name||'Personnel',createdAt:Date.now()});
    log(`Note to ${toT.map(x=>x==='Talent Acquisition'?'TA':x).join(' & ')}: ${noteType(f.type)[1]} — ${e?e.name:f.emp}`);closeModal(m);toast('Note sent to '+toT.map(x=>x==='Talent Acquisition'?'TA':x).join(' & '))};
}
function noteCard(n,team){
  const t=noteType(n.type);const col={maternity:'gold',resign:'crit',termination:'crit',hired:'good',return:'good',longleave:'warn',transfer:'teal'}[n.type]||'';
  const done=team?((n.done||{})[team]):null;
  return `<div class="ncard ${done?'nd':''}" data-n="${esc(n._id)}"><div class="row" style="align-items:flex-start"><div style="flex:1">${chip(t[1],col)} <b class="nm">${esc(n.empName||'—')}</b><span class="muted small"> ${esc([n.empCode,n.title,n.branch].filter(Boolean).join(' · '))}</span>
    <div class="small" style="margin-top:4px">${n.from?fd(n.from):''}${n.until?' → '+fd(n.until):''}${n.text?` — ${esc(n.text)}`:''}</div>
    <div class="muted small">From ${esc(n.by||'Personnel')} · ${fdt(n.createdAt)} · to ${esc((n.to||[]).map(x=>x==='Talent Acquisition'?'TA':x).join(' & '))}${Object.keys(n.done||{}).length?' · '+Object.entries(n.done).map(([k,v])=>`${k==='Talent Acquisition'?'TA':k} ✓ ${esc(v.by||'')}`).join(' · '):''}</div>
    ${(n.replies||[]).map(r=>`<div class="nrep"><b>${esc(r.team==='Talent Acquisition'?'TA':r.team||'')} · ${esc(r.by||'')}</b> ${esc(r.text)} <span class="muted small">${fdt(r.at)}</span></div>`).join('')}</div>
    <div class="row" style="gap:6px;flex:none">${team&&!done&&team==='Talent Acquisition'&&['resign','maternity','longleave','termination'].includes(n.type)?`<button class="btn sm gold" data-vac>${ic('plus')}Replacement job</button>`:''}${team?`<button class="btn sm" data-rep>Reply</button>${done?'':`<button class="btn sm pri" data-ok>${ic('check')}Done</button>`}`:`<button class="btn sm" data-del>${ic('trash')}</button>`}</div></div></div>`;
}
function bindNotes(w,team){
  $$('[data-n]',w).forEach(c=>{const id=c.dataset.n;const n=()=>S.notes.get(id);const me=(BE.profile&&BE.profile.name)||S.me.name||'';
    const ok=$('[data-ok]',c);if(ok)ok.onclick=async()=>{await put('notes',id,{...n(),done:{...(n().done||{}),[team]:{by:me,at:Date.now()}}});toast('Marked done')};
    const rp=$('[data-rep]',c);if(rp)rp.onclick=()=>{const m=openModal({title:'Reply to Personnel',body:fld('Reply',`<textarea name="t" rows="3"></textarea>`),foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Send</button>`});$('#ok',m).onclick=async()=>{const t=$('[name=t]',m).value.trim();if(!t)return;await put('notes',id,{...n(),replies:[...(n().replies||[]),{team,by:me,text:t,at:Date.now()}]});closeModal(m)}};
    const vb=$('[data-vac]',c);if(vb)vb.onclick=()=>{const x=n();editVac(null,{position:x.title||'',dept:x.dept||'',country:/niger/i.test(x.branch)?'Niger':/burkina/i.test(x.branch)?'Burkina':/mali/i.test(x.branch)?'Mali':'Egypt',headcount:1,hiringType:'Replacement',status:'Open',justification:`${noteType(x.type)[1]}: ${x.empName}${x.until?' until '+x.until:''}`,source:'Personnel note'})};
    const dl=$('[data-del]',c);if(dl)dl.onclick=async()=>{if(!await confirmBox('Delete note','Delete this note?','Delete',true))return;await del('notes',id)}});
}
function notesPanel(team){const ns=noteList().filter(n=>openFor(n,team));if(!ns.length)return '';
  return `<div class="card pad npanel" style="margin-bottom:14px"><h3 style="margin:0 0 8px">Notes from Personnel <span class="cnt" style="background:var(--red);color:#fff;border-radius:20px;font-size:11px;padding:0 7px">${ns.length}</span></h3>${ns.map(n=>noteCard(n,team)).join('')}</div>`}
/* Personnel tab */
if(!PE_EXTRA.some(x=>x[0]==='notes'))PE_EXTRA.splice(1,0,['notes','Notes to OD & TA',()=>peNotes]);
function peNotes(w){const ns=noteList();
  w.innerHTML=`<div class="row" style="margin-bottom:12px"><span class="muted small" style="flex:1">Tell OD and Talent Acquisition what changed — maternity leave, resignation, new hire, transfer. They see it on their screens and in their to-do list, and they mark it done or reply here.</span><button class="btn pri" id="nn">${ic('plus')}New note</button></div>
  ${ns.length?ns.map(n=>noteCard(n,null)).join(''):`<div class="card pad empty"><b>No notes yet</b>Press “New note”.</div>`}`;
  $('#nn',w).onclick=()=>editNote();bindNotes(w,null);}
/* show on OD and Recruitment */
{const _od=vOD;vOD=function(v,sub){_od(v,sub);const h=notesPanel('OD');if(h){const t=$('.tabs',v);t.insertAdjacentHTML('afterend',h);bindNotes(v,'OD')}}}
{const _rc=vRecruit;vRecruit=function(v,sub){_rc(v,sub);const h=notesPanel('Talent Acquisition');if(h){const t=$('.tabs',v);t.insertAdjacentHTML('afterend',h);bindNotes(v,'Talent Acquisition')}}}
/* employee report: send a note about this employee */
{const _pr=peReport;peReport=function(w){_pr(w);if(!ER.id)return;const e=S.emps.get(ER.id);const b=$('#erx',w);if(b&&!$('#ernote',w)){b.insertAdjacentHTML('afterend',`<button class="btn" id="ernote">${ic('send')}Note to OD & TA</button>`);$('#ernote',w).onclick=()=>editNote({empName:e.name})}}}
/* to-do for OD and TA */
{const _ti=todoItems;todoItems=function(){const T=_ti();noteList().forEach(n=>(n.to||[]).forEach(team=>{if(!openFor(n,team))return;T.push({key:'note:'+n._id+team,role:team,pri:['resign','maternity','termination'].includes(n.type)?'high':'med',text:`Personnel: ${noteType(n.type)[1]} — ${n.empName||''}`,sub:n.text||`${n.title||''} ${n.from?'· '+fd(n.from):''}`,go:()=>{location.hash=team==='OD'?'od':'recruitment'}})}));return T}}
