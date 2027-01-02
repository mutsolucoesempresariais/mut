/* Mut PrescrIA · Funil de Leads (02/01/2027)
   Tela nova: só acrescenta. Guarda cada lead em docs/leads, na conta do consultório, e não mexe em paciente nem na Agenda.
   Nesta fase aparece só na conta da fundadora (mesma regra de clinicaDela() em layout.js). Nenhuma mensagem sai daqui sozinha. */
(function(){
'use strict';
if(window.__pxFunil||window.__pxPrevia)return;window.__pxFunil=1;
const Q=s=>document.querySelector(s),PXo=()=>window.PX||{},API=()=>window.pxApi||{},DB=()=>API().db;
const pode=()=>{const p=PXo();return p.pronto&&p.dono&&p.papel==='med'&&/fernanda[\s\S]*cabral/i.test(String(p.donoNome||'')+' '+String(p.nome||'')+' '+String(p.clinicaNome||''))};
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=m=>{try{API().toast(m)}catch(e){}};
const ET=[['novo','Novo'],['conversa','Conversando'],['horario','Escolhendo Horário'],['marcada','Consulta Marcada'],['paciente','Virou Paciente'],['retomar','Retomar Depois'],['nao','Não Seguiu']];
const COL=5,NOME=Object.fromEntries(ET),ORIG=['WhatsApp','Instagram','Indicação','Google','Site','Já Foi Paciente','Outro'];
const p2=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),hoje=()=>ymd(new Date());
const br=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?s.slice(8,10)+'/'+s.slice(5,7):'';
const so=s=>String(s||'').replace(/\D/g,''),norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const wa=t=>{let n=so(t);if(n.length===10||n.length===11)n='55'+n;return /^\d{12,13}$/.test(n)?n:''};
/* compara telefone com ou sem 55 e com ou sem o nono dígito */
const fim=t=>{let n=so(t);if(n.length>11&&n.startsWith('55'))n=n.slice(2);return n.length>=10?n.slice(0,2)+n.slice(-8):n};
const fone=t=>{let n=so(t);if(n.length>11&&n.startsWith('55'))n=n.slice(2);return n.length===11?`(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`:n.length===10?`(${n.slice(0,2)}) ${n.slice(2,6)}-${n.slice(6)}`:String(t||'')};
const dias=t=>{const d=Math.floor((new Date(hoje()+'T12:00')-new Date(ymd(new Date(t||Date.now()))+'T12:00'))/864e5);return d<=0?'hoje':d===1?'ontem':'há '+d+' dias'};
const H0=location.hash;let L=[],ok=false,erro=false,busca='',aba='novo',soHoje=false,edit=null,marcando=null,arr=null;
const aberto=l=>['novo','conversa','horario','marcada','retomar'].includes(l.etapa),vence=l=>!!l.pede||!!(aberto(l)&&l.proximo&&l.proximo<=hoje());
const acha=id=>L.find(x=>x.id===id);
async function grava(l,msg){const {id,...d}=l;d.pede='';d.alterado=Date.now();const i=L.findIndex(x=>x.id===id),novo={id,...d};const de=i>=0?L[i]:null;if(i>=0)L[i]=novo;else L.push(novo);desenha();
  try{await DB().doc('leads/'+id).set(d);if(msg)T(msg);return true}catch(e){if(i>=0)L[i]=de;else L=L.filter(x=>x.id!==id);desenha();T('Não consegui salvar. Tente de novo.');return false}}
const passo=(l,tx)=>[...(l.hist||[]),{t:Date.now(),tx}].slice(-40);
function muda(l,e,msg){if(!l||l.etapa===e)return;return grava({...l,etapa:e,hist:passo(l,NOME[e])},msg||(l.nome||'Lead')+': '+NOME[e])}
window.pxFunil={get leads(){return L},grava,muda,fim,wa,passo,abre:id=>abre(acha(id)),novo:d=>abre(null,d),ET};

/* ---------- tela ---------- */
function cartao(l){const i=ET.findIndex(x=>x[0]===l.etapa),pr=ET[i+1],v=vence(l),n=wa(l.telefone);
  return `<article class="flC${v?' v':''}" draggable="true" data-fl="${h(l.id)}"><button type="button" class="flN" data-flab="${h(l.id)}"><b>${h(l.nome||fone(l.telefone)||'Sem Nome')}</b>${l.interesse?`<span>${h(l.interesse)}</span>`:''}</button>
  <p class="flM">${[l.origem,'chegou '+dias(l.criado)].filter(Boolean).map(h).join(' · ')}</p>
  ${l.pede?`<p class="flP late">Responder: ${h(l.pede)}</p>`:''}${l.sugestao&&l.etapa==='horario'?`<p class="flP">Escolheu ${h(br(l.sugestao.data))} às ${h(l.sugestao.hora)}</p>`:''}
  ${l.etapa==='marcada'&&l.ag?`<p class="flP">Consulta ${h(br(l.ag.data))}${l.ag.hora?' às '+h(l.ag.hora):''}</p>`:l.proximo&&aberto(l)?`<p class="flP${v?' late':''}">${v?(l.proximo<hoje()?'Chamar desde '+h(br(l.proximo)):'Chamar Hoje'):'Chamar em '+h(br(l.proximo))}</p>`:''}
  <div class="flB">${n?`<a class="flA" href="https://wa.me/${n}" target="_blank" rel="noopener">WhatsApp</a>`:''}${l.etapa==='horario'?`<button type="button" class="flV" data-flag="${h(l.id)}">Marcar</button>`:''}${pr&&i<COL-1&&l.etapa!=='horario'?`<button type="button" class="flV" data-flav="${h(l.id)}" aria-label="Passar para ${h(pr[1])}" title="Passar para ${h(pr[1])}">Avançar</button>`:''}</div></article>`}
function desenha(){const v=Q('#v-funil');if(!v)return;
  if(!Q('#flTopo')){v.innerHTML=`<div id="flTopo"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">Funil de Leads</h2><button type="button" class="pri" id="flNovo">+ Novo Lead</button></div><div id="flNum"></div><input id="flBusca" type="search" placeholder="Procurar por nome, telefone ou interesse" aria-label="Procurar lead" data-nosave></div><nav id="flAbas" aria-label="Etapas"></nav><div id="flWa"></div><div id="flQ"></div><div id="flF"></div>`}
  const q=norm(busca),qn=so(busca),bate=l=>(!soHoje||vence(l))&&(!q||norm([l.nome,l.interesse,l.origem,l.nota].join(' ')).includes(q)||(qn.length>3&&so(l.telefone).includes(qn)));
  const V=L.filter(bate).sort((a,b)=>(vence(b)-vence(a))||((b.alterado||0)-(a.alterado||0))),por=e=>V.filter(l=>l.etapa===e);
  const ab=L.filter(aberto).length,hj=L.filter(vence).length,mar=L.filter(l=>l.etapa==='marcada').length,conv=L.filter(l=>['marcada','paciente'].includes(l.etapa)).length,tx=L.length?Math.round(conv/L.length*100):0;
  Q('#flNum').innerHTML=`<div><b>${ab}</b><span>Em Andamento</span></div><button type="button" id="flHoje" aria-pressed="${soHoje}"><b>${hj}</b><span>${soHoje?'Ver Todos':'Chamar Hoje'}</span></button><div><b>${mar}</b><span>Consultas Marcadas</span></div><div><b>${tx}%</b><span>Marcaram Consulta</span></div>`;
  Q('#flAbas').innerHTML=ET.map(([k,n])=>`<button type="button" data-flaba="${k}" aria-pressed="${aba===k}">${n} <b>${por(k).length}</b></button>`).join('');
  const vazio=!ok?'<p class="empty">'+(erro?'Sem conexão agora.':'Carregando…')+'</p>':'';
  Q('#flQ').innerHTML=ET.slice(0,COL).map(([k,n])=>{const l=por(k);return `<section class="flCol${aba===k?' on':''}" data-flcol="${k}"><h3>${n}<b>${l.length}</b></h3>${l.map(cartao).join('')||vazio||'<p class="empty">Ninguém aqui.</p>'}</section>`}).join('');
  const ab2={};document.querySelectorAll('#flF details').forEach(d=>ab2[d.dataset.flcol]=d.open);
  Q('#flF').innerHTML=ET.slice(COL).map(([k,n])=>{const l=por(k);return `<details class="box flCol${aba===k?' on':''}" data-flcol="${k}"${ab2[k]||aba===k||(q&&l.length)?' open':''}><summary>${n} <b>${l.length}</b></summary><div class="flG">${l.map(cartao).join('')||'<p class="empty">Ninguém aqui.</p>'}</div></details>`}).join('');
  try{window.pxRobo&&window.pxRobo.noFunil&&window.pxRobo.noFunil(Q('#flWa'))}catch(e){}}

/* ---------- ficha do lead ---------- */
function dlg(){let d=Q('#dlgFl');if(d)return d;d=document.createElement('dialog');d.id='dlgFl';d.innerHTML=`<form method="dialog" id="frmFl"><h2 id="flT"></h2><div class="two">
  <div><label for="flNome">Nome</label><input id="flNome" autocomplete="off"></div><div><label for="flTel">WhatsApp</label><input id="flTel" inputmode="tel" autocomplete="off" placeholder="(92) 90000-0000"></div>
  <div><label for="flInt">O Que Procura</label><input id="flInt" list="flInts" autocomplete="off" placeholder="Ex.: reposição hormonal"></div><div><label for="flOri">De Onde Veio</label><select id="flOri">${ORIG.map(o=>`<option>${o}</option>`).join('')}</select></div>
  <div><label for="flEt">Etapa</label><select id="flEt">${ET.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></div><div><label for="flPx">Chamar de Novo Em</label><input id="flPx" type="date"></div></div>
  <datalist id="flInts"><option>Reposição hormonal</option><option>Implante hormonal</option><option>Emagrecimento</option><option>Cabelo</option><option>Pós-bariátrica</option><option>Consulta</option></datalist>
  <label for="flNota">Anotação (sem dado clínico)</label><textarea id="flNota" rows="3" placeholder="Ex.: prefere à tarde"></textarea><p class="note" id="flAv" aria-live="polite" style="color:var(--late)"></p><div id="flHist"></div>
  <div class="row" style="margin-top:12px;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" id="flMarca">Marcar Consulta</button><button type="button" id="flFecha">Fechar</button><button class="pri" type="submit">Salvar</button></div></form>`;
  document.body.appendChild(d);return d}
function abre(l,pre){const d=dlg(),x=l||pre||{};edit=l?l.id:null;Q('#flT').textContent=l?'Lead':'Novo Lead';Q('#flNome').value=x.nome||'';Q('#flTel').value=x.telefone?fone(x.telefone):'';Q('#flInt').value=x.interesse||'';
  const o=Q('#flOri');if(x.origem&&!ORIG.includes(x.origem)&&![...o.options].some(y=>y.value===x.origem))o.add(new Option(x.origem));o.value=x.origem||'WhatsApp';Q('#flEt').value=x.etapa||'novo';Q('#flPx').value=x.proximo||'';Q('#flNota').value=x.nota||'';Q('#flAv').textContent='';
  const H=(x.hist||[]).slice(-6).reverse();Q('#flHist').innerHTML=H.length?'<p class="note">'+H.map(y=>h(br(ymd(new Date(y.t))))+' '+h(y.tx)).join(' · ')+'</p>':'';Q('#flMarca').hidden=!l;d.showModal()}
function daFicha(){const nome=Q('#flNome').value.trim(),tel=Q('#flTel').value.trim();if(!nome&&!tel){Q('#flAv').textContent='Preencha o nome ou o WhatsApp.';return null}
  if(tel&&!wa(tel)){Q('#flAv').textContent='Confira o WhatsApp: falta o DDD ou algum número.';return null}
  const old=edit?acha(edit):null;const ig=tel&&L.find(x=>x.id!==edit&&fim(x.telefone)===fim(tel));if(ig){Q('#flAv').textContent='Esse WhatsApp já está no funil: '+(ig.nome||fone(ig.telefone))+', em '+NOME[ig.etapa]+'.';return null}
  const et=Q('#flEt').value;const b=old||{id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),criado:Date.now(),hist:[]};
  return {...b,nome,telefone:so(tel),interesse:Q('#flInt').value.trim(),origem:Q('#flOri').value,etapa:et,proximo:Q('#flPx').value,nota:Q('#flNota').value.trim(),hist:!old||old.etapa!==et?passo(b,NOME[et]):b.hist||[]}}

/* ---------- marcar: abre a janela de sempre da Agenda, já preenchida; quem salva é a pessoa ---------- */
function marca(l){if(!l)return;const n=Q('#agNovo');if(!n)return;marcando=l.id;const b=Q('#pxLado [data-main="rec"]');if(b)b.click();setTimeout(()=>{n.click();const s=l.sugestao||{};Q('#agPac').value=l.nome||'';Q('#agTel').value=l.telefone?fone(l.telefone):'';if(s.data)Q('#agDia').value=s.data;if(s.hora)Q('#agHora').value=s.hora;Q('#agTipo').value='Primeira Consulta';Q('#agDia').dispatchEvent(new Event('input',{bubbles:true}))},250)}
document.addEventListener('submit',e=>{if(e.target.id!=='frmAg'||!marcando)return;const id=marcando,nome=Q('#agPac').value.trim(),data=Q('#agDia').value,hora=Q('#agHora').value;let n=0;
  /* só passa o lead para Consulta Marcada depois de ver o horário gravado na Agenda */
  const iv=setInterval(async()=>{if(++n>8){clearInterval(iv);return}try{const s=await DB().collection('agenda').get();const a=s.docs.map(d=>({id:d.id,...d.data()})).find(a=>norm(a.paciente)===norm(nome)&&a.data===data&&(a.hora||'')===hora&&a.status!=='cancelado'&&Date.now()-new Date(a.criado)<12e4);
    if(a){clearInterval(iv);marcando=null;const l=acha(id);if(l)grava({...l,nome:l.nome||nome,etapa:'marcada',proximo:'',ag:{id:a.id,data,hora},sugestao:null,hist:passo(l,NOME.marcada+' para '+br(data)+(hora?' às '+hora:''))},'Consulta marcada no funil')}}catch(x){}},900)},true);
document.addEventListener('close',e=>{if(e.target&&e.target.id==='dlgAg'){const m=marcando;setTimeout(()=>{if(marcando===m)marcando=null},9000)}},true);

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t)return;
  if(t.getAttribute('data-main')==='funil'){desenha();return}
  if(t.id==='flNovo'){abre(null);return}if(t.id==='flFecha'){Q('#dlgFl').close();return}
  if(t.id==='flHoje'){soHoje=!soHoje;if(soHoje){const p=L.find(vence);if(p)aba=p.etapa}desenha();return}
  if(t.id==='flMarca'){const l=daFicha();if(l){Q('#dlgFl').close();grava(l);marca(l)}return}
  const d=t.dataset;if(d.flaba){aba=d.flaba;desenha();return}if(d.flab){abre(acha(d.flab));return}
  if(d.flav){const l=acha(d.flav),i=ET.findIndex(x=>x[0]===l.etapa);muda(l,ET[i+1][0]);return}
  if(d.flag)marca(acha(d.flag))});
document.addEventListener('submit',async e=>{if(e.target.id!=='frmFl')return;e.preventDefault();const l=daFicha();if(!l)return;const n=!edit;if(await grava(l,n?'Lead no funil':'Salvo')){aba=l.etapa;Q('#dlgFl').close();desenha()}});
document.addEventListener('input',e=>{if(e.target.id==='flBusca'){busca=e.target.value;desenha()}});
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('[data-fl]');if(c){arr=c.dataset.fl;try{e.dataTransfer.setData('text/plain','');e.dataTransfer.effectAllowed='move'}catch(x){}}});
document.addEventListener('dragover',e=>{const c=arr&&e.target.closest&&e.target.closest('[data-flcol]');if(c)e.preventDefault()});
document.addEventListener('drop',e=>{const c=arr&&e.target.closest&&e.target.closest('[data-flcol]');if(c){e.preventDefault();muda(acha(arr),c.dataset.flcol)}arr=null});
document.addEventListener('dragend',()=>{arr=null});

const st=document.createElement('style');st.textContent=`#v-funil.pwrap{max-width:1320px}#flTopo{margin:0 0 12px}#flNum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}
#flNum>*{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;text-align:left;font:inherit;color:var(--ink);min-height:0}#flNum button{border-color:var(--gold);cursor:pointer}#flNum button[aria-pressed=true]{background:var(--gold);color:var(--gold-ink)}#flNum b{display:block;font:700 28px/1.1 'Cormorant Garamond',serif;color:var(--gold)}#flNum button[aria-pressed=true] b{color:inherit}#flNum span{font-size:13px}
#flBusca{width:100%}#flAbas{display:none}#flQ{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;align-items:start}section.flCol{min-width:0;background:color-mix(in srgb,var(--gold) 7%,transparent);border-radius:14px;padding:10px;min-height:120px}section.flCol h3{margin:0 0 8px;font:600 13px/1.3 Montserrat,sans-serif;display:flex;justify-content:space-between;gap:6px;color:var(--ink)}section.flCol h3 b{color:var(--gold)}
.flC{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;margin:0 0 8px;min-width:0;overflow-wrap:anywhere}.flC.v{border-left:3px solid var(--late)}.flC .flN{display:block;width:100%;text-align:left;border:0;background:none;padding:0;min-height:0;font:inherit;color:inherit;cursor:pointer;border-radius:0;white-space:normal}.flN b{display:block;line-height:1.3}.flN span{display:block;font-size:13px}.flC p{margin:4px 0 0;font-size:12px;color:var(--mut)}.flC .flP{color:var(--gold);font-weight:600}.flC .flP.late{color:var(--late)}
.flB{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.flB>*{font:600 12px Montserrat,sans-serif;min-height:34px;padding:0 10px;border:1px solid var(--gold);border-radius:999px;background:transparent;color:var(--ink);display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}.flB .flV{background:var(--gold);color:var(--gold-ink)}
#flF{margin-top:14px}#flF summary{cursor:pointer;font-weight:600;min-height:32px}#flF summary b{color:var(--gold)}.flG{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:8px}#dlgFl textarea{width:100%;box-sizing:border-box}
@media(max-width:1000px){#flNum{grid-template-columns:repeat(2,minmax(0,1fr))}#flAbas{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}#flAbas button{font:600 13px Montserrat,sans-serif;min-height:38px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);cursor:pointer}#flAbas button[aria-pressed=true]{background:var(--gold);border-color:var(--gold);color:var(--gold-ink)}#flAbas b{opacity:.75}#flQ{display:block}.flCol{display:none}.flCol.on{display:block}section.flCol h3{display:none}#flF summary{display:none}.flG{margin:0}.flB>*{min-height:42px;font-size:14px;padding:0 14px}.flC{padding:14px}.flC p{font-size:13px}}`;
document.head.appendChild(st);

/* ---------- entra no menu depois de Pacientes ---------- */
function registra(){if(!pode())return false;const A=API().ABAS,ref=Q('#v-receitas'),bt=Q('#pxLado [data-main="pacientes"]');if(!A||!ref||!bt||!DB())return false;
  if(!Q('#v-funil')){const v=document.createElement('div');v.id='v-funil';v.className='pwrap pxArea';v.hidden=true;v.setAttribute('data-nosave','');ref.parentElement.insertBefore(v,ref)}
  if(!A.includes('funil'))A.push('funil');
  if(!Q('#pxLado [data-main="funil"]')){const b=document.createElement('button');b.setAttribute('data-main','funil');b.setAttribute('aria-pressed','false');b.textContent='Funil de Leads';bt.insertAdjacentElement('afterend',b)}
  if(!registra.ouve){registra.ouve=1;DB().collection('leads').onSnapshot(s=>{ok=true;erro=false;L=s.docs.map(d=>({id:d.id,...d.data()})).filter(l=>NOME[l.etapa]);if(!arr)desenha()},()=>{erro=true;desenha()});desenha();if(H0==='#funil')Q('#pxLado [data-main="funil"]').click()}
  return true}
(function espera(n){if(PXo().pronto&&!pode())return;if(registra()){new MutationObserver(()=>{clearTimeout(espera.t);espera.t=setTimeout(()=>{if(!Q('#pxLado [data-main="funil"]'))registra()},150)}).observe(document.body,{childList:true,subtree:true});return}if(n<600)setTimeout(()=>espera(n+1),500)})(0);
})();
