/* Mut PrescrIA · Carteirinha de Implante que vira (30/12/2026): o desenho, usado na tela do médico e na página do paciente.
   Dourado (mulher) e marrom com dourado (homem) são só do consultório da Dra. Fernanda Cabral. Nos outros, a cor acompanha a que o médico escolheu para o sistema.
   O verso não usa preserve-3d nem backface-visibility: no iPhone ele aparecia espelhado. */
(function(){
'use strict';
if(window.pxCartModelo)return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,t)=>{a=hx(a);b=hx(b);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
/* [cor do metal, cor da letra, fundo da página] de cada cor do sistema */
const CORES={exclusivo:['#7d6250','#2b1b10','#4a3322'],pb:['#8d8d8d','#141414','#2b2b2b'],azul:['#2c6aa8','#0f2238','#1d4573'],marsala:['#984350','#3a1017','#5a1f2a'],champanhe:['#a89a84','#2c2820','#3f3d3a'],verde:['#2f7a4f','#0f2a1a','#1f4d33'],marrom:['#a97f5c','#35220f','#6b4c34']};
const POS=[0,16,30,44,58,74,100];
/* HOMEM, só no consultório da Dra. Fernanda: marrom com dourado. Para ajustar a cor, mexer SÓ nestas linhas.
   g fundo do cartão · i letras · t apoio · e contorno · l filete · k trilho do círculo · a círculo dos dias · p fundo da página · pt letras da página · b botões · br brilho · lg filtro que deixa a logo na cor das letras */
const HOMEM={g:['#3a281a','#523a27','#402c1d','#5e4530','#432f1f','#543c29','#332317'],i:'#e3c98f',t:'#c4a873',e:'#b08f55',l:'#b08f55',k:'#2a1c12',a:'#b08f55',p:['#33231a','#231810','#1b120b'],pt:'#e3c98f',b:['#e3c98f','#b08f55','#1b120b'],br:['#e3c98f2e','#e3c98f12'],lg:'brightness(0) invert(.72) sepia(.45) saturate(2.45)'};
function tema(k){
  if(k==='homem')return HOMEM;
  if(k==='dourado')return{g:['#dcc597','#f8f0dc','#e9d8b2','#fffaee','#ecdcba','#f7eed8','#d9c08d'],i:'#38240f',t:'#5e4522',e:'#fffdf6',l:'#a98546',k:'#fffdf6',a:'#a37a35',p:['#5d452c','#35261a','#221810'],pt:'#f7efdf',b:['#f3e6c8','#dcc493','#38240f']};
  const [A,D,P]=CORES[k]||CORES.exclusivo,w=x=>mix(A,'#ffffff',x);
  return{g:[w(.44),w(.84),w(.56),w(.94),w(.6),w(.87),w(.46)],i:D,t:mix(D,A,.12),e:w(.92),l:mix(A,D,.25),k:w(.92),a:mix(A,D,.55),p:[mix(P,'#ffffff',.08),mix(P,'#000000',.35),mix(P,'#000000',.6)],pt:'#f7f2ea',b:[w(.8),w(.58),D]}}
const dt=v=>{const[a,m,d]=String(v).split('-').map(Number);return new Date(a,m-1,d)};
const fD=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')?v.split('-').reverse().join('/'):'';
function conta(d,agora){if(!fD(d.troca))return{n:'—',u:'troca a combinar',p:0};
  const h=agora||new Date();h.setHours(0,0,0,0);const f=dt(d.troca),q=Math.round((f-h)/864e5),tot=fD(d.ins)?Math.round((f-dt(d.ins))/864e5):0;
  const p=tot>0?Math.max(0,Math.min(100,(tot-q)/tot*100)):0;
  return{q,n:q>0?String(q):q===0?'Hoje':'Agora',u:q>1?'dias para a troca':q===1?'dia para a troca':q===0?'é o dia da troca':'é hora de agendar a troca',p:q<=0?100:p}}
const CSS=`:host{display:block}*{box-sizing:border-box;min-width:0;font-variant-numeric:lining-nums!important}
.c{display:block;width:100%;max-width:424px;margin:0 auto;border:0;padding:0;background:none;font:17px/1.5 Jost,Arial,sans-serif;font-variant-numeric:lining-nums;perspective:1400px;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:left}
.c:focus-visible{outline:2px solid var(--l);outline-offset:6px;border-radius:28px}
.g{display:grid;transform:rotateY(var(--f,0deg)) rotateX(var(--x,0deg)) rotateY(var(--y,0deg));transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.s{grid-area:1/1;position:relative;display:flex;flex-direction:column;min-height:560px;border-radius:26px;padding:32px 28px 28px;overflow:hidden;color:var(--i);background:var(--b);box-shadow:inset 0 0 0 2px var(--e),inset 0 0 0 10px color-mix(in srgb,var(--l) 30%,transparent),0 22px 40px #0006}
.s::after{content:"";position:absolute;top:0;bottom:0;left:-100%;width:300%;background:linear-gradient(115deg,transparent 42%,var(--br1,#fff9) 48.5%,var(--br2,#fff3) 51%,transparent 57%);transform:translateX(var(--lz,-12%));pointer-events:none}
.s>*{position:relative;z-index:1}.v{visibility:hidden}
.lg{display:block;max-width:min(250px,80%);max-height:110px;object-fit:contain;align-self:center;mix-blend-mode:multiply}.dou .lg{width:min(250px,80%);filter:var(--lgf,brightness(.34) sepia(.4));mix-blend-mode:normal}
.mn{align-self:center;text-align:center;font:600 27px/1.1 "Cormorant Garamond",Georgia,serif}
.n{display:block;font:600 38px/1.05 "Cormorant Garamond",Georgia,serif;margin:18px 0 0;text-align:center;overflow-wrap:anywhere}.nv{margin:0;text-align:left;font-size:32px}
.r{position:relative;display:block;width:196px;height:196px;margin:18px auto 14px;flex:none}
.r svg{width:100%;height:100%;transform:rotate(-90deg);display:block}
.r>span{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:15px;line-height:1.3;color:var(--t);padding:0 22px}
.r b{display:block;font:600 66px/.95 "Cormorant Garamond",Georgia,serif;color:var(--i)}.r b.m{font-size:48px;line-height:1.2}
.d{display:flex;justify-content:space-between;gap:12px;margin-top:auto;font-size:14px;color:var(--t)}
.d b{display:block;font-size:18px;font-weight:500;color:var(--i)}.d span:last-child{text-align:right}
.li{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:9px 0;border-bottom:1px solid color-mix(in srgb,var(--l) 50%,transparent)}.ls{display:block;margin:14px 0 18px}
.li span,.li b{font:600 25px/1.1 "Cormorant Garamond",Georgia,serif;overflow-wrap:anywhere}.li b{white-space:nowrap;flex:none}
.li small{display:block;font:14px/1.4 Jost,Arial,sans-serif;color:var(--t)}
.fr{display:block;text-align:center;font:italic 500 18px/1.3 "Cormorant Garamond",Georgia,serif;margin:0 0 14px}
.as{display:block;margin-top:auto;text-align:center;font-size:14px;color:var(--t)}.as b{display:block;font:600 21px/1.2 "Cormorant Garamond",Georgia,serif;color:var(--i)}
/* a da Dra. Fernanda é igual à primeira que ela aprovou: mesmos números e mesma altura do rodapé */
.dou.dou,.dou.dou *{font-variant-numeric:normal!important}.dou .s{padding-bottom:32px}.dou .r{margin-bottom:8px}.dou .r>span{line-height:1.5}.dou .r b{line-height:.9}.hom .r b{margin-bottom:6px}
@media(prefers-reduced-motion:reduce){.g{transition:none}}`;
const vars=T=>`--b:linear-gradient(128deg,${T.g.map((c,i)=>c+' '+POS[i]+'%').join(',')});--i:${T.i};--t:${T.t};--e:${T.e};--l:${T.l}${T.br?`;--br1:${T.br[0]};--br2:${T.br[1]};--lgf:${T.lg}`:''}`;
/* as duas cores dela. Fora do consultório dela, deFora() nunca deixa passar uma das duas, venha de onde vier */
const DELA=k=>k==='dourado'||k==='homem',deFora=k=>Object.prototype.hasOwnProperty.call(CORES,k)?k:'exclusivo';
function html(d){const T=tema(d.cor),k=conta(d);
  return `<style>${CSS}</style><button type="button" class="c${DELA(d.cor)?' dou':''}${d.cor==='homem'?' hom':''}" style="${vars(T)}" aria-label="Virar o cartão"><span class="g">
<span class="s frente">${d.logo?`<img class="lg" src="${E(d.logo)}" alt="${E(d.med)}">`:`<span class="mn">${E(d.med)}</span>`}<b class="n">${E(d.nome||'Nome do Paciente')}</b>
<span class="r"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="${T.k}" stroke-width="3"/>${k.p>0?`<circle cx="50" cy="50" r="46" fill="none" stroke="${T.a}" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="${k.p.toFixed(2)} 100"/>`:''}</svg><span><b class="${/\D/.test(k.n)?'m':''}">${k.n}</b>${k.u}</span></span>
<span class="d"><span>Inserção<b>${fD(d.ins)||'—'}</b></span><span>Próxima troca<b>${fD(d.troca)||'—'}</b></span></span></span>
<span class="s verso v" aria-hidden="true"><b class="n nv">Seu implante</b><span class="ls">${(d.itens||[]).map(x=>`<span class="li"><span>${E(x.n)}<small>${E(x.s)}</small></span><b>${E(x.d)}</b></span>`).join('')}</span>${d.frase?`<span class="fr">${E(d.frase)}</span>`:''}<span class="as"><b>${E(d.med)}</b>${E(d.crm)}</span></span>
</span></button>`}
/* põe o cartão dentro de el; aoVirar(verso) avisa a página */
function mostra(el,d,aoVirar){
  const S=el.shadowRoot||el.attachShadow({mode:'open'}),sig=JSON.stringify(d)+new Date().toDateString();if(el.__sig===sig)return;el.__sig=sig;S.innerHTML=html(d);
  const c=S.querySelector('.c'),g=S.querySelector('.g'),f=S.querySelector('.frente'),v=S.querySelector('.verso'),calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let ocupado=false;const lado=x=>{f.classList.toggle('v',x);v.classList.toggle('v',!x);f.setAttribute('aria-hidden',x);v.setAttribute('aria-hidden',!x);el.__verso=x};
  const gira=(t,a)=>{g.style.transition=t;g.style.setProperty('--f',a)};
  if(el.__verso)lado(true);
  c.addEventListener('click',()=>{if(ocupado)return;ocupado=true;const m=calmo();if(!m)gira('transform .28s ease-in','90deg');
    setTimeout(()=>{lado(!el.__verso);if(!m){gira('none','-90deg');g.offsetWidth;gira('transform .5s cubic-bezier(.2,.8,.2,1)','0deg')}ocupado=false;if(aoVirar)aoVirar(el.__verso)},m?0:290)});
  if(!calmo()){c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;g.style.setProperty('--y',x*12+'deg');g.style.setProperty('--x',-y*8+'deg');g.style.setProperty('--lz',x*30+'%')});
    c.addEventListener('pointerleave',()=>{g.style.setProperty('--x','0deg');g.style.setProperty('--y','0deg');g.style.setProperty('--lz','-12%')})}}

/* ---------- frente e verso em imagem, para o PDF ---------- */
const imagem=s=>new Promise(ok=>{if(!s)return ok(null);const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=s});
const SE='"Cormorant Garamond",Georgia,serif',SA='Jost,Arial,sans-serif';
async function desenhos(d){const W=1050,T=tema(d.cor),its=d.itens||[],H=Math.max(1400,560+its.length*132+(d.frase?90:0)),M=88;
  try{await Promise.race([Promise.all([`600 80px ${SE}`,`400 30px ${SA}`,`500 30px ${SA}`].map(f=>document.fonts.load(f,'Aã1'))),new Promise(r=>setTimeout(r,4000))])}catch(e){}
  const lg=await imagem(d.logo);
  const folha=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const an=128*Math.PI/180,sx=Math.sin(an),sy=-Math.cos(an),L=(Math.abs(W*sx)+Math.abs(H*sy))/2,g=x.createLinearGradient(W/2-sx*L,H/2-sy*L,W/2+sx*L,H/2+sy*L);T.g.forEach((k,i)=>g.addColorStop(POS[i]/100,k));x.fillStyle=g;x.fillRect(0,0,W,H);
    x.strokeStyle=T.l;x.globalAlpha=.55;x.lineWidth=3;x.beginPath();if(x.roundRect)x.roundRect(30,30,W-60,H-60,44);else x.rect(30,30,W-60,H-60);x.stroke();x.globalAlpha=1;x.textBaseline='alphabetic';return[c,x]};
  const tx=(x,t,px,py,f,cor,al,max)=>{let m=/(\d+)px/.exec(f),s=+m[1];x.font=f;if(max)while(s>24&&x.measureText(t).width>max){s-=2;x.font=f.replace(/\d+px/,s+'px')}x.fillStyle=cor;x.textAlign=al||'left';x.fillText(t,px,py)};
  const [a,x]=folha();let y=88;
  if(lg&&lg.width){const k=Math.min(620/lg.width,270/lg.height),w=lg.width*k,h=lg.height*k,t=document.createElement('canvas');t.width=w;t.height=h;const z=t.getContext('2d');z.drawImage(lg,0,0,w,h);
    if(DELA(d.cor)){z.globalCompositeOperation='source-in';z.fillStyle=d.cor==='homem'?T.i:'#43300f';z.fillRect(0,0,w,h)}else x.globalCompositeOperation='multiply';x.drawImage(t,(W-w)/2,y);x.globalCompositeOperation='source-over';y+=h}else{tx(x,d.med||'',W/2,y+70,`600 68px ${SE}`,T.i,'center',W-2*M);y+=90}
  tx(x,d.nome||'',W/2,y+110,`600 92px ${SE}`,T.i,'center',W-2*M);
  const cy=(y+150+H-250)/2,R=Math.min(230,(H-250-y-150)/2-10);x.lineWidth=11;x.strokeStyle=T.k;x.beginPath();x.arc(W/2,cy,R,0,7);x.stroke();x.lineWidth=5;x.strokeStyle=T.a;x.beginPath();x.arc(W/2,cy,R,0,7);x.stroke();
  const tr=fD(d.troca);tx(x,'próxima troca',W/2,cy-56,`400 34px ${SA}`,T.t,'center');tx(x,tr?tr.slice(0,5):'—',W/2,cy+48,`500 104px ${SA}`,T.i,'center');if(tr)tx(x,tr.slice(6),W/2,cy+110,`400 40px ${SA}`,T.t,'center');
  tx(x,'Inserção',M,H-146,`400 34px ${SA}`,T.t);tx(x,fD(d.ins)||'—',M,H-92,`500 46px ${SA}`,T.i);tx(x,'Próxima troca',W-M,H-146,`400 34px ${SA}`,T.t,'right');tx(x,tr||'—',W-M,H-92,`500 46px ${SA}`,T.i,'right');
  const [b,v]=folha();tx(v,'Seu implante',M,160,`600 78px ${SE}`,T.i);y=200;
  its.forEach(i=>{v.font=`500 50px ${SA}`;const lw=v.measureText(i.d||'').width;tx(v,i.n||'',M,y+58,`600 62px ${SE}`,T.i,'left',W-2*M-lw-30);tx(v,i.d||'',W-M,y+58,`500 50px ${SA}`,T.i,'right');tx(v,i.s||'',M,y+100,`400 34px ${SA}`,T.t,'left',W-2*M);v.strokeStyle=T.l;v.globalAlpha=.5;v.lineWidth=2;v.beginPath();v.moveTo(M,y+122);v.lineTo(W-M,y+122);v.stroke();v.globalAlpha=1;y+=132});
  if(d.frase)tx(v,d.frase,W/2,H-240,`600 40px ${SE}`,T.t,'center',W-2*M);
  tx(v,d.med||'',W/2,H-140,`600 54px ${SE}`,T.i,'center',W-2*M);tx(v,d.crm||'',W/2,H-90,`400 34px ${SA}`,T.t,'center',W-2*M);
  return[a,b]}
window.pxCartModelo={tema,conta,mostra,desenhos,fD,deFora};
})();
