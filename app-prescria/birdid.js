/* Mut · Assinatura Digital ICP-Brasil (A1 .pfx/.p12, BirdID nuvem, VIDaaS CFM)
   - Certificado A1: 100% local no navegador (PAdES-BES / CAdES-BES com signingCertificateV2, validável em validar.iti.gov.br).
     O arquivo .pfx/.p12 e a senha ficam apenas na memória desta aba e nunca saem do aparelho.
   - BirdID (Soluti): usa a função "birdid" do Supabase quando ativa; se ainda não ligada, baixa o PDF e exibe guia rápido em 1 passo.
   - VIDaaS (CFM): certificado gratuito do CFM para médicos em dia com o CRM (certificadodigital.cfm.org.br). */
(function(){
'use strict';
const SESS='pxBirdIdSessao',CPFK='pxBirdIdCpf',SUBK='pxBirdIdSub',METK='mutAssMetodo';
const TAM=16384; // bytes reservados para a assinatura CMS (32768 dígitos hex)

let sessA1=null; // mantido SOMENTE em memória RAM durante a aba aberta (nunca em localStorage/sessionStorage)
/* A1 guardado neste aparelho (IndexedDB): só o arquivo .pfx/.p12, que já é protegido pela senha. A senha nunca é guardada. */
let a1Guardado=null; // {nome,buf} lido do aparelho
function idbA1(modo,fn){return new Promise((ok,er)=>{try{const r=indexedDB.open('mutA1',1);r.onupgradeneeded=()=>r.result.createObjectStore('a1');r.onerror=()=>er(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('a1',modo),st=tx.objectStore('a1');let v;const q=fn(st);if(q)q.onsuccess=()=>{v=q.result};tx.oncomplete=()=>{db.close();ok(v)};tx.onerror=()=>{db.close();er(tx.error)}}}catch(e){er(e)}})}
function a1Ler(){return idbA1('readonly',st=>st.get('pfx')).then(v=>{a1Guardado=v&&v.buf?v:null;return a1Guardado}).catch(()=>null)}
function a1Guardar(nome,buf){a1Guardado={nome,buf};return idbA1('readwrite',st=>st.put({nome,buf},'pfx')).catch(()=>{})}
function a1Esquecer(){a1Guardado=null;return idbA1('readwrite',st=>st.delete('pfx')).catch(()=>{})}
let vidaasHandler=null; // gancho limpo para futura ativação direta da API VIDaaS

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
function fmtBr(d){if(!d||isNaN(d.getTime()))return '';const z=n=>String(n).padStart(2,'0');return z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear()}
function fmtBrHora(d){const z=n=>String(n).padStart(2,'0');return fmtBr(d)+' '+z(d.getHours())+':'+z(d.getMinutes())}
function getForge(){if(typeof window!=='undefined'&&window.forge)return window.forge;if(typeof require==='function'){try{return require('node-forge')}catch(e){}}return null}

// OID 1.2.840.113549.1.9.16.2.47 (signingCertificateV2): CMS no padrão CAdES
const OID_SCV2=[0x06,0x0b,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x09,0x10,0x02,0x2f];
function temCades(b){outer:for(let i=0;i<=b.length-OID_SCV2.length;i++){for(let j=0;j<OID_SCV2.length;j++)if(b[i+j]!==OID_SCV2[j])continue outer;return true}return false}

/* ---------- leitura mínima do PDF (jsPDF gera tabela xref clássica) ---------- */
function dictEm(s,p){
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
function fimValor(t,j){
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

/* Prepara a atualização incremental com o campo de assinatura vazio. */
function preparar(orig,opc){
  opc=opc||{};const s=b2s(orig);
  const sx=s.lastIndexOf('startxref');if(sx<0)throw new Error('PDF sem startxref');
  const prev=parseInt(s.slice(sx+9).trim(),10);
  const tp=s.lastIndexOf('trailer');if(tp<0||tp>sx)throw new Error('Este PDF usa formato compactado; gere de novo pelo sistema Mut');
  const tr=s.slice(...dictEm(s,s.indexOf('<<',tp)));
  const raiz=ref(tr,'Root'),info=ref(tr,'Info');const tam=+((tr.match(/\/Size\s+(\d+)/)||[])[1]||0);
  if(!raiz||!tam)throw new Error('Trailer do PDF incompleto');
  const idm=tr.match(/\/ID\s*\[[^\]]*\]/);
  const cat0=objeto(s,raiz);const pagN=primeiraPagina(s,ref(cat0,'Pages'));const pag0=objeto(s,pagN);
  const nSig=tam,nWid=tam+1,nAcro=tam+2;const prox=tam+3;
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
  const base=orig.length,ci=out.indexOf('/Contents <');const ini=base+ci+'/Contents <'.length,fim=ini+TAM*2;
  const faixas=[0,ini-1,fim+1,pdf.length-(fim+1)];
  const bri=base+out.indexOf(BR);const nova=('/ByteRange [0 '+faixas[1]+' '+faixas[2]+' '+faixas[3]+']');
  if(nova.length>BR.length)throw new Error('PDF grande demais para assinar');
  pdf.set(s2b(nova.padEnd(BR.length,' ')),bri);
  return {pdf,faixas,ini,fim};
}
function dadosAssinaveis(prep){
  const f=prep.faixas,p=prep.pdf;
  return cat([p.subarray(f[0],f[0]+f[1]),p.subarray(f[2],f[2]+f[3])]);
}
async function resumo(prep){
  const dados=dadosAssinaveis(prep);
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',dados));
  return btoa(b2s(h));
}
function embutir(prep,cms){
  if(cms.length>TAM)throw new Error('Assinatura maior que o espaço reservado no PDF ('+cms.length+' bytes)');
  const h=hex(cms).padEnd(TAM*2,'0');
  prep.pdf.set(s2b(h),prep.ini);
  return prep.pdf;
}

/* ---------- Motor A1 (.pfx / .p12) PAdES-BES / CAdES-BES (RFC 5652 + RFC 5035) ---------- */
function carregarPfx(arrayBuffer,senha){
  const forge=getForge();
  if(!forge)throw new Error('Módulo criptográfico ainda carregando. Atualize a página e tente novamente.');
  let p12;
  try{
    const bytes=b2s(new Uint8Array(arrayBuffer));
    const p12Asn1=forge.asn1.fromDer(bytes,false);
    p12=forge.pkcs12.pkcs12FromAsn1(p12Asn1,false,String(senha||''));
  }catch(e){
    const m=String(e&&e.message||'');
    if(/Invalid password|MAC could not be verified|PKCS#12 MAC/i.test(m))throw new Error('Senha incorreta para este certificado A1.');
    throw new Error('Não consegui abrir o arquivo .pfx/.p12. Confira se o arquivo é um certificado A1 válido e se a senha está certa.');
  }
  const k1=p12.getBags({bagType:forge.pki.oids.pkcs8ShroudedKeyBag})[forge.pki.oids.pkcs8ShroudedKeyBag]||[];
  const k2=p12.getBags({bagType:forge.pki.oids.keyBag})[forge.pki.oids.keyBag]||[];
  const keys=k1.concat(k2).filter(b=>b&&b.key);
  if(!keys.length)throw new Error('Chave privada não encontrada neste arquivo.');
  const cbags=(p12.getBags({bagType:forge.pki.oids.certBag})[forge.pki.oids.certBag]||[]).filter(b=>b&&b.cert);
  if(!cbags.length)throw new Error('Certificado digital não encontrado neste arquivo.');

  let key=keys[0].key,signerCert=null;
  for(const kb of keys){
    const modHex=kb.key&&kb.key.n?kb.key.n.toString(16):null;
    for(const cb of cbags){
      if(modHex&&cb.cert.publicKey&&cb.cert.publicKey.n&&cb.cert.publicKey.n.toString(16)===modHex){
        key=kb.key;signerCert=cb.cert;break;
      }
    }
    if(signerCert)break;
  }
  if(!signerCert)signerCert=cbags[0].cert;
  const chain=[signerCert].concat(cbags.map(b=>b.cert).filter(c=>c!==signerCert));

  const cnAttr=signerCert.subject.getField('CN');
  const rawCn=cnAttr?String(cnAttr.value||''):'';
  const nome=rawCn.replace(/:\d{11,14}$/,'').trim()||'Titular do Certificado';
  let cpf='';
  const mCpf=rawCn.match(/:(\d{11})$/);
  if(mCpf)cpf=mCpf[1];
  const issAttr=signerCert.issuer.getField('CN')||signerCert.issuer.getField('O');
  const emissor=issAttr?String(issAttr.value||''):'ICP-Brasil';
  const validoDe=signerCert.validity&&signerCert.validity.notBefore?new Date(signerCert.validity.notBefore):null;
  const validoAte=signerCert.validity&&signerCert.validity.notAfter?new Date(signerCert.validity.notAfter):null;
  const agora=new Date();
  const expirado=!!(validoAte&&agora>validoAte);
  const aindaNaoValido=!!(validoDe&&agora<validoDe);

  return {tipo:'a1',key,cert:signerCert,chain,nome,rawCn,cpf,emissor,validoDe,validoAte,expirado,aindaNaoValido};
}

function buildCadesCms(dados,sA1,quando){
  const forge=getForge();
  if(!forge)throw new Error('Módulo criptográfico indisponível.');
  const asn1=forge.asn1;
  const oid=o=>asn1.create(asn1.Class.UNIVERSAL,asn1.Type.OID,false,asn1.oidToDer(o).getBytes());
  const seq=v=>asn1.create(asn1.Class.UNIVERSAL,asn1.Type.SEQUENCE,true,v);
  const set=v=>asn1.create(asn1.Class.UNIVERSAL,asn1.Type.SET,true,v);
  const nul=()=>asn1.create(asn1.Class.UNIVERSAL,asn1.Type.NULL,false,'');
  const oct=b=>asn1.create(asn1.Class.UNIVERSAL,asn1.Type.OCTETSTRING,false,b);
  const algId=o=>seq([oid(o),nul()]);

  const mdContent=forge.md.sha256.create();
  mdContent.update(b2s(dados));
  const contentHash=mdContent.digest().getBytes();

  const certAsn1=forge.pki.certificateToAsn1(sA1.cert);
  const certDer=asn1.toDer(certAsn1).getBytes();
  const mdCert=forge.md.sha256.create();
  mdCert.update(certDer);
  const certHash=mdCert.digest().getBytes();

  const issuerAsn1=forge.pki.distinguishedNameToAsn1(sA1.cert.issuer);
  const dirName=asn1.create(asn1.Class.CONTEXT_SPECIFIC,4,true,[issuerAsn1]);
  const generalNames=seq([dirName]);
  let serialHex=sA1.cert.serialNumber||'00';
  if(serialHex.length%2!==0)serialHex='0'+serialHex;
  let serialBytes=forge.util.hexToBytes(serialHex);
  if(serialBytes.charCodeAt(0)&0x80)serialBytes='\x00'+serialBytes;
  const serialInt=asn1.create(asn1.Class.UNIVERSAL,asn1.Type.INTEGER,false,serialBytes);
  const issuerSerial=seq([generalNames,serialInt]);

  const essCertIdV2=seq([oct(certHash),issuerSerial]);
  const signingCertV2=seq([seq([essCertIdV2])]);

  const d=quando||new Date();
  const attr=(o,valNode)=>seq([oid(o),set([valNode])]);
  const rawAttrs=[
    attr('1.2.840.113549.1.9.3',oid('1.2.840.113549.1.7.1')),
    attr('1.2.840.113549.1.9.5',asn1.create(asn1.Class.UNIVERSAL,asn1.Type.UTCTIME,false,asn1.dateToUtcTime(d))),
    attr('1.2.840.113549.1.9.4',oct(contentHash)),
    attr('1.2.840.113549.1.9.16.2.47',signingCertV2),
  ];
  const sortedAttrs=rawAttrs
    .map(node=>({node,der:asn1.toDer(node).getBytes()}))
    .sort((a,b)=>(a.der<b.der?-1:a.der>b.der?1:0))
    .map(x=>x.node);

  const attrsSetDer=asn1.toDer(set(sortedAttrs)).getBytes();
  const mdAttrs=forge.md.sha256.create();
  mdAttrs.update(attrsSetDer);
  const sigBytes=sA1.key.sign(mdAttrs,'RSASSA-PKCS1-V1_5');

  const signerInfo=seq([
    asn1.create(asn1.Class.UNIVERSAL,asn1.Type.INTEGER,false,'\x01'),
    seq([issuerAsn1,serialInt]),
    algId('2.16.840.1.101.3.4.2.1'),
    asn1.create(asn1.Class.CONTEXT_SPECIFIC,0,true,sortedAttrs),
    algId('1.2.840.113549.1.1.1'),
    oct(sigBytes),
  ]);
  const certNodes=sA1.chain.map(c=>forge.pki.certificateToAsn1(c));
  const signedData=seq([
    asn1.create(asn1.Class.UNIVERSAL,asn1.Type.INTEGER,false,'\x01'),
    set([algId('2.16.840.1.101.3.4.2.1')]),
    seq([oid('1.2.840.113549.1.7.1')]),
    asn1.create(asn1.Class.CONTEXT_SPECIFIC,0,true,certNodes),
    set([signerInfo]),
  ]);
  const contentInfo=seq([
    oid('1.2.840.113549.1.7.2'),
    asn1.create(asn1.Class.CONTEXT_SPECIFIC,0,true,[signedData]),
  ]);
  return s2b(asn1.toDer(contentInfo).getBytes());
}

function assinarPdfA1(bytes,sA1,quando){
  sA1=sA1||sessA1;
  if(!sA1)throw new Error('Carregue seu certificado A1 (.pfx/.p12) primeiro.');
  const q=quando||new Date();
  const prep=preparar(bytes,{
    nome:sA1.nome,
    subFilter:'/ETSI.CAdES.detached',
    motivo:'Documento assinado digitalmente (ICP-Brasil A1)',
    quando:q
  });
  const cms=buildCadesCms(dadosAssinaveis(prep),sA1,q);
  return embutir(prep,cms);
}

/* ---------- comunicação BirdID (quando ligado no Supabase) ---------- */
async function chamar(acao,extra){
  const sb=typeof window!=='undefined'&&window.PX&&window.PX.sb;
  if(!sb)throw {msg:'BirdID em nuvem ainda não está conectado ao servidor.',semCadastro:true};
  let r;try{r=await sb.functions.invoke('birdid',{body:Object.assign({acao},extra||{})})}catch(e){throw {msg:'BirdID em nuvem ainda não está conectado ao servidor.',semCadastro:true}}
  if(r.error){let corpo=null;try{corpo=r.error.context&&typeof r.error.context.json==='function'?await r.error.context.json():null}catch(e){}
    const st=r.error.context&&r.error.context.status;
    if(corpo&&corpo.erro)throw {msg:corpo.erro,st,sessao:corpo.sessao,semCadastro:corpo.semCadastro};
    if(st===404||/FunctionsFetchError|FunctionsRelayError/.test(String(r.error.name||'')))throw {msg:'BirdID em nuvem ainda não está conectado ao servidor.',semCadastro:true};
    throw {msg:'Não consegui falar com o servidor.',st}}
  return r.data||{};
}
function sessao(){try{const o=JSON.parse(sessionStorage.getItem(SESS)||'null');if(o&&o.token&&o.expira>Date.now()+60000)return o}catch(e){}return null}
function guardar(o){try{sessionStorage.setItem(SESS,JSON.stringify(o))}catch(e){}}
function esquecer(){try{sessionStorage.removeItem(SESS)}catch(e){}}
function metodoSalvo(){try{return localStorage.getItem(METK)||'a1'}catch(e){return 'a1'}}
function salvarMetodo(m){try{localStorage.setItem(METK,m)}catch(e){}}
function horasAteFimDoDia(){const a=new Date(),f=new Date(a);f.setHours(23,59,0,0);return Math.max(1,Math.ceil((f-a)/3600000))}

/* ---------- Visual sofisticado Mut (marfim/dourado/café — ZERO azul) ---------- */
const css=[
'dialog.pxb{border:0;border-radius:18px;padding:0;max-width:460px;width:94vw;box-shadow:0 18px 50px rgba(35,22,10,.32);font-family:inherit;background:var(--card,#fffdf8);color:var(--ink,#3b2a1a)}',
'dialog.pxb::backdrop{background:rgba(28,18,8,.46);backdrop-filter:blur(2px)}',
'dialog.pxb .in{padding:22px 22px 18px}',
'dialog.pxb h3{margin:0 0 4px;font-size:19px;font-weight:600;color:var(--ink,#3b2a1a);letter-spacing:.01em}',
'dialog.pxb .sub{margin:0 0 14px;font-size:13px;line-height:1.45;color:var(--mut,#7a6450)}',
'dialog.pxb p{margin:0 0 10px;font-size:13.5px;line-height:1.45;color:var(--mut,#6b5844)}',
'dialog.pxb label{display:block;font-size:12.5px;font-weight:600;margin:10px 0 4px;color:var(--ink,#5a4326)}',
'dialog.pxb input,dialog.pxb select{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--line,#e6d8bc);border-radius:10px;font-size:15px;font-family:inherit;background:var(--bg,#f6f1ea);color:var(--ink,#3b2a1a)}',
'dialog.pxb input[type=file]{padding:8px 10px;font-size:13.5px}',
'dialog.pxb input:focus,dialog.pxb select:focus{outline:2px solid var(--gold,#a8823a);border-color:var(--gold,#a8823a)}',
'dialog.pxb .cod{letter-spacing:6px;text-align:center;font-size:22px}',
'dialog.pxb .opts{display:flex;flex-direction:column;gap:8px;margin:12px 0 14px}',
'dialog.pxb .opt{display:flex;flex-direction:column;gap:3px;text-align:left;width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--line,#e6d8bc);background:var(--bg,#f6f1ea);color:var(--ink,#3b2a1a);cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s}',
'dialog.pxb .opt:hover:not(.dis){border-color:var(--gold,#a8823a)}',
'dialog.pxb .opt.sel{border-color:var(--gold,#a8823a);box-shadow:0 0 0 2px color-mix(in srgb,var(--gold,#a8823a) 24%,transparent);background:var(--card,#fffdf8)}',
'dialog.pxb .opt.dis{opacity:.56;cursor:default}',
'dialog.pxb .optTop{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}',
'dialog.pxb .optT{font-size:14.5px;font-weight:600;color:var(--ink,#3b2a1a)}',
'dialog.pxb .optD{font-size:12.5px;line-height:1.38;color:var(--mut,#7a6450)}',
'dialog.pxb .bdg{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--gold,#a8823a) 16%,transparent);color:var(--gold,#a8823a);white-space:nowrap}',
'dialog.pxb .bdg.mut{background:color-mix(in srgb,var(--mut,#7a6450) 14%,transparent);color:var(--mut,#7a6450)}',
'dialog.pxb .panel{padding:12px 14px;border-radius:12px;border:1px solid var(--line,#e6d8bc);background:var(--bg,#f6f1ea);margin-top:4px}',
'dialog.pxb .certCard{padding:10px 12px;border-radius:10px;border:1px solid var(--line,#e6d8bc);background:var(--card,#fffdf8);font-size:13px;line-height:1.45}',
'dialog.pxb .certCard b{color:var(--ink,#3b2a1a)}',
'dialog.pxb .warn{margin-top:8px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--late,#b5462e) 12%,transparent);color:var(--late,#b5462e);font-size:12.5px;line-height:1.35}',
'dialog.pxb .tip{font-size:12px;line-height:1.4;color:var(--mut,#7a6450);margin-top:8px}',
'dialog.pxb .steps{margin:6px 0 10px 18px;padding:0;font-size:13px;line-height:1.5;color:var(--ink,#3b2a1a)}',
'dialog.pxb .steps li{margin-bottom:4px}',
'dialog.pxb .lnk{color:var(--gold,#a8823a);font-weight:600;text-decoration:underline;text-underline-offset:2px}',
'dialog.pxb .row{display:flex;gap:8px;justify-content:flex-end;align-items:center;flex-wrap:wrap;margin-top:16px}',
'dialog.pxb .row.between{justify-content:space-between}',
'dialog.pxb button,dialog.pxb a.btn{border:1px solid var(--line,#e6d8bc);border-radius:10px;padding:9px 15px;font-size:14px;font-family:inherit;cursor:pointer;background:var(--bg,#f6f1ea);color:var(--ink,#4a3322);text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px}',
'dialog.pxb button.pri,dialog.pxb a.btn.pri{border-color:var(--gold,#a8823a);background:var(--gold,#a8823a);color:#fff;font-weight:600}',
'dialog.pxb button.ghost{border-color:transparent;background:transparent;color:var(--mut,#7a6450);padding:8px 10px;font-size:13px}',
'dialog.pxb button.sm{padding:6px 11px;font-size:12.5px}',
'dialog.pxb button:disabled{opacity:.55;cursor:default}',
'dialog.pxb .err{color:var(--late,#a33a2a);font-size:13px;margin-top:8px;min-height:1em}',
'dialog.pxb .ok{color:#4f7a3a;font-size:13.5px}',
'#mutA1Pill{position:fixed;left:16px;bottom:16px;z-index:9990;display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;border:1px solid var(--line,#e6d8bc);background:var(--card,#fffdf8);color:var(--ink,#4a3322);box-shadow:0 6px 20px rgba(35,22,10,.16);font-family:inherit;font-size:12.5px;cursor:pointer}',
'#mutA1Pill .dot{width:8px;height:8px;border-radius:50%;background:var(--gold,#a8823a);display:inline-block}',
'#mutA1Pill .tr{color:var(--gold,#a8823a);font-weight:600}',
'@media print{#mutA1Pill{display:none!important}}'
].join('\n');

function estilo(){if(typeof document==='undefined'||document.getElementById('pxbCss'))return;const s=document.createElement('style');s.id='pxbCss';s.textContent=css;document.head.appendChild(s)}
function janela(html){estilo();let d=document.getElementById('pxbDlg');if(!d){d=document.createElement('dialog');d.id='pxbDlg';d.className='pxb';document.body.appendChild(d)}
  d.innerHTML='<div class="in">'+html+'</div>';if(!d.open)try{d.showModal()}catch(e){d.setAttribute('open','')}return d}
function fechar(){if(typeof document==='undefined')return;const d=document.getElementById('pxbDlg');if(d&&d.open)try{d.close()}catch(e){d.removeAttribute('open')}}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function mascaraCpf(v){const d=String(v).replace(/\D/g,'').slice(0,11);return d.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2')}

function atualizarPill(){
  if(typeof document==='undefined')return;
  let el=document.getElementById('mutA1Pill');
  if(!sessA1){if(el)el.remove();return}
  estilo();
  if(!el){
    el=document.createElement('button');
    el.type='button';el.id='mutA1Pill';
    el.title='Gerenciar certificado A1 ou trocar método de assinatura';
    el.addEventListener('click',()=>abrirGerenciarA1());
    document.body.appendChild(el);
  }
  const pri=String(sessA1.nome||'A1').split(/\s+/).slice(0,2).join(' ');
  el.innerHTML='<span class="dot"></span><span>A1 · '+esc(pri)+'</span><span class="tr">Trocar</span>';
}

function limparA1(){sessA1=null;atualizarPill()}

function abrirGerenciarA1(){
  if(!sessA1)return;
  const val=sessA1.validoAte?fmtBr(sessA1.validoAte):'—';
  const d=janela('<h3>Certificado A1 ativo</h3>'+
    '<p class="sub">Carregado apenas na memória desta aba. Ao fechar a aba, ele é apagado automaticamente.</p>'+
    '<div class="certCard"><b>'+esc(sessA1.nome)+'</b><br>Emissor: '+esc(sessA1.emissor)+'<br>Validade: '+esc(val)+(sessA1.cpf?' · CPF '+esc(mascaraCpf(sessA1.cpf)):'')+'</div>'+
    (sessA1.expirado?'<div class="warn">Atenção: este certificado está vencido.</div>':'')+
    '<div class="row between"><button type="button" id="pxbRem">Remover da memória</button>'+
    '<div style="display:flex;gap:8px"><button type="button" id="pxbMet">Trocar método</button><button type="button" class="pri" id="pxbFec">Fechar</button></div></div>');
  d.querySelector('#pxbFec').onclick=()=>fechar();
  d.querySelector('#pxbRem').onclick=()=>{limparA1();fechar();try{(window.toast||console.log)('Certificado A1 removido da memória')}catch(e){}};
  d.querySelector('#pxbMet').onclick=()=>{limparA1();salvarMetodo('menu');fechar();try{(window.toast||console.log)('Na próxima assinatura você poderá escolher o método')}catch(e){}};
}

/* ---------- Carimbo visual no rodapé de cada página ---------- */
function carimbo(doc,s){
  s=s||sessA1||sessao();if(!doc||!s)return;
  const n=doc.getNumberOfPages(),a=new Date(),quando=fmtBrHora(a);
  const rotulo=s.tipo==='a1'?'Certificado ICP-Brasil A1':'Certificado ICP-Brasil (BirdID)';
  const txt='Assinado digitalmente'+(s.nome?' por '+s.nome:'')+' · '+rotulo+' · '+quando+' · Confira em validar.iti.gov.br';
  const linhas=['Assinado digitalmente'+(s.nome?' por '+s.nome:''),rotulo+' · '+quando,'Confira em validar.iti.gov.br'];
  for(let i=1;i<=n;i++){doc.setPage(i);const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();const ar=doc.__pxAss&&doc.__pxAss[i];
    doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120,100,80);
    if(ar)linhas.forEach((l,k)=>doc.text(l,W/2,ar.top+2.5+k*3.4,{align:'center',maxWidth:90}));
    else doc.text(txt,W/2,H-5,{align:'center',maxWidth:W-16})}
  doc.setTextColor(0,0,0);
}

/* ---------- Fluxo BirdID em nuvem (quando ligado no servidor) ---------- */
function entrarBirdId(){
  const s=sessao();if(s)return Promise.resolve(s);
  return new Promise(res=>{
    let cpf='';try{cpf=localStorage.getItem(CPFK)||''}catch(e){}
    const d=janela('<h3>Assinar com BirdID</h3><p>Digite o código do app BirdID do seu celular. Vale para assinar tudo até o fim do dia.</p>'+
      '<div id="pxbCpfBox"'+(cpf?' hidden':'')+'><label for="pxbCpf">Seu CPF (só na primeira vez)</label><input id="pxbCpf" inputmode="numeric" autocomplete="off" value="'+esc(mascaraCpf(cpf))+'" placeholder="000.000.000-00"></div>'+
      (cpf?'<p class="sub" id="pxbCpfLin" style="margin:0 0 6px">CPF final '+esc(cpf.slice(-4,-2)+'-'+cpf.slice(-2))+' · <button type="button" id="pxbTroca" style="background:none;border:0;padding:0;width:auto;min-height:0;text-decoration:underline;cursor:pointer;color:inherit;font:inherit">trocar</button></p>':'')+
      '<label for="pxbCod">Código do app BirdID</label><input id="pxbCod" class="cod" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="······">'+
      '<div class="err" id="pxbErr"></div>'+
      '<div class="row"><button type="button" id="pxbCan">Cancelar</button><button type="button" class="pri" id="pxbOk">Assinar</button></div>');
    const $=id=>d.querySelector('#'+id);let fim=false;
    const sair=v=>{if(fim)return;fim=true;fechar();res(v)};
    $('pxbCpf').addEventListener('input',e=>{e.target.value=mascaraCpf(e.target.value)});
    if($('pxbTroca'))$('pxbTroca').onclick=()=>{$('pxbCpfBox').hidden=false;$('pxbCpfLin').remove();$('pxbCpf').value='';$('pxbCpf').focus()};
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
        if(r.certificados.length>1){cert=await escolherCertBird(r.certificados);if(!cert){sair(null);return}}
        const o={tipo:'birdid',token:r.token,expira:r.expira,alias:cert.alias,nome:cert.nome||''};guardar(o);sair(o);
      }catch(e){$('pxbOk').disabled=false;$('pxbOk').textContent='Assinar';$('pxbErr').textContent=e&&e.msg||'Não deu certo. Tente de novo.';$('pxbCod').value='';$('pxbCod').focus()}
    };
    $('pxbOk').onclick=ir;$('pxbCod').addEventListener('keydown',e=>{if(e.key==='Enter')ir()});
  });
}
function escolherCertBird(lista){return new Promise(res=>{
  const d=janela('<h3>Qual certificado?</h3><p>Seu BirdID tem mais de um certificado.</p>'+
    '<select id="pxbSel">'+lista.map((c,i)=>'<option value="'+i+'">'+esc(c.nome||c.alias)+'</option>').join('')+'</select>'+
    '<div class="row"><button type="button" id="pxbCan">Cancelar</button><button type="button" class="pri" id="pxbOk">Usar este</button></div>');
  d.querySelector('#pxbCan').onclick=()=>res(null);d.querySelector('#pxbOk').onclick=()=>res(lista[+d.querySelector('#pxbSel').value]);
})}
function aguarde(titulo,txt){janela('<h3>'+esc(titulo)+'</h3><p class="ok">'+esc(txt)+'</p>')}

async function assinarPdf(bytes,s){
  if(s&&s.tipo==='a1')return assinarPdfA1(bytes,s);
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

/* ---------- Guias rápidos em 1 passo (BirdID sem servidor / VIDaaS CFM) ---------- */
function mostrarGuiaBirdId(){
  return new Promise(res=>{
    const d=janela('<h3>PDF pronto para assinar no BirdID</h3>'+
      '<p class="sub">O arquivo já foi baixado no seu aparelho. Finalize em 1 passo com seu certificado BirdID:</p>'+
      '<ol class="steps">'+
        '<li>Abra o <b>Assine Online (BirdID)</b> ou o <b>BirdID Desktop</b> com o PDF que acabou de baixar.</li>'+
        '<li>Aprove a assinatura no app <b>BirdID</b> no celular e salve o PDF assinado.</li>'+
        '<li>Validação oficial disponível em <a class="lnk" href="https://validar.iti.gov.br/" target="_blank" rel="noopener">validar.iti.gov.br</a>.</li>'+
      '</ol>'+
      '<div class="row between">'+
        '<a class="btn pri" href="https://assine.online/" target="_blank" rel="noopener">Abrir Assine Online (BirdID) ↗</a>'+
        '<button type="button" id="pxbOk">Concluir</button>'+
      '</div>');
    const sair=()=>{fechar();res(true)};
    d.querySelector('#pxbOk').onclick=sair;
    d.addEventListener('cancel',e=>{e.preventDefault();sair()},{once:true});
  });
}

function mostrarGuiaVidaas(){
  return new Promise(res=>{
    const d=janela('<h3>PDF pronto para assinar com VIDaaS (CFM)</h3>'+
      '<p class="sub">O arquivo já foi baixado. Assine gratuitamente usando o certificado digital em nuvem do CFM:</p>'+
      '<ol class="steps">'+
        '<li>Se ainda não tem o certificado gratuito do CFM, solicite no portal oficial (gratuito para médicos em dia com o CRM).</li>'+
        '<li>Abra o PDF baixado no assinador <b>VIDaaS / CFM</b> e confirme a assinatura pelo app no celular.</li>'+
        '<li>Validação oficial disponível em <a class="lnk" href="https://validar.iti.gov.br/" target="_blank" rel="noopener">validar.iti.gov.br</a>.</li>'+
      '</ol>'+
      '<div class="row between">'+
        '<a class="btn pri" href="https://certificadodigital.cfm.org.br/" target="_blank" rel="noopener">Certificado gratuito do CFM ↗</a>'+
        '<button type="button" id="pxbOk">Concluir</button>'+
      '</div>');
    const sair=()=>{fechar();res(true)};
    d.querySelector('#pxbOk').onclick=sair;
    d.addEventListener('cancel',e=>{e.preventDefault();sair()},{once:true});
  });
}

/* ---------- Modal multiopção de assinatura ---------- */
function abrirModalEscolha(opcoes){
  const mostrarMemed=false;
  const saved=metodoSalvo();
  let atual=(saved==='birdid'||saved==='vidaas'||saved==='a1')?saved:'a1';

  return new Promise(res=>{
    let fim=false;
    const sair=v=>{if(fim)return;fim=true;fechar();res(v)};

    function render(){
      const a1Info=sessA1?('<div class="certCard"><b>'+esc(sessA1.nome)+'</b><br>Emissor: '+esc(sessA1.emissor)+' · Validade: '+esc(fmtBr(sessA1.validoAte)||'—')+'</div>'+
        (sessA1.expirado?'<div class="warn">Este certificado está vencido. Troque por um certificado A1 válido antes de assinar.</div>':'')+
        (sessA1.aindaNaoValido?'<div class="warn">Este certificado ainda não entrou em vigência.</div>':'')+
        '<div style="margin-top:8px;display:flex;justify-content:flex-end"><button type="button" class="sm" id="pxbTrocarA1">Trocar / Remover certificado</button></div>')
      :(a1Guardado?('<div class="certCard"><b>Certificado guardado neste aparelho</b><br>'+esc(a1Guardado.nome||'Certificado A1')+'</div>'+
        '<label for="pxbPass">Senha do certificado</label>'+
        '<input type="password" id="pxbPass" autocomplete="off" placeholder="Digite a senha do seu A1">'+
        '<div style="margin-top:8px;display:flex;justify-content:flex-end"><button type="button" class="sm" id="pxbEsqA1">Trocar ou tirar o arquivo</button></div>'+
        '<p class="tip">A senha não fica guardada: você digita a cada vez que abre o sistema.</p>')
      :('<label for="pxbFile" style="margin-top:0">Arquivo do certificado (.pfx ou .p12)</label>'+
        '<input type="file" id="pxbFile" accept=".pfx,.p12,application/x-pkcs12">'+
        '<label for="pxbPass">Senha do certificado</label>'+
        '<input type="password" id="pxbPass" autocomplete="off" placeholder="Digite a senha do seu A1">'+
        '<label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="pxbLembra" checked style="width:auto;min-height:0"> Guardar o arquivo neste aparelho (a senha nunca fica guardada)</label>'+
        '<p class="tip">O certificado não vai para nenhum servidor. Em computador usado por outras pessoas, desmarque a opção acima.</p>'));

      let painel='',txtPri='Assinar agora';
      if(atual==='a1'){
        painel='<div class="panel">'+a1Info+'</div>';
        txtPri=sessA1?'Assinar agora':'Carregar e assinar';
      }else if(atual==='birdid'){
        painel='<div class="panel"><p style="margin:0">Use seu certificado em nuvem <b>BirdID (Soluti)</b>. Se a conexão direta estiver ativa, você informa o código do app aqui mesmo; caso contrário, o PDF é baixado pronto para assinar em 1 passo.</p></div>';
        txtPri='Continuar com BirdID';
      }else if(atual==='vidaas'){
        painel='<div class="panel"><p style="margin:0 0 8px">O <b>CFM</b> oferece gratuitamente o certificado ICP-Brasil em nuvem <b>VIDaaS</b> para médicos em dia com o CRM.</p>'+
          '<a class="lnk" href="https://certificadodigital.cfm.org.br/" target="_blank" rel="noopener">Solicitar certificado gratuito no portal do CFM ↗</a></div>';
        txtPri='Baixar PDF para VIDaaS';
      }

      const memedHtml=mostrarMemed?('<div class="opt dis" aria-disabled="true">'+
        '<div class="optTop"><span class="optT">Memed</span><span class="bdg mut">Em breve</span></div>'+
        '<span class="optD">Prescrição digital integrada</span></div>'):'';

      const d=janela('<h3>Assinatura Digital</h3>'+
        '<p class="sub">Escolha o certificado ICP-Brasil que você já utiliza:</p>'+
        '<div class="opts">'+
          '<button type="button" class="opt '+(atual==='a1'?'sel':'')+'" data-m="a1">'+
            '<div class="optTop"><span class="optT">Certificado A1 (.pfx / .p12)</span><span class="bdg">Grátis · 1 clique</span></div>'+
            '<span class="optD">Assina direto no navegador com validade ICP-Brasil (ITI).</span>'+
          '</button>'+
          '<button type="button" class="opt '+(atual==='birdid'?'sel':'')+'" data-m="birdid">'+
            '<div class="optTop"><span class="optT">BirdID (nuvem — Soluti)</span><span class="bdg mut">Em nuvem</span></div>'+
            '<span class="optD">Certificado ICP-Brasil no app BirdID do celular.</span>'+
          '</button>'+
          '<button type="button" class="opt '+(atual==='vidaas'?'sel':'')+'" data-m="vidaas">'+
            '<div class="optTop"><span class="optT">VIDaaS · Certificado gratuito do CFM</span><span class="bdg">Gratuito (CFM)</span></div>'+
            '<span class="optD">Para quem ainda não tem certificado · Gratuito para médicos em dia com o CRM.</span>'+
          '</button>'+
          memedHtml+
        '</div>'+
        painel+
        '<div class="err" id="pxbErr"></div>'+
        '<div class="row between">'+
          '<button type="button" class="ghost" id="pxbSem">Baixar sem assinar</button>'+
          '<div style="display:flex;gap:8px">'+
            '<button type="button" id="pxbCan">Cancelar</button>'+
            '<button type="button" class="pri" id="pxbGo">'+esc(txtPri)+'</button>'+
          '</div>'+
        '</div>');

      d.querySelectorAll('.opt[data-m]').forEach(b=>{
        b.onclick=()=>{atual=b.dataset.m;render()};
      });
      const btTr=d.querySelector('#pxbTrocarA1');
      if(btTr)btTr.onclick=()=>{limparA1();a1Esquecer().then(render)};
      const btEs=d.querySelector('#pxbEsqA1');
      if(btEs)btEs.onclick=()=>{a1Esquecer().then(render)};
      d.querySelector('#pxbCan').onclick=()=>sair({acao:'cancelar'});
      d.querySelector('#pxbSem').onclick=()=>sair({acao:'sem-assinar'});
      d.addEventListener('cancel',e=>{e.preventDefault();sair({acao:'cancelar'})},{once:true});

      const ir=async()=>{
        const errEl=d.querySelector('#pxbErr');
        const goBtn=d.querySelector('#pxbGo');
        errEl.textContent='';
        if(atual==='a1'){
          if(!sessA1){
            const inpF=d.querySelector('#pxbFile');
            const inpP=d.querySelector('#pxbPass');
            const file=inpF&&inpF.files&&inpF.files[0];
            if(!file&&!a1Guardado){errEl.textContent='Selecione o arquivo .pfx ou .p12 do seu certificado A1.';return}
            const senha=inpP?inpP.value:'';
            if(!senha){errEl.textContent='Digite a senha do certificado A1.';if(inpP)inpP.focus();return}
            goBtn.disabled=true;goBtn.textContent='Validando…';
            try{
              const buf=file?await file.arrayBuffer():a1Guardado.buf;
              sessA1=carregarPfx(buf,senha);
              atualizarPill();
              const lem=d.querySelector('#pxbLembra');
              if(file&&lem&&lem.checked)await a1Guardar(file.name,buf);
            }catch(e){
              goBtn.disabled=false;goBtn.textContent='Carregar e assinar';
              errEl.textContent=(e&&e.message)||'Não consegui ler o certificado.';
              return;
            }
          }
          salvarMetodo('a1');
          sair({acao:'a1'});
        }else if(atual==='birdid'){
          salvarMetodo('birdid');
          sair({acao:'birdid'});
        }else if(atual==='vidaas'){
          salvarMetodo('vidaas');
          sair({acao:'vidaas'});
        }
      };
      d.querySelector('#pxbGo').onclick=ir;
      const inpP=d.querySelector('#pxbPass');
      if(inpP)inpP.addEventListener('keydown',e=>{if(e.key==='Enter')ir()});
    }
    a1Ler().then(render,render);
  });
}

/* ---------- Fluxo completo: escolher/assinar/baixar ---------- */
async function assinarEBaixar(doc,nomeArquivo,salvar,aviso,opcoes){
  aviso=aviso||(t=>{try{(window.toast||console.log)(t)}catch(e){}});
  opcoes=opcoes||{};
  const nomeParaAssinar=nomeArquivo.replace(/ - assinado\.pdf$/,' - para assinar.pdf');
  const nomeSemAss=nomeArquivo.replace(/ - assinado\.pdf$/,'.pdf');

  // Atalho 1 clique: se A1 já está carregado na memória e é o método ativo (e não está vencido)
  if(!opcoes.forcarMenu&&metodoSalvo()==='a1'&&sessA1&&!sessA1.expirado){
    try{
      aguarde('Assinando com Certificado A1','Aplicando assinatura digital ICP-Brasil…');
      carimbo(doc,sessA1);
      const ass=assinarPdfA1(new Uint8Array(doc.output('arraybuffer')),sessA1);
      fechar();
      await salvar(nomeArquivo,new Blob([ass],{type:'application/pdf'}));
      atualizarPill();
      aviso('PDF assinado com Certificado A1 (ICP-Brasil)');
      return true;
    }catch(e){
      fechar();
      aviso((e&&e.message)||'Não consegui assinar com o certificado A1.');
      return false;
    }
  }

  const escolha=await abrirModalEscolha(opcoes);
  if(!escolha||escolha.acao==='cancelar')return false;

  if(escolha.acao==='sem-assinar'){
    try{
      await salvar(nomeSemAss,doc.output('blob'));
      aviso('PDF baixado sem assinatura digital');
      return true;
    }catch(e){aviso('Download cancelado');return false}
  }

  if(escolha.acao==='a1'){
    try{
      aguarde('Assinando com Certificado A1','Aplicando assinatura digital ICP-Brasil…');
      carimbo(doc,sessA1);
      const ass=assinarPdfA1(new Uint8Array(doc.output('arraybuffer')),sessA1);
      fechar();
      await salvar(nomeArquivo,new Blob([ass],{type:'application/pdf'}));
      atualizarPill();
      aviso('PDF assinado com Certificado A1 (ICP-Brasil)');
      return true;
    }catch(e){
      fechar();
      aviso((e&&e.message)||'Não consegui assinar com o certificado A1.');
      return false;
    }
  }

  if(escolha.acao==='birdid'){
    let pronto=false;
    if(sessao()){pronto=true}
    else{
      try{const st=await chamar('status');pronto=!!(st&&st.pronto)}
      catch(e){pronto=false}
    }
    if(!pronto){
      try{await salvar(nomeParaAssinar,doc.output('blob'))}catch(e){aviso('Download cancelado');return false}
      await mostrarGuiaBirdId();
      return true;
    }
    let carimbou=false;
    for(let tent=0;tent<2;tent++){
      const s=await entrarBirdId();if(!s)return false;
      aguarde('Assinar com BirdID','Assinando com BirdID…');
      try{
        if(!carimbou){carimbo(doc,s);carimbou=true}
        const ass=await assinarPdf(new Uint8Array(doc.output('arraybuffer')),s);
        fechar();
        await salvar(nomeArquivo,new Blob([ass],{type:'application/pdf'}));
        aviso('PDF assinado com BirdID');
        return true;
      }catch(e){fechar();
        if(e&&(e.sessao===false||e.st===401)&&tent===0){esquecer();continue}
        aviso((e&&e.msg)||'Não consegui assinar com BirdID. Tente de novo.');return false}
    }
    return false;
  }

  if(escolha.acao==='vidaas'){
    if(typeof vidaasHandler==='function'){
      return await vidaasHandler({doc,nomeArquivo,salvar,aviso,preparar,resumo,embutir,carimbo});
    }
    try{await salvar(nomeParaAssinar,doc.output('blob'))}catch(e){aviso('Download cancelado');return false}
    await mostrarGuiaVidaas();
    return true;
  }

  return false;
}

function sairBirdId(){const s=sessao();esquecer();if(s)chamar('sair',{token:s.token}).catch(()=>{})}
function configurarVidaas(fn){vidaasHandler=typeof fn==='function'?fn:null}

const api={
  entrar:entrarBirdId,
  sessao,
  sessaoA1:()=>sessA1,
  carregarPfx,
  limparA1,
  carimbo,
  assinarPdf,
  assinarPdfA1,
  assinarEBaixar,
  abrirMenu:(doc,nome,salvar,aviso,opc)=>assinarEBaixar(doc,nome,salvar,aviso,Object.assign({},opc,{forcarMenu:true})),
  configurarVidaas,
  sair:sairBirdId,
  _preparar:preparar,
  _resumo:resumo,
  _embutir:embutir,
  _temCades:temCades,
  _buildCadesCms:buildCadesCms
};
if(typeof window!=='undefined'){window.pxBirdId=api;window.mutAssinatura=api}
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
