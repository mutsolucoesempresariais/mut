/* Mut PrescrIA · Assinar com BirdID (substitui o antigo "Assinar Online")
   Fluxo: clica em Assinar -> (se ainda não entrou hoje) CPF + código do app BirdID -> PDF já sai assinado.
   Só o resumo (hash SHA-256) do PDF vai ao servidor; o PDF não sai do aparelho.
   Usa a função "birdid" do Supabase (birdid-funcao.ts) através de window.PX.sb. */
(function(){
'use strict';
const SESS='pxBirdIdSessao',CPFK='pxBirdIdCpf',SUBK='pxBirdIdSub';
const TAM=16384; // bytes reservados para a assinatura (CMS)

/* ---------- utilidades de bytes ---------- */
function b2s(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return s}
function s2b(s){const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255;return b}
function hex(b){let h='';for(let i=0;i<b.length;i++)h+=(b[i]<16?'0':'')+b[i].toString(16);return h}
function b64bytes(t){const s=atob(String(t).replace(/\s+/g,''));return s2b(s)}
function cat(arr){let n=0;arr.forEach(a=>n+=a.length);const o=new Uint8Array(n);let p=0;arr.forEach(a=>{o.set(a,p);p+=a.length});return o}
function pad10(n){return String(n).padStart(10,'0')}
function pdfTxt(s){return '('+String(s).replace(/[\\()]/g,'\\$&').replace(/[^\x20-\x7e\xa0-\xff]/g,'')+')'}
function dataPdf(d){const z=n=>String(n).padStart(2,'0'),o=-d.getTimezoneOffset(),sg=o>=0?'+':'-',a=Math.abs(o);
  return 'D:'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds())+sg+z(Math.floor(a/60))+"'"+z(a%60)+"'"}
// OID 1.2.840.113549.1.9.16.2.47 (signingCertificateV2): CMS no padrão CAdES
const OID_SCV2=[0x06,0x0b,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x09,0x10,0x02,0x2f];
function temCades(b){outer:for(let i=0;i<=b.length-OID_SCV2.length;i++){for(let j=0;j<OID_SCV2.length;j++)if(b[i+j]!==OID_SCV2[j])continue outer;return true}return false}

/* ---------- leitura mínima do PDF (o jsPDF gera tabela xref clássica) ---------- */
function dictEm(s,p){ // p aponta para "<<"; devolve [inicio,fim) do dicionário balanceado
  let d=0,i=p;
  while(i<s.length){const c=s[i];
    if(c==='('){let k=1;i++;while(i<s.length&&k){if(s[i]==='\\')i++;else if(s[i]==='(')k++;else if(s[i]===')')k--;i++}continue}
    if(c==='<'&&s[i+1]==='<'){d++;i+=2;continue}
    if(c==='>'&&s[i+1]==='>'){d--;i+=2;if(!d)return [p,i];continue}
    i++}
  throw new Error('PDF ilegível');
}
function objeto(s,n){
  const re=new RegExp('(?:^|[\\r\\n\\s])'+n+'\\s+0\\s+obj\\b','g');let m,ult=-1;
  while((m=re.exec(s)))ult=m.index+m[0].length;
  if(ult<0)throw new Error('Objeto '+n+' não encontrado no PDF');
  const p=s.indexOf('<<',ult);const fimObj=s.indexOf('endobj',ult);
  if(p<0||(fimObj>=0&&p>fimObj))throw new Error('Objeto '+n+' sem dicionário');
  const [a,b]=dictEm(s,p);return s.slice(a,b);
}
function ref(dict,k){const m=dict.match(new RegExp('/'+k+'\\s+(\\d+)\\s+(\\d+)\\s+R'));return m?+m[1]:null}
function fimValor(t,j){ // fim de um valor PDF que começa em j (dicionário, array aninhado, string, ref, nome, número)
  while(/\s/.test(t[j]))j++;
  if(t.startsWith('<<',j))return dictEm(t,j)[1];
  if(t[j]==='['){let d=0;while(j<t.length){const c=t[j];
      if(c==='('){let k=1;j++;while(j<t.length&&k){if(t[j]==='\\')j++;else if(t[j]==='(')k++;else if(t[j]===')')k--;j++}continue}
      if(c==='<'&&t[j+1]==='<'){j=dictEm(t,j)[1];continue}
      if(c==='[')d++;else if(c===']'){d--;if(!d)return j+1}
      j++}
    throw new Error('PDF ilegível')}
  if(t[j]==='('){let k=1;j++;while(j<t.length&&k){if(t[j]==='\\')j++;else if(t[j]==='(')k++;else if(t[j]===')')k--;j++}return j}
  if(t[j]==='<'){return t.indexOf('>',j)+1}
  const m=t.slice(j).match(/^(\d+\s+\d+\s+R|\/[^\s/<>\[\]()]+|[-+\d.]+|true|false|null)/);return j+(m?m[0].length:0);
}
function chave(dict,k){const i=dict.search(new RegExp('/'+k+'(?![A-Za-z0-9])'));if(i<0)return null;const v=i+k.length+1;return {i,v,f:fimValor(dict,v)}}
function semChave(dict,k){const c=chave(dict,k);return c?dict.slice(0,c.i)+dict.slice(c.f):dict}
function comChave(dict,extra){return dict.replace(/>>\s*$/,' '+extra+'\n>>')}
function primeiraPagina(s,n,vol){if((vol||0)>40)throw new Error('Páginas do PDF em laço');
  const d=objeto(s,n);if(/\/Type\s*\/Pages\b/.test(d)){const m=d.match(/\/Kids\s*\[\s*(\d+)\s+0\s+R/);if(!m)throw new Error('PDF sem páginas');return primeiraPagina(s,+m[1],(vol||0)+1)}return n}

/* Prepara a atualização incremental com o campo de assinatura vazio.
   Devolve {pdf: Uint8Array, faixas:[a,b,c,d], ini, fim} onde ini/fim delimitam os dígitos de /Contents. */
function preparar(orig,opc){
  opc=opc||{};const s=b2s(orig);
  const sx=s.lastIndexOf('startxref');if(sx<0)throw new Error('PDF sem startxref');
  const prev=parseInt(s.slice(sx+9).trim(),10);
  const tp=s.lastIndexOf('trailer');if(tp<0||tp>sx)throw new Error('Este PDF usa formato compactado; gere de novo pelo Mut PrescrIA');
  const tr=s.slice(...dictEm(s,s.indexOf('<<',tp)));
  const raiz=ref(tr,'Root'),info=ref(tr,'Info');const tam=+((tr.match(/\/Size\s+(\d+)/)||[])[1]||0);
  if(!raiz||!tam)throw new Error('Trailer do PDF incompleto');
  const idm=tr.match(/\/ID\s*\[[^\]]*\]/);
  const cat0=objeto(s,raiz);const pagN=primeiraPagina(s,ref(cat0,'Pages'));const pag0=objeto(s,pagN);
  const nSig=tam,nWid=tam+1,nAcro=tam+2;let prox=tam+3;
  // anotações já existentes na página
  let annots='';const ca=chave(pag0,'Annots');
  if(ca){const v=pag0.slice(ca.v,ca.f).trim();
    if(v[0]==='[')annots=v.slice(1,-1).trim();
    else{const m=v.match(/^(\d+)\s+0\s+R/);if(m){const re=new RegExp('(?:^|[\\r\\n\\s])'+m[1]+'\\s+0\\s+obj\\s*\\[','g');let x,u=-1;while((x=re.exec(s)))u=x.index+x[0].length-1;if(u>=0)annots=s.slice(u+1,fimValor(s,u)-1).trim()}}}
  const quando=opc.quando||new Date();
  const sub=opc.subFilter||'/ETSI.CAdES.detached';
  const BR='/ByteRange [0 0000000000 0000000000 0000000000]';
  const sig='<</Type /Sig /Filter /Adobe.PPKLite /SubFilter '+sub+' '+BR+' /Contents <'+'0'.repeat(TAM*2)+'>'+
    ' /M '+pdfTxt(dataPdf(quando))+(opc.nome?' /Name '+pdfTxt(opc.nome):'')+' /Reason '+pdfTxt(opc.motivo||'Documento assinado digitalmente (ICP-Brasil)')+'>>';
  const wid='<</Type /Annot /Subtype /Widget /FT /Sig /Rect [0 0 0 0] /F 132 /T '+pdfTxt('Assinatura '+quando.getTime())+' /V '+nSig+' 0 R /P '+pagN+' 0 R>>';
  const acro='<</Fields ['+nWid+' 0 R] /SigFlags 3>>';
  const cat1=comChave(semChave(cat0,'AcroForm'),'/AcroForm '+nAcro+' 0 R');
  const pag1=comChave(semChave(pag0,'Annots'),'/Annots ['+(annots?annots+' ':'')+nWid+' 0 R]');
  const objs=[[raiz,cat1],[pagN,pag1],[nSig,sig],[nWid,wid],[nAcro,acro]].sort((a,b)=>a[0]-b[0]);
  let out='\n';const offs={};
  for(const [n,b] of objs){offs[n]=orig.length+out.length;out+=n+' 0 obj\n'+b+'\nendobj\n'}
  const xpos=orig.length+out.length;
  out+='xref\n'+objs.map(([n])=>n+' 1\n'+pad10(offs[n])+' 00000 n \n').join('');
  out+='trailer\n<</Size '+prox+' /Root '+raiz+' 0 R'+(info?' /Info '+info+' 0 R':'')+(idm?' '+idm[0]:'')+' /Prev '+prev+'>>\nstartxref\n'+xpos+'\n%%EOF\n';
  const pdf=cat([orig,s2b(out)]);
  // posições do /Contents e da /ByteRange
  const base=orig.length,ci=out.indexOf('/Contents <');const ini=base+ci+'/Contents <'.length,fim=ini+TAM*2;
  const faixas=[0,ini-1,fim+1,pdf.length-(fim+1)];
  const bri=base+out.indexOf(BR);const nova=('/ByteRange [0 '+faixas[1]+' '+faixas[2]+' '+faixas[3]+']');
  if(nova.length>BR.length)throw new Error('PDF grande demais para assinar');
  pdf.set(s2b(nova.padEnd(BR.length,' ')),bri);
  return {pdf,faixas,ini,fim};
}
async function resumo(prep){
  const f=prep.faixas,p=prep.pdf;
  const dados=cat([p.subarray(f[0],f[0]+f[1]),p.subarray(f[2],f[2]+f[3])]);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',dados)));
}
function embutir(prep,cms){
  const h=hex(cms);if(h.length>TAM*2)throw new Error('Assinatura maior que o espaço reservado');
  const pdf=prep.pdf.slice();pdf.set(s2b(h.padEnd(TAM*2,'0')),prep.ini);return pdf;
}

/* ---------- conversa com o servidor ---------- */
async function chamar(acao,extra){
  const sb=window.PX&&PX.sb;if(!sb)throw {msg:'Sem conexão com o servidor.'};
  let r;try{r=await sb.functions.invoke('birdid',{body:Object.assign({acao},extra||{})})}catch(e){throw {msg:'Não consegui falar com o servidor.'}}
  if(r.error){let corpo=null;try{corpo=r.error.context&&typeof r.error.context.json==='function'?await r.error.context.json():null}catch(e){}
    const st=r.error.context&&r.error.context.status;
    if(corpo&&corpo.erro)throw {msg:corpo.erro,st,sessao:corpo.sessao,semCadastro:corpo.semCadastro};
    if(st===404||/FunctionsFetchError|FunctionsRelayError/.test(String(r.error.name||'')))throw {msg:'A assinatura BirdID ainda não foi ligada no servidor. Use Baixar PDF por enquanto.',semCadastro:true};
    throw {msg:'Não consegui falar com o servidor.',st}}
  return r.data||{};
}
function sessao(){try{const o=JSON.parse(sessionStorage.getItem(SESS)||'null');if(o&&o.token&&o.expira>Date.now()+60000)return o}catch(e){}return null}
function guardar(o){try{sessionStorage.setItem(SESS,JSON.stringify(o))}catch(e){}}
function esquecer(){try{sessionStorage.removeItem(SESS)}catch(e){}}
function horasAteFimDoDia(){const a=new Date(),f=new Date(a);f.setHours(23,59,0,0);return Math.max(1,Math.ceil((f-a)/3600000))}

/* ---------- janela do BirdID (visual do Mut PrescrIA, sem azul) ---------- */
const css=`dialog.pxb{border:0;border-radius:16px;padding:0;max-width:380px;width:92vw;box-shadow:0 12px 40px rgba(60,40,20,.25);font-family:inherit;color:#3b2a1a}
dialog.pxb::backdrop{background:rgba(40,25,10,.35)}
dialog.pxb .in{padding:20px 20px 16px}
dialog.pxb h3{margin:0 0 4px;font-size:18px;color:#7a5a2b}
dialog.pxb p{margin:0 0 12px;font-size:13.5px;line-height:1.4;color:#6b5844}
dialog.pxb label{display:block;font-size:12.5px;font-weight:600;margin:10px 0 4px;color:#7a5a2b}
dialog.pxb input,dialog.pxb select{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #e6d8bc;border-radius:10px;font-size:16px;font-family:inherit;background:#fffdf8}
dialog.pxb input:focus,dialog.pxb select:focus{outline:2px solid #c9a35a;border-color:#c9a35a}
dialog.pxb .cod{letter-spacing:6px;text-align:center;font-size:22px}
dialog.pxb .row{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
dialog.pxb button{border:0;border-radius:10px;padding:10px 16px;font-size:14.5px;font-family:inherit;cursor:pointer;background:#f3eadb;color:#5a4326}
dialog.pxb button.pri{background:#b8893d;color:#fff;font-weight:600}
dialog.pxb button:disabled{opacity:.6;cursor:default}
dialog.pxb .err{color:#a33a2a;font-size:13px;margin-top:10px;min-height:1em}
dialog.pxb .ok{color:#4f7a3a;font-size:13px}`;
function estilo(){if(document.getElementById('pxbCss'))return;const s=document.createElement('style');s.id='pxbCss';s.textContent=css;document.head.appendChild(s)}
function janela(html){estilo();let d=document.getElementById('pxbDlg');if(!d){d=document.createElement('dialog');d.id='pxbDlg';d.className='pxb';document.body.appendChild(d)}
  d.innerHTML='<div class="in">'+html+'</div>';if(!d.open)try{d.showModal()}catch(e){d.setAttribute('open','')}return d}
function fechar(){const d=document.getElementById('pxbDlg');if(d&&d.open)try{d.close()}catch(e){d.removeAttribute('open')}}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function mascaraCpf(v){const d=String(v).replace(/\D/g,'').slice(0,11);return d.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2')}

/* Garante a sessão do dia. Abre a janela de CPF + código quando precisa. Resolve com {nome, alias} ou null se cancelar. */
function entrar(){
  const s=sessao();if(s)return Promise.resolve(s);
  return new Promise(res=>{
    let cpf='';try{cpf=localStorage.getItem(CPFK)||''}catch(e){}
    const d=janela(`<h3>Assinar com BirdID</h3><p>Abra o app BirdID no celular e digite o código que aparece lá. Você digita só uma vez e assina tudo até o fim do dia.</p>
      <label for="pxbCpf">Seu CPF</label><input id="pxbCpf" inputmode="numeric" autocomplete="off" value="${esc(mascaraCpf(cpf))}" placeholder="000.000.000-00">
      <label for="pxbCod">Código do app BirdID</label><input id="pxbCod" class="cod" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="······">
      <div class="err" id="pxbErr"></div>
      <div class="row"><button type="button" id="pxbCan">Cancelar</button><button type="button" class="pri" id="pxbOk">Assinar</button></div>`);
    const $=id=>d.querySelector('#'+id);let fim=false;
    const sair=v=>{if(fim)return;fim=true;fechar();res(v)};
    $('pxbCpf').addEventListener('input',e=>{e.target.value=mascaraCpf(e.target.value)});
    $('pxbCan').onclick=()=>sair(null);d.addEventListener('cancel',e=>{e.preventDefault();sair(null)},{once:true});
    (cpf?$('pxbCod'):$('pxbCpf')).focus();
    const ir=async()=>{
      const c=$('pxbCpf').value.replace(/\D/g,''),k=$('pxbCod').value.replace(/\D/g,'');
      if(c.length!==11){$('pxbErr').textContent='Confira o CPF.';return}
      if(k.length<4){$('pxbErr').textContent='Digite o código do app BirdID.';return}
      $('pxbOk').disabled=true;$('pxbErr').textContent='';$('pxbOk').textContent='Conferindo…';
      try{
        const r=await chamar('entrar',{cpf:c,codigo:k,horas:horasAteFimDoDia()});
        try{localStorage.setItem(CPFK,c)}catch(e){}
        let cert=r.certificados[0];
        if(r.certificados.length>1){cert=await escolher(r.certificados);if(!cert){sair(null);return}}
        const o={token:r.token,expira:r.expira,alias:cert.alias,nome:cert.nome||''};guardar(o);sair(o);
      }catch(e){$('pxbOk').disabled=false;$('pxbOk').textContent='Assinar';$('pxbErr').textContent=e&&e.msg||'Não deu certo. Tente de novo.';$('pxbCod').value='';$('pxbCod').focus()}
    };
    $('pxbOk').onclick=ir;$('pxbCod').addEventListener('keydown',e=>{if(e.key==='Enter')ir()});
  });
}
function escolher(lista){return new Promise(res=>{
  const d=janela(`<h3>Qual certificado?</h3><p>Seu BirdID tem mais de um certificado.</p>
    <select id="pxbSel">${lista.map((c,i)=>`<option value="${i}">${esc(c.nome||c.alias)}</option>`).join('')}</select>
    <div class="row"><button type="button" id="pxbCan">Cancelar</button><button type="button" class="pri" id="pxbOk">Usar este</button></div>`);
  d.querySelector('#pxbCan').onclick=()=>res(null);d.querySelector('#pxbOk').onclick=()=>res(lista[+d.querySelector('#pxbSel').value]);
})}
function aguarde(txt){janela(`<h3>Assinar com BirdID</h3><p class="ok">${esc(txt)}</p>`)}

/* Texto de assinatura no rodapé de cada página (chamar antes de doc.output). */
function carimbo(doc,s){
  s=s||sessao();if(!doc||!s)return;
  const n=doc.getNumberOfPages(),z=v=>String(v).padStart(2,'0'),a=new Date();
  const txt='Assinado digitalmente'+(s.nome?' por '+s.nome:'')+' · certificado ICP-Brasil (BirdID) · '+z(a.getDate())+'/'+z(a.getMonth()+1)+'/'+a.getFullYear()+' '+z(a.getHours())+':'+z(a.getMinutes())+' · confira em validar.iti.gov.br';
  const quando=z(a.getDate())+'/'+z(a.getMonth()+1)+'/'+a.getFullYear()+' '+z(a.getHours())+':'+z(a.getMinutes());
  const linhas=['Assinado digitalmente'+(s.nome?' por '+s.nome:''),'Certificado ICP-Brasil (BirdID) · '+quando,'Confira em validar.iti.gov.br'];
  for(let i=1;i<=n;i++){doc.setPage(i);const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();const ar=doc.__pxAss&&doc.__pxAss[i];
    doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120,100,80);
    if(ar)linhas.forEach((l,k)=>doc.text(l,W/2,ar.top+2.5+k*3.4,{align:'center',maxWidth:90}));else doc.text(txt,W/2,H-5,{align:'center',maxWidth:W-16})}
  doc.setTextColor(0,0,0);
}

/* Assina um PDF (Uint8Array) com a sessão atual. */
async function assinarPdf(bytes,s){
  s=s||sessao();if(!s)throw {msg:'Entre no BirdID primeiro.'};
  let sub='/ETSI.CAdES.detached';try{if(localStorage.getItem(SUBK)==='pkcs7')sub='/adbe.pkcs7.detached'}catch(e){}
  const prep=preparar(bytes,{nome:s.nome,subFilter:sub});
  const h=await resumo(prep);
  let r;try{r=await chamar('assinar',{token:s.token,alias:s.alias,hashes:[h]})}
  catch(e){if(e&&(e.sessao===false||e.st===401))esquecer();throw e}
  const cms=b64bytes(r.assinaturas[0]);
  if(!temCades(cms))try{localStorage.setItem(SUBK,'pkcs7')}catch(e){}
  return embutir(prep,cms);
}

/* Tudo de uma vez: entra (se preciso), carimba, assina e baixa. doc = jsPDF já montado.
   Resolve true se assinou e baixou; false se cancelou ou falhou (já avisa na tela);
   'sem-cadastro' se o Mut PrescrIA ainda não foi ligado ao BirdID (aí o site segue o caminho antigo). */
async function assinarEBaixar(doc,nomeArquivo,salvar,aviso){
  aviso=aviso||(t=>{try{(window.toast||console.log)(t)}catch(e){}});
  let carimbou=false;
  if(!sessao()){ // ainda não entrou hoje: confere se o Mut PrescrIA já está ligado ao BirdID
    try{const st=await chamar('status');if(!st.pronto)return 'sem-cadastro'}
    catch(e){if(e&&e.semCadastro)return 'sem-cadastro';aviso((e&&e.msg)||'Não consegui falar com o servidor.');return false}
  }
  for(let tent=0;tent<2;tent++){
    const s=await entrar();if(!s)return false;
    aguarde('Assinando…');
    try{
      if(!carimbou){carimbo(doc,s);carimbou=true}
      const ass=await assinarPdf(new Uint8Array(doc.output('arraybuffer')),s);
      fechar();
      await salvar(nomeArquivo,new Blob([ass],{type:'application/pdf'}));
      aviso('PDF assinado com BirdID');return true;
    }catch(e){fechar();
      if(e&&(e.sessao===false||e.st===401)&&tent===0){esquecer();continue}
      aviso((e&&e.msg)||'Não consegui assinar. Tente de novo.');return false}
  }
  return false;
}
function sairBirdId(){const s=sessao();esquecer();if(s)chamar('sair',{token:s.token}).catch(()=>{})}

const api={entrar,sessao,carimbo,assinarPdf,assinarEBaixar,sair:sairBirdId,_preparar:preparar,_resumo:resumo,_embutir:embutir,_temCades:temCades};
if(typeof window!=='undefined')window.pxBirdId=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
