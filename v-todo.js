/* ============ Daily to-do, alerts, functions, team roles ============ */
S.todo={date:todayISO(),done:[],mine:[]};
const parseAccess=r=>uniqKeep(String(r||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>x==='Head of HR'?'Admin':x));
function uniqKeep(a){return [...new Set(a)]}
function realAccess(){if(BE.mode!=='supabase'&&S.isOwner)return ['Admin'];const a=(S.roleMap||S.settings.roles||{})[S.me.id];if(a)return parseAccess(a);if(BE.mode==='supabase')return parseAccess(S.me.role);return S.me.id?['View all']:['Admin']}
function myAccess(){const r=realAccess();return r.includes('Admin')&&S.me.preview?parseAccess(S.me.preview):r}
function isAdminReal(){return realAccess().includes('Admin')}
function isAdminMe(){return myAccess().includes('Admin')}
function seesAll(){const a=myAccess();return a.includes('Admin')||a.includes('View all')}
function viewOnlyMe(){const a=myAccess();return !a.includes('Admin')&&a.every(x=>x==='View all')}
function myRole(){const a=myAccess();return a.includes('Admin')?'Admin':a.length?a.join(' · '):'No access'}
function roleLocked(){return true}
const forRole=r=>seesAll()||myAccess().includes(r);
const MOD_OF={recruitment:'Talent Acquisition',personnel:'Personnel',org:'Org Chart',od:'OD',performance:'Performance',ld:'L&D',payroll:'Payroll'};
const canSee=base=>!MOD_OF[base]||seesAll()||myAccess().includes(MOD_OF[base]);

/* every item: key (stable), role, pri: high|med|low, text, sub, due, go() */
function todoItems(){
  const T=[];const now=todayISO();const d=(a)=>a?daysBetween(now,a):null;
  const touched=x=>!!x.updatedAt; // only records worked on in the system, not old imports
  // Talent Acquisition
  list('cands').filter(c=>['Offer','Offer Accepted'].includes(c.status)&&!c.hire).forEach(c=>T.push({key:'offer:'+c._id,role:'Talent Acquisition',pri:'high',text:`Close the offer — ${c.name}`,sub:`${c.job}${c.status==='Offer Accepted'?' · accepted, press Hire':''}`,go:()=>openCand(c._id)}));
  list('cands').filter(c=>ACTIVE_ST.includes(c.status)).forEach(c=>(c.stages||[]).forEach((s,i)=>{if(!s.result&&s.date&&s.date<=now)T.push({key:`stage:${c._id}:${i}`,role:'Talent Acquisition',pri:s.date<now?'high':'med',text:`${s.date<now?'Overdue':'Today'}: ${s.label} interview — ${c.name}`,sub:`${c.job}${s.interviewer?' · '+s.interviewer:''}`,due:s.date,go:()=>openCand(c._id)})}));
  list('cands').filter(c=>ACTIVE_ST.includes(c.status)&&touched(c)&&Date.now()-c.updatedAt>7*864e5).forEach(c=>T.push({key:'stale:'+c._id,role:'Talent Acquisition',pri:'low',text:`Follow up — ${c.name}`,sub:`No update for ${Math.round((Date.now()-c.updatedAt)/864e5)} days · ${c.job}`,go:()=>openCand(c._id)}));
  list('vacs').filter(v=>v.status==='Open'&&v.targetMonth&&v.targetMonth<now).forEach(v=>T.push({key:'vac:'+v._id,role:'Talent Acquisition',pri:'med',text:`Vacancy past its target — ${v.position}`,sub:`${v.country} · target ${fd(v.targetMonth)}`,go:()=>editVac(v._id)}));
  // Personnel
  list('cands').filter(c=>c.hire&&!c.hire.receivedAt).forEach(c=>{const dd=d(c.hire.joinDate);T.push({key:'recv:'+c._id,role:'Personnel',pri:dd!=null&&dd<=3?'high':'med',text:`Receive new hire — ${c.name}`,sub:`${c.hire.title} · joins ${fd(c.hire.joinDate)}`,due:c.hire.joinDate,go:()=>{location.hash='personnel'}})});
  const exp=activeEmps().filter(e=>e.contractEnd&&e.contractEnd<now);
  if(exp.length)T.push({key:'expired:'+exp.length,role:'Personnel',pri:'high',text:`${exp.length} contracts have expired — renew or close`,sub:'Contracts & probation',go:()=>{location.hash='personnel-alerts'}});
  activeEmps().filter(e=>e.contractEnd&&e.contractEnd>=now&&d(e.contractEnd)<=14).forEach(e=>T.push({key:'ctr:'+e._id+e.contractEnd,role:'Personnel',pri:'high',text:`Contract ends in ${d(e.contractEnd)} days — ${e.name}`,sub:`${e.title} · ${e.branch}`,due:e.contractEnd,go:()=>openEmp(e._id)}));
  activeEmps().filter(e=>e.probationEnd&&e.probationEnd>=now&&d(e.probationEnd)<=14).forEach(e=>T.push({key:'prob:'+e._id,role:'Personnel',pri:'med',text:`Probation ends in ${d(e.probationEnd)} days — ${e.name}`,sub:'Confirm or extend',due:e.probationEnd,go:()=>openEmp(e._id)}));
  // OD
  list('emps').filter(e=>e.od&&!e.od.completedAt&&e.status!=='Resigned').forEach(e=>{const age=Math.round((Date.now()-(e.od.since||Date.now()))/864e5);const pri=age>=7?'high':'med';
    if(!(e.jd&&e.jd.status==='done'))T.push({key:'jd:'+e._id,role:'OD',pri,text:`Hand over the JD — ${e.name}`,sub:`${e.title} · waiting ${age} days`,go:()=>{location.hash='od'}});
    if(!(e.kpis&&e.kpis.status==='done'))T.push({key:'kpi:'+e._id,role:'OD',pri,text:`Set KPIs — ${e.name}`,sub:`${e.title} · waiting ${age} days`,go:()=>{location.hash='od'}});
    if(!S.apprs.get(apprId(e._id,S.settings.cycle)))T.push({key:'form:'+e._id,role:'OD',pri,text:`Assign the appraisal form — ${e.name}`,sub:FORM_LABEL[e.formType||suggestForm(e.title)],go:()=>{location.hash='od'}});});
  // Payroll
  list('emps').forEach(e=>{if(e.payroll&&e.payroll.in==='pending')T.push({key:'pin:'+e._id,role:'Payroll',pri:'high',text:`Add to payroll — ${e.name}`,sub:`${e.code} · starts ${fd(e.hireDate)}`,go:()=>{location.hash='payroll'}});if(e.payroll&&e.payroll.out==='pending')T.push({key:'pout:'+e._id,role:'Payroll',pri:'high',text:`Remove from payroll — ${e.name}`,sub:`${e.code} · last day ${fd(e.resignDate)}`,go:()=>{location.hash='payroll'}})});
  // Performance
  const cyc=S.settings.cycle;const ap=list('apprs').filter(a=>a.cycle===cyc);
  ap.filter(a=>a.status==='Draft').forEach(a=>{const e=S.emps.get(a.empId);if(e)T.push({key:'draft:'+a._id,role:'Performance',pri:'med',text:`Finish appraisal — ${e.name}`,sub:`${cyc} · in draft`,go:()=>openAppraisal(a._id)})});
  const ns=ap.filter(a=>a.status==='Assigned').length;if(ns)T.push({key:'notstarted:'+ns,role:'Performance',pri:'low',text:`${ns} appraisals not started yet`,sub:cyc,go:()=>{location.hash='performance'}});
  // L&D
  list('apprs').filter(a=>a.status==='Completed'&&a.comments&&(a.comments.idp||a.comments.dev)&&!a.idpPlanned).forEach(a=>{const e=S.emps.get(a.empId);if(e)T.push({key:'idp:'+a._id,role:'L&D',pri:'med',text:`Plan development — ${e.name}`,sub:(a.comments.idp||a.comments.dev).slice(0,70),go:()=>{location.hash='ld-idp'}})});
  list('trains').filter(t=>t.status==='Planned'&&t.date&&d(t.date)!=null&&d(t.date)<=7).forEach(t=>T.push({key:'tr:'+t._id,role:'L&D',pri:d(t.date)<0?'high':'med',text:`${d(t.date)<0?'Overdue':'Coming up'}: ${t.title}`,sub:`${fd(t.date)} · ${(t.attendees||[]).length} attendees`,due:t.date,go:()=>editTraining(t._id)}));
  const rank={high:0,med:1,low:2};
  return T.filter(t=>forRole(t.role)).sort((a,b)=>rank[a.pri]-rank[b.pri]||String(a.due||'9').localeCompare(String(b.due||'9')));
}
function myAlerts(){return todoItems().filter(t=>t.pri==='high'&&!isDone(t.key))}
const isDone=k=>S.todo.date===todayISO()&&(S.todo.done||[]).includes(k);
async function saveTodo(){if(!S.me.id){toast('Sign in to keep your list');return}try{await S.db.doc(`data/users/${S.me.id}/todos`).set({date:S.todo.date,done:S.todo.done,mine:S.todo.mine})}catch(e){toast('Could not save your list')}}
async function toggleDone(k){if(S.todo.date!==todayISO()){S.todo.date=todayISO();S.todo.done=[]}S.todo.done=isDone(k)?S.todo.done.filter(x=>x!==k):[...S.todo.done,k];await saveTodo();scheduleRender()}

function todoHTML(items){
  const mine=(S.todo.mine||[]).filter(m=>!m.done||m.doneOn===todayISO());
  const all=[...mine.map(m=>({key:'mine:'+m.id,mine:m,role:'Mine',pri:m.due&&m.due<=todayISO()?'high':'med',text:m.text,sub:m.due?'Due '+fd(m.due):'Personal task',due:m.due})),...items];
  const open=all.filter(t=>t.mine?!t.mine.done:!isDone(t.key)).length;
  const dot={high:'var(--crit)',med:'var(--gold)',low:'var(--grey)'};
  return `<div class="row" style="margin-bottom:10px"><h3 style="margin:0">Today's to-do</h3>${chip(`${open} open`,open?'teal':'good')}<span class="sp"></span><button class="btn sm" id="addT">${ic('plus')}My task</button></div>
  ${all.length?`<div class="todo">${all.slice(0,40).map(t=>{const done=t.mine?t.mine.done:isDone(t.key);return `<div class="ti ${done?'done':''}" data-k="${esc(t.key)}"><input type="checkbox" ${done?'checked':''} aria-label="Done"><i class="dot" style="background:${dot[t.pri]}" title="${t.pri==='high'?'Urgent':t.pri==='med'?'Soon':'When possible'}"></i><button class="tt" type="button"><b>${esc(t.text)}</b><span>${esc(t.sub||'')}${myRole()==='Head of HR'&&t.role!=='Mine'?` · ${esc(t.role)}`:''}</span></button></div>`}).join('')}</div>${all.length>40?`<p class="muted small">+${all.length-40} more</p>`:''}`
  :`<div class="empty"><b>Nothing waiting for you today</b>New tasks appear here as work reaches your role.</div>`}`;
}
function bindTodo(box,items){
  const map=new Map(items.map(t=>[t.key,t]));
  $$('.ti',box).forEach(r=>{const k=r.dataset.k;
    $('input',r).onchange=async()=>{if(k.startsWith('mine:')){const id=k.slice(5);S.todo.mine=S.todo.mine.map(m=>m.id===id?{...m,done:!m.done,doneOn:todayISO()}:m);await saveTodo();scheduleRender()}else toggleDone(k)};
    $('.tt',r).onclick=()=>{const t=map.get(k);if(t&&t.go)t.go()}});
  $('#addT',box).onclick=()=>{const m=openModal({title:'Add a task for me',body:`<div class="grid g2">${fld('Task',inp('text',''))}${fld('Due',inp('due',todayISO(),'date'))}</div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Add</button>`});$('#ok',m).onclick=async()=>{const f=formData(m);if(!f.text)return;S.todo.mine=[...(S.todo.mine||[]),{id:Date.now().toString(36),text:f.text,due:f.due,done:false}];await saveTodo();closeModal(m);scheduleRender()}};
}

/* bell */
function bellHTML(){const n=myAlerts().length;return `<button class="btn bell" id="bell" aria-label="Alerts">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>'}${n?`<span class="bn">${n>99?'99+':n}</span>`:''}</button>`}
function openAlerts(){
  const a=myAlerts();
  const m=openModal({title:`Alerts · ${myRole()}`,body:a.length?`<div class="todo">${a.map(t=>`<div class="ti" data-k="${esc(t.key)}"><i class="dot" style="background:var(--crit)"></i><button class="tt" type="button"><b>${esc(t.text)}</b><span>${esc(t.sub||'')} · ${esc(t.role)}</span></button></div>`).join('')}</div>`:`<div class="empty"><b>No urgent alerts</b>You're on top of everything for your role.</div>`,foot:`<button class="btn" data-close>Close</button>`});
  const map=new Map(a.map(t=>[t.key,t]));$$('.tt',m).forEach(b=>b.onclick=()=>{const t=map.get(b.closest('.ti').dataset.k);closeModal(m);t.go()});
}

/* functions grid */
function functionsHTML(){
  const cnt=k=>todoItems().filter(t=>t.role===k&&!isDone(t.key)).length;
  const cyc=S.settings.cycle;const ap=list('apprs').filter(a=>a.cycle===cyc);const es=activeEmps();
  const vacSeats=list('org').filter(p=>p.group!=='Proposals & old').flatMap(p=>p.nodes).filter(n=>n.kind==='vacant').length;
  const F=[
    ['recruitment','ta','Recruitment',`${list('cands').filter(c=>ACTIVE_ST.includes(c.status)).length} candidates in process`,`${list('vacs').filter(v=>['Open','Planned'].includes(v.status)).length} vacancies`,cnt('Talent Acquisition')],
    ['personnel','per','Personnel',`${es.length} active employees`,`${list('cands').filter(c=>c.hire&&!c.hire.receivedAt).length} hand-overs waiting`,cnt('Personnel')],
    ['org','org','Org Chart',`${list('org').filter(p=>p.group!=='Proposals & old').length} charts`,`${vacSeats} vacant seats`,0],
    ['od','od','OD',`${pct(es.filter(e=>e.jd&&e.jd.status==='done').length,es.length)}% have a JD`,`${list('emps').filter(e=>e.od&&!e.od.completedAt&&e.status!=='Resigned').length} new joiners open`,cnt('OD')],
    ['performance','perf','Performance',`${pct(ap.filter(a=>a.status==='Completed').length,ap.length)}% of ${esc(cyc)} done`,`${ap.length} appraisals assigned`,cnt('Performance')],
    ['ld','ld','L&D',`${list('trains').length} trainings recorded`,`${list('apprs').filter(a=>a.status==='Completed'&&!a.idpPlanned&&a.comments&&(a.comments.idp||a.comments.dev)).length} plans to action`,cnt('L&D')],
    ['payroll','pay','Payroll changes',`${list('emps').filter(e=>e.payroll&&(e.payroll.in==='pending'||e.payroll.out==='pending')).length} changes to confirm`,'Joiners & leavers by month',cnt('Payroll')],
    ['files','doc','Files & imports',`${list('docs').length} files stored`,'Upload Excel or PDF',0],
    ['reports','rep','Reports',`${REPORTS.length} ready-made reports`,'PDF & Excel',0]];
  return `<div class="fgrid">${F.map(([h,i,t,a,b,n])=>`<a class="fcard" href="#${h}"><span class="fi">${ic(i)}</span><span class="ft"><b>${esc(t)}</b><span>${a}</span><span>${esc(b)}</span></span>${n?`<span class="fb">${n}</span>`:''}</a>`).join('')}</div>`;
}

/* team & roles (Head of HR / owner) */
async function teamDialog(){
  if(BE.mode==='supabase')return teamDialogSb();
  const roles={...(S.settings.roles||{})};
  const m=openModal({title:'Team & roles',body:`<p class="muted small" style="margin-top:0">Give each team member their role. Their to-do list and alerts follow it, and they can't change it themselves. Head of HR sees everything.</p><input id="ts" placeholder="Search a colleague by name"><div id="tr" style="margin-top:10px"></div><div id="tl" style="margin-top:14px"></div>`,foot:`<button class="btn" data-close>Close</button>`});
  const drawList=async()=>{const ids=Object.keys(roles);const ps=ids.length?await S.user.profiles(ids):{};$('#tl',m).innerHTML=ids.length?ids.map(id=>`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="nm" data-n="${esc(id)}"></span><span class="sp"></span><select data-r="${esc(id)}" style="width:auto;min-height:34px">${opt(ROLES,roles[id])}</select><button class="btn sm ghost" data-x="${esc(id)}" aria-label="Remove">×</button></div>`).join(''):'<span class="muted small">No one assigned yet.</span>';
    $$('[data-n]',m).forEach(s=>s.textContent=(ps[s.dataset.n]&&ps[s.dataset.n].name)||'Someone');
    $$('[data-r]',m).forEach(s=>s.onchange=async()=>{roles[s.dataset.r]=s.value;await saveSettings({roles});toast('Role saved')});
    $$('[data-x]',m).forEach(b=>b.onclick=async()=>{delete roles[b.dataset.x];await saveSettings({roles});drawList()})};
  const search=async q=>{const hits=S.user?await S.user.search(q):[];$('#tr',m).innerHTML=hits.filter(h=>!roles[h.id]).map(h=>`<div class="row" style="padding:5px 0"><span data-h="${esc(h.id)}"></span><span class="sp"></span><select style="width:auto;min-height:34px" data-s="${esc(h.id)}">${opt(ROLES,'Talent Acquisition')}</select><button class="btn sm pri" data-a="${esc(h.id)}">Add</button></div>`).join('')||(q?'<span class="muted small">No match</span>':'');
    hits.forEach(h=>{const s=$(`[data-h="${CSS.escape(h.id)}"]`,m);if(s)s.textContent=h.name});
    $$('[data-a]',m).forEach(b=>b.onclick=async()=>{roles[b.dataset.a]=$(`[data-s="${CSS.escape(b.dataset.a)}"]`,m).value;await saveSettings({roles});$('#ts',m).value='';$('#tr',m).innerHTML='';drawList();toast('Added')})};
  $('#ts',m).oninput=e=>search(e.target.value);$('#ts',m).onfocus=e=>search(e.target.value);
  drawList();
}

function teamDialogSb(){
  const isAdmin=myRole()==='Head of HR';
  const m=openModal({title:'Team & roles',body:`<p class="muted small" style="margin-top:0">Team members create their account from the sign-in page with their work email. They appear here — give each one a role and they can open the system. ${isAdmin?'':'Only the Head of HR can change roles.'}</p><div id="tl"></div>`,foot:`<button class="btn" data-close>Close</button>`});
  const draw=()=>{const ps=[...BE.profiles.values()].sort((a,b)=>(!!a.role-!!b.role)||String(a.name||a.email).localeCompare(b.name||b.email));
    $('#tl',m).innerHTML=ps.map(p=>`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span style="flex:1"><b data-n></b><br><span class="muted small" data-e></span></span>${!p.role?chip('Waiting','gold'):''}<select data-r="${esc(p.id)}" style="width:auto;min-height:36px" ${isAdmin&&p.id!==BE.uid?'':'disabled'}><option value="">— no access —</option>${opt(ROLES,p.role)}</select></div>`).join('');
    $$('#tl .row',m).forEach((r,i)=>{$('[data-n]',r).textContent=ps[i].name||ps[i].email;$('[data-e]',r).textContent=ps[i].email||''});
    $$('[data-r]',m).forEach(s=>s.onchange=async()=>{if(await setRole(s.dataset.r,s.value)){toast('Role saved');draw()}})};
  draw();
}
