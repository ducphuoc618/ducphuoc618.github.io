(() => {
  'use strict';
  const ok = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
  const bp = percent => Math.round(percent * 100); // tỷ lệ theo phần vạn để tránh sai số
  const reachOf = (budget, cpm, freq) => {
    const impressions = Math.floor(budget * 1000 / cpm);
    return {impressions, reach: Math.floor(impressions / freq)};
  };
  // Quảng cáo tin nhắn: theo ngân sách hoặc theo số đơn mong muốn
  const message = ({basis, amount, cost, rate, close, cpm, freq}) => {
    if (!ok(amount, 1, 1e11) || !ok(cost, 1, 1e8) || !ok(rate, .01, 100) || !ok(close, .01, 100) ||
        !ok(cpm, 1000, 1e7) || !ok(freq, 1, 20)) return null;
    let budget, messages, leads, orders;
    if (basis === 'target') {
      orders = Math.ceil(amount);
      leads = Math.ceil(orders * 10000 / bp(close));
      messages = Math.ceil(leads * 10000 / bp(rate));
      budget = messages * cost;
    } else {
      budget = amount;
      messages = Math.floor(budget / cost);
      leads = Math.floor(messages * bp(rate) / 10000);
      orders = Math.floor(leads * bp(close) / 10000);
    }
    if (!Number.isSafeInteger(Math.round(budget * 1000))) return null;
    return {budget, messages, leads, orders, ...reachOf(budget, cpm, freq)};
  };
  // Quảng cáo tương tác, thương hiệu: không có tin nhắn và đơn
  const brand = ({basis, amount, cpe, cpm, freq}) => {
    if (!ok(amount, 1, 1e11) || !ok(cpe, 1, 1e8) || !ok(cpm, 1000, 1e7) || !ok(freq, 1, 20)) return null;
    const budget = basis === 'target' ? Math.ceil(Math.ceil(amount * freq) * cpm / 1000) : amount;
    return {budget, engagements: Math.floor(budget / cpe), ...reachOf(budget, cpm, freq)};
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = {message, brand};
  if (typeof document === 'undefined') return;

  const form = document.getElementById('fb-calculator');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const industry = $('fb-industry'), group = $('fb-group'), basis = $('fb-basis');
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
  // Giả định minh họa theo nhóm ngành: [CPM, chi phí mỗi tương tác]
  const assume = {restaurant:[35000,700], drinks:[30000,600], fashion:[45000,900], retail:[45000,900],
    jewelry:[55000,1200], beauty:[60000,1200], clinic:[90000,2000], education:[60000,1500],
    food:[40000,900], construction:[70000,1800], property:[100000,2500], services:[50000,1200]};
  // Tỷ lệ chốt sau bước lịch hẹn / khách tiềm năng
  const closeRate = {'đơn hàng':100, 'lượt đặt bàn':80, 'lượt đặt chỗ':80, 'lượt đặt phòng':80,
    'lịch hẹn':60, 'lịch tư vấn':30, 'khách tiềm năng đạt tiêu chí':10, 'kết quả':100};
  const BUDGETS = [2000000, 5000000, 10000000, 20000000];
  const count = n => new Intl.NumberFormat('vi-VN', {maximumFractionDigits:0}).format(n);
  const money = n => count(n) + ' ₫';
  const few = n => n < 1 ? 'dưới 1' : count(n);
  const val = id => $(id).validity.valid ? $(id).valueAsNumber : NaN;
  const isBrand = () => form.querySelector('input[name="fb-goal"]:checked').value === 'brand';
  const unit = () => industry.selectedOptions[0].dataset.unit;

  function calc(mode, amount) {
    const shared = {basis: mode, amount, cpm: val('fb-cpm'), freq: val('fb-freq')};
    if (isBrand()) return brand({...shared, cpe: val('fb-cpe')});
    return message({...shared, cost: val('fb-cost'), rate: val('fb-rate'),
      close: unit() === 'đơn hàng' || unit() === 'kết quả' ? 100 : val('fb-close')});
  }
  function row(tag, cells) {
    const tr = document.createElement('tr');
    cells.forEach(text => { const cell = document.createElement(tag); cell.textContent = text; tr.append(cell); });
    return tr;
  }
  function render() {
    const branding = isBrand(), target = basis.value === 'target', u = unit();
    const direct = u === 'đơn hàng' || u === 'kết quả';
    const name = industry.selectedOptions[0].textContent;
    $('fb-budget-field').hidden = target;
    $('fb-target-field').hidden = !target;
    $('fb-cost-field').hidden = $('fb-rate-field').hidden = branding;
    $('fb-close-field').hidden = branding || direct;
    $('fb-cpe-field').hidden = !branding;
    $('fb-basis-target').textContent = branding ? 'Có số người muốn tiếp cận, tính ngân sách' : 'Có số đơn mong muốn, tính ngân sách';
    $('fb-target-label').textContent = branding ? 'Số người muốn tiếp cận mỗi tháng' : 'Số đơn / dịch vụ chốt muốn có mỗi tháng';
    $('fb-rate-label').textContent = 'Tỷ lệ tin nhắn thành ' + (direct ? 'đơn chốt' : u) + ' (%)';
    $('fb-close-label').textContent = 'Tỷ lệ ' + u + ' thành khách chốt (%)';
    $('fb-kind').textContent = branding ? 'QUẢNG CÁO TƯƠNG TÁC / THƯƠNG HIỆU' : 'QUẢNG CÁO TIN NHẮN';
    $('fb-selected-industry').textContent = name;

    const r = calc(basis.value, val(target ? 'fb-target' : 'fb-budget'));
    $('fb-monthly').textContent = r ? money(r.budget) : '—';
    $('fb-daily').textContent = r ? money(r.budget / 30) : '—';
    $('fb-error').textContent = r ? '' : 'Kiểm tra lại số trong các ô nhập.';
    const rows = !r ? [] : [
      ['Lượt hiển thị', count(r.impressions)],
      ['Người tiếp cận', count(r.reach)],
      ...(branding ? [['Lượt tương tác', count(r.engagements)],
        ['Chi phí tiếp cận 1.000 người', r.reach ? money(r.budget * 1000 / r.reach) : '—']]
      : [['Tin nhắn', count(r.messages)],
        ...(direct ? [] : [[u[0].toUpperCase() + u.slice(1), few(r.leads)]]),
        ['Đơn / dịch vụ chốt', few(r.orders)],
        ['Chi phí mỗi đơn chốt', r.orders ? money(r.budget / r.orders) : '—']])
    ];
    $('fb-funnel').replaceChildren(...rows.map(([label, value]) => {
      const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; box.append(dt, dd); return box;
    }));

    $('fb-example-text').textContent = !r ? '—' : 'Ngành ' + name + ': ngân sách ' + money(r.budget) + ' trong 30 ngày, ước tính khoảng ' +
      count(r.impressions) + ' lượt hiển thị, tiếp cận khoảng ' + count(r.reach) + ' người, ' +
      (branding ? 'khoảng ' + count(r.engagements) + ' lượt tương tác. Quảng cáo này để nhiều người biết đến, không tính số đơn.'
        : 'nhận khoảng ' + count(r.messages) + ' tin nhắn, ' + (direct ? '' : few(r.leads) + ' ' + u + ', ') +
          (r.orders ? 'chốt khoảng ' + count(r.orders) : 'chốt chưa được') + ' đơn/dịch vụ' + (r.orders ? '.' : ' trọn vẹn, nên tăng ngân sách.')) +
      ' Số ước tính, chưa gồm thuế, không phải cam kết.';
    $('fb-copy').textContent = 'Sao chép';
    $('fb-copy').disabled = !r;

    $('fb-table-head').replaceChildren(row('th', ['Ngân sách', 'Hiển thị', 'Tiếp cận',
      ...(branding ? ['Tương tác'] : ['Tin nhắn', 'Chốt'])]));
    $('fb-table-body').replaceChildren(...BUDGETS.map(budget => {
      const t = calc('budget', budget);
      return row('td', [count(budget / 1000000) + ' triệu', ...(t ? [count(t.impressions), count(t.reach),
        ...(branding ? [count(t.engagements)] : [count(t.messages), few(t.orders)])]
        : branding ? ['—','—','—'] : ['—','—','—','—'])]);
    }));
  }
  function applyPreset() {
    const option = industry.selectedOptions[0];
    const [cpm, cpe] = assume[group.value] || [50000, 1200];
    $('fb-cpm').value = cpm;
    $('fb-cpe').value = cpe;
    $('fb-close').value = closeRate[option.dataset.unit] || 100;
    if (option.value !== 'custom') {
      $('fb-rate').value = option.dataset.rate;
      $('fb-cost').value = option.dataset.cost;
    }
    render();
  }
  group.addEventListener('change', () => { selectModels(); applyPreset(); });
  industry.addEventListener('change', applyPreset);
  form.addEventListener('input', render);
  form.addEventListener('change', event => {
    if (event.target.name === 'fb-goal') $('fb-freq').value = isBrand() ? 2 : 1.5;
    render();
  });
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  form.addEventListener('reset', () => requestAnimationFrame(() => {
    group.value = 'restaurant';
    selectModels('viet');
    industry.dispatchEvent(new Event('change', {bubbles:true}));
  }));
  $('fb-copy').addEventListener('click', () => {
    const text = $('fb-example-text').textContent;
    const fallback = () => {
      getSelection().selectAllChildren($('fb-example-text'));
      $('fb-copy').textContent = 'Đã chọn sẵn, bấm giữ để chép';
    };
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(text).then(() => { $('fb-copy').textContent = 'Đã chép'; }, fallback);
  });
  selectModels(industry.value);
  applyPreset();
})();
