/* ===== Mut PrescrIA (25/12/2026): busca de remédio no alto da Prescrição.
   Escreve o começo do nome, escolhe, e a receita já vem com remédio, concentração, via, quantidade e modo de usar.
   Fontes: 1) o que a própria conta já prescreveu ou salvou; 2) lista Anvisa/CMED (medicamentos-anvisa.json);
   3) posologia de bula (posologia.json), sempre editável. Só acrescenta: nada da tela antiga foi tirado.
   Para trocar o nome da busca, mude só a linha NOME. ===== */
(function(){
'use strict';
if(window.MutReceita)return;
const NOME='Mut Receita';
const VER='20261225c';

const A=()=>window.pxRxApi||null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const Q=(s,r)=>(r||document).querySelector(s);
const vis=e=>!!(e&&e.offsetParent);
const celu=()=>innerWidth<=900;
const num=n=>String(Math.round(n*1000)/1000).replace('.',',');
const mil=n=>n>=1000?String(Math.round(n*1000)/1000).replace('.',',').replace(/^(\d+)/,m=>m.replace(/\B(?=(\d{3})+$)/g,'.')):num(n);
function pode(){try{const P=window.PX;if(!P||!P.pronto)return false;const em=String(P.email||'').toLowerCase().trim();
  const s=document.getElementById('perfil');if(s&&s.value!=='med')return false;
  return em==='nandanq.cabral@gmail.com'||!!(P.status&&P.status.admin)}catch(e){return false}}

/* ---------- como a lista da Anvisa/CMED escreve: concentração, forma, via, embalagem ---------- */
const TOK='COM|CAP|DRG|DRÁGEA|SOL|SUS|XPE|CREM|POM|GEL|PO|PÓ|GRAN|LOC|EMU|ADES|DIA|PAS|PAST|SUP|OVL|ELX|XAMP|SHAMP|SAB|SPR|TINT|OLEO|ÓLEO|L|ANEL|IMPL|GOMA|ESM|PASTA|AER|LIQ|DISP|LIT|KIT';
const RXF=new RegExp('(^|\\s)(?:'+TOK+')(?=\\s|$)');
function separa(c){const s=' '+String(c||'').toUpperCase().replace(/\s+/g,' ').trim();const m=s.match(RXF);
  if(!m)return {conc:/\d/.test(s)?s.trim():'',f:/\d/.test(s)?'':s.trim()};
  return {conc:s.slice(0,m.index).trim(),f:s.slice(m.index).trim()}}
function concLeg(c){return String(c||'').replace(/\s*PCC\b/gi,'%').replace(/(\d)\.(\d{1,2})(?!\d)/g,'$1,$2').replace(/\b(\d{1,3})(\d{3})(?=\s*(?:UI|\+))/g,'$1.$2').replace(/(\d)\s*(MG|MCG|G|ML|UI|MEQ)\b/g,'$1 $2').replace(/\b(\d+),0+\b/g,'$1').replace(/\s*\/\s*/g,'/').replace(/\s*\+\s*/g,' + ').replace(/\b(MG|MCG|G|MEQ|DOSE|KG|H|CM2)\b/g,m=>m.toLowerCase()).replace(/\bML\b/g,'mL').replace(/\s+/g,' ').trim().replace(/^\(?([\d.,]+(?: \+ [\d.,]+)+)\)? (mg|mcg|g|UI)$/,(_,a,u)=>a.split(' + ').map(x=>x+' '+u).join(' + '))}
/* concentração em mg (UI fica em UI) para casar com a bula */
function forcas(c){const s=String(c||'').toUpperCase().split('/')[0];const n=[...s.replace(/(\d)\.(\d{3})(?!\d)/g,'$1$2').matchAll(/(\d+(?:[.,]\d+)?)\s*(MCG|MG|G|UI)?/g)];let ult=(s.match(/\b(MCG|MG|G|UI)\b/)||[])[1];const r=[];
  n.forEach((x,i)=>{let u=x[2];if(!u){for(let k=i+1;k<n.length;k++)if(n[k][2]){u=n[k][2];break}u=u||ult}const v=parseFloat(x[1].replace(',','.'));if(!u||!isFinite(v))return;r.push(Math.round(v*({MCG:.001,MG:1,G:1000,UI:1})[u]*1e6)/1e6)});return r}
function porMl(c){return /\/\s*(ML|G|DOSE)\b/i.test(String(c||''))}
function formaInfo(f){
  const u=' '+String(f||'').toUpperCase()+' ',h=x=>new RegExp('[\\s/(](?:'+x+')(?=[\\s/).,]|$)').test(u);
  const lp=h('LIB PROL')||h('LIB MOD')||h('LIB CONT'),rt=h('LIB RETARD');
  let t='',un='',uns='',k='',via='';
  const inj=h('INJ')||h('INFUS')||h('INJETÁVEL');
  if(inj||h('LIOF')&&!h('CAP')){k='I';t=h('SUS')?'suspensão injetável':h('PO')||h('PÓ')||h('LIOF')?'pó para solução injetável':h('EMU')?'emulsão injetável':'solução injetável';un='ampola';uns='ampolas';
    const v=[];if(h('IM'))v.push('Intramuscular (IM)');if(h('IV'))v.push('Endovenosa (EV)');if(h('SC'))v.push('Subcutânea (SC)');if(h('ID'))v.push('Intradérmica (ID)');via=v.length===1?v[0]:'';return {t,un,uns,k,via,vias:v,lp:0}}
  if(h('CAP')&&/\bOR\/VAG\b/.test(u))return {t:'cápsula',un:'cápsula',uns:'cápsulas',k:'V',via:'',vias:['Oral','Vaginal'],lp:0};
  if(h('VAG')||h('OVL')){k='V';via='Vaginal';t=h('CREM')?'creme vaginal':h('GEL')?'gel vaginal':h('OVL')?'óvulo vaginal':h('CAP')?'cápsula vaginal':'comprimido vaginal'}
  else if(h('OFT')){k='O';via='Oftálmica';t=h('POM')?'pomada oftálmica':h('GEL')?'gel oftálmico':'colírio'}
  else if(h('OTO')){k='O';via='Otológica';t='solução otológica'}
  else if(h('NAS')){k='N';via='Nasal';t=h('SPR')||h('SUS')?'spray nasal':'solução nasal'}
  else if(h('INAL')||h('AER')){k='A';via='Inalatória';t=h('CAP')?'cápsula para inalação':'para inalação'}
  else if(h('SUBL')||h('SUB-LING')){k='U';via='Sublingual';t='comprimido sublingual';un='comprimido';uns='comprimidos'}
  else if(h('ADES')||h('TRANSD')){k='D';via='Transdérmica';t=h('GEL')?'gel transdérmico':'adesivo transdérmico';un=h('GEL')?'':'adesivo';uns=un?'adesivos':''}
  else if(h('RET')||h('SUP')||h('ENEMA')){k='R';via='Retal';t=h('SUP')?'supositório':'solução retal';un=h('SUP')?'supositório':'';uns=un?'supositórios':''}
  else if(h('COM')){k='S';via='Oral';un='comprimido';uns='comprimidos';t='comprimido'+(h('ORODISP')?' orodispersível':h('MAST')?' mastigável':h('EFEV')?' efervescente':h('REV')?' revestido':'')}
  else if(h('CAP')){k='S';via='Oral';un='cápsula';uns='cápsulas';t='cápsula'}
  else if(h('DRG')||h('DRÁGEA')){k='S';via='Oral';un='drágea';uns='drágeas';t='drágea'}
  else if(h('PAS')||h('PAST')||h('GOMA')){k='P';via='Oral';t=h('GOMA')?'goma de mascar':'pastilha';un=h('GOMA')?'goma':'pastilha';uns=un+'s'}
  else if(h('XAMP')||h('SHAMP')){k='T';via='Tópica';t='xampu'}
  else if(h('SAB')){k='T';via='Tópica';t='sabonete'}
  else if(h('CREM')){k='T';via='Tópica';t='creme'}
  else if(h('POM')){k='T';via=h('BUC')?'Bucal':'Tópica';t='pomada'}
  else if(h('GEL')&&!h('OR')){k='T';via='Tópica';t='gel'}
  else if(h('LOC')){k='T';via='Tópica';t='loção'}
  else if(h('CAPI')||h('TOP')||h('DERM')){k='T';via='Tópica';t='solução tópica'}
  else if(h('GOT')){k='G';via='Oral';t='gotas'}
  else if(h('XPE')){k='L';via='Oral';t='xarope'}
  else if(h('SUS')&&(h('PO')||h('PÓ'))){k='L';via='Oral';t='pó para suspensão oral'}
  else if(h('SUS')){k='L';via='Oral';t='suspensão oral'}
  else if(h('GRAN')||h('PO')||h('PÓ')){k='L';via='Oral';t=h('GRAN')?'granulado':'pó para solução oral'}
  else if(h('SOL')&&(h('OR')||h('ORAL'))||h('ELX')){k='L';via='Oral';t='solução oral'}
  else if(h('SOL')){k='';via='';t='solução'}
  if(lp&&t)t+=' de liberação prolongada';else if(rt&&t&&k==='S')t+=' de liberação retardada';
  return {t,un,uns,k,via,vias:via?[via]:[],lp:lp?1:0}}
/* embalagem: 30 comprimidos, frasco de 20 mL, bisnaga de 30 g */
function pacote(ap,fi){const s=String(ap||'').toUpperCase();if(/EMB\s*(HOSP|FRAC|MULT)/.test(s))return '';
  if(fi.un&&'SUPD'.includes(fi.k)){const m=s.match(/\sX\s*(\d{1,3})(?!\s*(?:ML|G|MG|L|,|\.\d))\b/);const b=s.match(/\s(\d{1,2})\s+(?:BL|ENV|STR)\s[^X]*X\s*(\d{1,3})\b/);const n=b?+b[1]*+b[2]:m?+m[1]:0;return n&&n<=200?String(n):''}
  const m=s.match(/X\s*(\d+(?:[.,]\d+)?)\s*(ML|G)\b/);if(!m)return '';
  const q=m[1].replace('.',',')+' '+(m[2]==='ML'?'mL':'g');
  if(fi.k==='I'){const u=/\bCAN\b|CANETA|SIST\s*APLIC/.test(s)?'caneta':/\bSER\b/.test(s)&&!/\bFA\b|\bAMP\b/.test(s)?'seringa':/\bFA\b|FR-AMP/.test(s)?'frasco-ampola':/\bCAR/.test(s)?'carpule':'ampola';return u+' de '+q}
  return (/\bBG\b/.test(s)?'bisnaga de ':/\bPT\b|\bPOTE\b/.test(s)?'pote de ':'frasco de ')+q}
function qtdTxt(p,fi){if(!p)return '1 caixa';if(/^\d+$/.test(p))return '1 caixa com '+p+' '+(p==='1'?fi.un:fi.uns);return '1 '+p}

/* ---------- em que receituário cai ---------- */
const NOTIF=/\b(alprazolam|bromazepam|brotizolam|clobazam|clonazepam|clorazepato|clordiazepoxido|cloxazolam|diazepam|estazolam|flunitrazepam|flurazepam|lorazepam|midazolam|nitrazepam|triazolam|zolpidem|zopiclona|eszopiclona|lemborexante|sibutramina|anfepramona|femproporex|mazindol|fentermina|metilfenidato|lisdexanfetamina|dexanfetamina|modafinila|armodafinila|morfina|oxicodona|metadona|fentanila|sufentanila|remifentanila|petidina|tapentadol|hidromorfona|buprenorfina|isotretinoina|acitretina|talidomida|lenalidomida)\b/;
const CTRL=/\b(tramadol|codeina|nalbufina|fenobarbital|testosterona|oxandrolona|nandrolona|estanozolol|mesterolona|oximetolona|metandienona|trembolona|boldenona|gestrinona|somatropina|clomifeno_nao|sertralina|fluoxetina|paroxetina|citalopram|escitalopram|fluvoxamina|venlafaxina|desvenlafaxina|duloxetina|levomilnaciprana|milnaciprana|bupropiona|trazodona|mirtazapina|amitriptilina|nortriptilina|imipramina|clomipramina|agomelatina|vortioxetina|vilazodona|moclobemida|tranilcipromina|selegilina|pregabalina|gabapentina|topiramato|lamotrigina|carbamazepina|oxcarbazepina|fenitoina|valproico|valproato|divalproato|levetiracetam|brivaracetam|lacosamida|vigabatrina|primidona|cenobamato|perampanel|etossuximida|litio|quetiapina|olanzapina|risperidona|paliperidona|aripiprazol|brexpiprazol|cariprazina|ziprasidona|lurasidona|asenapina|clozapina|haloperidol|clorpromazina|levomepromazina|periciazina|tioridazina|trifluoperazina|sulpirida|amissulprida|pimozida|buspirona|naltrexona|naloxona|dissulfiram|acamprosato|donepezila|memantina|galantamina|rivastigmina|atomoxetina|biperideno|triexifenidil|amantadina|pramipexol|ropinirol|rotigotina|tolcapona|entacapona|celecoxibe|etoricoxibe|parecoxibe|dapoxetina|dexmedetomidina|cetamina|escetamina|riluzol|hidroxizina_nao)\b/;
const ANTIB=/\b(amoxicilina|ampicilina|benzilpenicilina|fenoximetilpenicilina|oxacilina|piperacilina|cef[a-z]+|axetil ?cefuroxima|azitromicina|claritromicina|eritromicina|roxitromicina|espiramicina|ciprofloxacino|levofloxacino|moxifloxacino|norfloxacino|ofloxacino|gatifloxacino|gemifloxacino|delafloxacino|besifloxacino|doxiciclina|minociclina|tetraciclina|limeciclina|oxitetraciclina|tigeciclina|sulfametoxazol|sulfadiazina|sulfacetamida|trimetoprima|metronidazol|benzoilmetronidazol|secnidazol|tinidazol|clindamicina|lincomicina|nitrofurantoina|fosfomicina|linezolida|tedizolida|vancomicina|teicoplanina|daptomicina|mupirocina|acido fusidico|fusidato|retapamulina|neomicina|bacitracina|gentamicina|amicacina|tobramicina|estreptomicina|polimixina|cloranfenicol|tianfenicol|rifamicina|rifampicina|rifaximina|nitrofural|imipenem|meropenem|ertapenem)\b/;
const GLP=/\b(semaglutida|liraglutida|tirzepatida|dulaglutida|exenatida|lixisenatida|ozempic|wegovy|rybelsus|saxenda|victoza|mounjaro|trulicity)\b/;
const MARCAS=/\b(deposteron|durateston|nebido|hormus|androgel|androxon|deca-?durabolin|rivotril|frontal|lexotan|valium|stilnox|ritalina|venvanse|concerta|roacutan)\b/;
function classe(txt,tarja,conc){const t=norm(txt);
  if(GLP.test(t))return 'glp';
  if(/\btramadol\b/.test(t)){const f=forcas(conc);return f.length&&f[0]>100&&!porMl(conc)?'notif':'ctrl'}
  if(/\b(codeina|fenobarbital|triexifenidil|naloxona|naltrexona)\b/.test(t))return 'ctrl';
  if(NOTIF.test(t)||/\b(rivotril|frontal|lexotan|valium|stilnox|ritalina|venvanse|concerta|roacutan)\b/.test(t))return 'notif';
  if(CTRL.test(t)||MARCAS.test(t))return 'ctrl';
  if(ANTIB.test(t))return 'atb';
  if(tarja===3)return 'notif';
  if(tarja===2)return 'dup';
  return 'simples'}
const TIPO={simples:'Receita simples',atb:'Antibiótico: 2 vias, vale 10 dias',glp:'Retenção: 2 vias, vale 90 dias',ctrl:'Controle especial: 2 vias',notif:'Notificação azul, amarela ou especial'};
const ORDEM=['simples','atb','glp','ctrl','notif'];
const SELO={simples:'',atb:'Antibiótico',glp:'Retenção',ctrl:'Controle especial',notif:'Notificação',dup:'Confira a tarja'};

/* ---------- base ---------- */
let grupos=null,bula=null,carr=null,nomes1=null,falhou=false;
function carrega(){if(grupos)return Promise.resolve();if(carr)return carr;falhou=false;
  const pb=fetch('posologia.json?v='+VER).then(r=>r.ok?r.json():null).catch(()=>null);
  const lista=window.MutMeds&&MutMeds.carregar?MutMeds.carregar():Promise.reject(new Error('sem lista'));
  carr=Promise.all([lista,pb]).then(([b,p])=>{bula=(p&&p.itens)||[];grupos=agrupa(b)}).catch(e=>{carr=null;falhou=true;throw e});return carr}
function agrupa(b){const M=new Map();
  b.meds.forEach(m=>{const s=separa(m[2]),fi=formaInfo(s.f),conc=concLeg(s.conc),k=norm(m[0]).replace(/\s*\((?:port|portaria)[^)]*\)/,'').replace(/\s*\+\s*/g,' + ')+'|'+norm(conc)+'|'+fi.t+'|'+fi.via;let g=M.get(k);
    if(!g){g={nome:m[0],pa:m[1]||'',conc,cr:s.conc,fi,forma:fi.t||'',pk:new Map(),t:0,tipo:b.tipos[m[6]]||'',com:0,labs:new Set()};M.set(k,g)}
    const ac=t=>(t.match(/[^\x00-\x7f]/g)||[]).length;if(ac(m[0])>ac(g.nome))g.nome=m[0];g.nome=g.nome.replace(/\s*\((?:port|portaria)[^)]*\)/i,'').replace(/\s*\+\s*/g,' + ');if(!g.pa&&m[1])g.pa=m[1];if(m[4]===3||m[4]===2&&g.t!==3||(!g.t&&m[4]))g.t=m[4];if(m[7])g.com=1;
    const ap=b.apres[m[3]];const p=pacote(ap,fi);if(p)g.pk.set(p,(g.pk.get(p)||0)+(m[7]?3:1));
    (Array.isArray(m[5])?m[5]:[m[5]]).forEach(i=>{if(b.labs[i])g.labs.add(b.labs[i])})});
  const L=[...M.values()];
  L.forEach(g=>{g.nn=norm(g.nome);g.pn=norm(g.pa);g.cn=norm(g.conc);g.ch=' '+(g.cn+' '+g.cn.replace(/\s/g,'')).replace(/[()+/]/g,' ')+' ';g.pq=/;|\+/.test(g.pa||g.nome)?1:0;
    const ks=[...g.pk.entries()];const pp=x=>x[0]==='30'?1e6:x[0]==='28'?1e5:/^\d+$/.test(x[0])&&+x[0]>90?-1e3+x[1]:x[1];ks.sort((a,b)=>pp(b)-pp(a)||parseFloat(a[0])-parseFloat(b[0]));g.packs=ks.map(x=>x[0]).slice(0,5);if(g.fi.k==='I'&&/mg\s*\/\s*ml$/i.test(g.conc)&&!/\+/.test(g.conc)){const c0=parseFloat(g.conc.replace('.','').replace(',','.'));g.packs=g.packs.map(p=>{const m=p.match(/de ([\d,]+) mL$/);return m&&c0?p+' ('+num(c0*parseFloat(m[1].replace(',','.')))+' mg)':p})}});
  (b.dermo||[]).forEach(d=>{const n=norm(d[0]+' '+d[3]);const v=/shampoo|sabonete|creme|s[eé]rum|gel|lo[cç][aã]o|protetor|ampolas|espuma|agua|água|oleo|óleo|fluid|balm|spray|b[aá]lsamo|hidrat/i.test(n)?'Tópica':'';
    L.push({dermo:1,nome:d[0],marca:d[1],pa:d[2],conc:'',cr:'',fi:{t:'',k:'',un:'',uns:'',via:v||'Tópica',vias:['Tópica']},forma:'',packs:[],apres:d[3],t:0,tipo:'Dermocosmético',com:1,labs:new Set([d[1]]),nn:n,pn:norm(d[1]+' '+d[2]),cn:'',ch:' ',pq:0})});
  nomes1=null;return L}

const SAL=/^(di|hemi)?(cloridrato|sodic|sodium|potassic|acetato|besilato|maleato|sulfato|fosfato|calcic|magnesi|monoidrat|monohidrat|triidrat|tri-hidrat|hidratad|hemihidrat|hemiidrat|citrato|tartarato|succinato|mesilato|bromidrato|cipionato|undecilato|undecanoato|valerato|fumarato|dipropionato|propionato|furoato|palmitato|nitrato|bitartarato|carbonato|acido|vitamina|extrato|complexo|solucao|sodica|sodico)/;
const palavras=t=>norm(t).split(/[^a-z0-9]+/).filter(w=>w.length>3&&!SAL.test(w)&&!/^\d/.test(w));
const POP=[[/\bvit(amina)?\.?\s*d3?\b/,'colecalciferol'],[/\bvit(amina)?\.?\s*b\s?12\b/,'cianocobalamina'],[/\bvit(amina)?\.?\s*c\b/,'ascorbico'],[/\bvit(amina)?\.?\s*b\s?9\b/,'folico'],[/\baas\b/,'acetilsalicilico'],[/\bhctz\b/,'hidroclorotiazida'],[/\bt4\b(?!.*puran)/,'levotiroxina']];
function popular(q){let t=norm(q);for(const [r,v] of POP)if(r.test(t))return t.replace(r,v);return ''}

/* ---------- busca ---------- */
function lev(a,b,mx){if(Math.abs(a.length-b.length)>mx)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];let mn=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<mn)mn=c[j]}if(mn>mx)return 99;p=c}return p[b.length]}
function nota(g,toks){let sc=0;for(const t of toks){
    if(/^\d/.test(t)){const nums=g.ch.replace(/(\d)\.(\d{3})(?!\d)/g,'$1$2').match(/\d+(?:[.,]\d+)?/g)||[];const lim=t.replace(/[a-z%]+$/,'').replace(/^(\d{1,3})\.(\d{3})$/,'$1$2').replace('.',',');if(nums.some(x=>x.replace('.',',')===lim))continue;if(nums.some(x=>x.startsWith(lim))){sc+=1.5;continue}if(g.nn.includes(t)){sc+=1;continue}return -1}
    if(/^(mg|mcg|ml|ui|g|de|da|do|e)$/.test(t))continue;
    if(g.nn.startsWith(t))sc+=0;else if((' '+g.nn).includes(' '+t))sc+=1;else if((' '+g.pn).includes(' '+t))sc+=2;else if((g.nn+' '+g.pn+' '+norm(g.forma)).includes(t))sc+=5;else return -1}
  return sc}
function procura(q0,dermoOk){const alt=popular(q0),q=alt&&!/puran/i.test(q0)?alt:q0;const toks=norm(q).split(/[^a-z0-9,.%]+/).filter(Boolean);if(!toks.length||!grupos)return {l:[],toks};
  const roda=tk=>{const r=[];for(const g of grupos){if(g.dermo&&!dermoOk)continue;const s=nota(g,tk);if(s<0)continue;r.push([s+(g.pq?1.2:0)+(g.com?0:.4)+(g.fi.k==='I'?.3:g.fi.k==='S'||g.dermo?0:.2),g])}
    r.sort((a,b)=>a[0]-b[0]||(a[1].nn.length-b[1].nn.length)||a[1].nn.localeCompare(b[1].nn)||((forcas(a[1].cr)[0]||0)-(forcas(b[1].cr)[0]||0)));return r.map(x=>x[1])};
  let l=roda(toks),parecido='';
  if(!l.length){const t0=toks.find(t=>/^[a-z]{4,}/.test(t));if(t0){if(!nomes1){nomes1=new Set();grupos.forEach(g=>(g.nn+' '+g.pn).split(/[^a-z]+/).forEach(w=>{if(w.length>3)nomes1.add(w)}))}
      const mx=t0.length>7?2:1;let best=99,w0='';nomes1.forEach(w=>{if(w[0]!==t0[0])return;const d=Math.min(lev(t0,w,mx),w.length>t0.length?lev(t0,w.slice(0,t0.length),mx)+.5:99);if(d<best){best=d;w0=w}});
      if(best<=mx+.5&&w0){parecido=w0;l=roda(toks.map(t=>t===t0?w0:t))}}}
  return {l,toks,parecido}}

/* ---------- o que a própria médica já tem no sistema ---------- */
const limpaNum=s=>String(s||'').replace(/^\s*\d+\s*[.)]\s*/,'').trim();
const VIADE=[[/sublingual/i,'Sublingual'],[/vaginal/i,'Vaginal'],[/transd[eé]rmic/i,'Transdérmica'],[/t[oó]pic/i,'Tópica'],[/subcut/i,'Subcutânea (SC)'],[/intramusc|\bIM\b/i,'Intramuscular (IM)'],[/endoven|intraven|\bEV\b/i,'Endovenosa (EV)'],[/intrad[eé]rm/i,'Intradérmica (ID)'],[/nasal/i,'Nasal'],[/oral/i,'Oral']];
const viaDe=t=>{for(const [r,v] of VIADE)if(r.test(t||''))return v;return ''};
function corpo(t){let via='',qtd='';const pos=[];String(t||'').split('\n').forEach(l=>{let x=l.trim();if(!x)return;
    if(/^(via|uso)\s/i.test(x)&&x.length<90&&!/tomar|aplicar/i.test(x)){via=via||viaDe(x);const q=x.match(/quantidade:\s*(.+)$/i)||x.match(/·\s*(\d+\s*\([^)]*\)\s*ampolas?)/i);if(q)qtd=qtd||q[1].trim();return}
    if(/^quantidade:/i.test(x)){qtd=qtd||x.replace(/^quantidade:\s*/i,'');return}
    if(/^\d+\s*(\([^)]*\)\s*)?(ampola|caixa|frasco|caneta|bisnaga|unidade|comprimido|c[aá]psula|envelope)s?\.?$/i.test(x)){qtd=qtd||x.replace(/\.$/,'');return}
    x=x.replace(/^(posologia|modo de uso|modo de usar|uso):\s*/i,'');if(x)pos.push(x)});return {via,qtd,pos:pos.join('\n')}}
let meus=[],meusSig='';
function lerMeus(){const a=A();if(!a)return;const H=a.historico||[],F=a.formulas||[],D=a.medDb||[];let I=[];try{I=a.injCat()||[]}catch(e){}
  const sig=[H.length,F.length,D.length,I.length,(H[0]||{}).id].join('|');if(sig===meusSig)return;meusSig=sig;
  const M=new Map(),poe=o=>{if(!o.nome||o.nome.length>140)return;const k=norm(o.nome)+'|'+norm(o.pos);const v=M.get(k);if(!v)M.set(k,{...o,vez:1});else{v.vez++;if((o.em||0)>(v.em||0)){v.em=o.em;v.qtd=o.qtd||v.qtd}}};
  D.filter(x=>!x.removido).forEach(x=>{const ds=(x.doses||[]).length?x.doses:[''];ds.forEach(d=>{const ps=[x.pos,...(x.poss||[])].filter(Boolean);[...new Set(ps.length?ps:[''])].forEach(p=>poe({nome:[x.nome,d,x.forma].filter(Boolean).join(' '),via:(x.vias||[])[0]||'Oral',qtd:x.qtd||'1 caixa',pos:p,de:'Seus medicamentos',em:x.atualizado||0}))})});
  H.forEach(h=>{if(h.situacao==='sem_assinatura')return;const tp=norm(h.tipo),tt=norm(h.titulo);if(/implante|exame|atestado|declara|relatorio|orienta|encaminha|recibo|plano|termo|cartao/.test(tp+' '+tt))return;
    const pg=(h.paginas||[])[0];if(!pg)return;const em=h.criado||0;let viaCab='';
    (pg.blocos||[]).forEach(b=>{const hd=String(b.h||''),tx=String(b.t||'');if(/^orienta/i.test(hd))return;
      if(hd&&/^\s*\d+[.)]/.test(hd)){if(tp.includes('manipulad')||/formula manipulada/i.test(norm(pg.sub)))return;const c=corpo(tx);poe({nome:limpaNum(hd),...c,via:c.via||viaDe(pg.sub),de:'Já prescrito pela senhora',em});return}
      if(hd&&/^uso /i.test(hd))viaCab=viaDe(hd);
      if(tp.includes('controle')&&!/^\s*\d+[.)]/m.test(tx)){const ls=tx.split('\n').filter(x=>x.trim());if(ls.length)poe({nome:ls[0].trim(),...corpo(ls.slice(1).join('\n')),de:'Já prescrito pela senhora',em});return}
      if(/^\s*\d+[.)]\s/m.test(tx))tx.split(/^(?=\s*\d+[.)]\s)/m).forEach(p=>{if(!/^\s*\d+[.)]\s/.test(p))return;const ls=p.split('\n');let n=limpaNum(ls[0]);let q='';n=n.replace(/\s*\((\d+[^)]*)\)\s*$/,(_,x)=>{if(/caixa|frasco|unidade|comprimid|c[aá]psula|ampola|bisnaga/i.test(x)){q=x;return ''}return _});
        let v='';n=n.replace(/\s*\((uso .*)\)\s*$/i,(_,x)=>{v=viaDe(x);return ''}).replace(/\s+[\u2013\u2014-]\s+/g,' ');const c=corpo(ls.slice(1).join('\n'));poe({nome:n,via:c.via||v||viaCab,qtd:c.qtd||q,pos:c.pos,de:'Já prescrito pela senhora',em})})})});
  F.filter(f=>f.cat!=='Orientações'&&f.cat!=='Plano Alimentar').forEach(f=>{let v='';try{v=viaDe(a.fViaDe(f))}catch(e){}poe({nome:f.apelido,comp:f.composicao||'',via:v||'Oral',qtd:f.quantidade||'',pos:f.posologia||'',de:'Sua fórmula manipulada',em:f.atualizado||0,formula:1})});
  I.forEach(x=>poe({nome:[x.nome,x.conc].filter(Boolean).join(' '),via:(x.vias||[])[0]||'',vias:x.vias,qtd:'',pos:'',de:'Seus injetáveis',em:0,inj:1}));
  meus=[...M.values()].map(o=>({...o,nn:norm(o.nome),cn2:norm(o.comp||'')}))}
function procuraMeus(toks){const ws=toks.filter(t=>!/^(mg|mcg|ml|ui|g|de|da|do|e)$/.test(t));if(!ws.length)return [];
  return meus.map(o=>{let s=0;for(const t of ws){if(o.nn.startsWith(t))s+=0;else if((' '+o.nn).includes(' '+t))s+=1;else if(!/^\d/.test(t)&&(' '+o.cn2).includes(' '+t))s+=4;else return null}return [s+(o.pos?0:.5)+(o.inj?.6:0),o]}).filter(Boolean).sort((a,b)=>a[0]-b[0]||(b[1].em||0)-(a[1].em||0)).map(x=>x[1])}

/* ---------- posologia de bula ---------- */
function daBula(g){if(!bula||g.dermo||/pediatr|infant|baby|bebe|kids|junior|crianca/.test(g.nn))return [];const txt=norm((g.pa||'')||g.nome),todo=txt+' '+g.nn;const f=forcas(g.cr),K=g.fi.k;
  const partes=txt.split(/;|\+/).filter(x=>x.trim());const nP=partes.length;const tem=(t,w)=>new RegExp('(^|[^a-z])'+w.replace(/[^a-z0-9 ]/g,'')+'([^a-z]|$)').test(t);
  const alt={'levotiroxina':'levotiroxina','amoxicilina':'amoxicilina','cefuroxima':'(axetil ?)?cefuroxima','clavulanato':'clavulan(ato|ico)','acido acetilsalicilico':'acetilsalicilico','macrogol':'macrogol','cefalexina':'cefalexina','ferripolimaltose':'(ferripolimaltose|polimaltosado)','cianocobalamina':'cianocobalamina'};
  const casa=(t,p)=>new RegExp('(^|[^a-z])'+(alt[p]||p)+'([^a-z]|$)').test(t);
  return bula.filter(e=>{
    if(e.f!==K&&!(e.p[0]==='progesterona'&&e.f==='S'&&K==='V'&&/^c[aá]psula/.test(g.forma))&&!(e.f==='S'&&K==='L'&&e.p[0]==='fosfomicina')&&!(e.f==='T'&&K==='D'&&/gel/.test(g.forma)))return false;
    if(!e.p.every(p=>casa(txt,p)||(!g.pa&&casa(g.nn,p))))return false;
    if(e.p[0]!=='macrogol'&&nP!==e.p.length)return false;
    if(e.p[0]==='macrogol'&&!e.b&&nP<2)return false;
    if(e.p.length===1&&e.p[0]==='estradiol'&&/valerato|cipionato|benzoato|hemi-?hidratado.*;/.test(txt))return false;
    if(e.p[0]==='testosterona'&&e.p.length===1&&/cipionato|undecilato|propionato|decanoato|enantato/.test(txt))return false;
    if(e.p[0]==='diclofenaco'&&!/sodico/.test(todo))return false;
    if(e.p[0]==='metoprolol'&&!/succinato/.test(todo))return false;
    if(e.b&&e.b!=='lax'&&!g.nn.includes(e.b)&&!(e.b==='saxenda'&&false))return false;if(e.b==='lax'&&!/lax/.test(g.nn))return false;
    if(e.l!==null&&K==='S'&&e.f==='S'&&e.l!==g.fi.lp)return false;
    if(e.p[0]==='acido acetilsalicilico'&&!/retardada|revestido/.test(g.forma))return false;
    if(e.p[0]==='zolpidem'&&!/^comprimido revestido$/.test(g.forma))return false;
    if(/^(ondansetrona)$/.test(e.p[0])&&K!=='S')return false;
    if(e.c.length){if(f.length<e.c.length)return false;const ig=e.c.every((x,i)=>f.some(y=>Math.abs(x-y)<1e-6));if(!ig)return false;if(e.c.length===1&&f.length!==1)return false}
    return true})}
function frase(o,g,ef){const [d,u,uso,obs0,texto]=o;const fim=t=>{t=t.trim().replace(/\s+\./g,'.');return /[.!]$/.test(t)?t:t+'.'};
  const fem=/^(c[aá]psula|dr[aá]gea)/.test(g.forma);let obs=String(obs0||'');
  if(/^c[aá]psula/.test(g.forma)===false)obs=obs.replace(/engolir a c[aá]psula inteira/,'engolir inteiro');obs=fem?obs.replace(/engolir inteiro/,'engolir inteira'):obs.replace(/engolir inteira/,'engolir inteiro');
  const cauda=obs?'. '+obs[0].toUpperCase()+obs.slice(1):'';
  const f=forcas(g.cr),K=ef||g.fi.k,un=g.fi.un||(/^c[aá]psula/.test(g.forma)?'cápsula':'comprimido'),uns=g.fi.uns||un+'s';
  if(d==null){const m=texto.match(/comprimidos? de ([\d.,]+) (mg|g)\b/);const bate=!m||f.length===1&&Math.abs(f[0]-parseFloat(m[1].replace('.','').replace(',','.'))*(m[2]==='g'?1000:1))<1e-6;
    return {t:fim(texto.replace(/\.$/,'')+cauda),ok:bate,some:!bate,faixa:/\d\s*(?:mg|mcg)?\s+a\s+[\d.,]+\s*(?:mg|mcg)\b/.test(texto)}}
  const compl=(uso?', '+uso:'')+cauda;
  if(K==='I')return {t:fim('Aplicar '+doseU(d,u)+(g.fi.via?' por via '+norm2(g.fi.via):'')+compl),ok:true};
  if((K==='S'||K==='U')&&f.length===1&&!porMl(g.cr)){const x=d/f[0],ri=Math.round(x);if(Math.abs(x-ri)<1e-6&&ri>=1&&ri<=4)return {t:fim('Tomar '+ri+' '+(ri===1?un:uns)+(ri>1?' ('+doseU(d,u)+')':'')+compl),ok:true,muito:ri>2};
    return {t:fim('Tomar '+doseU(d,u)+compl),ok:false}}
  if(K==='V')return {t:fim('Colocar '+(f.length===1&&f[0]===d?'1 '+un:doseU(d,u))+' na vagina, bem no fundo'+(uso?', '+uso:'')),ok:true};
  if(K==='T'||K==='D')return {t:fim('Aplicar '+doseU(d,u)+compl),ok:true};
  return {t:fim('Tomar '+doseU(d,u)+compl),ok:false}}
const norm2=v=>String(v||'').replace(/\s*\(.*\)/,'').toLowerCase();
function doseU(d,u){if(/ui/i.test(u))return mil(d)+' UI';if(/^mcg$/i.test(u))return num(d*1000)+' mcg';if(/^g$/i.test(u))return num(d/1000)+' g';return mil(d)+' mg'}
function maxMg(x){const m=String(x||'').match(/^([\d.]+(?:,\d+)?)\s*(mcg|mg|g)\s+por dia/);return m?parseFloat(m[1].replace(/\.(?=\d{3})/g,'').replace(',','.'))*({mcg:.001,mg:1,g:1000})[m[2]]:0}
function opcoesBula(g){const r=[],E=daBula(g);
  E.forEach(e=>e.o.forEach(o=>{const x=frase(o,g,e.f);if(x.some)return;const j=r.find(y=>y.t===x.t);if(j){if(o[5]&&!j.para.includes(o[5]))j.para.push(o[5]);return}
    r.push({t:x.t,ok:x.ok,para:o[5]?[o[5]]:[],max:e.x,fonte:e.s,via:e.v,auto:!e.n&&x.ok&&!x.muito&&!x.faixa&&!/____/.test(x.t),bula:1})}));
  /* concentração que não aparece na bula como dose de partida: 1 unidade no horário da bula, para a médica decidir */
  const e=E[0],f=forcas(g.cr);if(e&&E.length===1&&e.f==='S'&&g.fi.k==='S'&&f.length===1&&!porMl(g.cr)){const o=e.o[0],mx=maxMg(e.x),alto=Math.max(...e.o.map(z=>z[0]||0));
    if(o[0]!=null&&/^1 vez ao dia(?!.*depois)/.test(o[2])&&(mx?f[0]<=mx:f[0]<=2*alto)){const x=frase([f[0],o[1],o[2],o[3],''],g,'S');if(x.ok&&!r.some(y=>y.t===x.t))r.push({t:x.t,ok:true,para:['no horário da bula, a dose a senhora decide'],max:e.x,via:e.v,auto:false,bula:1})}}
  r.sort((a,b)=>(b.ok-a.ok));return r}

/* ---------- itens da receita ---------- */
let S={itens:[],pac:'',ori:'',extra:{}},troca=null,aviso='';
const LS='px-rasc-mrx';
function guarda(){try{if(S.itens.length||S.ori)localStorage.setItem(LS,JSON.stringify({...S,t:Date.now()}));else localStorage.removeItem(LS)}catch(e){}}
function volta(){try{const v=JSON.parse(localStorage.getItem(LS)||'null');if(v&&Array.isArray(v.itens)&&Date.now()-(v.t||0)<864e5)S={itens:v.itens,pac:v.pac||'',ori:v.ori||'',extra:v.extra||{}}}catch(e){}}
/* tratamento com dias contados: quantas unidades fecham o tempo escrito */
function conta(t,g){if(g.fi.k!=='S'||!g.fi.un)return 0;const u=t.match(/Tomar (\d+) (?:comprimid|c[aá]psul|dr[aá]ge)/),v=t.match(/(\d+) vez(?:es)? ao dia/),h=t.match(/de (\d+) em \1 horas/),d=t.match(/por (?:pelo menos |at[eé] )?(\d+)(?: a (\d+))? (dia|semana)s?/);
  if(!u||!d||!(v||h)||/seman[ae]\b.*(depois|aument)|1 vez por semana/.test(t))return 0;const n=+u[1]*(v?+v[1]:24/+h[1])*(+(d[2]||d[1]))*(d[3]==='semana'?7:1);return Number.isInteger(n)&&n>0&&n<=200?n:0}
function doGrupo(g){const conc=g.conc,nome=[g.nome,conc,g.forma].filter(Boolean).join(' ').replace(/\s+/g,' ');const c=classe(g.nome+' '+g.pa,g.t,g.cr);
  const chave=palavras(g.nome),p1=palavras(g.pa),tds=(n,ws)=>ws.length>0&&ws.every(w=>n.includes(' '+w));const mist=o=>/\+|;/.test(o.nome);
  const fg=forcas(g.cr)[0];
  const minhas=meus.filter(o=>o.pos&&!o.formula&&(tds(' '+o.nn,chave)||tds(' '+o.nn,p1))&&(mist(o)?!!g.pq:!g.pq||!/\+/.test(g.nome)&&tds(' '+o.nn,chave))&&!(o.via&&g.fi.via&&o.via!==g.fi.via)).filter(o=>{const f=forcas((o.nome.match(/\d[\d.,]*\s*(?:mcg|mg|g|ui)\b/i)||[''])[0].replace(/(\d)\.(\d{3})/g,'$1$2'));return !f.length||!fg||Math.abs(f[0]-fg)<1e-6}).sort((a,b)=>(b.em||0)-(a.em||0)).slice(0,4);
  const ops=[];minhas.forEach(o=>{if(!ops.some(x=>x.t===o.pos))ops.push({t:o.pos,ok:true,auto:true,meu:1,para:['A senhora já usou']})});
  opcoesBula(g).forEach(o=>{if(!ops.some(x=>x.t===o.t))ops.push(o)});
  const prim=ops.find(o=>o.auto),livre=c!=='ctrl'&&c!=='notif'&&c!=='glp';
  const usa=prim&&(prim.meu||livre)?prim:null;
  if(!g.fi.via||/T|D/.test(g.fi.k)){const vs=[...new Set(ops.map(o=>o.via).filter(Boolean))];if(vs.length===1)g={...g,fi:{...g.fi,via:vs[0]}}}
  const packs=g.packs.map(p=>qtdTxt(p,g.fi));const pre=usa?conta(usa.t,g):0;const ce=c==='ctrl'||c==='notif';const cont=g.fi.k==='S'&&c!=='atb'&&!/^(28|30|60)$/.test(g.packs[0]||'');let q=(!cont&&packs[0])||(g.dermo?'1 unidade':'1 caixa');
  if(pre){const cabe=g.packs.filter(p=>/^\d+$/.test(p)&&+p>=pre).sort((a,b)=>a-b)[0];q=cabe?qtdTxt(cabe,g.fi):pre+' '+(pre===1?g.fi.un:g.fi.uns);if(!packs.includes(q))packs.unshift(q)}
  const qs=packs.length?(cont?['1 caixa','2 caixas',...packs]:packs):(g.dermo?['1 unidade','2 unidades']:['1 caixa','2 caixas']);
  return {nome:g.dermo?g.nome+' ('+g.marca+')':nome,comp:'',via:g.fi.via||'',vias:g.fi.vias||[],qtd:q,qs,pos:usa?usa.t:'',ops,tipo:c==='dup'?'simples':c,cls:c,ce,origem:usa?(usa.meu?'meu':'bula'):'',sub:[g.pa&&norm(g.pa)!==g.nn?g.pa:'',g.tipo&&g.tipo!=='-'?g.tipo:''].filter(Boolean).join(' · ')}}
function doMeu(o){const ij=o.inj||/intram|subcut|endov|intrad/i.test(o.via||'');const c=classe(o.nome+' '+(o.comp||''),0,(o.nome.match(/\d[\d.,]*\s*(?:mcg|mg|g)\b/i)||[''])[0]);
  let ops=[];if(o.pos)ops.push({t:o.pos,ok:true,meu:1,para:[o.de]});meus.filter(x=>x!==o&&x.nn===o.nn&&x.pos).slice(0,3).forEach(x=>{if(!ops.some(y=>y.t===x.pos))ops.push({t:x.pos,ok:true,meu:1,para:[x.de]})});
  return {nome:o.nome,comp:o.comp||'',via:o.via||'',vias:o.vias||(o.via?[o.via]:[]),qtd:o.qtd||(o.formula?'':'1 '+(ij?'ampola':'caixa')),qs:o.formula?[]:ij?['1 ampola','2 ampolas','4 ampolas']:['1 caixa','2 caixas'],pos:o.pos||'',ops,tipo:c==='dup'?'simples':c,cls:c,origem:o.pos?'meu':'',sub:o.de}}
function doTexto(t){const c=classe(t,0,'');return {nome:t.trim().replace(/^./,x=>x.toUpperCase()),comp:'',via:'Oral',vias:[],qtd:'',qs:['1 caixa','30 cápsulas','60 cápsulas'],pos:'',ops:[],tipo:c==='dup'?'simples':c,cls:c,origem:'',sub:'Escrito pela senhora'}}

/* ---------- documentos: cada remédio no receituário certo ---------- */
const USO={'Oral':'Uso oral','Tópica':'Uso tópico','Transdérmica':'Uso transdérmico','Vaginal':'Uso vaginal','Sublingual':'Uso sublingual','Intramuscular (IM)':'Uso intramuscular (IM)','Subcutânea (SC)':'Uso subcutâneo (SC)','Endovenosa (EV)':'Uso endovenoso (EV)','Intradérmica (ID)':'Uso intradérmico (ID)','Nasal':'Uso nasal','Oftálmica':'Uso oftálmico','Otológica':'Uso otológico','Inalatória':'Uso inalatório','Retal':'Uso retal','Bucal':'Uso bucal'};
const VIAS=Object.keys(USO);
function qtdDoc(q,tipo){if(tipo==='simples')return q;const a=A();return String(q||'').replace(/^(\d{1,3})(?!\s*\()(\s+[^\d\s]\S*)/,(m,n,r)=>{let e='';try{e=a.extenso(n)}catch(x){}if(!e)return m;if(/^\s+(caixa|unidade|ampola|bisnaga|caneta|seringa|carpule|c[aá]psula|dr[aá]gea)/i.test(r))e=e.replace(/um$/,'uma').replace(/dois$/,'duas');return n+' ('+e+')'+r})}
function bloco(i,n,tipo){return {h:n+'. '+i.nome.trim(),t:[i.comp,[USO[i.via]||'',i.qtd&&'Quantidade: '+qtdDoc(i.qtd,tipo)].filter(Boolean).join(' · '),i.pos].map(x=>String(x||'').trim()).filter(Boolean).join('\n')}}
function docs(){const a=A();if(!a)return [];const L=S.itens.filter(i=>i.nome.trim()),D=[];
  const por=t=>L.filter(i=>i.tipo===t);
  const simples=por('simples');
  if(simples.length||(S.ori.trim()&&!L.length)){const bl=simples.map((i,n)=>bloco(i,n+1,'simples'));if(S.ori.trim())bl.push({h:'Orientações',t:S.ori.trim()});
    D.push({k:'simples',nome:'Medicamentos',tit:'Receita simples',itens:simples,pgs:[{titulo:'Receituário',paciente:a.pacNome(),data:a.dataSel(),sub:'',local:false,blocos:bl}]})}
  const duas=(k,itens,tipo,tit,titulo,sub,nome)=>{if(!itens.length)return;const B={tipo,vals:{},itens:[],root:{querySelector:()=>({value:''})}};try{a.prefill(B,true)}catch(e){}
    ['cpf','endereco'].forEach(c=>{if(!B.vals[c]&&S.extra[c])B.vals[c]=S.extra[c]});
    const bl=itens.map((i,n)=>bloco(i,n+1,k));if(!simples.length&&S.ori.trim()&&!D.length)bl.push({h:'Orientações',t:S.ori.trim()});
    const pgs=a.modeloB(B).map(p=>({...p,...(titulo?{titulo}:{}),sub,blocos:bl.map(b=>({...b}))}));D.push({k,nome,tit,itens,pgs,falta:!B.vals.endereco})};
  duas('atb',por('atb'),'tirzepatida','Antibiótico','Receituário · retenção de receita','ANTIMICROBIANO · VALIDADE DE 10 DIAS','Medicamentos (retenção)');
  por('glp').forEach(i=>duas('glp',[i],'tirzepatida','Retenção',null,'VALIDADE DE 90 DIAS · DISPENSAÇÃO DE ATÉ 30 DIAS DE TRATAMENTO','Medicamentos (retenção)'));
  por('ctrl').forEach(i=>duas('ctrl',[i],'controle','Controle especial',null,'','Controle especial'));
  return D}

/* ---------- tela ---------- */
const CSS=`
#mrx{margin:0 0 20px;border:1px solid var(--gold,#a8823a);border-radius:16px;background:var(--card,#fffdf8);padding:18px 20px 16px;box-shadow:0 10px 30px rgba(70,45,25,.06);color:var(--ink,#4a3322);text-align:left}
#mrx[hidden]{display:none}
#mrx .mxT{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 8px}
#mrx .mxT b{font:600 27px/1.1 'Cormorant Garamond',Georgia,serif;color:var(--brown,#634a38)}
#mrx .mxT span{font-size:14px;color:var(--mut,#7a6450)}
#mrx .mxQ{width:100%;box-sizing:border-box;min-height:54px;padding:12px 16px;border:1.5px solid var(--gold,#a8823a);border-radius:14px;background:var(--bg,#fbf8f3);color:var(--ink,#4a3322);font:500 18px Montserrat,system-ui,sans-serif;outline:none;margin:0}
#mrx .mxQ:focus{box-shadow:0 0 0 4px rgba(168,130,58,.16);background:var(--card,#fffdf8)}
#mrx .mxL{margin:8px 0 0;padding:6px;border:1px solid var(--line,#e6d8bc);border-radius:14px;background:var(--card,#fffdf8);max-height:min(56vh,460px);overflow:auto;-webkit-overflow-scrolling:touch}
#mrx .mxL[hidden]{display:none}
#mrx .mxG{margin:8px 10px 2px;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--gold,#a8823a)}
#mrx .mxI{display:block;width:100%;text-align:left;border:0!important;background:transparent;border-radius:10px;padding:10px;min-height:48px;cursor:pointer;color:var(--ink,#4a3322);font:400 14px/1.4 Montserrat,system-ui,sans-serif;white-space:normal}
#mrx .mxI:hover,#mrx .mxI[aria-selected=true]{background:rgba(168,130,58,.12)}
#mrx .mxI b{font-weight:600;font-size:15.5px;color:var(--brown,#634a38)}
#mrx .mxI small{display:block;color:var(--mut,#7a6450);font-size:13px}
#mrx .mxS{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;border:1px solid var(--gold,#a8823a);font-size:11.5px;font-weight:600;color:var(--brown,#634a38);vertical-align:middle}
#mrx .mxN{margin:8px 2px 0;font-size:14px;color:var(--mut,#7a6450)}
#mrx .mxC{margin:14px 0 0;border:1px solid var(--line,#e6d8bc);border-radius:14px;padding:14px 14px 12px;background:var(--bg,#fbf8f3)}
#mrx .mxCt{display:flex;gap:10px;align-items:flex-start;justify-content:space-between}
#mrx .mxCt>div{flex:1 1 auto;min-width:0}
#mrx label{display:block;font-size:12.5px;font-weight:600;color:var(--mut,#7a6450);margin:10px 0 4px}
#mrx input:not(.mxQ),#mrx select,#mrx textarea{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;margin:0}
#mrx textarea{min-height:64px;resize:vertical}
#mrx .mxD{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 12px}
@media(max-width:700px){#mrx{padding:14px 12px;border-radius:14px}#mrx .mxD{grid-template-columns:1fr}}
#mrx .mxP{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0}
#mrx .mxP button{min-height:40px;padding:6px 12px;border-radius:12px;border:1px solid var(--line,#e6d8bc);background:var(--card,#fffdf8);color:var(--ink,#4a3322);font:500 13px/1.35 Montserrat,system-ui,sans-serif;text-align:left;white-space:normal;max-width:100%}
#mrx .mxP button[aria-pressed=true]{background:rgba(168,130,58,.16)!important;border-color:var(--gold,#a8823a)!important;color:var(--brown,#634a38)!important}
#mrx .mxP button small{display:block;font-weight:400;color:var(--mut,#7a6450);font-size:12px}
#mrx .mxO{margin:6px 0 0;font-size:13px;color:var(--mut,#7a6450)}
#mrx .mxA{margin:10px 0 0;padding:10px 12px;border-radius:10px;border:1px solid #c9a24b;background:rgba(201,162,75,.16);font-size:14px;color:var(--ink,#4a3322)}
#mrx .mxR{margin:16px 0 0;padding:14px 0 0;border-top:1px solid var(--line,#e6d8bc)}
#mrx .mxR h3{margin:0 0 6px}
#mrx .mxB{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
#mrx .mxB button{min-height:46px}
#mrx .mxX{flex:none;min-height:40px}
#mrx .mxFim{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
#mrx .sheets{margin-top:10px}
@media print{#mrx{display:none!important}}`;
let box=null,res={m:[],l:[]},sel=-1,mais=false;
function monta(){const v=document.getElementById('v-receitas');if(!v)return false;
  if(!document.getElementById('mrxCss')){const s=document.createElement('style');s.id='mrxCss';s.textContent=CSS;document.head.appendChild(s)}
  if(!box){box=document.createElement('section');box.id='mrx';box.setAttribute('data-raw','');box.setAttribute('data-nosave','');box.setAttribute('aria-label',NOME);
    box.innerHTML='<div class="mxT"><b>'+esc(NOME)+'</b><span>Escreva o começo do nome do remédio e toque nele. A receita sai pronta.</span></div><input class="mxQ" id="mrxQ" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Qual remédio? Ex.: losartana 50" aria-label="Buscar remédio" role="combobox" aria-expanded="false" aria-controls="mrxL"><div class="mxL" id="mrxL" role="listbox" hidden></div><p class="mxN" id="mrxN" role="status" hidden></p><div id="mrxC"></div>';
    volta()}
  if(v.firstElementChild!==box)v.insertBefore(box,v.firstElementChild);return true}
const nt=t=>{const n=Q('#mrxN',box);n.textContent=t||'';n.hidden=!t};
function fecha(){const l=Q('#mrxL',box);l.hidden=true;Q('#mrxQ',box).setAttribute('aria-expanded','false');sel=-1}
function linhaG(g,k){const s=SELO[classe(g.nome+' '+g.pa,g.t,g.cr)];const vv=g.fi.vias.length?g.fi.vias.map(norm2).join(' ou '):'';
  return '<button type="button" class="mxI" role="option" data-mx="l'+k+'"><b>'+esc(g.nome+(g.conc?' '+g.conc:''))+'</b>'+(s?'<span class="mxS">'+esc(s)+'</span>':'')+'<small>'+esc([g.forma,vv&&'via '+vv,g.pa&&norm(g.pa)!==g.nn?g.pa:'',g.dermo?g.marca+' · '+g.apres:g.tipo&&g.tipo!=='-'?g.tipo:''].filter(Boolean).join(' · '))+'</small></button>'}
function linhaM(o,k){const s=SELO[classe(o.nome+' '+(o.comp||''),0,'')];return '<button type="button" class="mxI" role="option" data-mx="m'+k+'"><b>'+esc(o.nome)+'</b>'+(s?'<span class="mxS">'+esc(s)+'</span>':'')+'<small>'+esc([o.de,o.via&&'via '+norm2(o.via),o.pos.replace(/\n/g,' ').slice(0,110)].filter(Boolean).join(' · '))+'</small></button>'}
function busca(){const inp=Q('#mrxQ',box),q=inp.value.trim(),l=Q('#mrxL',box);sel=-1;if(q.length<2){fecha();nt('');res={m:[],l:[]};return}
  if(!grupos){nt(falhou?'A lista de remédios não carregou. Confira a internet e escreva de novo.':'Abrindo a lista de remédios…');carrega().then(()=>{nt('');busca()}).catch(()=>nt('A lista de remédios não carregou. Confira a internet e escreva de novo.'));if(!meus.length)return}
  lerMeus();const r=procura(q,true),M=procuraMeus(r.parecido?[r.parecido]:norm(q).split(/[^a-z0-9,.%]+/).filter(Boolean));const lm=mais?12:4,ll=mais?120:25;res={m:M.slice(0,lm),l:r.l.slice(0,ll)};
  let h='';if(r.parecido&&res.l.length)h+='<p class="mxN" style="margin:6px 10px">Não achei “'+esc(q)+'”. O mais parecido:</p>';
  if(res.m.length)h+='<div class="mxG">Seus remédios</div>'+res.m.map(linhaM).join('');
  if(res.l.length)h+=(res.m.length?'<div class="mxG">Lista da Anvisa</div>':'')+res.l.map(linhaG).join('');
  if(M.length>lm||r.l.length>ll)h+='<button type="button" class="mxI" data-mx="mais"><b>Ver mais resultados</b><small>Ou escreva a dose junto, como “'+esc(norm(q).split(' ')[0])+' 50”</small></button>';
  h+='<button type="button" class="mxI" data-mx="t"><b>Usar “'+esc(q)+'” como escrevi</b><small>'+(res.m.length||res.l.length?'Se o remédio não estiver acima':'Não achei na lista. Entra na receita e a senhora completa')+'</small></button>';
  l.innerHTML=h;l.hidden=false;l.scrollTop=0;inp.setAttribute('aria-expanded','true');nt('')}
function escolhe(k){let it=null;if(k==='mais'){mais=true;busca();return}
  if(k==='t')it=doTexto(Q('#mrxQ',box).value);else if(k[0]==='m')it=doMeu(res.m[+k.slice(1)]);else it=doGrupo(res.l[+k.slice(1)]);
  if(!it||!it.nome)return;mais=false;const a=A();if(!S.itens.length)S.pac=a?a.pacNome():'';else if(!S.pac&&a)S.pac=a.pacNome();
  S.itens.push(it);guarda();Q('#mrxQ',box).value='';fecha();nt('');desenha();
  const c=[...box.querySelectorAll('.mxC')].pop();if(c)setTimeout(()=>{const y=c.getBoundingClientRect().top+scrollY-90;window.scrollTo(0,Math.max(0,y))},30);if(document.activeElement===Q('#mrxQ',box)&&celu())Q('#mrxQ',box).blur()}
function cartao(i,n){const chip=(c,v,l,sub,on)=>'<button type="button" data-mxs="'+n+'" data-c="'+c+'" data-v="'+esc(v)+'" aria-pressed="'+!!on+'">'+esc(l)+(sub?'<small>'+esc(sub)+'</small>':'')+'</button>';
  const op=(i.ops||[]);const atual=op.find(o=>o.t===i.pos);
  const org=!i.pos?(op.length?'Toque em um dos modos de usar abaixo ou escreva.':'Não tenho o modo de usar deste. Escreva uma vez: da próxima ele já aparece.'):atual?(atual.meu?'Modo de usar que a senhora já prescreveu.':'Modo de usar da bula, para: '+atual.para.join(' / ')+'. Confira antes de assinar.'):'';
  const mx=(op.find(o=>o.max)||{}).max;
  return '<div class="mxC" data-mxc="'+n+'"><div class="mxCt"><div><label for="mxn'+n+'">Remédio '+(n+1)+'</label><input id="mxn'+n+'" data-mxf="'+n+'" data-c="nome" value="'+esc(i.nome)+'"></div><button type="button" class="sm mxX" data-mxrm="'+n+'" aria-label="Tirar '+esc(i.nome)+'">Tirar</button></div>'
  +(i.sub?'<p class="mxO">'+esc(i.sub)+'</p>':'')
  +(i.comp?'<label for="mxk'+n+'">Composição</label><textarea id="mxk'+n+'" data-mxf="'+n+'" data-c="comp">'+esc(i.comp)+'</textarea>':'')
  +'<div class="mxD"><div><label for="mxv'+n+'">Via</label><select id="mxv'+n+'" data-mxf="'+n+'" data-c="via"><option value="">Escolher a via</option>'+VIAS.map(v=>'<option'+(v===i.via?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></div><div><label for="mxq'+n+'">Quantidade</label><input id="mxq'+n+'" data-mxf="'+n+'" data-c="qtd" value="'+esc(i.qtd)+'"></div><div><label for="mxt'+n+'">Tipo de receita</label><select id="mxt'+n+'" data-mxf="'+n+'" data-c="tipo">'+ORDEM.map(t=>'<option value="'+t+'"'+(t===i.tipo?' selected':'')+'>'+esc(TIPO[t])+'</option>').join('')+'</select></div></div>'
  +((i.qs||[]).length>1?'<div class="mxP">'+i.qs.map(q=>chip('qtd',q,q,'',q===i.qtd)).join('')+'</div>':'')
  +'<label for="mxp'+n+'">Modo de usar</label><textarea id="mxp'+n+'" data-mxf="'+n+'" data-c="pos" placeholder="Ex.: Tomar 1 comprimido, 1 vez ao dia">'+esc(i.pos)+'</textarea>'
  +'<p class="mxO" data-mxo="'+n+'">'+esc(org)+'</p>'
  +(op.length>1||(op.length&&!i.pos)?'<div class="mxP">'+op.map(o=>chip('pos',o.t,o.t,(o.meu?'':'Bula: ')+o.para.join(' / ')+(o.ok===false?' (esta concentração não fecha a dose em unidades inteiras)':''),o.t===i.pos)).join('')+'</div>':'')
  +(mx?'<p class="mxO">Dose máxima do adulto na bula: '+esc(mx)+'.</p>':'')
  +(i.tipo==='notif'?'<p class="mxA">Este remédio pede notificação de receita (azul, amarela ou especial), que o PrescrIA não emite. Use o seu talão. Ele não entra no PDF abaixo.</p>':i.cls==='dup'?'<p class="mxA">A lista oficial marca este com retenção, mas não reconheci o motivo. Confira o tipo de receita.</p>':'')
  +'</div>'}
function desenha(){if(!box)return;const c=Q('#mrxC',box),a=A();if(!a)return;let h='';
  if(troca)h+='<div class="mxA">Estes remédios foram escolhidos para <b>'+esc(troca)+'</b>. O paciente agora é <b>'+esc(a.pacNome())+'</b>.<div class="mxB"><button type="button" class="pri" data-mxb="nova">Começar receita nova</button><button type="button" data-mxb="manter">Usar os mesmos remédios</button></div></div>';
  h+=S.itens.map(cartao).join('');
  if(S.itens.length)h+='<label for="mxOri" style="margin-top:14px">Orientações (opcional)</label><textarea id="mxOri" placeholder="Ex.: retornar em 30 dias">'+esc(S.ori)+'</textarea><div id="mrxD"></div><div class="mxFim"><button type="button" data-mxb="mais">+ Outro remédio</button><button type="button" data-mxb="limpa">Limpar esta receita</button></div>';
  c.innerHTML=h;desenhaDocs()}
function desenhaDocs(){const d=Q('#mrxD',box),a=A();if(!d||!a)return;const D=docs();
  d.innerHTML=D.map((x,n)=>'<div class="mxR"><h3>'+esc(x.tit)+(D.length>1||x.k!=='simples'?': '+esc(x.itens.map(i=>i.nome).join(', ')):'')+'</h3>'
   +(x.k!=='simples'?'<p class="mxO">Sai em duas vias, farmácia e paciente.</p>':'')
   +(x.falta?'<label for="mxE'+n+'">Endereço do paciente (falta no cadastro)</label><input id="mxE'+n+'" data-mxe="endereco" value="'+esc(S.extra.endereco||'')+'">':'')
   +'<div class="mxB"><button type="button" class="pri" data-mxd="'+n+'" data-ass="1">Assinar Esta Receita</button><button type="button" data-mxd="'+n+'">Baixar PDF</button></div><div class="sheets" data-mxsh="'+n+'"></div></div>').join('');folhas(D)}
function folhas(D){const a=A();(D||docs()).forEach((x,n)=>{const s=Q('[data-mxsh="'+n+'"]',box);if(!s)return;const p=window.pxPag10?window.pxPag10(x.pgs):x.pgs;s.innerHTML=p.slice(0,x.k==='simples'?p.length:1).map(a.folhaHTML).join('')})}
let tf=0;const folhasJa=()=>{clearTimeout(tf);tf=setTimeout(()=>{const D=docs();if(box.querySelectorAll('[data-mxsh]').length!==D.length)desenhaDocs();else folhas(D)},180)};
async function emite(n,ass,b){const a=A();const D=docs(),x=D[n];if(!x)return;if(troca){a.toast('Escolha antes: receita nova ou os mesmos remédios');return}
  if(!a.pacNome()){a.toast('Escolha o paciente');const p=document.getElementById('pac');if(p){p.scrollIntoView({block:'center'});p.focus()}return}
  const lac=x.itens.find(i=>/____/.test(i.pos));if(lac){a.toast('Complete a dose de '+lac.nome);const t=Q('#mxp'+S.itens.indexOf(lac),box);if(t){t.scrollIntoView({block:'center'});t.focus()}return}
  const sem=x.itens.find(i=>!i.pos.trim());if(sem&&b.dataset.ok!=='1'){b.dataset.ok='1';a.toast('Falta o modo de usar de '+sem.nome+'. Toque de novo para sair assim mesmo.');const t=Q('#mxp'+S.itens.indexOf(sem),box);if(t)t.scrollIntoView({block:'center'});return}
  b.disabled=true;try{await a.emitir(x.nome,x.pgs[0].titulo,x.pgs,ass)}finally{if(b.isConnected){b.disabled=false;b.dataset.ok=''}}}
function limpa(){S={itens:[],pac:'',ori:'',extra:{}};troca=null;guarda();desenha()}
function pacMudou(){if(!box)return;const a=A();if(!a)return;const p=a.pacNome();if(S.itens.length&&S.pac&&p&&norm(p)!==norm(S.pac)){if(norm(S.pac).startsWith(norm(p))||norm(p).startsWith(norm(S.pac))){S.pac=p;troca=null}else troca=S.pac}else{troca=null;if(S.itens.length&&p)S.pac=p}
  S.extra={};guarda();desenha()}

function liga(){
  box.addEventListener('focusin',e=>{if(e.target.id==='mrxQ'){carrega().catch(()=>{});lerMeus();if(celu())setTimeout(()=>window.scrollTo(0,Math.max(0,box.getBoundingClientRect().top+scrollY-70)),250)}});
  box.addEventListener('input',e=>{const t=e.target;if(t.id==='mrxQ'){mais=false;busca();return}
    if(t.id==='mxOri'){S.ori=t.value;guarda();folhasJa();return}
    if(t.dataset.mxe){S.extra[t.dataset.mxe]=t.value;guarda();folhasJa();return}
    if(t.dataset.mxf!==undefined){const i=S.itens[+t.dataset.mxf];if(!i)return;i[t.dataset.c]=t.value;guarda();if(t.dataset.c==='tipo'){desenha();return}
      if(t.dataset.c==='pos'){const o=Q('[data-mxo="'+t.dataset.mxf+'"]',box);if(o&&!(i.ops||[]).some(x=>x.t===i.pos))o.textContent=i.pos.trim()?'Escrito pela senhora.':''}
      folhasJa()}});
  box.addEventListener('keydown',e=>{if(e.target.id!=='mrxQ')return;const L=[...box.querySelectorAll('.mxI')];if(e.key==='Escape'){fecha();return}
    if(Q('#mrxL',box).hidden||!L.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(L.length-1,sel+(e.key==='ArrowDown'?1:-1)));L.forEach((x,k)=>x.setAttribute('aria-selected',String(k===sel)));L[sel].scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();if(sel>=0)L[sel].click()}});
  box.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if(d.mx){escolhe(d.mx);return}
    if(d.mxrm!==undefined){S.itens.splice(+d.mxrm,1);if(!S.itens.length)S.ori='';guarda();desenha();return}
    if(d.mxs!==undefined){const i=S.itens[+d.mxs];if(i){i[d.c]=d.v;if(d.c==='pos'){const o=(i.ops||[]).find(x=>x.t===d.v);if(o&&o.via)i.via=o.via}guarda();desenha()}return}
    if(d.mxd!==undefined){emite(+d.mxd,d.ass==='1',t);return}
    if(d.mxb==='nova'){limpa();const a=A();S.pac=a.pacNome();return}
    if(d.mxb==='manter'){S.pac=A().pacNome();troca=null;guarda();desenha();return}
    if(d.mxb==='mais'){const q=Q('#mrxQ',box);window.scrollTo(0,Math.max(0,box.getBoundingClientRect().top+scrollY-80));q.focus({preventScroll:true});return}
    if(d.mxb==='limpa'){if(d.ok!=='1'){d.ok='1';t.textContent='Toque de novo para limpar';setTimeout(()=>{if(t.isConnected){d.ok='';t.textContent='Limpar esta receita'}},4000);return}limpa()}});
  document.addEventListener('click',e=>{if(!box.contains(e.target)&&!Q('#mrxL',box).hidden)fecha();
    const l=e.target.closest&&e.target.closest('#pxLimpaTudo');if(l&&l.classList.contains('pxConf'))limpa()},true);
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-edx]')&&box.contains(e.target))setTimeout(folhasJa,30);
    const m=e.target.closest&&e.target.closest('[data-main="receitas"]');if(m)setTimeout(()=>{poe();if(!vis(box))return;carrega().catch(()=>{});if(!celu()){const p=document.getElementById('pac'),q=Q('#mrxQ',box);(p&&!p.value.trim()?p:q).focus({preventScroll:true})}},80)});
  const pac=document.getElementById('pac');let tp=0;if(pac){const f=ms=>{clearTimeout(tp);tp=setTimeout(pacMudou,ms)};pac.addEventListener('input',()=>f(900));pac.addEventListener('change',()=>f(60));pac.addEventListener('blur',()=>f(120))}
  const dt=document.getElementById('data');if(dt)dt.addEventListener('change',folhasJa);
  /* a busca antiga de Manipulados só olha as fórmulas salvas: quando não acha, leva para esta */
  const bf=document.getElementById('busca');if(bf)bf.addEventListener('input',()=>setTimeout(()=>{let x=document.getElementById('mrxLeva');const v=bf.value.trim(),li=document.querySelector('#lista .empty');const on=v.length>2&&li&&vis(bf)&&pode();if(!on){if(x)x.remove();return}
    if(!x){x=document.createElement('button');x.type='button';x.id='mrxLeva';x.className='pri';x.style.cssText='margin:8px 0;white-space:normal';x.setAttribute('data-raw','');bf.insertAdjacentElement('afterend',x);x.addEventListener('click',()=>{const q=Q('#mrxQ',box);q.value=bf.value;window.scrollTo(0,Math.max(0,box.getBoundingClientRect().top+scrollY-80));q.focus({preventScroll:true});busca()})}
    x.textContent='Procurar “'+v+'” em todos os remédios'},60))}
let ligado=false;
function poe(){if(!pode()||!A()){if(box)box.hidden=true;return}if(!monta())return;if(!ligado){ligado=true;liga();desenha();setTimeout(()=>{carrega().catch(()=>{})},1500)}box.hidden=false}
let n=0;const iv=setInterval(()=>{n++;poe();if(ligado&&n>40||n>400)clearInterval(iv)},500);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='perfil')setTimeout(poe,60)});
window.MutReceita={nome:NOME,pode,carrega,procura:q=>procura(q,true).l,grupos:()=>grupos,classe,doGrupo,estado:()=>S,daBula,opcoesBula};
})();
