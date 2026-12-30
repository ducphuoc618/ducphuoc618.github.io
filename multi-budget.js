(() => {
'use strict';
const positive = (n,max=1e11) => Number.isFinite(n) && n>0 && n<=max;
const conversion = (mode, amount, cost, rate) => {
  if (!positive(amount) || !positive(cost,1e8) || !positive(rate,100) || !Number.isSafeInteger(amount) || !Number.isSafeInteger(cost)) return null;
  const ratio=rate/100;
  const traffic=mode==='target'?Math.ceil(amount*10000/Math.round(rate*100)):Math.floor(amount/cost);
  const results=mode==='target'?amount:Math.floor(traffic*Math.round(rate*100)/10000);
  const budget=mode==='target'?traffic*cost:amount;
  if (![traffic,results,budget].every(Number.isSafeInteger))return null;
  return {traffic,results,budget,daily:Math.round(budget/30),cpa:results?budget/results:null};
};
const allocate = (total,weights) => {
  if (!Number.isSafeInteger(total)||!positive(total)||weights.some(x=>!Number.isInteger(x)||x<0||x>100)||weights.reduce((a,b)=>a+b,0)!==100)return null;
  const exact=weights.map(w=>total*w/100);
  const amounts=exact.map(Math.floor);
  const order=exact.map((v,i)=>[i,v-amounts[i]]).sort((a,b)=>b[1]-a[1]);
  const remaining=total-amounts.reduce((a,b)=>a+b,0);
  for(let i=0;i<remaining;i++)amounts[order[i][0]]++;
  return amounts;
};
const profitability=(revenue,aov,margin,budget,rate)=>{
  if(!positive(revenue)||!positive(aov,1e9)||!positive(margin,100)||!positive(budget)||!positive(rate,100))return null;
  const orders=Math.ceil(revenue/aov);
  const traffic=Math.ceil(orders*10000/Math.round(rate*100));
  const gross=revenue*margin/100;
  const net=gross-budget;
  const breakeven=budget*100/margin;
  if(![orders,traffic,gross,net,breakeven].every(Number.isFinite))return null;
  return {orders,traffic,gross,net,breakeven,cpa:budget/orders,roas:revenue/budget,breakroas:100/margin};
};
if(typeof module!=='undefined'&&module.exports)module.exports={conversion,allocate,profitability};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0}).format(n);
const money=n=>Number.isFinite(n)?fmt(n)+' ₫':'—';
const multiple=n=>Number.isFinite(n)?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n)+'x':'—';
const val=id=>$(id).validity.valid?$(id).valueAsNumber:NaN;
const put=(id,s)=>$(id).textContent=s;
const group=$('fb-group'),model=$('fb-industry');
const selected=()=>model.selectedOptions[0];
function bar(id,n,max,label=money(n)){
  put(id+'-value',label);
  $(id+'-bar').style.width=Number.isFinite(n)&&max>0?Math.min(100,Math.abs(n)/max*100)+'%':'0%';
  $(id+'-bar').style.opacity=n<0?'.75':'1';
}
// Chi phí và tỷ lệ là giả định nên chỉ hiện khoảng (cùng độ rộng với tab Facebook)
const SPREAD=1.6;
const nice=n=>{if(n<10)return Math.round(n);const step=10**(Math.floor(Math.log10(n))-1);return Math.round(n/step)*step};
const short=n=>{const f=v=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(v);return n>=1e6?f(n/1e6)+'tr':n>=1000?f(n/1000)+'k':f(n)};
const range=(n,show=fmt)=>{const low=n/SPREAD,high=n*SPREAD;if(high<1)return 'dưới 1';if(low<1)return 'dưới '+show(Math.max(1,nice(high)));return show(nice(low))+'–'+show(nice(high))};
const cash=n=>range(n,short)+' ₫';
function scenario(id,base){
  const max=base*SPREAD;
  bar(id+'-chart-low',base/SPREAD,max,Number.isFinite(base)?short(nice(base/SPREAD))+' ₫':'—');
  bar(id+'-chart-base',base,max,Number.isFinite(base)?short(nice(base))+' ₫':'—');
  bar(id+'-chart-high',base*SPREAD,max,Number.isFinite(base)?short(nice(base*SPREAD))+' ₫':'—');
}
function renderChannel(id){
  const objective=$(id+'-objective').value, mode=$(id+'-mode').value;
  const direct=['click','view'].includes(objective), views=objective==='view';
  const unit=objective==='result'?selected().dataset.unit:({lead:'khách hàng tiềm năng',order:'đơn hàng',click:'lượt nhấp',view:'lượt xem video'})[objective];
  put(id+'-model',selected().textContent);
  put(id+'-target-label','Mục tiêu '+unit+' mỗi tháng');
  put(id+'-rate-label','Tỷ lệ lượt nhấp thành '+unit+' (%)');
  $(id+'-target-field').hidden=mode!=='target'; $(id+'-spend-field').hidden=mode!=='budget'; $(id+'-rate-field').hidden=direct;
  put(id+'-cost-label',views?'Chi phí mỗi lượt xem (CPV, đ)':'Chi phí mỗi lượt nhấp (CPC, đ)');
  put(id+'-traffic-label',views?'Lượt xem dự kiến':'Lượt nhấp dự kiến');
  put(id+'-result-label','Kết quả dự kiến: '+unit);
  const r=conversion(mode,val(id+'-'+(mode==='target'?'target':'spend')),val(id+'-cost'),direct?100:val(id+'-rate'));
  // Tính lại không làm tròn xuống để khoảng không bị lệch khi ngân sách nhỏ
  const cost=val(id+'-cost'), ratio=(direct?100:val(id+'-rate'))/100, fixed=mode==='budget';
  const traffic=r&&(fixed?r.budget/cost:r.traffic), results=r&&(fixed?traffic*ratio:r.results);
  for(const [key,value] of Object.entries({monthly:r&&(fixed?money(r.budget):cash(r.budget)),daily:r&&(fixed?money(r.budget/30):cash(r.budget/30)),
    traffic:r&&(fixed||!direct?range(traffic):fmt(traffic)),result:r&&(fixed?range(results):fmt(results)),cpa:r&&cash(cost/ratio)}))put(id+'-'+key,value??'—');
  // Ngân sách người dùng tự nhập thì không có kịch bản ngân sách
  $(id+'-chart-base-bar').closest('.multi-chart').hidden=fixed;
  scenario(id,r?r.budget:NaN);
  put(id+'-error',r?'':'Kiểm tra số liệu hợp lệ trong phạm vi của ô nhập.');
}
for(const id of ['google','tiktok']){
  const f=$(id+'-form'),render=()=>renderChannel(id);
  f.addEventListener('input',render);f.addEventListener('change',render);f.addEventListener('submit',e=>{e.preventDefault();render()});f.addEventListener('reset',()=>requestAnimationFrame(render));
  group.addEventListener('change',render);model.addEventListener('change',render);
  render();
}
function renderMix(){
 const keys=['fb','google','tiktok'],weights=keys.map(k=>val('mix-'+k)),total=val('mix-budget'),amounts=allocate(total,weights);
 put('mix-total',amounts?money(total):'—');put('mix-daily',amounts?money(total/30):'—');
 keys.forEach((k,i)=>{const v=amounts?amounts[i]:NaN;bar('mix-'+k,v,total,amounts?weights[i]+'% · '+money(v):'—');$( 'mix-'+k+'-segment').style.width=amounts?weights[i]+'%':'0%';put('mix-'+k+'-day',money(v/30))});
 put('mix-error',amounts?'':'Ngân sách phải dương và tổng tỷ trọng của 3 kênh phải bằng 100%.');
}
function renderProfit(){
 const revenue=val('profit-revenue'),budget=val('profit-budget'),r=profitability(revenue,val('profit-aov'),val('profit-margin'),budget,val('profit-rate'));
 const data={net:r&&money(r.net),orders:r&&fmt(r.orders),traffic:r&&fmt(r.traffic),maxcost:r&&money(budget/r.traffic),cpa:r&&money(r.cpa),roas:r&&multiple(r.roas),breakroas:r&&multiple(r.breakroas),break:r&&money(r.breakeven)};
 Object.entries(data).forEach(([k,v])=>put('profit-'+k,v??'—'));
 const max=r?Math.max(revenue,r.gross,budget,Math.abs(r.net)):NaN;
 for(const [k,v] of Object.entries({rev:revenue,gross:r?.gross,cost:budget,netchart:r?.net}))bar('profit-'+k,r?v:NaN,max);
 put('profit-error',r?'':'Kiểm tra doanh thu, ngân sách, giá trị đơn và tỷ lệ hợp lệ.');
}
for(const [id,render] of [['mix',renderMix],['profit',renderProfit]]){
 const f=$(id+'-form');f.addEventListener('input',render);f.addEventListener('change',render);f.addEventListener('submit',e=>{e.preventDefault();render()});f.addEventListener('reset',()=>requestAnimationFrame(render));render();
}
const buttons=[...document.querySelectorAll('.multi-tabs button[data-tool]')];
function activate(id){
 if(!buttons.some(b=>b.dataset.tool===id))id='fb';
 buttons.forEach(b=>{const on=b.dataset.tool===id;b.setAttribute('aria-pressed',String(on));$('panel-'+b.dataset.tool).hidden=!on;});
 $('industry-settings').hidden=['mix','profit'].includes(id);
}
buttons.forEach(b=>b.addEventListener('click',()=>activate(b.dataset.tool)));
})();