(() => {
  'use strict';
  const compute = (target, rate, cost) => {
    if (!Number.isSafeInteger(target) || target < 1 || target > 1000000 ||
        !Number.isFinite(rate) || rate < .01 || rate > 100 ||
        Math.abs(rate * 100 - Math.round(rate * 100)) > 1e-7 ||
        !Number.isSafeInteger(cost) || cost < 1 || cost > 100000000) return null;
    const chats = Math.ceil(target * 10000 / Math.round(rate * 100));
    const budget = chats * cost;
    const low = Math.round(budget * .8), high = Math.round(budget * 1.2);
    if (![chats, budget, low, high].every(Number.isSafeInteger)) return null;
    return {chats, budget, daily: Math.round(budget / 30), perResult: Math.round(budget / target), low, high};
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = compute;
  if (typeof document === 'undefined') return;

  const form = document.getElementById('fb-calculator');
  if (!form) return;
  const byId = id => document.getElementById(id);
  const industry = byId('fb-industry'), target = byId('fb-target'), rate = byId('fb-rate'), cost = byId('fb-cost');
  const group = byId('fb-group');
  // Retain the full catalogue before narrowing the native model dropdown.
  const catalogue = new Map(Array.from(industry.querySelectorAll('optgroup'), optgroup => [
    optgroup.dataset.group, Array.from(optgroup.querySelectorAll('option'), option => option.cloneNode(true))
  ]));
  const custom = industry.querySelector('option[value="custom"]').cloneNode(true);
  function selectModels(preferred = '') {
    const options = catalogue.get(group.value) || catalogue.values().next().value;
    const visible = options.some(option => option.value === 'custom') ? options : [...options, custom];
    industry.replaceChildren(...visible.map(option => option.cloneNode(true)));
    industry.selectedIndex = Math.max(0, visible.findIndex(option => option.value === preferred));
  }
  const money = n => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
  const count = n => new Intl.NumberFormat('vi-VN').format(n);
  function render() {
    const option = industry.selectedOptions[0];
    const unit = option.dataset.unit;
    byId('fb-target-label').textContent = 'Mục tiêu ' + unit + ' mỗi tháng';
    byId('fb-rate-label').textContent = 'Tỷ lệ hội thoại thành ' + unit + ' (%)';
    byId('fb-per-label').textContent = 'Chi phí quảng cáo / ' + unit;
    byId('fb-selected-industry').textContent = option.textContent;
    const result = [target, rate, cost].every(input => input.validity.valid) 
      ? compute(target.valueAsNumber, rate.valueAsNumber, cost.valueAsNumber) : null;
    const outputs = {
      'fb-monthly': result && money(result.budget), 
      'fb-chats': result && count(result.chats),
      'fb-daily': result && money(result.daily),
      'fb-per': result && money(result.perResult),
      'fb-low': result && money(result.low),
      'fb-high': result && money(result.high),
    };
    for (const [id,value] of Object.entries(outputs)) byId(id).textContent = value || '—';
    for (const [key,val] of Object.entries({low:result?.low,base:result?.budget,high:result?.high})) {
      byId('fb-chart-'+key+'-value').textContent = result ? money(val) : '—';
      byId('fb-chart-'+key+'-bar').style.width = result ? (val/result.high*100)+'%' : '0%';
    }
    byId('fb-error').textContent = result ? '' : 'Vui lòng nhập số nguyên dương, tỷ lệ từ 0,01% đến 100% và ngân sách trong phạm vi tính toán.';
  }
  function applyPreset() {
    const option = industry.selectedOptions[0];
    if (option.value !== 'custom') {
      rate.value = option.dataset.rate;
      cost.value = option.dataset.cost;
    }
    render();
  }
  group.addEventListener('change', () => { selectModels(); applyPreset(); });
  industry.addEventListener('change', applyPreset);
  [target, rate, cost].forEach(input => input.addEventListener('input', render));
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    group.value = 'restaurant';
    selectModels('viet');
    industry.dispatchEvent(new Event('change', {bubbles:true}));
    render();
  }));
  selectModels(industry.value);
  render();
})();
