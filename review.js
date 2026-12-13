'use strict';
// ===== Tổng kết tuần / tháng / năm + phần thưởng =====
// Dùng chung từ app.js / events.js: state, save, renderAll, itemsFor, dkey, pad, esc, toast, CATS, EV_TYPES,
// lunarToSolarSafe, milestoneLabel, startOfDay.

function defaultRewards() {
  return {
    thresholds: { week: 70, month: 70, year: 65 },
    items: {
      family: { week: 'Tối thứ 7 xem phim cả nhà + bỏng ngô', month: 'Đi ăn nhà hàng cả nhà', year: '🏖️ Chuyến du lịch gia đình' },
      bo: { week: '1 ly cà phê yêu thích + 1 buổi tối tự do', month: 'Mua 1 cuốn sách / khoá học muốn học', year: 'Món đồ mơ ước (đàn tốt hơn, đồng hồ…)' },
      me: { week: 'Bố nấu và dọn trọn 1 tối, mẹ được nghỉ', month: '1 buổi spa / massage', year: 'Món quà mẹ thích nhất' },
      be: { week: 'Bé chọn công viên / món ăn cuối tuần', month: 'Bộ màu vẽ / sách tranh mới', year: 'Đồ chơi lớn bé mong ước' },
    },
  };
}

let rvType = 'week';
let rvAnchor = new Date();
const RV_WHO = () => [['family', '👨‍👩‍👧 Cả nhà'], ...Object.entries(state.profiles).map(([id, p]) => [id, `${p.emoji} ${p.name}`])];

// ---------- Kỳ tổng kết ----------
function periodOf(type, d) {
  const x = startOfDay(d);
  if (type === 'week') {
    const s = new Date(x); s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
    const e = new Date(s); e.setDate(e.getDate() + 6);
    return { type, start: s, end: e, key: 'W' + dkey(s), label: `Tuần ${pad(s.getDate())}/${pad(s.getMonth() + 1)} – ${pad(e.getDate())}/${pad(e.getMonth() + 1)}` };
  }
  if (type === 'month') {
    const s = new Date(x.getFullYear(), x.getMonth(), 1), e = new Date(x.getFullYear(), x.getMonth() + 1, 0);
    return { type, start: s, end: e, key: `M${s.getFullYear()}-${pad(s.getMonth() + 1)}`, label: `Tháng ${s.getMonth() + 1}/${s.getFullYear()}` };
  }
  const s = new Date(x.getFullYear(), 0, 1), e = new Date(x.getFullYear(), 11, 31);
  return { type, start: s, end: e, key: `Y${s.getFullYear()}`, label: `Năm ${s.getFullYear()}` };
}
function shiftAnchor(dir) {
  const d = new Date(rvAnchor);
  if (rvType === 'week') d.setDate(d.getDate() + 7 * dir);
  else if (rvType === 'month') d.setMonth(d.getMonth() + dir, 1);
  else d.setFullYear(d.getFullYear() + dir);
  rvAnchor = d;
}

// ---------- Thống kê ----------
// Chỉ tính từ ngày người đó bắt đầu dùng app (ngày đầu tiên có đánh dấu ✓ / nước / bình tĩnh)
function trackingStart(pid) {
  let min = null;
  const scan = obj => { for (const [k, v] of Object.entries(obj || {})) if (v && v[pid] !== undefined && (!Array.isArray(v[pid]) || v[pid].length) && (!min || k < min)) min = k; };
  scan(state.done); scan(state.water); scan(state.calm);
  return min;
}
function statsFor(pid, start, end) {
  const ts = trackingStart(pid);
  if (!ts) return null;
  const today = startOfDay(new Date());
  const from = new Date(Math.max(start, new Date(ts + 'T00:00:00'))), to = new Date(Math.min(end, today));
  if (from > to) return null;
  const p = state.profiles[pid], r = { sched: 0, got: 0, days: 0, cats: {}, items: {}, waterDays: 0, calmOk: 0, calmRated: 0 };
  for (const d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
    const k = dkey(d), its = itemsFor(pid, d), done = state.done[k]?.[pid] || [];
    r.days++;
    for (const i of its.filter(i => i.track !== false)) {
      const ok = done.includes(i.id) ? 1 : 0;
      r.sched++; r.got += ok;
      (r.cats[i.cat] ??= { s: 0, g: 0 }); r.cats[i.cat].s++; r.cats[i.cat].g += ok;
      (r.items[i.id] ??= { title: i.title, s: 0, g: 0 }); r.items[i.id].s++; r.items[i.id].g += ok;
    }
    if (p.waterGoal > 0 && (state.water[k]?.[pid] || 0) >= p.waterGoal) r.waterDays++;
    const c = state.calm?.[k]?.[pid];
    if (c !== undefined) { r.calmRated++; if (c === 1) r.calmOk++; }
  }
  r.pct = r.sched ? Math.round(r.got / r.sched * 100) : 0;
  const ranked = Object.values(r.items).filter(x => x.s >= 3).sort((a, b) => b.g / b.s - a.g / a.s);
  r.best = ranked.slice(0, 3); r.worst = ranked.slice(-3).reverse().filter(x => !r.best.includes(x));
  return r;
}
function familyStats(start, end) {
  const per = {};
  for (const pid of Object.keys(state.profiles)) { const s = statsFor(pid, start, end); if (s && s.sched) per[pid] = s; }
  const vals = Object.values(per);
  return { per, pct: vals.length ? Math.round(vals.reduce((a, s) => a + s.pct, 0) / vals.length) : null };
}
function rating(pct) {
  if (pct === null || pct === undefined) return { stars: '', label: 'Chưa có dữ liệu' };
  if (pct >= 85) return { stars: '🌟🌟🌟', label: 'Xuất sắc' };
  if (pct >= 70) return { stars: '🌟🌟', label: 'Rất tốt' };
  if (pct >= 50) return { stars: '🌟', label: 'Khá' };
  return { stars: '💪', label: 'Cố lên, kỳ sau sẽ tốt hơn' };
}

// ---------- Giao diện ----------
function rewardBox(per, who, pct, ended) {
  const R = state.rewards, th = R.thresholds[per.type], text = R.items[who]?.[per.type] || '';
  if (!text) return '';
  const rv = state.reviews[per.key] || {}, claimed = rv.claimed?.[who];
  const daysLeft = Math.round((per.end - startOfDay(new Date())) / 86400000);
  if (pct === null) return `<div class="reward muted">🎁 ${esc(text)} <small>(cần ≥ ${th}%)</small></div>`;
  if (!ended) return `<div class="reward ${pct >= th ? 'on' : ''}">🎁 ${esc(text)}<br><small>${pct >= th ? `Đang đạt mục tiêu ${th}%, giữ vững ${daysLeft + 1} ngày nữa!` : `Cần ≥ ${th}% (đang ${pct}%), còn ${daysLeft + 1} ngày`}</small></div>`;
  if (pct >= th) return `<div class="reward won">🎉 Đạt mục tiêu! Phần thưởng: <b>${esc(text)}</b>
    <button data-claim="${who}" class="${claimed ? '' : 'primary'}">${claimed ? '✓ Đã thưởng' : 'Đánh dấu đã thưởng'}</button></div>`;
  return `<div class="reward muted">🎁 ${esc(text)}: chưa đạt (${pct}% / ${th}%). Kỳ sau cố lên nhé!</div>`;
}
function catBars(s) {
  return Object.entries(s.cats).filter(([, v]) => v.s).sort((a, b) => b[1].s - a[1].s).map(([k, v]) => {
    const c = CATS[k] || CATS.nghi, p = Math.round(v.g / v.s * 100);
    return `<div class="cbar"><span>${c.icon} ${c.label}</span><div class="meter"><i style="width:${p}%;background:${c.color}"></i></div><b>${p}%</b></div>`;
  }).join('');
}
function personCard(per, pid, s, ended) {
  const p = state.profiles[pid], rt = rating(s.pct);
  const extra = [];
  if (p.waterGoal > 0) extra.push(`💧 Đủ nước ${s.waterDays}/${s.days} ngày`);
  if (s.calmRated) extra.push(`😌 Bình tĩnh ${s.calmOk}/${s.calmRated} ngày`);
  return `<div class="card rv-person">
    <div class="rv-head"><b>${esc(p.emoji)} ${esc(p.name)}</b><span class="rv-score">${s.pct}% ${rt.stars}</span></div>
    <div class="sub">${s.got}/${s.sched} việc trong ${s.days} ngày · ${rt.label}${extra.length ? ' · ' + extra.join(' · ') : ''}</div>
    ${catBars(s)}
    ${s.best.length ? `<p class="rv-list">💚 <b>Làm đều nhất:</b> ${s.best.map(x => `${esc(x.title)} (${Math.round(x.g / x.s * 100)}%)`).join(' · ')}</p>` : ''}
    ${s.worst.length ? `<p class="rv-list">🔸 <b>Hay bị lỡ:</b> ${s.worst.map(x => `${esc(x.title)} (${Math.round(x.g / x.s * 100)}%)`).join(' · ')}<br><small>Gợi ý: dời sang giờ khác dễ làm hơn, làm ngắn lại, hoặc bỏ bớt.</small></p>` : ''}
    ${rewardBox(per, pid, s.pct, ended)}
  </div>`;
}
function yearExtras(per) {
  const Y = per.start.getFullYear();
  // 12 tháng
  const months = [];
  for (let m = 0; m < 12; m++) {
    const f = familyStats(new Date(Y, m, 1), new Date(Y, m + 1, 0));
    months.push(f.pct);
  }
  const valid = months.map((v, i) => [v, i]).filter(([v]) => v !== null);
  const best = valid.sort((a, b) => b[0] - a[0])[0];
  const bars = months.map((v, i) => `<div class="ym"><i style="height:${v === null ? 2 : Math.max(4, v)}%" class="${v === null ? 'none' : ''}" title="Tháng ${i + 1}: ${v ?? '–'}%"></i><span>${i + 1}</span></div>`).join('');
  // Dấu mốc trong năm
  const marks = [];
  for (const ev of state.events) {
    if (!ev.day || !ev.month || ev.type === 'le' || ev.type === 'gio') continue;
    let d = null;
    if (ev.type === 'moc') { if (ev.year === Y) d = ev.cal === 'lunar' ? lunarToSolarSafe(ev.day, ev.month, Y) : new Date(Y, ev.month - 1, ev.day); }
    else if (!ev.year || ev.year <= Y) d = ev.cal === 'lunar' ? lunarToSolarSafe(ev.day, ev.month, Y) : new Date(Y, ev.month - 1, ev.day);
    if (d) marks.push({ d, ev, ml: ev.year ? milestoneLabel(ev, Y - ev.year) : '' });
  }
  marks.sort((a, b) => a.d - b.d);
  // Phần thưởng đã nhận trong năm
  const won = [];
  for (const [k, rv] of Object.entries(state.reviews)) {
    if (!rv.claimed || !(k.startsWith('W' + Y) || k.startsWith('M' + Y) || k === 'Y' + Y)) continue;
    const t = k[0] === 'W' ? 'week' : k[0] === 'M' ? 'month' : 'year';
    for (const [who, ok] of Object.entries(rv.claimed)) if (ok) won.push(`${k[0] === 'W' ? 'Tuần ' + k.slice(9, 11) + '/' + k.slice(6, 8) : k[0] === 'M' ? 'Tháng ' + +k.slice(6) : 'Năm'}: ${esc(state.rewards.items[who]?.[t] || '')}`);
  }
  return `<div class="card"><h3>📈 12 tháng của cả nhà</h3><div class="ybars">${bars}</div>
      ${best ? `<p class="sub">Tháng tốt nhất: <b>tháng ${best[1] + 1}</b> (${best[0]}%)</p>` : ''}</div>
    <div class="card"><h3>🌳 Dấu ấn năm ${Y}</h3>
      ${marks.length ? marks.map(x => `<div class="evmini"><span class="cd">${pad(x.d.getDate())}/${pad(x.d.getMonth() + 1)}</span><span>${(EV_TYPES[x.ev.type] || EV_TYPES.khac).icon} <b>${esc(x.ev.title)}</b>${x.ml ? ' · ' + x.ml : ''}</span></div>`).join('') : '<p class="hint">Điền ngày đặc biệt ở tab Kỷ niệm để thấy dấu ấn của năm.</p>'}
      <button data-view-jump="journey">Xem hành trình gia đình</button></div>
    <div class="card"><h3>🎁 Phần thưởng đã nhận trong năm (${won.length})</h3>
      ${won.length ? '<ul>' + won.map(w => `<li>${w}</li>`).join('') + '</ul>' : '<p class="hint">Chưa có. Mỗi lần thưởng nhớ bấm "Đánh dấu đã thưởng" để lưu lại kỷ niệm.</p>'}</div>`;
}
function notesCard(per) {
  const n = state.reviews[per.key]?.notes || {};
  const q = per.type === 'year'
    ? [['good', '🌟 Năm nay gia đình mình tự hào nhất về điều gì?'], ['improve', '🔧 Điều gì muốn làm khác đi?'], ['next', '🎯 3 mục tiêu cho năm tới (sức khoẻ · gia đình · bản thân)']]
    : [['good', '🌟 Điều làm tốt'], ['improve', '🔧 Cần cải thiện'], ['next', `🎯 Mục tiêu ${per.type === 'week' ? 'tuần' : 'tháng'} sau`]];
  return `<div class="card"><h3>📝 Cùng nhìn lại</h3>
    ${q.map(([k, l]) => `<label>${l}<textarea data-note="${k}" rows="2">${esc(n[k] || '')}</textarea></label>`).join('')}
    <button id="saveNotes" class="primary">Lưu ghi chú</button>
    <p class="hint">${per.type === 'week' ? 'Làm trong buổi họp gia đình tối Chủ nhật: mỗi người nói 1 điều mình làm tốt và 1 lời cảm ơn người khác.' : 'Cả nhà cùng ngồi lại, bé cũng được nói. Ghi lại để cuối năm đọc lại.'}</p></div>`;
}
function rewardsEditor() {
  const R = state.rewards, T = [['week', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']];
  return `<details class="card"><summary><b>🎁 Sửa phần thưởng & mục tiêu</b></summary>
    <div class="three">${T.map(([t, l]) => `<label>Mục tiêu ${l} (%)<input type="number" min="0" max="100" data-th="${t}" value="${R.thresholds[t]}"></label>`).join('')}</div>
    ${RV_WHO().map(([who, name]) => `<p><b>${esc(name)}</b></p>${T.map(([t, l]) => `<label>${l}<input data-rw="${who}|${t}" value="${esc(R.items[who]?.[t] || '')}"></label>`).join('')}`).join('')}
    <button id="saveRewards" class="primary">Lưu phần thưởng</button>
    <p class="hint">Thưởng nên là trải nghiệm cùng nhau hơn là đồ vật. Phần thưởng của bé: cho bé tự chọn.</p></details>`;
}

function renderReview() {
  const per = periodOf(rvType, rvAnchor), today = startOfDay(new Date()), ended = per.end < today;
  const fam = familyStats(per.start, per.end), rt = rating(fam.pct);
  const future = per.start > today;
  let html = `<div class="seg">${[['week', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']].map(([t, l]) =>
    `<button data-rvtype="${t}" class="${rvType === t ? 'active' : ''}">${l}</button>`).join('')}</div>
    <div class="rv-nav"><button data-rvnav="-1">‹</button><b>${per.label}</b>${ended ? '' : ' <span class="badge" style="--c:#0f766e">đang diễn ra</span>'}<button data-rvnav="1">›</button></div>`;
  if (future) { $('#reviewView').innerHTML = html + '<p class="empty">Kỳ này chưa bắt đầu.</p>' + rewardsEditor(); return; }
  html += `<div class="card rv-family">
    <div class="label">👨‍👩‍👧 Cả nhà</div>
    <div class="big">${fam.pct ?? '–'}${fam.pct !== null ? '%' : ''} <small>${rt.stars} ${rt.label}</small></div>
    ${fam.pct === null ? '<p class="hint">Chưa có ai đánh dấu ✓ trong kỳ này. Mỗi ngày bấm vòng tròn bên trái các việc đã làm để app tính điểm.</p>' : ''}
    ${rewardBox(per, 'family', fam.pct, ended)}
  </div>` + fundCard();
  if (rvType === 'year') html += yearExtras(per);
  for (const [pid, s] of Object.entries(fam.per)) html += personCard(per, pid, s, ended);
  if (rvType !== 'week') html += albumCard(per);
  html += notesCard(per) + rewardsEditor();
  $('#reviewView').innerHTML = html;
}

// Thẻ nhắc trên màn Hôm nay: Chủ nhật → tổng kết tuần; mùng 1–3 → tổng kết tháng trước; 1–7/1 → tổng kết năm
function renderReviewCard() {
  const card = $('#reviewCard'), d = new Date();
  let type = null, anchor = d;
  if (d.getMonth() === 0 && d.getDate() <= 7) { type = 'year'; anchor = new Date(d.getFullYear() - 1, 6, 1); }
  else if (d.getDate() <= 3) { type = 'month'; anchor = new Date(d.getFullYear(), d.getMonth() - 1, 1); }
  else if (d.getDay() === 0) type = 'week';
  if (!type || !isToday(viewDate)) { card.hidden = true; return; }
  const per = periodOf(type, anchor), f = familyStats(per.start, per.end);
  card.hidden = false;
  card.innerHTML = `<div class="label">🏆 Đến giờ tổng kết</div>
    <div><b>${per.label}</b>: cả nhà ${f.pct ?? '–'}${f.pct !== null ? '% ' + rating(f.pct).stars : ''}</div>
    <button data-rvopen="${type}|${dkey(anchor)}" class="primary" style="margin-top:6px">Xem tổng kết & phần thưởng</button>`;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-rvtype],[data-rvnav],[data-claim],#saveNotes,#saveRewards,[data-rvopen],[data-view-jump]');
  if (!t) return;
  if (t.dataset.rvtype) { rvType = t.dataset.rvtype; rvAnchor = new Date(); return renderReview(); }
  if (t.dataset.rvnav) { shiftAnchor(+t.dataset.rvnav); return renderReview(); }
  const per = periodOf(rvType, rvAnchor);
  if (t.dataset.claim) {
    const rv = (state.reviews[per.key] ??= {}); rv.claimed ??= {};
    rv.claimed[t.dataset.claim] = !rv.claimed[t.dataset.claim];
    if (rv.claimed[t.dataset.claim]) toast('🎉 Chúc mừng! Đã lưu vào kỷ niệm.');
    save(); return renderReview();
  }
  if (t.id === 'saveNotes') {
    const rv = (state.reviews[per.key] ??= {}); rv.notes = {};
    document.querySelectorAll('[data-note]').forEach(x => { if (x.value.trim()) rv.notes[x.dataset.note] = x.value.trim(); });
    save(); return toast('Đã lưu ghi chú tổng kết');
  }
  if (t.id === 'saveRewards') {
    document.querySelectorAll('[data-th]').forEach(x => state.rewards.thresholds[x.dataset.th] = Math.min(100, Math.max(0, +x.value || 0)));
    document.querySelectorAll('[data-rw]').forEach(x => { const [who, tp] = x.dataset.rw.split('|'); (state.rewards.items[who] ??= {})[tp] = x.value.trim(); });
    save(); toast('Đã lưu phần thưởng'); return renderReview();
  }
  if (t.dataset.rvopen) {
    const [tp, k] = t.dataset.rvopen.split('|'); rvType = tp; rvAnchor = new Date(k + 'T00:00:00');
    return document.querySelector('.tabs [data-view=review]').click();
  }
  if (t.dataset.viewJump === 'journey') { evMode = 'journey'; return document.querySelector('.tabs [data-view=events]').click(); }
});
