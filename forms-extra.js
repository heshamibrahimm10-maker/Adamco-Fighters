/* ============ Extra public forms: Survey (built in the system) · Employee self-service request ============ */
(()=>{
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* survey definition travels inside the link, compressed */
const b64u={enc:u8=>{let s='';u8.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);return Uint8Array.from(b,c=>c.charCodeAt(0))}};
async function packDef(obj){const raw=new TextEncoder().encode(JSON.stringify(obj));
  if(window.CompressionStream){try{const cs=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));const buf=new Uint8Array(await new Response(cs).arrayBuffer());return 'z'+b64u.enc(buf)}catch(e){}}
  return 'j'+b64u.enc(raw)}
async function unpackDef(s){if(!s)return null;const k=s[0],body=b64u.dec(s.slice(1));
  if(k==='z'){const ds=new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(ds).text())}
  return JSON.parse(new TextDecoder().decode(body))}
const SCALES={
  agree:{en:['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'],ar:['غير موافق بشدة','غير موافق','محايد','موافق','موافق بشدة'],fr:['Pas du tout d’accord','Pas d’accord','Neutre','D’accord','Tout à fait d’accord']},
  sat:{en:['Very dissatisfied','Dissatisfied','Neutral','Satisfied','Very satisfied'],ar:['غير راضٍ جدًا','غير راضٍ','محايد','راضٍ','راضٍ جدًا'],fr:['Très insatisfait','Insatisfait','Neutre','Satisfait','Très satisfait']}
};
const TX={en:{send:'Send',dept:'Department',country:'Country / branch',anon:'Your answers are anonymous.',choose:'Choose',yes:'Yes',no:'No',nps:'0 = not at all likely · 10 = extremely likely'},ar:{send:'إرسال',dept:'الإدارة',country:'الدولة / الفرع',anon:'إجاباتك سرية ولا يظهر اسمك.',choose:'اختر',yes:'نعم',no:'لا',nps:'0 = غير محتمل إطلاقًا · 10 = محتمل جدًا'},fr:{send:'Envoyer',dept:'Département',country:'Pays / site',anon:'Vos réponses sont anonymes.',choose:'Choisir',yes:'Oui',no:'Non',nps:'0 = pas du tout probable · 10 = très probable'}};
function surveyRender(r,lang,logo){
  const d=r.v._def||{questions:[]};const L=r.v._lang||d.lang||'en';const T=TX[L]||TX.en;const rtl=L==='ar';
  const tr=(o,base)=>(L!=='en'&&o&&o[L])||base;
  const qs=d.questions||[];let n=0;
  const demo=(d.demo||[]).map(k=>k==='dept'?`<label class="sq"><span class="sqt">${T.dept}</span>${r.sel('_dept',d.depts&&d.depts.length?d.depts:['Sales','Marketing','Finance','HR','Admin','Supply Chain','Regulatory Affairs','IT','Legal','Medical','Other'])}</label>`:k==='country'?`<label class="sq"><span class="sqt">${T.country}</span>${r.sel('_country',['Egypt','Niger','Burkina Faso','Mali'])}</label>`:'').join('');
  return `<div class="hd"><img src="${logo}" alt="Adamco Pharm"></div><div class="tt" ${rtl?'dir="rtl"':''}><b>${E(tr(d.titleTr,d.title)||'Survey')}</b></div>
  <div class="svy" ${rtl?'dir="rtl"':''}>${d.intro?`<p class="sintro">${E(tr(d.introTr,d.intro)).replace(/\n/g,'<br>')}</p>`:''}${d.anonymous!==false?`<p class="sanon">🔒 ${T.anon}</p>`:''}${demo}
  ${qs.map(q=>{const id='q_'+q.id;n++;const req=q.req!==false&&q.type!=='text';
    let body='';
    if(q.type==='likert'||q.type==='sat'){const lab=(SCALES[q.type==='sat'?'sat':'agree'][L]||SCALES.agree.en);body=`<div class="lk">${lab.map((l,i)=>r.ed?`<label class="lko"><input type="radio" name="${id}" value="${i+1}"${String(r.v[id])===String(i+1)?' checked':''}${req&&!i?' required':''}><span class="lkb">${i+1}</span><span class="lkl">${E(l)}</span></label>`:`<span class="lko ${String(r.v[id])===String(i+1)?'on':''}"><span class="lkb">${i+1}</span><span class="lkl">${E(l)}</span></span>`).join('')}</div>`}
    else if(q.type==='nps'){body=`<div class="lk nps">${Array.from({length:11},(_,i)=>r.ed?`<label class="lko"><input type="radio" name="${id}" value="${i}"${String(r.v[id])===String(i)?' checked':''}${req&&!i?' required':''}><span class="lkb">${i}</span></label>`:`<span class="lko ${String(r.v[id])===String(i)?'on':''}"><span class="lkb">${i}</span></span>`).join('')}</div><div class="muted small">${T.nps}</div>`}
    else if(q.type==='yesno'){body=`<div class="opts">${r.rd(id,'Yes',T.yes)}${r.rd(id,'No',T.no)}</div>`}
    else if(q.type==='choice'){const ol=(L!=='en'&&q.optTr&&q.optTr[L]&&q.optTr[L].length===(q.options||[]).length)?q.optTr[L]:q.options||[];body=`<div class="opts" style="flex-direction:column;align-items:flex-start">${(q.options||[]).map((o,i)=>r.rd(id,o,E(ol[i]||o))).join('')}</div>`}
    else if(q.type==='multi'){const ol=(L!=='en'&&q.optTr&&q.optTr[L]&&q.optTr[L].length===(q.options||[]).length)?q.optTr[L]:q.options||[];body=`<div class="opts" style="flex-direction:column;align-items:flex-start">${(q.options||[]).map((o,i)=>r.ck(id+'__'+i,E(ol[i]||o))).join('')}</div>`}
    else body=r.ta(id,{rows:3});
    return `<div class="sq"><span class="sqt"><b>${n}.</b> ${E(tr(q.tr,q.text))}${req?' <i style="color:#D7263D">*</i>':''}</span>${body}</div>`}).join('')}</div>`;
}
/* employee self-service request */
const ESS_TYPES=[['leave','Leave request','طلب إجازة','Demande de congé'],['letter','HR letter (salary / experience / to whom it may concern)','طلب خطاب (مفردات مرتب / خبرة / لمن يهمه الأمر)','Attestation RH'],['ticket','Travel ticket request','طلب تذكرة سفر','Demande de billet'],['update','Update my data (address, phone, family, bank)','تحديث بياناتي','Mise à jour de mes données'],['medical','Medical insurance request','طلب تأمين طبي','Assurance médicale'],['loan','Loan / advance request','طلب سلفة','Demande d’avance'],['complaint','Complaint or suggestion','شكوى أو اقتراح','Réclamation ou suggestion'],['other','Other','أخرى','Autre']];
const ESS_TX={ar:{dir:'rtl',title:'طلب خدمة ذاتية للموظف',name:'الاسم',code:'الكود',dept:'الإدارة',title2:'الوظيفة',branch:'الفرع / الدولة',mobile:'الموبايل',email:'البريد الإلكتروني',type:'نوع الطلب',from:'من',to:'إلى',days:'عدد الأيام',ltype:'نوع الإجازة',addressed:'الخطاب موجه إلى',route:'خط السير',travel:'تاريخ السفر',ret:'تاريخ العودة',amount:'المبلغ',details:'التفاصيل',lt:['اعتيادي','عارضة','مرضي','بدون أجر','أخرى']},
  en:{dir:'ltr',title:'Employee self-service request',name:'Full name',code:'Employee code',dept:'Department',title2:'Job title',branch:'Branch / country',mobile:'Mobile',email:'Email',type:'Request type',from:'From',to:'To',days:'Number of days',ltype:'Leave type',addressed:'Letter addressed to',route:'Route',travel:'Travel date',ret:'Return date',amount:'Amount',details:'Details',lt:['Annual','Casual','Sick','Unpaid','Other']},
  fr:{dir:'ltr',title:'Demande libre-service employé',name:'Nom complet',code:'Matricule',dept:'Département',title2:'Poste',branch:'Site / pays',mobile:'Mobile',email:'Email',type:'Type de demande',from:'Du',to:'Au',days:'Nombre de jours',ltype:'Type de congé',addressed:'Attestation adressée à',route:'Itinéraire',travel:'Date de départ',ret:'Date de retour',amount:'Montant',details:'Détails',lt:['Annuel','Exceptionnel','Maladie','Sans solde','Autre']}};
function essRender(r,lang,logo){
  const T=ESS_TX[lang]||ESS_TX.ar;const tl=ESS_TYPES.map(t=>lang==='ar'?t[2]:lang==='fr'?t[3]:t[1]);const row=(lab,f)=>`<tr><td class="l" style="width:34%">${lab}</td><td>${f}</td></tr>`;
  const ty=r.v.type||'';
  return `<div class="hd"><img src="${logo}" alt="Adamco Pharm"></div><div class="tt" ${T.dir==='rtl'?'dir="rtl"':''}><b>${T.title}</b></div>
  <table class="fkv" ${T.dir==='rtl'?'dir="rtl"':''}>${row(T.name,r.t('name',{req:1}))}${row(T.code,r.t('code'))}${row(T.title2,r.t('title'))}${row(T.dept,r.t('department'))}${row(T.branch,r.sel('branch',['Egypt','Niger','Burkina Faso','Mali']))}${row(T.mobile,r.t('mobile',{type:'tel',req:1}))}${row(T.email,r.t('email',{type:'email'}))}
  ${row(T.type,r.ed?`<select class="fi" name="type" required><option value=""></option>${ESS_TYPES.map((t,i)=>`<option value="${t[0]}"${ty===t[0]?' selected':''}>${E(tl[i])}</option>`).join('')}</select>`:`<span class="fv">${E(tl[ESS_TYPES.findIndex(t=>t[0]===ty)]||ty)}</span>`)}
  <tbody class="ess-x" data-for="leave">${row(T.ltype,r.sel('leaveType',T.lt))}${row(T.from,r.t('from',{type:'date'}))}${row(T.to,r.t('to',{type:'date'}))}${row(T.days,r.t('days',{type:'number',min:0}))}</tbody>
  <tbody class="ess-x" data-for="letter">${row(T.addressed,r.t('addressedTo'))}</tbody>
  <tbody class="ess-x" data-for="ticket">${row(T.route,r.t('route'))}${row(T.travel,r.t('travelDate',{type:'date'}))}${row(T.ret,r.t('returnDate',{type:'date'}))}</tbody>
  <tbody class="ess-x" data-for="loan">${row(T.amount,r.t('amount',{type:'number',min:0}))}</tbody>
  ${row(T.details,r.ta('details',{rows:4}))}</table>`;
}
FORMS.DEFS['survey']={title:'Survey',langs:{en:'English',ar:'عربي',fr:'Français'},def:'en',render:surveyRender,cls:'fsvy',summary:v=>`${(v._def&&v._def.title)||v._title||'Survey'}`,who:()=>''};
FORMS.DEFS['ess']={title:'Employee Self-Service Request',ar:'طلب خدمة ذاتية',langs:{ar:'عربي',en:'English',fr:'Français'},def:'ar',render:essRender,cls:'',summary:v=>`${v.name||'—'} · ${(ESS_TYPES.find(t=>t[0]===v.type)||[])[1]||v.type||''}${v.from?' · '+v.from+' → '+(v.to||''):''}`,who:v=>v.name};
FORMS.ESS_TYPES=ESS_TYPES;FORMS.packDef=packDef;FORMS.unpackDef=unpackDef;FORMS.SCALES=SCALES;
FORMS.essToggle=root=>{const upd=()=>{const t=(root.querySelector('[name=type]')||{}).value||'';root.querySelectorAll('.ess-x').forEach(b=>b.style.display=b.dataset.for===t?'':'none')};root.addEventListener('change',upd);upd()};
})();
