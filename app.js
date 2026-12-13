'use strict';

const KEY = 'dailytask.v1';
const PROFILE_KEY = 'dailytask.profile';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- State ----------
let state = load();
let current = localStorage.getItem(PROFILE_KEY) || 'bo';
if (!state.profiles[current]) current = Object.keys(state.profiles)[0];
let viewDate = new Date();
let editing = null; // item id or null for new

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.profiles) { s.calm ??= {}; s.settings.calmFor ??= ['bo']; return ensureDefaults(s); }
  } catch (e) { /* fallthrough */ }
  return ensureDefaults(seedData());
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); Sync.onLocalChange(); }
// Máy này nhắc việc cho hồ sơ nào: lưu riêng từng máy, không đồng bộ
const REMIND_KEY = 'dailytask.remindFor';
const getRemindFor = () => JSON.parse(localStorage.getItem(REMIND_KEY) || 'null') || [current];
const setRemindFor = a => localStorage.setItem(REMIND_KEY, JSON.stringify(a));

// ---------- Helpers ----------
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isToday = d => dkey(d) === dkey(new Date());
const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const prof = () => state.profiles[current];

function itemsFor(pid, date) {
  const day = date.getDay();
  return state.profiles[pid].items
    .filter(i => i.date ? i.date === dkey(date) : i.days.includes(day) && !(i.skip || []).includes(dkey(date)))
    .sort((a, b) => toMin(a.start) - toMin(b.start) || toMin(a.end) - toMin(b.end));
}
function doneList(pid, date) {
  const k = dkey(date);
  state.done[k] ??= {};
  state.done[k][pid] ??= [];
  return state.done[k][pid];
}
function waterOf(pid, date) { return state.water[dkey(date)]?.[pid] || 0; }
function fmtDur(m) { return m >= 60 ? `${Math.floor(m / 60)}g${m % 60 ? pad(m % 60) : ''}` : `${m}p`; }

function toast(msg, ms = 4000) {
  const t = $('#toast');
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- Render: header ----------
function renderHeader() {
  $('#profiles').innerHTML = Object.entries(state.profiles).map(([id, p]) =>
    `<button data-pid="${id}" class="${id === current ? 'active' : ''}">${esc(p.emoji)} ${esc(p.name)}</button>`).join('');
  const d = viewDate;
  const l = Lunar.toLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
  $('#todayBtn').textContent = `${DAY_FULL[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)} · ${l.day}/${l.month} ÂL` + (vegInfo(d) ? ' 🥗' : '') + (isToday(d) ? ' · Hôm nay' : '');
}

// ---------- Render: today ----------
function renderToday() {
  const items = itemsFor(current, viewDate);
  const done = doneList(current, viewDate);
  const today = isToday(viewDate);
  const nm = nowMin();

  // Now / next card
  const nowCard = $('#nowCard');
  if (today) {
    const cur = items.filter(i => toMin(i.start) <= nm && nm < toMin(i.end));
    const next = items.find(i => toMin(i.start) > nm);
    let html = '';
    if (cur.length) {
      html += cur.map(c => `<div class="now-line"><span class="pill" style="background:${CATS[c.cat]?.color}">ĐANG LÀM</span>
        <b>${esc(c.title)}</b><small>${c.start}–${c.end} · còn ${fmtDur(toMin(c.end) - nm)}</small></div>`).join('');
    } else {
      html += `<div class="now-line"><span class="pill muted">TRỐNG</span><b>Thời gian tự do</b><small>Nghỉ ngơi, uống nước 💧</small></div>`;
    }
    if (next) html += `<div class="next-line">Tiếp theo: <b>${esc(next.title)}</b> lúc ${next.start} (sau ${fmtDur(toMin(next.start) - nm)})</div>`;
    nowCard.innerHTML = html;
    nowCard.hidden = false;
  } else {
    nowCard.hidden = true;
  }
  renderEventsCard();
  renderVegCard();
  renderReviewCard();
  renderKidEntry();
  renderBackCard();

  // Progress
  const checkable = items.filter(i => i.track !== false);
  const doneCount = checkable.filter(i => done.includes(i.id)).length;
  const pct = checkable.length ? Math.round(doneCount / checkable.length * 100) : 0;
  const hist = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(viewDate); d.setDate(d.getDate() - k);
    const its = itemsFor(current, d);
    const dl = state.done[dkey(d)]?.[current] || [];
    const tr = its.filter(i => i.track !== false);
    const p = tr.length ? tr.filter(i => dl.includes(i.id)).length / tr.length : 0;
    hist.push(`<i title="${DAY_LABELS[d.getDay()]}: ${Math.round(p * 100)}%" style="height:${Math.max(4, p * 100)}%"></i>`);
  }
  $('#progressCard').innerHTML = `<div class="label">Hoàn thành</div>
    <div class="big">${pct}%</div><div class="sub">${doneCount}/${checkable.length} việc</div>
    <div class="bars">${hist.join('')}</div><div class="sub">7 ngày gần nhất</div>`;

  // Water
  const p = prof();
  const wc = $('#waterCard');
  if (p.waterGoal > 0) {
    const ml = waterOf(current, viewDate);
    const wp = Math.min(100, Math.round(ml / p.waterGoal * 100));
    wc.innerHTML = `<div class="label">💧 Nước</div>
      <div class="big">${(ml / 1000).toFixed(2).replace(/0$/, '')}L</div><div class="sub">mục tiêu ${(p.waterGoal / 1000).toFixed(1)}L</div>
      <div class="meter"><i style="width:${wp}%"></i></div>
      <div class="wbtns"><button data-water="-1">−</button><button data-water="1" class="primary">+${state.settings.waterStep}ml</button></div>`;
    wc.hidden = false;
  } else wc.hidden = true;

  // Calm tracker
  const cc = $('#calmCard');
  if (state.settings.calmFor.includes(current)) {
    const v = state.calm[dkey(viewDate)]?.[current];
    let streak = 0;
    const d = new Date(viewDate);
    if (v === undefined) d.setDate(d.getDate() - 1); // hôm nay chưa chấm → tính từ hôm qua
    while (state.calm[dkey(d)]?.[current] === 1) { streak++; d.setDate(d.getDate() - 1); }
    const week = [];
    for (let k = 6; k >= 0; k--) {
      const x = new Date(viewDate); x.setDate(x.getDate() - k);
      const cv = state.calm[dkey(x)]?.[current];
      week.push(`<span class="dot ${cv === 1 ? 'ok' : cv === 0 ? 'bad' : ''}" title="${DAY_LABELS[x.getDay()]}">${DAY_LABELS[x.getDay()]}</span>`);
    }
    cc.innerHTML = `<div class="calm-head"><div><div class="label">😌 Ngày bình tĩnh</div>
      <div class="big">${streak} <small>ngày liên tiếp</small></div></div>
      <button id="sosBtn" class="sosbtn">🆘 Đang bực</button></div>
      <div class="dots">${week.join('')}</div>
      <div class="wbtns"><button data-calm="1" class="${v === 1 ? 'primary' : ''}">😌 Hôm nay giữ được</button>
      <button data-calm="0" class="${v === 0 ? 'danger' : ''}">😤 Lỡ lớn tiếng</button></div>
      ${v === 0 ? '<div class="sub">Không sao – quan trọng là xin lỗi vợ/con và nói rõ lần sau sẽ làm gì khác. Ngày mai bắt đầu lại.</div>' : ''}`;
    cc.hidden = false;
  } else cc.hidden = true;

  // Timeline
  $('#timeline').innerHTML = items.length ? items.map(i => {
    const c = CATS[i.cat] || CATS.nghi;
    const isDone = done.includes(i.id);
    const s = toMin(i.start), e = toMin(i.end);
    const state_ = today ? (nm >= e ? 'past' : nm >= s ? 'current' : '') : '';
    return `<div class="item ${isDone ? 'done' : ''} ${state_}" style="--c:${c.color}">
      <button class="chk" data-check="${i.id}" aria-label="Đánh dấu xong">${isDone ? '✓' : ''}</button>
      <div class="body" data-edit="${i.id}">
        <div class="time">${i.start} – ${i.end} <span class="cat">${c.icon} ${c.label}</span>${i.remind ? ' 🔔' : ''}${i.date ? ' <span class="once">📌 chỉ hôm nay</span>' : ''}</div>
        <div class="title">${esc(i.title)}</div>
        ${i.note ? `<div class="note">${esc(i.note)}</div>` : ''}
      </div></div>`;
  }).join('') : '<p class="empty">Chưa có việc nào cho ngày này. Bấm ＋ để thêm.</p>';

  if (today) {
    const curEl = $('.item.current') || $('.item:not(.past)');
    if (curEl && !renderToday._scrolled) { curEl.scrollIntoView({ block: 'center', inline: 'nearest' }); renderToday._scrolled = true; }
  }
}

// ---------- Render: week ----------
function renderWeek() {
  const items = prof().items;
  $('#weekGrid').innerHTML = WEEK_ORDER.map(day => {
    const list = items.filter(i => !i.date && i.days.includes(day)).sort((a, b) => toMin(a.start) - toMin(b.start));
    const isTd = day === new Date().getDay();
    return `<div class="col ${isTd ? 'today' : ''}"><h4>${DAY_FULL[day]}</h4>${list.map(i =>
      `<div class="wi" data-edit="${i.id}" style="--c:${CATS[i.cat]?.color || '#999'}"><b>${i.start}</b> ${esc(i.title)}</div>`).join('')}</div>`;
  }).join('');
}

// ---------- Render: settings ----------
function renderSettings() {
  const p = prof();
  const s = state.settings;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  $('#settings').innerHTML = Sync.settingsHtml() + vegSettingsHtml() + kidSettingsHtml() + `
  <div class="card">
    <h3>🔔 Nhắc việc</h3>
    <p>Trạng thái thông báo: <b>${{ granted: 'Đã bật', denied: 'Bị chặn (mở lại trong cài đặt trình duyệt)', default: 'Chưa bật', unsupported: 'Trình duyệt không hỗ trợ' }[perm]}</b></p>
    ${perm === 'default' ? '<button id="askPerm" class="primary">Bật thông báo</button>' : ''}
    <label>Nhắc trước (phút)<input type="number" id="leadMin" min="0" max="60" value="${s.leadMin}"></label>
    <p>Máy này nhắc việc cho:</p>
    <div class="chips">${Object.entries(state.profiles).map(([id, pp]) =>
      `<label class="check"><input type="checkbox" data-remindfor="${id}" ${getRemindFor().includes(id) ? 'checked' : ''}> ${esc(pp.emoji)} ${esc(pp.name)}</label>`).join('')}</div>
    <p class="hint">Web chỉ nhắc được khi app đang mở (hoặc chạy nền). Muốn nhắc <b>chắc chắn 100%</b> kể cả khi tắt app: xuất lịch sang Google Calendar / Lịch iPhone bên dưới.</p>
    <button id="testNotif">Thử thông báo</button>
  </div>

  <div class="card">
    <h3>📆 Xuất sang lịch điện thoại</h3>
    <p>Tạo file <code>.ics</code> cho lịch của <b>${esc(p.emoji)} ${esc(p.name)}</b> (lặp hằng tuần, có nhắc trước ${s.leadMin} phút).</p>
    <label class="check"><input type="checkbox" id="icsOnlyRemind" checked> Chỉ những việc có bật 🔔</label>
    <label class="check"><input type="checkbox" id="icsWater"> Kèm nhắc uống nước</label>
    <button id="exportIcs" class="primary">Tải file .ics</button>
    <p class="hint">Google Calendar (máy tính): Cài đặt → Nhập & xuất → Nhập. Nên tạo 1 lịch riêng tên "Lịch Bố" để khi cần sửa thì xoá cả lịch rồi nhập lại.</p>
  </div>

  <div class="card">
    <h3>👤 Hồ sơ: ${esc(p.emoji)} ${esc(p.name)}</h3>
    <div class="two">
      <label>Tên<input id="pName" value="${esc(p.name)}"></label>
      <label>Biểu tượng<input id="pEmoji" value="${esc(p.emoji)}"></label>
    </div>
    <label>Mục tiêu nước/ngày (ml, 0 = ẩn)<input type="number" id="pWater" step="100" value="${p.waterGoal}"></label>
    <label>Giờ nhắc uống nước (cách nhau bởi dấu phẩy)<input id="pWaterTimes" value="${esc((p.waterTimes || []).join(', '))}"></label>
    <button id="saveProfile" class="primary">Lưu hồ sơ</button>
    <p class="hint">Máy của vợ: mở app → chọn hồ sơ Mẹ → app sẽ nhớ hồ sơ đó trên máy ấy.</p>
  </div>

  <div class="card">
    <h3>💾 Sao lưu & chia sẻ</h3>
    <p>Dữ liệu lưu ngay trên máy này. Muốn chuyển sang máy khác: Xuất → gửi file qua Zalo → máy kia Nhập.</p>
    <button id="exportJson">Xuất dữ liệu (.json)</button>
    <label class="filebtn">Nhập dữ liệu<input type="file" id="importJson" accept="application/json,.json"></label>
    <hr>
    <button id="resetData" class="danger">Khôi phục lịch mẫu ban đầu</button>
  </div>`;
}

function renderTips() { $('#tips').innerHTML = TIPS_HTML; }

function renderAll() {
  renderHeader();
  const v = $('.view.active').id;
  if (v === 'view-today') renderToday();
  if (v === 'view-week') renderWeekTab();
  if (v === 'view-events') renderEventsView();
  if (v === 'view-review') renderReview();
  if (v === 'view-settings') { renderSettings(); Sync.paint(); }
}

// ---------- Editor ----------
function buildEditorStatic() {
  $('#daysBox').insertAdjacentHTML('beforeend', WEEK_ORDER.map(d =>
    `<label><input type="checkbox" value="${d}">${DAY_LABELS[d]}</label>`).join(''));
  $('#catSelect').innerHTML = Object.entries(CATS).map(([k, c]) => `<option value="${k}">${c.icon} ${c.label}</option>`).join('');
}
function openEditor(id) {
  editing = id;
  const f = $('#editForm');
  const it = id ? prof().items.find(i => i.id === id)
    : { title: '', start: '', end: '', days: [viewDate.getDay()], cat: 'banthan', note: '', remind: true };
  if (!id) {
    const n = new Date(); n.setMinutes(Math.ceil(n.getMinutes() / 15) * 15);
    it.start = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    const m = toMin(it.start) + 30; it.end = `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  }
  $('#editTitle').textContent = id ? `Sửa việc · ${prof().name}` : `Thêm việc · ${prof().name}`;
  f.title.value = it.title; f.start.value = it.start; f.end.value = it.end;
  f.cat.value = it.cat; f.note.value = it.note || ''; f.remind.checked = !!it.remind; f.track.checked = it.track !== false; f.icon.value = it.icon || '';
  [...$('#daysBox').querySelectorAll('input')].forEach(c => c.checked = it.days.includes(+c.value));
  const vd = `${pad(viewDate.getDate())}/${pad(viewDate.getMonth() + 1)}`;
  f.once.checked = !!it.date;
  $('#onceLabel').textContent = `Chỉ cho ngày ${it.date ? it.date.split('-').reverse().slice(0, 2).join('/') : vd} (không lặp lại)`;
  $('#daysBox').disabled = !!it.date;
  $('#delBtn').hidden = $('#dupBtn').hidden = !id;
  $('#skipBtn').hidden = !id || !!it.date;
  $('#skipBtn').textContent = `Bỏ qua riêng ngày ${vd}`;
  $('#editor').showModal();
}
function readEditor() {
  const f = $('#editForm');
  const old = editing ? prof().items.find(i => i.id === editing) : null;
  const v = {
    title: f.title.value.trim(), start: f.start.value, end: f.end.value, cat: f.cat.value,
    note: f.note.value.trim(), remind: f.remind.checked, track: f.track.checked, icon: f.icon.value.trim(),
    days: [...$('#daysBox').querySelectorAll('input:checked')].map(c => +c.value),
    date: f.once.checked ? (old?.date || dkey(viewDate)) : undefined,
  };
  if (!v.date) delete v.date;
  if (!v.icon) delete v.icon;
  return v;
}

// ---------- SOS: 90 giây bình tĩnh ----------
function openSos() {
  const dlg = $('#sosDlg'), circle = $('#breathCircle'), step = $('#sosStep'), timer = $('#sosTimer');
  let left = 90, phase = 0; // chu kỳ 10s: hít 4s, thở 6s
  dlg.showModal();
  const tick = () => {
    timer.textContent = left > 0 ? left : '✓';
    const p = (90 - left) % 10;
    if (left <= 0) { step.textContent = 'Cơn giận đã qua đỉnh. Giờ hãy nói nhỏ và chậm.'; circle.className = 'breath'; clearInterval(openSos._t); return; }
    if (p < 4) { step.textContent = 'Hít vào… (4 giây)'; circle.className = 'breath in'; }
    else { step.textContent = 'Thở ra thật chậm… (6 giây)'; circle.className = 'breath out'; }
    left--; phase++;
  };
  clearInterval(openSos._t);
  tick();
  openSos._t = setInterval(tick, 1000);
}

// ---------- Reminders ----------
const fired = new Set(JSON.parse(sessionStorage.getItem('fired') || '[]'));
let swReg = null;

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.22);
    });
  } catch (e) { /* ignore */ }
}
function notify(title, body, tag) {
  toast(`<b>${esc(title)}</b><br>${esc(body)}`, 10000);
  beep();
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts = { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [200, 100, 200] };
    if (swReg) swReg.showNotification(title, opts);
    else try { new Notification(title, opts); } catch (e) { /* ignore */ }
  }
}
function checkReminders() {
  const d = new Date(), nm = nowMin(), k = dkey(d), lead = +state.settings.leadMin || 0;
  for (const pid of getRemindFor()) {
    const p = state.profiles[pid]; if (!p) continue;
    for (const i of itemsFor(pid, d)) {
      if (!i.remind) continue;
      const t = toMin(i.start) - lead;
      const key = `${k}|${pid}|${i.id}`;
      if (nm >= t && nm < t + 2 && !fired.has(key)) {
        fired.add(key);
        notify(`${p.emoji} ${i.start} · ${i.title}`, i.note || (lead ? `Bắt đầu sau ${lead} phút` : 'Bắt đầu ngay'), key);
      }
    }
    for (const wt of p.waterTimes || []) {
      if (!/^\d{1,2}:\d{2}$/.test(wt)) continue;
      const t = toMin(wt), key = `${k}|${pid}|water|${wt}`;
      if (nm >= t && nm < t + 2 && !fired.has(key) && waterOf(pid, d) < p.waterGoal) {
        fired.add(key);
        notify(`💧 ${p.name} ơi, uống nước`, `1 ly ${state.settings.waterStep}ml nhé. Đã uống ${waterOf(pid, d)}/${p.waterGoal}ml`, key);
      }
    }
  }
  checkEventReminders(fired);
  checkVegReminders();
  sessionStorage.setItem('fired', JSON.stringify([...fired].filter(x => x.startsWith(k))));
}

// ---------- ICS export ----------
function exportIcs() {
  const p = prof(), lead = +state.settings.leadMin || 0;
  const onlyRemind = $('#icsOnlyRemind').checked, withWater = $('#icsWater').checked;
  const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const firstDate = days => { // next date (from today) whose weekday is in days
    const d = new Date(); for (let k = 0; k < 7; k++) { if (days.includes(d.getDay())) return d; d.setDate(d.getDate() + 1); } return d;
  };
  const dt = (d, t) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${t.replace(':', '')}00`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LichGiaDinh//VI', 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:Lịch ${p.name}`, 'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Ho_Chi_Minh', 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:ICT', 'END:STANDARD', 'END:VTIMEZONE'];
  const ev = (uidv, title, note, days, start, end, alarm) => {
    const d = firstDate(days);
    lines.push('BEGIN:VEVENT', `UID:${uidv}@lichgiadinh`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${dt(d, start)}`, `DTEND;TZID=Asia/Ho_Chi_Minh:${dt(d, end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${days.map(x => BY[x]).join(',')}`, `SUMMARY:${icsEsc(title)}`);
    if (note) lines.push(`DESCRIPTION:${icsEsc(note)}`);
    if (alarm) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:-PT${lead}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  };
  let count = 0;
  for (const i of p.items) {
    if (i.date || !i.days.length || (onlyRemind && !i.remind)) continue;
    const end = toMin(i.end) > toMin(i.start) ? i.end : i.start;
    ev(i.id + '-' + current, `${CATS[i.cat]?.icon || ''} ${i.title}`, i.note, i.days, i.start, end, i.remind); count++;
  }
  if (withWater) for (const wt of p.waterTimes || []) {
    if (!/^\d{1,2}:\d{2}$/.test(wt)) continue;
    const t = wt.padStart(5, '0'), e = toMin(t) + 5;
    ev(`water-${current}-${t.replace(':', '')}`, '💧 Uống nước 250ml', '', [0, 1, 2, 3, 4, 5, 6], t, `${pad(Math.floor(e / 60))}:${pad(e % 60)}`, true); count++;
  }
  lines.push('END:VCALENDAR');
  // fold long lines per RFC 5545 is optional for most clients; keep simple
  download(`lich-${current}.ics`, lines.join('\r\n'), 'text/calendar');
  toast(`Đã tạo ${count} sự kiện lặp lại.`);
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Events ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-edit], [data-pid]');
  if (!t) return;

  if (t.dataset.pid) { current = t.dataset.pid; localStorage.setItem(PROFILE_KEY, current); renderToday._scrolled = false; return renderAll(); }
  if (t.dataset.check) {
    const dl = doneList(current, viewDate), id = t.dataset.check, ix = dl.indexOf(id);
    ix >= 0 ? dl.splice(ix, 1) : dl.push(id);
    save(); return renderToday();
  }
  if (t.dataset.edit) return openEditor(t.dataset.edit);
  if (t.dataset.water) {
    const k = dkey(viewDate); state.water[k] ??= {};
    state.water[k][current] = Math.max(0, (state.water[k][current] || 0) + (+t.dataset.water) * state.settings.waterStep);
    save(); return renderToday();
  }
  if (t.dataset.calm) {
    const k = dkey(viewDate); state.calm[k] ??= {};
    const val = +t.dataset.calm;
    if (state.calm[k][current] === val) delete state.calm[k][current]; else state.calm[k][current] = val;
    save(); return renderToday();
  }
  if (t.dataset.view) {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b === t));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + t.dataset.view));
    $('#fab').hidden = !['today', 'week', 'events'].includes(t.dataset.view);
    window.scrollTo(0, 0);
    return renderAll();
  }
  switch (t.id) {
    case 'prevDay': viewDate.setDate(viewDate.getDate() - 1); return renderAll();
    case 'nextDay': viewDate.setDate(viewDate.getDate() + 1); return renderAll();
    case 'todayBtn': viewDate = new Date(); renderToday._scrolled = false; return renderAll();
    case 'fab': return $('#view-events').classList.contains('active') ? openEvEditor(null) : openEditor(null);
    case 'sosBtn': return openSos();
    case 'sosClose': clearInterval(openSos._t); return $('#sosDlg').close();
    case 'cancelBtn': return $('#editor').close();
    case 'skipBtn': {
      const it = prof().items.find(i => i.id === editing), k = dkey(viewDate);
      it.skip = [...new Set([...(it.skip || []).filter(d => d >= dkey(new Date())), k])];
      save(); $('#editor').close(); renderAll();
      return toast(`Đã bỏ "${esc(it.title)}" riêng ngày ${pad(viewDate.getDate())}/${pad(viewDate.getMonth() + 1)}. Các tuần khác giữ nguyên.`);
    }
    case 'delBtn':
      if (confirm('Xoá việc này khỏi lịch?')) {
        prof().items = prof().items.filter(i => i.id !== editing); save(); $('#editor').close(); renderAll();
      }
      return;
    case 'dupBtn': {
      const copy = { ...readEditor(), id: uid(), title: readEditor().title + ' (bản sao)' };
      prof().items.push(copy); save(); $('#editor').close(); renderAll(); return openEditor(copy.id);
    }
    case 'askPerm': return Notification.requestPermission().then(renderSettings);
    case 'testNotif': return notify('🔔 Thử nhắc việc', 'Nếu thấy thông báo này là đã hoạt động!', 'test');
    case 'exportIcs': return exportIcs();
    case 'saveProfile': {
      const p = prof();
      p.name = $('#pName').value.trim() || p.name; p.emoji = $('#pEmoji').value.trim() || p.emoji;
      p.waterGoal = Math.max(0, +$('#pWater').value || 0);
      p.waterTimes = $('#pWaterTimes').value.split(/[,\s]+/).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0'));
      save(); toast('Đã lưu hồ sơ'); return renderAll();
    }
    case 'exportJson': return download(`lich-gia-dinh-${dkey(new Date())}.json`, JSON.stringify(state, null, 1), 'application/json');
    case 'resetData':
      if (confirm(Sync.enabled ? '⚠️ Máy đang đồng bộ: thao tác này sẽ XOÁ lịch của CẢ NHÀ trên mọi máy và thay bằng lịch mẫu. Chắc chắn?' : 'Xoá toàn bộ chỉnh sửa và lịch sử, quay về lịch mẫu?')) { state = seedData(); save(); renderAll(); toast('Đã khôi phục lịch mẫu'); }
      return;
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'once') $('#daysBox').disabled = t.checked;
  if (t.id === 'leadMin') { state.settings.leadMin = Math.max(0, +t.value || 0); save(); }
  if (t.dataset.remindfor) {
    const id = t.dataset.remindfor, s = new Set(getRemindFor());
    t.checked ? s.add(id) : s.delete(id); setRemindFor([...s]);
  }
  if (t.id === 'importJson' && t.files[0]) {
    t.files[0].text().then(txt => {
      const d = JSON.parse(txt);
      if (!d.profiles) throw new Error('File không đúng định dạng');
      if (confirm('Thay toàn bộ dữ liệu trên máy này bằng file vừa chọn?')) { state = d; save(); renderAll(); toast('Đã nhập dữ liệu'); }
    }).catch(err => toast('Lỗi: ' + err.message));
  }
});

$('#editForm').addEventListener('submit', e => {
  const v = readEditor();
  if (!v.date && !v.days.length) { e.preventDefault(); return toast('Chọn ít nhất 1 ngày'); }
  if (toMin(v.end) < toMin(v.start)) { e.preventDefault(); return toast('Giờ kết thúc phải sau giờ bắt đầu'); }
  if (editing) { const it = prof().items.find(i => i.id === editing); delete it.date; delete it.icon; Object.assign(it, v); }
  else prof().items.push({ id: uid(), ...v });
  save(); renderAll();
});

// ---------- Boot ----------
buildEditorStatic();
buildEvEditorStatic();
renderTips();
renderAll();
initKid();
Sync.readSetupLink();
Sync.paint();
Sync.syncNow();
checkReminders();
setInterval(() => {
  checkReminders();
  if ($('#view-today').classList.contains('active') && isToday(viewDate) && !$('#editor').open) renderToday();
}, 30000);
$('#sosDlg').addEventListener('close', () => clearInterval(openSos._t));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); renderAll(); } });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
}
