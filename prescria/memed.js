/* Mut PrescrIA · Memed (teste em homologação) · para todo médico ativo do Mut PrescrIA */
(function(){
'use strict';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dig=v=>String(v??'').replace(/\D/g,'');
const br=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||''));return m?`${m[3]}/${m[2]}/${m[1]}`:(/^\d{2}\/\d{2}\/\d{4}$/.test(String(v||''))?String(v):'')};
const M=window.PXM={token:null,script:null,carregado:false,pac:null,pacs:[],sel:null,ouvindo:false};
const css=`#mmBtn{white-space:nowrap}
dialog.mmd{max-width:560px;width:calc(100% - 24px);border:1px solid var(--line,#e6d8bc);border-radius:16px;padding:20px;background:var(--card,#fffdf8);color:var(--ink,#4a3322);font:15px/1.5 Montserrat,system-ui,sans-serif}
dialog.mmd::backdrop{background:rgba(40,25,15,.35)}
dialog.mmd h3{margin:0 0 6px;font:700 24px/1.2 'Cormorant Garamond',serif;color:var(--brown,#634a38)}
dialog.mmd label{display:block;font-size:13px;font-weight:600;margin:10px 0 3px}
dialog.mmd input,dialog.mmd select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid var(--line,#e6d8bc);border-radius:10px;font:inherit;background:#fff}
dialog.mmd .two{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
dialog.mmd .nt{font-size:13px;color:var(--mut,#7a6450)}
dialog.mmd .msg{min-height:20px;margin-top:8px;font-size:14px}
dialog.mmd .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
dialog.mmd button{padding:9px 14px;border-radius:10px;border:1px solid var(--line,#e6d8bc);background:var(--brown,#634a38);color:#fff;font:600 14px Montserrat,system-ui,sans-serif;cursor:pointer}
dialog.mmd button.sec{background:transparent;color:var(--brown,#634a38)}
dialog.mmd .lst{max-height:240px;overflow:auto;border:1px solid var(--line,#e6d8bc);border-radius:10px;margin-top:8px}
dialog.mmd .it{padding:8px 10px;border-bottom:1px solid var(--line,#e6d8bc);cursor:pointer}
dialog.mmd .it:last-child{border-bottom:0}
dialog.mmd .it:hover,dialog.mmd .it.on{background:#f6efe3}
dialog.mmd .tag{display:inline-block;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:#f3e1d2;color:#7a3e1d;margin-left:6px}
dialog.mmd .rc{padding:8px 0;border-top:1px solid var(--line,#e6d8bc);font-size:14px}`;
function estilo(){if(document.getElementById('mmCss'))return;const s=document.createElement('style');s.id='mmCss';s.textContent=css;document.head.appendChild(s)}
function dlg(html){let d=document.getElementById('mmDlg');if(!d){d=document.createElement('dialog');d.id='mmDlg';d.className='mmd';document.body.appendChild(d)}d.innerHTML=html;if(!d.open)try{d.showModal()}catch(e){d.setAttribute('open','')}return d}
function fechar(){const d=document.getElementById('mmDlg');if(d&&d.open)try{d.close()}catch(e){d.removeAttribute('open')}}
const AVISO_HORA='O ambiente de teste da Memed fica fora do ar das 0h às 6h (horário de Brasília) de segunda a sexta e o fim de semana todo.';

async function chamar(acao,extra){
  const sb=window.PX&&PX.sb;if(!sb)throw {msg:'Sem conexão com o servidor.'};
  let r;try{r=await sb.functions.invoke('memed',{body:{acao,...(extra||{})}})}catch(e){throw {msg:'Não consegui falar com o servidor.',sem:true}}
  if(r.error){let corpo=null;try{corpo=r.error.context&&typeof r.error.context.json==='function'?await r.error.context.json():null}catch(e){}
    const st=r.error.context&&r.error.context.status;
    if(corpo&&corpo.erro)throw {msg:corpo.erro,st};
    if(st===404||/FunctionsFetchError|FunctionsRelayError/.test(String(r.error.name||'')))throw {msg:'O servidor da Memed ainda não foi ligado no Supabase.',sem:true};
    throw {msg:'Não consegui falar com o servidor.',st}}
  return r.data||{};
}
function db(){return window.pxr&&window.pxr.use?window.pxr.use('db'):Promise.resolve(null)}
const codigo=p=>'px-'+String(PX.clinica||'').slice(0,8)+'-'+p.id;

async function abrir(){
  estilo();
  const d=dlg(`<h3>Memed (Teste)</h3><p class="nt">Conferindo o seu cadastro na Memed…</p>`);
  let st;try{st=await chamar('status')}catch(e){return telaErro(e)}
  if(!st.cadastrado)return telaCadastro();
  M.token=st.token;M.script=st.script;
  await telaPaciente(st);
}
function telaErro(e){
  const sem=e&&e.sem;
  const d=dlg(`<h3>Memed (Teste)</h3><p>${h((e&&e.msg)||'Não consegui agora.')}</p>${sem?'<p class="nt">Esse passo é feito uma vez no Supabase, com o código que eu preparei.</p>':`<p class="nt">${h(AVISO_HORA)}</p>`}<div class="row"><button type="button" id="mmOk">Fechar</button></div>`);
  d.querySelector('#mmOk').onclick=fechar;
}
async function telaCadastro(msg){
  const nm=String(PX.nome||'').replace(/^(dra?\.?|doutora?)\s+/i,'').trim().split(/\s+/);
  const d=dlg(`<h3>Cadastro na Memed (Teste)</h3>
  <p class="nt">Uma vez só. Os dados vão direto para a Memed e não ficam salvos no Mut PrescrIA. A Memed exige CPF e data de nascimento de quem prescreve.</p>
  <form id="mmF"><div class="two">
  <div><label for="mmNome">Nome</label><input id="mmNome" required value="${h(nm[0]||'')}"></div>
  <div><label for="mmSob">Sobrenome</label><input id="mmSob" required value="${h(nm.slice(1).join(' '))}"></div>
  <div><label for="mmCpf">CPF</label><input id="mmCpf" required inputmode="numeric" autocomplete="off"></div>
  <div><label for="mmNasc">Data de Nascimento</label><input id="mmNasc" type="date" required></div>
  <div><label for="mmCrm">CRM (Número)</label><input id="mmCrm" required inputmode="numeric"></div>
  <div><label for="mmUf">UF do CRM</label><input id="mmUf" required maxlength="2" style="text-transform:uppercase"></div>
  </div>
  <label for="mmEmail">E-mail</label><input id="mmEmail" type="email" value="${h(PX.email||'')}">
  <label for="mmEsp">Especialidade</label><select id="mmEsp"><option value="">Carregando…</option></select>
  <div class="row"><button type="submit">Cadastrar na Memed</button><button type="button" class="sec" id="mmX">Fechar</button></div></form>
  <div class="msg" id="mmM" role="status">${h(msg||'')}</div>`);
  d.querySelector('#mmX').onclick=fechar;
  chamar('especialidades').then(r=>{const s=d.querySelector('#mmEsp');if(!s)return;const l=(r.lista||[]).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    s.innerHTML='<option value="">Escolher depois</option>'+l.map(x=>`<option value="${h(x.id)}">${h(x.nome)}</option>`).join('')}).catch(()=>{const s=d.querySelector('#mmEsp');if(s)s.innerHTML='<option value="">Escolher depois</option>'});
  d.querySelector('#mmF').onsubmit=async e=>{e.preventDefault();const m=d.querySelector('#mmM'),b=e.target.querySelector('button[type=submit]');
    const v=id=>d.querySelector(id).value.trim();
    if(dig(v('#mmCpf')).length!==11){m.textContent='O CPF precisa ter 11 números.';return}
    b.disabled=true;m.textContent='Cadastrando…';
    try{const r=await chamar('cadastrar',{dados:{nome:v('#mmNome'),sobrenome:v('#mmSob'),cpf:dig(v('#mmCpf')),nascimento:br(v('#mmNasc')),crm:dig(v('#mmCrm')),uf:v('#mmUf').toUpperCase(),email:v('#mmEmail'),especialidade:v('#mmEsp')}});
      d.querySelector('#mmCpf').value='';
      if(r.token){M.token=r.token;M.script=r.script;return telaPaciente(r)}
      return abrir()}
    catch(x){b.disabled=false;m.textContent=(x&&x.msg)||'Não consegui cadastrar.'}};
}
async function telaPaciente(st){
  const base=await db();let pacs=[];try{const s=await base.collection('pacientes').get();pacs=s.docs.map(x=>({id:x.id,...x.data()})).filter(p=>p.nome)}catch(e){}
  pacs.sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR'));M.pacs=pacs;
  const d=dlg(`<h3>Memed (Teste)</h3>
  <p class="nt">${st&&st.nome?`Cadastro na Memed: ${h(st.nome)}. `:''}Ambiente de teste: as receitas não valem para farmácia.</p>
  <label for="mmBusca">Paciente</label><input id="mmBusca" placeholder="Buscar pelo nome" autocomplete="off">
  <div class="lst" id="mmLst"></div>
  <div class="msg" id="mmM" role="status"></div>
  <div class="row"><button type="button" id="mmAbrir" disabled>Abrir Receita na Memed</button><button type="button" class="sec" id="mmX">Fechar</button></div>
  <div id="mmRec"></div>`);
  d.querySelector('#mmX').onclick=fechar;
  const lst=d.querySelector('#mmLst'),busca=d.querySelector('#mmBusca');
  const desenha=()=>{const t=busca.value.trim().toLowerCase();const l=pacs.filter(p=>!t||String(p.nome).toLowerCase().includes(t)).slice(0,60);
    lst.innerHTML=l.length?l.map(p=>`<div class="it${M.sel&&M.sel.id===p.id?' on':''}" data-id="${h(p.id)}">${h(p.nome)}<br><small class="nt">Código ${h(codigo(p))}${(!dig(p.cpf)||!p.nascimento)?' · falta CPF ou nascimento':''}</small></div>`).join(''):'<div class="it nt">Nenhum paciente.</div>'};
  lst.onclick=e=>{const it=e.target.closest('.it[data-id]');if(!it)return;M.sel=pacs.find(p=>p.id===it.dataset.id)||null;desenha();d.querySelector('#mmAbrir').disabled=!M.sel;
    const m=d.querySelector('#mmM');m.textContent=M.sel&&(!dig(M.sel.cpf)||!M.sel.nascimento)?'A Memed pede CPF e data de nascimento do paciente. Complete o cadastro se ela recusar.':'';desenhaRec()};
  busca.oninput=desenha;desenha();desenhaRec();
  d.querySelector('#mmAbrir').onclick=async()=>{const m=d.querySelector('#mmM'),b=d.querySelector('#mmAbrir');b.disabled=true;m.textContent='Abrindo a Memed…';
    try{await carregar();await enviarPaciente(M.sel);fechar();await window.MdHub.module.show('plataforma.prescricao')}
    catch(x){b.disabled=false;m.textContent=(x&&x.msg)||('Não consegui abrir a Memed. '+AVISO_HORA)}};
}
async function desenhaRec(){
  const box=document.getElementById('mmRec');if(!box)return;const base=await db();let l=[];
  try{const s=await base.collection('memed').get();l=s.docs.map(x=>({id:x.id,...x.data()}))}catch(e){}
  if(M.sel)l=l.filter(r=>r.pacienteId===M.sel.id);
  l.sort((a,b)=>String(b.criado||'').localeCompare(String(a.criado||'')));
  box.innerHTML=`<h3 style="font-size:19px;margin-top:16px">Receitas Memed Salvas${M.sel?' · '+h(M.sel.nome):''}</h3>`+(l.length?l.slice(0,30).map(r=>`<div class="rc"><b>${h(r.data||'')}</b>${r.controlado?'<span class="tag">Controlado</span>':''}${r.teste?'<span class="tag">Teste</span>':''}${r.assinada?'<span class="tag">Assinada</span>':''}${M.sel?'':`<br><small class="nt">${h(r.pacienteNome||'')}</small>`}<br>${(r.itens||[]).map(i=>`${h(i.nome)}${i.receituario&&i.receituario!=='Simples'?` <small class="nt">(${h(i.receituario)})</small>`:''}`).join('<br>')}</div>`).join(''):'<p class="nt">Nenhuma ainda. Quando você emitir na Memed, a receita aparece aqui; se excluir lá, sai daqui.</p>');
}
function carregar(){
  if(M.carregado&&window.MdHub)return Promise.resolve();
  return new Promise((ok,no)=>{
    if(!M.script||!M.token)return no({msg:'Faltou o acesso da Memed.'});
    const t=setTimeout(()=>no({msg:'A Memed demorou para abrir. '+AVISO_HORA}),30000);
    const pronto=()=>{if(!window.MdSinapsePrescricao)return false;
      window.MdSinapsePrescricao.event.add('core:moduleInit',mod=>{if(mod&&mod.name==='plataforma.prescricao'){ouvir();M.carregado=true;clearTimeout(t);ok()}});return true};
    const s=document.createElement('script');s.src=M.script;s.dataset.token=M.token;s.async=true;
    s.onload=()=>{if(!pronto()){clearTimeout(t);no({msg:'A Memed não carregou.'})}};
    s.onerror=()=>{clearTimeout(t);no({msg:'A Memed não carregou. '+AVISO_HORA})};
    document.body.appendChild(s)});
}
async function enviarPaciente(p){
  if(!p)throw {msg:'Escolha um paciente.'};
  const dados={idExterno:codigo(p),nome:String(p.nome||'').trim()};
  if(p.sexo==='Feminino'||p.sexo==='Masculino')dados.sexo=p.sexo;
  if(dig(p.cpf).length===11)dados.cpf=dig(p.cpf);
  const n=br(p.nascimento);if(n)dados.data_nascimento=n;
  if(dig(p.telefone))dados.telefone=dig(p.telefone);
  if(p.email)dados.email=String(p.email).trim();
  M.pac=p;
  await window.MdHub.command.send('plataforma.prescricao','setPaciente',dados);
}
function ouvir(){
  if(M.ouvindo||!window.MdHub)return;M.ouvindo=true;
  window.MdHub.event.add('prescricaoImpressa',d=>{salvar(d).catch(e=>console.error(e))});
  window.MdHub.event.add('prescricaoExcluida',id=>{apagar(id).catch(e=>console.error(e))});
}
async function salvar(d){
  const pr=d&&(d.prescricao||d.prescription)||{};const id=pr.id||pr.prescriptionUuid;if(!id)return;
  const ext=pr.paciente&&pr.paciente.external_id;
  const p=(ext&&M.pacs.find(x=>codigo(x)===String(ext)))||M.pac||{};
  const itens=(pr.medicamentos||[]).map(m=>({nome:String(m.nome||m.titulo||'').slice(0,200),posologia:String(m.sanitized_posology||'').slice(0,500),receituario:String(m.receituario||''),controle:!!m.controle_especial,tipo:String(m.tipo||'')}));
  const controlado=itens.some(i=>i.controle||(i.receituario&&!/^(Simples|Essencial)$/.test(i.receituario)));
  const base=await db();
  await base.doc('memed/'+String(id)).set({memedId:String(pr.id||''),uuid:String(pr.prescriptionUuid||''),pacienteId:p.id||'',pacienteNome:p.nome||(pr.paciente&&pr.paciente.nome)||'',codigo:ext?String(ext):(p.id?codigo(p):''),data:String(pr.data||pr.prescriptionDate||''),horario:String(pr.horario||''),itens,controlado,assinada:!!pr.signed,teste:true,criado:new Date().toISOString()});
  desenhaRec();
}
async function apagar(id){if(id==null)return;const base=await db();await base.doc('memed/'+String(id)).delete();desenhaRec()}
M.salvar=salvar;M.apagar=apagar;M.abrir=abrir;

function botao(){
  if(document.getElementById('mmBtn'))return true;
  const ref=document.querySelector('button[data-main="receitas"]');if(!ref)return false;
  const b=document.createElement('button');b.id='mmBtn';b.type='button';b.textContent='Memed (Teste)';b.onclick=abrir;
  ref.insertAdjacentElement('afterend',b);return true;
}
let n=0;const iv=setInterval(()=>{n++;const P=window.PX;
  if(P&&P.pronto){clearTimeout(iv);clearInterval(iv);if(P.papel==='med'){estilo();if(!botao()){let k=0;const j=setInterval(()=>{if(botao()||++k>40)clearInterval(j)},500)}}}
  else if(n>240)clearInterval(iv)},500);
})();
