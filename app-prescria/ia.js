/* Mut PrescrIA · Integração IA — cada pessoa conecta a própria IA (Claude, ChatGPT ou Grok) */
(function(){
if(window.__pxIA&&window.__pxIA.__v2)return;
const BASE='https://snubjlicdlqgtxurbsxz.supabase.co/functions/v1/conector/';
const IAS=[
 {k:'claude',n:'Claude',passos:[
  'Abra o Claude no site claude.ai ou no aplicativo do computador. O plano pago é o recomendado.',
  'Vá em Configurações e depois em Conectores.',
  'Toque em Adicionar Conector Personalizado.',
  'No nome, escreva Mut PrescrIA. No endereço, cole o seu endereço gerado acima.',
  'Toque em Adicionar. Não pede login nem senha.',
  'Numa conversa, ligue o Mut PrescrIA no menu de ferramentas e peça, por exemplo: "Quais pacientes tenho amanhã?".'],
  nota:'Já testado com o Mut PrescrIA. Depois de ligado, funciona também no aplicativo do celular, por texto ou por voz.'},
 {k:'chatgpt',n:'ChatGPT',passos:[
  'Precisa de plano pago do ChatGPT (Plus, Pro ou Business). Faça pelo site chatgpt.com no computador; pelo celular não dá para ligar.',
  'Vá em Configurações e ligue o Modo Desenvolvedor.',
  'Abra a área de plugins (chatgpt.com/plugins), toque em + e escolha adicionar servidor MCP personalizado.',
  'No nome, escreva Mut PrescrIA. Em Server URL, cole o seu endereço gerado acima.',
  'Em autenticação, escolha Sem Autenticação (No authentication).',
  'Aceite o aviso de risco, crie e instale.',
  'Numa conversa, escolha o Mut PrescrIA nas ferramentas e faça o pedido.'],
  nota:'Ainda não testado com o Mut PrescrIA. O ChatGPT pede confirmação antes de gravar qualquer coisa. Os nomes dos menus podem mudar.'},
 {k:'grok',n:'Grok',passos:[
  'No navegador do computador, abra grok.com/connectors e entre na sua conta do Grok.',
  'Toque em New Connector e escolha Custom.',
  'Cole o seu endereço gerado acima e dê o nome Mut PrescrIA.',
  'Salve e, numa conversa, peça por exemplo: "Quais pacientes tenho amanhã?".'],
  nota:'Ainda não confirmado: o Grok pode não aceitar um conector sem login. Se der erro, use o Claude, que já foi testado.'}];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=`
#pxIA{position:fixed;inset:0;z-index:9999;background:rgba(40,28,20,.42);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
#pxIA[hidden]{display:none}
#pxIA .pxIaBox{background:#fffdf9;color:#4a3322;border-radius:18px;max-width:580px;width:100%;max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 24px 60px rgba(0,0,0,.22);padding:26px 26px 22px;box-sizing:border-box}
#pxIA h2{margin:0 0 4px;font-size:1.3rem;font-weight:600}
#pxIA h3{margin:18px 0 8px;font-size:1rem;font-weight:600;color:#4a3322}
#pxIA .pxIaSub{margin:0 0 6px;color:#8a7766;font-size:.92rem;line-height:1.45}
#pxIA .pxIaX{float:right;border:1px solid #d3c1a3!important;box-shadow:none!important;min-height:0!important;width:36px!important;height:36px;border-radius:50%;background:#fff;font-size:1.4rem;line-height:1;color:#6b4c3b;cursor:pointer;padding:0}
#pxIA .pxIaX:hover{background:#f5ede2}
#pxIA .pxIaMeu{background:#f8f2ea;border:1px solid #eadcc4;border-radius:14px;padding:14px;margin-top:14px}
#pxIA .pxIaMeu p{margin:0 0 10px;font-size:.92rem;line-height:1.45}
#pxIA .pxIaBtns{display:flex;gap:8px;flex-wrap:wrap}
#pxIA .pxIaB{border:1px solid #8b6a4f;background:#8b6a4f;color:#fff;border-radius:999px;padding:8px 16px;font:inherit;font-size:.9rem;cursor:pointer}
#pxIA .pxIaB.sec{background:#fff;color:#6b4c3b;border-color:#d3c1a3}
#pxIA .pxIaB[disabled]{opacity:.6;cursor:default}
#pxIA .pxIaEnd{display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #d3c1a3;border-radius:12px;padding:10px 12px;margin:0 0 8px}
#pxIA .pxIaEnd code{flex:1;font-size:.8rem;word-break:break-all;color:#4a3322}
#pxIA .pxIaAv{font-size:.84rem;color:#7a5a2c;margin:0}
#pxIA .pxIaTabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
#pxIA .pxIaTab{border:1px solid #d3c1a3;background:#fff;border-radius:999px;padding:7px 16px;font:inherit;font-size:.9rem;cursor:pointer;color:#6b4c3b}
#pxIA .pxIaTab[aria-selected="true"]{background:#8b6a4f;color:#fff;border-color:#8b6a4f}
#pxIA ol{margin:0 0 12px;padding-left:20px;line-height:1.5;font-size:.93rem}
#pxIA ol li{margin-bottom:5px}
#pxIA .pxIaNota{font-size:.84rem;color:#6b4c3b;background:#faf6f0;border-left:3px solid #d3c1a3;padding:8px 10px;border-radius:6px;margin:0 0 10px}
#pxIA .pxIaPe{font-size:.8rem;color:#8a7766;margin:14px 0 0;line-height:1.45}
@media (max-width:600px){#pxIA{align-items:flex-end;padding:0}#pxIA .pxIaBox{border-radius:18px 18px 0 0;max-height:92vh;padding:22px 18px 18px}#pxIA .pxIaEnd{flex-direction:column;align-items:stretch}}
@media print{#pxIA{display:none!important}}
`;
let box,atual='claude',endereco='',sit=null,conf='',ocup=false,msg='';
try{const a=localStorage.getItem('px-ia-esc');if(IAS.some(x=>x.k===a))atual=a}catch(e){}
const sb=()=>window.PX&&PX.sb;
async function situacao(){
 const s=sb();if(!s)return null;
 try{const r=await s.rpc('px_conector_situacao');if(r.error)return null;let d=r.data;if(typeof d==='string'){try{d=JSON.parse(d)}catch(e){}}return d||null}catch(e){return null}
}
function quando(t){if(!t)return'';const d=new Date(t);if(isNaN(d))return'';return d.toLocaleDateString('pt-BR')+' às '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
async function gerar(){
 const s=sb();if(!s||ocup)return;ocup=true;msg='';desenhaMeu();
 try{const r=await s.rpc('px_conector_gerar');
  if(r.error||!r.data)throw r.error||new Error('vazio');
  const k=String(r.data).trim();endereco=/^https:\/\//.test(k)?k:BASE+k;sit={ligado:true,ultimo_uso:null}
 }catch(e){msg='Não consegui gerar agora. Tente de novo em instantes.'}
 ocup=false;conf='';desenhaMeu();
}
async function desligar(){
 const s=sb();if(!s||ocup)return;ocup=true;msg='';desenhaMeu();
 try{const r=await s.rpc('px_conector_desligar');if(r.error)throw r.error;endereco='';sit={ligado:false};msg='Conector desligado. A sua IA não acessa mais o Mut PrescrIA.'}
 catch(e){msg='Não consegui desligar agora. Tente de novo em instantes.'}
 ocup=false;conf='';desenhaMeu();
}
function desenhaMeu(){
 if(!box)return;const el=box.querySelector('.pxIaMeu');if(!el)return;
 let h='';
 if(!sb()){h='<p>Entre no Mut PrescrIA para gerar o seu endereço.</p>'}
 else if(endereco){
  h=`<p><b>Seu endereço:</b></p><div class="pxIaEnd"><code>${esc(endereco)}</code><button type="button" class="pxIaB pxIaCop">Copiar</button></div>
  <p class="pxIaAv">Cole agora na sua IA, seguindo os passos abaixo. Por segurança, ele aparece só desta vez; se perder, gere outro. Não envie para ninguém: quem tiver este endereço acessa os dados da sua clínica.</p>`;
 }else if(conf==='novo'){
  h=`<p>Ao gerar um endereço novo, o antigo para de funcionar e você precisa colar o novo na sua IA.</p><div class="pxIaBtns"><button type="button" class="pxIaB" data-ia="gerar" ${ocup?'disabled':''}>Gerar Novo Endereço</button><button type="button" class="pxIaB sec" data-ia="cancelar">Cancelar</button></div>`;
 }else if(conf==='desligar'){
  h=`<p>Ao desligar, a sua IA deixa de acessar o Mut PrescrIA até você gerar um endereço novo.</p><div class="pxIaBtns"><button type="button" class="pxIaB" data-ia="desligar" ${ocup?'disabled':''}>Desligar Conector</button><button type="button" class="pxIaB sec" data-ia="cancelar">Cancelar</button></div>`;
 }else if(sit&&sit.ligado){
  h=`<p><b>Seu conector está ligado.</b>${sit.ultimo_uso?' Último uso em '+esc(quando(sit.ultimo_uso))+'.':''}</p><div class="pxIaBtns"><button type="button" class="pxIaB sec" data-ia="pnovo">Gerar Novo Endereço</button><button type="button" class="pxIaB sec" data-ia="pdesl">Desligar Conector</button></div>`;
 }else{
  h=`<p>${sit?'Seu conector ainda não está ligado.':'Gere o seu endereço pessoal para conectar a sua IA.'}</p><div class="pxIaBtns"><button type="button" class="pxIaB" data-ia="gerar" ${ocup?'disabled':''}>${ocup?'Gerando…':'Gerar Meu Endereço'}</button></div>`;
 }
 if(msg)h+=`<p class="pxIaAv" style="margin-top:10px">${esc(msg)}</p>`;
 el.innerHTML=h;
}
function monta(){
 if(box)return box;
 const st=document.createElement('style');st.id='pxIaCss2';st.textContent=css;document.head.appendChild(st);
 box=document.createElement('div');box.id='pxIA';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','pxIaT');box.setAttribute('data-nosave','');
 box.innerHTML=`<div class="pxIaBox"><button class="pxIaX" type="button" aria-label="Fechar">×</button><h2 id="pxIaT">✦ Integração IA</h2><p class="pxIaSub">Conecte a sua própria IA ao Mut PrescrIA e peça por texto ou por voz: agenda, pacientes, novos agendamentos e rascunhos de receita. A IA não assina nem apaga nada.</p>
 <div class="pxIaMeu"></div>
 <h3>Escolha a sua IA</h3><div class="pxIaTabs" role="tablist"></div><div class="pxIaCorpo"></div>
 <p class="pxIaNota">Privacidade (LGPD): nas configurações da sua IA, desligue a opção de usar as suas conversas para melhorar ou treinar o modelo.</p>
 <p class="pxIaPe">Cada pessoa gera o próprio endereço, ligado ao seu acesso. A IA só vê os dados da sua clínica.</p></div>`;
 document.body.appendChild(box);
 box.addEventListener('click',e=>{
  if(e.target===box||e.target.closest('.pxIaX'))return fecha();
  const t=e.target.closest('.pxIaTab');if(t){atual=t.dataset.k;try{localStorage.setItem('px-ia-esc',atual)}catch(x){}desenha();return}
  const a=e.target.closest('[data-ia]');if(a){const k=a.dataset.ia;
   if(k==='gerar')gerar();else if(k==='desligar')desligar();else{conf=k==='pnovo'?'novo':k==='pdesl'?'desligar':'';msg='';desenhaMeu()}return}
  const c=e.target.closest('.pxIaCop');if(c&&endereco){const ok=()=>{c.textContent='Copiado';setTimeout(()=>{c.textContent='Copiar'},1600)};
   (navigator.clipboard?navigator.clipboard.writeText(endereco):Promise.reject()).then(ok,()=>{const r=document.createRange();r.selectNodeContents(box.querySelector('.pxIaEnd code'));const s=getSelection();s.removeAllRanges();s.addRange(r);c.textContent='Selecionado'})}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box&&!box.hidden)fecha()});
 return box;
}
function desenha(){
 const ia=IAS.find(x=>x.k===atual)||IAS[0];
 box.querySelector('.pxIaTabs').innerHTML=IAS.map(x=>`<button type="button" class="pxIaTab" role="tab" data-k="${x.k}" aria-selected="${x.k===ia.k}">${esc(x.n)}</button>`).join('');
 box.querySelector('.pxIaCorpo').innerHTML=`<ol>${ia.passos.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>`+(ia.nota?`<p class="pxIaNota">${esc(ia.nota)}</p>`:'');
}
async function abre(){monta();endereco='';conf='';msg='';desenha();desenhaMeu();box.hidden=false;box.querySelector('.pxIaX').focus();sit=await situacao();if(!box.hidden&&!endereco)desenhaMeu()}
function fecha(){if(box){box.hidden=true;endereco='';conf='';const el=box.querySelector('.pxIaMeu');if(el)el.innerHTML=''}}
abre.__v2=1;window.__pxIA=abre;
const ROT='✦ Integração IA';
function liga(){
 document.querySelectorAll('#pxIaPill,.pxIaPill').forEach(b=>{if(b.__pxIaOk)return;b.__pxIaOk=1;b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();abre()},true)});
 const b=document.getElementById('iaBtn');
 if(b&&!b.__pxIaOk){b.__pxIaOk=1;b.hidden=false;b.style.display='';b.textContent=ROT;b.title='Conectar a sua IA';
  b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();abre()},true)}
 if(b&&b.hidden)b.hidden=false;
}
function iaCss(){if(document.getElementById('pxIaBtnCss'))return;const s=document.createElement('style');s.id='pxIaBtnCss';s.textContent='body:not(.pxL) #iaBtn.gear.ia{display:inline-block!important;width:auto!important;padding:0 14px!important;white-space:nowrap}body:not(.pxL) #iaBtn[hidden]{display:inline-block!important}@media print{#iaBtn{display:none!important}}';document.head.appendChild(s)}
function ini(){iaCss();liga();new MutationObserver(()=>liga()).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini();
})();
