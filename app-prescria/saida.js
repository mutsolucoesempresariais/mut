/* Mut PrescrIA · Saída do estoque por paciente (voz, foto ou digitada), custo real do mês (22/12/2026).
   - A saída fica em tarefas_enf/saida_* (a enfermagem já grava nessa coleção) e baixa o saldo do item no estoque.
   - O preço de custo (est_custo) fica numa coleção só da médica.
   - O uso do estoque NÃO vira despesa no caixa: a compra já é a despesa. O custo real troca a compra pelo que foi usado e perdido. */
(function(){
'use strict';
if(window.__pxCustosV1)return;window.__pxCustosV1=1;
const Q=(s,r)=>(r||document).querySelector(s),QA=(s,r)=>[...(r||document).querySelectorAll(s)];
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const T=m=>{try{pxApi.toast(m)}catch(e){}};
const DB=()=>window.pxApi&&pxApi.db;
const P=()=>window.PX||{};
const dona=()=>!!(P().pronto&&P().dono&&P().papel==='med'&&(!window.pxPerfilAtual||pxPerfilAtual()==='med'));
const ehDonaConta=()=>!!(P().pronto&&P().dono&&P().papel==='med');
const equipe=()=>!!(P().pronto&&(P().papel==='med'||P().papel==='enf'));
const quem=()=>String(P().nome||P().email||'').trim();
const nm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%,. ]/g,' ').replace(/\s+/g,' ').trim();
const p2=n=>String(n).padStart(2,'0');
const isoD=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const hoje=()=>isoD(new Date());
const fD=s=>String(s||'').slice(0,10).split('-').reverse().join('/');
const BRL=v=>(Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>{let s=String(v==null?'':v).replace(/[^\d.,]/g,'');if(!s)return null;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Number(s);return isFinite(n)?n:null};
const c2=v=>Math.round(v*100)/100;
const novoId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const limpo=o=>{const x=JSON.parse(JSON.stringify(o));delete x.id;return x};
const lst=(col,fn)=>{const db=DB();if(!db||!db.collection)return false;try{db.collection(col).onSnapshot(s=>fn(s.docs.map(d=>Object.assign(JSON.parse(JSON.stringify(d.data())),{id:d.id}))),()=>{})}catch(e){return false}return true};
let EST=[],SAI=[],CUS={},CFG={};
const MOT={uso:'Usado no atendimento',venceu:'Venceu, foi descartado',perda:'Quebrou, rasgou ou perdeu'};

/* ---------- ler o que foi falado ou escrito ---------- */
const NUM={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,quatorze:14,catorze:14,quinze:15,vinte:20,trinta:30,meia:0.5,meio:0.5};
const FORA=new Set(['de','da','do','das','dos','a','o','as','os','e','com','para','pra','mais','tambem','foi','foram','ampola','ampolas','frasco','frascos','unidade','unidades','caixa','caixas','bola','bolas','par','pares','pa','injetavel','injetaveis','gastou','usou','saiu','sairam','so']);
const raiz=w=>w.replace(/oes$/,'ao').replace(/(res|zes)$/,x=>x.slice(0,-2)).replace(/([a-z]{3,})s$/,'$1');
const pals=s=>nm(s).split(' ').map(raiz).filter(w=>w&&!FORA.has(w)&&!FORA.has(w+'s'));
function nota(falado,item){const a=pals(falado);if(!a.length)return 0;const b=pals(item.nome+' '+(item.categoria||''));let s=0;for(const w of a)if(b.includes(w))s+=/\d/.test(w)?0.6:1;else if(w.length>4&&b.some(x=>x.startsWith(w)||(x.length>4&&w.startsWith(x))))s+=0.8;return s/a.length}
/* o melhor item com saldo; entre lotes do mesmo produto, sai primeiro o que vence antes (sem estar vencido) */
function casa(falado){
  const L=EST.map(i=>({i,s:nota(falado,i)})).filter(x=>x.s>=0.5).sort((x,y)=>y.s-x.s);if(!L.length)return{id:'',duvida:false};
  const top=L.filter(x=>x.s>=L[0].s-0.01),h=hoje();
  top.sort((x,y)=>((Number(y.i.qtd)||0)>0)-((Number(x.i.qtd)||0)>0)||((x.i.validade&&x.i.validade<h)?1:0)-((y.i.validade&&y.i.validade<h)?1:0)||String(x.i.validade||'9').localeCompare(String(y.i.validade||'9')));
  const nomes=new Set(top.map(x=>nm(x.i.nome)));return{id:top[0].i.id,duvida:nomes.size>1||L[0].s<0.75}}
function partes(tx){
  let t=' '+nm(tx).replace(/(\d)\s*,\s*(\d)/g,'$1.$2')+' ';let pac='';
  const m=t.match(/^\s*(?:(?:a|o)\s+)?(?:paciente\s+)?([a-z ]{2,60}?)\s+(?:usou|gastou|usaram|fez)\s+/);
  if(m){pac=m[1].trim();t=' '+t.slice(m[0].length)+' '}
  else t=t.replace(/^\s*(?:usei|gastei|saiu|sairam|foram|foi)\s+/,' ');
  const out=[];
  const chave=Object.keys(NUM).join('|');
  t.split(/\s*[,;]\s*|\.\s+|\s+e\s+(?=(?:\d|(?:mais\s+)?(?:um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte)\b))|\s+mais\s+/).forEach(p=>{
    p=p.replace(/^\s*(?:e|mais)\s+/,'').replace(/[.]+$/,'').trim();if(!p)return;
    let q=1;const n=p.match(new RegExp('^(\\d+(?:\\.\\d+)?|'+chave+')\\s+(?!ml\\b|mg\\b|g\\b|mm\\b)'));if(n){q=n[1] in NUM?NUM[n[1]]:Number(n[1]);p=p.slice(n[0].length)}
    if(!pals(p).length)return;out.push({falado:p,qtd:q,par:/^(par|pares|pa)\b/.test(p)})});
  return{pac,itens:out}}
function acharPac(n){const k=nm(n);if(!k)return'';const L=(window.pxApi&&pxApi.pacientes)||[];const ex=L.find(x=>nm(x.nome)===k);if(ex)return ex.nome;const a=k.split(' ');const v=L.filter(x=>{const b=nm(x.nome).split(' ');return b[0]===a[0]&&a.every(w=>b.includes(w))});return v.length===1?v[0].nome:''}
function linhaDe(falado,qtd,par){const c=casa(falado),i=EST.find(x=>x.id===c.id);return{id:c.id,qtd:par&&i&&/^unid/i.test(i.unidade||'')?qtd*2:qtd,falado,duvida:c.duvida}}

/* ---------- painel da saída ---------- */
let S={aberto:false,pac:'',mot:'uso',tx:'',itens:[],msg:'',grava:false},rec=null;
function painel(){
  const v=Q('#v-est');if(!v||!equipe())return;let b=Q('#pxSaida');if(!b){b=document.createElement('div');b.id='pxSaida';v.insertBefore(b,v.firstChild)}
  if(!S.aberto){b.innerHTML=`<section class="box"><div class="row" style="justify-content:space-between;align-items:center;gap:8px"><div><h2 style="margin:0">Registrar Saída</h2><p class="note" style="margin:4px 0 0">O que foi usado em cada paciente: fale, tire foto ou escolha na lista.</p></div><button type="button" class="pri" data-sai="abre">Registrar Saída</button></div>${ultimas()}</section>`;return}
  const ops=id=>`<option value="">Escolha o item…</option>`+EST.slice().sort((x,y)=>String(x.nome).localeCompare(String(y.nome),'pt')).map(i=>`<option value="${E(i.id)}"${i.id===id?' selected':''}>${E(i.nome)}${i.lote?' · lote '+E(i.lote):''}${i.validade?' · vence '+fD(i.validade):''} (tem ${E(i.qtd??0)})</option>`).join('');
  b.innerHTML=`<section class="box"><h2>Registrar Saída</h2>
  <div class="grid2"><div><label for="saiPac">Paciente</label><input id="saiPac" list="dlPac" autocomplete="off" value="${E(S.pac)}" placeholder="Nome do paciente"></div>
  <div><label for="saiMot">Motivo</label><select id="saiMot">${Object.entries(MOT).map(([k,n])=>`<option value="${k}"${S.mot===k?' selected':''}>${n}</option>`).join('')}</select></div></div>
  <label for="saiTx">O que saiu</label><textarea id="saiTx" rows="2" placeholder="Ex.: duas ampolas de vitamina C, duas seringas de 5 ml, dois algodões e um par de luvas">${E(S.tx)}</textarea>
  <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" data-sai="voz">${rec?'⏹ Parar':'🎤 Falar'}</button><label class="pxSaiFt" for="saiFoto">📷 Foto do que usou</label><input id="saiFoto" type="file" accept="image/*" capture="environment" hidden><button type="button" class="pri" data-sai="monta">Montar Lista</button><button type="button" data-sai="mais">+ Item</button></div>
  <p class="note" id="saiMsg" aria-live="polite">${E(S.msg)}</p>
  ${S.itens.length?`<h3>Confira antes de salvar</h3>${S.itens.map((x,k)=>{const i=EST.find(e=>e.id===x.id),falta=i&&x.qtd>(Number(i.qtd)||0);return `<div class="pxSaiL${!x.id||falta?' er':x.duvida?' du':''}"><div class="n"><select data-saik="${k}" data-c="id" aria-label="Item">${ops(x.id)}</select>${x.falado?`<small>Entendi de: ${E(x.falado)}</small>`:''}${!x.id?'<small class="e">Escolha o item ou tire esta linha.</small>':falta?`<small class="e">Só tem ${E(i.qtd??0)}.</small>`:x.duvida?'<small class="e">Confira se é este mesmo.</small>':''}</div><input data-saik="${k}" data-c="qtd" type="number" min="0" step="any" inputmode="decimal" value="${E(x.qtd)}" aria-label="Quantidade"><small>${E(i?i.unidade||'':'')}</small><button type="button" data-saix="${k}" aria-label="Tirar linha">×</button></div>`}).join('')}`:''}
  <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="pri" data-sai="salva"${S.itens.length&&!S.grava?'':' disabled'}>${S.grava?'Salvando…':'Salvar Saída'}</button><button type="button" data-sai="fecha">Cancelar</button></div></section>`}
function ultimas(){const L=SAI.slice().sort((a,b)=>(b.em||0)-(a.em||0)).slice(0,5);return L.length?`<details style="margin-top:8px"><summary>Últimas saídas</summary>${L.map(s=>`<p class="note" style="margin:6px 0">${fD(s.data)} · ${E(s.paciente||MOT[s.motivo]||'Sem paciente')} · ${(s.itens||[]).map(i=>E(i.qtd)+' '+E(i.nome)).join(', ')}${s.por?' · '+E(s.por):''}</p>`).join('')}</details>`:''}
const livre=()=>{const b=Q('#pxSaida'),a=document.activeElement;return !(b&&b.contains(a)&&a.matches('input,select,textarea'))};
function monta(){const r=partes(S.tx);if(!S.pac&&r.pac)S.pac=acharPac(r.pac)||'';const L=r.itens.map(x=>linhaDe(x.falado,x.qtd,x.par));if(!L.length){S.msg='Não entendi nenhum item. Escreva de novo ou use + Item.';painel();return}
  S.itens=S.itens.concat(L);S.tx='';S.msg=(r.pac&&!S.pac?'Não achei a paciente no cadastro: escreva o nome. ':'')+'Confira item e quantidade. Nada foi salvo ainda.';painel()}
function voz(){
  if(rec){try{rec.stop()}catch(e){}return}const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){S.msg='Este navegador não ouve. Escreva o que saiu.';painel();return}
  try{window.pxVozCoord&&pxVozCoord.pega('saida')}catch(e){}
  const r=new SR();rec=r;r.lang='pt-BR';r.continuous=true;r.interimResults=false;S.msg='Ouvindo. Fale o que saiu e toque em Parar.';painel();let erro='';
  r.onresult=ev=>{for(let i=ev.resultIndex;i<ev.results.length;i++)if(ev.results[i].isFinal)S.tx=(S.tx+' '+ev.results[i][0].transcript).trim();const t=Q('#saiTx');if(t)t.value=S.tx};
  r.onerror=ev=>{erro=({'not-allowed':'Libere o microfone para este site.','audio-capture':'Microfone ocupado ou indisponível.','network':'Sem internet para ouvir.'})[ev.error]||''};
  r.onend=()=>{rec=null;try{window.pxVozCoord&&pxVozCoord.solta('saida')}catch(e){}if(S.tx)monta();else{S.msg=erro||'Não ouvi nada. Tente de novo.';painel()}};
  try{r.start()}catch(e){rec=null;S.msg='Não consegui abrir o microfone.';painel()}}
try{window.pxVozCoord&&pxVozCoord.registra('saida',()=>{if(rec)try{rec.stop()}catch(e){}})}catch(e){}
async function foto(f){S.msg='Lendo a foto…';painel();
  try{if(!window.pxEstLer)throw 0;const r=await pxEstLer.json('Foto do material usado em um atendimento de consultório médico (ampolas, frascos, seringas, agulhas, algodão, luvas, embalagens). Liste o que aparece e a quantidade de cada um. Responda só JSON: {"itens":[{"nome":"nome escrito no rótulo ou nome do material, com concentração e volume se der para ler","qtd":número}]}. Copie só o que dá para ver; não invente.',{images:[f]});
    const L=((r&&r.itens)||[]).filter(x=>x&&String(x.nome||'').trim()).slice(0,40).map(x=>linhaDe(String(x.nome).slice(0,120),Number(x.qtd)>0?Number(x.qtd):1,false));
    if(!L.length)throw 0;S.itens=S.itens.concat(L);S.msg='Li '+L.length+(L.length===1?' item':' itens')+' na foto. Confira item e quantidade. Nada foi salvo ainda.'}
  catch(e){S.msg='Não consegui ler a foto. Fale ou escolha na lista.'}painel()}
async function baixa(lista,dados){/* lista:[{id,qtd}] → baixa o saldo, item por item, e registra só o que baixou */
  const db=DB(),ok=[],nao=[];
  for(const x of lista){try{const g=await db.doc('estoque/'+x.id).get();if(!g.exists)throw 0;const at=limpo(g.data()),tem=Number(at.qtd)||0;if(x.qtd>tem){nao.push(x);continue}
      await db.doc('estoque/'+x.id).set({...at,qtd:c2(tem-x.qtd),mov:(at.mov||[]).slice(-49).concat({t:Date.now(),n:-x.qtd,tipo:'Saída',pac:dados.paciente||'',por:quem()}),atualizado:Date.now()});
      ok.push({estId:x.id,nome:at.nome||'',qtd:x.qtd,unidade:at.unidade||'',lote:at.lote||''})}catch(e){nao.push(x)}}
  if(ok.length)await registra(ok,dados);return{ok,nao}}
async function registra(itens,dados){const s={tipoDoc:'saida',data:hoje(),em:Date.now(),paciente:dados.paciente||'',motivo:dados.motivo||'uso',itens,por:quem()};
  for(let k=0;k<3;k++){try{await DB().doc('tarefas_enf/'+(dados.idReg=dados.idReg||novoId('saida_'))).set(s);return true}catch(e){if(k===2){T('O saldo baixou, mas o registro da saída não foi salvo. Avise a médica.');return false}await new Promise(r=>setTimeout(r,600))}}}
async function salva(){
  if(S.grava)return;if(!DB()){T('Sem conexão para salvar agora');return}
  const J={};for(const x of S.itens){const q=Number(x.qtd);if(!x.id||!(q>0)){S.msg='Falta escolher um item ou a quantidade.';painel();return}J[x.id]=c2((J[x.id]||0)+q)}
  for(const [id,q] of Object.entries(J)){const i=EST.find(e=>e.id===id);if(!i||q>(Number(i.qtd)||0)){S.msg='Não tem saldo: '+(i?i.nome+' tem '+(i.qtd??0):'item não encontrado')+'.';painel();return}}
  if(S.mot==='uso'&&!S.pac.trim()){S.msg='Escreva o nome do paciente, ou mude o motivo.';painel();return}
  S.grava=true;painel();const r=await baixa(Object.entries(J).map(([id,qtd])=>({id,qtd})),{paciente:S.pac.trim(),motivo:S.mot});S.grava=false;
  if(r.nao.length){S.itens=r.nao.map(x=>({id:x.id,qtd:x.qtd}));S.msg=(r.ok.length?r.ok.length+' já saíram. ':'')+'Estes não foram salvos: confira e tente de novo.';painel();return}
  S={aberto:false,pac:'',mot:'uso',tx:'',itens:[],msg:'',grava:false};painel();T('Saída registrada. O saldo já baixou.')}
window.pxSaidaItem=id=>{S.aberto=true;S.itens.push({id,qtd:1});S.msg='';painel();const b=Q('#pxSaida');if(b)b.scrollIntoView({behavior:'smooth',block:'start'})};
/* escolhido na lista de produtos: entra mais uma linha para conferir, sem perder o que já estava escrito */
window.pxSaidaMais=id=>{const x=S.itens.find(i=>i.id===id);if(x)x.qtd=(Number(x.qtd)||0)+1;else S.itens.push({id,qtd:1});S.msg='Confira item e quantidade. Nada foi salvo ainda.';painel()};
window.pxSaidaRapida=(i,q)=>registra([{estId:i.id,nome:i.nome||'',qtd:q,unidade:i.unidade||'',lote:i.lote||''}],{motivo:'uso'});

/* ---------- preço de custo de cada item (só na conta da médica) ---------- */
function precoEm(id,d){const h=((CUS[id]&&CUS[id].hist)||[]).slice().sort((a,b)=>String(a.d).localeCompare(String(b.d)));
  if(h.length){let v=h[0].v;for(const x of h)if(x.d<=d)v=x.v;return Number(v)}
  const i=EST.find(x=>x.id===id);if(!i)return null;const c=(i.compras||[]).filter(x=>x.valorUnit!=null);if(c.length){let v=c[0].valorUnit;for(const x of c)if(isoD(new Date(x.t))<=d)v=x.valorUnit;return Number(v)}return i.valorUnit!=null&&i.valorUnit!==''?Number(i.valorUnit):null}
window.pxCustoHtml=i=>{if(!dona())return'';const v=precoEm(i.id,hoje());return `<label class="pxCus">Custo de cada (R$) <input data-pxcus="${E(i.id)}" inputmode="decimal" value="${v==null?'':E(String(v).replace('.',','))}" placeholder="0,00"></label>`};
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset||!t.dataset.pxcus||!dona())return;const id=t.dataset.pxcus,v=num(t.value),i=EST.find(x=>x.id===id);if(v==null){T('Escreva o valor, ex.: 12,50');return}
  const o=limpo(CUS[id]||{}),h=(o.hist||[]).filter(x=>x.d!==hoje()).concat({d:hoje(),v});try{await DB().doc('est_custo/'+id).set({nome:i?i.nome:'',hist:h.slice(-60),atualizado:Date.now()});T('Custo salvo')}catch(er){T('Não consegui salvar o custo')}});

/* ---------- Financeiro: custo real do mês e contas do consultório ---------- */
const mesSel=()=>(Q('#fMes')&&Q('#fMes').value)||hoje().slice(0,7);
const INS=/medicament|medicac|insumo|manipulad|implante|material|materiais/;
function conta(mes){
  const lanc=(pxApi.lanc||[]).filter(l=>l.status==='pago'&&String(l.data||'').slice(0,7)===mes),cx=(pxApi.caixa||[]).filter(c=>String(c.data||'').slice(0,7)===mes);
  const som=(L,f)=>c2(L.filter(f).reduce((a,x)=>a+(Number(x.valor)||0),0));
  const fat=c2(som(lanc,()=>true)+som(cx,c=>c.tipo==='receita'&&c.status==='pago')),compra=som(cx,c=>c.tipo==='despesa'&&INS.test(nm(c.categoria))),contas=som(cx,c=>c.tipo==='despesa'&&!INS.test(nm(c.categoria)));
  let uso=0,perda=0,nUso=0,nPerda=0;const sem=new Map(),pac=new Map();
  SAI.filter(s=>String(s.data||'').slice(0,7)===mes).forEach(s=>(s.itens||[]).forEach(i=>{const v=precoEm(i.estId,s.data),q=Number(i.qtd)||0;if(v==null)sem.set(i.estId,i.nome);const t=(v||0)*q;
    if(s.motivo==='uso'){uso+=t;nUso+=q;const k=s.paciente||'Sem paciente';pac.set(k,(pac.get(k)||0)+t)}else{perda+=t;nPerda+=q}}));
  let ent=0,entV=0;EST.forEach(i=>(i.mov||[]).forEach(m=>{if(!(Number(m.n)>0)||!/^Entrada/.test(m.tipo||''))return;const d=isoD(new Date(m.t));if(d.slice(0,7)!==mes)return;ent+=Number(m.n);entV+=(precoEm(i.id,d)||0)*Number(m.n)}));
  uso=c2(uso);perda=c2(perda);const custo=c2(contas+uso+perda);return{fat,compra,contas,uso,perda,nUso,nPerda,ent:c2(ent),entV:c2(entV),custo,sobra:c2(fat-custo),sem:[...sem.values()],pac:[...pac].sort((a,b)=>b[1]-a[1])}}
window.pxCustoMes=conta;
/* preço de nota lida antes, que ficou dentro do item: a dona passa para a conta dela com um toque (o preço não se perde) */
const comPreco=()=>EST.filter(i=>(i.valorUnit!=null&&i.valorUnit!=='')||(i.compras||[]).length);
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#pxPrecoSo');if(!b||!ehDonaConta()||!window.pxGravaPreco)return;b.disabled=true;let f=0;
  for(const i of comPreco()){try{await pxGravaPreco(i.id,i,null);const r=await DB().doc('estoque/'+i.id).get();if(r.exists){const o=r.data();delete o.valorUnit;delete o.compras;await DB().doc('estoque/'+i.id).set(o)}}catch(x){f++}}
  T(f?'Alguns preços não passaram. Tente de novo.':'Pronto: os preços ficam só na sua conta');b.disabled=false;b.blur();setTimeout(()=>{try{drawEstForce()}catch(x){}},600)});
function fin(){
  const rd=Q('#fRd');if(!rd||!ehDonaConta())return;let b=Q('#pxReal');if(!b){b=document.createElement('div');b.id='pxReal';const k=Q('#pxContas');k?k.insertAdjacentElement('afterend',b):rd.prepend(b)}
  const mes=mesSel(),r=conta(mes);const st=(n,v,cor)=>`<div><b${cor?` style="color:${cor}"`:''}>${v}</b><span>${n}</span></div>`;
  b.innerHTML=`<section class="card box" style="margin-bottom:14px"><h2>Custo Real do Mês</h2><div class="stats" style="margin:8px 0 12px">${st('Faturamento recebido',BRL(r.fat))}${st('Contas do consultório',BRL(r.contas))}${st('Material usado',BRL(r.uso))}${st('Perdas e vencidos',BRL(r.perda))}${st('Custo real',BRL(r.custo))}${st('Sobrou',BRL(r.sobra),r.sobra<0?'var(--late)':'')}</div>
  <p class="note">Estoque: entraram ${r.ent.toLocaleString('pt-BR')} (${BRL(r.entV)}), usados ${r.nUso.toLocaleString('pt-BR')}, perdidos ou vencidos ${r.nPerda.toLocaleString('pt-BR')}. Compras de medicamentos e insumos lançadas no mês: ${BRL(r.compra)}. A compra não entra no custo real, porque o material conta quando é usado ou perdido.</p>
  ${r.sem.length?`<p class="note" style="color:var(--late)">Sem preço, então fora da conta: ${r.sem.slice(0,8).map(E).join(', ')}${r.sem.length>8?' e mais '+(r.sem.length-8):''}. Coloque o custo de cada um no Estoque.</p>`:''}
  ${r.pac.length?`<details><summary>Material usado por paciente</summary><table class="orc"><tbody>${r.pac.map(([n,v])=>`<tr><td>${E(n)}</td><td class="n">${BRL(v)}</td></tr>`).join('')}</tbody></table></details>`:''}</section>`;}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.sai){if(d.sai==='abre'){S.aberto=true;painel()}else if(d.sai==='fecha'){if(rec)try{rec.stop()}catch(x){}S={aberto:false,pac:'',mot:'uso',tx:'',itens:[],msg:'',grava:false};painel()}else if(d.sai==='voz')voz();else if(d.sai==='monta')monta();else if(d.sai==='mais'){S.itens.push({id:'',qtd:1});painel()}else if(d.sai==='salva')salva();return}
  if(d.saix!==undefined){S.itens.splice(+d.saix,1);painel();return}
  if(d.estsai){pxSaidaItem(d.estsai);return}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='saiPac')S.pac=t.value;if(t.id==='saiTx')S.tx=t.value;if(t.dataset&&t.dataset.saik!==undefined&&t.dataset.c==='qtd'){const x=S.itens[+t.dataset.saik];if(x)x.qtd=Number(t.value)||0}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='saiMot')S.mot=t.value;if(t.id==='fMes')setTimeout(fin,0);if(t.id==='saiFoto'&&t.files[0]){const f=t.files[0];t.value='';foto(f)}
  if(t.dataset&&t.dataset.saik!==undefined){const x=S.itens[+t.dataset.saik];if(x){if(t.dataset.c==='id'){x.id=t.value;x.duvida=false}setTimeout(painel,0)}}
  if(t.id==='pxEstMin'&&ehDonaConta()){const n=Number(t.value);DB().doc('tarefas_enf/config').set({...limpo(CFG),minimoPadrao:n>0?n:'',atualizado:Date.now()}).then(()=>T('Aviso salvo')).catch(()=>T('Não consegui salvar'))}
  if(t.id==='perfil')setTimeout(()=>{painel();try{drawEstForce()}catch(x){}},0)});
window.pxEstMinHtml=()=>dona()?`${comPreco().length?`<p class="note">${comPreco().length} ${comPreco().length===1?'item guarda':'itens guardam'} o preço da nota junto do estoque. <button type="button" class="sm" id="pxPrecoSo">Guardar preços só na minha conta</button></p>`:''}<p class="note" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label for="pxEstMin" style="margin:0">Avisar que está acabando quando tiver</label><input id="pxEstMin" type="number" min="0" inputmode="numeric" style="width:80px" value="${E(CFG.minimoPadrao||'')}"> ou menos (vale para itens sem mínimo próprio)</p>`:'';
const st=document.createElement('style');st.textContent=`.pxSaiL{display:grid;grid-template-columns:minmax(0,1fr) 84px auto 40px;gap:8px;align-items:center;padding:8px;border:1px solid var(--line,#e6d8bc);border-radius:10px;margin:6px 0}.pxSaiL .n{min-width:0}.pxSaiL select{width:100%}.pxSaiL small{display:block;color:var(--mut,#7a6450)}.pxSaiL small.e{color:var(--late,#b5462e)}.pxSaiL.er{border-color:var(--late,#b5462e)}.pxSaiL.du{border-color:#d9a400}.pxSaiFt{display:inline-flex;align-items:center;margin:0;padding:8px 16px;border:1px solid var(--line,#e6d8bc);border-radius:999px;cursor:pointer}.pxCus{display:flex;align-items:center;gap:6px;margin:0;font-size:13px}.pxCus input{width:92px}@media(max-width:520px){.pxSaiL{grid-template-columns:minmax(0,1fr) 72px 40px}.pxSaiL>small{display:none}}`;document.head.appendChild(st);
let on=false;const iv=setInterval(()=>{if(on||!P().pronto||!DB()||!Q('#v-est'))return;on=true;clearInterval(iv);if(!equipe())return;
  lst('estoque',a=>{EST=a;if(livre())painel();fin()});
  lst('tarefas_enf',a=>{SAI=a.filter(x=>x.tipoDoc==='saida');CFG=a.find(x=>x.id==='config')||{};window.__pxEstMin=Number(CFG.minimoPadrao)||0;if(livre())painel();fin();try{drawEst();estBadge()}catch(e){}});
  if(ehDonaConta()){lst('est_custo',a=>{CUS={};a.forEach(x=>CUS[x.id]=x);try{drawEst()}catch(e){}fin()});lst('caixa',()=>setTimeout(fin,50));lst('financeiro',()=>setTimeout(fin,50))}
  painel();fin()},400);
})();
