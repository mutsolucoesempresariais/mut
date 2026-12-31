/* Mut PrescrIA · login, banco e arquivos (Supabase) */
(function(){
'use strict';
const CFG=window.PX_CFG||{};
const PX=window.PX={pronto:false,papel:null,dono:false,clinica:null,email:'',nome:'',donoNome:''};
const TERMOS_VERSAO='rascunho-2026-12';const fmtD=v=>{try{return new Date(v).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})}catch{return ''}};
const NOMEPAPEL={med:'Médico(a)',enf:'Enfermagem',rec:'Recepção'};
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 23/12: achar o nome pelo som. "Luis" acha Luiz; "Cátia" acha Kátia; separado ou junto dá no mesmo. Não muda nome nenhum no cadastro. */
const somP=w=>w.replace(/ph/g,'f').replace(/th/g,'t').replace(/[sc]h/g,'x').replace(/lh/g,'li').replace(/nh/g,'ni').replace(/y/g,'i').replace(/w/g,'v').replace(/g(?=[ei])/g,'j').replace(/gu(?=[ei])/g,'g').replace(/c(?=[ei])/g,'s').replace(/qu(?=[ei])/g,'k').replace(/[cq]/g,'k').replace(/z/g,'s').replace(/h/g,'').replace(/m(?=[^aeiou]|$)/g,'n').replace(/e/g,'i').replace(/o/g,'u').replace(/(.)\1+/g,'$1');
const somL=s=>String(s||'').toLowerCase().replace(/ç/g,'s').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z\s]/g,' ').split(/\s+/).filter(w=>w&&!/^(d[aeo]s?|e)$/.test(w)).map(somP).filter(Boolean);
const junto=l=>l.join('').replace(/(.)\1+/g,'$1');
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
/* devolve {som:[...],quase:[...]}: "som" soa igual; "quase" só vem quando nada soa igual */
window.pxAchaNome=function(lista,q){const Q=somL(q),k=junto(Q),som=[],quase=[];if(k.length<3)return{som,quase};
  const N=(lista||[]).filter(p=>p&&p.nome).map(p=>[p,somL(p.nome)]);
  N.forEach(([p,w])=>{if(w.some((_,i)=>junto(w.slice(i)).startsWith(k))||(Q.length>1&&Q.every(x=>w.some(y=>y.startsWith(x)))))som.push(p)});
  if(!som.length&&k.length>=6){const lim=k.length>=10?2:1;N.forEach(([p,w])=>{if(w.some((_,i)=>{const n=junto(w.slice(i));for(let d=-1;d<=1;d++)if(n.length>=k.length+d&&dist(k,n.slice(0,k.length+d))<=lim)return true;return false}))quase.push(p)})}
  return{som,quase}};
window.PX_CIDADE='';window.PX_LOGO='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="40" viewBox="0 0 480 40"></svg>');
let prontoRes;const prontoP=new Promise(r=>prontoRes=r);
const PX_H=String(location.hash||'');const PX_REC=/type=recovery/.test(PX_H);const PX_ERR=/error_code=/.test(PX_H);
/* veio do botão Testar Grátis do site (?teste=1): abre direto em Criar Acesso; depois de entrar, a marca sai do endereço */
let pxTeste=false;try{pxTeste=new URLSearchParams(location.search).get('teste')==='1'}catch(e){}
function tirarTeste(){if(!pxTeste)return;pxTeste=false;try{const q=new URLSearchParams(location.search);q.delete('teste');const t=q.toString();history.replaceState(history.state,'',location.pathname+(t?'?'+t:'')+location.hash)}catch(e){}}
let sb=null;
try{if(CFG.url&&CFG.key&&window.supabase)sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true}})}catch(e){sb=null}
PX.sb=sb;

/* ---------- tela de entrada ---------- */
const css=`#pxGate{position:fixed;inset:0;z-index:9999;background:var(--bg,#f6f1ea);color:var(--ink,#4a3322);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow:auto;-webkit-overflow-scrolling:touch;padding:32px 16px;font:16px/1.5 Montserrat,system-ui,sans-serif}
#pxGate::before,#pxGate::after{content:'';flex:1 0 0}#pxGate>*{flex:none}
#pxGate button.pxVer{width:auto;min-height:40px;margin:6px 0 0;padding:4px 2px;border:0;background:transparent;color:var(--brown,#634a38);font-size:14px;text-decoration:underline}
#pxGate .bx{width:100%;max-width:400px;background:var(--card,#fffdf8);border:1px solid var(--line,#e6d8bc);border-radius:18px;padding:24px}
#pxGate h1{margin:0 0 4px;font:700 38px/1 'Cormorant Garamond',serif;color:var(--brown,#634a38);letter-spacing:.06em;text-align:center}
#pxGate h2{margin:0 0 18px;font-size:15px;font-weight:600;text-align:center;color:var(--mut,#7a6450)}
#pxGate label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}
#pxGate input{width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--line,#e6d8bc);border-radius:10px;font:16px Montserrat,sans-serif;background:var(--card,#fff);color:inherit}
#pxGate button{width:100%;margin-top:18px;min-height:48px;border-radius:999px;border:1px solid var(--gold,#a8823a);background:var(--gold,#a8823a);color:#fff;font:600 15px Montserrat,sans-serif;cursor:pointer}
#pxGate button.lk{background:transparent;color:var(--ink,#4a3322);margin-top:10px}
#pxGate .msg{min-height:22px;margin-top:12px;font-size:14px;color:var(--late,#b5462e)}
#pxGate .nt{font-size:13px;color:var(--mut,#7a6450);margin:10px 0 0}
.pxRod{font-size:12px;line-height:1.6;text-align:center;color:var(--mut,#7a6450);margin:18px 0 8px}.pxRod a{color:inherit;font-weight:600}
#pxRodApp{padding:12px 16px 90px}
#pxConta{position:fixed;top:10px;right:10px;z-index:50;border:1px solid var(--gold,#a8823a);background:var(--card,#fff);color:var(--ink,#4a3322);border-radius:999px;padding:8px 14px;font:600 13px Montserrat,sans-serif;cursor:pointer;min-height:40px}
dialog.pxd{border:1px solid var(--line,#e6d8bc);border-radius:16px;background:var(--card,#fffdf8);color:var(--ink,#4a3322);width:min(520px,94vw);padding:20px;font:15px/1.5 Montserrat,sans-serif}
dialog.pxd h3{margin:0 0 12px;font:700 24px 'Cormorant Garamond',serif;color:var(--brown,#634a38)}
dialog.pxd h4{margin:16px 0 6px;font-size:14px}
dialog.pxd textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line,#e6d8bc);border-radius:10px;font:15px Montserrat,sans-serif;background:transparent;color:inherit;margin:4px 0 8px}
dialog.pxd input,dialog.pxd select{width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line,#e6d8bc);border-radius:10px;font:15px Montserrat,sans-serif;background:transparent;color:inherit;margin:4px 0 8px}
dialog.pxd button{min-height:42px;border-radius:999px;border:1px solid var(--gold,#a8823a);background:transparent;color:inherit;padding:8px 16px;font:600 14px Montserrat,sans-serif;cursor:pointer;margin:4px 6px 4px 0}
dialog.pxd button.pri{background:var(--gold,#a8823a);color:#fff}
dialog.pxd ul{list-style:none;padding:0;margin:0}
dialog.pxd li{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line,#e6d8bc);padding:8px 0;font-size:14px}
dialog.pxd li small{display:block;color:var(--mut,#7a6450)}
dialog.pxd .nt{font-size:13px;color:var(--mut,#7a6450)}
#pxSalvo{position:fixed;left:10px;bottom:10px;z-index:60;background:var(--card,#fff);color:var(--ink,#4a3322);border:1px solid var(--gold,#a8823a);border-radius:999px;padding:6px 12px;font:600 12px Montserrat,sans-serif;pointer-events:none;transition:opacity .4s;opacity:0}
#pxSalvo.er{border-color:#b5523b}
#pxGate .pxAc,.pxd .pxAc{display:flex;gap:8px;align-items:center;font-size:14px;margin:10px 0}
#pxGate .pxAc input,.pxd .pxAc input{width:auto;min-height:0}
@media print{#pxConta,#pxSalvo{display:none}}
.pxd .pxCp{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px}.pxd .pxCp button{min-height:36px;padding:6px 12px;font-size:13px;margin:0}.pxd .pxCp button.on{background:var(--gold,#a8823a);color:#fff}
.pxd .pxCd{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pxd .pxCd label{font-size:12px;color:var(--mut,#7a6450)}
.pxd .pxCs{display:inline-block;font-size:12px;border-radius:999px;padding:1px 8px;margin-right:4px}.pxd .pxCs.on{background:#e6f2e6;color:#2e7d32}.pxd .pxCs.off{background:#fbe4e2;color:#b3261e}
.pxd li.pxCli{flex-wrap:wrap}.pxd li.pxCli>span:last-child{display:flex;flex-wrap:wrap};`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const rodape=()=>`<p class="pxRod">Mut PrescrIA · Mut Soluções Empresariais</p>`;
/* Mostrar Senha: em alguns navegadores de dentro de aplicativos o campo escondido não aceita digitar */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.pxVer');if(!b)return;const i=b.previousElementSibling;if(!i)return;const m=i.type==='password';i.type=m?'text':'password';b.textContent=m?'Esconder Senha':'Mostrar Senha';b.setAttribute('aria-pressed',String(m));i.focus()});
const VERS='<button type="button" class="pxVer" id="pxVer" aria-pressed="false">Mostrar Senha</button>';
function gate(html){let g=document.getElementById('pxGate');if(!g){g=document.createElement('div');g.id='pxGate';document.body.appendChild(g)}g.innerHTML=`<div class="bx"><h1>Mut PrescrIA</h1>${html}</div>${rodape()}`;return g}
function rodapeApp(){if(!document.getElementById('pxRodApp'))document.body.insertAdjacentHTML('beforeend',`<footer id="pxRodApp">${rodape()}</footer>`)}
function tirarGate(){const g=document.getElementById('pxGate');if(g)g.remove()}
function telaEntrar(aviso){
  const g=gate(`<h2>Entrar</h2><form id="pxF"><label for="pxE">E-mail</label><input id="pxE" type="email" autocomplete="username" autocapitalize="none" autocorrect="off" required><label for="pxS">Senha</label><input id="pxS" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required minlength="6">${VERS}<button type="submit">Entrar</button></form><button class="lk" id="pxNovo" type="button">Criar Acesso</button><button class="lk" id="pxEsq" type="button">Esqueci Minha Senha</button><div class="msg" id="pxM" role="status">${h(aviso||'')}</div>`);
  g.querySelector('#pxNovo').onclick=telaCriar;g.querySelector('#pxEsq').onclick=()=>telaEsqueci(g.querySelector('#pxE').value.trim());
  g.querySelector('#pxF').onsubmit=async e=>{e.preventDefault();const m=g.querySelector('#pxM'),b=e.target.querySelector('button[type=submit]');b.disabled=true;m.textContent='Entrando…';
    const {error}=await sb.auth.signInWithPassword({email:g.querySelector('#pxE').value.trim(),password:g.querySelector('#pxS').value});
    b.disabled=false;if(error){m.textContent=/confirm/i.test(error.message)?'Confirme o e-mail antes de entrar.':'E-mail ou senha não conferem.';return}m.textContent='';iniciar()};
}
function telaEsqueci(em){
  const g=gate(`<h2>Esqueci Minha Senha</h2><p class="nt">Escreva o e-mail do seu acesso. Chega um link para você criar uma senha nova.</p><form id="pxF"><label for="pxE">E-mail</label><input id="pxE" type="email" autocomplete="username" required value="${h(em||'')}"><button type="submit">Enviar Link</button></form><button class="lk" id="pxVolta" type="button">Voltar para Entrar</button><div class="msg" id="pxM" role="status"></div>`);
  g.querySelector('#pxVolta').onclick=()=>telaEntrar();
  g.querySelector('#pxF').onsubmit=async e=>{e.preventDefault();const m=g.querySelector('#pxM'),b=e.target.querySelector('button');b.disabled=true;m.textContent='Enviando…';
    let r;try{r=await sb.auth.resetPasswordForEmail(g.querySelector('#pxE').value.trim(),{redirectTo:(window.pxRaiz?window.pxRaiz():location.origin)+'/'})}catch(x){r={error:x}}
    b.disabled=false;if(r.error){m.textContent=/rate|seconds|limit/i.test(String(r.error.message))?'Espere um minuto e peça de novo.':'Não consegui enviar agora. Tente de novo.';return}
    m.textContent='Pronto. Se este e-mail tiver acesso, chega um link em alguns minutos. Confira também o spam.'};
}
function telaNovaSenha(aviso){
  const g=gate(`<h2>Criar Senha Nova</h2><form id="pxF"><label for="pxS">Senha Nova</label><input id="pxS" type="password" autocomplete="new-password" required minlength="6"><label for="pxS2">Repita a Senha Nova</label><input id="pxS2" type="password" autocomplete="new-password" required minlength="6"><button type="submit">Salvar Senha</button></form><div class="msg" id="pxM" role="status">${h(aviso||'')}</div>`);
  g.querySelector('#pxF').onsubmit=async e=>{e.preventDefault();const m=g.querySelector('#pxM'),b=e.target.querySelector('button'),s1=g.querySelector('#pxS').value,s2=g.querySelector('#pxS2').value;
    if(s1!==s2){m.textContent='As duas senhas não são iguais.';return}
    b.disabled=true;m.textContent='Salvando…';
    let r;try{r=await sb.auth.updateUser({password:s1})}catch(x){r={error:x}}b.disabled=false;
    if(r.error){const t=String(r.error.message);m.textContent=/different|same/i.test(t)?'Escolha uma senha diferente da antiga.':/weak|short|characters/i.test(t)?'Senha fraca. Use pelo menos 6 caracteres.':/session|expired|token|jwt/i.test(t)?'O link venceu. Volte e peça outro em Esqueci Minha Senha.':'Não consegui salvar. Tente de novo.';return}
    try{history.replaceState(null,'',location.pathname)}catch(x){}m.textContent='Senha nova salva.';iniciar().catch(()=>telaEntrar('Senha salva. Entre com a senha nova.'))};
}
function telaCriar(){
  const g=gate(`<h2>Criar Acesso</h2><p class="nt" style="margin:0 0 10px;text-align:center">Crie seu login e senha para começar seus 5 dias grátis.</p><form id="pxF"><label for="pxN">Seu Nome</label><input id="pxN" required placeholder="Ex.: Dra. Ana Souza"><label for="pxE">E-mail</label><input id="pxE" type="email" autocomplete="username" required><label for="pxS">Senha (mínimo 8 letras ou números)</label><input id="pxS" type="password" autocomplete="new-password" required minlength="8"><label for="pxC">CRM (se for médico)</label><input id="pxC" placeholder="Ex.: CRM-AM 1234"><label for="pxCi">Cidade (sai nas receitas)</label><input id="pxCi" placeholder="Ex.: Manaus, AM"><label class="pxAc"><input type="checkbox" id="pxAc" required> Li e aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a></label><p class="nt">Se você é da equipe de um consultório, use o e-mail em que foi convidada. Nesse caso deixe CRM e cidade em branco.</p><button type="submit">Criar Acesso</button></form><button class="lk" id="pxVolta" type="button">Já Tenho Acesso</button><div class="msg" id="pxM" role="status"></div>`);
  g.querySelector('#pxVolta').onclick=()=>telaEntrar();
  g.querySelector('#pxF').onsubmit=async e=>{e.preventDefault();const m=g.querySelector('#pxM'),b=e.target.querySelector('button');b.disabled=true;m.textContent='Criando…';
    const v=id=>g.querySelector(id).value.trim();
    const {data,error}=await sb.auth.signUp({email:v('#pxE'),password:g.querySelector('#pxS').value,options:{data:{nome:v('#pxN'),crm:v('#pxC'),cidade:v('#pxCi'),aceite:g.querySelector('#pxAc').checked?new Date().toISOString():'',termos_versao:TERMOS_VERSAO}}});
    b.disabled=false;
    if(error){m.textContent=/registered|exists/i.test(error.message)?'Este e-mail já tem acesso. Toque em Já Tenho Acesso.':/PXNAOLIBERADO|database error/i.test(error.message)?'Não consegui concluir o cadastro agora. Tente novamente em instantes.':'Não consegui criar o acesso: '+error.message;return}
    if(!data.session){telaEntrar('Acesso criado. Confirme o e-mail que chegou e depois entre aqui.');return}
    iniciar()};
}

/* ---------- depois de entrar ---------- */
async function iniciar(){
  const {data:{session}}=await sb.auth.getSession();
  if(!session){if(pxTeste)telaCriar();else telaEntrar();return}
  tirarTeste();
  const uid=session.user.id;PX.email=session.user.email||'';
  try{const {data:stt}=await sb.rpc('px_status');PX.status=stt||null}catch{PX.status=null}
  if(PX.status&&PX.status.expirado){const g=gate(`<h2>Período de teste encerrado</h2><p>O seu acesso de teste terminou em ${h(fmtD(PX.status.ate))}. Escolha seu plano e pague por Pix ou cartão de crédito para liberar este mesmo login.</p><div id="pxGateChk"></div><button id="pxSair" type="button" style="margin-top:8px">Sair</button>`);montarCheckoutPrescria(g.querySelector('#pxGateChk'));g.querySelector('#pxSair').onclick=sair;return}
  const {data:m,error}=await sb.from('membros').select('clinica_id,papel,nome,email').eq('user_id',uid).maybeSingle();
  if(error||!m){gate(`<h2>Sem consultório</h2><p>Este acesso ainda não está ligado a um consultório. Fale com quem convidou você.</p><button id="pxSair" type="button">Sair</button>`).querySelector('#pxSair').onclick=sair;return}
  PX.clinica=m.clinica_id;PX.papel=m.papel;PX.nome=m.nome||'';
  const {data:c}=await sb.from('clinicas').select('dono,nome').eq('id',m.clinica_id).maybeSingle();
  PX.dono=!!c&&c.dono===uid;PX.clinicaNome=(c&&c.nome)||'';
  if(PX.dono)PX.donoNome=m.nome||'';
  else{const {data:d}=await sb.from('membros').select('nome,papel').eq('clinica_id',m.clinica_id).eq('papel','med').limit(1);PX.donoNome=(d&&d[0]&&d[0].nome)||''}
  PX.donoCurto=primeiroNome(PX.donoNome)||(window.pxTrat?window.pxTrat():'Médico(a)');
  if(!PX.dono)try{localStorage.setItem('perfil',m.papel)}catch{}
  tirarGate();rodapeApp();botaoConta();ouvirMudancas();PX.pronto=true;prontoRes();rascIniciar(uid);
}
function primeiroNome(n){return String(n||'').replace(/^(dra?\.?|doutora?)\s+/i,'').trim().split(/\s+/)[0]||''}
async function sair(){try{Object.keys(localStorage).filter(k=>k.startsWith('px-rasc-')).forEach(k=>localStorage.removeItem(k))}catch{}try{await sb.auth.signOut()}catch{}try{localStorage.removeItem('perfil')}catch{}location.reload()}

/* ---------- banco no formato que a página usa ---------- */
const cache={},cacheSig={},ouvintes={},carregando={};
const snap=lista=>({docs:lista.map(r=>({id:r.id,exists:true,data:()=>JSON.parse(JSON.stringify(r.data))})),size:lista.length,empty:!lista.length});
/* dinheiro é só da conta da médica: no login da enfermagem o app nem pede estes dados (além da trava do banco) */
const SO_MED=['financeiro','caixa','contas_fixas','est_custo','orcamentos','tabela_planos'],SO_MED_DOC=['config/nfse','config/orcPrecos'];
async function buscar(col){
  if(PX.papel==='enf'&&SO_MED.includes(col))return[];
  if(col==='planos'&&PX.papel==='enf'){const {data,error}=await sb.rpc('px_planos_enf');if(error)throw error;return data||[]}
  let tudo=[],de=0;
  for(;;){const {data,error}=await sb.from('docs').select('id,data').eq('clinica_id',PX.clinica).eq('col',col).order('id').range(de,de+999);
    if(error)throw error;tudo=tudo.concat(data||[]);if(!data||data.length<1000)break;de+=1000}
  return tudo;
}
/* 23/12: a conferência de minuto em minuto e a volta para a tela só redesenham quando o dado mudou de verdade.
   Antes redesenhavam sempre: a tela tremia, o teclado fechava e os Sinais Vitais fechavam no meio da digitação.
   "forca" = redesenha mesmo igual: depois de gravar aqui, depois de um erro e na virada do dia. */
const visto={},forca={};
async function recarregar(col){
  if(!ouvintes[col]||!ouvintes[col].size)return;
  if(carregando[col]){carregando[col].de_novo=true;return}
  carregando[col]={};
  try{do{carregando[col].de_novo=false;const f=forca[col];forca[col]=false;let novo;try{novo=await buscar(col)}catch(e){forca[col]=true;throw e}const j=JSON.stringify(novo);cache[col]=novo;if(!f&&visto[col]===j)continue;visto[col]=j;
    ouvintes[col].forEach(o=>{try{o.ok(snap(cache[col]))}catch(e){console.error(e)}})}while(carregando[col].de_novo)}
  catch(e){ouvintes[col].forEach(o=>{try{o.erro&&o.erro(e)}catch{}})}
  finally{delete carregando[col]}
}
const tempo={};function logo(col,f){if(f===true)forca[col]=true;clearTimeout(tempo[col]);tempo[col]=setTimeout(()=>recarregar(col),150)}
function ouvirMudancas(){
  try{sb.channel('docs-'+PX.clinica).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'clinica_id=eq.'+PX.clinica},p=>{const c=(p.new&&p.new.col)||(p.old&&p.old.col);if(c)logo(c);else Object.keys(ouvintes).forEach(c=>logo(c))}).subscribe()}catch(e){console.error(e)}
  let dia=new Date().toDateString();const todos=()=>{const d=new Date().toDateString(),virou=d!==dia;dia=d;Object.keys(ouvintes).forEach(c=>logo(c,virou))};
  addEventListener('focus',todos);
  setInterval(()=>{if(document.visibilityState==='visible')todos()},60000);
}
function caminho(p){const i=String(p).indexOf('/');if(i<1)throw new Error('caminho inválido');return [p.slice(0,i),p.slice(i+1)]}
const db={
  collection(col){return{
    onSnapshot(ok,erro){const o={ok,erro};(ouvintes[col]=ouvintes[col]||new Set()).add(o);
      if(cache[col])setTimeout(()=>ok(snap(cache[col])),0);recarregar(col);return()=>ouvintes[col].delete(o)},
    async get(){return snap(await buscar(col))},
    doc(id){return db.doc(col+'/'+id)}
  }},
  doc(p){const [col,id]=caminho(p);return{
    id,
    async get(){if(PX.papel==='enf'&&(SO_MED.includes(col)||SO_MED_DOC.includes(p)))return{id,exists:false,data:()=>undefined};const {data,error}=await sb.from('docs').select('data').eq('clinica_id',PX.clinica).eq('col',col).eq('id',id).maybeSingle();if(error)throw error;return{id,exists:!!data,data:()=>data?JSON.parse(JSON.stringify(data.data)):undefined}},
    async set(d,op){let dado=JSON.parse(JSON.stringify(d??{}));
      if(col==='planos'&&PX.papel==='enf'){const {error}=await sb.rpc('px_marcar_enf',{pid:id,feitas:dado.feitas||{}});if(error)throw error;logo(col,true);return}
      if(op&&op.merge){const at=await this.get();if(at.exists)dado={...at.data(),...dado}}
      const {error}=await sb.from('docs').upsert({clinica_id:PX.clinica,col,id,data:dado,atualizado:new Date().toISOString()},{onConflict:'clinica_id,col,id'});if(error)throw error;logo(col,true)},
    async update(d){const at=await this.get();if(!at.exists)throw new Error('não existe');return this.set({...at.data(),...d})},
    async delete(){const {error}=await sb.from('docs').delete().eq('clinica_id',PX.clinica).eq('col',col).eq('id',id);if(error)throw error;logo(col,true)}
  }}
};

/* ---------- arquivos ---------- */
const assets={
  async upload(f){const id=PX.clinica+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    const {error}=await sb.storage.from('arquivos').upload(id,f,{contentType:f.type||'application/octet-stream',upsert:false});if(error)throw new Error('Não consegui enviar o arquivo');
    return{id,url:'/_blob/'+id,contentType:f.type,sizeBytes:f.size}},
  async delete(id){await sb.storage.from('arquivos').remove([id])}
};
const assetsEnf={...assets,async upload(f){const id=PX.clinica+'/exames/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    const {error}=await sb.storage.from('arquivos').upload(id,f,{contentType:f.type||'application/octet-stream',upsert:false});if(error)throw new Error('Não consegui enviar o arquivo');
    return{id,url:'/_blob/'+id,contentType:f.type,sizeBytes:f.size}}};
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('a[href^="/_blob/"]');if(!a)return;e.preventDefault();
  const id=decodeURIComponent(a.getAttribute('href').slice(7)),w=window.open('','_blank');
  const {data,error}=await sb.storage.from('arquivos').createSignedUrl(id,300);
  if(error||!data){if(w)w.close();alert('Não consegui abrir o arquivo.');return}
  if(w)w.location=data.signedUrl;else location.href=data.signedUrl},true);

/* ---------- downloads ---------- */
/* no celular, além de baixar, o PDF pronto fica numa folha embaixo com Mandar, Abrir e Baixar: navegador de dentro de aplicativo costuma não mostrar o download */
const noCelular=()=>innerWidth<=900&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches);
const dentroDeApp=()=>{const u=navigator.userAgent;return /iPhone|iPad|iPod/.test(u)?!navigator.standalone&&!/Version\/|CriOS|FxiOS|EdgiOS|OPT\//.test(u):/; wv\)/.test(u)};
function baixaBlob(b,nome){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
let folhaUrl='';
function folhaPronta(b,nome){let d=document.getElementById('pxPronto');if(d)d.remove();if(folhaUrl)URL.revokeObjectURL(folhaUrl);folhaUrl=URL.createObjectURL(b);
  let f=null;try{f=new File([b],nome,{type:b.type||'application/pdf'});if(!(navigator.canShare&&navigator.canShare({files:[f]})))f=null}catch(e){f=null}
  window.pxUltimoPdf=f?{f,nome,t:Date.now()}:null;
  d=document.createElement('div');d.id='pxPronto';d.setAttribute('role','status');
  d.innerHTML=`<b>Seu PDF está pronto</b><p>${h(nome)}</p><div>${f?'<button type="button" class="pri" data-p="manda">Mandar ou Guardar</button>':''}<a class="pxPrA" target="_blank" rel="noopener" href="${folhaUrl}">Abrir PDF</a><button type="button" data-p="baixa">Baixar</button><button type="button" data-p="fecha">Fechar</button></div>`;
  d.addEventListener('click',async e=>{const k=e.target.dataset&&e.target.dataset.p;if(k==='fecha')d.remove();else if(k==='baixa')baixaBlob(b,nome);else if(k==='manda'){try{await navigator.share({files:[f],title:nome})}catch(x){}}});
  document.body.appendChild(d)}
const cssPr=document.createElement('style');cssPr.textContent='#pxPronto{position:fixed;left:0;right:0;bottom:0;z-index:9500;background:var(--card,#fffdf8);color:var(--ink,#4a3322);border-top:2px solid var(--gold,#a8823a);border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(60,40,20,.2);font:15px/1.4 Montserrat,system-ui,sans-serif}#pxPronto p{margin:4px 0 12px;font-size:13px;overflow-wrap:anywhere}#pxPronto div{display:flex;flex-wrap:wrap;gap:8px}#pxPronto button,#pxPronto .pxPrA{flex:1 1 40%;min-height:46px;display:flex;align-items:center;justify-content:center;border:1px solid var(--gold,#a8823a);border-radius:999px;background:transparent;color:inherit;font:600 14px Montserrat,sans-serif;text-decoration:none;box-sizing:border-box}#pxPronto .pri{flex-basis:100%;background:var(--gold,#a8823a);color:#fff}@media print{#pxPronto{display:none}}';document.head.appendChild(cssPr);
const downloads={async save({filename,data}){if(noCelular()){const b=data instanceof Blob?data:new Blob([data]);if(/\.pdf$/i.test(filename||'')){folhaPronta(b,filename);if(dentroDeApp())return}}
  const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename||'arquivo';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}};

/* ---------- ditado (navegador) ---------- */
function ditado(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;
  let r=null;const cb={p:[],f:[],s:[]};const em=(k,v)=>cb[k].forEach(f=>{try{f(v)}catch{}});
  return{onPartial(f){cb.p.push(f)},onFinal(f){cb.f.push(f)},onState(f){cb.s.push(f)},
    start(){return new Promise((ok,no)=>{try{r=new R();r.lang='pt-BR';r.continuous=true;r.interimResults=true;
      r.onstart=()=>{em('s',{state:'listening'});ok()};
      r.onresult=ev=>{let parc='';for(let i=ev.resultIndex;i<ev.results.length;i++){const t=ev.results[i][0].transcript;if(ev.results[i].isFinal)em('f',{text:t});else parc+=t}if(parc)em('p',{text:parc})};
      r.onerror=ev=>{em('s',{state:'idle'});no({code:/not-allowed|service-not-allowed/.test(ev.error)?'not_granted':ev.error})};
      r.onend=()=>em('s',{state:'idle'});r.start()}catch(e){no(e)}})},
    stop(){try{r&&r.stop()}catch{}return Promise.resolve()}}}

/* ---------- ponte com a página ---------- */
window.pxr={async use(nome){
  if(!sb)return null;await prontoP;
  if(nome==='db')return db;
  if(nome==='user')return{isOwner:async()=>PX.dono,canEdit:async()=>PX.papel==='med'||PX.papel==='enf'};
  if(nome==='downloads')return downloads;
  if(nome==='assets'){if(PX.papel==='med')return assets;if(PX.papel!=='enf')return null;
    /* a enfermagem só anexa arquivo depois que o banco libera a pasta de exames do consultório (px_exames_enf) */
    try{const {data}=await sb.rpc('px_exames_enf');return data===true?assetsEnf:null}catch(e){return null}}
  if(nome==='dictation')return ditado();
  return null}};


/* ---------- Assinatura Asaas (Pix QR Code e Cartão de Crédito — sem boleto) ---------- */
/* Tabela oficial 30/12/2026: valor por mês em cada plano */
const PRECO_PRESCRIA={monthly:{start:499,elite:799},annual:{start:449,elite:749}};
/* valor que o servidor informou para a cobrança gerada (quando informa) */
function valorCobranca(o){
  if(!o)return null;
  for(const k of['amount_cents','price_cents','value_cents'])if(Number(o[k])>0)return Number(o[k])/100;
  for(const k of['value','amount','valor','price'])if(Number(o[k])>0)return Number(o[k]);
  return null;
}
async function criarCheckoutPrescria({plan_code, billing_cycle, billing_type, cpf_cnpj, name}){
  const {data:{session}}=await sb.auth.getSession();
  const token=session&&session.access_token;
  if(!token)throw new Error('Entre com seu login e senha para contratar.');
  const bt=String(billing_type||'PIX').toUpperCase();
  if(bt==='BOLETO')throw new Error('Boleto bancário não é aceito. Escolha Pix ou Cartão de Crédito.');
  const res=await fetch(CFG.url.replace(/\/+$/,'')+'/functions/v1/asaas-create-checkout',{
    method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'apikey':CFG.key},
    body:JSON.stringify({product_code:'prescria',plan_code:plan_code==='elite'?'elite':'start',billing_cycle:billing_cycle==='annual'?'annual':'monthly',billing_type:bt==='CREDIT_CARD'?'CREDIT_CARD':'PIX',cpf_cnpj,name})
  });
  const out=await res.json().catch(()=>({}));
  if(!res.ok||!out.ok)throw new Error(out.error||out.message||'Não foi possível gerar a cobrança.');
  return out;
}
PX.checkout=criarCheckoutPrescria;PX.precos=PRECO_PRESCRIA;PX.valorCobranca=valorCobranca;PX.totalAno=pl=>'Total do ano: '+(PRECO_PRESCRIA.annual[pl]*12).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' (12 x R$ '+PRECO_PRESCRIA.annual[pl]+')';
function montarCheckoutPrescria(el){
  if(!el)return;
  el.innerHTML=`<div style="text-align:left;margin:12px 0;padding:14px;border-radius:12px;background:rgba(214,178,110,.10)">
    <p style="margin:0 0 8px;font-weight:600">Escolha o plano e pague por Pix ou cartão de crédito</p>
    <form class="pxChkF">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <label style="display:flex;gap:6px;align-items:center;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="ciclo" value="monthly" checked><span><strong>Mensal</strong></span></label>
        <label style="display:flex;gap:6px;align-items:center;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="ciclo" value="annual"><span><strong>Anual</strong></span></label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <label style="display:flex;gap:6px;align-items:flex-start;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="plano" value="start" checked><span><strong>Start</strong><br><small class="pxVl" data-pl="start"></small></span></label>
        <label style="display:flex;gap:6px;align-items:flex-start;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="plano" value="elite"><span><strong>Elite</strong><br><small class="pxVl" data-pl="elite"></small></span></label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <label style="display:flex;gap:6px;align-items:center;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="forma" value="PIX" checked><span><strong>Pix</strong> (QR Code)</span></label>
        <label style="display:flex;gap:6px;align-items:center;padding:8px;border-radius:8px;background:rgba(255,255,255,.06);cursor:pointer"><input type="radio" name="forma" value="CREDIT_CARD"><span><strong>Cartão de crédito</strong></span></label>
      </div>
      <input name="nome" type="text" required placeholder="Nome completo ou razão social" value="${h(PX.nome||'')}" style="width:100%;box-sizing:border-box;margin-bottom:6px">
      <input name="cpf" type="text" inputmode="numeric" required placeholder="CPF ou CNPJ (somente números)" style="width:100%;box-sizing:border-box;margin-bottom:8px">
      <p class="pxErr" style="color:#c0392b;margin:4px 0;font-size:13px"></p>
      <button class="pri pxChkB" type="submit" style="width:100%">Gerar pagamento</button>
      <p class="nt" style="margin:6px 0 0;font-size:12px">Pagamento via Pix ou cartão de crédito. Sem boleto. O acesso é liberado automaticamente neste mesmo login após a confirmação.</p>
    </form>
    <div class="pxChkR" style="margin-top:10px"></div>
  </div>`;
  const f=el.querySelector('.pxChkF'),err=el.querySelector('.pxErr'),btn=el.querySelector('.pxChkB'),res=el.querySelector('.pxChkR');
  const verCiclo=()=>{const c=new FormData(f).get('ciclo')==='annual'?'annual':'monthly';f.querySelectorAll('.pxVl').forEach(x=>{x.textContent='R$ '+PRECO_PRESCRIA[c][x.dataset.pl]+' por mês no plano '+(c==='annual'?'anual. '+PX.totalAno(x.dataset.pl):'mensal')});return c};
  f.querySelectorAll('input[name=ciclo]').forEach(i=>i.onchange=()=>{verCiclo();res.innerHTML=''});verCiclo();
  f.onsubmit=async ev=>{
    ev.preventDefault();err.textContent='';res.innerHTML='';
    const fd=new FormData(f),ciclo=verCiclo(),plano=String(fd.get('plano')||'start'),forma=String(fd.get('forma')||'PIX'),nome=String(fd.get('nome')||'').trim(),cpf=String(fd.get('cpf')||'').replace(/\D/g,'');
    if(cpf.length!==11&&cpf.length!==14){err.textContent='Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.';return}
    btn.disabled=true;btn.textContent='Gerando cobrança…';
    try{
      const out=await criarCheckoutPrescria({plan_code:plano,billing_cycle:ciclo,billing_type:forma,cpf_cnpj:cpf,name:nome});
      const vl=valorCobranca(out);let html=`<p style="margin:0 0 8px;font-weight:600">Mut PrescrIA ${plano==='elite'?'Elite':'Start'}, plano ${ciclo==='annual'?'anual':'mensal'}: R$ ${PRECO_PRESCRIA[ciclo][plano]} por mês${ciclo==='annual'?'. '+PX.totalAno(plano):''}${vl?`<br>Valor desta cobrança: ${h(vl.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))}`:''}</p>`;
      if(out.pix_qr_code&&out.pix_qr_code.encodedImage){
        html+='<div style="text-align:center;padding:10px;border-radius:10px;background:#fff;color:#111"><p style="margin:0 0 6px;font-weight:600">Escaneie o QR Code Pix</p><img src="data:image/png;base64,'+h(out.pix_qr_code.encodedImage)+'" alt="QR Code Pix" style="max-width:210px;width:100%;height:auto;display:block;margin:0 auto 8px">'+(out.pix_qr_code.payload?'<textarea readonly rows="3" style="width:100%;font-size:11px;box-sizing:border-box">'+h(out.pix_qr_code.payload)+'</textarea><button type="button" class="pri pxCpPix" style="width:100%;margin-top:6px">Copiar código Pix</button>':'')+'</div>';
      }
      if(out.checkout_url){
        html+='<a class="pri" href="'+h(out.checkout_url)+'" target="_blank" rel="noopener" style="display:block;text-align:center;padding:10px 14px;margin-top:8px;text-decoration:none;border-radius:8px">'+(forma==='CREDIT_CARD'?'Pagar com cartão de crédito':'Abrir página de pagamento')+'</a>';
      }
      html+='<button type="button" class="pxRec" style="width:100%;margin-top:8px">Já paguei — atualizar meu acesso</button>';
      res.innerHTML=html;
      const cp=res.querySelector('.pxCpPix');
      if(cp&&out.pix_qr_code&&out.pix_qr_code.payload)cp.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(out.pix_qr_code.payload);cp.textContent='Código Pix copiado!'};
      const rc=res.querySelector('.pxRec');if(rc)rc.onclick=()=>location.reload();
    }catch(e){err.textContent=e&&e.message?e.message:'Não foi possível gerar a cobrança.'}
    finally{btn.disabled=false;btn.textContent='Gerar pagamento'}
  };
}

/* ---------- conta, equipe e dados ---------- */
function botaoConta(){if(document.getElementById('pxConta'))return;const b=document.createElement('button');b.id='pxConta';b.type='button';b.textContent='Minha Conta';b.onclick=abrirConta;document.body.appendChild(b)}
function dlg(html){let d=document.getElementById('pxDlg');if(!d){d=document.createElement('dialog');d.id='pxDlg';d.className='pxd';document.body.appendChild(d)}d.innerHTML=html;if(!d.open)d.showModal();return d}
async function abrirConta(){
  const d=dlg(`<h3>Minha Conta</h3><p>${h(PX.nome||PX.email)}<br><small class="nt">${h(PX.email)} · ${h((PX.papel==='med'&&window.pxTrat)?window.pxTrat():(NOMEPAPEL[PX.papel]||''))}</small>${PX.status&&PX.status.ate?`<br><small class="nt">Acesso de teste até ${h(fmtD(PX.status.ate))}</small>`:''}</p>${!(PX.status&&PX.status.admin)?`<h4>Assinatura Mut PrescrIA</h4><div id="pxContaChk"></div>`:''}
  ${PX.status&&PX.status.admin?`<h4>Acessos de Teste</h4><p class="nt">Qualquer pessoa pode criar acesso com 5 dias grátis (com login e senha). Use esta lista apenas se quiser definir um prazo personalizado antes do primeiro acesso.</p>
  <form id="pxLib"><input id="pxLbE" type="email" placeholder="E-mail" required><input id="pxLbN" placeholder="Nome"><select id="pxLbD"><option value="3">3 dias</option><option value="5" selected>5 dias</option><option value="7">7 dias</option><option value="10">10 dias</option><option value="15">15 dias</option><option value="30">30 dias</option><option value="">Sem prazo</option></select><label class="pxAc"><input type="checkbox" id="pxLbDemo" checked> Com pacientes fictícios</label><button class="pri" type="submit">Liberar Acesso</button></form><ul id="pxTst"><li>Carregando…</li></ul>
  <h4>Área de Cortesia</h4><p class="nt">Libere acesso de cortesia, sem custo, para quem você escolher (por exemplo, alunos da Escola de Ultrassom), pelo tempo que quiser: dias, semanas, meses ou 1 ano. Vale pelo e-mail, mesmo que a pessoa só crie o acesso depois, e passa por cima do prazo de teste. Você pode estender ou revogar quando quiser.</p>
  <form id="pxCort"><textarea id="pxCtE" rows="2" placeholder="E-mail da pessoa (ou vários e-mails, um por linha ou separados por vírgula)" required autocomplete="off" autocapitalize="none" spellcheck="false" style="width:100%;box-sizing:border-box;resize:vertical"></textarea><p class="nt" id="pxCtN"></p>
  <div class="pxCp" role="group" aria-label="Atalhos de duração"><button type="button" data-cp="7|dias">7 dias</button><button type="button" data-cp="15|dias">15 dias</button><button type="button" data-cp="1|meses">1 mês</button><button type="button" data-cp="3|meses">3 meses</button><button type="button" data-cp="365|dias">1 ano (365 dias)</button></div>
  <div class="pxCd"><label>Quantidade<input id="pxCtQ" type="number" inputmode="numeric" min="1" step="1" value="1" required></label><label>Unidade<select id="pxCtU"><option value="dias">dias</option><option value="semanas">semanas</option><option value="meses" selected>meses</option></select></label></div>
  <p class="nt" id="pxCtP"></p><input id="pxCtO" maxlength="120" placeholder="Observação (opcional). Ex.: Escola de Ultrassom">
  <button class="pri" type="submit">Liberar cortesia</button><p class="nt" id="pxCtM" role="status"></p></form><ul id="pxCtL"><li>Carregando…</li></ul>
  <h4>Adicional Região Íntima (R$ 29,90)</h4><p class="nt">Libere ou bloqueie o adicional dos 2 mapas de Região Íntima (Masculina e Feminina), cobrado à parte por R$ 29,90 pelas duas imagens, pelo e-mail do consultório. Vale para toda a equipe daquele consultório.</p>
  <form id="pxAdmRi"><input id="pxRiE" type="email" placeholder="E-mail do consultório" required autocomplete="off" autocapitalize="none"><button class="pri" type="submit">Liberar adicional</button><button type="button" id="pxRiBl">Bloquear adicional</button><p class="nt" id="pxRiM" role="status"></p></form><ul id="pxRiL"><li>Carregando…</li></ul>`:''}
  ${PX.dono?`<h4>Equipe e Acessos</h4><ul id="pxMem"><li>Carregando…</li></ul>
  <h4>Convidar</h4><p class="nt">A pessoa entra no site, toca em Criar Acesso e usa este mesmo e-mail.</p>
  <form id="pxConv"><input id="pxCvE" type="email" placeholder="E-mail" required><input id="pxCvN" placeholder="Nome"><select id="pxCvP"><option value="enf">Enfermagem</option><option value="rec">Recepção</option></select><button class="pri" type="submit">Convidar</button></form>
  <h4>Cidade nas Receitas</h4><form id="pxCid"><input id="pxCidV" placeholder="Ex.: Manaus, AM"><button type="submit">Salvar Cidade</button></form>
  <h4>Backup</h4><p class="nt">Baixa um arquivo .zip com tudo do seu consultório: planilhas com pacientes, agenda, prescrições, planos e financeiro, os arquivos enviados e uma cópia completa. Guarde no Google Drive. Para voltar tudo, use Trazer Dados e escolha esse .zip.</p><button type="button" class="pri" id="pxBkp">Baixar Backup</button><p class="nt" id="pxBkpM" role="status"></p>
  <h4>Trazer Dados</h4><p class="nt">Arquivo de backup do Mut PrescrIA (.zip ou .json). Entra só no seu consultório.</p><input type="file" id="pxImp" accept=".zip,.json,application/zip,application/json"><p class="nt" id="pxImpM" role="status"></p>`:''}
  <div style="margin-top:14px"><button type="button" id="pxSair">Sair</button><button type="button" id="pxFechar">Fechar</button></div>`);
  d.querySelector('#pxSair').onclick=sair;d.querySelector('#pxFechar').onclick=()=>d.close();const chkEl=d.querySelector('#pxContaChk');if(chkEl)montarCheckoutPrescria(chkEl);
  if(PX.status&&PX.status.admin){desenharTestes();d.querySelector('#pxLib').onsubmit=async e=>{e.preventDefault();const email=d.querySelector('#pxLbE').value.trim().toLowerCase(),dv=d.querySelector('#pxLbD').value;
    const {error}=await sb.from('liberados').upsert({email,nome:d.querySelector('#pxLbN').value.trim()||null,dias:dv?Number(dv):null,demo:d.querySelector('#pxLbDemo').checked},{onConflict:'email'});
    if(error){alert('Não consegui liberar.');return}e.target.reset();d.querySelector('#pxLbD').value='5';d.querySelector('#pxLbDemo').checked=true;desenharTestes()};ligarCortesia(d);ligarAddonRi(d)}
  if(!PX.dono)return;
  desenharEquipe();
  try{const mc=await db.doc('config/marca').get();d.querySelector('#pxCidV').value=(mc.exists&&mc.data().cidade)||''}catch{}
  d.querySelector('#pxConv').onsubmit=async e=>{e.preventDefault();const email=d.querySelector('#pxCvE').value.trim().toLowerCase();
    const {error}=await sb.from('convites').insert({email,nome:d.querySelector('#pxCvN').value.trim()||null,papel:d.querySelector('#pxCvP').value,clinica_id:PX.clinica});
    if(error){alert(/duplicate/i.test(error.message)?'Este e-mail já tem convite.':'Não consegui convidar.');return}e.target.reset();desenharEquipe()};
  d.querySelector('#pxCid').onsubmit=async e=>{e.preventDefault();try{await db.doc('config/marca').set({cidade:d.querySelector('#pxCidV').value.trim()},{merge:true});location.reload()}catch{alert('Não consegui salvar.')}};
  d.querySelector('#pxImp').onchange=importar;
  d.querySelector('#pxBkp').onclick=backup;
}
async function desenharTestes(){const ul=document.getElementById('pxTst');if(!ul)return;
  const [{data:lb},{data:ts}]=await Promise.all([sb.from('liberados').select('email,nome,dias,demo'),sb.rpc('px_testadores')]);
  const agora=Date.now();
  ul.innerHTML=(lb||[]).map(l=>`<li><span>${h(l.nome||l.email)}<small>${h(l.email)} · ${l.dias?l.dias+' dias':'sem prazo'} · ainda não criou o acesso</small></span><button type="button" data-lbc="${h(l.email)}">Cancelar</button></li>`).join('')
   +(ts||[]).map(t=>{const fim=t.ate&&new Date(t.ate).getTime()<=agora;return `<li><span>${h(t.nome||t.email)}<small>${h(t.email)} · ${t.ate?(fim?'encerrado em ':'até ')+h(fmtD(t.ate)):'sem prazo'}${t.demo?' · demonstração':''}</small></span><span><button type="button" data-mais="${h(t.clinica)}">+5 Dias</button>${fim?'':`<button type="button" data-fim="${h(t.clinica)}">Encerrar</button>`}</span></li>`}).join('')
   ||'<li><small class="nt">Ninguém liberado ainda.</small></li>';
  ul.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.mais){await sb.rpc('px_prazo',{cl:b.dataset.mais,dias:5});desenharTestes();return}
    if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Confirmar';return}
    if(b.dataset.lbc)await sb.from('liberados').delete().eq('email',b.dataset.lbc);
    if(b.dataset.fim)await sb.rpc('px_prazo',{cl:b.dataset.fim,dias:0});desenharTestes()};
}
/* ---------- Área de Cortesia (só a administradora do Mut PrescrIA) ---------- */
function ligarCortesia(d){
  const f=d.querySelector('#pxCort');if(!f)return;
  const q=d.querySelector('#pxCtQ'),u=d.querySelector('#pxCtU'),pv=d.querySelector('#pxCtP');
  const limite=()=>u.value==='meses'?120:u.value==='semanas'?521:3650;
  const previa=()=>{const n=parseInt(q.value,10);d.querySelectorAll('[data-cp]').forEach(b=>b.classList.toggle('on',b.dataset.cp===n+'|'+u.value));
    if(!n||n<1){pv.textContent='';return}const fim=new Date();if(u.value==='meses')fim.setMonth(fim.getMonth()+n);else fim.setDate(fim.getDate()+n*(u.value==='semanas'?7:1));
    pv.textContent='Se liberar agora, vale até '+fmtD(fim.toISOString())+'.'};
  d.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{const [n,un]=b.dataset.cp.split('|');q.value=n;u.value=un;previa()});
  q.oninput=previa;u.onchange=previa;previa();
  const campo=d.querySelector('#pxCtE'),cnt=d.querySelector('#pxCtN'),RXE=/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;
  const separar=()=>{const vistos=new Set(),ok=[],ruins=[];
    String(campo.value||'').split(/[\s,;]+/).map(x=>x.trim().toLowerCase().replace(/^[<"'(]+|[>"').]+$/g,'')).filter(Boolean)
      .forEach(x=>{if(vistos.has(x))return;vistos.add(x);(RXE.test(x)?ok:ruins).push(x)});
    return {ok,ruins}};
  const contar=()=>{const {ok,ruins}=separar();cnt.textContent=ok.length>1?ok.length+' e-mails reconhecidos'+(ruins.length?' · '+ruins.length+' inválido(s): '+ruins.join(', '):''):(ruins.length&&campo.value.trim()?'Confira: '+ruins.join(', '):'');};
  campo.oninput=contar;
  const dur=(n,un)=>n+' '+(n===1?({dias:'dia',semanas:'semana',meses:'mês'}[un]||un):un);
  f.onsubmit=async e=>{e.preventDefault();const m=d.querySelector('#pxCtM'),n=parseInt(q.value,10),{ok,ruins}=separar();
    if(!ok.length){m.textContent=ruins.length?'Nenhum e-mail válido. Confira: '+ruins.join(', '):'Informe um e-mail válido.';return}
    if(ruins.length){m.textContent='Corrija ou apague os e-mails inválidos antes de liberar: '+ruins.join(', ');return}
    if(!n||n<1||n>limite()){m.textContent='Informe de 1 a '+limite()+' '+u.value+'.';return}
    const obs=d.querySelector('#pxCtO').value.trim()||null,btn=f.querySelector('button[type=submit]');if(btn)btn.disabled=true;
    const feitos=[],falhas=[];let ultimo=null;
    for(let i=0;i<ok.length;i++){if(ok.length>1)m.textContent='Liberando '+(i+1)+' de '+ok.length+'…';
      const {data,error}=await sb.rpc('px_cortesia_liberar',{p_email:ok[i],p_qtd:n,p_unidade:u.value,p_obs:obs});
      if(error)falhas.push(ok[i]+' ('+error.message+')');else{feitos.push(ok[i]);ultimo=data}}
    if(btn)btn.disabled=false;
    if(ok.length===1&&feitos.length===1)m.textContent='Cortesia liberada para '+feitos[0]+' até '+fmtD(ultimo)+'.';
    else m.textContent=feitos.length+' '+(feitos.length===1?'cortesia liberada':'cortesias liberadas')+' por '+dur(n,u.value)+(ultimo?' (até '+fmtD(ultimo)+')':'')+'.'+(falhas.length?' Não consegui liberar: '+falhas.join('; '):'');
    if(falhas.length)campo.value=falhas.map(x=>x.split(' ')[0]).join('\n');else{campo.value='';d.querySelector('#pxCtO').value=''}
    contar();desenharCortesias()};
  desenharCortesias();
}
/* ---------- Adicional Região Íntima (só a administradora do Mut PrescrIA) ---------- */
function ligarAddonRi(d){
  const f=d.querySelector('#pxAdmRi');if(!f)return;const m=d.querySelector('#pxRiM'),inp=d.querySelector('#pxRiE');
  const definir=async liberar=>{const email=inp.value.trim().toLowerCase();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){m.textContent='Informe um e-mail válido.';return}
    const {error}=await sb.rpc('px_addon_regiao_intima_definir',{p_email:email,p_liberado:liberar});
    if(error){m.textContent='Não consegui '+(liberar?'liberar':'bloquear')+': '+error.message;return}
    m.textContent='Adicional Região Íntima '+(liberar?'liberado':'bloqueado')+' para '+email+'.';inp.value='';desenharAddonRi()};
  f.onsubmit=e=>{e.preventDefault();definir(true)};
  d.querySelector('#pxRiBl').onclick=()=>definir(false);
  desenharAddonRi();
}
async function desenharAddonRi(){const ul=document.getElementById('pxRiL');if(!ul)return;
  const {data:as,error}=await sb.rpc('px_addons_listar');
  if(error){ul.innerHTML='<li><small class="nt">Não consegui carregar os adicionais.</small></li>';return}
  ul.innerHTML=(as||[]).map(a=>'<li class="pxCli"><span style="min-width:0;word-break:break-all">'+h(a.email)+'<small>'+(a.addon_regiao_intima?'<span class="pxCs on">Liberado</span>'+(a.liberado_em?' desde '+h(fmtD(a.liberado_em)):''):'<span class="pxCs off">Bloqueado</span>')+(a.tem_conta?'':' · ainda não criou o acesso')+'</small></span><span>'+(a.addon_regiao_intima?'<button type="button" data-rib="'+h(a.email)+'">Bloquear</button>':'<button type="button" data-ril="'+h(a.email)+'">Liberar</button>')+'</span></li>').join('')
    ||'<li><small class="nt">Nenhum adicional liberado ainda.</small></li>';
  ul.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const lib=!!b.dataset.ril,email=b.dataset.ril||b.dataset.rib;if(!email)return;
    if(!lib&&b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Confirmar';return}
    b.disabled=true;const {error}=await sb.rpc('px_addon_regiao_intima_definir',{p_email:email,p_liberado:lib});if(error)alert('Não consegui alterar o adicional.');desenharAddonRi()};
}
async function desenharCortesias(){const ul=document.getElementById('pxCtL');if(!ul)return;
  const {data:cs,error}=await sb.rpc('px_cortesias_listar');
  if(error){ul.innerHTML='<li><small class="nt">Não consegui carregar as cortesias.</small></li>';return}
  const agora=Date.now();
  ul.innerHTML=(cs||[]).map(c=>{const fim=new Date(c.expira_em).getTime(),rev=!!c.revogada_em,ativa=!rev&&fim>agora,dias=Math.max(0,Math.ceil((fim-agora)/86400000));
    const sit=rev?'<span class="pxCs off">Revogada</span>':ativa?'<span class="pxCs on">Ativa · '+dias+' '+(dias===1?'dia restante':'dias restantes')+'</span>':'<span class="pxCs off">Expirada</span>';
    return '<li class="pxCli"><span style="min-width:0;word-break:break-all">'+h(c.email)+'<small>'+(c.observacao?h(c.observacao)+' · ':'')+(rev?'terminava em ':ativa?'vale até ':'expirou em ')+h(fmtD(c.expira_em))+(c.tem_conta?'':' · ainda não criou o acesso')+'</small><small>'+sit+'</small></span><span><button type="button" data-ctm="'+h(c.email)+'">+30 dias</button>'+(ativa?'<button type="button" data-ctr="'+h(c.email)+'">Revogar</button>':'')+'</span></li>'}).join('')
    ||'<li><small class="nt">Nenhuma cortesia liberada ainda.</small></li>';
  ul.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.ctm){b.disabled=true;const {error}=await sb.rpc('px_cortesia_estender',{p_email:b.dataset.ctm,p_qtd:30,p_unidade:'dias'});if(error)alert('Não consegui estender.');desenharCortesias()}
    if(b.dataset.ctr){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Confirmar';return}const {error}=await sb.rpc('px_cortesia_revogar',{p_email:b.dataset.ctr});if(error)alert('Não consegui revogar.');desenharCortesias()}};
}
async function desenharEquipe(){const ul=document.getElementById('pxMem');if(!ul)return;
  const [{data:ms},{data:cv}]=await Promise.all([sb.from('membros').select('user_id,email,nome,papel').eq('clinica_id',PX.clinica),sb.from('convites').select('email,nome,papel').eq('clinica_id',PX.clinica)]);
  const me=(await sb.auth.getUser()).data.user?.id;
  ul.innerHTML=(ms||[]).map(m=>`<li><span>${h(m.nome||m.email)}<small>${h(m.email)} · ${h(NOMEPAPEL[m.papel])}</small></span>${m.user_id===me?'':`<button type="button" data-tira="${h(m.user_id)}">Tirar Acesso</button>`}</li>`).join('')+(cv||[]).map(c=>`<li><span>${h(c.nome||c.email)}<small>${h(c.email)} · ${h(NOMEPAPEL[c.papel])} · convite ainda não usado</small></span><button type="button" data-canc="${h(c.email)}">Cancelar</button></li>`).join('');
  ul.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Confirmar';return}
    if(b.dataset.tira)await sb.from('membros').delete().eq('user_id',b.dataset.tira);
    if(b.dataset.canc)await sb.from('convites').delete().eq('email',b.dataset.canc);desenharEquipe()};
}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipar(arqs){const enc=new TextEncoder(),partes=[],cen=[];let off=0;const d=new Date(),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  for(const f of arqs){const nome=enc.encode(f.nome),dad=f.dados instanceof Uint8Array?f.dados:enc.encode(f.dados),crc=crc32(dad);
    const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(10,tm,true);lh.setUint16(12,dt,true);lh.setUint32(14,crc,true);lh.setUint32(18,dad.length,true);lh.setUint32(22,dad.length,true);lh.setUint16(26,nome.length,true);
    const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(12,tm,true);ch.setUint16(14,dt,true);ch.setUint32(16,crc,true);ch.setUint32(20,dad.length,true);ch.setUint32(24,dad.length,true);ch.setUint16(28,nome.length,true);ch.setUint32(42,off,true);
    partes.push(new Uint8Array(lh.buffer),nome,dad);cen.push(new Uint8Array(ch.buffer),nome);off+=30+nome.length+dad.length}
  const tam=cen.reduce((t,x)=>t+x.length,0),fim=new DataView(new ArrayBuffer(22));fim.setUint32(0,0x06054b50,true);fim.setUint16(8,arqs.length,true);fim.setUint16(10,arqs.length,true);fim.setUint32(12,tam,true);fim.setUint32(16,off,true);
  return new Blob([...partes,...cen,new Uint8Array(fim.buffer)],{type:'application/zip'})}
function deszipar(buf){const v=new DataView(buf),u=new Uint8Array(buf),dec=new TextDecoder(),out={};let i=0;
  while(i+30<=u.length&&v.getUint32(i,true)===0x04034b50){const met=v.getUint16(i+8,true),tc=v.getUint32(i+18,true),nl=v.getUint16(i+26,true),xl=v.getUint16(i+28,true),nome=dec.decode(u.subarray(i+30,i+30+nl)),ini=i+30+nl+xl;
    if(met===0)out[nome]=u.subarray(ini,ini+tc);i=ini+tc}
  return out}
function celula(x){if(x==null)return '';if(typeof x==='object')x=JSON.stringify(x);x=String(x);if(/^[=+\-@]/.test(x))x="'"+x;return /[";\n\r]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x}
function planilha(itens){const cols=['id'];for(const it of itens)for(const k of Object.keys(it.data||{}))if(!cols.includes(k))cols.push(k);
  return '﻿'+[cols.join(';'),...itens.map(it=>cols.map(k=>celula(k==='id'?it.id:(it.data||{})[k])).join(';'))].join('\r\n')}
const EXT={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','text/plain':'txt'};
async function backup(){const m=document.getElementById('pxBkpM');m.textContent='Juntando tudo…';
  try{const docs=[];for(let i=0;;i+=1000){const {data,error}=await sb.from('docs').select('col,id,data').eq('clinica_id',PX.clinica).order('col').order('id').range(i,i+999);if(error)throw error;docs.push(...(data||[]));if(!data||data.length<1000)break}
    const agora=new Date(),hoje=agora.toISOString().slice(0,10);
    const arqs=[{nome:'prescria-backup.json',dados:JSON.stringify({sistema:'PrescrIA',tipo:'backup',data:agora.toISOString(),docs})}];
    const porCol={};for(const x of docs)(porCol[x.col]=porCol[x.col]||[]).push(x);
    for(const c of Object.keys(porCol).sort())arqs.push({nome:'planilhas/'+c+'.csv',dados:planilha(porCol[c])});
    let nArq=0,falhou=0;
    try{const lista=[];for(let o=0;;o+=1000){const {data,error}=await sb.storage.from('arquivos').list(PX.clinica,{limit:1000,offset:o});if(error)throw error;lista.push(...(data||[]).filter(f=>f&&f.id));if(!data||data.length<1000)break}
      for(const f of lista){m.textContent='Juntando arquivos… '+(nArq+falhou+1)+' de '+lista.length;
        const {data,error}=await sb.storage.from('arquivos').download(PX.clinica+'/'+f.name);if(error||!data){falhou++;continue}
        const ext=EXT[(f.metadata&&f.metadata.mimetype)||data.type]||'';arqs.push({nome:'arquivos/'+f.name+(ext&&!f.name.includes('.')?'.'+ext:''),dados:new Uint8Array(await data.arrayBuffer())});nArq++}}
    catch(er){falhou=-1}
    arqs.push({nome:'LEIA-ME.txt',dados:'Backup do Mut PrescrIA de '+agora.toLocaleString('pt-BR')+'\r\n\r\nplanilhas: os dados em planilhas, uma por assunto (abrem no Excel ou no Google Planilhas).\r\narquivos: exames, contratos e outros arquivos enviados.\r\nprescria-backup.json: a cópia completa. Para voltar tudo no Mut PrescrIA, use Minha Conta > Trazer Dados e escolha este .zip.\r\n'});
    const blob=zipar(arqs),nome='prescria-backup-'+hoje+'.zip';
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    m.textContent='Pronto: '+docs.length+' itens e '+nArq+' arquivos em '+nome+'. Guarde no seu Google Drive.'+(falhou?(falhou<0?' Os arquivos anexados não vieram desta vez.':' '+falhou+' arquivos não vieram.'):'')}
  catch(er){m.textContent='Não consegui fazer o backup agora. Tente de novo.'}}
async function importar(e){const f=e.target.files[0],m=document.getElementById('pxImpM');if(!f)return;
  try{let txt;const buf=f.arrayBuffer?await f.arrayBuffer():null,u8=buf?new Uint8Array(buf):null;if(!u8)txt=await f.text();else if(u8[0]===0x50&&u8[1]===0x4b){const z=deszipar(buf);if(!z['prescria-backup.json'])throw 0;txt=new TextDecoder().decode(z['prescria-backup.json'])}else txt=new TextDecoder().decode(u8);const j=JSON.parse(txt);if(!j||!Array.isArray(j.docs))throw 0;
    const linhas=j.docs.filter(x=>x&&x.col&&x.id&&typeof x.col==='string').map(x=>({clinica_id:PX.clinica,col:String(x.col),id:String(x.id),data:x.data||{},atualizado:new Date().toISOString()}));
    m.textContent='Trazendo '+linhas.length+' itens…';
    for(let i=0;i<linhas.length;i+=200){const {error}=await sb.from('docs').upsert(linhas.slice(i,i+200),{onConflict:'clinica_id,col,id'});if(error)throw error}
    m.textContent=linhas.length+' itens trazidos. Recarregando…';setTimeout(()=>location.reload(),1200)}
  catch(er){m.textContent='Não consegui ler este arquivo.'}}

/* ---------- começar ---------- */
/* ---------- tudo que é digitado fica salvo sozinho ---------- */
const RL='px-rasc-',DIA=864e5;let rasc={},rUid='',rTempo=null,rPronto=false;const base=new WeakMap(),voltou=new WeakSet();
const NAO=['password','file','checkbox','radio','button','submit','reset','hidden','range','color','image'];
function rChave(el){
  if(!el||!el.tagName||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return null;
  if(el.id==='perfil')return null;
  if(el.tagName==='INPUT'&&NAO.includes((el.type||'').toLowerCase()))return null;
  if(el.closest('#pxGate,#pxDlg,[data-nosave]'))return null;
  let p='',n=el;
  while(n&&n!==document.body){if(n.id){p='#'+n.id+p;break}const pai=n.parentElement;if(!pai)break;const cl=typeof n.className==='string'?n.className.trim():'';const irm=[...pai.children].filter(x=>x.tagName===n.tagName&&(typeof x.className==='string'?x.className.trim():'')===cl);p='>'+n.tagName.toLowerCase()+(cl?'.'+cl.split(/\s+/).join('.'):'')+(irm.length>1?':'+irm.indexOf(n):'')+p;n=pai}
  let c='';try{c=window.pxCtx?window.pxCtx(el):''}catch{}
  return c+'|'+p;
}
let selo=null,seloT=null;
function marcar(tx,erro){if(!selo){selo=document.createElement('div');selo.id='pxSalvo';selo.setAttribute('role','status');document.body.appendChild(selo)}selo.textContent=tx;selo.className=erro?'er':'';selo.style.opacity='1';clearTimeout(seloT);if(!/…$/.test(tx))seloT=setTimeout(()=>{selo.style.opacity='0'},2500)}
function gLocal(){try{localStorage.setItem(RL+rUid,JSON.stringify(rasc))}catch{}}
function agendar(){gLocal();marcar('Salvando…');clearTimeout(rTempo);rTempo=setTimeout(enviar,1200)}
async function enviar(){if(!rUid)return;try{const {error}=await sb.from('rascunhos').upsert({user_id:rUid,data:rasc,atualizado:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;marcar('✓ Salvo')}catch{marcar('✓ Salvo neste aparelho (sem internet)',true)}}
function digitou(e){const el=e.target;if(!rPronto)return;const k=rChave(el);if(!k)return;const b=base.has(el)?base.get(el):'';if(el.value===b)delete rasc[k];else rasc[k]={v:el.value,b,t:Date.now()};agendar()}
function limparEm(box){if(!box)return;const ks=[],els=[...box.querySelectorAll('input,textarea,select')];els.forEach(el=>{const k=rChave(el);if(k)ks.push(k)});setTimeout(()=>{let mudou=false;ks.forEach(k=>{if(rasc[k]){delete rasc[k];mudou=true}});els.forEach(el=>base.delete(el));if(mudou)agendar()},0)}
const BOTAO_FIM=/^\s*(salvar|atualizar|usar|imprimir|gerar|assinar|enviar|lançar|registrar|cancelar|fechar|limpar|excluir|apagar|descartar)/i;
let rPassT=null;function repassar(){clearTimeout(rPassT);rPassT=setTimeout(devolver,250)}
function devolver(){if(!rPronto||!Object.keys(rasc).length)return;let n=0;
  document.querySelectorAll('input,textarea,select').forEach(el=>{if(voltou.has(el)||el===document.activeElement)return;const k=rChave(el);const d=k&&rasc[k];if(!d||el.value!==d.b||d.v===d.b)return;
    if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===d.v))return;
    base.set(el,d.b);voltou.add(el);el.value=d.v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));n++});
  if(n)marcar('Rascunho recuperado. Confira e toque em Salvar.')}
async function rascIniciar(uid){rUid=uid;
  try{rasc=JSON.parse(localStorage.getItem(RL+uid)||'{}')||{}}catch{rasc={}}
  try{const {data}=await sb.from('rascunhos').select('data').eq('user_id',uid).maybeSingle();const r=(data&&data.data)||{};for(const k in r)if(!rasc[k]||(r[k]&&r[k].t>rasc[k].t))rasc[k]=r[k]}catch{}
  const lim=Date.now()-7*DIA;for(const k in rasc)if(!rasc[k]||!(rasc[k].t>lim))delete rasc[k];gLocal();
  document.addEventListener('focusin',e=>{const el=e.target;if(el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!base.has(el))base.set(el,el.value)},true);
  document.addEventListener('input',digitou,true);document.addEventListener('change',digitou,true);
  document.addEventListener('submit',e=>limparEm(e.target),true);
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,[data-close],[data-evosave]');if(!b||b.closest('#pxGate,#pxDlg'))return;
    if(b.dataset.close||b.dataset.evosave!==undefined||(b.type!=='submit'&&BOTAO_FIM.test(b.textContent||''))){limparEm(b.closest('form,dialog,.evoNova,section,.card')||b.parentElement)}},true);
  new MutationObserver(repassar).observe(document.body,{childList:true,subtree:true});
  const sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){const r=sm.apply(this,arguments);repassar();return r};
  rPronto=true;setTimeout(devolver,800);
}
function comecar(){
  if(!sb){gate(`<h2>Site em configuração</h2><p class="nt">Falta ligar o banco de dados.</p>`);return}
  gate('<h2>Carregando…</h2>');
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')location.reload();if(ev==='PASSWORD_RECOVERY'&&!PX_REC)telaNovaSenha()});
  if(PX_ERR){try{history.replaceState(null,'',location.pathname)}catch(x){}telaEntrar('O link venceu ou já foi usado. Peça outro em Esqueci Minha Senha.');return}
  if(PX_REC){sb.auth.getSession().then(r=>r&&r.data&&r.data.session?telaNovaSenha():telaEntrar('O link venceu ou já foi usado. Peça outro em Esqueci Minha Senha.')).catch(()=>telaEntrar('Não consegui conectar. Confira a internet.'));return}
  iniciar().catch(()=>telaEntrar('Não consegui conectar. Confira a internet.'));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',comecar);else comecar();
})();
