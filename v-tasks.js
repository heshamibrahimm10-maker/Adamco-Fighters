/* ============ Tasks & deadlines (with projects such as the Global Excellence Project) ============ */
const TK={proj:'',owner:'',st:'open',area:'',view:'list',q:''};
const TASK_ST=['Not started','In progress','Waiting','Done','Cancelled'];
const TASK_AREAS=['OD','Talent Acquisition','Personnel','Payroll','Performance','L&D','Org Chart','General'];
const taskList=()=>list('tasks');
function taskDue(t){
  if(['Done','Cancelled'].includes(t.status))return {k:'done',l:t.status,c:t.status==='Done'?'good':''};
  if(!t.deadline)return {k:'none',l:'No deadline',c:''};
  const d=daysBetween(todayISO(),t.deadline);
  if(d<0)return {k:'late',l:`Late ${-d} d`,c:'crit',d};
  if(d===0)return {k:'today',l:'Due today',c:'warn',d};
  if(d<=7)return {k:'week',l:`${d} d left`,c:'warn',d};
  return {k:'later',l:`${d} d left`,c:'teal',d};
}
function vTasks(v){
  const all=taskList();
  setTop('Tasks & deadlines','Everything the team has to finish, who owns it and when it is due',`<button class="btn" id="tx">${ic('dl')}Excel</button><button class="btn pri" id="tadd">${ic('plus')}Task</button>`);
  const projs=uniq(all.map(t=>t.project)),owners=uniq(all.map(t=>t.owner));
  const open=all.filter(t=>!['Done','Cancelled'].includes(t.status));
  const late=open.filter(t=>taskDue(t).k==='late'),wk=open.filter(t=>['today','week'].includes(taskDue(t).k)),done=all.filter(t=>t.status==='Done');
  v.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Open tasks</div><div class="v">${open.length}</div><div class="n">${all.length} tasks in total</div></div>
   <div class="kpi"><div class="l">Late</div><div class="v" style="color:${late.length?'var(--crit)':'inherit'}">${late.length}</div><div class="n">past the deadline</div></div>
   <div class="kpi"><div class="l">Due in 7 days</div><div class="v">${wk.length}</div><div class="n">this week</div></div>
   <div class="kpi"><div class="l">Done</div><div class="v">${pct(done.length,all.filter(t=>t.status!=='Cancelled').length)}%</div><div class="n">${done.length} finished</div></div></div>
   <div class="filters"><input class="search" id="tq" placeholder="Search task" value="${esc(TK.q)}"><select id="tp"><option value="">All projects</option>${opt(projs,TK.proj)}</select><select id="to"><option value="">All owners</option>${opt(owners,TK.owner)}</select><select id="ta"><option value="">All areas</option>${opt(TASK_AREAS,TK.area)}</select><select id="ts">${opt([['open','Open'],['late','Late'],['week','Due in 7 days'],['done','Done'],['all','All']],TK.st)}</select><span style="flex:1"></span><div class="seg"><button data-vw="list" class="${TK.view==='list'?'on':''}">List</button><button data-vw="time" class="${TK.view==='time'?'on':''}">Timeline</button></div></div><div id="tkw"></div>`;
  const draw=()=>{const q=norm(TK.q);
    const rs=all.filter(t=>(!TK.proj||t.project===TK.proj)&&(!TK.owner||t.owner===TK.owner)&&(!TK.area||t.area===TK.area)&&(!q||norm(t.title+' '+(t.notes||'')+' '+(t.project||'')).includes(q))&&(TK.st==='all'||(TK.st==='done'?t.status==='Done':TK.st==='late'?taskDue(t).k==='late':TK.st==='week'?['today','week'].includes(taskDue(t).k):!['Done','Cancelled'].includes(t.status))));
    const w=$('#tkw',v);
    if(TK.view==='time'){w.innerHTML=taskTimeline(rs);bindTaskRows(w);return}
    // group: parent tasks with their steps
    const byId=new Map(all.map(t=>[t._id,t]));const shown=new Set(rs.map(t=>t._id));
    const groups=new Map;rs.forEach(t=>{const g=t.project||'Other tasks';if(!groups.has(g))groups.set(g,[]);groups.get(g).push(t)});
    const sortT=(a,b)=>(a.order??1e9)-(b.order??1e9)||String(a.deadline||'9').localeCompare(String(b.deadline||'9'));
    w.innerHTML=[...groups].map(([g,ts])=>{
      const tops=ts.filter(t=>!t.parent||!shown.has(t.parent));tops.sort(sortT);
      const gAll=all.filter(t=>(t.project||'Other tasks')===g&&t.status!=='Cancelled');const gDone=gAll.filter(t=>t.status==='Done').length;
      return `<div class="card" style="margin-bottom:14px"><div class="pad" style="padding:14px 18px 6px"><div class="row"><h3 style="margin:0">${esc(g)}</h3><span class="sp"></span><span class="muted small">${gDone} of ${gAll.length} done</span><div class="pbar" style="width:140px"><i style="width:${pct(gDone,gAll.length)}%"></i></div></div></div>
      <div class="tbl-wrap"><table class="stack"><thead><tr><th style="width:34px"></th><th>Task</th><th>Owner</th><th>Area</th><th>Start</th><th>Deadline</th><th>Status</th><th></th></tr></thead><tbody>
      ${tops.map(t=>{const kids=ts.filter(k=>k.parent===t._id).sort(sortT);return taskRow(t,false)+kids.map(k=>taskRow(k,true)).join('')}).join('')}</tbody></table></div></div>`}).join('')||`<div class="card pad empty"><b>No tasks here</b>Add a task, or change the filters.</div>`;
    bindTaskRows(w);
  };
  let tt;$('#tq',v).oninput=e=>{clearTimeout(tt);tt=setTimeout(()=>{TK.q=e.target.value;draw()},200)};
  $('#tp',v).onchange=e=>{TK.proj=e.target.value;draw()};$('#to',v).onchange=e=>{TK.owner=e.target.value;draw()};$('#ta',v).onchange=e=>{TK.area=e.target.value;draw()};$('#ts',v).onchange=e=>{TK.st=e.target.value;draw()};
  $$('[data-vw]',v).forEach(b=>b.onclick=()=>{TK.view=b.dataset.vw;$$('[data-vw]',v).forEach(x=>x.classList.toggle('on',x===b));draw()});
  $('#tadd').onclick=()=>editTask();
  $('#tx').onclick=()=>downloadXLSX(`Tasks and deadlines ${todayISO()}.xlsx`,[{name:'Tasks',rows:all.sort((a,b)=>String(a.project||'').localeCompare(b.project||'')||(a.order??1e9)-(b.order??1e9)).map(t=>({Project:t.project||'',Task:(t.parent?'   • ':'')+t.title,Owner:t.owner||'',Area:t.area||'',Priority:t.pri||'',Start:t.start||'',Deadline:t.deadline||'',Status:t.status||'','Due status':taskDue(t).l,Notes:t.notes||''}))}]);
  v._refresh=draw;draw();
}
function taskRow(t,kid){
  const d=taskDue(t);
  return `<tr data-tk="${esc(t._id)}" class="click"><td><input type="checkbox" data-done ${t.status==='Done'?'checked':''} aria-label="Done" style="width:18px;height:18px"></td><td><span class="nm" style="${kid?'font-weight:400;padding-inline-start:18px':''};${t.status==='Done'?'text-decoration:line-through;color:var(--muted)':''}">${kid?'• ':''}${esc(t.title)}</span>${t.notes&&!kid?`<div class="muted small">${esc(t.notes)}</div>`:''}</td><td>${esc(t.owner||'—')}</td><td>${esc(t.area||'')}</td><td>${t.start?fd(t.start):'—'}</td><td>${t.deadline?fd(t.deadline):'—'}</td><td>${chip(d.l,d.c)}</td><td style="text-align:end"><button class="btn sm" data-ed>${ic('edit')}</button></td></tr>`;
}
function bindTaskRows(w){
  $$('[data-tk]',w).forEach(r=>{const id=r.dataset.tk;
    const cb=$('[data-done]',r);if(cb){cb.onclick=e=>e.stopPropagation();cb.onchange=async()=>{const t=S.tasks.get(id);await patch('tasks',id,{status:cb.checked?'Done':'In progress',doneAt:cb.checked?todayISO():null});if(cb.checked)log(`Task done: ${t.title}`)}}
    r.onclick=e=>{if(e.target.closest('input'))return;editTask(id)}});
}
function taskTimeline(rs){
  const dated=rs.filter(t=>t.deadline);if(!dated.length)return `<div class="card pad empty"><b>No dated tasks</b>Tasks with a deadline show on the timeline.</div>`;
  const st=t=>t.start||t.deadline;
  const min=dated.map(st).sort()[0],max=dated.map(t=>t.deadline).sort().slice(-1)[0];
  const a=pd(min),b=pd(max);const m0=new Date(a.getFullYear(),a.getMonth(),1),m1=new Date(b.getFullYear(),b.getMonth()+1,1);const span=(m1-m0)||1;
  const months=[];for(let d=new Date(m0);d<m1;d.setMonth(d.getMonth()+1))months.push(new Date(d));
  const x=s=>((pd(s)-m0)/span*100);const today=todayISO();
  const rows=dated.sort((p,q)=>st(p).localeCompare(st(q)));
  return `<div class="card pad"><div class="tl"><div class="tlh"><span></span><div class="tlm">${months.map(m=>`<span style="width:${100/months.length}%">${MON[m.getMonth()]} ${String(m.getFullYear()).slice(2)}</span>`).join('')}</div></div>
   ${rows.map(t=>{const d=taskDue(t);const l=x(st(t)),r=Math.max(x(t.deadline)+0.8,l+0.8);return `<div class="tlr click" data-tk="${esc(t._id)}"><span class="tln" title="${esc(t.title)}">${t.parent?'• ':''}${esc(t.title)}</span><div class="tlb" style="background-size:calc(100% / ${months.length}) 100%">${today>=min&&today<=max?`<i class="now" style="left:${x(today)}%"></i>`:''}<b class="${d.k}" style="left:${l}%;width:${r-l}%" data-tip="${esc(t.title)} · ${t.start?fd(t.start)+' → ':''}${fd(t.deadline)} · ${esc(t.status||'')}"></b></div></div>`}).join('')}</div>
   <div class="legend" style="margin-top:10px"><span><i class="dot" style="background:var(--good)"></i>Done</span><span><i class="dot" style="background:var(--teal)"></i>Open</span><span><i class="dot" style="background:var(--gold)"></i>Due this week</span><span><i class="dot" style="background:var(--crit)"></i>Late</span></div></div>`;
}
function editTask(id,preset={}){
  const t=id?S.tasks.get(id):{status:'Not started',pri:'Medium',area:'OD',owner:(BE.profile&&BE.profile.name)||'',...preset};
  const parents=taskList().filter(x=>!x.parent&&x._id!==id);
  const people=uniq([...taskList().map(x=>x.owner),...(BE.profiles?[...BE.profiles.values()].map(p=>p.name):[]),'Hesham','Sara Maher','Rodaina Yasser','Mira Anwar','Lougine Tarek','Alaa Abdelaziz','Mohamed Samir']);
  const m=openModal({title:id?'Edit task':'New task',body:`<div class="grid g2">${fld('Task',inp('title',t.title,'text','required'),'span2')}${fld('Project',`<input name="project" list="tkp" value="${esc(t.project||'')}"><datalist id="tkp">${uniq(taskList().map(x=>x.project)).map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`)}${fld('Part of',`<select name="parent"><option value="">— main task —</option>${opt(parents.map(p=>[p._id,p.title]),t.parent)}</select>`)}${fld('Owner',`<input name="owner" list="tko" value="${esc(t.owner||'')}"><datalist id="tko">${people.map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`)}${fld('Area',sel('area',TASK_AREAS,t.area))}${fld('Start',inp('start',t.start,'date'))}${fld('Deadline',inp('deadline',t.deadline,'date'))}${fld('Priority',sel('pri',['High','Medium','Low'],t.pri))}${fld('Status',sel('status',TASK_ST,t.status))}</div><div style="margin-top:12px">${fld('Notes',`<textarea name="notes">${esc(t.notes||'')}</textarea>`)}</div>`,
    foot:`${id?`<button class="btn red" id="tdel" style="margin-inline-end:auto">${ic('trash')}Delete</button>`:''}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.title){toast('Write the task');return}const p=f.parent&&S.tasks.get(f.parent);if(p&&!f.project)f.project=p.project||'';
    await put('tasks',id||null,{...(id?t:{}),...f,order:t.order??(p?(p.order||0)+50:Date.now()/1e6)});closeModal(m);toast('Task saved')};
  const dl=$('#tdel',m);if(dl)dl.onclick=async()=>{if(!await confirmBox('Delete task',`Delete <b>${esc(t.title)}</b>?`,'Delete',true))return;await del('tasks',id);closeModal(m);toast('Task deleted')};
}

/* ---------- to-do & alerts: deadlines, new hiring requests, self-service requests ---------- */
MOD_OF.surveys='OD';
{const _ti=todoItems;todoItems=function(){const T=_ti();const me=norm((BE.profile&&BE.profile.name)||S.me.name||'');const now=todayISO();
  taskList().filter(t=>!['Done','Cancelled'].includes(t.status)&&t.deadline).forEach(t=>{const d=daysBetween(now,t.deadline);if(d>3)return;const mine=me&&nameMatch(t.owner||'',me);const role=t.area&&MODULES.includes(t.area)?t.area:'OD';
    if(!mine&&!forRole(role))return;T.push({key:'task:'+t._id+t.deadline,role,pri:d<0?'high':'med',text:`${d<0?'Late':d===0?'Due today':'Due in '+d+' d'}: ${t.title}`,sub:`${t.project||'Task'}${t.owner?' · '+t.owner:''}`,due:t.deadline,go:()=>{location.hash='tasks';setTimeout(()=>editTask(t._id),200)}})});
  (S.subs||[]).filter(s=>s.form==='hiring-request'&&s.status==='new').forEach(s=>T.push({key:'hreq:'+s.id,role:'Talent Acquisition',pri:'high',text:`New hiring request — ${(s.data||{}).jobTitle||''}`,sub:`${(s.data||{}).department||''} · add it to the manpower plan`,go:()=>{location.hash='recruitment-manpower'}}));
  (S.subs||[]).filter(s=>s.form==='ess'&&s.status==='new').forEach(s=>T.push({key:'ess:'+s.id,role:'Personnel',pri:'med',text:`Self-service request — ${(s.data||{}).name||''}`,sub:FORMS.DEFS.ess.summary(s.data||{}),go:()=>{location.hash='personnel-requests'}}));
  return T}}
