/* ============ Access: Admin · View all · module owners (several per person) — HR team plan from the HR org chart ============ */
const ACC_NOTE={'Admin':'Everything + gives access','View all':'Sees everything, changes nothing','Talent Acquisition':'Recruitment','Personnel':'Employees, leaves, travel, insurance','Payroll':'Payroll changes','OD':'JDs, KPIs, new joiners','Org Chart':'Edit the charts','Performance':'Appraisals (PMS)','L&D':'Trainings & IDPs'};
const PLAN_DEFAULT={'Hesham Ibrahim':'Admin','Khaled Assem':'View all','Sara Maher':'OD, Org Chart, Performance, L&D','Rodaina Yasser':'Talent Acquisition','Mira Anwar':'Talent Acquisition','Lougine Tarek':'Talent Acquisition','Alaa Abdelaziz':'Personnel, Payroll','Mohamed Samir':'Personnel, Payroll','Mani Kane Abdoul Karim':'Personnel','Prosper Tindano':'Personnel','Wagdy Sherif':'','Shahd Hossam':''};
function hrPeople(){const p=S.org.get('org-hr');return p?p.nodes.filter(n=>n.kind==='person'&&n.name&&!/COO/.test(n.title)).map(n=>({name:n.name,title:n.title})):Object.keys(PLAN_DEFAULT).map(n=>({name:n,title:''}))}
function teamPlan(){return {...PLAN_DEFAULT,...(S.settings.teamPlan||{})}}
const normEmail=e=>norm(String(e||'').split('@')[0].replace(/[._-]+/g,' '));
function planFor(p){const plan=teamPlan();const k=Object.keys(plan).find(n=>nameMatch(n,p.name||'')||normEmail(p.email)===norm(n)||(normEmail(p.email).split(' ').length>1&&nameMatch(n,normEmail(p.email))));return k?{name:k,access:plan[k]}:null}

function accPicker(key,val,disabled){const a=parseAccess(val);
  return `<div class="acc" data-acc="${esc(key)}">${ROLES.map(r=>`<label class="${a.includes(r)?'on':''} ${r==='Admin'?'adm':r==='View all'?'va':''}" title="${esc(ACC_NOTE[r]||'')}"><input type="checkbox" value="${esc(r)}" ${a.includes(r)?'checked':''} ${disabled?'disabled':''}>${esc(r)}</label>`).join('')}</div>`}
function accValue(el){const v=$$('input:checked',el).map(i=>i.value);return v.includes('Admin')?'Admin':v.includes('View all')&&v.length>1?v.filter(x=>x!=='View all').join(', '):v.join(', ')}
function bindPicker(el,onChange){$$('input',el).forEach(i=>i.onchange=()=>{if(i.value==='Admin'&&i.checked)$$('input',el).forEach(x=>{if(x!==i)x.checked=false});else if(i.checked)$$('input[value=Admin]',el).forEach(x=>x.checked=false);$$('label',el).forEach(l=>l.classList.toggle('on',$('input',l).checked));onChange(accValue(el))})}

teamDialog=async function(){
  const admin=isAdminReal();const sb=BE.mode==='supabase';
  const people=hrPeople();const plan=teamPlan();
  const accounts=sb?[...BE.profiles.values()]:[];
  const hasAcc=n=>sb?accounts.find(p=>planFor(p)&&planFor(p).name===n):Object.keys(S.settings.roles||{}).length&&null;
  const m=openModal({title:'Team & access',wide:true,body:`<p class="muted small" style="margin-top:0">One person can hold several areas. <b>Admin</b> sees and changes everything and gives access. <b>View all</b> sees every page but can't change anything. Everyone else sees only their areas, with their own to-do list and alerts.</p>
   <div class="card pad" style="margin-bottom:14px"><h3 style="margin-top:0">HR team · from the HR org chart</h3><p class="muted small" style="margin-top:-6px">${sb?'When someone creates their account with their work email, they get this access automatically.':'Add each person below once, and they get this access.'}</p>
   <div class="tbl-wrap"><table><tbody>${people.map(p=>{const acct=sb?accounts.find(a=>{const f=planFor(a);return f&&f.name===p.name}):null;return `<tr><td style="width:210px"><b>${esc(p.name)}</b><div class="muted small">${esc(p.title||'')}</div>${sb?`<div class="small">${acct?(acct.role?chip('Signed in','good'):chip('Waiting','gold')):'<span class="muted">No account yet</span>'}</div>`:''}</td><td>${accPicker('plan:'+p.name,plan[p.name]||'',!admin)}</td></tr>`}).join('')}</tbody></table></div></div>
   <div class="card pad"><h3 style="margin-top:0">${sb?'Accounts':'People with access'}</h3>${sb?'':`<input id="ts" placeholder="Search a colleague by name to add them"><div id="tr" style="margin-top:8px"></div>`}<div id="tl"></div></div>`,foot:`<button class="btn" data-close>Close</button>`});
  $$('[data-acc^="plan:"]',m).forEach(el=>bindPicker(el,async v=>{const name=el.dataset.acc.slice(5);const tp={...(S.settings.teamPlan||{}),[name]:v};await saveSettings({teamPlan:tp});
    if(sb){const a=accounts.find(x=>{const f=planFor(x);return f&&f.name===name});if(a&&a.id!==BE.uid&&a.role!==v&&v){if(await setRole(a.id,v))toast(`${name}: access updated`)}}else toast('Saved')}));
  const draw=async()=>{
    if(sb){const ps=[...BE.profiles.values()].sort((a,b)=>(!!a.role-!!b.role)||String(a.name||a.email).localeCompare(b.name||b.email));
      $('#tl',m).innerHTML=ps.map(p=>{const f=planFor(p);return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row"><b data-n></b><span class="muted small" data-e></span>${!p.role?chip('Waiting','gold'):''}${f&&f.access&&f.access!==p.role?`<button class="btn sm" data-ap="${esc(p.id)}">Use plan: ${esc(f.access)}</button>`:''}${p.id===BE.uid?chip('You','teal'):''}</div>${accPicker('u:'+p.id,p.role,!admin||p.id===BE.uid)}</div>`}).join('')||'<span class="muted small">No accounts yet.</span>';
      $$('#tl > div',m).forEach((r,i)=>{$('[data-n]',r).textContent=ps[i].name||ps[i].email;$('[data-e]',r).textContent=ps[i].email||''});
      $$('[data-acc^="u:"]',m).forEach(el=>bindPicker(el,async v=>{if(await setRole(el.dataset.acc.slice(2),v))toast(v?'Access saved':'Access removed')}));
      $$('[data-ap]',m).forEach(b=>b.onclick=async()=>{const p=BE.profiles.get(b.dataset.ap);if(await setRole(p.id,planFor(p).access)){toast('Access saved');draw()}});
      return}
    const roles={...(S.settings.roles||{})};const ids=Object.keys(roles);const ps=ids.length&&S.user?await S.user.profiles(ids):{};
    $('#tl',m).innerHTML=ids.map(id=>`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row"><b>${esc((ps[id]&&ps[id].name)||'Someone')}</b><span class="sp"></span><button class="btn sm ghost" data-x="${esc(id)}">Remove</button></div>${accPicker('u:'+id,roles[id],!admin)}</div>`).join('')||'<span class="muted small">No one added yet — search above.</span>';
    $$('[data-acc^="u:"]',m).forEach(el=>bindPicker(el,async v=>{const r={...(S.settings.roles||{})};r[el.dataset.acc.slice(2)]=v;await saveSettings({roles:r});toast('Access saved')}));
    $$('[data-x]',m).forEach(b=>b.onclick=async()=>{const r={...(S.settings.roles||{})};delete r[b.dataset.x];await saveSettings({roles:r});draw()});
  };
  const ts=$('#ts',m);if(ts){const search=async q=>{const roles=S.settings.roles||{};const hits=S.user&&q?await S.user.search(q):[];
      $('#tr',m).innerHTML=hits.filter(h=>!roles[h.id]).map(h=>{const f=planFor({name:h.name});return `<div class="row" style="padding:6px 0"><b data-h="${esc(h.id)}"></b><span class="muted small">${f&&f.access?'plan: '+esc(f.access):''}</span><span class="sp"></span><button class="btn sm pri" data-a="${esc(h.id)}" data-v="${esc(f&&f.access||'View all')}">Add</button></div>`}).join('')||(q?'<span class="muted small">No match</span>':'');
      hits.forEach(h=>{const s=$(`[data-h="${CSS.escape(h.id)}"]`,m);if(s)s.textContent=h.name});
      $$('[data-a]',m).forEach(b=>b.onclick=async()=>{const r={...(S.settings.roles||{})};r[b.dataset.a]=b.dataset.v;await saveSettings({roles:r});ts.value='';$('#tr',m).innerHTML='';draw();toast('Added')})};
    let t;ts.oninput=e=>{clearTimeout(t);t=setTimeout(()=>search(e.target.value),200)}}
  draw();
};

/* new accounts get their planned access automatically (done from the Admin's session) */
let _autoPlanDone=false;
async function autoApplyPlan(){
  if(_autoPlanDone||BE.mode!=='supabase'||!isAdminReal()||!BE.profiles)return;_autoPlanDone=true;
  for(const p of BE.profiles.values()){if(p.role||p.id===BE.uid)continue;const f=planFor(p);if(f&&f.access){if(await setRole(p.id,f.access))toast(`${p.name||p.email} now has access: ${f.access}`)}}
  setTimeout(()=>{_autoPlanDone=false},60000);
}

/* sidebar: who I am + preview */
window.renderMe=function(){
  const admin=isAdminReal();const a=realAccess();
  $('#me').innerHTML=`<label>${admin?'Viewing as':'My access'}</label>${admin?`<select id="pv">${opt([['','Admin (everything)'],['View all','View all'],...MODULES.map(x=>[x,x])],S.me.preview||'')}</select>`:`<div class="row" style="gap:4px">${a.map(x=>chip(x,'teal')).join('')||chip('No access','crit')}</div>`}
  ${admin?`<button class="btn sm" id="team" style="margin-top:8px;width:100%">Team & access</button>`:''}${BE.mode==='supabase'?`<button class="btn sm ghost" id="so" style="margin-top:6px;width:100%">Sign out</button>`:''}${viewOnlyMe()?'<p class="small muted" style="margin:6px 0 0">View only</p>':''}`;
  const sob=$('#so');if(sob)sob.onclick=signOut;const tb=$('#team');if(tb)tb.onclick=teamDialog;
  const pv=$('#pv');if(pv)pv.onchange=e=>{S.me.preview=e.target.value||null;renderMe();render()};
  if(admin)autoApplyPlan();
};
/* hide what the person doesn't own; keep them off pages they can't open */
{const _render=window.render;
window.render=function(){
  const base=(location.hash||'#home').slice(1).split('-')[0];
  if(MOD_OF[base]&&!canSee(base)){location.hash='home';return}
  _render();
  $$('#nav a').forEach(a=>{if(!canSee(a.getAttribute('href').slice(1)))a.remove()});
  $$('#view a.fcard').forEach(a=>{if(!canSee(a.getAttribute('href').slice(1)))a.remove()});
};}
