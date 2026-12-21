/* ============ Surveys: build · send as a link · live answers · analysis · gap · action plan ============ */
const SV={id:null,tab:'results',dim:''};
const SV_TYPES=[['likert','Agree scale (1–5)'],['sat','Satisfaction scale (1–5)'],['nps','Recommend score (0–10)'],['yesno','Yes / No'],['choice','One choice'],['multi','Several choices'],['text','Written answer']];
const SV_TEMPLATES={
 engagement:{title:'Employee Engagement Survey 2027',intro:'This survey helps us understand how you feel about working at Adamco Pharm. It takes about 5 minutes.',target:75,demo:['dept','country'],qs:[
  ['Job & role','I understand clearly what is expected from me in my job.'],['Job & role','I have the tools and resources I need to do my job well.'],['Job & role','My job makes good use of my skills and abilities.'],
  ['My manager','My manager gives me regular feedback on my performance.'],['My manager','My manager treats me fairly and with respect.'],['My manager','My manager supports my development.'],
  ['Growth','I have opportunities to learn and grow at Adamco.'],['Growth','I can see a clear career path for myself here.'],
  ['Recognition & reward','I am recognised when I do good work.'],['Recognition & reward','I am paid fairly for the work I do.'],['Recognition & reward','The benefits here meet my needs.'],
  ['Communication','I receive the information I need to do my job.'],['Communication','Senior management communicates the company direction clearly.'],
  ['Teamwork','People in my team cooperate to get the work done.'],['Teamwork','Other departments support my team when we need them.'],
  ['Wellbeing','My workload is manageable.'],['Wellbeing','I can keep a healthy balance between work and personal life.'],
  ['Pride & commitment','I am proud to work for Adamco Pharm.'],['Pride & commitment','I see myself working here two years from now.'],
  ['Pride & commitment','How likely are you to recommend Adamco as a place to work?','nps'],['Open comments','What is the one thing we should change to make Adamco a better place to work?','text']]},
 onboarding:{title:'New Joiner Experience Survey',intro:'You joined us recently — tell us how your first weeks went.',target:80,demo:['dept'],qs:[['Before day one','I received the information I needed before my first day.'],['First day','My workplace, laptop and tools were ready on my first day.'],['Induction','The induction helped me understand the company and my role.'],['Manager','My manager met me and explained my objectives and KPIs.'],['Team','My team made me feel welcome.'],['Role','The job matches what was explained in the interviews.'],['Overall','Overall, I am satisfied with my onboarding.','sat'],['Open comments','What could we do better for the next new joiner?','text']]},
 training:{title:'Training Evaluation',intro:'Please rate the training you attended.',target:80,demo:['dept'],qs:[['Content','The training objectives were clear.'],['Content','The content was relevant to my job.'],['Trainer','The trainer explained the topics clearly.'],['Trainer','The trainer encouraged participation.'],['Logistics','The venue, timing and materials were good.'],['Impact','I will apply what I learned in my job.'],['Overall','Overall, I am satisfied with this training.','sat'],['Open comments','What should be added or changed?','text']]},
 blank:{title:'New survey',intro:'',target:75,demo:[],qs:[]}
};
const SV_ACTIONS={
 'job & role':['Clarify roles: refresh JDs and KPIs with each manager','Run a tools & resources check per department and fix the gaps'],
 'my manager':['Train managers on giving monthly feedback (1-to-1s)','Add “people management” KPIs to managers’ appraisals'],
 'growth':['Publish career paths per function','Launch IDPs (individual development plans) after the appraisal'],
 'recognition & reward':['Start a monthly recognition programme','Benchmark salaries and benefits against the market'],
 'communication':['Quarterly town hall by top management','Monthly HR newsletter and team briefings cascade'],
 'teamwork':['Cross-department workshops on hand-offs','Team-building activity per department'],
 'wellbeing':['Review workload in the busiest teams (workload analysis)','Introduce flexible hours / wellbeing initiatives'],
 'pride & commitment':['Share company wins and impact stories','Stay interviews with key talents'],
 'manager':['Manager induction checklist for new joiners'],'first day':['Pre-boarding checklist with IT and Admin'],'induction':['Refresh the induction programme'],'content':['Align training content with TNA results'],'trainer':['Trainer briefing and evaluation'],'logistics':['Improve venue and materials'],'impact':['Post-training follow-up with the manager after 30 days']
};
const svList=()=>list('surveys').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
const svAnswers=s=>(S.subs||[]).filter(x=>x.form==='survey'&&(x.ref===s._id||(x.data&&x.data._sid===s._id)||(s.short&&(x.ref===s.short||(x.data&&x.data._sid===s.short)))));
async function svLink(s){const def={title:s.title,intro:s.intro,lang:s.lang||'en',anonymous:s.anonymous!==false,demo:s.demo||[],depts:s.depts||[],closed:s.status==='Closed',questions:(s.questions||[]).map(q=>({id:q.id,type:q.type,text:q.text,options:q.options,req:q.req}))};return formLink('survey',{s:s._id,d:await FORMS.packDef(def)})}
function qScore(q,v){v=+v;if(v===0&&q.type!=='nps')return null;if(isNaN(v))return null;if(q.type==='likert'||q.type==='sat')return (v-1)/4*100;if(q.type==='nps')return v*10;return null}
function svAnalysis(s,rows){
  const qs=s.questions||[];const T=s.target||75;
  const perQ=qs.map(q=>{const k='q_'+q.id;const vals=rows.map(r=>(r.data||{})[k]).filter(v=>v!==undefined&&v!=='');
    if(['likert','sat'].includes(q.type)){const nums=vals.map(Number).filter(x=>x>=1&&x<=5);const dist=[1,2,3,4,5].map(i=>nums.filter(x=>x===i).length);const avg=nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:null;const fav=nums.length?pct(nums.filter(x=>x>=4).length,nums.length):null;return {q,n:nums.length,avg,fav,score:fav,dist,unfav:nums.length?pct(nums.filter(x=>x<=2).length,nums.length):null}}
    if(q.type==='nps'){const nums=vals.map(Number).filter(x=>x>=0&&x<=10);const pro=nums.filter(x=>x>=9).length,det=nums.filter(x=>x<=6).length;const nps=nums.length?Math.round((pro-det)*100/nums.length):null;return {q,n:nums.length,nps,score:nums.length?pct(pro,nums.length):null,dist:Array.from({length:11},(_,i)=>nums.filter(x=>x===i).length),pro,det}}
    if(q.type==='yesno'){const y=vals.filter(v=>v==='Yes').length;return {q,n:vals.length,score:vals.length?pct(y,vals.length):null,dist:[y,vals.length-y]}}
    if(q.type==='choice'){return {q,n:vals.length,counts:(q.options||[]).map(o=>[o,vals.filter(v=>v===o).length])}}
    if(q.type==='multi'){return {q,n:rows.length,counts:(q.options||[]).map((o,i)=>[o,rows.filter(r=>(r.data||{})[k+'__'+i]).length])}}
    return {q,n:vals.length,texts:vals}});
  const dims=new Map;perQ.filter(x=>x.score!=null&&x.q.type!=='nps').forEach(x=>{const d=x.q.dim||'General';if(!dims.has(d))dims.set(d,[]);dims.get(d).push(x)});
  const dimRows=[...dims].map(([d,xs])=>{const sc=Math.round(xs.reduce((a,x)=>a+x.score,0)/xs.length);return {dim:d,score:sc,gap:T-sc,qs:xs}}).sort((a,b)=>b.gap-a.gap);
  const scored=perQ.filter(x=>x.score!=null&&x.q.type!=='nps');const overall=scored.length?Math.round(scored.reduce((a,x)=>a+x.score,0)/scored.length):null;
  const npsQ=perQ.find(x=>x.q.type==='nps'&&x.n);
  return {perQ,dimRows,overall,T,npsQ};
}
function vSurveys(v){
  const all=svList();
  if(SV.id&&!S.surveys.get(SV.id))SV.id=null;
  if(!SV.id){
    setTop('Surveys','Design a survey, send it as a link, watch the answers and turn the gaps into an action plan',`<button class="btn pri" id="snew">${ic('plus')}New survey</button>`);
    v.innerHTML=all.length?`<div class="rcards">${all.map(s=>{const n=svAnswers(s).length;const a=n?svAnalysis(s,svAnswers(s)):null;return `<div class="rcard" data-s="${esc(s._id)}"><i>${esc(s.status||'Draft')} · ${fd(tsISO(s.createdAt))}</i><b>${esc(s.title)}</b><span>${(s.questions||[]).length} questions · <b>${n}</b> answers${a&&a.overall!=null?` · score <b>${a.overall}%</b> (target ${a.T}%)`:''}</span>${a&&a.dimRows[0]&&a.dimRows[0].gap>0?`<div class="small" style="margin-top:6px;color:var(--crit)">Biggest gap: ${esc(a.dimRows[0].dim)} (${a.dimRows[0].score}%)</div>`:''}</div>`}).join('')}</div>`
      :`<div class="card pad empty"><b>No surveys yet</b>Press “New survey” — start from the engagement, new-joiner or training template, or from a blank page.</div>`;
    $('#snew').onclick=newSurvey;$$('[data-s]',v).forEach(c=>c.onclick=()=>{SV.id=c.dataset.s;SV.tab=svAnswers(S.surveys.get(SV.id)).length?'results':'build';vSurveys(v)});
    return;
  }
  const s=S.surveys.get(SV.id);const rows=svAnswers(s);
  setTop(s.title,`${(s.questions||[]).length} questions · ${rows.length} answers · ${s.status||'Draft'}`,`<button class="btn" id="sback">← All surveys</button><button class="btn" id="slink">${ic('send')}Get the link</button>${s.status==='Closed'?`<button class="btn" id="sopen">Re-open</button>`:`<button class="btn" id="sclose">Close survey</button>`}`);
  const tabs=[['build','Design'],['results','Results & analysis'],['gap','Gap & action plan'],['answers','Answers']];
  v.innerHTML=`<div class="tabs">${tabs.map(([k,l])=>`<button data-t="${k}" class="${SV.tab===k?'on':''}">${l}${k==='answers'&&rows.length?`<span class="cnt" style="background:var(--teal)">${rows.length}</span>`:''}</button>`).join('')}</div><div id="svw"></div>`;
  $$('.tabs button',v).forEach(b=>b.onclick=()=>{SV.tab=b.dataset.t;vSurveys(v)});
  $('#sback').onclick=()=>{SV.id=null;vSurveys(v)};$('#slink').onclick=()=>surveyLinkDialog(s);
  const pubSync=async closed=>{if(s.short&&S.pubsurveys&&S.pubsurveys.get(s.short))await put('pubsurveys',s.short,{...S.pubsurveys.get(s.short),closed})};
  const cl=$('#sclose');if(cl)cl.onclick=async()=>{await put('surveys',s._id,{...s,status:'Closed'});await pubSync(true);toast('Survey closed — the link now shows “closed”')};
  const op=$('#sopen');if(op)op.onclick=async()=>{await put('surveys',s._id,{...s,status:'Live'});await pubSync(false)};
  const w=$('#svw');({build:svBuild,results:svResults,gap:svGap,answers:svRows})[SV.tab](w,s,rows,v);
}
function newSurvey(){
  const m=openModal({title:'New survey',body:`<div class="rcards">${[['engagement','Employee engagement','21 questions in 9 areas + recommend score'],['onboarding','New joiner experience','8 questions'],['training','Training evaluation','8 questions'],['blank','Blank survey','Add your own questions']].map(([k,t,d])=>`<div class="rcard" data-tp="${k}"><b>${t}</b><span>${d}</span></div>`).join('')}</div><div class="grid g2" style="margin-top:14px">${fld('Language of the survey',sel('lang',[['en','English'],['ar','عربي'],['fr','Français']],'en'))}</div>`,foot:`<button class="btn" data-close>Cancel</button>`});
  $$('[data-tp]',m).forEach(c=>c.onclick=async()=>{const t=SV_TEMPLATES[c.dataset.tp];const id='sv-'+Date.now().toString(36);
    await put('surveys',id,{title:t.title,intro:t.intro,lang:$('[name=lang]',m).value,target:t.target,demo:t.demo,anonymous:true,status:'Draft',createdAt:Date.now(),questions:t.qs.map(([dim,text,type],i)=>({id:'q'+(i+1),dim,text,type:type||'likert'})),actions:[]});
    closeModal(m);SV.id=id;SV.tab='build';location.hash='surveys';setTimeout(()=>vSurveys($('#view')),300)});
}
async function surveyLinkDialog(s){
  if((s.questions||[]).length===0){toast('Add questions first');return}
  const link=await svLink(s);if(s.status==='Draft')await put('surveys',s._id,{...s,status:'Live',liveAt:Date.now()});
  const m=openModal({title:'Send the survey',body:`${BE.mode==='supabase'?'':`<div class="banner">The link works in the GitHub version of the system.</div>`}<p class="muted small" style="margin-top:0">Send this link to the employees (WhatsApp, email, Teams). Answers arrive here live. ${s.anonymous!==false?'Names are not collected.':''}</p><div class="row" style="flex-wrap:nowrap"><input readonly value="${esc(link)}"><button class="btn" id="cp">Copy</button><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Open</a></div><p class="small"><a href="https://wa.me/?text=${encodeURIComponent(s.title+'\n'+link)}" target="_blank" rel="noopener">Send by WhatsApp</a> · <a href="mailto:?subject=${encodeURIComponent(s.title)}&body=${encodeURIComponent((s.intro||'')+'\n\n'+link)}">Send by email</a></p><p class="muted small" style="margin-bottom:0">If you change the questions, press “Get the link” again — the same short link then shows the new questions.</p>`,foot:`<button class="btn" data-close>Close</button>`});
  $('#cp',m).onclick=()=>copyText(link);
}
function svBuild(w,s){
  const qs=s.questions||[];const dims=uniq(qs.map(q=>q.dim));
  w.innerHTML=`<div class="card pad" style="margin-bottom:14px"><div class="grid g2">${fld('Title',inp('title',s.title))}${fld('Language',sel('lang',[['en','English'],['ar','عربي'],['fr','Français']],s.lang||'en'))}${fld('Target score (%)',inp('target',s.target||75,'number','min="1" max="100"'))}${fld('Ask for',`<div class="row"><label class="ck"><input type="checkbox" name="d_dept" ${(s.demo||[]).includes('dept')?'checked':''}> Department</label><label class="ck"><input type="checkbox" name="d_country" ${(s.demo||[]).includes('country')?'checked':''}> Country</label><label class="ck"><input type="checkbox" name="anonymous" ${s.anonymous!==false?'checked':''}> Anonymous</label></div>`)}</div><div style="margin-top:12px">${fld('Introduction',`<textarea name="intro">${esc(s.intro||'')}</textarea>`)}</div></div>
  <div class="card"><div class="pad" style="padding:14px 18px 4px"><div class="row"><h3 style="margin:0">Questions</h3><span class="sp"></span><button class="btn sm" id="qprev">Preview</button><button class="btn sm pri" id="qadd">${ic('plus')}Question</button></div></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Area (dimension)</th><th>Question</th><th>Type</th><th></th></tr></thead><tbody>
  ${qs.map((q,i)=>`<tr data-i="${i}"><td class="muted">${i+1}</td><td>${esc(q.dim||'')}</td><td>${esc(q.text)}${q.options?`<div class="muted small">${esc(q.options.join(' · '))}</div>`:''}</td><td class="small">${esc((SV_TYPES.find(t=>t[0]===q.type)||[])[1]||q.type)}</td><td style="white-space:nowrap;text-align:end"><button class="btn sm" data-up ${i?'':'disabled'}>↑</button><button class="btn sm" data-dn ${i<qs.length-1?'':'disabled'}>↓</button><button class="btn sm" data-ed>${ic('edit')}</button><button class="btn sm" data-rm>${ic('trash')}</button></td></tr>`).join('')||'<tr><td colspan="5" class="muted">No questions yet</td></tr>'}</tbody></table></div></div>
  <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn red" id="sdel" style="margin-inline-end:auto">${ic('trash')}Delete survey</button><button class="btn pri" id="ssave">Save</button><button class="btn pri" id="sgo">${ic('send')}Save & get the link</button></div>`;
  const head=()=>{const f=formData(w);return {...s,title:f.title||s.title,lang:f.lang,target:+f.target||75,intro:f.intro,anonymous:f.anonymous,demo:[f.d_dept&&'dept',f.d_country&&'country'].filter(Boolean)}};
  const saveQs=async qs2=>{await put('surveys',s._id,{...head(),questions:qs2})};
  $('#ssave',w).onclick=async()=>{await put('surveys',s._id,{...head(),questions:qs});toast('Survey saved')};
  $('#sgo',w).onclick=async()=>{const x={...head(),questions:qs,_id:s._id};await put('surveys',s._id,x);surveyLinkDialog(x)};
  $('#qadd',w).onclick=()=>editQ(s,null,dims,saveQs);
  $('#qprev',w).onclick=async()=>{const logo=await getLogo();const x=head();openModal({title:'Preview',wide:true,body:`<div style="background:var(--panel2);padding:10px;border-radius:12px">${FORMS.html('survey',{mode:'edit',values:{_def:{...x,questions:qs}},logo})}</div>`,foot:'<button class="btn" data-close>Close</button>'})};
  $('#sdel',w).onclick=async()=>{if(!await confirmBox('Delete survey',`Delete <b>${esc(s.title)}</b>? Its answers stay in Filled forms.`,'Delete',true))return;await del('surveys',s._id);SV.id=null;vSurveys($('#view'))};
  $$('tr[data-i]',w).forEach(r=>{const i=+r.dataset.i;
    $('[data-ed]',r).onclick=()=>editQ(s,i,dims,saveQs);
    $('[data-rm]',r).onclick=async()=>{await saveQs(qs.filter((_,k)=>k!==i))};
    $('[data-up]',r).onclick=async()=>{const a=[...qs];[a[i-1],a[i]]=[a[i],a[i-1]];await saveQs(a)};
    $('[data-dn]',r).onclick=async()=>{const a=[...qs];[a[i+1],a[i]]=[a[i],a[i+1]];await saveQs(a)}});
}
function editQ(s,i,dims,save){
  const qs=s.questions||[];const q=i!=null?qs[i]:{type:'likert',dim:dims[0]||''};
  const m=openModal({title:i!=null?`Question ${i+1}`:'New question',body:`${fld('Question',`<textarea name="text" rows="2">${esc(q.text||'')}</textarea>`)}<div class="grid g2" style="margin-top:12px">${fld('Type',sel('type',SV_TYPES,q.type))}${fld('Area (dimension)',`<input name="dim" list="dml" value="${esc(q.dim||'')}"><datalist id="dml">${dims.map(d=>`<option value="${esc(d)}">`).join('')}</datalist>`)}</div><div id="opw" style="margin-top:12px">${fld('Choices — one per line',`<textarea name="options" rows="4">${esc((q.options||[]).join('\n'))}</textarea>`)}</div><label class="ck" style="margin-top:10px"><input type="checkbox" name="req" ${q.req!==false?'checked':''}> Required</label>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const tog=()=>$('#opw',m).style.display=['choice','multi'].includes($('[name=type]',m).value)?'':'none';$('[name=type]',m).onchange=tog;tog();
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.text){toast('Write the question');return}const nq={...q,text:f.text,type:f.type,dim:f.dim,req:f.req,id:q.id||'q'+Date.now().toString(36)};if(['choice','multi'].includes(f.type))nq.options=f.options.split('\n').map(x=>x.trim()).filter(Boolean);else delete nq.options;
    const a=[...qs];if(i!=null)a[i]=nq;else a.push(nq);await save(a);closeModal(m)};
}
const scoreCol=(v,T)=>v==null?'var(--ink2)':v>=T?'var(--good)':v>=T-15?'var(--warn)':'var(--crit)';
function svFilters(s,rows){const depts=uniq(rows.map(r=>(r.data||{})._dept)),cts=uniq(rows.map(r=>(r.data||{})._country));
  return {html:(depts.length||cts.length)?`<div class="filters">${depts.length?`<select id="fd"><option value="">All departments</option>${opt(depts,SV.fdept)}</select>`:''}${cts.length?`<select id="fc"><option value="">All countries</option>${opt(cts,SV.fctry)}</select>`:''}</div>`:'',
    rows:rows.filter(r=>(!SV.fdept||(r.data||{})._dept===SV.fdept)&&(!SV.fctry||(r.data||{})._country===SV.fctry)),bind:(w,redo)=>{const a=$('#fd',w),b=$('#fc',w);if(a)a.onchange=e=>{SV.fdept=e.target.value;redo()};if(b)b.onchange=e=>{SV.fctry=e.target.value;redo()}}}}
function svResults(w,s,rows0){
  const F=svFilters(s,rows0);const rows=F.rows;
  if(!rows0.length){w.innerHTML=`<div class="card pad empty"><b>No answers yet</b>Press “Get the link” and send it to the employees — answers appear here live.</div>`;return}
  const A=svAnalysis(s,rows);const T=A.T;
  const deptHeat=(()=>{const ds=uniq(rows0.map(r=>(r.data||{})._dept));if(ds.length<2)return '';const dims=A.dimRows.map(d=>d.dim);
    return `<div class="card" style="margin-top:14px"><div class="pad" style="padding:16px 18px 4px"><h3>Heat map — area × department</h3></div><div class="tbl-wrap"><table class="stack heat"><thead><tr><th>Area</th>${ds.map(d=>`<th>${esc(d)}</th>`).join('')}</tr></thead><tbody>${dims.map(dm=>`<tr><td><b>${esc(dm)}</b></td>${ds.map(d=>{const rr=rows0.filter(r=>(r.data||{})._dept===d);const a=svAnalysis(s,rr).dimRows.find(x=>x.dim===dm);const v=a?a.score:null;return `<td style="background:${v==null?'transparent':`color-mix(in srgb, ${scoreCol(v,T)} 22%, transparent)`};text-align:center"><b>${v==null?'—':v+'%'}</b><div class="muted small">${rr.length}</div></td>`}).join('')}</tr>`).join('')}</tbody></table></div></div>`})();
  w.innerHTML=`${F.html}<div class="kpis"><div class="kpi hero"><div class="l">Overall score</div><div class="v" style="color:${scoreCol(A.overall,T)}">${A.overall??'—'}%</div><div class="n">% favourable · target ${T}%</div></div><div class="kpi"><div class="l">Answers</div><div class="v">${rows.length}</div></div><div class="kpi"><div class="l">Strongest area</div><div class="v" style="font-size:18px">${A.dimRows.length?esc(A.dimRows[A.dimRows.length-1].dim):'—'}</div><div class="n">${A.dimRows.length?A.dimRows[A.dimRows.length-1].score+'%':''}</div></div><div class="kpi"><div class="l">${A.npsQ?'eNPS':'Biggest gap'}</div><div class="v" style="${A.npsQ?'':'font-size:18px'}">${A.npsQ?A.npsQ.nps:A.dimRows[0]?esc(A.dimRows[0].dim):'—'}</div><div class="n">${A.npsQ?`${A.npsQ.pro} promoters · ${A.npsQ.det} detractors`:A.dimRows[0]?A.dimRows[0].score+'%':''}</div></div></div>
  <div class="card pad" style="margin-bottom:14px"><h3>Score by area <span class="muted small" style="font-weight:400">· the line is the target (${T}%)</span></h3><div class="bars tgt">${A.dimRows.slice().sort((a,b)=>b.score-a.score).map(d=>`<div class="bar" data-tip="${esc(d.dim)}: ${d.score}% favourable · gap ${d.gap>0?d.gap:0}"><span class="lb">${esc(d.dim)}</span><span class="t"><i style="width:${Math.max(1.5,d.score)}%;background:${scoreCol(d.score,T)}"></i><em style="left:${T}%"></em></span><span class="vv">${d.score}%</span></div>`).join('')}</div></div>
  <div class="card"><div class="pad" style="padding:16px 18px 4px"><h3>Every question</h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Question</th><th>Area</th><th>Answers</th><th style="width:28%">Spread</th><th>Average</th><th>Favourable</th></tr></thead><tbody>
  ${A.perQ.filter(x=>x.dist||x.counts).map(x=>`<tr><td>${esc(x.q.text)}</td><td class="small">${esc(x.q.dim||'')}</td><td>${x.n}</td><td>${x.dist&&x.q.type!=='yesno'?`<div class="stk">${x.dist.map((c,i,a)=>{const t=a.reduce((p,q)=>p+q,0)||1;const col=x.q.type==='nps'?(i>=9?'var(--good)':i>=7?'var(--grey)':'var(--crit)'):['var(--crit)','var(--serious)','var(--grey)','#5fb7a4','var(--good)'][i];return c?`<i style="width:${c*100/t}%;background:${col}" data-tip="${x.q.type==='nps'?i:(FORMS.SCALES[x.q.type==='sat'?'sat':'agree'].en[i])}: ${c}"></i>`:''}).join('')}</div>`:x.counts?`<span class="small">${x.counts.map(([o,c])=>`${esc(o)}: <b>${c}</b>`).join(' · ')}</span>`:`<span class="small">Yes ${x.dist[0]} · No ${x.dist[1]}</span>`}</td><td>${x.avg!=null?x.avg.toFixed(2):x.nps!=null?'eNPS '+x.nps:'—'}</td><td><b style="color:${scoreCol(x.score,T)}">${x.score!=null?x.score+'%':'—'}</b></td></tr>`).join('')}</tbody></table></div></div>${deptHeat}
  ${A.perQ.filter(x=>x.texts&&x.texts.length).map(x=>`<div class="card pad" style="margin-top:14px"><h3>${esc(x.q.text)}</h3>${x.texts.map(t=>`<div class="quote">“${esc(t)}”</div>`).join('')}</div>`).join('')}
  <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" id="srx">${ic('dl')}Excel</button><button class="btn pri" id="srp">${ic('pdf')}PDF report</button></div>`;
  F.bind(w,()=>svResults(w,s,rows0));
  $('#srx',w).onclick=()=>svExcel(s,rows);
  $('#srp',w).onclick=()=>{const el=document.createElement('div');el.className='paper';el.innerHTML=`<div class="rh"><img src="logo.png" alt=""><div><h2>${esc(s.title)}</h2><p class="muted">${rows.length} answers · ${fd(todayISO())}</p></div></div>${w.innerHTML.replace(/<div class="row" style="margin-top:14px;justify-content:flex-end">[\s\S]*$/,'')}${svActionsTable(s)}`;downloadPDF(`${s.title} - results.pdf`,el)};
}
function svActionsTable(s){const acts=s.actions||[];if(!acts.length)return '';return `<div class="jds keep"><h3>Action plan</h3><table class="stack"><thead><tr><th>Area</th><th>Gap</th><th>Action</th><th>Owner</th><th>Deadline</th><th>Status</th></tr></thead><tbody>${acts.map(a=>`<tr><td>${esc(a.dim)}</td><td>${a.gap!=null?a.gap+' pts':''}</td><td>${esc(a.action)}</td><td>${esc(a.owner||'')}</td><td>${a.deadline?fd(a.deadline):''}</td><td>${esc(a.status||'')}</td></tr>`).join('')}</tbody></table></div>`}
function svGap(w,s,rows0){
  const F=svFilters(s,rows0);const rows=F.rows;
  if(!rows0.length){w.innerHTML=`<div class="card pad empty"><b>No answers yet</b>The gap analysis and the action plan appear once answers arrive.</div>`;return}
  const A=svAnalysis(s,rows);const T=A.T;const acts=s.actions||[];
  const gaps=A.dimRows.filter(d=>d.gap>0);
  w.innerHTML=`${F.html}<div class="card" style="margin-bottom:14px"><div class="pad" style="padding:16px 18px 4px"><h3>Gap analysis <span class="muted small" style="font-weight:400">· target ${T}% favourable</span></h3></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Area</th><th>Score</th><th>Target</th><th>Gap</th><th>Priority</th><th>Lowest question</th><th></th></tr></thead><tbody>
  ${A.dimRows.map(d=>{const low=d.qs.slice().sort((a,b)=>a.score-b.score)[0];const pri=d.gap>=20?['Critical','crit']:d.gap>=10?['High','warn']:d.gap>0?['Medium','gold']:['Strength','good'];const has=acts.some(a=>a.dim===d.dim);
    return `<tr><td><b>${esc(d.dim)}</b></td><td><b style="color:${scoreCol(d.score,T)}">${d.score}%</b></td><td>${T}%</td><td><b>${d.gap>0?'−'+d.gap:'+'+(-d.gap)}</b></td><td>${chip(pri[0],pri[1])}</td><td class="small">${low?esc(low.q.text)+` <b>(${low.score}%)</b>`:''}</td><td style="text-align:end">${d.gap>0?`<button class="btn sm ${has?'':'pri'}" data-sug="${esc(d.dim)}" data-gap="${d.gap}">${has?'+ another':'+ Action'}</button>`:''}</td></tr>`}).join('')}</tbody></table></div></div>
  <div class="card"><div class="pad" style="padding:16px 18px 4px"><div class="row"><h3 style="margin:0">Action plan</h3><span class="sp"></span>${gaps.length&&!acts.length?`<button class="btn sm pri" id="auto">Suggest actions for every gap</button>`:''}<button class="btn sm" id="anew">${ic('plus')}Action</button><button class="btn sm" id="atk">Send open actions to Tasks</button></div></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Area</th><th>Gap</th><th>Action</th><th>Owner</th><th>Deadline</th><th>Status</th><th></th></tr></thead><tbody>
  ${acts.map((a,i)=>`<tr data-a="${i}"><td>${esc(a.dim)}</td><td>${a.gap!=null?a.gap:''}</td><td><input data-f="action" value="${esc(a.action)}"></td><td><input data-f="owner" value="${esc(a.owner||'')}" style="width:130px"></td><td><input type="date" data-f="deadline" value="${esc(a.deadline||'')}" style="width:auto"></td><td><select data-f="status" style="width:auto">${opt(['Not started','In progress','Done'],a.status)}</select></td><td style="white-space:nowrap">${a.taskId?chip('In Tasks','teal'):''}<button class="btn sm" data-rm>${ic('trash')}</button></td></tr>`).join('')||'<tr><td colspan="7" class="muted">No actions yet — press “+ Action” next to a gap.</td></tr>'}</tbody></table></div></div>`;
  F.bind(w,()=>svGap(w,s,rows0));
  const saveActs=async a=>{await put('surveys',s._id,{...s,actions:a})};
  const mk=(dim,gap,action)=>({dim,gap,action,owner:'',deadline:'',status:'Not started'});
  const sugg=dim=>SV_ACTIONS[norm(dim)]||['Focus group with employees to understand the root cause','Department action plan agreed with the manager'];
  $$('[data-sug]',w).forEach(b=>b.onclick=async()=>{const d=b.dataset.sug;const used=acts.filter(a=>a.dim===d).map(a=>a.action);const next=sugg(d).find(x=>!used.includes(x))||'';await saveActs([...acts,mk(d,+b.dataset.gap,next)])});
  const au=$('#auto',w);if(au)au.onclick=async()=>{await saveActs(gaps.flatMap(d=>sugg(d.dim).slice(0,d.gap>=10?2:1).map(x=>mk(d.dim,d.gap,x))))};
  $('#anew',w).onclick=async()=>{await saveActs([...acts,mk(A.dimRows[0]?A.dimRows[0].dim:'General',null,'')])};
  $$('tr[data-a]',w).forEach(r=>{const i=+r.dataset.a;$$('[data-f]',r).forEach(el=>el.onchange=async()=>{const a=acts.map((x,k)=>k===i?{...x,[el.dataset.f]:el.value}:x);await saveActs(a);if(a[i].taskId&&S.tasks.get(a[i].taskId)){const t=S.tasks.get(a[i].taskId);await put('tasks',a[i].taskId,{...t,title:a[i].action,owner:a[i].owner,deadline:a[i].deadline,status:a[i].status})}});$('[data-rm]',r).onclick=async()=>saveActs(acts.filter((_,k)=>k!==i))});
  $('#atk',w).onclick=async()=>{let n=0;const a=[...acts];for(let i=0;i<a.length;i++){const x=a[i];if(x.taskId||x.status==='Done'||!x.action)continue;const tid='tk-sv-'+s._id+'-'+i+'-'+Date.now().toString(36);await put('tasks',tid,{title:x.action,project:s.title+' — action plan',area:'OD',owner:x.owner||'',deadline:x.deadline||'',status:x.status||'Not started',pri:x.gap>=20?'High':'Medium',notes:`${x.dim} · gap ${x.gap??''}`,order:Date.now()/1e6});a[i]={...x,taskId:tid};n++}await saveActs(a);toast(n?`${n} actions sent to Tasks & deadlines`:'Nothing new to send')};
}
function svRows(w,s,rows){
  const qs=s.questions||[];
  w.innerHTML=rows.length?`<div class="row" style="margin-bottom:10px;justify-content:flex-end"><button class="btn" id="srx">${ic('dl')}Excel</button></div><div class="card"><div class="tbl-wrap"><table class="stack"><thead><tr><th>Received</th>${(s.demo||[]).includes('dept')?'<th>Department</th>':''}${(s.demo||[]).includes('country')?'<th>Country</th>':''}${qs.map((q,i)=>`<th title="${esc(q.text)}">Q${i+1}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>{const d=r.data||{};return `<tr><td>${fdt(r.created_at)}</td>${(s.demo||[]).includes('dept')?`<td>${esc(d._dept||'')}</td>`:''}${(s.demo||[]).includes('country')?`<td>${esc(d._country||'')}</td>`:''}${qs.map(q=>`<td class="small">${esc(q.type==='multi'?(q.options||[]).filter((_,i)=>d['q_'+q.id+'__'+i]).join(', '):d['q_'+q.id]??'')}</td>`).join('')}</tr>`}).join('')}</tbody></table></div></div>`:`<div class="card pad empty"><b>No answers yet</b></div>`;
  const b=$('#srx',w);if(b)b.onclick=()=>svExcel(s,rows);
}
function svExcel(s,rows){const qs=s.questions||[];const A=svAnalysis(s,rows);
  downloadXLSX(`${s.title} - results.xlsx`,[{name:'Summary by area',rows:A.dimRows.map(d=>({Area:d.dim,'Score % favourable':d.score,'Target %':A.T,Gap:d.gap}))},{name:'By question',rows:A.perQ.map(x=>({Question:x.q.text,Area:x.q.dim||'',Type:x.q.type,Answers:x.n,Average:x.avg!=null?+x.avg.toFixed(2):'','Favourable %':x.score??'',eNPS:x.nps??''}))},{name:'Answers',rows:rows.map(r=>{const d=r.data||{};return {Received:new Date(r.created_at).toISOString().slice(0,16).replace('T',' '),Department:d._dept||'',Country:d._country||'',...Object.fromEntries(qs.map((q,i)=>[`Q${i+1} ${q.text}`.slice(0,60),q.type==='multi'?(q.options||[]).filter((_,k)=>d['q_'+q.id+'__'+k]).join(', '):(d['q_'+q.id]??'')]))}})},{name:'Action plan',rows:(s.actions||[]).map(a=>({Area:a.dim,Gap:a.gap??'',Action:a.action,Owner:a.owner||'',Deadline:a.deadline||'',Status:a.status||''}))}])}
