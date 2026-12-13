'use strict';
// ===== Nhật ký đau lưng · Quỹ du lịch · Album kỷ niệm =====
// state.back   = { 'YYYY-MM-DD': { bo: { p: 0..10, belt: true|false } } }
// state.fund   = { name, goal, perWeek, entries: [{ date, amount, note }] }
// state.albums = { main: url, 'YYYY-MM': url }

function defaultFund() { return { name: 'Chuyến du lịch gia đình', goal: 15000000, perWeek: 200000, entries: [] }; }
const money = n => (Math.round(n) || 0).toLocaleString('vi-VN') + 'đ';

// ---------- Đau lưng ----------
const BACK_FOR = ['bo'];
const painFace = p => p === undefined ? '❔' : p <= 1 ? '😄' : p <= 3 ? '🙂' : p <= 5 ? '😐' : p <= 7 ? '😣' : '😫';
// "Đã tập" lấy tự động: hôm đó có ✓ việc tập lưng/cổ
function exercisedOn(pid, d) {
  const done = state.done[dkey(d)]?.[pid] || [];
  return state.profiles[pid].items.some(i => done.includes(i.id) && /tập.*(lưng|cổ)|lưng.?cổ/i.test(i.title));
}
function backDays(pid, n, end = new Date()) {
  const out = [];
  for (let k = n - 1; k >= 0; k--) {
    const d = startOfDay(end); d.setDate(d.getDate() - k);
    const b = state.back[dkey(d)]?.[pid];
    out.push({ d, p: b?.p, belt: !!b?.belt, ex: exercisedOn(pid, d), calm: state.calm?.[dkey(d)]?.[pid] });
  }
  return out;
}
const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : null;
const f1 = x => x === null ? '–' : x.toFixed(1);

function renderBackCard() {
  const card = $('#backCard');
  if (!BACK_FOR.includes(current)) { card.hidden = true; return; }
  card.hidden = false;
  const k = dkey(viewDate), b = state.back[k]?.[current] || {};
  const days = backDays(current, 14, viewDate);
  card.innerHTML = `<div class="calm-head"><div class="label">🩺 Lưng hôm nay</div><button id="backReportBtn" class="mini-btn">📊 30 ngày</button></div>
    <div class="pain-row"><span class="pain-face">${painFace(b.p)}</span>
      <input type="range" min="0" max="10" step="1" id="painRange" value="${b.p ?? 0}" class="${b.p === undefined ? 'unset' : ''}">
      <b class="pain-num">${b.p ?? '–'}/10</b></div>
    <div class="sub">0 = không đau · 10 = đau nhất. Kéo để chấm mỗi tối.</div>
    <div class="wbtns" style="margin-top:8px">
      <button data-belt="1" class="${b.belt ? 'primary' : ''}">🦺 ${b.belt ? 'Có đeo đai' : 'Đeo đai?'}</button>
      <button disabled>${exercisedOn(current, viewDate) ? '✅ Đã tập lưng' : '⬜ Chưa tập lưng'}</button>
    </div>
    <div class="pain-bars">${days.map(x => `<i title="${pad(x.d.getDate())}/${pad(x.d.getMonth() + 1)}: ${x.p ?? 'chưa chấm'}" class="${x.p === undefined ? 'none' : x.p >= 6 ? 'hi' : x.p >= 4 ? 'mid' : ''}" style="height:${x.p === undefined ? 6 : 8 + x.p * 9}%"></i>`).join('')}</div>
    <div class="sub">14 ngày gần nhất</div>
    <div id="backReport"></div>`;
}
function backReport(pid) {
  const days = backDays(pid, 30), rated = days.filter(x => x.p !== undefined);
  if (!rated.length) return { html: '<p class="hint">Chưa có ngày nào được chấm. Mỗi tối kéo thanh đau lưng 1 lần nhé.</p>', text: '' };
  const a = avg(rated.map(x => x.p)), max = rated.reduce((m, x) => x.p > m.p ? x : m);
  const ex = avg(rated.filter(x => x.ex).map(x => x.p)), noEx = avg(rated.filter(x => !x.ex).map(x => x.p));
  const calm = avg(rated.filter(x => x.calm === 1).map(x => x.p)), upset = avg(rated.filter(x => x.calm === 0).map(x => x.p));
  const belt = rated.filter(x => x.belt).length, exN = days.filter(x => x.ex).length;
  const fd = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  const high = rated.filter(x => x.p >= 6).map(x => `${fd(x.d)} (${x.p})`);
  const first = avg(rated.slice(0, Math.ceil(rated.length / 2)).map(x => x.p)), last = avg(rated.slice(Math.ceil(rated.length / 2)).map(x => x.p));
  const trend = rated.length >= 6 ? (last < first - 0.5 ? '📉 đang giảm' : last > first + 0.5 ? '📈 đang tăng' : '➡️ ổn định') : '';
  const text = `BÁO CÁO ĐAU LƯNG 30 NGÀY (${fd(days[0].d)} – ${fd(days[29].d)})
- Số ngày có chấm điểm: ${rated.length}/30
- Mức đau trung bình: ${f1(a)}/10 ${trend}
- Cao nhất: ${max.p}/10 ngày ${fd(max.d)}
- Ngày đau ≥ 6: ${high.length ? high.join(', ') : 'không có'}
- Số ngày tập phục hồi lưng/cổ: ${exN}/30 · Số ngày đeo đai: ${belt}
- Đau TB ngày CÓ tập: ${f1(ex)} · ngày KHÔNG tập: ${f1(noEx)}`;
  const html = `<div class="back-report">
    <p>Trung bình <b>${f1(a)}/10</b> ${trend} · cao nhất <b>${max.p}</b> (${fd(max.d)}) · chấm ${rated.length}/30 ngày</p>
    <p>🏋️ Ngày có tập: <b>${f1(ex)}</b> · không tập: <b>${f1(noEx)}</b>${ex !== null && noEx !== null && ex < noEx ? ' → tập đều giúp đỡ đau 👍' : ''}</p>
    ${calm !== null || upset !== null ? `<p>😌 Ngày bình tĩnh: <b>${f1(calm)}</b> · ngày lỡ lớn tiếng: <b>${f1(upset)}</b>${calm !== null && upset !== null && upset > calm + 0.5 ? ' → đau nhiều dễ nóng hơn, ngày đau hãy nghỉ ngơi và nói chậm lại' : ''}</p>` : ''}
    <p>🦺 Đeo đai ${belt} ngày · tập ${exN}/30 ngày</p>
    <button id="copyBackReport" class="primary">📋 Copy báo cáo gửi bác sĩ</button></div>`;
  return { html, text };
}

// ---------- Quỹ du lịch ----------
const fundTotal = () => (state.fund?.entries || []).reduce((s, x) => s + (+x.amount || 0), 0);
function fundCard() {
  const f = state.fund, have = fundTotal(), p = f.goal ? Math.min(100, Math.round(have / f.goal * 100)) : 0;
  const weeksLeft = f.perWeek ? Math.ceil(Math.max(0, f.goal - have) / f.perWeek) : null;
  return `<div class="card fund">
    <div class="calm-head"><div><div class="label">🐷 Quỹ du lịch</div><b>${esc(f.name)}</b></div><div class="big">${p}%</div></div>
    <div class="meter fund-meter"><i style="width:${p}%"></i></div>
    <div class="sub">${money(have)} / ${money(f.goal)}${weeksLeft ? ` · góp ${money(f.perWeek)}/tuần thì còn khoảng ${weeksLeft} tuần` : have >= f.goal ? ' · 🎉 Đủ tiền đi chơi rồi!' : ''}</div>
    <div class="add-row"><input id="fundAmt" type="number" inputmode="numeric" step="10000" placeholder="Số tiền góp" value="${f.perWeek || ''}"><input id="fundNote" placeholder="Ghi chú (vd. tuần đạt 80%)"><button id="fundAdd" class="primary">Góp</button></div>
    ${f.entries.length ? `<div class="fund-log">${f.entries.slice(-5).reverse().map(x => `<div>${x.date.split('-').reverse().slice(0, 2).join('/')} · <b>${money(x.amount)}</b>${x.note ? ' · ' + esc(x.note) : ''}</div>`).join('')}</div>` : ''}
    <details><summary class="hint">Sửa mục tiêu quỹ</summary>
      <label>Tên chuyến đi<input id="fundName" value="${esc(f.name)}"></label>
      <div class="two"><label>Mục tiêu (đ)<input id="fundGoal" type="number" step="100000" value="${f.goal}"></label>
      <label>Góp mỗi tuần (đ)<input id="fundWeek" type="number" step="10000" value="${f.perWeek}"></label></div>
      <button id="fundSave">Lưu</button> <button id="fundUndo" class="danger">Xoá lần góp gần nhất</button></details>
  </div>`;
}

// ---------- Album kỷ niệm ----------
function albumCard(per) {
  const key = per.type === 'month' ? per.key.slice(1) : 'main';
  const url = state.albums[key] || '';
  const title = per.type === 'month' ? `📸 Album ${per.label.toLowerCase()}` : '📸 Album gia đình';
  let months = '';
  if (per.type === 'year') {
    const Y = per.start.getFullYear();
    const list = [...Array(12)].map((_, m) => [m + 1, state.albums[`${Y}-${pad(m + 1)}`]]).filter(([, u]) => u);
    months = list.length ? `<div class="album-months">${list.map(([m, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">Tháng ${m}</a>`).join('')}</div>` : '<p class="hint">Mỗi tháng gắn link album ở phần tổng kết tháng.</p>';
  }
  return `<div class="card">
    <h3>${title}</h3>
    ${url ? `<a class="album-link" href="${esc(url)}" target="_blank" rel="noopener">🖼️ Mở album</a>` : '<p class="hint">Dán link album Google Photos (đã bật chia sẻ) để cả nhà cùng xem lại.</p>'}
    <div class="add-row"><input id="albumUrl" data-albumkey="${key}" value="${esc(url)}" placeholder="https://photos.app.goo.gl/..."><button id="albumSave">Lưu</button></div>
    ${months}
    <p class="hint">Gợi ý: mỗi tháng chọn 3–5 tấm đẹp nhất + 1 bức tranh bé vẽ.</p></div>`;
}

document.addEventListener('input', e => {
  if (e.target.id !== 'painRange') return;
  const v = +e.target.value, k = dkey(viewDate);
  state.back[k] ??= {}; state.back[k][current] = { ...(state.back[k][current] || {}), p: v };
  e.target.classList.remove('unset');
  $('.pain-face').textContent = painFace(v); $('.pain-num').textContent = v + '/10';
});
document.addEventListener('change', e => { if (e.target.id === 'painRange') { save(); renderBackCard(); } });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-belt],#backReportBtn,#copyBackReport,#fundAdd,#fundSave,#fundUndo,#albumSave');
  if (!t) return;
  if (t.dataset.belt) {
    const k = dkey(viewDate); state.back[k] ??= {};
    const b = (state.back[k][current] ??= {}); b.belt = !b.belt; save(); return renderBackCard();
  }
  if (t.id === 'backReportBtn') { const r = $('#backReport'); r.innerHTML = r.innerHTML ? '' : backReport(current).html; return; }
  if (t.id === 'copyBackReport') { const { text } = backReport(current); return navigator.clipboard.writeText(text).then(() => toast('Đã copy báo cáo'), () => prompt('Copy:', text)); }
  if (t.id === 'fundAdd') {
    const amt = +$('#fundAmt').value;
    if (!amt) return toast('Nhập số tiền');
    state.fund.entries.push({ date: dkey(new Date()), amount: amt, note: $('#fundNote').value.trim() });
    save(); toast(`🐷 Đã góp ${money(amt)}!`); return renderReview();
  }
  if (t.id === 'fundSave') {
    state.fund.name = $('#fundName').value.trim() || state.fund.name;
    state.fund.goal = Math.max(0, +$('#fundGoal').value || 0); state.fund.perWeek = Math.max(0, +$('#fundWeek').value || 0);
    save(); toast('Đã lưu'); return renderReview();
  }
  if (t.id === 'fundUndo' && state.fund.entries.length && confirm('Xoá lần góp gần nhất?')) { state.fund.entries.pop(); save(); return renderReview(); }
  if (t.id === 'albumSave') {
    const inp = $('#albumUrl'), v = inp.value.trim();
    if (v && !/^https:\/\//.test(v)) return toast('Link phải bắt đầu bằng https://');
    if (v) state.albums[inp.dataset.albumkey] = v; else delete state.albums[inp.dataset.albumkey];
    save(); toast('Đã lưu link album'); return renderReview();
  }
});
