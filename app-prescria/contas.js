/* Mut PrescrIA · Contas do Consultório (22/12/2026): aluguel, energia e tudo que se repete, dentro do Financeiro.
   Só na conta da dona. Cadastra uma vez; todo mês a conta entra sozinha em A Pagar, e é só conferir o valor e marcar como paga.
   Também traz lançamentos colados de uma tabela, com conferência antes de salvar. */
(function(){
'use strict';
if(window.__pxContas)return;window.__pxContas=1;
const Q=(s,r)=>(r||document).querySelector(s);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const T=m=>{try{pxApi.toast(m)}catch(e){}};
const DB=()=>window.pxApi&&pxApi.db;
const dona=()=>{const p=window.PX||{};return !!(p.pronto&&p.dono&&p.papel==='med')};
const nm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const p2=n=>String(n).padStart(2,'0');
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const BRL=v=>(Number(v)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>{let s=String(v==null?'':v).replace(/[^\d.,-]/g,'');if(!s)return null;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Number(s);return isFinite(n)&&n>0?Math.round(n*100)/100:null};
const br=v=>v?Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'';
const limpo=o=>{const x=JSON.parse(JSON.stringify(o));delete x.id;return x};
const hash=s=>{let x=5381;for(const c of s)x=((x<<5)+x+c.charCodeAt(0))>>>0;return x.toString(36)};
let CON=[],ok=false,okCx=false,ed=null,imp=null,impTx='',auto=false;
const caixa=()=>(window.pxApi&&pxApi.caixa)||[];
const mesSel=()=>(Q('#fMes')&&Q('#fMes').value)||hoje().slice(0,7);
const vale=(c,m)=>!c.inicio||c.inicio<=m;
/* lançamento desta conta no mês; um lançamento feito à mão com o mesmo nome também conta, para não dobrar */
const cx=(c,m)=>caixa().find(x=>x.id==='cf_'+c.id+'_'+m)||caixa().find(x=>x.tipo==='despesa'&&!x.contaId&&String(x.data||'').slice(0,7)===m&&nm(x.descricao)===nm(c.nome));
const dia=(m,d)=>{const [y,k]=m.split('-').map(Number),u=new Date(y,k,0).getDate();return m+'-'+p2(Math.min(Number(d)||u,u))};
async function lanca(c,m,status,valor){
  const at=cx(c,m),id=at?at.id:'cf_'+c.id+'_'+m;
  await DB().doc('caixa/'+id).set({...(at?limpo(at):{criado:new Date().toISOString(),descricao:c.nome,categoria:c.categoria||'Outros',custo:c.custo||'fixo'}),id,tipo:'despesa',valor,data:at&&status==='pendente'?at.data:status==='pago'&&m===hoje().slice(0,7)?hoje():dia(m,c.dia),status,contaId:c.id});
  if(!(c.lancados||[]).includes(m)){c.lancados=(c.lancados||[]).concat(m).slice(-60);await DB().doc('contas_fixas/'+c.id).set(limpo(c))}}
/* mês atual: o que falta entra em A Pagar, uma vez só; se ela tirar, não volta */
async function sozinho(){const m=hoje().slice(0,7);if(auto||!ok||!okCx||!dona()||!DB())return;
  const L=CON.filter(c=>vale(c,m)&&Number(c.valor)>0&&!(c.lancados||[]).includes(m)&&!cx(c,m));if(!L.length)return;auto=true;
  try{for(const c of L)await lanca(c,m,'pendente',Number(c.valor))}catch(e){}auto=false}
function desenha(){
  const rd=Q('#fRd');if(!rd||!dona())return;let b=Q('#pxContas');if(!b){b=document.createElement('div');b.id='pxContas';rd.prepend(b)}
  const a=document.activeElement;if(b.contains(a)&&a.matches('input,select,textarea'))return;
  const m=mesSel(),L=CON.filter(c=>vale(c,m)).sort((x,y)=>(Number(x.dia)||99)-(Number(y.dia)||99)||String(x.nome).localeCompare(String(y.nome),'pt'));
  let tot=0,pago=0,sem=0;L.forEach(c=>{const x=cx(c,m),v=Number(x?x.valor:c.valor)||0;tot+=v;if(x&&x.status==='pago')pago+=v;if(!v)sem++});
  b.innerHTML=`<section class="card box" style="margin-bottom:14px"><h2>Contas do Consultório · ${E(m.split('-').reverse().join('/'))}</h2>
  <p class="note" style="margin:0 0 8px">Cadastre uma vez. Todo mês a conta entra sozinha em A Pagar.</p>
  ${L.length?`<div class="stats" style="margin:0 0 12px"><div><b>${BRL(tot)}</b><span>Total das Contas</span></div><div><b>${BRL(pago)}</b><span>Pagas</span></div><div><b>${BRL(tot-pago)}</b><span>Falta Pagar</span></div></div>${sem?`<p class="note" style="color:var(--late)">${sem===1?'1 conta está':sem+' contas estão'} sem valor e ${sem===1?'ficou':'ficaram'} fora do total.</p>`:''}`:''}
  ${L.map(c=>{const x=cx(c,m),pg=x&&x.status==='pago',v=x?x.valor:c.valor;return `<div class="flin"><div style="min-width:0"><b>${E(c.nome)}</b>${pg?' <span class="tag ok">Paga</span>':v?' <span class="tag pend">A pagar</span>':' <span class="tag">Falta o valor</span>'}<small>${[c.categoria,c.dia?'vence dia '+c.dia:'',c.obs].filter(Boolean).map(E).join(' · ')}</small></div><div class="row" style="gap:6px;align-items:center"><input data-cfv="${E(c.id)}" inputmode="decimal" style="width:112px" value="${br(v)}" placeholder="Valor" aria-label="Valor de ${E(c.nome)}"${pg?' disabled':''}>${pg?`<button type="button" class="sm" data-cf="volta" data-id="${E(c.id)}">Desfazer</button>`:`<button type="button" class="sm pri" data-cf="paga" data-id="${E(c.id)}">Marcar Paga</button>`}<button type="button" class="sm" data-cf="edita" data-id="${E(c.id)}">Editar</button></div></div>`}).join('')||'<p class="note">Nenhuma conta neste mês ainda.</p>'}
  <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="pri" data-cf="nova">+ Conta</button><button type="button" data-cf="cola">Trazer da Minha Tabela</button></div>
  ${ed?`<div class="box" style="margin-top:10px"><h3 style="margin-top:0">${ed.id?'Editar Conta':'Nova Conta'}</h3><div class="two"><div><label for="cfN">Conta</label><input id="cfN" value="${E(ed.nome||'')}" placeholder="Ex.: Aluguel"></div><div><label for="cfC">Categoria</label><input id="cfC" list="dlRdCat" value="${E(ed.categoria||'')}"></div><div><label for="cfV">Valor por Mês (R$)</label><input id="cfV" inputmode="decimal" value="${br(ed.valor)}" placeholder="Em branco se muda todo mês"></div><div><label for="cfD">Vence Dia</label><input id="cfD" type="number" min="1" max="31" value="${E(ed.dia||'')}"></div><div><label for="cfT">Tipo de Custo</label><select id="cfT"><option value="fixo">Custo Fixo</option><option value="variavel"${ed.custo==='variavel'?' selected':''}>Custo Variável</option></select></div><div><label for="cfI">Começa em</label><input id="cfI" type="month" value="${E(ed.inicio||m)}"></div></div><label for="cfO">Observação</label><input id="cfO" value="${E(ed.obs||'')}"><div class="row" style="gap:8px;margin-top:10px"><button type="button" class="pri" data-cf="salva">Salvar Conta</button><button type="button" data-cf="cancela">Cancelar</button>${ed.id?'<button type="button" data-cf="tira">Tirar Conta</button>':''}</div></div>`:''}
  ${imp?importa():''}</section>`}

/* ---------- trazer de uma tabela colada ---------- */
const iso=s=>{s=String(s||'').trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return m[3]+'-'+p2(m[2])+'-'+p2(m[1]);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:''};
function ler(tx){return tx.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const c=l.split(/\t|;/).map(x=>x.trim()),t=nm(c[0]);
  if(t==='conta'){const nome=c[1]||'';if(!nome||nm(nome)==='conta')return null;const d=Number(c[4])||'';return{t:'conta',nome,categoria:c[2]||'',valor:num(c[3])||'',dia:d>=1&&d<=31?d:'',custo:/^vari/.test(nm(c[5]))?'variavel':'fixo',inicio:/^\d{4}-\d{2}$/.test(c[6]||'')?c[6]:(m=>m?m[2]+'-'+p2(m[1]):'')(String(c[6]||'').match(/^(\d{1,2})\/(\d{4})$/)),obs:c[7]||'',dup:CON.some(x=>nm(x.nome)===nm(nome))}}
  if(t==='despesa'||t==='receita'){const data=iso(c[1]),valor=num(c[4]),s=nm(c[5]);const o={t,data,nome:c[2]||'',categoria:c[3]||'Outros',valor,status:/^(a pagar|a receber|pendente|nao)/.test(s)?'pendente':'pago',custo:t==='despesa'?(/^vari/.test(nm(c[6]))?'variavel':/^fix/.test(nm(c[6]))?'fixo':''):''};
    o.erro=!data?'data':!valor?'valor':!o.nome?'descrição':'';o.dup=!o.erro&&caixa().some(x=>x.tipo===t&&x.data===data&&Math.abs(Number(x.valor)-valor)<0.005&&nm(x.descricao)===nm(o.nome));return o}
  return{t:'?',nome:l.slice(0,80),erro:'começo da linha'}}).filter(Boolean)}
function importa(){const L=imp.linhas;return `<div class="box" style="margin-top:10px"><h3 style="margin-top:0">Trazer da Minha Tabela</h3>${!L?`<p class="note">Copie as linhas da sua tabela e cole aqui. Uma por linha, nesta ordem:<br>conta; nome; categoria; valor; dia; fixo ou variável; começa em; observação<br>despesa ou receita; data; descrição; categoria; valor; situação; fixo ou variável</p><textarea id="cfTx" rows="7" aria-label="Linhas da tabela" placeholder="conta; Aluguel; Aluguel; 1.000,00; 10; fixo">${E(impTx)}</textarea><div class="row" style="gap:8px;margin-top:10px"><button type="button" class="pri" data-cf="le">Conferir</button><button type="button" data-cf="fechaimp">Cancelar</button></div>`:
  `<p class="note">Confira antes de salvar. Nada foi salvo ainda.</p>${L.map(x=>`<div class="flin"><div style="min-width:0"><b>${E(x.nome)}</b>${x.erro?` <span class="tag pend">Não entra: falta ${E(x.erro)}</span>`:x.dup?' <span class="tag">Já existe, não repete</span>':''}<small>${x.t==='conta'?'Conta de todo mês'+(x.dia?' · dia '+x.dia:''):x.t==='?'?'':(x.t==='receita'?'Receita':'Despesa')+' · '+E(String(x.data).split('-').reverse().join('/'))+' · '+(x.status==='pago'?(x.t==='receita'?'recebida':'paga'):(x.t==='receita'?'a receber':'a pagar'))}${x.categoria?' · '+E(x.categoria):''}${x.obs?' · '+E(x.obs):''}</small></div><span class="v">${x.valor?BRL(x.valor):'Sem valor'}</span></div>`).join('')}
  <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="pri" data-cf="grava"${L.some(x=>!x.erro&&!x.dup)?'':' disabled'}>Salvar ${L.filter(x=>!x.erro&&!x.dup).length}</button><button type="button" data-cf="cola">Voltar</button><button type="button" data-cf="fechaimp">Cancelar</button></div>`}</div>`}
async function grava(){const L=imp.linhas.filter(x=>!x.erro&&!x.dup);let n=0;
  for(const x of L){if(x.t==='conta')await DB().doc('contas_fixas/c'+hash(nm(x.nome))).set({nome:x.nome,categoria:x.categoria,valor:x.valor,dia:x.dia,custo:x.custo,inicio:x.inicio||hoje().slice(0,7),obs:x.obs,atualizado:Date.now()});
    else{const id='im_'+hash([x.t,x.data,nm(x.nome),x.valor].join('|'));await DB().doc('caixa/'+id).set({id,tipo:x.t,descricao:x.nome,categoria:x.categoria,custo:x.custo,valor:x.valor,data:x.data,status:x.status,criado:new Date().toISOString()})}n++}
  imp=null;impTx='';T(n+(n===1?' linha salva':' linhas salvas'))}

document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#pxContas [data-cf]');if(!b||!dona())return;const k=b.dataset.cf,m=mesSel(),c=CON.find(x=>x.id===b.dataset.id);
  if(!DB()){T('Sem conexão para salvar agora');return}
  const foca=s=>{if(document.activeElement)document.activeElement.blur();desenha();const x=Q(s);if(x)x.focus()};
  try{
    if(k==='nova'){ed={};imp=null;foca('#cfN')}
    else if(k==='edita'){ed={...c};imp=null;foca('#cfN')}
    else if(k==='cancela'){ed=null;foca('')}
    else if(k==='cola'){imp={};ed=null;foca('#cfTx')}
    else if(k==='fechaimp'){imp=null;foca('')}
    else if(k==='le'){impTx=Q('#cfTx').value;const L=ler(impTx);if(!L.length){T('Cole pelo menos uma linha');return}imp={linhas:L};foca('')}
    else if(k==='grava'){b.disabled=true;await grava();foca('')}
    else if(k==='salva'){const nome=Q('#cfN').value.trim(),d=Number(Q('#cfD').value)||'',vt=Q('#cfV').value.trim(),v=num(vt);if(!nome){T('Escreva o nome da conta');return}if(d&&(d<1||d>31)){T('O dia vai de 1 a 31');return}if(vt&&!v){T('Confira o valor');return}
      const id=ed.id||'c'+Date.now().toString(36);b.disabled=true;await DB().doc('contas_fixas/'+id).set({...limpo(ed),nome,categoria:Q('#cfC').value.trim(),valor:v||'',dia:d,custo:Q('#cfT').value,inicio:Q('#cfI').value||m,obs:Q('#cfO').value.trim(),atualizado:Date.now()});ed=null;T('Conta salva');foca('')}
    else if(k==='tira'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Tirar mesmo?';return}await DB().doc('contas_fixas/'+ed.id).delete();ed=null;T('Conta tirada. O que já foi lançado continua.');foca('')}
    else if(k==='paga'){const v=num(Q('[data-cfv="'+CSS.escape(c.id)+'"]').value);if(!v){T('Escreva o valor desta conta');return}b.disabled=true;await lanca(c,m,'pago',v);T('Conta paga: '+BRL(v))}
    else if(k==='volta'){b.disabled=true;await lanca(c,m,'pendente',Number(cx(c,m).valor));T('Voltou para A Pagar')}
  }catch(er){b.disabled=false;T('Não consegui salvar. Tente de novo.')}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='fMes')setTimeout(desenha,0)});
const st=document.createElement('style');st.textContent='#pxContas .stats{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}#pxContas .stats b{white-space:nowrap}';document.head.appendChild(st);
let on=false;const iv=setInterval(()=>{if(on||!(window.PX&&PX.pronto)||!DB()||!Q('#fRd'))return;on=true;clearInterval(iv);if(!dona())return;
  const lst=(col,f)=>DB().collection(col).onSnapshot(s=>f(s.docs.map(d=>({...JSON.parse(JSON.stringify(d.data())),id:d.id}))),()=>{});
  lst('contas_fixas',a=>{CON=a;ok=true;desenha();sozinho()});lst('caixa',()=>setTimeout(()=>{okCx=true;desenha();sozinho()},60))},400);
})();
