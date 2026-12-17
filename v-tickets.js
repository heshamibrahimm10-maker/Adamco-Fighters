/* ============ MAP: Hire → Personnel on every row · Ticket booking (Personnel) ============ */
const _taMapBase=taMap;
taMap=function(w){
  _taMapBase(w);
  $$('tr[data-id]',w).forEach(r=>{const c=S.cands.get(r.dataset.id);const cell=$('td.cn',r);if(!c||!cell)return;
    const ceo=_cellOfBase(c,'CEO');const ready=(ceo&&ceo.result==='Accepted')||['Offer','Offer Accepted'].includes(c.status);
    if(c.hire)cell.insertAdjacentHTML('beforeend',`<div style="margin-top:3px">${chip(c.hire.receivedAt?'Joined Personnel':'Sent to Personnel','good')}</div>`);
    else if(!['Rejected','Withdrawn'].includes(c.status)){cell.insertAdjacentHTML('beforeend',ready?`<div style="margin-top:4px"><button class="btn sm pri" data-hire style="min-height:26px;padding:2px 10px;font-size:11.5px">${ic('send','width="12" height="12"')}Hire → Personnel</button></div>`:`<div><a href="#" data-hire class="small" style="color:var(--mut,#8a94a0);font-size:11px">Hire →</a></div>`);
      $('[data-hire]',cell).onclick=e=>{e.preventDefault();e.stopPropagation();hireDialog(c._id)}}
  });
};

/* ---------------- Ticket booking ---------------- */
const TK_TYPES=['Annual leave','Joining','Business trip','Final exit','Visa / residence','Medical','Family visit'];
const TK_ST=['Requested','Approved','Booked','Travelled','Cancelled'];
const TK_CITY={Egypt:'Cairo (CAI)',Niger:'Niamey (NIM)',Burkina:'Ouagadougou (OUA)',Mali:'Bamako (BKO)'};
const tkBranch=b=>/niger|النيجر/i.test(b)?'Niger':/burkina|بوركينا/i.test(b)?'Burkina':/mali|مالي/i.test(b)?'Mali':'Egypt';
const tkChip=s=>chip(s,{Requested:'gold',Approved:'teal',Booked:'good',Travelled:'',Cancelled:'crit'}[s]||'');
function lastTrip(name){const T=S.travel.get('main');if(!T)return null;const h=T.history.find(x=>nameMatch(x.name,name));const t=[...(h?h.trips:[]),...T.tickets.filter(x=>nameMatch(x.name,name)).map(x=>[x.departure,x.return])].filter(x=>x[0]).sort((a,b)=>String(b[0]).localeCompare(String(a[0])));
  const own=list('tickets').filter(x=>nameMatch(x.name,name)&&['Booked','Travelled'].includes(x.status)).map(x=>[x.departure,x.returnDate]);
  return [...own,...t].sort((a,b)=>String(b[0]).localeCompare(String(a[0])))[0]||null}

function editTicket(t){
  const isNew=!t;t=t||{status:'Requested',type:'Annual leave',trip:'Return',requestedAt:Date.now(),requestedBy:S.me.name||S.me.role||''};
  const emps=list('emps').filter(e=>e.status!=='Resigned').sort((a,b)=>String(a.name).localeCompare(b.name));
  const m=openModal({title:isNew?'Book a ticket':`Ticket · ${t.name}`,wide:true,body:`<div class="grid g3">
    ${fld('Employee',`<input name="name" list="tke" value="${esc(t.name||'')}" placeholder="Type a name or code" required><datalist id="tke">${emps.map(e=>`<option value="${esc(e.name)}">${esc(e.code||'')} · ${esc(e.branch||'')}</option>`).join('')}</datalist>`)}${fld('Code',inp('code',t.code))}${fld('Branch',inp('branch',t.branch))}
    ${fld('Job title',inp('title',t.title))}${fld('Reason',sel('type',TK_TYPES,t.type))}${fld('Trip',sel('trip',['Return','One way'],t.trip))}
    ${fld('From',inp('from',t.from))}${fld('To',inp('to',t.to))}${fld('Status',sel('status',TK_ST,t.status))}
    ${fld('Departure date',inp('departure',t.departure,'date'))}${fld('Return date',inp('returnDate',t.returnDate,'date'))}${fld('Leave days',inp('leaveDays',t.leaveDays,'number','min="0"'))}</div>
    <div id="tkInfo" class="banner" style="margin:12px 0;display:none"></div>
    <h3 style="font-size:14px;margin:16px 0 8px">Booking</h3><div class="grid g4">${fld('Airline',inp('airline',t.airline))}${fld('Flight no.',inp('flight',t.flight))}${fld('Class',sel('cls',['Economy','Premium economy','Business'],t.cls||'Economy'))}${fld('PNR / booking ref.',inp('pnr',t.pnr))}
    ${fld('Travel agent',inp('agent',t.agent))}${fld('Cost',inp('cost',t.cost,'number','min="0"'))}${fld('Currency',sel('cur',['EGP','USD','EUR','XOF'],t.cur||'USD'))}${fld('Paid by',sel('paidBy',['Company','Employee','Shared'],t.paidBy||'Company'))}</div>
    <div class="grid g2" style="margin-top:12px">${fld('Approved by',inp('approvedBy',t.approvedBy))}${fld('Notes',inp('notes',t.notes))}</div>
    ${t._id?`<div style="margin-top:12px" class="row"><b class="small">Ticket file</b>${(t.files||[]).map(f=>`<a href="#" data-asset="${esc(f.assetId)}" class="small">${ic('pdf','width="14" height="14" style="vertical-align:-2px"')} ${esc(f.name)}</a>`).join(' ')||'<span class="muted small">none yet</span>'}<button class="btn sm" id="tkUp">${ic('up')}Upload e-ticket</button></div>`:''}`,
    foot:`${isNew?'':`<button class="btn ghost" id="rm" style="margin-inline-end:auto">${ic('trash')}Delete</button>`}<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">${ic('check')}${isNew?'Send request':'Save'}</button>`});
  const info=()=>{const n=$('[name=name]',m).value;const e=emps.find(x=>norm(x.name)===norm(n)||String(x.code)===n.trim());const box=$('#tkInfo',m);
    if(e){const set=(k,v)=>{const el=$(`[name=${k}]`,m);if(el&&!el.value&&v)el.value=v};if(String(e.code)===n.trim())$('[name=name]',m).value=e.name;set('code',e.code);set('branch',e.branch);set('title',e.title);
      const b=tkBranch(e.branch);if(b!=='Egypt'){set('from',TK_CITY[b]);set('to',TK_CITY.Egypt)}else{set('from',TK_CITY.Egypt)}
      const lv=leaveOf(e);const lt=lastTrip(e.name);
      box.style.display='block';box.innerHTML=`<b>${esc(e.name)}</b> · ${esc(e.branch||'')}${lv?` · leave balance <b>${lv.remaining}</b> days`:''}${lt?` · last trip ${fd(lt[0])}${lt[1]?' → '+fd(lt[1]):''}`:' · no trip on record'}${e.contractEnd?` · contract ends ${fd(e.contractEnd)}`:''}`}
    else box.style.display='none'};
  $('[name=name]',m).onchange=info;if(t.name)info();
  const dd=()=>{const a=pd($('[name=departure]',m).value),b=pd($('[name=returnDate]',m).value);const l=$('[name=leaveDays]',m);if(a&&b&&b>a&&!l.value)l.value=Math.round((b-a)/864e5)};$('[name=returnDate]',m).onchange=dd;
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.name){toast('Choose the employee');return}if(!f.departure){toast('Add the departure date');return}
    if(f.status==='Booked'&&!f.pnr&&!(t.files||[]).length)toast('Tip: add the PNR or upload the e-ticket');
    const body={...t,...f};delete body._id;Object.keys(body).forEach(k=>{if(body[k]===''||body[k]==null)delete body[k]});
    if(f.status!==t.status)body.history=[...(t.history||[]),{status:f.status,at:Date.now(),by:S.me.name||S.me.role||''}];
    const id=await put('tickets',t._id||null,body);closeModal(m);toast(isNew?'Ticket request sent':'Ticket saved');log(`Ticket ${isNew?'requested':f.status.toLowerCase()}: ${f.name} · ${f.from||''} → ${f.to||''} · ${fd(f.departure)}`)};
  const r=$('#rm',m);if(r)r.onclick=async()=>{if(await confirmBox('Delete ticket',`Delete the ticket of <b>${esc(t.name)}</b>?`,'Delete',true)){await del('tickets',t._id);closeModal(m)}};
  const up=$('#tkUp',m);if(up)up.onclick=()=>uploadDialog({kind:'ticket',id:t._id,label:`Ticket · ${t.name}`,tag:'E-ticket',onDone:async d=>{await patch('tickets',t._id,{files:[...(t.files||[]),{name:d.name,assetId:d.assetId}],status:t.status==='Approved'||t.status==='Requested'?'Booked':t.status});closeModal(m);toast('E-ticket attached')}});
}
async function quickTicket(t,status){await patch('tickets',t._id,{status,history:[...(t.history||[]),{status,at:Date.now(),by:S.me.name||S.me.role||''}],...(status==='Approved'?{approvedBy:t.approvedBy||S.me.name||S.me.role}:{})});toast(`Ticket ${status.toLowerCase()}`);log(`Ticket ${status.toLowerCase()}: ${t.name}`)}

const TKF={st:'open'};
peTravel=function(w){
  const T=S.travel.get('main')||{tickets:[],history:[]};const now=todayISO();const in14=(()=>{const d=new Date();d.setDate(d.getDate()+14);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`})();
  const tk=list('tickets').sort((a,b)=>String(a.departure).localeCompare(String(b.departure)));
  const shown=tk.filter(t=>TKF.st==='all'||(TKF.st==='open'?['Requested','Approved','Booked'].includes(t.status):t.status===TKF.st));
  const pend=tk.filter(t=>t.status==='Requested').length,toBook=tk.filter(t=>t.status==='Approved').length,soon=tk.filter(t=>t.status==='Booked'&&t.departure>=now&&t.departure<=in14).length;
  const away=[...tk.filter(t=>['Booked','Travelled'].includes(t.status)).map(t=>({d:t.departure,r:t.returnDate})),...T.tickets.map(t=>({d:t.departure,r:t.return}))].filter(x=>x.d&&x.d<=now&&(!x.r||x.r>=now)).length;
  const cost=tk.filter(t=>['Booked','Travelled'].includes(t.status)&&t.cost&&String(t.departure).startsWith(now.slice(0,4))).reduce((m,t)=>{m[t.cur||'USD']=(m[t.cur||'USD']||0)+(+t.cost);return m},{});
  w.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Waiting approval</div><div class="v">${pend}</div><div class="n">ticket requests</div></div><div class="kpi"><div class="l">Approved · to book</div><div class="v">${toBook}</div></div><div class="kpi"><div class="l">Flying in the next 14 days</div><div class="v">${soon}</div></div><div class="kpi"><div class="l">Away now</div><div class="v">${away}</div></div><div class="kpi"><div class="l">Ticket cost ${now.slice(0,4)}</div><div class="v" style="font-size:18px">${Object.entries(cost).map(([c,v])=>`${Math.round(v).toLocaleString()} ${c}`).join('<br>')||'—'}</div></div></div>
  <div class="filters"><select id="tkst">${opt([['open','Open (requested → booked)'],['all','All tickets'],...TK_ST.map(s=>[s,s])],TKF.st)}</select><span style="flex:1"></span><button class="btn" id="tkx">${ic('dl')}Excel</button><button class="btn pri" id="tkn">${ic('plus')}Book a ticket</button></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Reason</th><th>Route</th><th>Departure</th><th>Return</th><th>Booking</th><th>Status</th><th></th></tr></thead><tbody>
  ${shown.map(t=>`<tr class="click" data-id="${esc(t._id)}"><td><span class="nm">${esc(t.name)}</span><div class="muted small">${esc(t.code||'')} · ${esc(t.branch||'')}</div></td><td>${esc(t.type||'')}</td><td class="small">${esc(t.from||'—')} → ${esc(t.to||'—')}<div class="muted">${esc(t.trip||'')}</div></td><td style="white-space:nowrap">${fd(t.departure)}${t.status==='Booked'&&t.departure>=now&&t.departure<=in14?`<div>${chip('Soon','gold')}</div>`:''}</td><td>${t.returnDate?fd(t.returnDate):'—'}</td><td class="small">${esc([t.airline,t.flight].filter(Boolean).join(' '))}${t.pnr?`<div class="muted">PNR ${esc(t.pnr)}</div>`:''}${(t.files||[]).length?`<div>${ic('pdf','width="13" height="13" style="vertical-align:-2px"')} e-ticket</div>`:''}</td><td>${tkChip(t.status)}</td><td style="text-align:end;white-space:nowrap">${t.status==='Requested'?`<button class="btn sm pri" data-q="Approved">Approve</button>`:t.status==='Approved'?`<button class="btn sm pri" data-e>Book</button>`:t.status==='Booked'&&t.departure<=now?`<button class="btn sm" data-q="Travelled">Travelled</button>`:''}</td></tr>`).join('')||`<tr><td colspan="8"><div class="empty"><b>No tickets here</b>Press “Book a ticket” to request one.</div></td></tr>`}</tbody></table></div></div>
  <details class="card" style="margin-top:14px"><summary style="padding:14px 16px;cursor:pointer;font-weight:600">Tickets from the HR Master (${T.tickets.length}) · travel history (${T.history.length})</summary>
  <div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>Job</th><th>Departure</th><th>Return</th></tr></thead><tbody>${[...T.tickets].sort((a,b)=>String(b.departure).localeCompare(String(a.departure))).map(t=>`<tr><td class="nm">${esc(t.name)}<div class="muted small">${esc(t.code||'')}</div></td><td>${esc(t.branch)}</td><td>${esc(t.title)}</td><td>${fd(t.departure)}</td><td>${fd(t.return)}</td></tr>`).join('')}</tbody></table></div>
  <div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Contract end</th><th>Trips (out → back)</th><th>Notes</th></tr></thead><tbody>${T.history.map(h=>`<tr><td class="nm">${esc(h.name)}</td><td>${fd(h.contractEnd)}</td><td class="small">${h.trips.map(([a,b])=>`${fd(a)} → ${fd(b)}`).join('<br>')||'—'}</td><td class="small" dir="auto">${h.notes.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div></details>`;
  $('#tkst',w).onchange=e=>{TKF.st=e.target.value;peTravel(w)};$('#tkn',w).onclick=()=>editTicket();
  $('#tkx',w).onclick=()=>downloadXLSX('Tickets.xlsx',[{name:'Tickets',rows:tk.map(t=>({Employee:t.name,Code:t.code,Branch:t.branch,Job:t.title,Reason:t.type,Trip:t.trip,From:t.from,To:t.to,Departure:t.departure,Return:t.returnDate,'Leave days':t.leaveDays,Airline:t.airline,Flight:t.flight,Class:t.cls,PNR:t.pnr,Agent:t.agent,Cost:t.cost,Currency:t.cur,'Paid by':t.paidBy,Status:t.status,'Approved by':t.approvedBy,Notes:t.notes}))}]);
  $$('tr[data-id]',w).forEach(r=>{const t=S.tickets.get(r.dataset.id);r.onclick=e=>{if(e.target.closest('button'))return;editTicket(t)};
    const q=$('[data-q]',r);if(q)q.onclick=()=>quickTicket(t,q.dataset.q);const b=$('[data-e]',r);if(b)b.onclick=()=>editTicket({...t,status:'Booked'})});
};

/* to-do & alerts for Personnel */
const _todoItemsTk=todoItems;
todoItems=function(){const T=_todoItemsTk();const now=todayISO();const in3=(()=>{const d=new Date();d.setDate(d.getDate()+3);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`})();
  list('tickets').forEach(t=>{const go=()=>{location.hash='personnel-travel';setTimeout(()=>editTicket(S.tickets.get(t._id)),300)};
    if(t.status==='Requested')T.push({key:'tkreq:'+t._id,role:'Head of HR',pri:'med',text:`Approve ticket — ${t.name}`,sub:`${t.type||''} · ${fd(t.departure)}`,go});
    if(t.status==='Approved')T.push({key:'tkbook:'+t._id,role:'Personnel',pri:t.departure<=in3?'high':'med',text:`Book the ticket — ${t.name}`,sub:`${t.from||''} → ${t.to||''} · ${fd(t.departure)}`,due:t.departure,go});
    if(t.status==='Booked'&&t.departure>=now&&t.departure<=in3)T.push({key:'tkfly:'+t._id+':'+t.departure,role:'Personnel',pri:'low',text:`${t.name} flies ${t.departure===now?'today':fd(t.departure)}`,sub:`${t.airline||''} ${t.flight||''} · PNR ${t.pnr||'—'}`,go})});
  return T.filter(t=>forRole(t.role))};
