/* Mut PrescrIA · Ler nota fiscal (21/12/2026) — recurso exclusivo do plano Elite.
   Foto da nota (IA de visão pela função "ia", ação "foto", já usada pelo Estoque por Foto) ou XML da NF-e.
   Mostra uma tabela editável para conferir antes de cadastrar no Estoque. */
(function(){
if(window.__pxNF)return;window.__pxNF=true;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const num=v=>{if(typeof v==='number')return isFinite(v)?v:null;let s=String(v==null?'':v).replace(/[^\d.,-]/g,'');if(!s)return null;
  if(s.includes(',')&&s.includes('.'))s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(s.includes(','))s=s.replace(',','.');
  const n=Number(s);return isFinite(n)?n:null};
const brl=v=>v==null||v===''?'':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const aviso=t=>{const m=document.getElementById('msg');if(!m){console.log(t);return}m.textContent=t;m.style.display='block';clearTimeout(m._t);m._t=setTimeout(()=>m.style.display='none',3600)};
/* banco: mesma tabela "docs" (col = estoque) que o Estoque usa */
const sbD=()=>{const P=window.PX;return P&&P.sb&&P.clinica?P.sb:null};
let EST_=[],estOuvindo=false,estTimer=null;
async function carregaEst(){const sb=sbD();if(!sb)return;
  try{const {data,error}=await sb.from('docs').select('id,data').eq('clinica_id',PX.clinica).eq('col','estoque');if(error)throw error;
    EST_=(data||[]).map(r=>({id:r.id,...JSON.parse(JSON.stringify(r.data||{}))}));if(aberto)atualizaExistentes()}catch(e){}}
function ouveEst(){if(estOuvindo)return;estOuvindo=true;carregaEst();estTimer=setInterval(()=>{if(aberto)carregaEst()},15000)}
const listaEst=()=>EST_;
async function gravaEst(id,d){const sb=sbD();if(!sb)throw new Error('sem conexão');
  const {error}=await sb.from('docs').upsert({clinica_id:PX.clinica,col:'estoque',id,data:JSON.parse(JSON.stringify(d)),atualizado:new Date().toISOString()},{onConflict:'clinica_id,col,id'});if(error)throw error}
/* preço é só da conta da médica: fica em est_custo, nunca no item do estoque (que a enfermagem recebe) */
const daMedica=()=>!!(window.PX&&PX.papel==='med');
const vePreco=()=>daMedica()&&(!window.pxPerfilAtual||pxPerfilAtual()==='med');
const diaDe=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
async function gravaPreco(id,item,compra){if(!daMedica()||(compra&&compra.valorUnit==null&&compra.valorTotal==null))return;const db=window.pxApi&&pxApi.db;if(!db)throw new Error('sem conexão');
  const at=await db.doc('est_custo/'+id).get(),o=at.exists?at.data():{},velhas=item.compras||[],tem=new Set((o.compras||[]).map(c=>c.t));let h=(o.hist||[]).slice();
  if(!h.length){h=velhas.filter(c=>c.valorUnit!=null).map(c=>({d:diaDe(c.t),v:Number(c.valorUnit)}));if(!h.length&&item.valorUnit!=null&&item.valorUnit!=='')h=[{d:diaDe(item.criado||Date.now()),v:Number(item.valorUnit)}]}
  if(compra&&compra.valorUnit!=null)h=h.filter(x=>x.d!==diaDe(compra.t)).concat({d:diaDe(compra.t),v:compra.valorUnit});
  const compras=(o.compras||[]).concat(velhas.filter(c=>!tem.has(c.t)),compra||[]).slice(-60);
  await db.doc('est_custo/'+id).set({...o,nome:item.nome||o.nome||'',hist:h.slice(-60),compras,atualizado:Date.now()})}
window.pxGravaPreco=gravaPreco;
const CATS_=['Injetáveis','Soros','Enzimas','Vitaminas Capilares (Mesoterapia)','Implantes','Estética Injetável','Seringas','Agulhas e Cânulas','Cateteres e Equipos','Bisturis e Lâminas','Luvas','Algodão, Gaze e Curativos','Antissépticos','Anestésicos Tópicos','Descartáveis e EPI','Medicamentos','Manipulados','Materiais','Outros'];
const cats=()=>CATS_;

/* ---------- plano: Elite, vitalício da dona ou admin ---------- */
let planoCache=null,planoProm=null;
async function plano(){
  if(planoCache)return planoCache;
  if(planoProm)return planoProm;
  planoProm=(async()=>{
    for(let i=0;i<120&&!(window.PX&&PX.sb&&PX.pronto);i++)await new Promise(r=>setTimeout(r,250));
    const P=window.PX;if(!P||!P.sb)return null;
    let a=null;try{const r=await P.sb.rpc('px_assinatura');a=r&&!r.error?r.data:null}catch(e){}
    if(!a){if(!(P.papel==='enf'&&/fernanda[\s\S]*cabral/i.test(String(P.donoNome||'')+' '+String(P.clinicaNome||''))))return null;a={}}
    /* o plano é do consultório: no da Dra. Fernanda (vitalício) vale também para o login da equipe, que a assinatura responde pelo e-mail de cada um */
    const equipeDela=P.papel==='enf'&&/fernanda[\s\S]*cabral/i.test(String(P.donoNome||'')+' '+String(P.clinicaNome||''));
    const elite=a.vitalicio===true||(P.status&&P.status.admin===true)||a.plano==='elite'||equipeDela;
    planoCache={elite,plano:a.plano,vitalicio:!!a.vitalicio,dados:a};return planoCache;
  })();
  const r=await planoProm;planoProm=null;return r;
}

/* ---------- estado ---------- */
let aberto=false,itens=[],info={fornecedor:'',numero:'',data:'',origem:''},msg='',lendo=false,salvando=false,fotoRef=null;

const css=`
#pxNfBtn{display:inline-flex;align-items:center;gap:6px}
#pxNfBtn .pxNfSelo,.pxNfSelo{font-size:11px;font-weight:700;letter-spacing:.04em;padding:2px 8px;border-radius:999px;background:linear-gradient(135deg,#c9a24d,#8c6a2c);color:#fff;white-space:nowrap}
#pxNfBtn.bloq{opacity:.85}
#pxNf{margin:12px 0}
#pxNf h2{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#pxNf .pxNfAcoes{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}
#pxNf label.pri,#estView label.estFotoBtn{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;box-sizing:border-box;padding:10px 18px;border-radius:999px;background:var(--gold,#a8813a);color:var(--gold-ink,#fff);font-size:1rem;font-weight:600;margin:0}
#pxNf .pxNfMsg{margin:6px 0;color:var(--brown)}
#pxNf .pxNfInfo{display:flex;gap:12px;flex-wrap:wrap;margin:6px 0 10px;color:var(--mut);font-size:.92rem}
#pxNf .pxNfTab{width:100%;overflow-x:auto;padding-bottom:4px}#pxNf .pxNfDica{display:none;font-size:.8rem;color:var(--mut);margin:4px 0}@media(min-width:641px){#pxNf .pxNfDica{display:block}}
#pxNf table{width:100%;min-width:1180px;border-collapse:collapse;font-size:.92rem}
#pxNf th{text-align:left;font-weight:600;color:var(--brown);padding:6px 4px;border-bottom:1px solid var(--line);white-space:nowrap}
#pxNf td{padding:4px;border-bottom:1px solid var(--line);vertical-align:middle}
#pxNf td input,#pxNf td select{width:100%;min-width:84px;box-sizing:border-box;padding:6px 7px}
#pxNf td.c-nome input{min-width:260px}#pxNf td.c-nome{min-width:280px}
#pxNf td.c-num input{min-width:76px;text-align:right}
#pxNf td.c-ok{text-align:center}
#pxNf .pxNfExist{font-size:.78rem;color:var(--mut);display:block}
#pxNf .pxNfBloq{padding:10px 0}
@media(max-width:640px){#pxNf table{min-width:0}#pxNf table,#pxNf thead,#pxNf tbody,#pxNf tr,#pxNf td{display:block;width:100%}#pxNf td.c-nome{min-width:0}#pxNf td input,#pxNf td select,#pxNf td.c-nome input{min-width:0}#pxNf thead{display:none}
 #pxNf tr{border:1px solid var(--line);border-radius:10px;margin:0 0 10px;padding:6px;background:var(--card)}
 #pxNf td{border:0;display:grid;grid-template-columns:110px 1fr;align-items:center;gap:6px}
 #pxNf td::before{content:attr(data-r);color:var(--brown);font-size:.85rem}#pxNf td.c-ok{grid-template-columns:110px auto;justify-items:start}}
@media print{#pxNf,#pxNfBtn{display:none!important}}
`;
function estilo(){if(document.getElementById('pxNfCss'))return;const s=document.createElement('style');s.id='pxNfCss';s.textContent=css;document.head.appendChild(s)}

/* ---------- botão no topo do Estoque ---------- */
function porBotao(){
  const v=document.getElementById('estView');if(!v)return;
  const h=[...v.querySelectorAll('h2')].find(x=>x.textContent.trim()==='Estoque');
  if(h&&!document.getElementById('pxNfBtn')){
    const novo=[...v.querySelectorAll('button')].find(b=>b.dataset.estnovo!==undefined);
    const b=document.createElement('button');b.type='button';b.id='pxNfBtn';b.innerHTML='🧾 Ler nota fiscal';
    b.title='Ler nota fiscal por foto ou XML e cadastrar no estoque';
    if(novo&&novo.parentElement)novo.parentElement.insertBefore(b,novo);else h.insertAdjacentElement('afterend',b);
    selo();
  }
  const cx=v.querySelector('.estFotoBox');if(cx&&!cx.querySelector('[data-nfabre]')&&!(v.querySelector('.estForm h2')||{textContent:''}).textContent.startsWith('Editar')){const b=document.createElement('button');b.type='button';b.dataset.nfabre='1';b.textContent='🧾 Foto da Nota Fiscal (vários itens)';const l=cx.querySelector('label');l?l.insertAdjacentElement('afterend',b):cx.prepend(b)}
  let p=document.getElementById('pxNf');
  if(aberto){
    if(!p){p=document.createElement('section');p.id='pxNf';p.className='box'}
    const alvo=h?h.parentElement:null;
    if(alvo&&p.previousElementSibling!==alvo)alvo.insertAdjacentElement('afterend',p);
    if(!p.dataset.desenhado)desenha();
  }else if(p)p.remove();
}
async function selo(){
  const b=document.getElementById('pxNfBtn');if(!b)return;const pl=await plano();
  if(pl&&!pl.elite&&!b.querySelector('.pxNfSelo')){b.classList.add('bloq');b.insertAdjacentHTML('beforeend',' <span class="pxNfSelo">Plano Elite</span>')}
}

/* ---------- desenho do painel ---------- */
function desenha(){
  const p=document.getElementById('pxNf');if(!p)return;p.dataset.desenhado='1';
  const pl=planoCache;if(!pl||!pl.elite){
    p.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Ler nota fiscal <span class="pxNfSelo">Plano Elite</span></h2><button type="button" class="sm" data-nf="fechar">Fechar</button></div>
    <div class="pxNfBloq"><p>A leitura de nota fiscal por foto ou pelo XML, com cadastro automático dos produtos no estoque, faz parte do <b>plano Elite</b>.</p></div>`;return;
  }
  const cs=cats();
  const linhas=itens.map((it,i)=>`<tr data-i="${i}">
    <td class="c-ok" data-r="Cadastrar"><input type="checkbox" data-nfk="usar" ${it.usar!==false?'checked':''} aria-label="Cadastrar este item"></td>
    <td class="c-nome" data-r="Produto"><input data-nfk="nome" value="${E(it.nome)}">${existente(it)}</td>
    <td data-r="Categoria"><select data-nfk="categoria">${cs.map(c=>`<option${(it.categoria||'Outros')===c?' selected':''}>${E(c)}</option>`).join('')}</select></td>
    <td class="c-num" data-r="Quantidade"><input data-nfk="qtd" inputmode="decimal" value="${E(it.qtd??'')}"></td>
    <td data-r="Unidade"><input data-nfk="unidade" value="${E(it.unidade||'')}"></td>
    ${vePreco()?`<td class="c-num" data-r="Valor unit. (R$)"><input data-nfk="valorUnit" inputmode="decimal" value="${E(it.valorUnit??'')}"></td>
    <td class="c-num" data-r="Valor total (R$)"><input data-nfk="valorTotal" inputmode="decimal" value="${E(it.valorTotal??'')}"></td>`:''}
    <td data-r="Lote"><input data-nfk="lote" value="${E(it.lote||'')}"></td>
    <td data-r="Validade"><input data-nfk="validade" type="date" value="${E(it.validade||'')}"></td>
    <td data-r=""><button type="button" class="sm" data-nf="tirar" aria-label="Tirar item">×</button></td></tr>`).join('');
  p.innerHTML=`<div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Ler nota fiscal</h2><button type="button" class="sm" data-nf="fechar">Fechar</button></div>
  <p class="note" style="margin:6px 0">Tire a foto da nota fiscal de compra ou envie o XML da NF-e. O sistema lista os produtos com quantidade${vePreco()?' e valor':', lote e validade'}; confira, corrija o que precisar e só então cadastre no estoque.</p>
  <div class="pxNfAcoes">
    <label class="pri" for="pxNfFoto">📷 Tirar foto da nota</label><input id="pxNfFoto" type="file" accept="image/*" capture="environment" hidden ${lendo?'disabled':''}>
    <label for="pxNfImg" class="sm" style="cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:7px 12px">Escolher foto salva</label><input id="pxNfImg" type="file" accept="image/*" hidden>
    <label for="pxNfXml" class="sm" style="cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:7px 12px">Importar XML da NF-e</label><input id="pxNfXml" type="file" accept=".xml,text/xml,application/xml" hidden>
  </div>
  <p class="pxNfMsg" id="pxNfMsg" aria-live="polite">${E(msg)}</p>
  ${itens.length||info.origem?`<div class="pxNfInfo">${info.fornecedor?`<span><b>Fornecedor:</b> ${E(info.fornecedor)}</span>`:''}${info.numero?`<span><b>Nota:</b> ${E(info.numero)}</span>`:''}${info.data?`<span><b>Data:</b> ${E(info.data)}</span>`:''}${info.origem?`<span><b>Origem:</b> ${E(info.origem)}</span>`:''}</div>
  <p class="pxNfDica">Se a tabela não couber, arraste para o lado para ver lote e validade.</p><div class="pxNfTab"><table><thead><tr><th></th><th>Produto</th><th>Categoria</th><th>Quantidade</th><th>Unidade</th>${vePreco()?'<th>Valor unit. (R$)</th><th>Valor total (R$)</th>':''}<th>Lote</th><th>Validade</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div>
  <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="sm" data-nf="linha">+ Acrescentar item</button><button type="button" class="pri" data-nf="salvar" ${salvando||!itens.length?'disabled':''}>${salvando?'Cadastrando…':'Cadastrar no estoque'}</button><button type="button" data-nf="limpar">Limpar lista</button></div>`
  :`<div class="row" style="gap:8px;margin-top:4px"><button type="button" class="sm" data-nf="linha">+ Digitar itens manualmente</button></div>`}`;
}
function existente(it){const e=achaExistente(it);return e?`<span class="pxNfExist">Já está no estoque (${E(e.qtd??0)} ${E(e.unidade||'')}). A quantidade será somada.</span>`:''}
function atualizaExistentes(){document.querySelectorAll('#pxNf tr[data-i]').forEach(tr=>{const it=itens[Number(tr.dataset.i)];const td=tr.querySelector('td.c-nome');if(!it||!td)return;const s=td.querySelector('.pxNfExist');if(s)s.remove();const h=existente(it);if(h)td.insertAdjacentHTML('beforeend',h)})}
function achaExistente(it){const n=norm(it.nome);if(!n)return null;const l=norm(it.lote);const L=listaEst();
  return L.find(x=>norm(x.nome)===n&&(!l||!x.lote||norm(x.lote)===l))||null}
function redesenha(){const p=document.getElementById('pxNf');if(p){delete p.dataset.desenhado;desenha()}}
function diz(t){msg=t;const m=document.getElementById('pxNfMsg');if(m)m.textContent=t}

/* ---------- XML NF-e ---------- */
function lerXml(txt){
  const doc=new DOMParser().parseFromString(txt,'application/xml');
  if(doc.querySelector('parsererror'))throw new Error('xml');
  const todos=(el,nome)=>[...(el.getElementsByTagName('*'))].filter(x=>x.localName===nome);
  const um=(el,nome)=>{const x=todos(el,nome)[0];return x?x.textContent.trim():''};
  const inf=todos(doc,'infNFe')[0];if(!inf)throw new Error('nao-nfe');
  const emit=todos(inf,'emit')[0];const ide=todos(inf,'ide')[0];
  const forn=emit?(um(emit,'xNome')||um(emit,'xFant')):'';
  const numero=ide?um(ide,'nNF'):'';const dh=ide?(um(ide,'dhEmi')||um(ide,'dEmi')):'';
  const out=[];
  todos(inf,'det').forEach(d=>{const pr=todos(d,'prod')[0];if(!pr)return;
    const r=todos(pr,'rastro')[0];
    const qtd=num(um(pr,'qCom')),vu=num(um(pr,'vUnCom')),vt=num(um(pr,'vProd'));
    out.push({usar:true,nome:um(pr,'xProd'),codigo:um(pr,'cProd'),ean:(um(pr,'cEAN')||'').replace(/^SEM GTIN$/i,''),qtd:qtd==null?'':qtd,unidade:(um(pr,'uCom')||'').toLowerCase(),
      valorUnit:vu==null?'':+vu.toFixed(4),valorTotal:vt==null?'':vt,lote:r?um(r,'nLote'):'',validade:r?um(r,'dVal'):'',categoria:adivinha(um(pr,'xProd'))});
  });
  return {itens:out,fornecedor:forn,numero,data:dh?dh.slice(0,10).split('-').reverse().join('/'):''};
}
function adivinha(nome){const n=norm(nome);const C=cats();const tem=c=>C.includes(c)?c:'Outros';
  if(/seringa/.test(n))return tem('Seringas');if(/agulha|canula/.test(n))return tem('Agulhas e Cânulas');
  if(/luva/.test(n))return tem('Luvas');if(/gaze|algodao|curativo|micropore|esparadrapo/.test(n))return tem('Algodão, Gaze e Curativos');
  if(/soro|fisiolog/.test(n))return tem('Soros');if(/lidocaina|anestes/.test(n))return tem('Anestésicos Tópicos');
  if(/alcool|clorexid|antissep|pvpi|iod/.test(n))return tem('Antissépticos');if(/cateter|equipo|scalp/.test(n))return tem('Cateteres e Equipos');
  return 'Outros'}
async function aoXml(f){
  diz('Lendo o XML…');
  try{const r=lerXml(await f.text());itens=r.itens;info={fornecedor:r.fornecedor,numero:r.numero,data:r.data,origem:'XML da NF-e'};fotoRef=null;
    msg=itens.length?`Encontrei ${itens.length} ${itens.length===1?'item':'itens'} no XML. Confira antes de cadastrar.`:'O XML não tem itens.';
  }catch(e){msg='Não consegui ler este XML. Envie o arquivo XML da NF-e (não o PDF nem a foto).'}
  redesenha();
}

/* ---------- foto (IA de visão) ---------- */
async function reduz(f,max){try{const bmp=await createImageBitmap(f);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.88))||f}catch(e){return f}}
const b64=b=>new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=er;r.readAsDataURL(b)});
function jsonDe(t){t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(t.slice(a,b+1))}catch(e){return null}}
const PROMPT_NF=()=>{const t=PROMPT_NF0();return daMedica()?t:t.replace('"valorUnit":número ou null,"valorTotal":número do item ou null,','').replace('Valores em número com ponto decimal. ','')+' Não informe preços nem valores.'};
const PROMPT_NF0=()=>'Foto de uma nota fiscal, cupom fiscal ou recibo de compra de produtos/insumos de um consultório médico. '
 +'Liste TODOS os produtos da nota. Responda só JSON: {"fornecedor":"nome da loja/distribuidor ou vazio","numero":"número da nota ou vazio","data":"AAAA-MM-DD ou vazio",'
 +'"itens":[{"nome":"descrição do produto como está na nota","qtd":número,"unidade":"unidade como está (un, cx, fr, amp...) ou vazio","valorUnit":número ou null,"valorTotal":número do item ou null,"lote":"texto ou vazio","validade":"AAAA-MM-DD ou vazio"}]}. '
 +'Valores em número com ponto decimal. Copie só o que está escrito; não invente itens nem valores. Se não der para ler um campo, deixe vazio ou null. Não inclua totais, descontos, frete, troco ou formas de pagamento como itens.';
async function aoFoto(f){const pl0=await plano();if(!pl0||!pl0.elite){aviso('A leitura de nota fiscal é do plano Elite.');return}
  const sb=window.PX&&PX.sb;lendo=true;diz('Lendo a foto da nota…');redesenha();
  try{
    if(!sb)throw new Error('sem conexão');
    const blob=await reduz(f,1800);
    try{if(window.pxEstUp){const a=await window.pxEstUp.upload(blob);fotoRef={id:a.id,url:a.url}}else fotoRef=null}catch(e){fotoRef=null}
    const imagem=await b64(blob);
    const {data,error}=await sb.functions.invoke('ia',{body:{acao:'foto',prompt:PROMPT_NF(),imagem,tipo:'image/jpeg'}});
    if(data&&data.ligada===false){itens=[];info={origem:''};msg='A leitura por foto ainda não está ligada no servidor. Use o XML da NF-e ou digite os itens.';return}
    if(error||!data||!data.ok){if(data&&data.erro==='limite')throw new Error('limite');throw new Error('ia')}
    const j=jsonDe(data.texto);const arr=j&&Array.isArray(j.itens)?j.itens:[];
    itens=arr.filter(x=>x&&String(x.nome||'').trim()).map(x=>{const q=num(x.qtd),vu=daMedica()?num(x.valorUnit):null,vt=daMedica()?num(x.valorTotal):null;
      return{usar:true,nome:String(x.nome).trim().slice(0,160),qtd:q==null?'':q,unidade:String(x.unidade||'').toLowerCase().slice(0,20),valorUnit:vu==null?'':vu,valorTotal:vt==null?(q!=null&&vu!=null?+(q*vu).toFixed(2):''):vt,
        lote:String(x.lote||'').slice(0,60),validade:/^\d{4}-\d{2}-\d{2}$/.test(x.validade||'')?x.validade:'',categoria:adivinha(x.nome)}});
    const dt=j&&/^\d{4}-\d{2}-\d{2}$/.test(j.data||'')?j.data.split('-').reverse().join('/'):'';
    info={fornecedor:j?String(j.fornecedor||'').slice(0,120):'',numero:j?String(j.numero||'').slice(0,30):'',data:dt,origem:'Foto da nota'};
    msg=itens.length?`Li ${itens.length} ${itens.length===1?'item':'itens'} na foto. Confira e corrija antes de cadastrar.`:'Não encontrei itens legíveis na foto. Tente outra foto, mais nítida, ou use o XML.';
  }catch(e){msg=e&&e.message==='limite'?'O limite de uso da IA de hoje foi atingido. Use o XML da NF-e ou digite os itens.':'Não consegui ler a foto agora. Tente de novo, use o XML da NF-e ou digite os itens.'}
  finally{lendo=false;redesenha()}
}

/* ---------- cadastro no estoque ---------- */
async function salvar(){
  const pl=await plano();if(!pl||!pl.elite){aviso('A leitura de nota fiscal é do plano Elite.');return}
  if(!sbD()){aviso('Sem conexão para salvar agora');return}
  await carregaEst();
  const usar=itens.filter(x=>x.usar!==false&&String(x.nome||'').trim());
  if(!usar.length){aviso('Marque pelo menos um item com nome');return}
  salvando=true;redesenha();
  let novos=0,somados=0,falhas=0,semPreco=0;const agora=Date.now();
  const nota={fornecedor:info.fornecedor||'',numero:info.numero||'',data:info.data||'',origem:info.origem||''};
  for(const it of usar){
    const q=num(it.qtd)||0,vu=num(it.valorUnit),vt=num(it.valorTotal);
    const compra={t:agora,qtd:q,valorUnit:vu,valorTotal:vt,nota};
    try{
      const ex=achaExistente(it);
      if(ex){
        const nq=(Number(ex.qtd)||0)+q;
        await gravaEst(ex.id,{...ex,qtd:nq,unidade:ex.unidade||it.unidade||'',lote:ex.lote||it.lote||'',validade:it.validade||ex.validade||'',
          fornecedor:ex.fornecedor||info.fornecedor||'',
          mov:(ex.mov||[]).slice(-49).concat({t:agora,n:q,tipo:'Entrada (nota fiscal)'}),atualizado:agora});
        ex.qtd=nq;somados++;try{await gravaPreco(ex.id,ex,compra)}catch(e){semPreco++}
      }else{
        const id='e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
        const novo={nome:String(it.nome).trim(),categoria:it.categoria||'Outros',lote:it.lote||'',validade:it.validade||'',qtd:q,unidade:it.unidade||'unidades',minimo:'',
          fornecedor:info.fornecedor||'',obs:'',foto:null,codigo:it.codigo||'',ean:it.ean||'',
          mov:[{t:agora,n:q,tipo:'Entrada (nota fiscal)'}],criado:agora,atualizado:agora};
        await gravaEst(id,novo);EST_.push({id,...novo});novos++;try{await gravaPreco(id,novo,compra)}catch(e){semPreco++}
      }
    }catch(e){falhas++}
  }
  salvando=false;
  if(!falhas){itens=[];info={origem:''};msg='';aberto=false;aviso(`Nota cadastrada no estoque: ${novos} ${novos===1?'item novo':'itens novos'}, ${somados} ${somados===1?'somado':'somados'} ao estoque existente.${semPreco?` ${semPreco} sem o preço: escreva o custo no Estoque.`:''}`)}
  else{msg=`${falhas} ${falhas===1?'item não foi salvo':'itens não foram salvos'}. Tente de novo.`;aviso(msg)}
  porBotao();redesenha();try{if(typeof drawEstForce==='function')drawEstForce()}catch(e){}
  
}

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('#pxNfBtn'); 
  if(b){e.preventDefault();await plano();aberto=!aberto;const p=document.getElementById('pxNf');if(p)p.remove();porBotao();if(aberto){const x=document.getElementById('pxNf');x&&x.scrollIntoView({behavior:'smooth',block:'start'})}return}
  const o=e.target.closest&&e.target.closest('[data-nfabre]');
  if(o){e.preventDefault();if(!o.closest('#estView')){const m=document.querySelector('#pxLado [data-main="est"]')||document.querySelector('[data-main="est"]');if(m)m.click()}
    await plano();aberto=true;const p=document.getElementById('pxNf');if(p)p.remove();porBotao();const x=document.getElementById('pxNf');if(x)setTimeout(()=>x.scrollIntoView({behavior:'smooth',block:'start'}),80);return}
  const a=e.target.closest&&e.target.closest('#pxNf [data-nf]');if(!a)return;
  const k=a.dataset.nf;
  if(k==='fechar'){aberto=false;porBotao();return}
  if(k==='limpar'){itens=[];info={origem:''};msg='';redesenha();return}
  if(k==='linha'){itens.push({usar:true,nome:'',categoria:'Outros',qtd:'',unidade:'',valorUnit:'',valorTotal:'',lote:'',validade:''});if(!info.origem)info.origem='Digitado';redesenha();return}
  if(k==='tirar'){const i=Number(a.closest('tr').dataset.i);itens.splice(i,1);redesenha();return}
  if(k==='salvar'){salvar();return}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if((t.id==='pxNfFoto'||t.id==='pxNfImg')&&t.files&&t.files[0]){const f=t.files[0];t.value='';aoFoto(f);return}
  if(t.id==='pxNfXml'&&t.files&&t.files[0]){const f=t.files[0];t.value='';aoXml(f);return}
  if(t.dataset&&t.dataset.nfk&&t.closest('#pxNf tr')){const i=Number(t.closest('tr').dataset.i);const it=itens[i];if(!it)return;
    if(t.dataset.nfk==='usar')it.usar=t.checked;else it[t.dataset.nfk]=t.value;
    if(t.dataset.nfk==='nome'){const s=t.parentElement.querySelector('.pxNfExist');const h=existente(it);if(s)s.remove();if(h)t.insertAdjacentHTML('afterend',h)}}
});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.nfk&&t.type!=='checkbox'&&t.closest('#pxNf tr')){const it=itens[Number(t.closest('tr').dataset.i)];if(it)it[t.dataset.nfk]=t.value}});

function ini(){estilo();porBotao();const esperaDb=setInterval(()=>{if(sbD()){clearInterval(esperaDb);ouveEst()}},500);setTimeout(()=>clearInterval(esperaDb),120000);plano().then(()=>{selo();if(aberto)redesenha()});
  const v=document.getElementById('estView')||document.body;
  new MutationObserver(()=>{clearTimeout(ini._t);ini._t=setTimeout(porBotao,60)}).observe(v,{childList:true,subtree:true});
  new MutationObserver(()=>porBotao()).observe(document.body,{childList:true,subtree:false});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
window.pxNF={lerXml,plano,_estado:()=>({itens,info,aberto})};
})();
