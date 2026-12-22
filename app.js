import {freshState,loadState,saveState} from './db.js';
import {makeBudgetPDF} from './pdf.js';

const $=s=>document.querySelector(s);
const uid=()=>crypto.randomUUID?.()||('id-'+Date.now()+'-'+Math.random().toString(36).slice(2));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>Number.isFinite(Number(v))?Number(v):0;
const money=v=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(number(v));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const prettyDate=d=>d?new Date(`${d}T12:00:00`).toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'numeric'}):'Sin fecha';
const nint=v=>Math.max(0,Math.floor(number(v)));
const statusNames={pendiente:'Pendiente',proceso:'En proceso',revision:'En revisión',terminado:'Terminado'};
const budgetNames={pendiente:'Pendiente',aceptado:'Aceptado',rechazado:'Rechazado'};
const statusStyle={pendiente:'gray',proceso:'green',revision:'warn',terminado:'blue'};
const icons={
 'home':'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
 'calendar':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 'users':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 'music':'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
 'chart':'<path d="M3 3v18h18"/><path d="M7 17v-6M12 17V7M17 17V4"/>',
 'settings':'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.86l.05.05-2.83 2.83-.05-.05A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .65V22h-4v-1.95A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.86.34l-.05.05-2.83-2.83.05-.05A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.65-1H2v-4h1.95A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.86l-.05-.05 2.83-2.83.05.05A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.65V2h4v1.95a1.7 1.7 0 0 0 1 .65 1.7 1.7 0 0 0 1.86-.34l.05-.05 2.83 2.83-.05.05A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 .65 1H22v4h-1.95a1.7 1.7 0 0 0-.65 1z"/>',
 'plus':'<path d="M12 5v14M5 12h14"/>','back':'<path d="m15 18-6-6 6-6"/>','next':'<path d="m9 18 6-6-6-6"/>',
 'wallet':'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M16 12h5M3 9h18"/>',
 'euro':'<path d="M17 5a8 8 0 1 0 0 14M4 10h12M4 14h12"/>','check':'<path d="m4 12 5 5L20 6"/>',
 'alert':'<path d="m12 3 10 18H2z"/><path d="M12 9v5M12 18h.01"/>',
 'clock':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>','edit':'<path d="m16 4 4 4-12 12H4v-4z"/>',
 'trash':'<path d="M3 6h18M8 6V4h8v2M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
 'download':'<path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/>',
 'upload':'<path d="M12 21V9m-5 5 5-5 5 5M4 6V3h16v3"/>',
 'file':'<path d="M6 2h9l5 5v15H6zM15 2v5h5M9 13h8M9 17h8"/>',
 'archive':'<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
 'search':'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>','shield':'<path d="m12 2 9 4v6c0 5-3 8-9 10-6-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/>',
 'phone':'<path d="M22 16.9v3a2 2 0 0 1-2.1 2A19 19 0 0 1 2.1 4.1 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7l.4 3a2 2 0 0 1-.6 1.7l-2 2a16 16 0 0 0 6.8 6.8l2-2a2 2 0 0 1 1.7-.6l3 .4a2 2 0 0 1 1.7 1.9z"/>',
 'info':'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
 'more':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 'spark':'<path d="m12 2 1.7 7.3L21 11l-7.3 1.7L12 20l-1.7-7.3L3 11l7.3-1.7z"/>',
 'receipt':'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h6"/>',
 'lock':'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
};
function icon(name,extra=''){return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.info}</svg>`;}
let state=null, ui={tab:'home',clientId:null,jobId:null,sub:'resumen',jobFilter:'activos',calView:'month',calDate:today(),year:new Date().getFullYear()},toastTimer=null,locked=true,backgroundAt=0,importMode='restore';
const getClient=id=>state.clients.find(x=>x.id===id);
const getJob=id=>state.jobs.find(x=>x.id===id);
const jobSessions=id=>state.sessions.filter(s=>s.jobId===id).sort((a,b)=>(a.date+' '+a.start).localeCompare(b.date+' '+b.start));
const jobReviews=id=>state.reviews.filter(s=>s.jobId===id).sort((a,b)=>(a.createdAt||a.date||'').localeCompare(b.createdAt||b.date||''));
const jobPayments=id=>state.payments.filter(s=>s.jobId===id).sort((a,b)=>b.date.localeCompare(a.date));
const total=j=>(j.lines||[]).reduce((s,l)=>s+Math.max(0,number(l.qty)*number(l.unitPrice)-number(l.discount)),0);
const paid=id=>jobPayments(id).reduce((s,p)=>s+number(p.amount),0);
const owing=j=>Math.max(0,total(j)-paid(j.id));
const countDone=id=>jobSessions(id).filter(s=>s.status==='realizada').length;
const countBooked=id=>jobSessions(id).filter(s=>s.status==='reservada').length;
const countReview=id=>Math.max(0,jobReviews(id).length-1);
const badge=(s,type='gray')=>`<span class="pill ${type}">${esc(s)}</span>`;
const initials=s=>String(s||'').split(' ').filter(Boolean).slice(0,2).map(p=>p[0].toUpperCase()).join('');
const empty=(title,desc,act='',label='')=>`<div class="empty">${icon('spark')}<strong>${title}</strong><p>${desc}</p>${act?`<button class="btn secondary small" data-action="${act}">${icon('plus','sm')} ${label}</button>`:''}</div>`;
const btn=(a,label,cls='secondary',data='')=>`<button class="btn ${cls} small" data-action="${a}" ${data}>${label}</button>`;
const cardMetric=(label,value,ico,action)=>`<${action==='none'?'div':'button'} class="card metric" ${action==='none'?'':`data-action="${action}"`} style="text-align:left;width:100%;border:1px solid var(--line)"><span class="metric-icon">${icon(ico)}</span><div class="label">${label}</div><strong>${value}</strong></${action==='none'?'div':'button'}>`;
const isoTime=(s)=>`${s.date} ${s.start}`;
function sessionLabel(s){const j=getJob(s.jobId),c=getClient(j?.clientId);return `${esc(c?.artistName||c?.name||'Cliente')} · ${esc(j?.title||'Trabajo')}`;}
function showToast(msg){let el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);}
async function persist(){try{await saveState(state);}catch(e){alert('No se han podido guardar los cambios: '+e.message);throw e;}}
function go(tab){ui.tab=tab;ui.clientId=null;ui.jobId=null;ui.sub='resumen';render();window.scrollTo(0,0);}
function detailClient(id){ui.tab='clients';ui.clientId=id;render();window.scrollTo(0,0);}
function detailJob(id,sub='resumen'){ui.tab='jobs';ui.jobId=id;ui.sub=sub;render();window.scrollTo(0,0);}
function render(){
 if(!state)return;
 const inner=ui.tab==='home'?renderHome():ui.tab==='calendar'?renderCalendar():ui.tab==='clients'?(ui.clientId?renderClient():renderClients()):ui.tab==='jobs'?(ui.jobId?renderJob():renderJobs()):ui.tab==='stats'?renderStats():renderSettings();
 $('#app').innerHTML=`<div class="shell"><header class="top"><div class="brand"><img alt="La Casa Anglesa Studio — Music & Prod" src="./assets/logo-cabecera.png"></div><div class="header-actions">${ui.tab==='settings'?`<button class="iconbtn" title="Volver" data-action="tab-home">${icon('home')}</button>`:`<button class="iconbtn" title="Ajustes" data-action="tab-settings">${icon('settings')}</button>`}</div></header><main>${inner}</main></div><nav class="bottomnav" aria-label="Navegación principal">${[['home','home','Inicio'],['calendar','calendar','Agenda'],['clients','users','Clientes'],['jobs','music','Trabajos'],['stats','chart','Datos']].map(([t,i,n])=>`<button class="navitem ${ui.tab===t?'active':''}" data-action="tab-${t}" aria-label="${n}">${icon(i)}<span>${n}</span></button>`).join('')}</nav>`;
}
function head(eyebrow,title,description='',action=''){return `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1 class="h1">${title}</h1>${description?`<p class="sub">${description}</p>`:''}</div>${action}</div>`;}
function section(title,link=''){return `<div class="sectiontop"><h2>${title}</h2>${link}</div>`;}
function alerts(){
 const result=[];
 for(const j of state.jobs){
  if(j.status==='terminado')continue;
  if(j.deliveryDate&&j.deliveryDate<today())result.push({icon:'calendar',type:'red',txt:`Entrega vencida: ${j.title}`,jobId:j.id});
  if(j.sessionLimit>0 && countDone(j.id)>=j.sessionLimit)result.push({icon:'calendar',type:'warn',txt:`Límite de sesiones: ${j.title}`,jobId:j.id});
  if(j.revisionLimit>0 && countReview(j.id)>=j.revisionLimit)result.push({icon:'music',type:'warn',txt:`Límite de revisiones: ${j.title}`,jobId:j.id});
  if(owing(j)>0 && j.budgetStatus==='aceptado')result.push({icon:'wallet',type:'gray',txt:`Pago pendiente: ${j.title}`,jobId:j.id});
 }
 return result;
}
function renderHome(){
 const month=today().slice(0,7);
 const received=state.payments.filter(p=>p.date.slice(0,7)===month).reduce((a,p)=>a+number(p.amount),0);
 const due=state.jobs.reduce((s,j)=>s+owing(j),0);
 const active=state.jobs.filter(j=>j.status!=='terminado');
 const upcoming=state.sessions.filter(s=>s.status==='reservada'&&s.date>=today()).sort((a,b)=>isoTime(a).localeCompare(isoTime(b))).slice(0,4);
 const notices=alerts();
 return `${head('Panel de control','Tu estudio','Todo lo importante, en un solo lugar.')}
 <div class="metric-grid">${cardMetric('Pendiente de cobro',money(due),'wallet','tab-jobs')}${cardMetric('Cobrado este mes',money(received),'euro','tab-stats')}${cardMetric('Trabajos activos',active.length,'music','tab-jobs')}${cardMetric('Por entregar',active.length,'archive','tab-jobs')}</div>
 <section class="section">${section('Próximas sesiones',`<button class="linkbtn" data-action="tab-calendar">Ver agenda ${icon('next','sm')}</button>`)}<div class="card">${upcoming.length?upcoming.map(s=>`<button class="listrow" data-action="open-session" data-id="${s.id}"><span class="avatar">${icon('calendar')}</span><span class="grow"><span class="title">${sessionLabel(s)}</span><span class="detail">${prettyDate(s.date)} · ${s.start}–${s.end}</span></span>${icon('next','sm')}</button>`).join(''):empty('Sin próximas sesiones','Cuando reserves una sesión aparecerá aquí.','new-session','Nueva sesión')}</div></section>
 <section class="section">${section(`Avisos importantes ${notices.length?badge(notices.length,'warn'):''}`)}<div class="card">${notices.length?notices.slice(0,8).map(a=>`<button class="listrow" data-action="open-job" data-id="${a.jobId}"><span class="avatar">${icon(a.icon)}</span><span class="grow"><span class="title">${esc(a.txt)}</span></span>${badge(a.type==='red'?'Atraso':a.type==='warn'?'Límite':'Cobro',a.type)}</button>`).join(''): `<div class="row" style="padding:8px 0;color:var(--green)">${icon('check')}<span class="mini">No hay avisos que revisar.</span></div>`}</div></section>
 <section class="section">${section('Accesos rápidos')}<div class="split">${btn('new-client',icon('plus','sm')+' Cliente','outline')}${btn('new-job',icon('plus','sm')+' Trabajo','outline')}${btn('new-session',icon('plus','sm')+' Sesión','outline')}${btn('new-payment',icon('plus','sm')+' Cobro','outline')}</div></section>
 ${!state.clients.length?`<section class="section"><div class="note">Tienes un archivo privado para importar los cuatro clientes iniciales. Ve a Ajustes → Importar clientes.</div></section>`:''}`;
}
function renderClients(){
 const cs=[...state.clients].sort((a,b)=>a.name.localeCompare(b.name,'es'));
 return `${head('Contactos','Clientes',`${cs.length} fichas en el estudio.`,btn('new-client',icon('plus','sm')+' Nuevo','secondary'))}
 <label class="search">${icon('search')}<input id="client-search" type="search" placeholder="Buscar artista o grupo…" aria-label="Buscar clientes"></label>
 <div class="card" id="client-results">${cs.length?cs.map(c=>`<button class="listrow" data-action="open-client" data-id="${c.id}" data-search-text="${esc((c.name+' '+(c.artistName||'')).toLocaleLowerCase('es'))}"><span class="avatar">${esc(initials(c.name))}</span><span class="grow"><span class="title">${esc(c.name)}</span><span class="detail">${esc(c.artistName||'')}${c.artistName?' · ':''}${state.jobs.filter(j=>j.clientId===c.id).length} trabajos</span></span>${icon('next','sm')}</button>`).join(''):empty('Todavía no hay clientes','Crea tu primer cliente o importa las cuatro fichas iniciales.','new-client','Crear cliente')}</div>`;
}
function renderClient(){
 const c=getClient(ui.clientId);if(!c){ui.clientId=null;return renderClients();}
 const js=state.jobs.filter(j=>j.clientId===c.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return `<button class="btn ghost small" data-action="clients-back">${icon('back','sm')} Clientes</button>${head('Ficha de cliente',esc(c.name),'',btn('edit-client',icon('edit','sm')+' Editar','outline',`data-id="${c.id}"`))}
 <div class="card"><div class="row"><span class="avatar" style="height:55px;width:55px">${esc(initials(c.name))}</span><div class="grow"><strong>${esc(c.artistName||c.name)}</strong><div class="sub">${c.artistName?esc(c.name):'Cliente del estudio'}</div></div></div>${c.phone?`<div class="lineline row">${icon('phone','sm')}<a href="tel:${esc(c.phone.replace(/[^\d+]/g,''))}">${esc(c.phone)}</a></div>`:''}${c.notes?`<div class="lineline mini muted">${esc(c.notes)}</div>`:''}</div>
 <section class="section">${section('Resumen económico')}<div class="metric-grid">${cardMetric('Contratado',money(js.reduce((a,j)=>a+total(j),0)),'receipt','none')}${cardMetric('Pendiente',money(js.reduce((a,j)=>a+owing(j),0)),'wallet','none')}</div></section>
 <section class="section">${section(`Trabajos · ${js.length}`,btn('new-job',icon('plus','sm')+' Nuevo','secondary',`data-client-id="${c.id}"`))}<div class="card">${js.length?js.map(j=>renderJobRow(j)).join(''):empty('Sin trabajos todavía','Crea el primer encargo de este cliente.','new-job','Crear trabajo')}</div></section>`;
}
function renderJobRow(j){const c=getClient(j.clientId);return `<button class="listrow" data-action="open-job" data-id="${j.id}"><span class="avatar">${icon('music')}</span><span class="grow"><span class="title">${esc(j.title)}</span><span class="detail">${esc(c?.artistName||c?.name||'Cliente eliminado')} · ${money(total(j))}</span></span>${badge(statusNames[j.status]||'Pendiente',statusStyle[j.status]||'gray')}</button>`;}
function renderJobs(){
 const groups=[['activos','Activos'],['pendiente','Pendientes'],['proceso','En proceso'],['revision','En revisión'],['terminado','Archivados'],['todos','Todos']];
 const filter=ui.jobFilter;
 const js=state.jobs.filter(j=>filter==='todos'||(filter==='activos'?j.status!=='terminado':j.status===filter)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return `${head('Producciones','Trabajos',`${state.jobs.length} encargos registrados.`,btn('new-job',icon('plus','sm')+' Nuevo'))}
 <div class="filterbar">${groups.map(([k,n])=>`<button class="chip ${filter===k?'active':''}" data-action="job-filter" data-filter="${k}">${n}</button>`).join('')}</div>
 <label class="search">${icon('search')}<input id="job-search" type="search" placeholder="Buscar trabajo o cliente…" aria-label="Buscar trabajos"></label>
 <div class="card" id="job-results">${js.length?js.map(j=>`<div data-search-text="${esc((j.title+' '+(getClient(j.clientId)?.name||'')).toLocaleLowerCase('es'))}">${renderJobRow(j)}</div>`).join(''):empty('No hay trabajos aquí','Cuando crees un nuevo encargo aparecerá en esta lista.','new-job','Crear trabajo')}</div>`;
}
function countBox(label,val,lim,unit){const over=lim>0&&val>=lim;return `<div class="card"><div class="row between"><span class="mini muted">${label}</span>${over?badge(val>lim?'Límite superado':'Límite alcanzado',val>lim?'red':'warn'):''}</div><div class="row between pad-top"><strong>${val} ${lim>0?`/ ${lim}`:''}</strong><span class="mini muted">${lim>0?unit:'Sin límite fijado'}</span></div>${lim>0?`<div class="progress ${over?'over':''}" style="margin-top:11px"><span style="width:${Math.min(100,val/lim*100)}%"></span></div>`:''}</div>`;}
function renderJob(){
 const j=getJob(ui.jobId);if(!j){ui.jobId=null;return renderJobs();}
 const c=getClient(j.clientId), t=total(j),p=paid(j.id),b=countBooked(j.id),d=countDone(j.id),r=countReview(j.id);
 const subs=[['resumen','Resumen'],['sesiones','Sesiones'],['revisiones','Revisiones'],['presupuesto','Presupuesto'],['cobros','Cobros']];
 let content='';
 if(ui.sub==='resumen'){
 content=`<div class="card"><div class="row between"><span class="mini muted">Total del trabajo</span>${badge(budgetNames[j.budgetStatus]||'Pendiente',j.budgetStatus==='aceptado'?'green':'gray')}</div><div class="row between pad-top"><strong style="font-size:26px">${money(t)}</strong><span class="mini muted">${esc(c?.name||'')}</span></div><div class="progress" style="margin-top:12px"><span style="width:${Math.min(100,t?p/t*100:0)}%"></span></div><div class="row between pad-top"><span class="mini muted">Cobrado: ${money(p)}</span><strong>Pendiente: ${money(owing(j))}</strong></div></div>
 <div class="split pad-top">${countBox('Sesiones realizadas',d,j.sessionLimit,`${b} reservadas`)}${countBox('Revisiones usadas',r,j.revisionLimit,'revisiones')}</div>
 <section class="section">${section('Información del trabajo')}<div class="card"><div class="lineline row between"><span class="muted mini">Entrega</span><strong class="mini">${j.deliveryDate?prettyDate(j.deliveryDate):'Sin fecha'}</strong></div><div class="lineline row between"><span class="muted mini">Canciones</span><strong class="mini">${j.songs?esc(j.songs.split('\n').filter(Boolean).length):'Sin detallar'}</strong></div>${j.notes?`<p class="mini muted">${esc(j.notes)}</p>`:''}<div class="row wrap pad-top">${btn('new-session',icon('plus','sm')+' Sesión','outline',`data-job-id="${j.id}"`)}${btn('new-review',icon('plus','sm')+' Revisión','outline',`data-job-id="${j.id}"`)}${btn('new-payment',icon('plus','sm')+' Cobro','outline',`data-job-id="${j.id}"`)}</div></div></section>`;
 }else if(ui.sub==='sesiones'){
 const sessions=jobSessions(j.id);content=`${section(`Sesiones · ${sessions.length}`,btn('new-session',icon('plus','sm')+' Añadir','secondary',`data-job-id="${j.id}"`))}${j.sessionLimit>0&&d>=j.sessionLimit?`<p class="note warn">Se ha alcanzado el límite acordado. Puedes continuar reservando sesiones sin cargos automáticos.</p>`:''}<div class="card">${sessions.length?sessions.map(s=>`<div class="lineline"><div class="row between"><div><strong>${prettyDate(s.date)}</strong><div class="sub">${s.start}–${s.end}</div></div>${badge(s.status==='realizada'?'Realizada':'Reservada',s.status==='realizada'?'green':'gray')}</div>${s.notes?`<p class="mini muted">${esc(s.notes)}</p>`:''}<div class="row gap8 pad-top">${btn('toggle-session',s.status==='realizada'?'Desmarcar':'Marcar realizada','outline',`data-id="${s.id}"`)}${btn('edit-session',icon('edit','sm'),'outline',`data-id="${s.id}"`)}${btn('delete-session',icon('trash','sm'),'danger',`data-id="${s.id}"`)}</div></div>`).join(''):empty('Sin sesiones','Añade las sesiones presenciales de este trabajo.','new-session','Nueva sesión')}</div>`;
 }else if(ui.sub==='revisiones'){
 const revs=jobReviews(j.id);content=`${section(`Versiones · ${revs.length}`,btn('new-review',icon('plus','sm')+' Nueva versión','secondary',`data-job-id="${j.id}"`))}${j.revisionLimit>0&&r>=j.revisionLimit?`<p class="note warn">Se ha alcanzado el límite de revisiones. Puedes seguir creando versiones; no se añadirá ningún coste automático.</p>`:''}<div class="card">${revs.length?revs.map((v,i)=>`<div class="lineline"><div class="row between"><strong>V${i+1} ${i===0?badge('Versión inicial','green'):''}</strong><span class="mini muted">${prettyDate(v.date)}</span></div>${v.notes?`<p class="mini muted">${esc(v.notes)}</p>`:''}<div class="row gap8 pad-top">${btn('edit-review',icon('edit','sm')+' Editar','outline',`data-id="${v.id}"`)}${btn('delete-review',icon('trash','sm'),'danger',`data-id="${v.id}"`)}</div></div>`).join(''):empty('Sin versiones todavía','Registra V1 cuando entregues la primera mezcla. No contará como revisión.','new-review','Añadir V1')}</div>`;
 }else if(ui.sub==='presupuesto'){
 content=`<div class="card"><div class="field"><label>Estado del presupuesto</label><select data-action="budget-status" data-id="${j.id}">${Object.entries(budgetNames).map(([v,n])=>`<option value="${v}" ${v===j.budgetStatus?'selected':''}>${n}</option>`).join('')}</select></div>${(j.lines||[]).map(l=>`<div class="lineline"><div class="row between"><strong class="mini">${esc(l.label)}</strong><strong>${money(Math.max(0,number(l.qty)*number(l.unitPrice)-number(l.discount)))}</strong></div><div class="sub">${number(l.qty)} × ${money(l.unitPrice)}${number(l.discount)>0?` · Descuento ${money(l.discount)}`:''}</div></div>`).join('')}<div class="totalbox pad-top"><span>Total</span><strong>${money(t)}</strong></div><div class="row wrap pad-top">${btn('edit-job',icon('edit','sm')+' Modificar servicios','outline',`data-id="${j.id}"`)}${btn('budget-pdf',icon('file','sm')+' Generar PDF','secondary',`data-id="${j.id}"`)}</div></div>`;
 }else{
 const ps=jobPayments(j.id);content=`<div class="totalbox pad-bottom"><span>Pendiente de cobro</span><strong>${money(owing(j))}</strong></div>${section(`Pagos registrados · ${ps.length}`,btn('new-payment',icon('plus','sm')+' Añadir cobro','secondary',`data-job-id="${j.id}"`))}<div class="card">${ps.length?ps.map(p=>`<div class="lineline"><div class="row between"><div><strong>${money(p.amount)}</strong><div class="sub">${prettyDate(p.date)} · ${esc(p.method)}</div></div><div class="row gap8">${btn('edit-payment',icon('edit','sm'),'outline',`data-id="${p.id}"`)}${btn('delete-payment',icon('trash','sm'),'danger',`data-id="${p.id}"`)}</div></div>${p.note?`<p class="mini muted">${esc(p.note)}</p>`:''}</div>`).join(''):empty('Sin pagos','Registra una señal o el primer cobro.','new-payment','Añadir cobro')}</div>`;
 }
 return `<button class="btn ghost small" data-action="jobs-back">${icon('back','sm')} Trabajos</button>${head('Encargo',esc(j.title),esc(c?.artistName||c?.name||''),btn('edit-job',icon('edit','sm')+' Editar','outline',`data-id="${j.id}"`))}
 <div class="row between" style="margin-bottom:6px"><span class="mini muted">Estado del trabajo</span><select class="status-select" data-action="job-status" data-id="${j.id}">${Object.entries(statusNames).map(([v,n])=>`<option value="${v}" ${j.status===v?'selected':''}>${n}</option>`).join('')}</select></div>
 <div class="sublinks">${subs.map(([k,n])=>`<button class="sublink ${ui.sub===k?'active':''}" data-action="job-sub" data-sub="${k}">${n}</button>`).join('')}</div>${content}`;
}
function startOfWeek(dateStr){const d=new Date(dateStr+'T12:00:00'); d.setDate(d.getDate()-((d.getDay()+6)%7));return d;}
function iso(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function stepDate(str,delta,unit){const d=new Date(str+'T12:00:00');if(unit==='month'){d.setDate(1);d.setMonth(d.getMonth()+delta);}else d.setDate(d.getDate()+(unit==='week'?7*delta:delta));return iso(d);}
function renderCalendar(){
 const d=new Date(ui.calDate+'T12:00:00');const view=ui.calView;
 const title=view==='month'?d.toLocaleDateString('es-ES',{month:'long',year:'numeric'}):view==='week'?`Semana del ${prettyDate(iso(startOfWeek(ui.calDate)))}`:prettyDate(ui.calDate);
 let cal='';
 if(view==='month'){
  const first=new Date(d.getFullYear(),d.getMonth(),1,12),offset=(first.getDay()+6)%7,days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  const slots=Math.ceil((offset+days)/7)*7;
  cal=`<div class="card"><div class="cal-grid">${['L','M','X','J','V','S','D'].map(w=>`<div class="cal-weekday">${w}</div>`).join('')}${Array.from({length:slots},(_,i)=>{const dd=i-offset+1;const date=dd>0&&dd<=days?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(dd).padStart(2,'0')}`:null;const sessions=date?state.sessions.filter(s=>s.date===date):[];return `<button class="daycell ${!date?'out':''} ${date===ui.calDate?'selected':''} ${date===today()?'today':''}" ${date?`data-action="cal-day" data-date="${date}"`:'disabled'}><span class="daynum">${date?dd:''}</span><span class="dots">${sessions.slice(0,3).map(s=>`<span class="dot ${s.status==='realizada'?'done':''}"></span>`).join('')}</span></button>`;}).join('')}</div></div>`;
 }else if(view==='week'){
  const start=startOfWeek(ui.calDate);cal=`<div class="weekday-strip">${Array.from({length:7},(_,i)=>{const day=new Date(start);day.setDate(start.getDate()+i);const val=iso(day);return `<button class="weekday-pill ${val===ui.calDate?'selected':''}" data-action="cal-day" data-date="${val}"><div class="day">${['L','M','X','J','V','S','D'][i]}</div><div class="n">${day.getDate()}</div>${state.sessions.some(s=>s.date===val)?'<span class="dot" style="display:inline-block"></span>':''}</button>`;}).join('')}</div>`;
 }
 const sessions=state.sessions.filter(s=>s.date===ui.calDate).sort((a,b)=>a.start.localeCompare(b.start));
 return `${head('Sesiones','Calendario','Reservas de tus clientes.',btn('new-session',icon('plus','sm')+' Sesión'))}
 <div class="filterbar">${[['month','Mes'],['week','Semana'],['day','Día']].map(([k,v])=>`<button class="chip ${view===k?'active':''}" data-action="cal-view" data-view="${k}">${v}</button>`).join('')}</div>
 <div class="calendar-toolbar"><strong style="text-transform:capitalize">${title}</strong><div class="calendar-controls"><button class="calendar-btn" data-action="cal-prev" aria-label="Anterior">${icon('back','sm')}</button><button class="calendar-btn" data-action="cal-today" aria-label="Hoy">Hoy</button><button class="calendar-btn" data-action="cal-next" aria-label="Siguiente">${icon('next','sm')}</button></div></div>
 ${cal}<section class="section">${section(`Sesiones · ${prettyDate(ui.calDate)}`)}<div class="card">${sessions.length?sessions.map(s=>`<div class="timeline-row"><span class="timeline-time">${s.start}<div class="tiny muted">${s.end}</div></span><div class="timeline-content"><strong>${sessionLabel(s)}</strong><div class="row between pad-top">${badge(s.status==='realizada'?'Realizada':'Reservada',s.status==='realizada'?'green':'gray')}<div class="row gap8">${btn('toggle-session',s.status==='realizada'?icon('check','sm'):icon('check','sm')+' Hecha','outline',`data-id="${s.id}"`)}${btn('edit-session',icon('edit','sm'),'outline',`data-id="${s.id}"`)}${btn('delete-session',icon('trash','sm'),'danger',`data-id="${s.id}"`)}</div></div></div></div>`).join(''):empty('Sin sesiones este día','Selecciona otro día o crea una nueva reserva.','new-session','Nueva sesión')}</div></section>`;
}
function renderStats(){
 const year=ui.year,monthly=Array.from({length:12},()=>0);
 for(const p of state.payments){if(Number(p.date.slice(0,4))===year)monthly[Number(p.date.slice(5,7))-1]+=number(p.amount);}
 const max=Math.max(...monthly,1);const tot=monthly.reduce((a,b)=>a+b,0);
 const count=state.jobs.filter(j=>j.status==='terminado'&&String(j.archivedAt||'').slice(0,4)===String(year)).length;
 const years=[year-2,year-1,year,year+1];
 const yearly=years.map(y=>state.payments.filter(p=>Number(p.date.slice(0,4))===y).reduce((a,p)=>a+number(p.amount),0));const yearlyMax=Math.max(...yearly,1);
 function bars(data,labels,limit){return `<div class="bar-chart">${data.map((v,i)=>`<div class="baritem"><span class="barmoney">${v?Math.round(v)+'€':''}</span><span class="bar" style="height:${Math.max(3,Math.round(v/limit*100))}%"></span><span class="lab">${labels[i]}</span></div>`).join('')}</div>`;}
 return `${head('Resultados','Estadísticas','Ingresos realmente cobrados y trabajos terminados.')}
 <div class="card"><div class="row between"><span class="h2">Ingresos por mes</span><div class="calendar-controls"><button class="calendar-btn" data-action="stats-year-prev">${icon('back','sm')}</button><button class="calendar-btn" data-action="stats-year-next">${icon('next','sm')}</button></div></div><div class="row between pad-top"><strong style="font-size:25px">${money(tot)}</strong>${badge(year,'green')}</div>${bars(monthly,['E','F','M','A','M','J','J','A','S','O','N','D'],max)}</div>
 <section class="section"><div class="card"><div class="sectiontop"><h2>Ingresos anuales</h2></div>${bars(yearly,years,yearlyMax)}</div></section>
 <section class="section"><div class="card"><div class="row between"><div><div class="mini muted">Trabajos terminados en ${year}</div><strong style="font-size:30px">${count}</strong></div><span class="metric-icon">${icon('archive')}</span></div></div></section>`;
}
function renderSettings(){
 const s=state.settings;
 return `${head('Personalización','Ajustes','Catálogo, presupuestos, seguridad y tus datos.')}
 <section class="card"><div class="row between"><strong>Datos del estudio</strong>${btn('edit-settings',icon('edit','sm')+' Editar','outline')}</div><img src="./assets/logo-cabecera.png" alt="Logotipo La Casa Anglesa" style="width:220px;max-width:100%;margin:16px 0"><div class="mini muted">${esc(s.studioName||'La Casa Anglesa Studio')}<br>${esc(s.studioContact||'Sin contacto configurado')}</div></section>
 <section class="section">${section('Catálogo de servicios',btn('new-service',icon('plus','sm')+' Añadir'))}<div class="card">${state.services.map(serv=>`<div class="lineline row between"><div class="grow"><strong>${esc(serv.name)}</strong><div class="sub">${nint(serv.sessionLimit)} sesiones · ${nint(serv.revisionLimit)} revisiones</div></div><strong>${money(serv.price)}</strong>${btn('edit-service',icon('edit','sm'),'outline',`data-id="${serv.id}"`)}${btn('delete-service',icon('trash','sm'),'danger',`data-id="${serv.id}"`)}</div>`).join('')}</div></section>
 <section class="section">${section('Seguridad')}<div class="card"><div class="row between"><span class="mini">PIN de acceso al abrir</span>${badge(s.security?'Activado':'Sin configurar',s.security?'green':'warn')}</div><p class="sub">El acceso biométrico de iOS requiere una validación independiente. De momento utilizamos PIN de 6 cifras.</p><div class="row pad-top">${btn('change-pin',icon('lock','sm')+' Cambiar PIN','outline')}${btn('lock-now',icon('shield','sm')+' Bloquear','secondary')}</div></div></section>
 <section class="section">${section('Copias de seguridad')}<div class="card"><p class="sub" style="margin-top:0">Los datos viven en este iPhone. Exporta una copia JSON a Archivos de forma periódica. Al restaurar se sustituirán todos los datos tras confirmarlo.</p><div class="row wrap pad-top">${btn('export-backup',icon('download','sm')+' Exportar JSON','secondary')}${btn('restore-backup',icon('upload','sm')+' Restaurar JSON','outline')}${btn('seed-clients',icon('users','sm')+' Importar clientes','outline')}</div></div></section>
 <section class="section">${section('Instalación y conexión')}<div class="card"><div class="privacy-mark">${icon('shield','sm')} Los datos del estudio no se envían a ningún servidor.</div><p class="sub">${navigator.onLine?'Conexión de red disponible.':'Sin conexión. Puedes seguir utilizando la aplicación.'}</p><p class="sub">Service Worker: ${'serviceWorker' in navigator?(navigator.serviceWorker.controller?'activo':'preparando caché offline'):'no disponible en este contexto'}</p><p class="sub">Versión 2.0 · Primera edición</p><p class="sub">Para instalar desde Safari: Compartir → Añadir a pantalla de inicio. La primera carga requiere una dirección HTTPS.</p></div></section>`;
}
function openModal(title,content,subtitle=''){
 $('#modal-root').innerHTML=`<div class="modal-layer" data-modal-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheethead"><div><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div><button class="sheetclose" data-action="close-modal" aria-label="Cerrar">×</button></div>${content}</div></div>`;
 const el=$('#modal-root .sheet'); if(el)el.scrollTop=0;
}
function closeModal(){$('#modal-root').innerHTML='';}
function fInput(name,label,value='',type='text',extra=''){return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;}
function fArea(name,label,value='',extra=''){return `<div class="field"><label>${label}</label><textarea name="${name}" ${extra}>${esc(value)}</textarea></div>`;}
const formEnd=(label='Guardar')=>`<div class="formfooter"><button class="btn outline" type="button" data-action="close-modal">Cancelar</button><button class="btn" type="submit">${label}</button></div>`;
function clientForm(id=null){const c=id?getClient(id):null;openModal(c?'Editar cliente':'Nuevo cliente',`<form data-form="client" data-id="${id||''}">${fInput('name','Nombre del cliente *',c?.name||'','text','required maxlength="100"')}${fInput('artistName','Nombre artístico (opcional)',c?.artistName||'','text','maxlength="100"')}${fInput('phone','Teléfono',c?.phone||'','tel','maxlength="30"')}${fArea('notes','Observaciones',c?.notes||'')}${formEnd()}</form>`);}
function lineEditor(l={}){
 const id=uid();
 return `<div class="service-line" data-service-line data-key="${id}"><div class="row between pad-bottom"><strong class="mini">Servicio</strong><button type="button" class="linkbtn" data-action="remove-line" data-key="${id}">${icon('trash','sm')} Quitar</button></div><div class="field"><label>Seleccionar del catálogo</label><select data-action="pick-service"><option value="">Personalizado / selecciona…</option>${state.services.map(s=>`<option value="${esc(s.id)}" ${l.serviceId===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>${fInput('line-label','Concepto *',l.label||'','text','required maxlength="150"')}<div class="line-form-grid">${fInput('line-qty','Cantidad',l.qty??1,'number','min="0.01" step="0.01" required')}${fInput('line-price','Precio (€)',l.unitPrice??0,'number','min="0" step="0.01" required')}${fInput('line-discount','Dto. (€)',l.discount??0,'number','min="0" step="0.01"')}</div></div>`;
}
function jobForm(id=null,clientId=''){
 const j=id?getJob(id):null; const clients=[...state.clients].sort((a,b)=>a.name.localeCompare(b.name));
 if(!clients.length){showToast('Primero crea un cliente');clientForm();return;}
 const lines=j?.lines?.length?j.lines:[{}];const c=clientId||j?.clientId||clients[0].id;
 const html=`<form data-form="job" data-id="${id||''}"><div class="field"><label>Cliente *</label><select name="clientId" required>${clients.map(x=>`<option value="${x.id}" ${x.id===c?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
 ${fInput('title','Nombre del trabajo *',j?.title||'','text','required maxlength="120"')}${fArea('songs','Canciones incluidas (una por línea)',j?.songs||'')}
 <div class="sectiontop"><h2>Servicios contratados</h2><button class="btn small secondary" type="button" data-action="add-line">${icon('plus','sm')} Añadir</button></div><div id="job-lines">${lines.map(lineEditor).join('')}</div>
 <div class="formcols">${fInput('sessionLimit','Límite de sesiones',j?.sessionLimit??0,'number','min="0" step="1" required')}${fInput('revisionLimit','Límite de revisiones',j?.revisionLimit??0,'number','min="0" step="1" required')}</div><div class="note pad-bottom" style="margin-bottom:13px">El valor 0 indica que todavía no has definido un límite. Los excesos mostrarán avisos, pero no cobrarán automáticamente.</div>
 ${fInput('deliveryDate','Fecha de entrega (opcional)',j?.deliveryDate||'','date')}${fArea('notes','Observaciones',j?.notes||'')}${formEnd('Guardar trabajo')}</form>`;
 openModal(j?'Editar trabajo':'Nuevo trabajo',html,'Precios por proyecto, no por horas.');
}
function sessionForm(id=null,jobId=''){
 if(!state.jobs.length){showToast('Crea un trabajo primero');jobForm();return;}
 const s=id?state.sessions.find(x=>x.id===id):null;const chosen=jobId||s?.jobId||state.jobs.find(x=>x.status!=='terminado')?.id||state.jobs[0].id;
 const jobs=state.jobs.filter(j=>j.status!=='terminado'||j.id===chosen);
 openModal(s?'Editar sesión':'Nueva sesión',`<form data-form="session" data-id="${id||''}"><div class="field"><label>Trabajo del cliente</label><select name="jobId">${jobs.map(j=>`<option value="${j.id}" ${j.id===chosen?'selected':''}>${esc(getClient(j.clientId)?.name||'')} · ${esc(j.title)}</option>`).join('')}</select></div>${fInput('date','Fecha',s?.date||ui.calDate||today(),'date','required')}<div class="formcols">${fInput('start','Hora de inicio',s?.start||'10:00','time','required')}${fInput('end','Hora de fin',s?.end||'14:00','time','required')}</div><div class="field"><label>Estado</label><select name="status"><option value="reservada" ${s?.status==='realizada'?'':'selected'}>Reservada</option><option value="realizada" ${s?.status==='realizada'?'selected':''}>Realizada</option></select></div>${fArea('notes','Observaciones',s?.notes||'')}${formEnd()}</form>`);
}
function reviewForm(id=null,jobId=''){
 if(!state.jobs.length){showToast('Primero crea un trabajo');return;}
 const rev=id?state.reviews.find(x=>x.id===id):null;const chosen=jobId||rev?.jobId||ui.jobId||state.jobs[0].id;
 openModal(rev?'Editar versión':'Nueva versión de mezcla',`<form data-form="review" data-id="${id||''}"><div class="field"><label>Trabajo</label><select name="jobId">${state.jobs.map(j=>`<option value="${j.id}" ${chosen===j.id?'selected':''}>${esc(j.title)} · ${esc(getClient(j.clientId)?.name||'')}</option>`).join('')}</select></div>${fInput('date','Fecha',rev?.date||today(),'date','required')}${fArea('notes','Observaciones de esta versión',rev?.notes||'')}${formEnd()}</form>`,'La primera versión V1 no cuenta como revisión.');
}
function paymentForm(id=null,jobId=''){
 if(!state.jobs.length){showToast('Primero crea un trabajo');return;}
 const p=id?state.payments.find(x=>x.id===id):null;const chosen=jobId||p?.jobId||ui.jobId||state.jobs[0].id;
 openModal(p?'Editar cobro':'Añadir cobro',`<form data-form="payment" data-id="${id||''}"><div class="field"><label>Trabajo</label><select name="jobId">${state.jobs.map(j=>`<option value="${j.id}" ${chosen===j.id?'selected':''}>${esc(j.title)} · ${esc(getClient(j.clientId)?.name||'')}</option>`).join('')}</select></div>${fInput('amount','Importe (€)',p?.amount??'','number','required min="0.01" step="0.01"')}${fInput('date','Fecha de cobro',p?.date||today(),'date','required')}<div class="field"><label>Método de pago</label><select name="method"><option ${p?.method==='Efectivo'?'selected':''}>Efectivo</option><option ${p?.method==='Bizum'?'selected':''}>Bizum</option></select></div>${fArea('note','Observaciones',p?.note||'')}${formEnd('Guardar cobro')}</form>`);
}
function serviceForm(id=null){const s=id?state.services.find(x=>x.id===id):null;openModal(s?'Editar servicio':'Nuevo servicio',`<form data-form="service" data-id="${id||''}">${fInput('name','Nombre del servicio',s?.name||'','text','required maxlength="120"')}${fInput('price','Precio de catálogo (€)',s?.price??'','number','required min="0" step="0.01"')}<div class="formcols">${fInput('sessionLimit','Sesiones por defecto',s?.sessionLimit??0,'number','required min="0" step="1"')}${fInput('revisionLimit','Revisiones por defecto',s?.revisionLimit??0,'number','required min="0" step="1"')}</div><div class="note">Los cambios afectan a nuevos trabajos, no a encargos ya guardados.</div>${formEnd()}</form>`);}
function studioForm(){const s=state.settings;openModal('Datos del estudio',`<form data-form="settings">${fInput('studioName','Nombre del estudio',s.studioName,'text','required')}${fArea('studioContact','Contacto que aparece en el PDF',s.studioContact||'')}${fArea('conditions','Condiciones en catalán del presupuesto',s.conditions||'')}${formEnd()}</form>`);}
function fromForm(f){return new FormData(f);}
async function saveForm(f){
 const d=fromForm(f),id=f.dataset.id;
 switch(f.dataset.form){
 case 'client':{
  const name=String(d.get('name')||'').trim();if(!name)throw Error('Indica el nombre del cliente');
  const obj={id:id||uid(),name,artistName:String(d.get('artistName')||'').trim(),phone:String(d.get('phone')||'').trim(),notes:String(d.get('notes')||'').trim()};
  if(id){const i=state.clients.findIndex(c=>c.id===id);if(i<0)throw Error('Cliente no encontrado');state.clients[i]=obj;}
  else state.clients.push(obj);
  await persist();closeModal();detailClient(obj.id);showToast('Cliente guardado');break;
 }
 case 'job':{
  const lines=[...f.querySelectorAll('[data-service-line]')].map(row=>{
   const field=n=>row.querySelector(`[name="${n}"]`)?.value;
   const serviceId=row.querySelector('select[data-action="pick-service"]')?.value||'';
   return {id:uid(),serviceId,label:String(field('line-label')||'').trim(),qty:Number(field('line-qty')),unitPrice:Number(field('line-price')),discount:Number(field('line-discount'))};
  });
  if(!lines.length)throw Error('Añade al menos un servicio');
  if(lines.some(l=>!l.label||!Number.isFinite(l.qty)||l.qty<=0||!Number.isFinite(l.unitPrice)||l.unitPrice<0||!Number.isFinite(l.discount)||l.discount<0||l.discount>l.qty*l.unitPrice))throw Error('Revisa cantidades, precios y descuentos (no pueden superar el importe de su concepto)');
  const j=id?getJob(id):null,now=new Date().toISOString();
  const obj={id:id||uid(),clientId:String(d.get('clientId')),title:String(d.get('title')||'').trim(),songs:String(d.get('songs')||'').trim(),lines,sessionLimit:nint(d.get('sessionLimit')),revisionLimit:nint(d.get('revisionLimit')),deliveryDate:String(d.get('deliveryDate')||''),notes:String(d.get('notes')||'').trim(),status:j?.status||'pendiente',budgetStatus:j?.budgetStatus||'pendiente',archivedAt:j?.archivedAt||null,createdAt:j?.createdAt||now,updatedAt:now};
  if(!obj.title)throw Error('Indica un nombre para el trabajo');
  if(!getClient(obj.clientId))throw Error('Selecciona un cliente válido');
  if(id){const idx=state.jobs.findIndex(x=>x.id===id);if(idx<0)throw Error('Trabajo no encontrado');state.jobs[idx]=obj;}else state.jobs.push(obj);
  await persist();closeModal();detailJob(obj.id);showToast('Trabajo guardado');break;
 }
 case 'session':{
  const jobId=String(d.get('jobId')),start=String(d.get('start')),end=String(d.get('end')),date=String(d.get('date'));
  if(!getJob(jobId))throw Error('Selecciona un trabajo');
  if(!date||!start||!end||start>=end)throw Error('La hora final debe ser posterior al inicio');
  const overlapping=state.sessions.find(s=>s.id!==id&&s.date===date&&start<s.end&&end>s.start);
  if(overlapping&&!confirm('Esta sesión coincide con otra reserva. ¿Quieres guardarla igualmente?'))return;
  const old=id?state.sessions.find(x=>x.id===id):null;
  const obj={id:id||uid(),jobId,date,start,end,status:String(d.get('status')||'reservada'),notes:String(d.get('notes')||'').trim(),createdAt:old?.createdAt||new Date().toISOString()};
  if(id){const i=state.sessions.findIndex(x=>x.id===id);state.sessions[i]=obj;}else state.sessions.push(obj);
  await persist();closeModal();ui.calDate=date;render();showToast('Sesión guardada');
  const j=getJob(jobId);
  if(j.sessionLimit>0&&countDone(jobId)>=j.sessionLimit)showToast('Atención: límite de sesiones alcanzado');
  break;
 }
 case 'review':{
  const jobId=String(d.get('jobId'));
  if(!getJob(jobId))throw Error('Trabajo no encontrado');
  const old=id?state.reviews.find(x=>x.id===id):null;
  const obj={id:id||uid(),jobId,date:String(d.get('date')||today()),notes:String(d.get('notes')||'').trim(),createdAt:old?.createdAt||new Date().toISOString()};
  if(id){const i=state.reviews.findIndex(x=>x.id===id);state.reviews[i]=obj;}else state.reviews.push(obj);
  await persist();closeModal();if(ui.tab==='jobs'&&ui.jobId===jobId)ui.sub='revisiones';render();showToast('Versión guardada');
  if(getJob(jobId).revisionLimit>0&&countReview(jobId)>=getJob(jobId).revisionLimit)showToast('Atención: límite de revisiones alcanzado');
  break;
 }
 case 'payment':{
  const jobId=String(d.get('jobId')),amount=Number(d.get('amount'));
  if(!getJob(jobId)||!Number.isFinite(amount)||amount<=0)throw Error('Revisa el importe y el trabajo');
  const existing=id?state.payments.find(p=>p.id===id):null;
  const other=paid(jobId)-(existing?.jobId===jobId?number(existing.amount):0);
  if(other+amount>total(getJob(jobId))+.00001&&!confirm('Este cobro superará el total del trabajo. ¿Quieres guardarlo igualmente?'))return;
  const obj={id:id||uid(),jobId,amount:Math.round(amount*100)/100,date:String(d.get('date')||today()),method:String(d.get('method')||'Efectivo'),note:String(d.get('note')||'').trim()};
  if(id){const i=state.payments.findIndex(p=>p.id===id);state.payments[i]=obj;}else state.payments.push(obj);
  await persist();closeModal();if(ui.tab==='jobs'&&ui.jobId===jobId)ui.sub='cobros';render();showToast('Cobro guardado');break;
 }
 case 'service':{
  const obj={id:id||uid(),name:String(d.get('name')||'').trim(),price:Number(d.get('price')),sessionLimit:nint(d.get('sessionLimit')),revisionLimit:nint(d.get('revisionLimit'))};
  if(!obj.name||!Number.isFinite(obj.price)||obj.price<0)throw Error('Indica un servicio y precio válido');
  if(id){const i=state.services.findIndex(s=>s.id===id);state.services[i]=obj;}else state.services.push(obj);
  await persist();closeModal();render();showToast('Catálogo actualizado');break;
 }
 case 'settings':{
  state.settings.studioName=String(d.get('studioName')||'').trim()||'La Casa Anglesa Studio';
  state.settings.studioContact=String(d.get('studioContact')||'').trim();
  state.settings.conditions=String(d.get('conditions')||'').trim();
  await persist();closeModal();render();showToast('Ajustes guardados');break;
 }
 }
}
function bytesToHex(a){return [...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function hashPin(pin,salt,iterations=160000){
 if(!crypto.subtle)throw new Error('El PIN necesita HTTPS o localhost');
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt.match(/.{2}/g).map(h=>parseInt(h,16))),iterations},key,256);
 return bytesToHex(bits);
}
function securityUI(mode='unlock',error=''){
 const exists=!!state.settings.security;
 if(mode==='unlock'&&!exists)mode='setup';
 const root=$('#security-root');
 root.innerHTML=`<div class="security-backdrop"><div class="security-panel"><img src="./assets/logo-cabecera.png" alt="La Casa Anglesa Studio"><h1>${mode==='setup'?'Protege tu estudio':mode==='change'?'Cambiar el PIN':'Bienvenido de nuevo'}</h1><p>${mode==='setup'?'Crea un PIN local de seis cifras. Se pedirá al abrir la aplicación.':'Introduce tu PIN para acceder a los datos del estudio.'}</p><form data-form="pin" data-mode="${mode}"><div class="field"><label>${mode==='change'?'PIN actual':'PIN de 6 cifras'}</label><input name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" minlength="6" maxlength="6" required></div>${mode!=='unlock'?`<div class="field"><label>${mode==='change'?'Nuevo PIN de 6 cifras':'Repite el PIN'}</label><input name="confirmPin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6}" minlength="6" maxlength="6" required></div>`:''}<div class="security-err" role="alert">${esc(error)}</div><button class="btn wide" type="submit">${mode==='setup'?'Crear PIN':mode==='change'?'Cambiar PIN':'Desbloquear'}</button></form><p style="margin-top:19px" class="tiny">Los datos se guardan en este dispositivo. Haz copias de seguridad JSON con regularidad.</p>${mode==='change'?`<button class="linkbtn" data-action="security-cancel">Cancelar</button>`:''}</div></div>`;
 root.querySelector('input')?.focus();
}
function lock(){locked=true;securityUI('unlock');}
async function pinSubmit(f){
 const d=fromForm(f),mode=f.dataset.mode,pin=String(d.get('pin')),second=String(d.get('confirmPin')||'');
 try{
 if(!/^\d{6}$/.test(pin))throw Error('El PIN debe tener exactamente seis cifras.');
 if(mode==='unlock'){
  const sec=state.settings.security;
  if(!sec||await hashPin(pin,sec.salt,sec.iterations)!==sec.hash)throw Error('PIN incorrecto.');
 }else if(mode==='setup'){
  if(pin!==second)throw Error('Los dos PIN deben coincidir.');
  const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16))),iterations=160000;
  state.settings.security={salt,iterations,hash:await hashPin(pin,salt,iterations)};
  await persist();
 }else if(mode==='change'){
  const sec=state.settings.security;
  if(await hashPin(pin,sec.salt,sec.iterations)!==sec.hash)throw Error('PIN actual incorrecto.');
  if(!/^\d{6}$/.test(second))throw Error('El nuevo PIN debe tener seis cifras.');
  const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16))),iterations=160000;
  state.settings.security={salt,iterations,hash:await hashPin(second,salt,iterations)};
  await persist();
 }
 locked=false;$('#security-root').innerHTML='';render();showToast(mode==='setup'?'PIN configurado':mode==='change'?'PIN actualizado':'Acceso correcto');
 }catch(e){securityUI(mode,e.message);}
}
function exportBackup(){
 const settings={...state.settings,security:null}; // Un PIN local nunca debe salir en la copia.
 const data={backupFormat:'LaCasaAnglesaStudio2',createdAt:new Date().toISOString(),state:{...state,settings}};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 download(blob,`LaCasaAnglesa_Copia_${today()}.json`);
 showToast('Copia preparada. Guárdala en Archivos.');
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);}
function importFile(mode){importMode=mode;const inp=$('#import-file');inp.value='';inp.click();}
async function handleImport(file){
 if(!file)return;
 if(file.size>15*1024*1024)throw Error('Archivo demasiado grande (máximo 15 MB).');
 const data=JSON.parse(await file.text());
 if(importMode==='seed'){
  if(data.type!=='lacasa-client-seed'||!Array.isArray(data.clients))throw Error('Selecciona el archivo de clientes iniciales.');
  let count=0;
  for(const c of data.clients){
   if(typeof c.name!=='string'||!c.name.trim())continue;
   if(state.clients.some(x=>x.name.trim().toLocaleLowerCase('es')===c.name.trim().toLocaleLowerCase('es')))continue;
   state.clients.push({id:uid(),name:c.name.trim(),artistName:String(c.artistName||''),phone:String(c.phone||''),notes:String(c.notes||'')});count++;
  }
  await persist();render();showToast(count+' clientes importados');return;
 }
 if(data.backupFormat!=='LaCasaAnglesaStudio2'||!data.state||!Array.isArray(data.state.clients)||!Array.isArray(data.state.jobs)||!Array.isArray(data.state.sessions)||!Array.isArray(data.state.reviews)||!Array.isArray(data.state.payments)||!Array.isArray(data.state.services))throw Error('Este archivo no es una copia válida de la aplicación.');
 const backup=data.state;
 if(!confirm(`¿Sustituir TODOS los datos actuales por la copia del ${prettyDate((data.createdAt||'').slice(0,10))}? Esta operación no se puede deshacer.`))return;
 const security=state.settings.security;
 const fresh=freshState();
 state={schemaVersion:2,clients:backup.clients,jobs:backup.jobs,sessions:backup.sessions,reviews:backup.reviews,payments:backup.payments,services:backup.services,settings:{...fresh.settings,...(backup.settings||{}),security}};
 await persist();go('home');showToast('Copia restaurada correctamente');
}
async function generatePDF(id){
 const j=getJob(id);if(!j)return;
 try{
  showToast('Preparando presupuesto…');
  const blob=await makeBudgetPDF(state,j);
  const name=`Pressupost_${(getClient(j.clientId)?.name||'Client').replace(/[^a-zA-Z0-9À-ÿ_-]/g,'_')}_${j.title.replace(/[^a-zA-Z0-9À-ÿ_-]/g,'_')}.pdf`;
  // El navegador permite guardar/compartir el documento. No se envía al servidor.
  const file=new File([blob],name,{type:'application/pdf'});
  if(navigator.canShare?.({files:[file]})&&navigator.share){
   try{await navigator.share({files:[file],title:'Pressupost · La Casa Anglesa Studio'});return;}catch(e){if(e.name==='AbortError')return;}
  }
  download(blob,name);showToast('Presupuesto PDF generado');
 }catch(e){alert('No se pudo generar el PDF: '+e.message);}
}
function restoreUI(){closeModal();render();}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement)||!f.dataset.form)return;
 e.preventDefault();
 const submit=f.querySelector('button[type="submit"]');if(submit)submit.disabled=true;
 try{if(f.dataset.form==='pin')await pinSubmit(f);else await saveForm(f);}catch(err){alert(err.message||String(err));}finally{if(submit?.isConnected)submit.disabled=false;}
});
document.addEventListener('click',async e=>{
 if(e.target?.matches?.('[data-modal-backdrop]')){closeModal();return;}
 const target=e.target.closest?.('[data-action]');if(!target)return;
 const action=target.dataset.action,id=target.dataset.id,jobId=target.dataset.jobId;
 if(locked&&!action.startsWith('security-'))return;
 try{
 if(action.startsWith('tab-')){go(action.slice(4));return;}
 switch(action){
 case 'none':break;
 case 'close-modal':closeModal();break;
 case 'clients-back':ui.clientId=null;render();break;
 case 'jobs-back':ui.jobId=null;render();break;
 case 'open-client':detailClient(id);break;
 case 'open-job':detailJob(id);break;
 case 'open-session':sessionForm(id);break;
 case 'new-client':clientForm();break;
 case 'edit-client':clientForm(id);break;
 case 'new-job':jobForm(null,target.dataset.clientId||ui.clientId||'');break;
 case 'edit-job':jobForm(id);break;
 case 'job-filter':ui.jobFilter=target.dataset.filter;render();break;
 case 'job-sub':ui.sub=target.dataset.sub;render();break;
 case 'new-session':sessionForm(null,jobId||ui.jobId||'');break;
 case 'edit-session':sessionForm(id);break;
 case 'new-review':reviewForm(null,jobId||ui.jobId||'');break;
 case 'edit-review':reviewForm(id);break;
 case 'new-payment':paymentForm(null,jobId||ui.jobId||'');break;
 case 'edit-payment':paymentForm(id);break;
 case 'new-service':serviceForm();break;
 case 'edit-service':serviceForm(id);break;
 case 'edit-settings':studioForm();break;
 case 'add-line':{
  const container=$('#job-lines');container?.insertAdjacentHTML('beforeend',lineEditor({}));container?.lastElementChild?.scrollIntoView?.({behavior:'smooth',block:'nearest'});
  break;
 }
 case 'remove-line':{
  const lines=[...document.querySelectorAll('[data-service-line]')];
  if(lines.length<=1){showToast('Debe quedar al menos un servicio');break;}
  target.closest('[data-service-line]')?.remove();break;
 }
 case 'toggle-session':{
  const s=state.sessions.find(s=>s.id===id);if(!s)break;
  s.status=s.status==='realizada'?'reservada':'realizada';await persist();render();
  const j=getJob(s.jobId);
  showToast(j?.sessionLimit>0&&countDone(j.id)>=j.sessionLimit?'Atención: límite de sesiones alcanzado':'Sesión actualizada');break;
 }
 case 'delete-session':{
  if(!confirm('¿Eliminar esta sesión del calendario? No se podrá recuperar salvo desde una copia.'))break;
  state.sessions=state.sessions.filter(s=>s.id!==id);await persist();render();showToast('Sesión eliminada');break;
 }
 case 'delete-review':{
  if(!confirm('¿Eliminar esta versión de mezcla? Se recalculará la numeración de las revisiones.'))break;
  state.reviews=state.reviews.filter(s=>s.id!==id);await persist();render();showToast('Versión eliminada');break;
 }
 case 'delete-payment':{
  if(!confirm('¿Eliminar este cobro del historial?'))break;
  state.payments=state.payments.filter(s=>s.id!==id);await persist();render();showToast('Cobro eliminado');break;
 }
 case 'delete-service':{
  if(!confirm('¿Eliminar este servicio del catálogo? Los trabajos existentes mantendrán sus precios.'))break;
  state.services=state.services.filter(s=>s.id!==id);await persist();render();showToast('Servicio eliminado del catálogo');break;
 }
 case 'budget-pdf':await generatePDF(id);break;
 case 'cal-view':ui.calView=target.dataset.view;render();break;
 case 'cal-day':ui.calDate=target.dataset.date;render();break;
 case 'cal-prev':ui.calDate=stepDate(ui.calDate,-1,ui.calView);render();break;
 case 'cal-next':ui.calDate=stepDate(ui.calDate,1,ui.calView);render();break;
 case 'cal-today':ui.calDate=today();render();break;
 case 'stats-year-prev':ui.year--;render();break;
 case 'stats-year-next':ui.year++;render();break;
 case 'export-backup':exportBackup();break;
 case 'restore-backup':importFile('restore');break;
 case 'seed-clients':importFile('seed');break;
 case 'change-pin':securityUI('change');break;
 case 'lock-now':lock();break;
 case 'security-cancel':$('#security-root').innerHTML='';break;
 }
 }catch(err){alert('No se pudo completar la acción: '+err.message);}
});
document.addEventListener('change',async e=>{
 const el=e.target, action=el.dataset?.action;
 if(!action)return;
 try{
  if(action==='pick-service'){
   const service=state.services.find(s=>s.id===el.value), row=el.closest('[data-service-line]');if(!service||!row)return;
   row.querySelector('[name="line-label"]').value=service.name;
   row.querySelector('[name="line-price"]').value=service.price;
   const form=el.closest('form');
   if(form&&!form.dataset.id&&!form.dataset.limitsEdited){
    const chosen=[...form.querySelectorAll('[data-service-line]')].map(r=>state.services.find(s=>s.id===r.querySelector('select[data-action="pick-service"]').value)).filter(Boolean);
    form.querySelector('[name="sessionLimit"]').value=chosen.reduce((v,s)=>v+nint(s.sessionLimit),0);
    form.querySelector('[name="revisionLimit"]').value=chosen.reduce((v,s)=>v+nint(s.revisionLimit),0);
   }
  }
  if(action==='job-status'){
   const j=getJob(el.dataset.id);if(!j)return;
   const val=el.value;
   if(val==='terminado'&&j.status!=='terminado'&&!confirm('¿Marcar como terminado y archivar este trabajo? El historial y los cobros pendientes se conservarán.')){render();return;}
   j.status=val;j.archivedAt=val==='terminado'?(j.archivedAt||new Date().toISOString()):null;
   await persist();render();showToast(val==='terminado'?'Trabajo terminado y archivado':'Estado actualizado');
  }
  if(action==='budget-status'){
   const j=getJob(el.dataset.id);if(!j)return;j.budgetStatus=el.value;await persist();render();showToast('Presupuesto actualizado');
  }
 }catch(err){alert(err.message);}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='client-search'||el.id==='job-search'){
  const text=el.value.trim().toLocaleLowerCase('es');
  const selector=el.id==='client-search'?'#client-results [data-search-text]':'#job-results [data-search-text]';
  document.querySelectorAll(selector).forEach(n=>{n.hidden=!n.dataset.searchText.includes(text);});
 }
 if(['sessionLimit','revisionLimit'].includes(el.name)){
  const form=el.closest('form[data-form="job"]');if(form)form.dataset.limitsEdited='yes';
 }
});
$('#import-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{await handleImport(file);}catch(err){alert('No se pudo importar el archivo: '+err.message);}
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){backgroundAt=Date.now();}
 else if(state?.settings.security&&!locked&&backgroundAt&&Date.now()-backgroundAt>30000){lock();}
});
window.addEventListener('pageshow',()=>{if(state?.settings.security&&!locked&&backgroundAt&&Date.now()-backgroundAt>30000)lock();});
async function start(){
 try{
  state=await loadState();
  if(!state){state=freshState();await saveState(state);}
  ui.calDate=today();render();
  locked=true;securityUI(state.settings?.security?'unlock':'setup');
  if('serviceWorker' in navigator){
   navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(state&&ui.tab==='settings')render();});
   }).catch(err=>console.warn('Modo offline no disponible:',err));
  }
 }catch(err){
  $('#app').innerHTML=`<div class="error-box"><strong>No se ha podido iniciar la aplicación.</strong><p>${esc(err.message)}</p><p>Esta app requiere abrirse desde HTTPS o localhost, en un navegador compatible con IndexedDB.</p></div>`;
 }
}
start();
