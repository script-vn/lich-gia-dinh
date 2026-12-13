'use strict';
// ===== Thực đơn tuần + danh sách đi chợ (trong tab "Cả tuần") =====
// state.dishes  = [{ id, name, ing: 'thịt bằm, trứng', veg }]
// state.meals   = { 'YYYY-MM-DD': { b: 'sáng', l: 'trưa', d: 'tối' } }   (nhiều món cách nhau bởi dấu phẩy)
// state.shop    = { 'W<thứ 2>': { done: [tên], extra: [tên] } }

const DISH_KINDS = { sang: '🌅 Ăn sáng', chinh: '🍖 Món chính', canh: '🍲 Canh', rau: '🥦 Rau', khac: '🍉 Khác' };
function defaultDishes() {
  const d = (k, name, kind, ing, veg = false) => ({ id: 'd' + k, name, kind, ing, veg });
  return [
    d(1, 'Cháo thịt bằm', 'sang', 'gạo, thịt bằm, hành lá'),
    d(3, 'Bánh mì trứng', 'sang', 'bánh mì, trứng, dưa leo'),
    d(4, 'Xôi chà bông', 'sang', 'nếp, chà bông'),
    d(5, 'Phở bò', 'sang', 'bánh phở, thịt bò, nước dùng đông lạnh, hành lá, rau thơm'),
    d(6, 'Bún gà', 'sang', 'bún, thịt gà, hành lá'),
    d(19, 'Cháo nấm chay', 'sang', 'gạo, nấm, cà rốt', true),
    d(20, 'Bánh mì chay', 'sang', 'bánh mì, đậu hũ, dưa leo', true),
    d(18, 'Bún xào chay', 'sang', 'bún khô, nấm, cà rốt, giá', true),
    d(2, 'Trứng hấp thịt', 'chinh', 'trứng, thịt bằm, nấm mèo'),
    d(8, 'Cá kho tộ', 'chinh', 'cá, hành tím, tiêu'),
    d(9, 'Thịt kho trứng', 'chinh', 'thịt ba chỉ, trứng, nước dừa'),
    d(10, 'Gà xào sả ớt', 'chinh', 'thịt gà, sả, ớt'),
    d(11, 'Bò xào rau củ', 'chinh', 'thịt bò, bông cải, cà rốt'),
    d(15, 'Đậu hũ sốt cà', 'chinh', 'đậu hũ, cà chua, hành lá', true),
    d(23, 'Nấm kho tiêu', 'chinh', 'nấm rơm, tiêu, nước tương', true),
    d(24, 'Đậu hũ chiên sả', 'chinh', 'đậu hũ, sả, ớt', true),
    d(7, 'Canh chua cá', 'canh', 'cá, cà chua, thơm, giá, đậu bắp, rau om'),
    d(12, 'Canh bí đỏ thịt bằm', 'canh', 'bí đỏ, thịt bằm'),
    d(13, 'Canh rau ngót', 'canh', 'rau ngót, thịt bằm'),
    d(16, 'Canh nấm chay', 'canh', 'nấm các loại, cà rốt, đậu hũ', true),
    d(21, 'Canh rau củ chay', 'canh', 'su su, cà rốt, bắp', true),
    d(14, 'Rau muống xào tỏi', 'rau', 'rau muống, tỏi', true),
    d(17, 'Rau củ xào chay', 'rau', 'bông cải, cà rốt, bắp non, nấm', true),
    d(25, 'Cải luộc chấm kho quẹt', 'rau', 'cải ngọt'),
    d(22, 'Trái cây', 'khac', 'trái cây', true),
  ];
}

let kMode = 'lich'; // 'lich' | 'menu' | 'shop'
let kAnchor = new Date();
const MEALS = [['b', '🌅 Sáng'], ['l', '☀️ Trưa'], ['d', '🌙 Tối']];

const mondayOf = d => { const s = startOfDay(d); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s; };
const weekDates = d => { const m = mondayOf(d); return [...Array(7)].map((_, k) => { const x = new Date(m); x.setDate(x.getDate() + k); return x; }); };
const splitDishes = s => String(s || '').split(',').map(x => x.trim()).filter(x => x && !x.startsWith('('));
const findDish = name => state.dishes.find(x => x.name.toLowerCase() === name.toLowerCase());

function renderWeekTab() {
  $('#weekSeg').innerHTML = `<div class="seg">${[['lich', '🗓️ Lịch'], ['menu', '🍳 Thực đơn'], ['shop', '🛒 Đi chợ']].map(([k, l]) =>
    `<button data-kmode="${k}" class="${kMode === k ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  const lich = kMode === 'lich';
  $('#weekGrid').hidden = $('#weekHint').hidden = !lich;
  $('#kitchenView').hidden = lich;
  $('#fab').hidden = !lich;
  if (lich) return renderWeek();
  const dates = weekDates(kAnchor), m = dates[0], e = dates[6];
  const nav = `<div class="rv-nav"><button data-knav="-1">‹</button><b>Tuần ${pad(m.getDate())}/${pad(m.getMonth() + 1)} – ${pad(e.getDate())}/${pad(e.getMonth() + 1)}</b><button data-knav="1">›</button></div>`;
  $('#kitchenView').innerHTML = nav + (kMode === 'menu' ? menuHtml(dates) : shopHtml(dates));
}

function menuHtml(dates) {
  const opts = state.dishes.map(x => `<option value="${esc(x.name)}">`).join('');
  const days = dates.map(d => {
    const k = dkey(d), m = state.meals[k] || {}, vi = typeof vegInfo === 'function' ? vegInfo(d) : null;
    const l = Lunar.toLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
    return `<div class="card menu-day ${vi ? 'vegday' : ''} ${isToday(d) ? 'today' : ''}">
      <div class="menu-head"><b>${DAY_FULL[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}</b>
        <small>${l.day}/${l.month} ÂL${vi ? ' · 🥗 <b>Ngày chay</b>' : ''}</small></div>
      ${MEALS.map(([mk, ml]) => `<label class="meal"><span>${ml}</span>
        <input list="dishList" data-meal="${k}|${mk}" value="${esc(m[mk] || '')}" placeholder="${vi ? 'món chay…' : 'chọn hoặc gõ món…'}"></label>`).join('')}
    </div>`;
  }).join('');
  return `<datalist id="dishList">${opts}</datalist>
    <div class="kbtns"><button id="kSuggest" class="primary">✨ Gợi ý các bữa còn trống</button><button id="kCopyPrev">📋 Chép tuần trước</button><button id="kClear" class="danger">Xoá tuần</button></div>
    <p class="hint">Nhiều món trong 1 bữa thì cách nhau dấu phẩy, ví dụ: <i>Cá kho tộ, Canh rau ngót</i>. Ngày chay 🥗 app chỉ gợi ý món chay. Trưa ngày thường gợi ý ăn lại đồ nấu dư tối hôm trước.</p>
    ${days}${dishesEditor()}`;
}
function dishesEditor() {
  return `<details class="card"><summary><b>📖 Món ăn của nhà mình (${state.dishes.length} món)</b></summary>
    <p class="hint">Nhập nguyên liệu (cách nhau dấu phẩy) để app tự lên danh sách đi chợ.</p>
    <div class="dish-list">${state.dishes.map(x => `<div class="dish-row" data-dish="${x.id}">
      <input data-f="name" value="${esc(x.name)}"><select data-f="kind">${Object.entries(DISH_KINDS).map(([k, l]) => `<option value="${k}" ${(x.kind || 'chinh') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><input data-f="ing" value="${esc(x.ing)}" placeholder="nguyên liệu">
      <label class="check"><input type="checkbox" data-f="veg" ${x.veg ? 'checked' : ''}>chay</label><button data-deldish="${x.id}" aria-label="Xoá">✕</button></div>`).join('')}</div>
    <button id="kAddDish">＋ Thêm món</button> <button id="kSaveDishes" class="primary">Lưu danh sách món</button></details>`;
}

function shopItems(dates) {
  const need = new Map(), unknown = new Set();
  for (const d of dates) {
    const m = state.meals[dkey(d)] || {};
    for (const [mk] of MEALS) for (const name of splitDishes(m[mk])) {
      const dish = findDish(name);
      if (!dish) { unknown.add(name); continue; }
      for (const ing of splitDishes(dish.ing)) {
        const key = ing.toLowerCase();
        if (!need.has(key)) need.set(key, { name: ing, dishes: new Set() });
        need.get(key).dishes.add(dish.name);
      }
    }
  }
  return { need: [...need.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi')), unknown: [...unknown] };
}
function shopHtml(dates) {
  const wk = 'W' + dkey(dates[0]), sh = (state.shop[wk] ??= { done: [], extra: [] });
  const { need, unknown } = shopItems(dates);
  const row = (name, sub) => `<label class="shop-row ${sh.done.includes(name) ? 'got' : ''}"><input type="checkbox" data-shop="${esc(name)}" ${sh.done.includes(name) ? 'checked' : ''}>
    <span>${esc(name)}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
  const left = need.filter(x => !sh.done.includes(x.name)).length + sh.extra.filter(x => !sh.done.includes(x)).length;
  return `<div class="card">
    <h3>🛒 Cần mua (${left} món còn lại)</h3>
    ${need.length || sh.extra.length ? '' : '<p class="hint">Chưa có gì. Lên thực đơn ở mục 🍳 trước, app sẽ tự gom nguyên liệu.</p>'}
    ${need.map(x => row(x.name, [...x.dishes].join(', '))).join('')}
    ${sh.extra.map(x => row(x, 'thêm tay') + `<button class="mini" data-delextra="${esc(x)}">✕</button>`).join('')}
    <div class="add-row"><input id="kExtra" placeholder="Thêm đồ cần mua (sữa, giấy, nước rửa chén…)"><button id="kAddExtra">＋</button></div>
    <div class="kbtns"><button id="kCopyShop" class="primary">📋 Copy để gửi Zalo</button><button id="kResetShop">Bỏ hết dấu ✓</button></div>
    ${unknown.length ? `<p class="hint">⚠️ Món chưa có nguyên liệu: <b>${unknown.map(esc).join(', ')}</b>. Thêm vào "Món ăn của nhà mình" ở mục 🍳.</p>` : ''}
  </div>`;
}

function suggestWeek(dates) {
  const used = new Set();
  const pick = (kind, veg) => {
    const pool = state.dishes.filter(x => (x.kind || 'chinh') === kind && (!veg || x.veg));
    const fresh = pool.filter(x => !used.has(x.name)), list = fresh.length ? fresh : pool;
    if (!list.length) return '';
    const x = list[Math.floor(Math.random() * list.length)]; used.add(x.name); return x.name;
  };
  const meal = veg => ['chinh', 'canh', 'rau'].map(k => pick(k, veg)).filter(Boolean).join(', ');
  let n = 0;
  for (const d of dates) {
    const k = dkey(d), m = (state.meals[k] ??= {}), veg = typeof vegInfo === 'function' && !!vegInfo(d);
    const weekday = d.getDay() >= 1 && d.getDay() <= 5;
    if (!m.b) { m.b = pick('sang', veg); n++; }
    if (!m.l) { m.l = weekday ? (veg ? meal(true) : '(ăn lại đồ tối qua)') : meal(veg); n++; }
    if (!m.d) { m.d = meal(veg); n++; }
  }
  return n;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-kmode],[data-knav],#kSuggest,#kCopyPrev,#kClear,#kAddDish,#kSaveDishes,[data-deldish],#kAddExtra,[data-delextra],#kCopyShop,#kResetShop');
  if (!t) return;
  const dates = weekDates(kAnchor), wk = 'W' + dkey(dates[0]);
  if (t.dataset.kmode) { kMode = t.dataset.kmode; return renderWeekTab(); }
  if (t.dataset.knav) { kAnchor = new Date(kAnchor); kAnchor.setDate(kAnchor.getDate() + 7 * t.dataset.knav); return renderWeekTab(); }
  if (t.id === 'kSuggest') { const n = suggestWeek(dates); save(); toast(n ? `Đã gợi ý ${n} bữa. Sửa lại theo ý thích nhé.` : 'Các bữa đã có món hết rồi'); return renderWeekTab(); }
  if (t.id === 'kCopyPrev') {
    for (const d of dates) { const p = new Date(d); p.setDate(p.getDate() - 7); if (state.meals[dkey(p)]) state.meals[dkey(d)] = { ...state.meals[dkey(p)] }; }
    save(); return renderWeekTab();
  }
  if (t.id === 'kClear' && confirm('Xoá thực đơn tuần này?')) { for (const d of dates) delete state.meals[dkey(d)]; save(); return renderWeekTab(); }
  if (t.id === 'kAddDish') { state.dishes.push({ id: 'd' + Date.now().toString(36), name: 'Món mới', kind: 'chinh', ing: '', veg: false }); save(); renderWeekTab(); $('#kitchenView details').open = true; return; }
  if (t.dataset.deldish) { state.dishes = state.dishes.filter(x => x.id !== t.dataset.deldish); save(); renderWeekTab(); $('#kitchenView details').open = true; return; }
  if (t.id === 'kSaveDishes') {
    document.querySelectorAll('[data-dish]').forEach(r => {
      const x = state.dishes.find(d => d.id === r.dataset.dish); if (!x) return;
      x.name = r.querySelector('[data-f=name]').value.trim() || x.name;
      x.ing = r.querySelector('[data-f=ing]').value.trim();
      x.kind = r.querySelector('[data-f=kind]').value;
      x.veg = r.querySelector('[data-f=veg]').checked;
    });
    save(); toast('Đã lưu danh sách món'); return renderWeekTab();
  }
  const sh = (state.shop[wk] ??= { done: [], extra: [] });
  if (t.id === 'kAddExtra') { const v = $('#kExtra').value.trim(); if (v && !sh.extra.includes(v)) { sh.extra.push(v); save(); } return renderWeekTab(); }
  if (t.dataset.delextra) { sh.extra = sh.extra.filter(x => x !== t.dataset.delextra); save(); return renderWeekTab(); }
  if (t.id === 'kResetShop') { sh.done = []; save(); return renderWeekTab(); }
  if (t.id === 'kCopyShop') {
    const { need } = shopItems(dates);
    const all = [...need.map(x => x.name), ...sh.extra].filter(x => !sh.done.includes(x));
    const text = `🛒 Đi chợ tuần ${pad(dates[0].getDate())}/${pad(dates[0].getMonth() + 1)}:\n` + all.map(x => '☐ ' + x).join('\n');
    navigator.clipboard.writeText(text).then(() => toast('Đã copy danh sách đi chợ'), () => prompt('Copy:', text));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.meal) {
    const [k, mk] = t.dataset.meal.split('|'), v = t.value.trim();
    state.meals[k] ??= {};
    if (v) state.meals[k][mk] = v; else delete state.meals[k][mk];
    if (!Object.keys(state.meals[k]).length) delete state.meals[k];
    save();
  }
  if (t.dataset.shop !== undefined) {
    const wk = 'W' + dkey(weekDates(kAnchor)[0]), sh = (state.shop[wk] ??= { done: [], extra: [] }), name = t.dataset.shop;
    t.checked ? sh.done.push(name) : (sh.done = sh.done.filter(x => x !== name));
    save(); renderWeekTab();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'kExtra') $('#kAddExtra').click(); });
