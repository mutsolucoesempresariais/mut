/* Mut PrescrIA · Lista de produtos do consultório para escolher (26/12/2026)
   Aparece onde se lança a medicação aplicada (Evolução de Enfermagem, "Produto aplicado"),
   no "O que é feito" da sessão e no Registrar Saída. Os nomes vêm da tela Estoque, sem preço.
   Só acrescenta: continua dando para digitar qualquer produto que não esteja na lista. */
(function(){
'use strict';
if(window.__pxProdutosV1)return;window.__pxProdutosV1=1;
const Q=(s,r)=>(r||document).querySelector(s);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const nm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const p2=n=>String(n).padStart(2,'0'),hoje=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const fD=s=>String(s||'').slice(0,10).split('-').reverse().join('/');
const T=m=>{try{pxApi.toast(m)}catch(e){}};
const equipe=()=>{const p=window.PX||{};return !!(p.pronto&&(p.papel==='med'||p.papel==='enf'))};
let EST=[],leu=false,ouve=false;
/* só o que a lista mostra: nome, lote, validade e saldo. Preço nunca entra aqui */
function ouvir(){if(ouve||!equipe())return;const db=window.pxApi&&pxApi.db;if(!db||!db.collection)return;ouve=true;
  try{db.collection('estoque').onSnapshot(s=>{leu=true;EST=s.docs.map(d=>{const x=d.data();return{id:d.id,nome:String(x.nome||'').trim(),cat:x.categoria||'',lote:String(x.lote||'').trim(),val:x.validade||'',qtd:Number(x.qtd)||0,un:x.unidade||'',conf:!!x.conferir}}).filter(x=>x.nome);redesenha()},()=>{leu=true;redesenha()})}catch(e){ouve=false}}
const vencido=i=>!!(i.val&&i.val<hoje());
/* "vitamina c" acha primeiro quem tem a palavra "c", e não tudo que contém a letra */
const peso=(i,w)=>{const n=nm(i.nome).split(/[^a-z0-9,.%]+/);return n.includes(w)?3:n.some(x=>x.startsWith(w))?2:nm(i.nome+' '+i.cat+' '+i.lote).includes(w)?1:0};
function lista(q){const w=nm(q).split(' ').filter(Boolean);let L=EST.map(i=>{const k=w.map(x=>peso(i,x));return{i,ok:k.every(Boolean),bom:k.every(x=>x>1),s:k.reduce((a,b)=>a+b,0)}}).filter(x=>x.ok);
  if(w.length&&L.some(x=>x.bom))L=L.filter(x=>x.bom);
  return L.sort((x,y)=>{const a=x.i,b=y.i;return vencido(a)-vencido(b)||y.s-x.s||(b.qtd>0)-(a.qtd>0)||a.nome.localeCompare(b.nome,'pt')||String(a.val||'9').localeCompare(String(b.val||'9'))}).map(x=>x.i)}
function linhas(q,so){const L=lista(q);
  if(!equipe())return'';
  if(!leu)return'<p class="note">Carregando os produtos…</p>';
  if(!EST.length)return'<p class="note">Ainda não há produtos na tela Estoque. Pode digitar o nome.</p>';
  if(!L.length)return'<p class="note">'+(so?'Não está no Estoque. Cadastre em + Nova Entrada para dar saída.':'Não está na lista. Pode deixar escrito assim mesmo.')+'</p>';
  return L.map(i=>'<button type="button" class="pxPrI'+(vencido(i)?' ve':'')+'" data-pxprod="'+E(i.id)+'"><b>'+E(i.nome)+'</b><small>'
   +[i.lote&&'Lote '+E(i.lote),i.val&&(vencido(i)?'VENCIDO em ':'Validade ')+fD(i.val),i.qtd>0?'Tem '+E(String(i.qtd).replace('.',','))+(i.un?' '+E(i.un):''):i.conf?'Falta contar':'Sem saldo'].filter(Boolean).join(' · ')+'</small></button>').join('')}
/* o que está sendo digitado agora: depois do último ";" */
const parte=v=>{const k=v.lastIndexOf(';');return{antes:k<0?'':v.slice(0,k),fim:(k<0?v:v.slice(k+1)).trim()}};
let filtro='';
function painel(d){return Q('.pxPrP',d)}
function abre(cx,q){ouvir();const p=painel(cx);if(!p)return;filtro=q||'';p.dataset.q=filtro;Q('.pxPrL',p).innerHTML=linhas(filtro,cx.dataset.modo==='saida');p.hidden=false;const b=Q('[data-pxprabre]',cx);if(b)b.setAttribute('aria-expanded','true')}
function fecha(cx){const p=painel(cx);if(p)p.hidden=true;const b=Q('[data-pxprabre]',cx);if(b)b.setAttribute('aria-expanded','false')}
function redesenha(){document.querySelectorAll('.pxPr').forEach(cx=>{const p=painel(cx);if(p&&!p.hidden)Q('.pxPrL',p).innerHTML=linhas(p.dataset.q||'',cx.dataset.modo==='saida')})}
const caixa=(modo,busca)=>'<button type="button" class="sm" data-pxprabre aria-expanded="false">'+(modo==='enf'?'📋 Escolher Produto':modo==='saida'?'🔎 Buscar Produto':'📋 Escolher Produto da Lista')+'</button>'+(modo==='enf'?' <button type="button" class="sm" data-pxprmais hidden>+ Outro Produto</button>':'')
  +'<div class="pxPrP" hidden>'+(busca?'<input type="search" class="pxPrB" placeholder="Buscar produto pelo nome" aria-label="Buscar produto" autocomplete="off">':'')+'<div class="pxPrL" role="group" aria-label="Produtos do consultório"></div></div>';
function poe(){if(!equipe())return;ouvir();
  /* 1) Evolução de Enfermagem: Produto aplicado */
  document.querySelectorAll('#pxEnfPro input[data-sv="prod"]').forEach(i=>{const g=i.closest('.pxEnfSv');if(!g||(g.nextElementSibling&&g.nextElementSibling.classList.contains('pxPr')))return;
    const d=document.createElement('div');d.className='pxPr';d.dataset.modo='enf';d.innerHTML=caixa('enf',false);g.insertAdjacentElement('afterend',d);i.placeholder='Escolha na lista ou digite';mais(d)});
  /* 2) Sessão do plano: O que é feito */
  const t=Q('#sItens');if(t&&!(t.nextElementSibling&&t.nextElementSibling.classList.contains('pxPr'))){const d=document.createElement('div');d.className='pxPr';d.dataset.modo='sessao';d.innerHTML=caixa('sessao',true);t.insertAdjacentElement('afterend',d)}
  /* 3) Registrar Saída */
  const s=Q('#pxSaida #saiMsg');if(s&&!(s.previousElementSibling&&s.previousElementSibling.classList.contains('pxPr'))){const d=document.createElement('div');d.className='pxPr';d.dataset.modo='saida';d.innerHTML=caixa('saida',true);s.insertAdjacentElement('beforebegin',d)}}
const campo=cx=>{const g=cx.previousElementSibling;return g?{prod:Q('[data-sv="prod"]',g),lote:Q('[data-sv="lote"]',g),val:Q('[data-sv="val"]',g)}:{}};
const avisa=x=>x&&x.dispatchEvent(new Event('input',{bubbles:true}));
function mais(cx){const b=Q('[data-pxprmais]',cx),c=campo(cx);if(b&&c.prod)b.hidden=!parte(c.prod.value).fim}
/* junta lote e validade ao nome, para caber mais de um produto no mesmo campo */
const junta=c=>{const a=parte(c.prod.value);let f=a.fim;if(f&&c.lote.value.trim())f+=', lote '+c.lote.value.trim();if(f&&c.val.value)f+=', validade '+fD(c.val.value);return(a.antes?a.antes+'; ':'')+f};
function escolhe(cx,id){const i=EST.find(x=>x.id===id);if(!i)return;const m=cx.dataset.modo;
  if(m==='enf'){const c=campo(cx);if(!c.prod)return;const a=parte(c.prod.value);
    c.prod.value=(a.antes?a.antes+'; ':'')+i.nome;c.lote.value=i.lote;c.val.value=i.val;avisa(c.prod);fecha(cx);mais(cx)}
  else if(m==='sessao'){const t=Q('#sItens');t.value=(t.value.trim()?t.value.replace(/\s+$/,'')+'\n':'')+i.nome;avisa(t);const b=Q('.pxPrB',cx);if(b)b.value='';abre(cx,'');T(i.nome+' colocado na sessão. Salve quando terminar.')}
  else if(m==='saida'&&window.pxSaidaMais){pxSaidaMais(i.id)}
  if(vencido(i))T('Atenção: '+i.nome+' venceu em '+fD(i.val)+'. Confira antes de usar.')}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;const cx=t.closest('.pxPr');
  if(cx){let b=t.closest('[data-pxprod]');if(b){e.preventDefault();escolhe(cx,b.dataset.pxprod);return}
    b=t.closest('[data-pxprabre]');if(b){e.preventDefault();const p=painel(cx);if(p.hidden){abre(cx,'');const q=Q('.pxPrB',p);if(q){q.value='';if(!matchMedia('(pointer:coarse)').matches)q.focus()}}else fecha(cx);return}
    b=t.closest('[data-pxprmais]');if(b){e.preventDefault();const c=campo(cx);c.prod.value=junta(c)+'; ';c.lote.value='';c.val.value='';avisa(c.prod);mais(cx);abre(cx,'')}
    return}
  document.querySelectorAll('.pxPr[data-modo="enf"]').forEach(x=>{const c=campo(x);if(t!==c.prod&&!(t.closest('label')&&t.closest('label').contains(c.prod)))fecha(x)})});
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('#pxEnfPro input[data-sv="prod"]')){poe();const g=t.closest('.pxEnfSv'),cx=g&&g.nextElementSibling;if(cx&&cx.classList.contains('pxPr'))abre(cx,'')}});
document.addEventListener('input',e=>{const t=e.target;if(!t.matches)return;
  if(t.matches('.pxPrB')){abre(t.closest('.pxPr'),t.value);return}
  if(t.matches('#pxEnfPro input[data-sv="prod"]')&&e.isTrusted){const cx=t.closest('.pxEnfSv').nextElementSibling;if(cx&&cx.classList.contains('pxPr')){abre(cx,parte(t.value).fim);mais(cx)}}});
document.addEventListener('keydown',e=>{const cx=e.target.closest&&(e.target.closest('.pxPr')||(e.target.matches('#pxEnfPro input[data-sv="prod"]')&&e.target.closest('.pxEnfSv').nextElementSibling));if(!cx||!cx.classList||!cx.classList.contains('pxPr'))return;
  if(e.key==='Escape'&&!painel(cx).hidden){e.preventDefault();e.stopPropagation();fecha(cx)}else if(e.key==='Enter'&&e.target.matches('.pxPrB'))e.preventDefault()});
const st=document.createElement('style');st.textContent='.pxEnfSv label:has(input[data-sv="prod"]){grid-column:1/-1}.pxPr{margin:6px 0 10px}.pxPrP{margin-top:8px;border:1px solid var(--line,#e6d6bb);border-radius:12px;background:var(--card,#fffdf9);padding:8px}.pxPrB{width:100%;box-sizing:border-box;margin:0 0 8px}.pxPrL{max-height:300px;overflow:auto;-webkit-overflow-scrolling:touch}.pxPrL .note{margin:6px}.pxPrL .pxPrI{display:block;width:100%;box-sizing:border-box;text-align:left;border:0;border-bottom:1px solid var(--line,#eee2cc);border-radius:0;background:none;padding:10px 8px;min-height:46px;white-space:normal;color:inherit;font:inherit}.pxPrL .pxPrI:last-child{border-bottom:0}.pxPrL .pxPrI:hover,.pxPrL .pxPrI:focus-visible{background:#f7efe2}.pxPrI b{display:block;font-weight:600}.pxPrI small{color:var(--mut,#7f6d5d)}.pxPrI.ve small{color:var(--late,#a33)}@media print{.pxPr{display:none!important}}';document.head.appendChild(st);
let ag=null;const mo=new MutationObserver(()=>{if(ag)return;ag=setTimeout(()=>{ag=null;poe()},120)});
function ini(){mo.observe(document.body,{childList:true,subtree:true});let n=0;const iv=setInterval(()=>{poe();if(ouve||++n>120)clearInterval(iv)},700)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
})();
