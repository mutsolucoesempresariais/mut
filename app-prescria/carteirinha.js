/* Mut PrescrIA · Carteirinha de Implante que vira (30/12/2026): Prescrição > Implantes > Carteirinha.
   Consultório da Dra. Fernanda Cabral: dourada para mulher, marrom com dourado para homem (pelo sexo do cadastro). Plano Elite: mesmo modelo, na cor que o médico escolheu para o sistema.
   Plano Start: nada muda. A carteirinha simples continua para todos, no botão Simples.
   O link do paciente depende do banco (carteirinha.sql). Sem ele, sai o PDF com frente e verso, como já era. */
(function(){
'use strict';
if(window.pxCarteirinha)return;
const P=()=>window.PX||{},M=()=>window.pxCartModelo;
const tx=()=>String(P().donoNome||'')+' '+String(P().dono?P().nome||'':'')+' '+String(P().clinicaNome||'');
/* quem diz que o consultório é o da Dra. Fernanda é o banco (px_carteirinha_dela), não o nome escrito na tela. Só se o banco não responder vale o nome. */
let minha=false,elite=false,simples=false;
const dela=()=>!!P().pronto&&minha;
(async()=>{for(let i=0;i<480&&!P().pronto;i++)await new Promise(r=>setTimeout(r,250));if(!P().pronto)return;
  try{const r=await P().sb.rpc('px_carteirinha_dela');minha=r&&!r.error?r.data===true:/fernanda[\s\S]*cabral/i.test(tx())}catch(e){minha=/fernanda[\s\S]*cabral/i.test(tx())}
  if(!dela())try{const r=await P().sb.rpc('px_assinatura'),a=(r&&!r.error&&r.data)||{};elite=a.vitalicio===true||a.plano==='elite'||!!(P().status&&P().status.admin===true)}catch(e){}
  repinta()})();
const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Jost:wght@400;500&display=swap';document.head.appendChild(f);
const st=document.createElement('style');st.textContent='.pxCmT{display:flex;justify-content:center;gap:8px;margin:14px 0 12px}.pxCmN{text-align:center;margin:10px 0 0}#cartEnvPrev .pxCmC{zoom:.74}@media print{.pxCmT{display:none}}';document.head.appendChild(st);
const pode=()=>!!M()&&(dela()||elite),nova=()=>pode()&&!simples;
const repinta=()=>{try{pxApi.rxB.preview()}catch(e){}};
const comCor=d=>({...d,cor:dela()?(d.homem?'homem':'dourado'):M().deFora(d.cor),logo:dela()?'agenda-logo.png':d.logo});
function cartao(el,d){let c=el.querySelector(':scope>.pxCmC');if(!c){el.innerHTML='<div class="pxCmC"></div><p class="note pxCmN"></p>';c=el.firstChild}
  M().mostra(c,comCor(d));el.querySelector('.pxCmN').textContent=(d.ex?'Exemplo com dados fictícios. ':'')+(d.troca?'Toque no cartão para virar.':'Escolha a Troca Prevista para o cartão contar os dias.')}
/* dentro da tela: escolha do modelo e o cartão. Devolve false quando nada muda (Start) */
function tela(v,d,antiga){if(!pode())return false;
  let t=v.querySelector(':scope>.pxCmT');if(!t){v.innerHTML='<div class="pxCmT kits" role="group" aria-label="Modelo da carteirinha"><button type="button" data-pxcm="n"></button><button type="button" data-pxcm="s">Simples</button></div><div class="pxCmV"></div>';t=v.firstChild;
    t.onclick=e=>{const b=e.target.closest('[data-pxcm]');if(!b)return;simples=b.dataset.pxcm==='s';repinta()}}
  const nm=dela()?(d.homem?'Marrom':'Dourada'):'Cartão que Vira';if(t.firstChild.textContent!==nm)t.firstChild.textContent=nm;
  t.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.pxcm==='s')===simples)));
  const c=v.querySelector(':scope>.pxCmV');if(simples)c.innerHTML=antiga();else cartao(c,d);return true}
async function pdf(d){const [a,b]=await M().desenhos(comCor(d)),w=75,h=75*a.height/a.width,doc=new jspdf.jsPDF({unit:'mm',format:[w,h],orientation:'portrait'});
  [a,b].forEach((c,i)=>{if(i)doc.addPage([w,h],'portrait');doc.addImage(c.toDataURL('image/jpeg',.93),'JPEG',0,0,w,h)});return doc}
/* devolve o link do paciente, ou '' quando o banco ainda não tem a parte da carteirinha */
async function link(pac,d){try{const r=await Promise.race([P().sb.rpc('px_carteirinha_publicar',{p_pac:pac,p_dados:{itens:d.itens,ins:d.ins,troca:d.troca||'',frase:d.frase||''}}),new Promise(k=>setTimeout(()=>k({error:1}),8000))]);
    if(r.error||!/^[a-f0-9]{32,64}$/.test(r.data||''))return '';return (window.pxRaiz?window.pxRaiz():location.origin)+'/carteirinha.html?t='+r.data}catch(e){return ''}}
const recado=(d,u)=>'Oi, '+d.nome.trim().split(/\s+/)[0]+'! 💛\n\nSegue a carteirinha dos seus implantes. Toque nela para virar: tem tudo o que a gente colocou, as doses e '+(d.troca?'quantos dias faltam para a sua próxima troca, em '+M().fD(d.troca):'as datas')+'.\n\nÉ um prazer cuidar de você e acompanhar cada passo desse processo. '+(dela()?'Obrigada pela':'Agradeço a')+' confiança!\n\nGuarde com carinho e, qualquer dúvida, me chama aqui.\n\nUm abraço,\n'+d.med+'\n\n'+u;
window.pxCarteirinha={nova,tela,cartao,pdf,link,recado};
})();
