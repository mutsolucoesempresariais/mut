/* Mut PrescrIA · dermocosméticos Vichy na aba Medicamentos (só Dermatologia, Tricologia e conta da dona). Lista do site oficial vichy.com.br, 21/12/2026 */
(function(){
'use strict';
var DONAS=['nandanq.cabral@gmail.com','mutsolucoesempresariais@gmail.com'];
var G1='Vichy · Shampoos e couro cabeludo (Dercos)',G2='Vichy · Limpeza do rosto',G3='Vichy · Cremes e séruns do rosto';
var L=[
[G1,'Vichy Dercos Shampoo Anticaspa DS Cabelos Secos'],
[G1,'Vichy Dercos Shampoo Anticaspa DS Cabelos Normais a Oleosos'],
[G1,'Vichy Dercos Shampoo Anticaspa Sensível'],
[G1,'Vichy Dercos Shampoo Esfoliante Anticaspa MicroPeel'],
[G1,'Vichy Dercos Antiscapa Cachos e Crespos Shampoo Espuma de Limpeza'],
[G1,'Vichy Dercos Shampoo PSOlution'],
[G1,'Vichy Dercos Oil-Correction Shampoo com Ácido Salicílico e Zinco PCA-3'],
[G1,'Vichy Dercos Shampoo Limpeza Calmante Sensi-Scalp','200 ml'],
[G1,'Vichy Dercos Creme de Limpeza Sensi-Scalp','300 ml'],
[G1,'Vichy Dercos Sérum Calmante Sensi-Scalp','50 ml'],
[G1,'Vichy Dercos Shampoo Estimulante Antiqueda Energy+'],
[G1,'Vichy Dercos Shampoo Energizante Antiqueda'],
[G1,'Vichy Dercos Kera-Solutions Shampoo Repositor'],
[G1,'Vichy Dercos Pré-Shampoo Ultra Reparação Collagen Repair 17','150 g'],
[G1,'Vichy Dercos Shampoo Ultra Reparação Collagen Repair 17','200 g'],
[G1,'Vichy Dercos Condicionador Ultra Reparação Collagen Repair 17','200 g'],
[G1,'Vichy Dercos Máscara Ultra Reparação Collagen Repair 17','200 g'],
[G1,'Vichy Dercos Anticaspa Sérum 10'],
[G1,'Vichy Dercos Sérum Renovador Regen Booster'],
[G2,'Vichy Normaderm Phytosolution Gel de Limpeza Anti-Acne com Ácido Salicílico','60 g|150 g|300 g'],
[G2,'Vichy Normaderm Gel de Limpeza Anti-Oleosidade com Ácido Glicólico','60 g|150 g|300 g'],
[G2,'Vichy Normaderm Gel de Limpeza Profunda'],
[G2,'Vichy Normaderm Loção Purificante Redutora de Poros'],
[G2,'Vichy Pureté Thermale Espuma de Limpeza Iluminadora'],
[G3,'Vichy Minéral 89 Booster'],
[G3,'Vichy Minéral 89 Creme Hidratante Fortalecedor'],
[G3,'Vichy Minéral 89 Sorbet Gel Matte'],
[G3,'Vichy Normaderm Probio BHA Sérum'],
[G3,'Vichy Liftactiv Colágeno Specialist 16 Sérum'],
[G3,'Vichy Liftactiv Colágeno Specialist 16 Creme'],
[G3,'Vichy Liftactiv Colágeno 16 Collagel'],
[G3,'Vichy Liftactiv Colágeno Specialist 16 Olhos'],
[G3,'Vichy Liftactiv Sérum H.A. Epidermic Filler'],
[G3,'Vichy Liftactiv Retinol Specialist Sérum'],
[G3,'Vichy Liftactiv Pigment Specialist B3 Sérum','30 ml'],
[G3,'Vichy Neovadiol Creme Uniformizador de Tom FPS 50'],
[G3,'Vichy Neovadiol Antirrugas Redefinidor do Pescoço'],
[G3,'Vichy Neovadiol Creme Nutritivo Redensificador Menopausa','50 g'],
[G3,'Vichy Neovadiol Creme Leve Efeito Lifting Menopausa','50 g']
];
var ITENS=L.map(function(r,i){return{id:'vichy'+(i+1),g:r[0],nome:r[1],doses:r[2]?r[2].split('|'):[],forma:'',vias:['Tópica'],qtd:'1 frasco',pos:'',vichy:true}});
function mostra(){
  try{var em=String((window.PX&&PX.email)||'').toLowerCase();if(DONAS.indexOf(em)>=0)return true}catch(e){}
  try{var k=window.PX_ESP&&PX_ESP.escopo&&PX_ESP.escopo();return k==='derma'||k==='dermaharmo'||k==='trico'}catch(e){return false}
}
window.PX_VICHY=function(){return mostra()?ITENS:[]};
})();
/* busca por nome na lista de medicamentos (Meus Medicamentos e Vichy) */
(function(){
var n=function(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
window.pxMedTermo='';
window.pxMedOk=function(nome){var t=n(window.pxMedTermo).trim();if(!t)return true;var a=n(nome);return t.split(/\s+/).every(function(p){return a.indexOf(p)>=0})};
document.addEventListener('input',function(e){var el=e.target;if(!el||!el.matches||!el.matches('[data-medbusca]'))return;window.pxMedTermo=el.value;var box=el.closest('.injCat');if(!box)return;
  box.querySelectorAll('[data-med]').forEach(function(b){b.hidden=!window.pxMedOk(b.getAttribute('data-nome')||b.textContent)});
  box.querySelectorAll('.injG').forEach(function(g){g.hidden=!g.querySelector('[data-med]:not([hidden])')});},true);
})();
