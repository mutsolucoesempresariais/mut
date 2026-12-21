/* PrescrIA · links de teste grátis de 5 dias por especialidade (?esp=<slug> ou ?especialidade=<slug>)
   Sem ?esp= e sem escopo guardado nesta aba/neste navegador vindo de um link: nada muda. */
(function(){
'use strict';
const ESP={
 derma:{nome:'Dermatologia',areas:['derma']},
 dermaharmo:{nome:'Dermatologia com Harmonização',areas:['derma','harmo']},
 geral:{nome:'Clínica Geral',areas:['geral']},
 pedi:{nome:'Pediatria',areas:['pedi']},
 gine:{nome:'Ginecologia',areas:['gine']},
 endo:{nome:'Endocrinologia',areas:['endo']},
 nutro:{nome:'Nutrologia',areas:['nutro']},
 trico:{nome:'Tricologia',areas:['trico']},
 harmo:{nome:'Harmonização Facial e Corporal',areas:['harmo']}
};
const ALIAS={
 dermatologia:'derma',derma:'derma',dermato:'derma',
 'dermatologia-com-harmonizacao':'dermaharmo','dermatologia-harmonizacao':'dermaharmo','dermato-harmonizacao':'dermaharmo','dermatologia-e-harmonizacao':'dermaharmo',dermaharmo:'dermaharmo',
 'clinica-geral':'geral',clinico:'geral',clinica:'geral','clinica-medica':'geral',generalista:'geral',geral:'geral',
 pediatria:'pedi',pedi:'pedi',
 ginecologia:'gine','ginecologia-e-obstetricia':'gine',gine:'gine',
 endocrinologia:'endo','endocrinologia-e-metabologia':'endo',endo:'endo',
 nutrologia:'nutro',nutro:'nutro',
 tricologia:'trico',trico:'trico',
 harmonizacao:'harmo','harmonizacao-facial-e-corporal':'harmo','harmonizacao-facial':'harmo',harmo:'harmo'
};
const TODAS=['derma','harmo','trico','nutro','endo','geral','gine','pedi'];
const DONAS=['nandanq.cabral@gmail.com','mutsolucoesempresariais@gmail.com'];
const KL='px-esp-escopo',KS='px-esp-sessao';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[\s_+]+/g,'-').replace(/[^a-z0-9-]/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'');
const lg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ls=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const sg=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}},ss=(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}};
function limpar(){try{localStorage.removeItem(KL)}catch(e){}try{sessionStorage.removeItem(KS)}catch(e){}}

let escopo=null,veioDoLink=false;
try{
  const q=new URLSearchParams(location.search);
  let raw=q.has('esp')?q.get('esp'):(q.has('especialidade')?q.get('especialidade'):null);
  if(raw!==null){
    const n=norm(raw);
    if(n==='todas'||n==='todos'||n==='tudo'){limpar()}
    else if(ALIAS[n]){escopo=ALIAS[n];veioDoLink=true;ls(KL,escopo);ss(KS,escopo)}
  }else{
    const hs=String(location.hash||'')+String(location.search||'');
    const volta=/access_token=|type=signup|type=recovery|type=magiclink|type=invite|[?&#]code=|error_code=/.test(hs);
    const s=sg(KS)||(volta?lg(KL):null);
    if(s&&ESP[s]){escopo=s;ss(KS,s)}
  }
}catch(e){}
window.PX_ESP={escopo:()=>escopo,veioDoLink:()=>veioDoLink};
if(!escopo)return;

const E=ESP[escopo];
const emailAtual=()=>{try{return String((window.PX&&PX.email)||'').toLowerCase()}catch(e){return ''}};
const ehProprietaria=()=>DONAS.includes(emailAtual());
const ativo=()=>!!escopo&&!ehProprietaria();

const st=document.createElement('style');st.id='pxEspCss';
st.textContent=`
#pxEspFaixa{font:500 13px/1.45 Montserrat,system-ui,sans-serif;color:var(--brown,#634a38);text-align:center;margin:0 0 14px;padding:0 4px}
#pxEspFaixa b{display:block;font:700 24px/1.15 'Cormorant Garamond',Georgia,serif;letter-spacing:.04em;color:var(--brown,#634a38);margin-bottom:2px}
#pxEspFaixa small{display:block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut,#7a6450)}
#pxEspTopo{margin:6px 12px 10px;font:500 11px/1.4 Montserrat,system-ui,sans-serif;color:var(--mut,#7a6450)}
#pxEspTopo b{display:block;font-size:12.5px;color:var(--brown,#634a38);font-weight:600}
#pxEspTopo button,#pxEspNota button{background:none;border:0;padding:0;margin-top:4px;font:600 11.5px Montserrat,system-ui,sans-serif;color:var(--gold,#a8823a);text-decoration:underline;cursor:pointer;width:auto;min-height:0}
#pxEspNota{margin:4px 0 14px;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:var(--mut,#7a6450)}
#pxEspNota b{color:var(--brown,#634a38)}
`;
document.head.appendChild(st);

function faixaGate(){
  const g=document.querySelector('#pxGate .bx');if(!g)return;
  let f=g.querySelector('#pxEspFaixa');
  if(!ativo()){if(f)f.remove();return}
  if(f&&f.dataset.e===escopo)return;
  if(f)f.remove();
  f=document.createElement('div');f.id='pxEspFaixa';f.dataset.e=escopo;
  f.innerHTML='<b>PrescrIA · '+E.nome+'</b><small>Teste grátis de 5 dias · '+E.nome+'</small>';
  const h1=g.querySelector('h1');if(h1)h1.insertAdjacentElement('afterend',f);else g.prepend(f);
}

function estiloAreas(){
  let s=document.getElementById('pxEspAreasCss');if(!s){s=document.createElement('style');s.id='pxEspAreasCss';document.head.appendChild(s)}
  if(!ativo()){s.textContent='';document.body.classList.remove('pxEspEscopo');return}
  document.body.classList.add('pxEspEscopo');
  const fora=TODAS.filter(k=>!E.areas.includes(k));
  s.textContent=fora.map(k=>'#pxLado [data-main="'+k+'"],nav.main [data-main="'+k+'"]').join(',')+(fora.length?'{display:none!important}':'')
    +E.areas.map(k=>'#v-'+k+' .dmBox:has([data-ar="modo"]),#v-'+k+' .dmBox:has([data-dm="modo"])').join(',')+'{display:none!important}';
}

function topoLado(){
  const lado=document.getElementById('pxLado');if(!lado)return;
  let t=document.getElementById('pxEspTopo');
  if(!ativo()||!document.body.classList.contains('pxL')){if(t)t.remove();return}
  if(t&&t.isConnected)return;
  t=document.createElement('div');t.id='pxEspTopo';
  t.innerHTML='<b>PrescrIA · '+E.nome+'</b>Teste grátis de 5 dias · '+E.nome+'<br><button type="button" data-esp-todas>Ver todas as especialidades</button>';
  const m=lado.querySelector('.pxMarca');if(m)m.insertAdjacentElement('afterend',t);else lado.prepend(t);
}

function notaArea(){
  if(!ativo())return;
  E.areas.forEach(k=>{
    const v=document.getElementById('v-'+k);if(!v||v.hidden||!v.childElementCount)return;
    if(v.querySelector('#pxEspNota'))return;
    const n=document.createElement('p');n.id='pxEspNota';n.className='pxEspNota';
    n.innerHTML='<b>Teste grátis de 5 dias · '+E.nome+'</b> · Seu teste é da área de '+E.nome+'. <button type="button" data-esp-todas>Ver todas as especialidades (plano Elite)</button>';
    v.insertBefore(n,v.firstChild);
  });
}

let abriu=false;
function abrirArea(){
  if(abriu||!ativo())return;
  const k=E.areas[0];
  const b=document.querySelector('#pxLado [data-main="'+k+'"]')||document.querySelector('[data-main="'+k+'"]');
  const v=document.getElementById('v-'+k);
  if(!b||!v||b.hidden)return;
  const hh=location.hash.slice(1);
  if(hh&&hh!=='receitas'&&!E.areas.includes(hh)&&document.getElementById('v-'+hh)){abriu=true;return}
  abriu=true;b.click();
}

function bloquear(e){
  if(!ativo())return;
  const b=e.target.closest&&e.target.closest('[data-main]');if(!b)return;
  const k=b.getAttribute('data-main');
  if(TODAS.includes(k)&&!E.areas.includes(k)){e.preventDefault();e.stopImmediatePropagation()}
}
document.addEventListener('click',bloquear,true);

document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-esp-todas]');if(!t)return;
  e.preventDefault();limpar();escopo=null;location.href=location.origin+location.pathname;
},true);

/* se alguém chegar a outra área por link interno (#harmo etc.), volta para a área do teste */
function conferirTela(){
  if(!ativo())return;
  for(const k of TODAS){if(E.areas.includes(k))continue;const v=document.getElementById('v-'+k);
    if(v&&!v.hidden){const b=document.querySelector('[data-main="'+E.areas[0]+'"]');if(b)b.click();return}}
}

function aplicar(){try{faixaGate();estiloAreas();topoLado();abrirArea();notaArea();conferirTela()}catch(e){}}
let pend=null;
const mo=new MutationObserver(()=>{if(pend)return;pend=setTimeout(()=>{pend=null;aplicar()},60)});
function ini(){aplicar();mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});let n=0;const iv=setInterval(()=>{n++;aplicar();if(n>40)clearInterval(iv)},500)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
})();
