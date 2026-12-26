/* Mut PrescrIA · Salvar sem Assinar (25/12/2026)
   Guarda a receita na ficha do paciente sem baixar, sem imprimir e sem sair da tela.
   Ela fica marcada "sem assinatura" até ser aberta e assinada. Só acrescenta: nada das telas antigas muda. */
(function(){
'use strict';
if(window.__pxSalvarV1)return;window.__pxSalvarV1=1;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const nm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const A=()=>window.pxApi||{},T=m=>{try{A().toast(m)}catch(e){}};
const pode=()=>!!(window.MutReceita&&MutReceita.pode&&MutReceita.pode());
const copia=o=>JSON.parse(JSON.stringify(o));
const SEM='sem_assinatura',SUF=' (sem assinatura)';
/* a imagem da assinatura nunca aparece num documento que ainda não foi assinado */
const semImagem=f=>{const v=window.__pxNoAss;window.__pxNoAss=1;try{return f()}finally{window.__pxNoAss=v}};
let ultima=null,linha=null,fila=null;const novos={};

/* ---------- guardar ---------- */
function guarda(...a){return fila=guardar(...a)}
async function guardar(tipo,titulo,paginas,nome){
  const db=A().db,row=linha;
  if(!db){T('Sem conexão para salvar agora. A receita continua na tela.');return}
  const sig=JSON.stringify([nome,tipo,paginas]);
  if(ultima&&ultima.sig===sig){const h=(A().historico||[]).find(x=>x.id===ultima.id);if(h&&h.situacao===SEM&&!h.cancelado){recado(row,nome,ultima.id,'Esta receita já estava salva');return {id:ultima.id,nome,ja:1}}}
  try{
    let p=(A().pacientes||[]).find(x=>nm(x.nome)===nm(nome)),pacId=p?p.id:novos[nm(nome)];
    if(!pacId){pacId='c'+Date.now().toString(36);await db.doc('pacientes/'+pacId).set({nome,criado:Date.now(),atualizado:Date.now()});novos[nm(nome)]=pacId}
    const id='h'+Date.now().toString(36);
    await db.doc('historico/'+id).set({pacId,paciente:nome,tipo:tipo+SUF,tipoBase:tipo,situacao:SEM,titulo,data:paginas[0].data,paginas:copia(paginas),criado:Date.now()});
    ultima={sig,id};T('Salva na ficha, sem assinatura');recado(row,nome,id,'Receita salva');document.dispatchEvent(new CustomEvent('px-salvo'));return {id,nome};
  }catch(e){T('Não consegui salvar. A receita continua na tela. Tente de novo.')}}
function recado(row,nome,id,t){if(!row||!row.isConnected)return;let r=row.nextElementSibling;if(!r||!r.classList.contains('pxSemOk')){r=document.createElement('div');r.className='pxSemOk';r.setAttribute('role','status');r.setAttribute('data-raw','');row.insertAdjacentElement('afterend',r)}
  r.innerHTML='<span><b>'+E(t)+', sem assinatura.</b> Está em Pacientes, na ficha de '+E(nome)+', em Histórico.</span><button type="button" class="sm" data-pxsem-abre="'+E(id)+'">Abrir para Assinar</button>'}

/* ---------- o botão, ao lado de cada Baixar PDF da receita ---------- */
function botoes(){const v=document.getElementById('v-receitas');if(!v||!v.offsetParent)return;const ok=pode();
  v.querySelectorAll('#pdf,[data-bpdf],[data-mxd]:not([data-ass])').forEach(b=>{const w=b.parentElement;if(!w)return;let n=w.querySelector('[data-pxsem]');if(!ok){if(n)n.remove();return}if(n)return;
    n=document.createElement('button');n.type='button';n.className='pri';n.dataset.pxsem='1';n.textContent='Salvar sem Assinar';
    n.addEventListener('click',()=>{linha=w;window.__pxSoSalvar=guarda;try{b.click()}finally{window.__pxSoSalvar=null}});
    b.insertAdjacentElement('beforebegin',n)})}

/* ---------- o mesmo botão, sempre à vista no pé da tela de Prescrição (26/12/2026) ----------
   Salva a receita em que se mexeu por último: a do Mut Receita ou a de baixo (Receita em Branco, Manipulados, rascunho aberto...). */
let area='',barraF=null,feito=null;
const daBusca=b=>!!b.closest('#mrx');
function alvos(){const v=document.getElementById('v-receitas');if(!v||!v.offsetParent)return [];
  const L=[...v.querySelectorAll('[data-pxsem]')].filter(b=>b.offsetParent),cima=L.filter(daBusca),baixo=L.filter(b=>!daBusca(b));
  return cima.length&&area!=='baixo'?cima:baixo.length?baixo.slice(0,1):cima}
function mexeu(e){const t=e.target;if(!t||!t.closest)return;if(t.closest('#pxSemFixo,#pxRxBarra'))return;
  if(t.closest('[data-rxc-abrir],#rxManip,#rxOutros,#rxSeg'))area='baixo';else if(t.closest('#mrx'))area='mrx';else if(t.id!=='pac')return;
  if(feito&&(e.type==='input'||t.closest('[data-rxc-abrir],[data-rx],.mxI')))feito=null;if(e.type==='click')setTimeout(fixo,80);else fixo()}
function fixo(){const L=pode()?alvos():[],rx=document.getElementById('pxRxBarra'),junto=!!(rx&&rx.getClientRects().length);
  if(!L.length){if(barraF)barraF.hidden=true;return}
  if(!barraF){barraF=document.createElement('div');barraF.id='pxSemFixo';barraF.setAttribute('role','region');barraF.setAttribute('aria-label','Salvar a receita');barraF.addEventListener('click',toque)}
  const lugar=junto?rx:document.body;if(barraF.parentElement!==lugar)lugar.prepend(barraF);
  barraF.hidden=false;barraF.classList.toggle('pxJunto',junto);
  const seg=document.querySelector('#rxSeg [aria-pressed=true]'),qual=daBusca(L[0])?'Mut Receita':seg?seg.textContent.trim():'Receita';
  const h=feito?'<span class="pxSemF"><b>Salva, sem assinatura.</b> Está na ficha de '+E(feito.nome)+'.</span><button type="button" class="sm" data-psf="abre">Ver</button>'
    :'<span class="pxSemF">'+E(qual)+'</span><button type="button" class="pri" data-psf="salva">Salvar sem Assinar</button>';
  if(barraF.dataset.h!==h){barraF.dataset.h=h;barraF.innerHTML=h}}
let salvando=false;
async function toque(e){const b=e.target.closest('[data-psf]');if(!b)return;e.stopPropagation();
  if(b.dataset.psf==='abre'){if(feito)abre(feito.id);return}
  if(salvando)return;salvando=true;
  /* uma de cada vez: receita simples e controle especial saem em folhas separadas */
  try{let r=null,n=0;const L=alvos();for(const x of L){fila=null;x.click();const y=fila&&await fila;if(y){r=y;n++;await new Promise(z=>setTimeout(z,5))}else break}
    if(r&&n===L.length)feito=r}finally{salvando=false;fixo()}}
document.addEventListener('input',mexeu,true);document.addEventListener('click',mexeu,true);

/* ---------- abrir, assinar e marcar ---------- */
const doc=id=>(A().historico||[]).find(x=>x.id===id);
async function muda(id,novo){const h=doc(id),db=A().db;if(!h||!db)throw new Error('sem dados');const d=copia(h);delete d.id;Object.assign(d,novo);await db.doc('historico/'+id).set(d)}
function abre(id){const h=doc(id);if(!h){T('Ainda carregando. Tente de novo.');return}
  let d=document.getElementById('pxSemDlg');if(!d){d=document.createElement('dialog');d.id='pxSemDlg';document.body.appendChild(d);d.addEventListener('click',clique)}
  d.dataset.id=id;
  /* o espaço invisível separa esta folha dos ajustes feitos à mão na receita que está aberta na tela */
  const pgs=(h.paginas||[]).map(p=>({...p,blocos:(p.blocos||[]).map(b=>({...b,...(b.h?{h:b.h+'\u200b'}:{}),...(b.t?{t:b.t+'\u200b'}:{})}))}));
  d.innerHTML='<div class="pxSemC"><div><h2>'+E(h.tipoBase||h.tipo)+'</h2><p class="note">'+E(h.paciente)+'</p></div><span class="tag pxSemTag">Sem assinatura</span></div>'
   +'<div class="row pxSemB"><button type="button" class="pri" data-ps="ass">Assinar Online</button><button type="button" data-ps="fora">Já Assinei por Fora</button><button type="button" data-ps="pdf">Baixar sem Assinatura</button><button type="button" data-ps="x">Fechar</button></div><div class="sheets">'+semImagem(()=>pgs.map(p=>window.pxRxApi.folhaHTML(p)).join(''))+'</div>';
  d.querySelectorAll('.edX').forEach(x=>x.remove());d.querySelectorAll('[contenteditable]').forEach(x=>x.removeAttribute('contenteditable'));d.querySelectorAll('[data-ek]').forEach(x=>x.removeAttribute('data-ek'));
  if(!d.open)d.showModal();d.scrollTop=0}
async function clique(e){const d=e.currentTarget,b=e.target.closest('[data-ps]');if(!b)return;const id=d.dataset.id,h=doc(id),k=b.dataset.ps;if(k==='x'||!h){d.close();return}
  const base=h.tipoBase||h.tipo;
  if(k==='pdf'){try{await A().dl.save({filename:A().nomeArq(base+' sem assinatura',h.paciente,h.data,false),data:semImagem(()=>A().pdfDoc(h.paginas||[])).output('blob')})}catch(x){T('Download cancelado')}return}
  if(k==='fora'){if(!b.classList.contains('pxConf')){b.classList.add('pxConf');b.textContent='Confirmar: Já Assinei';setTimeout(()=>{if(b.isConnected){b.classList.remove('pxConf');b.textContent='Já Assinei por Fora'}},4000);return}
    try{await muda(id,{tipo:base,situacao:'assinada_fora',assinadaEm:Date.now()});d.close();T('Marcada como assinada por fora')}catch(x){T('Não consegui salvar. Tente de novo.')}return}
  if(k==='ass'){if(!window.pxBirdId||!window.jspdf||!A().dl){T('Assinatura indisponível agora');return}
    d.close();let assinou=false;const nome=A().nomeArq(base,h.paciente,h.data,false).replace(/\.pdf$/,' - assinado.pdf');
    const r=await window.pxBirdId.assinarEBaixar(A().pdfDoc(h.paginas||[]),nome,async(n,bl)=>{await A().dl.save({filename:n,data:bl});if(/ - assinado\.pdf$/.test(n))assinou=true},T);
    if(!r)return;
    if(!assinou){T('Continua sem assinatura na ficha. Quando assinar, abra e toque em Já Assinei por Fora.');return}
    try{await muda(id,{tipo:base,situacao:'assinada',assinadaEm:Date.now()});T('Assinada e atualizada na ficha')}catch(x){T('Assinada e baixada, mas a ficha não atualizou')}}}
window.pxSemAss={rotulo(x){if(x.situacao===SEM)return E(x.tipoBase||x.tipo)+' <span class="tag pxSemTag">Sem assinatura</span>';
    if(x.situacao==='assinada_fora')return E(x.tipo)+' <span class="tag">Assinada por fora</span>';return E(x.tipo)},
  botao:x=>x.situacao===SEM&&!x.cancelado&&pode()?'<button class="sm pri" type="button" data-pxsem-abre="'+E(x.id)+'">Abrir para Assinar</button>':'',
  semImagem:(x,f)=>x&&x.situacao===SEM?semImagem(f):f()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pxsem-abre]');if(!b)return;e.preventDefault();e.stopPropagation();abre(b.dataset.pxsemAbre)},true);
/* mudou a receita depois de salvar: o aviso de "salva" sai */
document.addEventListener('input',e=>{const v=document.getElementById('v-receitas');if((v&&v.contains(e.target))||e.target.id==='pac')document.querySelectorAll('.pxSemOk').forEach(x=>x.remove())});
const s=document.createElement('style');s.textContent='#pxSemFixo{position:fixed;left:0;right:0;bottom:0;z-index:57;display:flex;gap:12px;align-items:center;justify-content:center;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--card,#fffdf8);color:var(--ink,#4a3322);border-top:1px solid var(--gold,#a8823a);box-shadow:0 -6px 18px rgba(60,40,20,.12);font:14px/1.35 Montserrat,system-ui,sans-serif}#pxSemFixo[hidden]{display:none}#pxSemFixo .pri{min-height:48px;padding:12px 26px;font-size:16px;white-space:nowrap}#pxSemFixo .pxSemF{min-width:0}@media(min-width:901px){body.pxL #pxSemFixo{left:248px}}@media(max-width:900px){#pxSemFixo .pri{flex:1 1 auto}#pxSemFixo:has([data-psf=abre]) .pxSemF{flex:1 1 0}#pxRxBarra:has(#pxSemFixo){flex-wrap:wrap}#pxSemFixo.pxJunto{position:static;flex:1 0 100%;padding:0;border:0;box-shadow:none;background:none}#pxSemFixo.pxJunto:has([data-psf=salva]) .pxSemF{display:none}body:has(#pxSemFixo:not([hidden])) #pxVozFab{bottom:88px}body:has(#pxRxBarra #pxSemFixo:not([hidden])) #pxVozFab{bottom:142px}}body:has(#pxSemFixo:not([hidden])) #v-receitas{padding-bottom:110px}body:has(#pxRxBarra #pxSemFixo:not([hidden])) #v-receitas{padding-bottom:160px}body:has(#pxSemFixo:not([hidden])) #msg{bottom:140px;z-index:70}body:has(#pxSemFixo:not([hidden])) #pxSalvo,body:has(#pxSemFixo:not([hidden])) #autoInd{bottom:84px}body:has(#pxSemFixo:not([hidden])) #pxVencAviso{bottom:92px}body:has(#pxRxBarra #pxSemFixo:not([hidden])) #pxVencAviso{bottom:150px}@media print{#pxSemFixo{display:none!important}}.pxSemOk{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:10px 0;padding:10px 14px;border:1px solid var(--gold,#a8823a);border-radius:12px;background:#fffaf2;font-size:14px}.pxSemOk span{flex:1 1 220px;min-width:0}.tag.pxSemTag{color:#7a4a1c;border-color:#b9853f;background:#fff4e0;font-weight:600;white-space:nowrap}ul.hist li:has([data-pxsem-abre]){flex-wrap:wrap}ul.hist li:has([data-pxsem-abre])>span{flex-wrap:wrap;flex-shrink:1!important}#pxSemDlg{padding:18px;width:min(820px,calc(100vw - 20px));max-width:none;max-height:92vh;overflow:auto;box-sizing:border-box}#pxSemDlg .pxSemC{padding-right:54px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px}#pxSemDlg h2{margin:0}#pxSemDlg .pxSemB{gap:8px;flex-wrap:wrap;margin:12px 0}#pxSemDlg .sheets{display:block!important}@media print{.pxSemOk{display:none!important}}';document.head.appendChild(s);
setInterval(()=>{botoes();fixo()},600);document.addEventListener('click',()=>setTimeout(()=>{botoes();fixo()},60));
})();
