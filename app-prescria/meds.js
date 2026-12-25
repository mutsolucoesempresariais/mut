/* Mut PrescrIA · Busca rápida de medicamentos (base oficial aberta Anvisa/CMED) + dermocosméticos.
   Carrega medicamentos-anvisa.json sob demanda (na primeira vez que o campo recebe foco). */
(function(){
'use strict';
if(window.MutMeds)return;

const ARQ='medicamentos-anvisa.json';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- especialidade / dermocosméticos ---------- */
const ALIAS={dermatologia:'derma',derma:'derma',dermato:'derma',
 'dermatologia-com-harmonizacao':'dermaharmo','dermatologia-harmonizacao':'dermaharmo','dermato-harmonizacao':'dermaharmo','dermatologia-e-harmonizacao':'dermaharmo',dermaharmo:'dermaharmo',
 tricologia:'trico',trico:'trico',harmonizacao:'harmo','harmonizacao-facial-e-corporal':'harmo','harmonizacao-facial':'harmo',harmo:'harmo'};
const normSlug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[\s_+]+/g,'-').replace(/[^a-z0-9-]/g,'').replace(/-+/g,'-').replace(/^-|-$/g,'');
function slugAtual(){
  try{const q=new URLSearchParams(location.search);const raw=q.has('esp')?q.get('esp'):(q.has('especialidade')?q.get('especialidade'):null);
    if(raw!==null){const n=normSlug(raw);if(n==='todas'||n==='todos'||n==='tudo')return '';return ALIAS[n]||n}}
  catch(_){}
  try{const e=window.PX_ESP&&typeof PX_ESP.escopo==='function'?PX_ESP.escopo():null;if(e)return e}catch(_){}
  try{const s=sessionStorage.getItem('px-esp-sessao');if(s)return s}catch(_){}
  return '';
}
function ehFernanda(){
  try{const P=window.PX;if(!P)return false;const em=String(P.email||'').toLowerCase().trim();
    return em==='nandanq.cabral@gmail.com'||!!(P.status&&P.status.admin)}catch(_){return false}
}
function mostraDermo(){
  if(ehFernanda())return true;
  const s=String(slugAtual()||'').toLowerCase();
  if(!s)return false;
  return s==='derma'||s==='dermaharmo'||s==='trico'||/dermato|tricolo/.test(s);
}

/* ---------- base ---------- */
let base=null,carregando=null,idx=null;
function carregar(){
  if(base)return Promise.resolve(base);
  if(carregando)return carregando;
  let u=ARQ;try{u=new URL(ARQ,location.href).href}catch(_){}
  carregando=fetch(u,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(j=>{base=j;idx=indexar(j);return j})
    .catch(e=>{carregando=null;throw e});
  return carregando;
}
function indexar(j){
  const L=[];
  (j.meds||[]).forEach((m,i)=>{L.push({d:0,i,n:m[0],nn:norm(m[0]),pn:norm(m[1]||''),com:m[7]?1:0})});
  (j.dermo||[]).forEach((d,i)=>{L.push({d:1,i,n:d[0],nn:norm(d[0]),pn:norm(d[1]+' '+d[2])})});
  return L;
}
function casaPalavra(h,t){
  let k=h.indexOf(t);
  while(k>=0){if(k===0||/[^a-z0-9]/.test(h[k-1]))return k;k=h.indexOf(t,k+1)}
  return -1;
}
function buscar(q,lim,comDermo){
  if(!idx)return[];
  const toks=norm(q).split(/[^a-z0-9,.]+/).filter(Boolean);
  if(!toks.length)return[];
  const res=[];
  for(const e of idx){
    if(e.d&&!comDermo)continue;
    let sc=0,ok=true;
    for(const t of toks){
      const inN=e.nn.indexOf(t),inP=e.pn.indexOf(t);
      if(inN<0&&inP<0){ok=false;break}
      if(e.nn.startsWith(t))sc+=0; else if(inN>=0&&casaPalavra(e.nn,t)>=0)sc+=1; else if(e.pn.startsWith(t))sc+=2; else if(inP>=0&&casaPalavra(e.pn,t)>=0)sc+=3; else sc+=5;
    }
    if(!ok)continue;
    if(!e.d&&!e.com)sc+=0.3;
    res.push([sc,e]);
  }
  res.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n,'pt-BR')||a[1].i-b[1].i);
  return res.slice(0,lim||15).map(x=>x[1]);
}

/* ---------- apresentação legível ---------- */
const FORMAS=[['COM REV','Comprimido revestido'],['COM MAST','Comprimido mastigável'],['COM SUBL','Comprimido sublingual'],['COM ORODISP','Comprimido orodispersível'],['COM EFEV','Comprimido efervescente'],['COM','Comprimido'],
 ['CAP DURA','Cápsula'],['CAP MOLE','Cápsula mole'],['CAP','Cápsula'],['DRG','Drágea'],['PO SUS','Pó para suspensão'],['PÓ SUS','Pó para suspensão'],['SUS','Suspensão'],['XPE','Xarope'],['SOL GOT','Solução em gotas'],
 ['SOL INJ','Solução injetável'],['PO LIOF','Pó liofilizado injetável'],['PÓ LIOF','Pó liofilizado injetável'],['PO INJ','Pó injetável'],['SOL INFUS','Solução para infusão'],['SOL OR','Solução oral'],['SOL TOP','Solução tópica'],['SOL NAS','Solução nasal'],['SOL OFT','Solução oftálmica'],['SOL OTO','Solução otológica'],['SOL SPR','Spray'],['SOL','Solução'],
 ['CREM VAG','Creme vaginal'],['CREM DERM','Creme dermatológico'],['CREM','Creme'],['POM','Pomada'],['GEL','Gel'],['LOC','Loção'],['EMU','Emulsão'],['ADES','Adesivo transdérmico'],['SUP','Supositório'],['OVL','Óvulo'],['GRAN','Granulado'],['PAS DURA','Pastilha'],['PAS','Pastilha'],['SPR','Spray'],['SHAMP','Shampoo'],['SAB','Sabonete']];
function formaLegivel(c){
  const u=' '+String(c||'').toUpperCase()+' ';
  for(const [k,v] of FORMAS){if(u.includes(' '+k+' '))return v}
  return '';
}
function doseLegivel(c){
  /* associação: mostra todas as concentrações (antes saía só a primeira: 500 mg + 30 mg virava 500 mg) */
  if(/\+/.test(String(c||''))){const k=String(c).toUpperCase().match(/^\s*[\d.,+()\s\/]*(?:(?:MG|MCG|G|UI|ML)\b[\d.,+()\s\/]*)+/);if(k)return k[0].replace(/(\d)\s*(MG|MCG|G|ML|UI)\b/g,'$1 $2').replace(/\s*\+\s*/g,' + ').replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').replace(/UI/g,'@').toLowerCase().replace(/@/g,'UI').replace(/ml\b/g,'mL').trim()}
  const s=String(c||'').replace(/(\d)(MG|MCG|G|ML|UI)\b/g,'$1 $2');
  const m=s.match(/^\s*[\d.,+() ]*\d\s*(MG|MCG|G|UI|%)(\s*\/\s*(ML|G|DOSE))?|^\s*\([\d\s.,+]+\)\s*(MG|MCG|G|UI)(\s*\/\s*(ML|G))?/i);
  return m?m[0].trim().toLowerCase().replace(/\s*\/\s*/g,'/').replace(/\s+/g,' '):'';
}
function resumo(c){const d=doseLegivel(c),f=formaLegivel(c);return [d,f].filter(Boolean).join(' ')}
function tarjaTxt(t){return (base&&base.tarjas&&base.tarjas[t])||''}
function labsTxt(L){const a=Array.isArray(L)?L:[L];const ns=a.map(i=>base.labs[i]).filter(Boolean);if(!ns.length)return'';return ns.length>2?ns.slice(0,2).join(', ')+' +'+(ns.length-2):ns.join(', ')}
function itemInfo(e){
  if(e.d){const d=base.dermo[e.i];return {dermo:true,nome:d[0],marca:d[1],pa:d[2],apres:d[3],tarja:''}}
  const m=base.meds[e.i];
  return {dermo:false,nome:m[0],pa:m[1],forma:m[2],apres:base.apres[m[3]],tarja:tarjaTxt(m[4]),labs:labsTxt(m[5]),tipo:base.tipos[m[6]]||'',com:!!m[7]};
}

/* ---------- inserção na receita ---------- */
function linhaReceita(n,info){
  if(info.dermo)return n+') '+info.nome+' ('+info.marca+') — '+info.apres+'\n   Modo de uso: ';
  const d=doseLegivel(info.forma),f=formaLegivel(info.forma);
  const q=/^(Comprimido|Cápsula|Drágea|Pastilha)/.test(f)?'1 caixa':'1 unidade';
  return n+') '+info.nome+(d?' '+d:'')+(f?' — '+f:'')+' ('+q+')\n   Posologia: ';
}
function proximoNumero(txt){let mx=0;(txt.match(/^\s*(\d+)\)/gm)||[]).forEach(s=>{mx=Math.max(mx,parseInt(s,10)||0)});return mx+1}
function inserirTexto(ta,info){
  const v=ta.value.replace(/\s+$/,'');
  ta.value=(v?v+'\n\n':'')+linhaReceita(proximoNumero(v),info);
  ta.dispatchEvent(new Event('input',{bubbles:true}));
  ta.focus();try{ta.setSelectionRange(ta.value.length,ta.value.length)}catch(_){}
}
function preencherCampo(inp,info){
  const r=info.dermo?info.apres:resumo(info.forma);
  inp.value=info.nome+(r?' '+r:'')+(info.dermo?' ('+info.marca+')':'');
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  inp.focus();
}

/* ---------- interface ---------- */
const CSS=[
'.mmBusca{margin:10px 0 12px;position:relative;font-family:Montserrat,system-ui,sans-serif}',
'.mmBusca>label{display:block;font-size:12px;font-weight:600;letter-spacing:.04em;color:var(--brown,#634a38);margin:0 0 5px}',
'.mmBusca input.mmQ{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--line,#e6d8bc);border-radius:12px;background:var(--card,#fffdf8);color:var(--ink,#4a3322);font:500 14px Montserrat,system-ui,sans-serif;outline:none}',
'.mmBusca input.mmQ:focus{border-color:var(--gold,#a8823a);box-shadow:0 0 0 3px rgba(168,130,58,.15)}',
'.mmLista{list-style:none;margin:6px 0 0;padding:4px;border:1px solid var(--line,#e6d8bc);border-radius:12px;background:var(--card,#fffdf8);max-height:340px;overflow:auto;box-shadow:0 8px 24px rgba(74,51,34,.10)}',
'.mmLista[hidden]{display:none}',
'.mmLista li{margin:0}',
'.mmItem{display:block;width:100%;text-align:left;border:0;background:transparent;border-radius:9px;padding:8px 10px;cursor:pointer;color:var(--ink,#4a3322);font:500 13px/1.35 Montserrat,system-ui,sans-serif;min-height:0}',
'.mmItem:hover,.mmItem[aria-selected=true]{background:rgba(168,130,58,.12)}',
'.mmItem b{font-weight:700;color:var(--brown,#634a38)}',
'.mmItem .mmPa{display:block;font-style:italic;color:var(--mut,#7a6450);font-size:12px}',
'.mmItem .mmAp{display:block;color:var(--ink,#4a3322);font-size:12px}',
'.mmItem .mmLab{color:var(--mut,#7a6450);font-size:11.5px}',
'.mmSelo{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:600;letter-spacing:.03em;border:1px solid var(--line,#e6d8bc);color:var(--brown,#634a38);background:rgba(230,216,188,.35);vertical-align:middle}',
'.mmSelo.mmPreta{background:var(--brown,#634a38);color:#f6f1ea;border-color:var(--brown,#634a38)}',
'.mmSelo.mmDermo{background:rgba(168,130,58,.18);border-color:var(--gold,#a8823a);color:var(--brown,#634a38)}',
'.mmNota{margin:4px 2px 0;font-size:11px;color:var(--mut,#7a6450)}'
].join('\n');
function estilo(){if(document.getElementById('mmCss'))return;const s=document.createElement('style');s.id='mmCss';s.textContent=CSS;document.head.appendChild(s)}

function selo(info){
  if(info.dermo)return '<span class="mmSelo mmDermo">Dermocosmético</span>';
  const t=info.tarja;if(!t)return '';
  return '<span class="mmSelo'+(t==='Tarja Preta'?' mmPreta':'')+'">'+esc(t==='Sem Tarja'?'Venda livre':t)+'</span>';
}
function htmlItem(e,k){
  const i=itemInfo(e);
  if(i.dermo)return '<li role="option"><button type="button" class="mmItem" data-mmk="'+k+'"><b>'+esc(i.nome)+'</b>'+selo(i)+'<span class="mmPa">'+esc(i.marca)+' · '+esc(i.pa)+'</span><span class="mmAp">'+esc(i.apres)+'</span></button></li>';
  const r=resumo(i.forma);
  return '<li role="option"><button type="button" class="mmItem" data-mmk="'+k+'"><b>'+esc(i.nome)+'</b>'+(r?' · '+esc(r):'')+selo(i)
    +'<span class="mmPa">'+esc(i.pa||i.nome)+(i.tipo&&i.tipo!=='-'?' · '+esc(i.tipo):'')+'</span>'
    +'<span class="mmAp">'+esc(i.apres)+(i.labs?' <span class="mmLab">· '+esc(i.labs)+'</span>':'')+'</span></button></li>';
}

function criarCaixa(alvo){
  const box=document.createElement('div');box.className='mmBusca';box.setAttribute('data-raw','');
  const id='mmQ'+Math.random().toString(36).slice(2,7);
  const dermo=mostraDermo();
  box.innerHTML='<label for="'+id+'">Buscar medicamento (Base Anvisa/CMED)'+(dermo?' + dermocosméticos':'')+'</label>'
   +'<input class="mmQ" id="'+id+'" type="search" autocomplete="off" spellcheck="false" placeholder="'+(dermo?'Nome comercial, princípio ativo, Vichy, Dercos…':'Nome comercial ou princípio ativo (genérico)')+'" role="combobox" aria-expanded="false" aria-autocomplete="list">'
   +'<ul class="mmLista" role="listbox" hidden></ul><p class="mmNota" hidden></p>';
  const inp=box.querySelector('.mmQ'),ul=box.querySelector('.mmLista'),nota=box.querySelector('.mmNota');
  let atual=[];
  const fechar=()=>{ul.hidden=true;inp.setAttribute('aria-expanded','false')};
  const aviso=t=>{nota.textContent=t||'';nota.hidden=!t};
  const desenhar=()=>{
    const q=inp.value.trim();
    if(q.length<2){atual=[];fechar();aviso('');return}
    atual=buscar(q,15,mostraDermo());
    if(!atual.length){ul.innerHTML='';fechar();aviso('Nenhum medicamento encontrado na base Anvisa/CMED.');return}
    aviso('');
    ul.innerHTML=atual.map(htmlItem).join('');ul.hidden=false;inp.setAttribute('aria-expanded','true');
  };
  const preparar=()=>{if(base)return;aviso('Carregando base Anvisa/CMED…');carregar().then(()=>{aviso('');desenhar()}).catch(()=>aviso('Não consegui carregar a base de medicamentos. Verifique a conexão e tente de novo.'))};
  inp.addEventListener('focus',preparar);
  inp.addEventListener('input',()=>{if(!base){preparar();return}desenhar()});
  inp.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){fechar();return}
    const its=[...ul.querySelectorAll('.mmItem')];if(!its.length||ul.hidden)return;
    let k=its.findIndex(x=>x.getAttribute('aria-selected')==='true');
    if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();k=ev.key==='ArrowDown'?Math.min(its.length-1,k+1):Math.max(0,k-1);its.forEach(x=>x.removeAttribute('aria-selected'));its[k].setAttribute('aria-selected','true');its[k].scrollIntoView({block:'nearest'})}
    else if(ev.key==='Enter'){ev.preventDefault();its[k>=0?k:0].click()}
  });
  box.addEventListener('mousedown',ev=>{if(ev.target.closest('.mmItem'))ev.preventDefault()});
  box.addEventListener('click',ev=>{
    const b=ev.target.closest('.mmItem');if(!b)return;
    const e=atual[+b.dataset.mmk];if(!e)return;
    alvo(itemInfo(e));
    inp.value='';atual=[];fechar();aviso('');
  });
  document.addEventListener('click',ev=>{if(!box.contains(ev.target))fechar()});
  return box;
}

/* onde colocar a busca, conforme o tipo de receita aberto */
const POR_TITULO={'receita em branco':'branco','controle especial':'controle','medicamentos':'medicamentos','injetaveis':'injetaveis'};
const chaveTit=t=>norm(t).replace(/\s+/g,' ').trim();
function alvoDe(root){
  const tit=((root.querySelector('.bTit')||{}).textContent||'').trim();
  const tipo=POR_TITULO[chaveTit(tit)];if(!tipo)return null;
  if(tipo==='branco'){
    const ta=root.querySelector('.bTxt');const lab=root.querySelector('.bTxtL');if(!ta)return null;
    return {antes:lab||ta, por:info=>inserirTexto(ta,info)};
  }
  if(tipo==='controle'){
    const inp=root.querySelector('.bCampos [data-v="med"]');if(!inp)return null;
    const campos=root.querySelector('.bCampos');
    return {antes:campos, por:()=>{} , campo:inp};
  }
  const itens=root.querySelector('.bItens');if(!itens)return null;
  return {antes:itens, por:info=>{
    let inp=[...root.querySelectorAll('.bItens [data-k="med"]')].find(x=>!x.value.trim());
    if(!inp){const add=root.querySelector('.bItens [data-iadd]');if(add){add.click();const todos=[...root.querySelectorAll('.bItens [data-k="med"]')];inp=todos[todos.length-1]}}
    if(inp)preencherCampo(inp,info);
  }};
}
function montar(){
  const root=document.getElementById('rxOutros');if(!root)return;
  const box=root.querySelector('.box');if(!box)return;
  const a=root.hidden?null:alvoDe(root);
  const existe=box.querySelector('.mmBusca');
  if(!a||!a.antes){if(existe)existe.remove();return}
  const tit=((root.querySelector('.bTit')||{}).textContent||'');
  if(existe&&existe.dataset.tipo===tit&&existe.dataset.dermo===String(mostraDermo()))return;
  if(existe)existe.remove();
  estilo();
  let por=a.por;
  if(a.campo!==undefined){por=info=>{const inp=root.querySelector('.bCampos [data-v="med"]');if(inp)preencherCampo(inp,info)}}
  const el=criarCaixa(por);
  el.dataset.tipo=tit;el.dataset.dermo=String(mostraDermo());
  a.antes.insertAdjacentElement('beforebegin',el);
}
let pend=null;
function agendar(){if(pend)return;pend=setTimeout(()=>{pend=null;try{montar()}catch(e){console.warn('MutMeds',e)}},80)}
function iniciar(){
  const root=document.getElementById('rxOutros');if(!root)return;
  new MutationObserver(agendar).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  const seg=document.getElementById('rxSeg');if(seg)seg.addEventListener('click',agendar);
  agendar();
  let n=0;const iv=setInterval(()=>{n++;agendar();if(n>30)clearInterval(iv)},1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();

window.MutMeds={carregar,buscar,mostraDermo,slugAtual,linhaReceita,resumo,itemInfo,get base(){return base}};
})();
