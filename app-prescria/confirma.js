/* Mut PrescrIA · Confirmação automática de consulta, em teste (30/12/2026)
   Só acrescenta um quadro na Agenda, e só para a conta que tem o WhatsApp ligado no servidor (função "confirmacao").
   Nesta fase a mensagem vai só para o número de teste da conta. Nenhum paciente recebe nada. */
(function(){
'use strict';
if(window.__pxConf||window.__pxPrevia)return;window.__pxConf=1;
const PXo=()=>window.PX||{};
/* mesma regra de clinicaDela() em layout.js: nas outras contas o quadro nem é pedido */
const pode=()=>{const p=PXo();return p.pronto&&p.dono&&p.papel==='med'&&/fernanda[\s\S]*cabral/i.test(String(p.donoNome||'')+' '+String(p.nome||'')+' '+String(p.clinicaNome||''))};
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const quando=v=>{try{return new Date(v).toLocaleString('pt-BR',{timeZone:'America/Manaus',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const SIT={aguardando:['lembP','Aguardando Resposta'],confirmado:['ok','Confirmado'],desmarcado:['pend','Desmarcado'],outra:['lembP','Respondeu Outra Coisa'],falhou:['pend','Não Saiu']};
const MOT={espere:'Espere meio minuto e toque de novo.',limite:'Já foram 20 testes hoje. Amanhã dá para testar de novo.',janela:'O WhatsApp só deixa mandar depois que você escreve primeiro. Mande um "oi" do seu WhatsApp para o do consultório e toque de novo.',recusado:'O WhatsApp recusou o envio. Nada foi mandado.'};
let S=null,aviso='',indo=false,rel=0;
async function chama(acao){const sb=PXo().sb;if(!sb)return null;
  try{const {data,error}=await sb.functions.invoke('confirmacao',{body:{acao}});if(error)return null;return data||null}catch(e){return null}}
const dentro=()=>{const s=document.getElementById('agStatus');return s&&s.parentElement};
function desenha(){const v=dentro();if(!v||!S)return;let d=document.getElementById('pxConf');
  if(!d){d=document.createElement('details');d.id='pxConf';d.className='box';const l=document.getElementById('agView'),t=l&&l.previousElementSibling;(t||document.getElementById('agStatus')).insertAdjacentElement('beforebegin',d)}
  const t=S.testes||[];
  d.innerHTML=`<summary><b>Confirmação Automática</b> <span class="tag lembP">Em Teste</span></summary>
  <p class="note">A mensagem de teste vai só para o seu WhatsApp, final ${h(S.final)}. Nenhum paciente recebe nada.</p>
  <blockquote class="pxCfT">${h(S.exemplo)}</blockquote>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="pri" data-conf="teste"${indo?' disabled':''}>${indo?'Mandando…':'Mandar Teste para Mim'}</button><button type="button" data-conf="ver"${indo?' disabled':''}>Ver Resposta</button></div>
  <p class="note" role="status">${h(aviso||(S.aberta?'Responda no WhatsApp do seu jeito, como "sim" ou "não vou poder". A resposta aparece aqui.':MOT.janela))}</p>
  ${t.length?`<ul class="pxCfL">${t.map(x=>{const s=SIT[x.situacao]||SIT.outra;return `<li><span class="tag ${s[0]}">${s[1]}</span> <small>${h(quando(x.enviado_em))}${x.resposta?' · você respondeu "'+h(x.resposta)+'"':''}</small></li>`}).join('')}</ul>`:''}`}
async function ver(calado){const r=await chama('situacao');if(r&&r.ok){S=r;if(!calado)aviso='';desenha()}else if(!calado&&S){aviso='Sem conexão agora. Tente de novo.';desenha()}return r}
function acompanha(){clearInterval(rel);let n=0;rel=setInterval(async()=>{if(++n>36||!document.getElementById('pxConf')){clearInterval(rel);return}if(document.visibilityState!=='visible')return;const r=await ver(true);if(r&&r.ok&&!(r.testes||[]).some(x=>x.situacao==='aguardando')){aviso='Resposta recebida.';desenha();clearInterval(rel)}},5000)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-conf]');if(!b||indo)return;
  if(b.dataset.conf==='ver'){await ver();return}
  indo=true;aviso='';desenha();const r=await chama('teste');indo=false;
  if(r&&r.ok){S=r;aviso='Teste mandado. Olhe o seu WhatsApp e responda.';desenha();acompanha();return}
  if(r&&r.exemplo)S={...S,...r};aviso=(r&&MOT[r.motivo])||'Não consegui mandar agora. Tente de novo.';desenha()});
const st=document.createElement('style');st.textContent='#pxConf{margin:0 0 14px}#pxConf summary{cursor:pointer;min-height:32px}#pxConf .pxCfT{margin:10px 0;padding:12px 14px;border-left:3px solid var(--gold,#a8823a);background:var(--card,#fffdf8);border-radius:0 12px 12px 0;overflow-wrap:anywhere}#pxConf .pxCfL{list-style:none;margin:10px 0 0;padding:0}#pxConf .pxCfL li{padding:6px 0;border-top:1px solid var(--line,#e6d8bc);overflow-wrap:anywhere}';document.head.appendChild(st);
(function espera(n){if(PXo().pronto){if(pode())ver(true);return}if(n<600)setTimeout(()=>espera(n+1),500)})(0);
})();
