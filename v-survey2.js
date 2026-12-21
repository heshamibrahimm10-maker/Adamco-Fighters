/* ============ Surveys in 3 languages: full HR & company survey · the employee picks the language · HR reads results in any language ============ */
const SV_LANGS=[['en','English'],['ar','عربي'],['fr','Français']];
const DIM_TR={
 'Engagement & pride':['الانتماء والفخر','Engagement et fierté'],
 'Job satisfaction':['الرضا عن العمل','Satisfaction au travail'],
 'Leadership & direct manager':['القيادة والمدير المباشر','Leadership et manager direct'],
 'Company strategy & direction':['استراتيجية الشركة وتوجهها','Stratégie et orientation de l’entreprise'],
 'Internal communication':['التواصل الداخلي','Communication interne'],
 'Recruitment & onboarding':['التوظيف والتعيين','Recrutement et intégration'],
 'Compensation & benefits':['الأجور والمزايا','Rémunération et avantages'],
 'Payroll & personnel services':['المرتبات وشؤون العاملين','Paie et administration du personnel'],
 'Performance management':['إدارة الأداء','Gestion de la performance'],
 'Learning & development':['التدريب والتطوير','Formation et développement'],
 'Career & talent':['المسار الوظيفي والمواهب','Carrière et talents'],
 'Organization & roles':['التنظيم والأدوار','Organisation et rôles'],
 'HR support & employee relations':['دعم الموارد البشرية وعلاقات العاملين','Support RH et relations sociales'],
 'Recognition':['التقدير','Reconnaissance'],
 'Teamwork & collaboration':['العمل الجماعي والتعاون','Travail d’équipe et collaboration'],
 'Work environment & safety':['بيئة العمل والسلامة','Environnement de travail et sécurité'],
 'Wellbeing & work-life balance':['الرفاهية والتوازن بين العمل والحياة','Bien-être et équilibre vie pro / vie perso'],
 'Recommend (eNPS)':['ترشيح الشركة (eNPS)','Recommandation (eNPS)'],
 'Open comments':['تعليقات مفتوحة','Commentaires libres']
};
/* [dimension, English, Arabic, French, type] */
const HR360=[
 ['Engagement & pride','I am proud to work for Adamco Pharm.','أشعر بالفخر لأنني أعمل في أدامكو فارم.','Je suis fier(ère) de travailler chez Adamco Pharm.'],
 ['Engagement & pride','I would like to still be working here two years from now.','أرغب في الاستمرار في العمل هنا بعد عامين من الآن.','J’aimerais toujours travailler ici dans deux ans.'],
 ['Engagement & pride','I am willing to give extra effort to help the company succeed.','أنا مستعد لبذل جهد إضافي لمساعدة الشركة على النجاح.','Je suis prêt(e) à fournir un effort supplémentaire pour la réussite de l’entreprise.'],
 ['Job satisfaction','Overall, I am satisfied with my job.','بشكل عام، أنا راضٍ عن وظيفتي.','Dans l’ensemble, je suis satisfait(e) de mon poste.','sat'],
 ['Job satisfaction','My job makes good use of my skills and abilities.','وظيفتي تستفيد بشكل جيد من مهاراتي وقدراتي.','Mon poste utilise bien mes compétences et mes capacités.'],
 ['Job satisfaction','I have the tools and resources I need to do my job well.','لدي الأدوات والموارد اللازمة لأداء عملي بشكل جيد.','Je dispose des outils et des ressources nécessaires pour bien faire mon travail.'],
 ['Leadership & direct manager','My manager treats me fairly and with respect.','يعاملني مديري بعدل واحترام.','Mon manager me traite avec équité et respect.'],
 ['Leadership & direct manager','My manager gives me regular, useful feedback.','يقدم لي مديري ملاحظات منتظمة ومفيدة.','Mon manager me donne un feedback régulier et utile.'],
 ['Leadership & direct manager','My manager supports my development.','يدعم مديري تطوري المهني.','Mon manager soutient mon développement.'],
 ['Company strategy & direction','I understand the company’s goals and where it is going.','أفهم أهداف الشركة واتجاهها المستقبلي.','Je comprends les objectifs de l’entreprise et sa direction.'],
 ['Company strategy & direction','I understand how my work contributes to the company’s goals.','أفهم كيف يساهم عملي في تحقيق أهداف الشركة.','Je comprends comment mon travail contribue aux objectifs de l’entreprise.'],
 ['Company strategy & direction','I trust the decisions of top management.','أثق في قرارات الإدارة العليا.','J’ai confiance dans les décisions de la direction générale.'],
 ['Internal communication','I receive the information I need to do my job on time.','أحصل على المعلومات التي أحتاجها لأداء عملي في الوقت المناسب.','Je reçois à temps les informations dont j’ai besoin pour mon travail.'],
 ['Internal communication','Important company news is shared openly with employees.','يتم مشاركة أخبار الشركة المهمة مع الموظفين بشفافية.','Les informations importantes de l’entreprise sont partagées ouvertement.'],
 ['Recruitment & onboarding','The recruitment process was clear and professional.','كانت عملية التوظيف واضحة واحترافية.','Le processus de recrutement était clair et professionnel.'],
 ['Recruitment & onboarding','My first days were well organised (induction, tools, introductions).','كانت أيامي الأولى منظمة جيدًا (التعريف، الأدوات، التعارف).','Mes premiers jours étaient bien organisés (accueil, outils, présentations).'],
 ['Recruitment & onboarding','New colleagues joining my team are the right people for the job.','الزملاء الجدد المنضمون لفريقي مناسبون لوظائفهم.','Les nouveaux collègues de mon équipe correspondent bien à leur poste.'],
 ['Compensation & benefits','I am paid fairly for the work I do.','أتقاضى أجرًا عادلًا مقابل العمل الذي أقوم به.','Je suis rémunéré(e) équitablement pour le travail que je fais.'],
 ['Compensation & benefits','My pay is fair compared to similar jobs in the market.','أجري عادل مقارنة بالوظائف المماثلة في السوق.','Ma rémunération est juste par rapport au marché.'],
 ['Compensation & benefits','The benefits (medical insurance, allowances…) meet my needs.','المزايا (التأمين الطبي، البدلات…) تلبي احتياجاتي.','Les avantages (assurance maladie, indemnités…) répondent à mes besoins.'],
 ['Payroll & personnel services','My salary is paid correctly and on time.','يتم صرف راتبي بشكل صحيح وفي موعده.','Mon salaire est versé correctement et à temps.'],
 ['Payroll & personnel services','HR letters, leaves and personnel requests are handled quickly.','يتم إنجاز الخطابات والإجازات وطلبات شؤون العاملين بسرعة.','Les attestations, congés et demandes administratives sont traités rapidement.'],
 ['Payroll & personnel services','My leave balance and personnel data are accurate.','رصيد إجازاتي وبياناتي الشخصية دقيقة.','Mon solde de congés et mes données personnelles sont exacts.'],
 ['Performance management','I know clearly how my performance is measured (KPIs).','أعرف بوضوح كيف يتم قياس أدائي (مؤشرات الأداء).','Je sais clairement comment ma performance est mesurée (KPI).'],
 ['Performance management','The performance appraisal is fair and objective.','تقييم الأداء عادل وموضوعي.','L’évaluation de la performance est juste et objective.'],
 ['Performance management','Good performance makes a real difference here (reward, growth).','الأداء المتميز يُحدث فرقًا حقيقيًا هنا (مكافأة، تطور).','La bonne performance fait une vraie différence ici (récompense, évolution).'],
 ['Learning & development','I have received the training I need to do my job well.','حصلت على التدريب الذي أحتاجه لأداء عملي بشكل جيد.','J’ai reçu la formation nécessaire pour bien faire mon travail.'],
 ['Learning & development','The trainings I attended were useful and applied in my work.','كانت التدريبات التي حضرتها مفيدة وطبقتها في عملي.','Les formations suivies étaient utiles et appliquées dans mon travail.'],
 ['Career & talent','I can see a clear career path for myself at Adamco.','أرى مسارًا وظيفيًا واضحًا لنفسي في أدامكو.','Je vois une évolution de carrière claire pour moi chez Adamco.'],
 ['Career & talent','Promotions and internal moves are fair and transparent.','الترقيات والتنقلات الداخلية عادلة وشفافة.','Les promotions et mobilités internes sont justes et transparentes.'],
 ['Organization & roles','My job description reflects what I actually do.','الوصف الوظيفي يعكس ما أقوم به فعليًا.','Ma fiche de poste reflète ce que je fais réellement.'],
 ['Organization & roles','Roles and responsibilities between departments are clear.','الأدوار والمسؤوليات بين الإدارات واضحة.','Les rôles et responsabilités entre les départements sont clairs.'],
 ['HR support & employee relations','HR is approachable and listens to employees.','الموارد البشرية قريبة من الموظفين وتستمع إليهم.','Les RH sont accessibles et à l’écoute des employés.'],
 ['HR support & employee relations','Company policies are applied fairly to everyone.','تُطبق سياسات الشركة بعدل على الجميع.','Les politiques de l’entreprise sont appliquées équitablement à tous.'],
 ['HR support & employee relations','I can raise a concern without fear of negative consequences.','أستطيع طرح أي شكوى دون خوف من عواقب سلبية.','Je peux exprimer une préoccupation sans crainte de conséquences.'],
 ['Recognition','I am recognised when I do good work.','يتم تقديري عندما أقوم بعمل جيد.','Je suis reconnu(e) lorsque je fais du bon travail.'],
 ['Teamwork & collaboration','People in my team cooperate to get the work done.','يتعاون أعضاء فريقي لإنجاز العمل.','Les membres de mon équipe coopèrent pour accomplir le travail.'],
 ['Teamwork & collaboration','Other departments support my team when we need them.','تدعم الإدارات الأخرى فريقي عند الحاجة.','Les autres départements soutiennent mon équipe quand nous en avons besoin.'],
 ['Work environment & safety','My workplace is safe, clean and comfortable.','مكان عملي آمن ونظيف ومريح.','Mon lieu de travail est sûr, propre et confortable.'],
 ['Work environment & safety','Transportation, office services and admin support work well.','المواصلات وخدمات المكتب والدعم الإداري تعمل بشكل جيد.','Le transport, les services généraux et le support administratif fonctionnent bien.'],
 ['Wellbeing & work-life balance','My workload is manageable.','حجم العمل المطلوب مني يمكن التعامل معه.','Ma charge de travail est gérable.'],
 ['Wellbeing & work-life balance','I can keep a healthy balance between work and personal life.','أستطيع الحفاظ على توازن صحي بين العمل والحياة الشخصية.','Je peux garder un bon équilibre entre vie professionnelle et vie personnelle.'],
 ['Recommend (eNPS)','How likely are you to recommend Adamco as a place to work?','ما مدى احتمال أن ترشح أدامكو كمكان للعمل لأصدقائك؟','Quelle est la probabilité que vous recommandiez Adamco comme employeur ?','nps'],
 ['Open comments','What is the one thing we should keep doing?','ما الشيء الذي يجب أن نستمر في فعله؟','Quelle est la chose que nous devons continuer à faire ?','text'],
 ['Open comments','What is the one thing HR or the company should change?','ما الشيء الذي يجب أن تغيّره الموارد البشرية أو الشركة؟','Quelle est la chose que les RH ou l’entreprise devraient changer ?','text']
];
SV_TEMPLATES.hr360={title:'Employee Engagement & HR Satisfaction Survey 2027',titleTr:{ar:'استبيان رضا الموظفين وخدمات الموارد البشرية 2027',fr:'Enquête d’engagement et de satisfaction RH 2027'},
  intro:'This confidential survey measures how you feel about Adamco Pharm and about every HR service — recruitment, pay, personnel, performance, training, careers and more. It takes about 10 minutes.',
  introTr:{ar:'هذا الاستبيان سري ويقيس رأيك في أدامكو فارم وفي كل خدمات الموارد البشرية — التوظيف، الأجور، شؤون العاملين، الأداء، التدريب، المسار الوظيفي وغيرها. يستغرق حوالي 10 دقائق.',fr:'Cette enquête confidentielle mesure votre ressenti sur Adamco Pharm et sur chaque service RH — recrutement, rémunération, administration du personnel, performance, formation, carrière… Elle prend environ 10 minutes.'},
  target:75,demo:['dept','country'],multi:true};
Object.assign(SV_ACTIONS,{
 'engagement & pride':['Share company wins and impact stories every month','Stay interviews with key talents'],
 'job satisfaction':['Tools & resources check per department','Job enrichment for roles with low skill use'],
 'leadership & direct manager':['Train managers on monthly 1-to-1 feedback','Add people-management KPIs to managers’ appraisals'],
 'company strategy & direction':['Quarterly town hall: strategy and results','Cascade company objectives to every team (BSC)'],
 'internal communication':['Monthly HR newsletter and team briefings','Clear channel for company announcements'],
 'recruitment & onboarding':['Pre-boarding and day-one checklist with IT and Admin','Refresh the induction programme'],
 'compensation & benefits':['Salary benchmarking against the market','Review the benefits package (medical, allowances)'],
 'payroll & personnel services':['Payroll accuracy check before every run','Service levels for HR letters and requests (e.g. 48 h) + self-service app'],
 'performance management':['KPI awareness sessions per department','Calibration of appraisal results before release'],
 'learning & development':['TNA-based training plan for 2027','30-day post-training follow-up with the manager'],
 'career & talent':['Publish career paths per function','Talent review and IDPs after the appraisal'],
 'organization & roles':['Update JDs with managers and employees','RACI / authority matrix awareness for all departments'],
 'hr support & employee relations':['HR open hours per site','Clear grievance procedure and follow-up'],
 'recognition':['Monthly recognition programme','Manager toolkit for day-to-day recognition'],
 'teamwork & collaboration':['Cross-department workshops on hand-offs','Team-building activity per department'],
 'work environment & safety':['Workplace and safety walk-through per site','Review transport and office services contracts'],
 'wellbeing & work-life balance':['Workload analysis for the busiest teams','Wellbeing initiatives and flexible hours where possible']});

/* helpers: text in a language */
const svLangs=s=>s.multi?SV_LANGS.map(x=>x[0]):[s.lang||'en'];
const qT=(q,L)=>(L&&L!=='en'&&q.tr&&q.tr[L])||q.text;
const dimL=(d,L)=>{if(!L||L==='en')return d;const t=DIM_TR[d];return t?(L==='ar'?t[0]:t[1]):d};
const svTitle=(s,L)=>(L&&L!=='en'&&s.titleTr&&s.titleTr[L])||s.title;
SV.vlang=SV.vlang||'en';

/* new-survey dialog: add the full HR survey and the language choice */
newSurvey=function(){
  const m=openModal({title:'New survey',wide:true,body:`<div class="rcards">${[['hr360','Engagement & HR satisfaction — complete',`${HR360.length} questions · every HR function + the company · English, عربي, Français`],['engagement','Employee engagement (short)','21 questions in 9 areas + recommend score'],['onboarding','New joiner experience','8 questions'],['training','Training evaluation','8 questions'],['blank','Blank survey','Add your own questions']].map(([k,t,d])=>`<div class="rcard" data-tp="${k}" ${k==='hr360'?'style="border-color:var(--teal)"':''}><b>${t}</b><span>${d}</span></div>`).join('')}</div>
   <div class="grid g2" style="margin-top:14px">${fld('Languages',sel('lmode',[['multi','Employee chooses: English, عربي, Français'],['en','English only'],['ar','عربي only'],['fr','Français only']],'multi'))}</div>`,foot:`<button class="btn" data-close>Cancel</button>`});
  $$('[data-tp]',m).forEach(c=>c.onclick=async()=>{const k=c.dataset.tp;const t=SV_TEMPLATES[k];const lm=$('[name=lmode]',m).value;const id='sv-'+Date.now().toString(36);
    const qs=k==='hr360'?HR360.map(([dim,en,ar,fr,type],i)=>({id:'q'+(i+1),dim,text:en,tr:{ar,fr},type:type||'likert'})):t.qs.map(([dim,text,type],i)=>({id:'q'+(i+1),dim,text,type:type||'likert'}));
    await put('surveys',id,{title:t.title,titleTr:t.titleTr||{},intro:t.intro,introTr:t.introTr||{},multi:lm==='multi',lang:lm==='multi'?'en':lm,target:t.target,demo:t.demo,anonymous:true,status:'Draft',createdAt:Date.now(),questions:qs,actions:[]});
    closeModal(m);SV.id=id;SV.tab='build';location.hash='surveys';setTimeout(()=>vSurveys($('#view')),300)});
};
/* the link carries every language */
const shortId=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
svLink=async function(s){const def={title:s.title,titleTr:s.titleTr||{},intro:s.intro,introTr:s.introTr||{},lang:s.lang||'en',langs:svLangs(s),anonymous:s.anonymous!==false,demo:s.demo||[],depts:s.depts||[],closed:s.status==='Closed',
  questions:(s.questions||[]).map(q=>({id:q.id,type:q.type,text:q.text,tr:q.tr,options:q.options,optTr:q.optTr,req:q.req}))};
  if(BE.mode==='supabase'){let sid=s.short;if(!sid){sid=shortId();await put('surveys',s._id,{...S.surveys.get(s._id)||s,short:sid})}
    await put('pubsurveys',sid,{...def,surveyId:s._id,publishedAt:Date.now()});return publicBase()+'s.html?i='+sid}
  return formLink('survey',{s:s._id,d:await FORMS.packDef(def)})};

/* survey page: “show results in” language switch + translations in the designer */
{const _vs=vSurveys;vSurveys=function(v){_vs(v);if(!SV.id)return;const s=S.surveys.get(SV.id);if(!s)return;
  const top=$('#top .row');if(top&&!$('#svl',top))top.insertAdjacentHTML('afterbegin',`<select id="svl" style="width:auto" title="Show the survey and results in">${opt(SV_LANGS,SV.vlang)}</select>`);
  const sl=$('#svl');if(sl)sl.onchange=e=>{SV.vlang=e.target.value;vSurveys(v)};
  const w=$('#svw');if(!w)return;
  if(SV.vlang==='ar')w.setAttribute('dir','rtl');else w.removeAttribute('dir');
  if(SV.tab==='build'){
    const head=w.querySelector('.card.pad');if(head&&!$('#lmode',head))head.insertAdjacentHTML('beforeend',`<div class="grid g2" style="margin-top:12px">${fld('Languages',`<select id="lmode">${opt([['multi','Employee chooses: English, عربي, Français'],['en','English only'],['ar','عربي only'],['fr','Français only']],s.multi?'multi':(s.lang||'en'))}</select>`)}<div class="muted small" style="align-self:end">${s.multi?`${(s.questions||[]).filter(q=>!(q.tr&&q.tr.ar&&q.tr.fr)).length} questions still need an Arabic or French text — press ✎ to add them.`:''}</div></div>`);
    const lm=$('#lmode',w);if(lm)lm.onchange=async e=>{const x=e.target.value;await put('surveys',s._id,{...S.surveys.get(s._id),multi:x==='multi',lang:x==='multi'?'en':x})};
    // translated question text in the list
    if(SV.vlang!=='en')$$('tr[data-i]',w).forEach(r=>{const q=s.questions[+r.dataset.i];const c=r.children;if(c[1])c[1].textContent=dimL(q.dim,SV.vlang);if(c[2]&&c[2].firstChild)c[2].firstChild.textContent=qT(q,SV.vlang)});
  }
  if(['results','gap','answers'].includes(SV.tab)&&SV.vlang!=='en')translateResults(w,s);
}}
function translateResults(w,s){ // swap English question / area labels for the chosen language
  const map=new Map;(s.questions||[]).forEach(q=>{map.set(q.text,qT(q,SV.vlang));if(q.dim)map.set(q.dim,dimL(q.dim,SV.vlang))});
  const walk=n=>{if(n.nodeType===3){const t=n.nodeValue.trim();if(t&&map.has(t))n.nodeValue=n.nodeValue.replace(t,map.get(t));return}if(n.nodeType===1&&!['SCRIPT','STYLE','INPUT','TEXTAREA','SELECT'].includes(n.tagName))n.childNodes.forEach(walk)};walk(w);
  $$('[data-tip]',w).forEach(el=>{let t=el.dataset.tip;map.forEach((v,k)=>{if(k&&t.includes(k))t=t.replace(k,v)});el.dataset.tip=t});
}
/* question editor: text in the three languages */
editQ=function(s,i,dims,save){
  const qs=s.questions||[];const q=i!=null?qs[i]:{type:'likert',dim:dims[0]||''};
  const m=openModal({title:i!=null?`Question ${i+1}`:'New question',wide:true,body:`${fld('Question — English',`<textarea name="text" rows="2">${esc(q.text||'')}</textarea>`)}<div class="grid g2" style="margin-top:10px">${fld('السؤال — عربي',`<textarea name="ar" rows="2" dir="rtl">${esc((q.tr||{}).ar||'')}</textarea>`)}${fld('Question — Français',`<textarea name="fr" rows="2">${esc((q.tr||{}).fr||'')}</textarea>`)}${fld('Type',sel('type',SV_TYPES,q.type))}${fld('Area (dimension)',`<input name="dim" list="dml" value="${esc(q.dim||'')}"><datalist id="dml">${uniq([...dims,...Object.keys(DIM_TR)]).map(d=>`<option value="${esc(d)}">`).join('')}</datalist>`)}</div><div id="opw" style="margin-top:12px" class="grid g2">${fld('Choices — English, one per line',`<textarea name="options" rows="4">${esc((q.options||[]).join('\n'))}</textarea>`)}${fld('Choices — عربي',`<textarea name="oar" rows="4" dir="rtl">${esc(((q.optTr||{}).ar||[]).join('\n'))}</textarea>`)}${fld('Choices — Français',`<textarea name="ofr" rows="4">${esc(((q.optTr||{}).fr||[]).join('\n'))}</textarea>`)}</div><label class="ck" style="margin-top:10px"><input type="checkbox" name="req" ${q.req!==false?'checked':''}> Required</label>`,foot:`<button class="btn" data-close>Cancel</button><button class="btn pri" id="ok">Save</button>`});
  const tog=()=>$('#opw',m).style.display=['choice','multi'].includes($('[name=type]',m).value)?'':'none';$('[name=type]',m).onchange=tog;tog();
  $('#ok',m).onclick=async()=>{const f=formData(m);if(!f.text){toast('Write the question in English (it is the key for the analysis)');return}const L=x=>String(x||'').split('\n').map(y=>y.trim()).filter(Boolean);
    const nq={...q,text:f.text,tr:{ar:f.ar,fr:f.fr},type:f.type,dim:f.dim,req:f.req,id:q.id||'q'+Date.now().toString(36)};if(['choice','multi'].includes(f.type)){nq.options=L(f.options);nq.optTr={ar:L(f.oar),fr:L(f.ofr)}}else{delete nq.options;delete nq.optTr}
    const a=[...qs];if(i!=null)a[i]=nq;else a.push(nq);await save(a);closeModal(m)};
};
/* Excel and PDF in the chosen language */
svExcel=function(s,rows){const L=SV.vlang;const qs=s.questions||[];const A=svAnalysis(s,rows);
  downloadXLSX(`${svTitle(s,L)} - results.xlsx`,[{name:'Summary by area',rows:A.dimRows.map(d=>({Area:dimL(d.dim,L),'Score % favourable':d.score,'Target %':A.T,Gap:d.gap}))},{name:'By question',rows:A.perQ.map(x=>({Question:qT(x.q,L),Area:dimL(x.q.dim||'',L),Type:x.q.type,Answers:x.n,Average:x.avg!=null?+x.avg.toFixed(2):'','Favourable %':x.score??'',eNPS:x.nps??''}))},{name:'By language',rows:countBy(rows,r=>(r.data||{})._lang||r.lang||'en').map(([l,n])=>({Language:l,Answers:n}))},{name:'Answers',rows:rows.map(r=>{const d=r.data||{};return {Received:new Date(r.created_at).toISOString().slice(0,16).replace('T',' '),Language:d._lang||'',Department:d._dept||'',Country:d._country||'',...Object.fromEntries(qs.map((q,i)=>[`Q${i+1} ${qT(q,L)}`.slice(0,60),q.type==='multi'?(q.options||[]).filter((_,k)=>d['q_'+q.id+'__'+k]).join(', '):(d['q_'+q.id]??'')]))}})},{name:'Action plan',rows:(s.actions||[]).map(a=>({Area:dimL(a.dim,L),Gap:a.gap??'',Action:a.action,Owner:a.owner||'',Deadline:a.deadline||'',Status:a.status||''}))}])};
