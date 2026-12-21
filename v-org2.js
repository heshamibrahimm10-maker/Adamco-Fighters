/* ============ Org Chart drawn exactly like the Visio file (positions, colours, connectors) ============ */
const PX=96; // px per inch
OG.region='Egypt HQ';
function pageInfo(p){return {region:p.region||(/niger|burkina|mali|africa/i.test(p.name)?'Africa':'Egypt HQ'),country:p.country||(/niger/i.test(p.name)?'Niger':/burkina/i.test(p.name)?'Burkina Faso':/mali/i.test(p.name)?'Mali':/africa/i.test(p.name)?'Africa – Regional':'Egypt'),proposal:p.proposal||p.group==='Proposals & old'}}
/* geometry for boxes added later in the system (hires under someone, new positions) */
function layoutPage(p){
  const nodes=p.nodes.map(n=>({...n}));const by=new Map(nodes.map(n=>[n.id,n]));const links=[...(p.links||[])];
  nodes.forEach(n=>{if(n.x!=null)return;const par=by.get(n.parent);if(!par||par.x==null){n.x=0.3;n.y=(p.pageH||8.5)-0.9;n.w=2.1;n.h=0.6;return}
    const sib=nodes.filter(s=>s.parent===par.id&&s.x!=null&&s!==n);const lowest=Math.max(par.y+par.h,...sib.map(s=>s.y+s.h));
    n.w=par.w||2.1;n.h=par.h||0.6;n.x=par.x;n.y=lowest+0.35;n.auto=true;
    links.push({id:'auto-'+n.id,pts:[[par.x+par.w/2,par.y+par.h],[par.x+par.w/2,n.y-0.12],[n.x+n.w/2,n.y-0.12],[n.x+n.w/2,n.y]],dash:false,color:'#002060',from:par.id,to:n.id})});
  const W=Math.max(p.pageW||11,...nodes.map(n=>n.x+n.w+0.3)),H=Math.max(p.pageH||8.5,...nodes.map(n=>n.y+n.h+0.3));
  return {nodes,links,W,H};
}
function boxStyle(n){
  const fill=n.fill||'#ffffff';
  const dark=(()=>{const h=fill.replace('#','');const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return (r*299+g*587+b*114)/1000<128})();
  return {fill,ink:dark?'#ffffff':(n.tcolor&&n.tcolor!=='#ffffff'?n.tcolor:'#002060'),line:n.line||'#002060'};
}
function vchartHTML(p,{edit=false}={}){
  const L=layoutPage(p);const W=L.W*PX,H=L.H*PX;
  const lines=L.links.map(k=>`<polyline points="${k.pts.map(([x,y])=>`${(x*PX).toFixed(1)},${(y*PX).toFixed(1)}`).join(' ')}" fill="none" stroke="${esc(k.color||'#002060')}" stroke-width="1.6" ${k.dash?'stroke-dasharray="7 5"':''}${k.arrowEnd===false?'':' marker-end="url(#arw)"'}${k.arrowStart?' marker-start="url(#arw)"':''}/>`).join('');
  const labels=(p.labels||[]).map(l=>{const st=`left:${l.x*PX}px;top:${l.y*PX}px;width:${l.w*PX}px;height:${l.h*PX}px`;
    if(l.kind==='logo')return `<div class="vlogo" style="${st}"><img src="logo.png" alt="Adamco Pharm"></div>`;
    if(l.kind==='header')return `<div class="vhead" style="${st};background:${esc(l.fill)};color:${esc(l.color||'#fff')}">${esc(l.text)}</div>`;
    return `<div class="vtext" style="${st};${l.fill?`background:${esc(l.fill)};border:1px solid ${esc(l.line||'#002060')};`:''}color:${esc(l.color||'#002060')};font-size:${l.size||13}px">${esc(l.text)}</div>`}).join('');
  const boxes=L.nodes.map(n=>{const s=boxStyle(n);const fresh=n.isNew&&Date.now()-n.isNew<90*864e5;
    const sub=n.kind==='vacant'?'VACANT':n.kind==='planned'?(n.plannedFor||'Planned'):n.name||'';
    return `<div class="vbox ${n.kind}${edit?' ed':''}${n.auto?' auto':''}" data-n="${esc(n.id)}" style="left:${n.x*PX}px;top:${n.y*PX}px;width:${n.w*PX}px;height:${n.h*PX}px;background:${s.fill};border-color:${s.line};color:${s.ink}">${fresh?'<span class="new">NEW</span>':''}${n.count?`<span class="ct">${n.count}</span>`:''}<div class="vt" style="font-size:${n.tsize||15}px">${esc(n.title||'')}</div>${sub?`<div class="vn" style="font-size:${n.nsize||12}px">${esc(sub)}</div>`:''}</div>`}).join('');
  return `<div class="vchart" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#002060"/></marker></defs>${lines}</svg>${labels}${boxes}</div>`;
}
function fitText(root){$$('.vbox',root).forEach(b=>{let ts=parseFloat($('.vt',b).style.fontSize)||14;const vn=$('.vn',b);let ns=vn?parseFloat(vn.style.fontSize):11;let guard=0;while((b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1)&&ts>6&&guard++<30){ts-=0.5;ns=Math.max(6,ns-0.4);$('.vt',b).style.fontSize=ts+'px';if(vn)vn.style.fontSize=ns+'px'}})}
function vOrg(v){
  const pages=list('org').sort((a,b)=>a.order-b.order);
  if(!OG.page||!S.org.get(OG.page))OG.page=(pages.find(p=>p.name==='COO Structure')||pages[0]||{})._id;
  const p=S.org.get(OG.page);
  const cur=pages.filter(x=>!pageInfo(x).proposal);const allN=cur.flatMap(x=>x.nodes);
  setTop('Org Chart','Drawn as in the Visio file — live: hires appear, leavers turn VACANT',`<button class="btn ${OG.edit?'pri':''}" id="edt">${ic('edit')}${OG.edit?'Done editing':'Edit chart'}</button><button class="btn" id="opdf">${ic('pdf')}PDF</button>`);
  const tree={};pages.forEach(x=>{const i=pageInfo(x);(tree[i.region]=tree[i.region]||{});(tree[i.region][i.country]=tree[i.region][i.country]||[]).push(x)});
  const regions=['Egypt HQ','Africa'].filter(r=>tree[r]);
  v.innerHTML=`<div class="kpis"><div class="kpi hero"><div class="l">Positions on current charts</div><div class="v">${allN.filter(n=>['person','vacant','planned'].includes(n.kind)).length}</div></div><div class="kpi"><div class="l">Filled</div><div class="v">${allN.filter(n=>n.kind==='person').length}</div></div><div class="kpi"><div class="l">Vacant</div><div class="v" style="color:var(--red)">${allN.filter(n=>n.kind==='vacant').length}</div></div><div class="kpi"><div class="l">Planned</div><div class="v" style="color:var(--gold)">${allN.filter(n=>n.kind==='planned').length}</div></div><div class="kpi"><div class="l">Added through the system</div><div class="v">${allN.filter(n=>n.isNew).length}</div></div></div>
  <div class="orgwrap"><div class="card pad orgnav">${regions.map(r=>`<div class="g" style="font-size:13px;color:var(--teal)">${esc(r)}</div>${Object.entries(tree[r]).map(([c,ps])=>`${r==='Africa'?`<div class="g" style="margin:6px 8px 2px 14px">${esc(c)}</div>`:''}${ps.map(x=>`<button data-p="${esc(x._id)}" class="${x._id===OG.page?'on':''}" style="${r==='Africa'?'padding-left:22px':''}">${esc(x.name.replace(/Commecial/,'Commercial'))}${pageInfo(x).proposal?' <span class="chip gold" style="font-size:10px;padding:0 6px">proposal</span>':''}${x.nodes.filter(n=>n.kind==='vacant').length?`<span class="v">${x.nodes.filter(n=>n.kind==='vacant').length}</span>`:''}</button>`).join('')}`).join('')}`).join('')}${OG.edit?`<button id="np" style="margin-top:8px;color:var(--teal)">${ic('plus','width="16"')} New chart page</button>`:''}</div>
  <div><div class="row" style="margin-bottom:10px"><h3 style="font-size:17px">${esc(p?p.name.replace(/Commecial/,'Commercial'):'')}</h3><span class="muted small">${p?esc(pageInfo(p).region+' · '+pageInfo(p).country):''}</span><span class="sp"></span><button class="btn sm" id="zf">Fit</button><button class="btn sm" id="zo" aria-label="Zoom out">${ic('zout')}</button><button class="btn sm" id="zi" aria-label="Zoom in">${ic('zin')}</button></div>
  <div class="orgview" id="ov" style="padding:12px"><div id="vz" style="transform-origin:0 0">${p?vchartHTML(p,{edit:OG.edit}):''}</div></div>${OG.edit?`<p class="muted small">Editing: click a box to rename it, mark it vacant, add a position under it or remove it. Drag a box to move it.</p>`:`<p class="muted small">Click a person to open their file, or a vacant seat to start hiring.</p>`}</div></div>`;
  const ov=$('#ov',v),vz=$('#vz',v),ch=$('.vchart',v);
  const apply=()=>{if(!ch)return;vz.style.transform=`scale(${OG.zoom})`;vz.style.width=ch.offsetWidth*OG.zoom+'px';vz.style.height=ch.offsetHeight*OG.zoom+'px'};
  const fit=()=>{if(!ch)return;OG.zoom=Math.min(1.3,Math.max(.25,(ov.clientWidth-26)/ch.offsetWidth));apply()};
  if(ch){fitText(ch);if(OG.fitPage!==OG.page){OG.fitPage=OG.page;fit()}else apply()}
  $$('[data-p]',v).forEach(b=>b.onclick=()=>{OG.page=b.dataset.p;vOrg(v)});
  $('#edt').onclick=()=>{OG.edit=!OG.edit;vOrg(v)};
  $('#zi',v).onclick=()=>{OG.zoom=Math.min(2,OG.zoom+.1);apply()};$('#zo',v).onclick=()=>{OG.zoom=Math.max(.2,OG.zoom-.1);apply()};$('#zf',v).onclick=fit;
  $('#opdf').onclick=()=>orgPDF(p);
  const np=$('#np',v);if(np)np.onclick=()=>newOrgPage();
  if(!p)return;
  $$('.vbox',v).forEach(el=>{el.onclick=()=>{if(el._dragged){el._dragged=false;return}nodeClick(p,el.dataset.n)};if(OG.edit)dragBox(el,p)});
}
function dragBox(el,p){
  el.onpointerdown=e=>{const sx=e.clientX,sy=e.clientY,ox=parseFloat(el.style.left),oy=parseFloat(el.style.top);let moved=false;el.setPointerCapture(e.pointerId);
    el.onpointermove=ev=>{const dx=(ev.clientX-sx)/OG.zoom,dy=(ev.clientY-sy)/OG.zoom;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved){el.style.left=ox+dx+'px';el.style.top=oy+dy+'px'}};
    el.onpointerup=async()=>{el.onpointermove=null;el.onpointerup=null;if(!moved)return;el._dragged=true;const nx=Math.round(parseFloat(el.style.left)/PX*20)/20,ny=Math.round(parseFloat(el.style.top)/PX*20)/20;const id=el.dataset.n;
      const nodes=p.nodes.map(n=>n.id===id?{...n,x:nx,y:ny,moved:true}:n);
      const by=new Map(nodes.map(n=>[n.id,n]));
      const links=(p.links||[]).map(k=>{if(k.from!==id&&k.to!==id)return k;const a=by.get(k.from),b=by.get(k.to);if(!a||!b||a.x==null||b.x==null)return k;const ax=a.x+a.w/2,ay=a.y+a.h,bx=b.x+b.w/2,by2=b.y;const my=(ay+by2)/2;return {...k,pts:by2>ay?[[ax,ay],[ax,my],[bx,my],[bx,by2]]:[[a.x+a.w,a.y+a.h/2],[b.x,b.y+b.h/2]]}});
      await put('org',p._id,{...p,nodes,links});toast('Moved')}};
}
/* hires/resignations keep using the same seats */
placeOnChart=async function(pageId,seat,{name,title,empId}){
  const p=S.org.get(pageId);if(!p||!seat)return;
  const nodes=p.nodes.map(n=>({...n}));const [mode,nid]=seat.split(':');
  if(mode==='fill'){const n=nodes.find(x=>x.id===nid);if(n){n.kind='person';n.name=name;n.title=title||n.title;n.empId=empId;n.isNew=Date.now();n.plannedFor='';if(/^#d8d8d8$/i.test(n.fill||''))n.fill='#feffff'}}
  else nodes.push({id:'n'+Date.now().toString(36),name,title,kind:'person',parent:nid,empId,isNew:Date.now(),fill:'#feffff',line:'#002060',tcolor:'#002060'});
  await put('org',pageId,{...p,nodes});
};
const _editNode=editNode;
editNode=function(p,n){_editNode(p,n);const m=modalStack[modalStack.length-1];if(!m)return;
  const add=$('#add',m);if(add)add.onclick=async()=>{await put('org',p._id,{...p,nodes:[...p.nodes,{id:'n'+Date.now().toString(36),name:'',title:'New position',kind:'vacant',parent:n.id,fill:'#d8d8d8',line:'#002060',tcolor:'#002060'}]});closeModal(m);toast('Position added under '+(n.title||n.name))};
  const ok=$('#ok',m);if(ok)ok.onclick=async()=>{const f=formData(m);if(f.kind!=='person'&&f.kind!=='group')f.name='';const fill=f.kind==='vacant'?'#d8d8d8':f.kind==='person'&&/^#d8d8d8$/i.test(n.fill||'')?'#feffff':n.fill;
    await put('org',p._id,{...p,nodes:p.nodes.map(x=>x.id===n.id?{...x,...f,count:f.count||null,parent:f.parent||null,fill}:x)});closeModal(m);toast('Chart updated')}};
orgPDF=async function(p){
  if(!p)return;toast('Preparing PDF…');
  try{await Promise.all([lib('h2c'),lib('jspdf')])}catch(e){toast('PDF library could not load');return}
  const wrap=document.createElement('div');wrap.style.cssText='position:fixed;left:-30000px;top:0;background:#fff;padding:0;color-scheme:light';
  wrap.innerHTML=vchartHTML(p);document.body.appendChild(wrap);fitText(wrap);
  try{const c=await html2canvas(wrap.firstElementChild,{scale:2,backgroundColor:'#fff'});const {jsPDF}=window.jspdf;const big=c.width>2600;const pdf=new jsPDF({unit:'pt',format:big?'a3':'a4',orientation:'landscape'});const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();const r=Math.min((pw-30)/c.width,(ph-30)/c.height);pdf.addImage(c.toDataURL('image/jpeg',.93),'JPEG',(pw-c.width*r)/2,15,c.width*r,c.height*r);await saveFile(`Org Chart - ${p.name.replace(/Commecial/,'Commercial').replace(/[^A-Za-z0-9 .-]/g,'')}.pdf`,pdf.output('blob'))}catch(e){console.error(e);toast('PDF could not be created')}finally{wrap.remove()}
};
