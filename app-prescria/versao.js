/* Mut PrescrIA · versão nova sozinha (26/12/2026)
   A tela que fica aberta por dias passa a pegar a versão nova sem ninguém apertar F5.
   Só recarrega quando não há nada digitado nem aberto; se houver, mostra um aviso com o botão Atualizar. */
(function(){
'use strict';
if(window.__pxVersaoV1||window.__pxPrevia)return;window.__pxVersaoV1=1;
if(!/^https?:$/.test(location.protocol))return;
const url=location.pathname+location.search,MIN=6e4,SS='px-versao-alvo';
const lista=t=>[...t.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).join('|');
const daqui=()=>[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src'));
const soma=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h+'-'+t.length};
let base=null,quando='',nova='',ultimaVez=0,gesto=0,olhando=false,indo=false;
const mexidos=new Map();

/* ---------- posso recarregar agora? ---------- */
const campo=el=>el&&el.tagName&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!/^(perfil|mrxQ)$/.test(el.id)&&(el.type||'')!=='search';
['input','change'].forEach(n=>document.addEventListener(n,e=>{const el=e.target;if(!e.isTrusted&&!(el.closest&&el.closest('#v-receitas,[contenteditable]')))return;if(e.isTrusted)gesto=Date.now();if(campo(el)||(el&&el.isContentEditable))mexidos.set(el,Date.now())},true));
['pointerdown','keydown','wheel','touchstart'].forEach(n=>document.addEventListener(n,()=>{gesto=Date.now()},{capture:true,passive:true}));
document.addEventListener('px-salvo',()=>{salvo=montado();for(const el of mexidos.keys())if(/^(pac|pxIdIn|data)$/.test(el.id)||(el.closest&&el.closest('#v-receitas')))mexidos.delete(el)});
let sons=[];try{const m=navigator.mediaDevices,g=m&&m.getUserMedia;if(g)m.getUserMedia=function(){const p=g.apply(m,arguments);p.then(s=>sons.push(s)).catch(()=>{});return p}}catch(e){}
/* o PrescrIA já guarda sozinho o que se digita fora das áreas data-nosave e devolve ao reabrir: ali basta esperar meia hora */
const guardado=el=>/^(pac|pxIdIn)$/.test(el.id)||!el.closest('[data-nosave]');
/* o que foi montado só com toques (fórmulas, itens, exames) e ainda não foi salvo */
let salvo='';
function montado(){const L=[];document.querySelectorAll('#escolhidas .chip,#exEsc .chip').forEach(x=>L.push(x.textContent));const a=window.pxApi||{};
  [a.rxB,a.docB].forEach(B=>{if(!B)return;const it=(B.itens||[]).filter(i=>Object.values(i||{}).some(Boolean));if(it.length)L.push(JSON.stringify(it));if(B.dirty&&B.root){const t=B.root.querySelector('.bTxt');if(t&&t.value.trim())L.push(t.value)}});return L.join('|')}
function ocupado(){
  if(document.querySelector('dialog[open],#pxIA,#pxPronto,#pxGate input[autocomplete="new-password"]'))return true;
  if(sons.some(s=>s.getTracks().some(t=>t.readyState==='live')))return true;
  const m=montado();if(m&&m!==salvo)return true;
  for(const [el,t] of mexidos){if(!el.isConnected){mexidos.delete(el);continue}
    if(el.tagName==='SELECT'||/^(checkbox|radio|range|color|date|time|month)$/.test(el.type||'')){if(Date.now()-t<10*MIN)return true;continue}
    if(!el.isContentEditable&&guardado(el)&&Date.now()-t>30*MIN)continue;
    if(String(el.isContentEditable?el.textContent:el.value).trim())return true}
  return false}
const parado=()=>document.hidden||!gesto||Date.now()-gesto>MIN;

/* ---------- aviso ---------- */
function aviso(){let a=document.getElementById('pxVersao');if(a)return;a=document.createElement('div');a.id='pxVersao';a.setAttribute('role','status');
  a.innerHTML='<span>Tem versão nova do Mut PrescrIA. Termine o que está fazendo e toque em Atualizar.</span><button type="button" class="pri">Atualizar</button>';
  const bt=a.querySelector('button');bt.onclick=()=>{if(ocupado()&&!bt.dataset.ok){bt.dataset.ok='1';a.querySelector('span').textContent='Há algo sem salvar nesta tela. Se atualizar agora, ele se perde.';bt.textContent='Atualizar Mesmo Assim';setTimeout(()=>{if(a.isConnected)a.remove()},8000);return}vai(true)};document.body.appendChild(a)}
const st=document.createElement('style');st.textContent='#pxVersao{position:fixed;top:66px;left:50%;transform:translateX(-50%);z-index:56;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;display:flex;gap:12px;align-items:center;padding:8px 10px 8px 16px;border:1px solid var(--gold,#a8823a);border-radius:14px;background:var(--card,#fffdf8);color:var(--ink,#4a3322);box-shadow:0 6px 18px rgba(60,40,20,.14);font:14px/1.35 Montserrat,system-ui,sans-serif}#pxVersao button{flex:none;min-height:44px}@media print{#pxVersao{display:none!important}}';document.head.appendChild(st);

/* ---------- olhar e trocar ---------- */
async function vai(aMao){if(indo)return;indo=true;
  try{const t=await (await fetch(url,{cache:'reload'})).text(),h=soma(t);
    if(!aMao){let j='';try{j=sessionStorage.getItem(SS)}catch(e){}if(j===h||ocupado()||!parado()){indo=false;return}}
    try{sessionStorage.setItem(SS,h)}catch(e){}
    location.reload()}catch(e){indo=false}}
function tenta(){if(!nova||indo)return;if(ocupado()){aviso();return}if(parado())vai(false)}
async function olha(){if(olhando||indo)return;if(nova){tenta();return}if(Date.now()-ultimaVez<2e4)return;olhando=true;ultimaVez=Date.now();
  try{
    if(base===null){const r=await fetch(url,{cache:'force-cache'});if(!r.ok)return;const t=await r.text();quando=r.headers.get('last-modified')||'';
      const L=daqui();base=lista(t).split('|').every(s=>L.includes(s))?soma(t):'velha'}
    const c=await fetch(url,{method:'HEAD',cache:'no-store'});if(!c.ok)return;const m=c.headers.get('last-modified')||'';
    if(base!=='velha'&&m&&m===quando)return;
    const r=await fetch(url,{cache:'no-store'});if(!r.ok)return;const t=await r.text();if(!/<\/html>\s*$/i.test(t)&&!/versao\.js/.test(t))return;
    const h=soma(t);if(h===base){quando=m;return}nova=h;tenta()
  }catch(e){}finally{olhando=false}}
document.addEventListener('visibilitychange',()=>{setTimeout(olha,document.hidden?3e4:50)});
addEventListener('focus',()=>setTimeout(olha,50));addEventListener('pageshow',e=>{if(e.persisted)olha()});addEventListener('online',olha);
setInterval(olha,5*MIN);setInterval(()=>{if(nova)tenta()},15e3);
if(document.readyState==='complete')olha();else addEventListener('load',olha);
window.pxVersao={olha:()=>{ultimaVez=0;return olha()},ocupado,estado:()=>({base,nova,quando})};
})();
