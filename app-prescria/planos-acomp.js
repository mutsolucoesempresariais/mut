/* Mut PrescrIA · Planos de Acompanhamento (29/12/2026).
   A tabela dos planos do consultório num lugar só: o que cada plano inclui, Pix, cartão e quanto sobra.
   Só aparece na conta da dona do consultório da Dra. Fernanda Cabral (médica). A enfermagem e as outras contas não veem.
   Nenhum valor fica neste arquivo: tudo é lido da conta (coleção tabela_planos) e pode ser mudado na própria tela. */
(function(){
'use strict';
if(window.__pxPlAc)return;window.__pxPlAc=1;
const K='placomp',COL='tabela_planos',NOME='Planos de Acompanhamento';
const Q=(s,r)=>(r||document).querySelector(s);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const T=m=>{try{pxApi.toast(m)}catch(e){}};
const DB=()=>window.pxApi&&pxApi.db;
const PXo=()=>window.PX||{};
const dona=()=>{const p=PXo();return !!(p.pronto&&p.dono&&p.papel==='med')};
const dela=()=>{const p=PXo();return /fernanda[\s\S]*cabral/i.test(String(p.donoNome||'')+' '+String(p.dono?p.nome||'':'')+' '+String(p.clinicaNome||''))};
const pode=()=>dona()&&dela();
const R=v=>'R$ '+Math.round(Number(v)||0).toLocaleString('pt-BR');
const num=v=>{let s=String(v==null?'':v).replace(/[^\d.,]/g,'');if(!s)return null;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return isFinite(n)&&n>0?Math.round(n*100)/100:null};
const sugCartao=pix=>pix?Math.ceil(pix/0.85/30)*30:null; /* taxa da maquininha de 15% embutida, parcela redonda */
const GRUPOS=[['emag','Emagrecimento'],['cap','Capilar'],['perf','Performance'],['outros','Outros planos'],['avulso','Avulsos e promoções']];
const nomeG=g=>(GRUPOS.find(x=>x[0]===g)||[0,'Outros planos'])[1];
let PL=[],ok=false,aba='emag',ouvindo=false,edit=null;

/* ---------- estilo (dourado, sem azul) ---------- */
const st=document.createElement('style');st.textContent=`
#v-${K} .pxPaTabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
#v-${K} .pxPaTabs button{border:1px solid #d9c49c;background:#fffdf9;color:#6b4f1d;border-radius:999px;padding:8px 14px;min-height:40px;cursor:pointer;font-weight:600}
#v-${K} .pxPaTabs button[aria-pressed=true]{background:#b28934;border-color:#b28934;color:#fff}
#v-${K} .pxPaT{width:100%;border-collapse:collapse;font-size:14px}
#v-${K} .pxPaT th{background:#6b4f1d;color:#fff;text-align:left;padding:9px 10px;font-weight:600;vertical-align:bottom}
#v-${K} .pxPaT td{padding:10px;border-bottom:1px solid #eadfcd;vertical-align:top}
#v-${K} .pxPaT tbody tr:nth-child(even) td{background:#fbf7ef}
#v-${K} .pxPaT .n{text-align:right;white-space:nowrap}
#v-${K} .pxPaT td b{display:block;margin-bottom:2px}
#v-${K} .pxPaT small{color:#8a7a5c}
#v-${K} .pxPaT .pxPaEd{margin-top:6px}
#v-${K} .pxPaSob{color:#4d7a35;font-weight:600}
#v-${K} .pxPaVazio{padding:18px;border:1px dashed #d9c49c;border-radius:12px;color:#6b4f1d}
#pxPaDlg{border:1px solid #d9c49c;border-radius:16px;padding:20px;width:min(560px,94vw);box-sizing:border-box;background:var(--card,#fff);color:var(--ink,#2b2418)}
#pxPaDlg label{display:flex;flex-direction:column;gap:4px;font-size:13px;margin:8px 0}
#pxPaDlg input,#pxPaDlg select,#pxPaDlg textarea{width:100%;box-sizing:border-box;min-height:40px}
#pxPaDlg textarea{min-height:110px}
#pxPaDlg .pxPaG{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}
#pxPaDlg .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
@media(max-width:700px){
 #v-${K} .pxPaT thead{display:none}
 #v-${K} .pxPaT,#v-${K} .pxPaT tbody,#v-${K} .pxPaT tr,#v-${K} .pxPaT td{display:block;width:100%;box-sizing:border-box}
 #v-${K} .pxPaT tr{border:1px solid #eadfcd;border-radius:12px;margin:0 0 12px;overflow:hidden}
 #v-${K} .pxPaT td{border:0;padding:6px 12px;background:transparent!important}
 #v-${K} .pxPaT td.n{text-align:left;display:flex;justify-content:space-between;gap:10px}
 #v-${K} .pxPaT td.n::before{content:attr(data-l);color:#8a7a5c;font-weight:400}
 #v-${K} .pxPaT tr td:first-child{background:#fbf7ef!important;padding-top:10px}
 #pxPaDlg .pxPaG{grid-template-columns:1fr}
}`;document.head.appendChild(st);

/* ---------- textos de valor ---------- */
const pixTx=p=>p.pix?R(p.pix)+(p.periodo?' '+p.periodo:''):'—';
const cartaoTx=p=>{if(!p.cartao)return '—';const n=Number(p.parcelas)||1;return n>1?n+'x de '+R(p.cartao/n):R(p.cartao)};
const sobraTx=p=>p.sobra==null||p.sobra===''?'—':R(p.sobra)+(p.sobraObs?' '+p.sobraObs:'');
const ordena=(a,b)=>(Number(a.ordem)||999)-(Number(b.ordem)||999)||String(a.nome).localeCompare(String(b.nome),'pt');

function vista(){let v=Q('#v-'+K);if(!v){const ref=Q('#v-receitas');if(!ref)return null;v=document.createElement('div');v.id='v-'+K;v.className='pwrap pxArea';v.hidden=true;v.setAttribute('data-nosave','');ref.parentElement.insertBefore(v,ref)}return v}

function desenha(){
  const v=Q('#v-'+K);if(!v||!pode())return;
  const a=document.activeElement;if(v.contains(a)&&a.matches('input,select,textarea'))return;
  const L=PL.filter(p=>(p.grupo||'outros')===aba).sort(ordena);
  const tabs=GRUPOS.map(([g,n])=>{const q=PL.filter(p=>(p.grupo||'outros')===g).length;return `<button type="button" data-pa-aba="${g}" aria-pressed="${g===aba}">${E(n)}${q?' ('+q+')':''}</button>`}).join('');
  const linhas=L.map(p=>`<tr><td><b>${E(p.nome)}</b>${p.inclui?`<span>${E(p.inclui)}</span>`:''}${p.obs?`<br><small>${E(p.obs)}</small>`:''}<div class="pxPaEd"><button type="button" class="sm" data-pa-ed="${E(p.id)}">Editar</button></div></td>
    <td class="n" data-l="Pix">${E(pixTx(p))}</td><td class="n" data-l="Cartão">${E(cartaoTx(p))}</td><td class="n pxPaSob" data-l="Sobra">${E(sobraTx(p))}</td></tr>`).join('');
  v.innerHTML=`<section class="card box"><h2>${NOME}</h2>
  <p class="note" style="margin:0 0 12px">Só na sua conta. Cartão em até 3x sem juros, com a taxa da maquininha (15%) já no valor. Sobra é o que fica depois dos custos do plano (medicação, ampolas, manipulado, material e enfermagem).</p>
  <div class="pxPaTabs" role="group" aria-label="Tipo de plano">${tabs}</div>
  ${!ok?'<p class="note">Carregando…</p>':L.length?`<table class="pxPaT"><thead><tr><th>Plano</th><th class="n">Pix</th><th class="n">Cartão</th><th class="n">Sobra</th></tr></thead><tbody>${linhas}</tbody></table>`:`<div class="pxPaVazio">Nenhum plano em ${E(nomeG(aba))} ainda.</div>`}
  <div class="row" style="margin-top:14px"><button type="button" class="primary" data-pa-novo="1">+ Novo plano</button></div></section>`;
}

/* ---------- editar e criar ---------- */
function dialogo(p){
  edit=p?{...p}:{id:'pa_'+Date.now().toString(36),grupo:aba,ordem:(Math.max(0,...PL.filter(x=>(x.grupo||'outros')===aba).map(x=>Number(x.ordem)||0))+1),parcelas:3};
  let d=Q('#pxPaDlg');if(!d){d=document.createElement('dialog');d.id='pxPaDlg';document.body.appendChild(d)}
  const x=edit;
  d.innerHTML=`<form method="dialog"><h3 style="margin:0 0 6px">${p?'Editar plano':'Novo plano'}</h3>
  <label>Nome do plano<input data-pf="nome" value="${E(x.nome||'')}" required></label>
  <label>Onde fica<select data-pf="grupo">${GRUPOS.map(([g,n])=>`<option value="${g}"${g===(x.grupo||'outros')?' selected':''}>${E(n)}</option>`).join('')}</select></label>
  <label>O que inclui<textarea data-pf="inclui">${E(x.inclui||'')}</textarea></label>
  <div class="pxPaG">
   <label>Pix (R$)<input data-pf="pix" inputmode="decimal" value="${x.pix?E(String(x.pix).replace('.',',')):''}"></label>
   <label>Período (ex.: / mês, · 3 meses)<input data-pf="periodo" value="${E(x.periodo||'')}"></label>
   <label>Cartão, total (R$)<input data-pf="cartao" inputmode="decimal" value="${x.cartao?E(String(x.cartao).replace('.',',')):''}" placeholder="Vazio: calcula com 15%"></label>
   <label>Parcelas no cartão<select data-pf="parcelas">${[1,2,3].map(n=>`<option${n===(Number(x.parcelas)||1)?' selected':''}>${n}</option>`).join('')}</select></label>
   <label>Sobra (R$)<input data-pf="sobra" inputmode="decimal" value="${x.sobra!=null&&x.sobra!==''?E(String(x.sobra).replace('.',',')):''}"></label>
   <label>Sobra é (ex.: por mês, no plano)<input data-pf="sobraObs" value="${E(x.sobraObs||'')}"></label>
  </div>
  <label>Observação<input data-pf="obs" value="${E(x.obs||'')}"></label>
  <div class="row"><button type="button" class="primary" data-pa-salva="1">Salvar</button><button type="button" data-pa-fecha="1">Cancelar</button>${p?'<button type="button" data-pa-tira="1" style="margin-left:auto">Tirar da tabela</button>':''}</div></form>`;
  d.showModal?d.showModal():d.setAttribute('open','');
}
const fecha=()=>{const d=Q('#pxPaDlg');if(d){d.close?d.close():d.removeAttribute('open')}edit=null};
async function salva(){
  const d=Q('#pxPaDlg');if(!d||!edit)return;const f=k=>Q('[data-pf="'+k+'"]',d).value.trim();
  const nome=f('nome');if(!nome){T('Escreva o nome do plano.');return}
  const pix=num(f('pix')),cartao=num(f('cartao'))||sugCartao(pix),sob=f('sobra');
  const dado={...edit,nome,grupo:f('grupo'),inclui:f('inclui'),pix,periodo:f('periodo'),cartao,parcelas:Number(f('parcelas'))||1,sobra:sob===''?null:num(sob),sobraObs:f('sobraObs'),obs:f('obs'),atualizado:new Date().toISOString()};
  const id=dado.id;delete dado.id;
  try{await DB().doc(COL+'/'+id).set(dado);aba=dado.grupo;fecha();T('Plano salvo.')}catch(e){T('Não consegui salvar agora. Tente de novo.')}
}
async function tira(){
  if(!edit)return;if(!confirm('Tirar "'+(edit.nome||'este plano')+'" da tabela?'))return;
  try{await DB().doc(COL+'/'+edit.id).delete();fecha();T('Plano tirado da tabela.')}catch(e){T('Não consegui tirar agora.')}
}
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-pa-aba],[data-pa-ed],[data-pa-novo],[data-pa-salva],[data-pa-fecha],[data-pa-tira]');if(!t||!pode())return;
  if(t.dataset.paAba){aba=t.dataset.paAba;desenha();return}
  if(t.dataset.paEd){const p=PL.find(x=>x.id===t.dataset.paEd);if(p)dialogo(p);return}
  if(t.dataset.paNovo){dialogo(null);return}
  if(t.dataset.paSalva){salva();return}
  if(t.dataset.paFecha){fecha();return}
  if(t.dataset.paTira){tira();return}
});

/* ---------- registro no menu ---------- */
function ouvir(){if(ouvindo||!DB())return;ouvindo=true;
  DB().collection(COL).onSnapshot(s=>{PL=s.docs.map(d=>({id:d.id,...d.data()}));ok=true;desenha()},()=>{ok=true;desenha()})}
function registra(){
  const api=window.pxApi;if(!api||!PXo().pronto||!DB())return false;
  if(!pode())return true;
  let A;try{A=api.ABAS}catch(e){}if(!A)return false;
  if(!vista())return false;if(!A.includes(K))A.push(K);
  if(!Q('#pxLado [data-main="'+K+'"]')){const ref=Q('#pxLado [data-main="planos"]')||Q('#pxLado [data-main="orc"]');if(!ref)return false;
    const b=document.createElement('button');b.setAttribute('data-main',K);b.setAttribute('aria-pressed','false');b.textContent=NOME;ref.insertAdjacentElement('afterend',b)}
  ouvir();
  if(location.hash.slice(1)===K&&Q('#v-'+K).hidden){try{Q('#pxLado [data-main="'+K+'"]').click()}catch(e){}}
  return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pxLado [data-main="'+K+'"]');if(b)setTimeout(desenha,40)});
let n=0;function ini(){const iv=setInterval(()=>{n++;if((registra()&&Q('#pxLado [data-main="'+K+'"]'))||n>240)clearInterval(iv)},500);
  new MutationObserver(()=>{clearTimeout(ini._t);ini._t=setTimeout(()=>{if(pode()&&!Q('#pxLado [data-main="'+K+'"]'))registra()},200)}).observe(document.body,{childList:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
})();
