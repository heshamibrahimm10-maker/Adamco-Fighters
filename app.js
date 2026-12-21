/* ============ Router & shell ============ */
{
const NAV=[['home','Home','home'],['tasks','Tasks & deadlines','check'],['recruitment','Recruitment','ta'],['personnel','Personnel','per'],['attendance','Attendance & self-service','check'],['org','Org Chart','org'],['od','OD','od'],['performance','Performance','perf'],['ld','L&D','ld'],['payroll','Payroll changes','pay'],['surveys','Surveys','rep'],['forms','Forms','od'],['files','Files & imports','doc'],['reports','Reports','rep']];
window.setTop=function(title,sub,actions=''){
  $('#top').innerHTML=`<button class="btn menu-btn" id="menuBtn" aria-label="Menu">${ic('menu')}</button><div><h1>${esc(title)}</h1><div class="sub">${esc(sub||'')}</div></div><span class="sp"></span><div class="row">${actions}${bellHTML()}</div>`;
  $('#menuBtn').onclick=()=>$('#side').classList.toggle('open');$('#bell').onclick=openAlerts;
};
function route(){const h=(location.hash||'#home').slice(1);const [base,sub]=h.split(/-(.+)/);return {base:NAV.some(n=>n[0]===base)?base:'home',sub}}
let lastRoute='';
window.render=function(){
  const {base,sub}=route();const key=base+'|'+(sub||'');
  const cnt=navCounts();
  $('#nav').innerHTML=NAV.map(([k,l,i])=>`<a href="#${k}" class="${k===base?'on':''}">${ic(i)}<span>${esc(l)}</span>${cnt[k]?`<span class="cnt">${cnt[k]}</span>`:''}</a>`).join('');
  if(modalStack.length&&key===lastRoute){refreshDrawerSafe();return} // don't rebuild under an open form
  const v=$('#view');const y=key===lastRoute?scrollY:0;
  // keep typing focus: if focus is in a filter of the current view, skip rebuilding
  const ae=document.activeElement;if(key===lastRoute&&ae&&v.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName))return;
  if(key===lastRoute&&v._refresh){v._refresh();refreshDrawerSafe();return}
  v._refresh=null;
  ({home:vHome,recruitment:x=>vRecruit(x,sub||'jobs'),personnel:x=>vPersonnel(x,sub||'onboarding'),org:vOrg,od:x=>vOD(x,sub||'joiners'),performance:x=>vPerf(x,sub),ld:x=>vLD(x,sub||'trainings'),payroll:vPayroll,forms:x=>vForms(x,sub||'forms'),files:vDocs,reports:vReports,tasks:vTasks,surveys:vSurveys,attendance:x=>vAttendance(x,sub)})[base](v);
  if(key===lastRoute)scrollTo(0,y);else scrollTo(0,0);
  lastRoute=key;refreshDrawerSafe();
};
function refreshDrawerSafe(){const d=$('#drawer');if(!d.classList.contains('open'))return;const ae=document.activeElement;if(ae&&d.contains(ae)&&/INPUT|TEXTAREA/.test(ae.tagName))return;refreshDrawer()}
window.renderMe=function(){
  const lock=roleLocked();const admin=S.isOwner||(!lock&&S.me.role==='Head of HR')||myRole()==='Head of HR';
  $('#me').innerHTML=`<label for="role">I'm working as</label>${lock?`<div class="chip teal" style="font-size:13px;padding:6px 12px">${esc(myRole())}</div>`:`<select id="role">${opt(ROLES,S.me.role)}</select>`}${admin&&S.user?`<button class="btn sm" id="team" style="margin-top:8px;width:100%">Team & roles</button>`:''}${BE.mode==='supabase'?`<button class="btn sm ghost" id="so" style="margin-top:6px;width:100%">Sign out</button>`:''}${S.readOnly?'<p class="small muted" style="margin:6px 0 0">View-only access</p>':''}`;
  const sob=$('#so');if(sob)sob.onclick=signOut;
  const tb=$('#team');if(tb)tb.onclick=teamDialog;
  if(lock)return;
  $('#role').onchange=async e=>{S.me.role=e.target.value;if(S.me.id){try{await S.db.doc(`data/users/${S.me.id}/profile`).set({role:S.me.role})}catch(err){}}render()};
};
addEventListener('hashchange',()=>{closeDrawer();$('#side').classList.remove('open');render()});
$('#scrim').onclick=closeDrawer;
$('#menuBtn').onclick=()=>$('#side').classList.toggle('open');
if(document.readyState==="loading")addEventListener("DOMContentLoaded",()=>BE.start().then(boot));else BE.start().then(boot);
}
