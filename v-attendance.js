/* ============ Attendance & employee self-service (its own place in the menu) ============ */
const AT={tab:'today',day:'',month:'',branch:'',q:'',rows:[],staff:[],loadedFor:''};
const AT_BRANCHES=['Egypt','Niger','Burkina','Mali'];
MOD_OF.attendance='Personnel';
const atSet=()=>({start:'09:00',end:'17:00',grace:15,sites:{},...(S.settings.attendance||{})});
const atLive=()=>BE.mode==='supabase'&&BE.sb;
const hmOf=s=>{const d=new Date(s);return `${pad(d.getHours())}:${pad(d.getMinutes())}`};
const minsOf=s=>{const d=new Date(s);return d.getHours()*60+d.getMinutes()};
const toMin=hm=>{const [h,m]=String(hm||'0:0').split(':').map(Number);return h*60+(m||0)};
function distM(a,b){const R=6371e3,r=x=>x*Math.PI/180;const dl=r(b.lat-a.lat),dg=r(b.lng-a.lng);const h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dg/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))}
const branchOf=e=>{const b=String(e&&e.branch||'');return /niger/i.test(b)?'Niger':/burkina/i.test(b)?'Burkina':/mali/i.test(b)?'Mali':'Egypt'};
async function atLoad(from,to){
  if(!atLive()){AT.rows=[];AT.staff=[];return}
  const key=from+'|'+to;if(AT.loadedFor===key&&Date.now()-AT.at<45000)return;
  const out=[];for(let i=0;;i+=1000){const {data,error}=await BE.sb.from('attendance').select('*').gte('at',new Date(from+'T00:00:00').toISOString()).lt('at',new Date(addDays(to,1)+'T00:00:00').toISOString()).order('at').range(i,i+999);if(error){toast('Attendance: '+error.message);break}out.push(...data);if(data.length<1000)break}
  const {data:st}=await BE.sb.from('staff').select('*');AT.rows=out;AT.staff=st||[];AT.loadedFor=key;AT.at=Date.now();
}
function vAttendance(v,sub){
  if(sub)AT.tab=sub;if(!['today','month','accounts','requests','settings'].includes(AT.tab))AT.tab='today';
  if(!AT.day)AT.day=todayISO();if(!AT.month)AT.month=todayISO().slice(0,7);
  const nReq=(S.subs||[]).filter(s=>s.form==='ess'&&s.status==='new').length;
  setTop('Attendance & self-service','Check-in / check-out from the employee app with the phone fingerprint, employee accounts and requests',`<button class="btn" id="atapp">${ic('send')}Employee app link</button>`);
  v.innerHTML=`${atLive()?'':`<div class="banner">Attendance works in the GitHub version of the system.</div>`}<div class="tabs">${[['today','Today'],['month','Monthly sheet'],['accounts','Employee accounts'],['requests','Requests'],['settings','Work hours & sites']].map(([k,l])=>`<button data-t="${k}" class="${AT.tab===k?'on':''}">${l}${k==='requests'&&nReq?`<span class="cnt">${nReq}</span>`:''}</button>`).join('')}</div><div id="atw"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>location.hash=b.dataset.t==='today'?'attendance':'attendance-'+b.dataset.t);
  $('#atapp').onclick=()=>{const link=publicBase()+'employee.html';const m=openModal({title:'Employee app',body:`<p class="muted small" style="margin-top:0">Send this link to every employee. They sign in with their <b>employee code</b> and the first password you set in “Employee accounts”, then choose their own password. They install it from the phone browser (Add to Home Screen).</p><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(link)}"><button class="btn" id="cp">Copy</button></div><p class="small"><a href="https://wa.me/?text=${encodeURIComponent('Adamco HR app — attendance, leaves and requests: '+link)}" target="_blank" rel="noopener">Send by WhatsApp</a></p>`,foot:'<button class="btn" data-close>Close</button>'});$('#cp',m).onclick=()=>copyText(link)};
  const w=$('#atw');
  if(AT.tab==='requests'){peRequests(w);return}
  ({today:atToday,month:atMonth,accounts:atAccounts,settings:atSettings})[AT.tab](w,v);
}
function atDayInfo(code,day,rows){
  const rs=rows.filter(r=>r.code===code&&tsISO(r.at)===day).sort((a,b)=>String(a.at).localeCompare(b.at));
  const i=rs.find(r=>r.kind==='in'),o=[...rs].reverse().find(r=>r.kind==='out');return {rs,i,o,mins:i&&o?Math.max(0,Math.round((new Date(o.at)-new Date(i.at))/6e4)):0}
}
function leaveCodeOn(e,day){const L=S.leaves.get('2026');if(!L||!day.startsWith('2026'))return '';const r=L.emps[e.code];if(!r||!r.days)return '';const idx=Math.round((pd(day)-pd('2026-01-01'))/864e5);const ch=r.days[idx];return ch&&ch!=='.'?L.codes[ch.charCodeAt(0)-48]:''}
async function atToday(w){
  w.innerHTML=`<div class="card pad muted">Loading…</div>`;await atLoad(AT.day,AT.day);
  const set=atSet();const emps=activeEmps().filter(e=>(!AT.branch||branchOf(e)===AT.branch)&&(!AT.q||norm(e.name+' '+e.code+' '+e.dept).includes(norm(AT.q))));
  const acc=new Set(AT.staff.map(s=>s.code));
  const list_=emps.map(e=>{const d=atDayInfo(e.code,AT.day,AT.rows);const b=branchOf(e);const bs=(set.sites||{})[b]||{};const st=toMin(bs.start||set.start),gr=+set.grace||0;
    const late=d.i?Math.max(0,minsOf(d.i.at)-st-gr):0;const site=bs.lat!=null&&bs.lng!=null?bs:null;
    const away=site&&d.i&&d.i.lat!=null?distM({lat:d.i.lat,lng:d.i.lng},site):null;const outside=away!=null&&away>(+site.radius||300);
    return {e,d,late,away,outside,leave:leaveCodeOn(e,AT.day),acc:acc.has(e.code)}});
  const ins=list_.filter(x=>x.d.i),lates=ins.filter(x=>x.late>0),missing=list_.filter(x=>!x.d.i&&x.acc&&!x.leave),unv=ins.filter(x=>x.d.rs.some(r=>!r.verified&&!r.by_hr)),outs=ins.filter(x=>x.outside);
  w.innerHTML=`<div class="filters"><input type="date" id="ad" value="${AT.day}" style="width:auto"><select id="ab"><option value="">All branches</option>${opt(AT_BRANCHES,AT.branch)}</select><input class="search" id="aq" placeholder="Search employee" value="${esc(AT.q)}"><span style="flex:1"></span><button class="btn" id="arf">↻</button><button class="btn" id="aadd">${ic('plus')}Manual entry</button><button class="btn" id="ax">${ic('dl')}Excel</button></div>
  <div class="kpis"><div class="kpi hero"><div class="l">Checked in</div><div class="v">${ins.length}</div><div class="n">of ${list_.filter(x=>x.acc).length} with an account</div></div><div class="kpi"><div class="l">Late</div><div class="v" style="color:${lates.length?'var(--crit)':'inherit'}">${lates.length}</div><div class="n">after ${esc(set.start)} + ${set.grace} min</div></div><div class="kpi"><div class="l">Not in yet</div><div class="v">${missing.length}</div><div class="n">not on leave</div></div><div class="kpi"><div class="l">Without fingerprint</div><div class="v" style="color:${unv.length?'var(--warn)':'inherit'}">${unv.length}</div><div class="n">${outs.length} outside the site</div></div></div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Employee</th><th>Branch</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Place</th></tr></thead><tbody>
  ${list_.sort((a,b)=>(a.d.i?0:1)-(b.d.i?0:1)||String(a.d.i&&a.d.i.at).localeCompare(b.d.i&&b.d.i.at)).map(x=>{const st=x.d.i?(x.late?chip(`Late ${x.late} min`,'crit'):chip('On time','good')):x.leave&&x.leave!=='ح'?chip(LV_NAME[x.leave]||x.leave,'gold'):x.acc?chip('Not in','warn'):chip('No account','');
    const vf=r=>r?`${hmOf(r.at)}${r.by_hr?' <span class="muted small">HR</span>':r.verified?' <span title="Phone fingerprint" style="color:var(--good)">✓</span>':' <span title="Without fingerprint" style="color:var(--warn)">!</span>'}`:'—';
    const pl=x.d.i&&x.d.i.lat!=null?`<a href="https://maps.google.com/?q=${x.d.i.lat},${x.d.i.lng}" target="_blank" rel="noopener">${x.away!=null?(x.outside?`<b style="color:var(--crit)">${x.away} m away</b>`:`${x.away} m`):'Map'}</a>`:(x.d.i?'<span class="muted small">no location</span>':'');
    return `<tr><td><span class="nm">${esc(x.e.name)}</span><div class="muted small">${esc(x.e.code)} · ${esc(x.e.title)}</div></td><td>${esc(branchOf(x.e))}</td><td>${vf(x.d.i)}</td><td>${vf(x.d.o)}</td><td>${x.d.mins?(x.d.mins/60).toFixed(1):'—'}</td><td>${st}</td><td>${pl}</td></tr>`}).join('')}</tbody></table></div></div>
  <p class="muted small">✓ checked with the phone fingerprint · ! without it (another phone, or the phone has no fingerprint) · HR = entered by HR. The time is the server's, the phone cannot change it.</p>`;
  $('#ad',w).onchange=e=>{AT.day=e.target.value;atToday(w)};$('#ab',w).onchange=e=>{AT.branch=e.target.value;atToday(w)};let t;$('#aq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{AT.q=e.target.value;atToday(w)},300)};
  $('#arf',w).onclick=()=>{AT.loadedFor='';atToday(w)};$('#aadd',w).onclick=()=>atManual(w);
  $('#ax',w).onclick=()=>downloadXLSX(`Attendance ${AT.day}.xlsx`,[{name:'Attendance',rows:list_.map(x=>({Code:x.e.code,Employee:x.e.name,Branch:branchOf(x.e),Department:x.e.dept,In:x.d.i?hmOf(x.d.i.at):'',Out:x.d.o?hmOf(x.d.o.at):'',Hours:x.d.mins?+(x.d.mins/60).toFixed(2):'','Late (min)':x.late||'',Fingerprint:x.d.i?(x.d.i.verified?'Yes':'No'):'','Distance from site (m)':x.away??'',Status:x.d.i?(x.late?'Late':'On time'):x.leave&&x.leave!=='ح'?(LV_NAME[x.leave]||x.leave):x.acc?'Not in':'No account'}))}]);
}
async function atMonth(w){
  const m=AT.month;const from=m+'-01';const last=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate();const to=m+'-'+pad(last);
  w.innerHTML=`<div class="card pad muted">Loading…</div>`;await atLoad(from,to);
  const set=atSet();const emps=activeEmps().filter(e=>(!AT.branch||branchOf(e)===AT.branch)&&(!AT.q||norm(e.name+' '+e.code).includes(norm(AT.q))));
  const days=Array.from({length:last},(_,i)=>m+'-'+pad(i+1));
  const sum=e=>{let d=0,l=0,mins=0;days.forEach(day=>{const x=atDayInfo(e.code,day,AT.rows);if(x.i){d++;const bs=(set.sites||{})[branchOf(e)]||{};if(minsOf(x.i.at)>toMin(bs.start||set.start)+(+set.grace||0))l++;mins+=x.mins}});return {d,l,h:Math.round(mins/6)/10}};
  w.innerHTML=`<div class="filters"><input type="month" id="am" value="${m}" style="width:auto"><select id="ab"><option value="">All branches</option>${opt(AT_BRANCHES,AT.branch)}</select><input class="search" id="aq" placeholder="Search employee" value="${esc(AT.q)}"><span style="flex:1"></span><button class="btn" id="ax">${ic('dl')}Excel</button></div>
  <div class="card"><div class="tbl-wrap"><table class="stack atm"><thead><tr><th>Employee</th><th>Days</th><th>Late</th><th>Hours</th>${days.map(d=>`<th>${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>
  ${emps.map(e=>{const s=sum(e);return `<tr><td><span class="nm">${esc(e.name)}</span><div class="muted small">${esc(e.code)}</div></td><td><b>${s.d}</b></td><td>${s.l||''}</td><td>${s.h||''}</td>${days.map(day=>{const x=atDayInfo(e.code,day,AT.rows);const lc=x.i?'':leaveCodeOn(e,day);return `<td class="atc ${x.i?(x.o?'f':'h'):lc&&lc!=='ح'?'lv':''}" title="${x.i?hmOf(x.i.at)+(x.o?' – '+hmOf(x.o.at):''):esc(LV_NAME[lc]||lc||'')}">${x.i?hmOf(x.i.at):lc&&lc!=='ح'?esc(lc):''}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div></div>`;
  $('#am',w).onchange=e=>{AT.month=e.target.value;atMonth(w)};$('#ab',w).onchange=e=>{AT.branch=e.target.value;atMonth(w)};let t;$('#aq',w).oninput=e=>{clearTimeout(t);t=setTimeout(()=>{AT.q=e.target.value;atMonth(w)},300)};
  $('#ax',w).onclick=()=>downloadXLSX(`Attendance ${m}.xlsx`,[{name:'Summary',rows:emps.map(e=>{const s=sum(e);return {Code:e.code,Employee:e.name,Branch:branchOf(e),Department:e.dept,'Days present':s.d,'Late days':s.l,Hours:s.h}})},{name:'Daily',rows:emps.flatMap(e=>days.map(day=>{const x=atDayInfo(e.code,day,AT.rows);return x.i||x.o?{Code:e.code,Employee:e.name,Date:day,In:x.i?hmOf(x.i.at):'',Out:x.o?hmOf(x.o.at):'',Hours:x.mins?+(x.mins/60).toFixed(2):'',Fingerprint:x.rs.every(r=>r.verified||r.by_hr)?'Yes':'No'}:null}).filter(Boolean))},{name:'All punches',rows:AT.rows.map(r=>({Code:r.code,Type:r.kind==='in'?'In':'Out',Time:new Date(r.at).toLocaleString('en-GB'),Fingerprint:r.verified?'Yes':'No','By HR':r.by_hr?'Yes':'',Latitude:r.lat??'',Longitude:r.lng??'',Note:r.note||''}))}]);
}
function atManual(w){
  const emps=activeEmps();
  const m=openModal({title:'Manual attendance entry',body:`<p class="muted small" style="margin-top:0">For a forgotten punch or a day off-site. It is marked as entered by HR.</p><div class="grid g2">${fld('Employee',`<input name="emp" list="aml" required><datalist id="aml">${emps.map(e=>`<option value="${esc(e.code)}">${esc(e.name)}</option>`).join('')}</datalist>`)}${fld('Type',sel('kind',[['in','In'],['out','Out']],'in'))}${fld('Date',inp('d',AT.day||todayISO(),'date'))}${fld('Time',inp('t','09:00','time'))}</div><div style="margin-top:10px">${fld('Note',inp('note',''))}</div>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  $('#ok',m).onclick=async()=>{const f=formData(m);const e=emps.find(x=>x.code===f.emp||norm(x.name)===norm(f.emp));if(!e){toast('Choose the employee');return}
    const {error}=await BE.sb.from('attendance').insert({code:e.code,kind:f.kind,at:new Date(f.d+'T'+f.t+':00').toISOString(),note:f.note||'Entered by HR'});if(error){toast(error.message);return}
    log(`Attendance entered by HR: ${e.name} ${f.kind} ${f.d} ${f.t}`);AT.loadedFor='';closeModal(m);atToday(w)};
}
async function atAccounts(w){
  w.innerHTML=`<div class="card pad muted">Loading…</div>`;await atLoad(todayISO(),todayISO());
  const byCode=new Map(AT.staff.map(s=>[s.code,s]));const emps=activeEmps();const noAcc=emps.filter(e=>e.code&&!byCode.has(e.code));const noCode=emps.filter(e=>!e.code);
  const priv=canPrivate();
  w.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Accounts</div><div class="v">${AT.staff.length}</div><div class="n">${emps.length} active employees</div></div><div class="kpi"><div class="l">Signed in at least once</div><div class="v">${AT.staff.filter(s=>s.last_login).length}</div></div><div class="kpi"><div class="l">Still on the first password</div><div class="v">${AT.staff.filter(s=>s.must_change).length}</div></div><div class="kpi"><div class="l">Phone registered</div><div class="v">${AT.staff.filter(s=>s.device).length}</div></div></div>
  <div class="card pad" style="margin-bottom:14px"><div class="row"><div style="flex:1;min-width:260px"><b>Username = employee code</b> (e.g. ${esc((emps[0]||{}).code||'NE-001')}). Every account starts with the first password you choose here; the employee must change it at the first sign-in. The first phone used for check-in becomes the employee's phone.</div>${priv?`<button class="btn pri" id="acr">${ic('plus')}Create accounts (${noAcc.length})</button>`:''}<button class="btn" id="axl">${ic('dl')}Usernames (Excel)</button></div>${noCode.length?`<p class="small" style="margin-bottom:0;color:var(--crit)">${noCode.length} employees have no code in the HR Master, so they cannot get an account: ${esc(noCode.map(e=>e.name).join(', '))}</p>`:''}</div>
  <div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Code</th><th>Employee</th><th>Branch</th><th>Last sign-in</th><th>Password</th><th>Phone</th>${priv?'<th></th>':''}</tr></thead><tbody>
  ${AT.staff.sort((a,b)=>String(a.code).localeCompare(b.code)).map(s=>`<tr><td><b>${esc(s.code)}</b></td><td>${esc(s.name||'')}</td><td>${esc(s.branch||'')}</td><td>${s.last_login?fdt(new Date(s.last_login).getTime()):'<span class="muted small">never</span>'}</td><td>${s.must_change?chip('First password','warn'):chip('Own password','good')}</td><td>${s.device?chip('Registered','teal'):'<span class="muted small">—</span>'}</td>${priv?`<td style="white-space:nowrap;text-align:end"><button class="btn sm" data-rp="${esc(s.code)}">Reset password</button>${s.device?` <button class="btn sm" data-rd="${esc(s.code)}">New phone</button>`:''}</td>`:''}</tr>`).join('')||'<tr><td colspan="7"><div class="empty"><b>No accounts yet</b>Press “Create accounts”.</div></td></tr>'}</tbody></table></div></div>`;
  const cr=$('#acr',w);if(cr)cr.onclick=()=>{const m=openModal({title:'Create employee accounts',body:`<p class="muted small" style="margin-top:0">Creates an account for ${noAcc.length} active employees. Type the first password they all use once (at least 6 characters) — each one changes it at the first sign-in.</p>${fld('First password',`<input name="pw" type="password" autocomplete="new-password" minlength="6" required>`)}<p class="small" style="margin-bottom:0">Until an employee signs in and changes it, anyone who knows this password and the employee's code could sign in as them — share it only with the employees.</p>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Create</button>`});
    $('#ok',m).onclick=async()=>{const pw=$('[name=pw]',m).value;if(pw.length<6){toast('At least 6 characters');return}$('#ok',m).disabled=true;const {data,error}=await BE.sb.rpc('create_staff_accounts',{p_password:pw});if(error){toast(error.message);$('#ok',m).disabled=false;return}log(`Employee accounts created: ${data}`);toast(`${data} accounts created`);closeModal(m);AT.loadedFor='';atAccounts(w)}};
  $('#axl',w).onclick=()=>downloadXLSX('Employee app usernames.xlsx',[{name:'Usernames',rows:AT.staff.map(s=>({'Username (code)':s.code,Employee:s.name,Branch:s.branch,'Signed in':s.last_login?'Yes':'No'}))}]);
  $$('[data-rp]',w).forEach(b=>b.onclick=()=>{const code=b.dataset.rp;const m=openModal({title:`Reset password · ${code}`,body:fld('New first password',`<input name="pw" type="password" autocomplete="new-password" minlength="6">`)+'<p class="muted small">The employee must change it again at the next sign-in.</p>',foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Reset</button>`});
    $('#ok',m).onclick=async()=>{const pw=$('[name=pw]',m).value;if(pw.length<6){toast('At least 6 characters');return}const {error}=await BE.sb.rpc('reset_staff',{p_code:code,p_password:pw,p_device:false});if(error){toast(error.message);return}log(`Employee app password reset: ${code}`);toast('Password reset');closeModal(m);AT.loadedFor='';atAccounts(w)}});
  $$('[data-rd]',w).forEach(b=>b.onclick=async()=>{if(!await confirmBox('New phone',`Let <b>${esc(b.dataset.rd)}</b> register a new phone? The next check-in registers it.`,'Yes'))return;const {error}=await BE.sb.rpc('reset_staff',{p_code:b.dataset.rd,p_password:'',p_device:true});if(error){toast(error.message);return}toast('Done');AT.loadedFor='';atAccounts(w)});
}
const canPrivate=()=>isAdminMe()||['Personnel','Payroll'].some(r=>myAccess().includes(r));
function atSettings(w){
  const s=atSet();
  w.innerHTML=`<div class="card pad" style="margin-bottom:14px"><div class="grid g3">${fld('Work starts',inp('start',s.start,'time'))}${fld('Work ends',inp('end',s.end,'time'))}${fld('Grace (minutes)',inp('grace',s.grace,'number','min="0"'))}</div></div>
  <div class="card"><div class="pad" style="padding:14px 18px 4px"><h3>Branches · site location</h3><p class="muted small" style="margin:2px 0 0">Stand in the office and press “Use my location” — check-ins further than the radius show as outside the site. Leave the times empty to use the ones above.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Branch</th><th>Starts</th><th>Ends</th><th>Latitude</th><th>Longitude</th><th>Radius (m)</th><th></th></tr></thead><tbody>
  ${AT_BRANCHES.map(b=>{const x=(s.sites||{})[b]||{};return `<tr data-b="${b}"><td><b>${b}</b></td><td><input type="time" data-f="start" value="${esc(x.start||'')}"></td><td><input type="time" data-f="end" value="${esc(x.end||'')}"></td><td><input data-f="lat" value="${x.lat??''}" style="width:110px"></td><td><input data-f="lng" value="${x.lng??''}" style="width:110px"></td><td><input type="number" data-f="radius" value="${x.radius||300}" style="width:90px"></td><td><button class="btn sm" data-here>Use my location</button></td></tr>`}).join('')}</tbody></table></div></div>
  <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" id="asv">Save</button></div>`;
  $$('[data-here]',w).forEach(b=>b.onclick=()=>{const r=b.closest('tr');navigator.geolocation.getCurrentPosition(p=>{$('[data-f=lat]',r).value=p.coords.latitude.toFixed(6);$('[data-f=lng]',r).value=p.coords.longitude.toFixed(6);toast('Location taken — press Save')},()=>toast('Allow the location in the browser'),{enableHighAccuracy:true,timeout:12000})});
  $('#asv',w).onclick=async()=>{const f=formData(w);const sites={};$$('tr[data-b]',w).forEach(r=>{const o={};$$('[data-f]',r).forEach(i=>{if(i.value!=='')o[i.dataset.f]=['lat','lng','radius'].includes(i.dataset.f)?+i.value:i.value});sites[r.dataset.b]=o});
    await saveSettings({attendance:{start:f.start||'09:00',end:f.end||'17:00',grace:+f.grace||0,sites}});toast('Saved');log('Attendance settings saved')};
}
/* the requests tab moved here from Personnel */
{const _vp=vPersonnel;vPersonnel=function(v,sub){if(sub==='requests'){location.replace('#attendance-requests');return}_vp(v,sub);const b=$('.tabs [data-t=requests]',v);if(b)b.remove()}}
/* employee records: merge an HR Master update into what the system already holds */
{const _ib=importBackup;importBackup=async function(file,prog){const j=JSON.parse(await file.text());
  if(Array.isArray(j.merge)){for(const col of j.merge){const m=S[MAPS[col]]||new Map;for(const [id,d] of Object.entries(j.collections[col]||{})){const cur=m.get(id);if(cur){const {_id,...rest}=cur;j.collections[col][id]={...rest,...d}}}}}
  return _ib(new File([JSON.stringify(j)],file.name||'backup.json',{type:'application/json'}),prog)}}
/* to-do: late or missing check-ins for Personnel are visible on the page itself, so only requests go to the list */
/* Employee report: every column of the HR Master, exactly as in the sheet (Admin, Personnel, Payroll only) */
{const _er=empReportHTML;empReportHTML=function(e){let h=_er(e);const p=S.emppriv&&S.emppriv.get(e._id);
  if(p&&p.cols&&canPrivate()){const rows=p.cols.map((c,i)=>[c,p.vals[i]]).filter(([c,v])=>c&&v!==''&&v!=null&&!/^k[A-Z]/.test(c));
    h=h.replace(/<p class="muted small" style="margin-top:10px">Salaries[^<]*<\/p>/,'')+`<div class="ers keep"><h3>HR Master — all data</h3><table class="erkv">${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table><p class="muted small">${esc(p.source||'')}</p></div>`}
  return h}}
