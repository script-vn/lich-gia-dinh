'use strict';
// ===== Ngày đặc biệt: sinh nhật, kỷ niệm, giỗ, lễ Tết, mốc tương lai =====
// Dùng các biến/hàm chung trong app.js: state, save, $, esc, pad, dkey, DAY_FULL, toast, notify, download.

const DAY_MS = 86400000;
let evMode = 'upcoming'; // 'upcoming' | 'journey'
let evEditing = null;

const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fmtD = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS);

function lunarToSolarSafe(day, month, year) {
  const d = Lunar.toSolar(day, month, year);
  if (d && day === 30) { // tháng thiếu không có ngày 30 → lùi về 29
    const l = Lunar.toLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
    if (l.month !== month) d.setDate(d.getDate() - 1);
  }
  return d;
}
function originDate(ev) {
  if (!ev.day || !ev.month || !ev.year) return null;
  return ev.cal === 'lunar' ? lunarToSolarSafe(ev.day, ev.month, ev.year) : new Date(ev.year, ev.month - 1, ev.day);
}
// Lần diễn ra kế tiếp (tính cả hôm nay). Trả về { date, n } – n = số năm kể từ năm gốc.
function nextOccurrence(ev, from = new Date()) {
  if (!ev.day || !ev.month) return null;
  const f = startOfDay(from);
  if (ev.type === 'moc') {
    const d = originDate(ev);
    return d ? { date: d, n: null } : null;
  }
  for (let y = f.getFullYear() - 1; y <= f.getFullYear() + 1; y++) {
    let d;
    if (ev.cal === 'lunar') d = lunarToSolarSafe(ev.day, ev.month, y);
    else {
      d = new Date(y, ev.month - 1, ev.day);
      if (d.getMonth() !== ev.month - 1) d = new Date(y, ev.month, 0); // 29/2 năm không nhuận
    }
    if (d && d >= f) return { date: d, n: ev.year ? y - ev.year : null };
  }
  return null;
}
function milestoneLabel(ev, n) {
  if (n === null || n === undefined || n < 0) return '';
  switch (ev.type) {
    case 'sinhnhat': return n === 0 ? 'chào đời' : `tròn ${n} tuổi`;
    case 'cuoi': return n === 0 ? 'ngày cưới' : `${n} năm ngày cưới`;
    case 'kyniem': return n === 0 ? '' : `tròn ${n} năm`;
    case 'gio': return '';
    default: return n > 0 ? `lần thứ ${n}` : '';
  }
}
function lunarText(ev, date) {
  if (ev.cal === 'lunar') {
    const l = Lunar.toLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
    return `${ev.day}/${ev.month} âm lịch · năm ${Lunar.yearName(l.year)}`;
  }
  const l = Lunar.toLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
  return `nhằm ${l.day}/${l.month} âm lịch`;
}
function countdownText(n) {
  if (n === 0) return 'Hôm nay';
  if (n === 1) return 'Ngày mai';
  if (n < 0) return `${-n} ngày trước`;
  if (n < 60) return `${n} ngày`;
  return `${Math.round(n / 30)} tháng`;
}

// ---------- Danh sách sắp tới ----------
function upcomingEvents(from = new Date()) {
  return state.events.map(ev => {
    const o = nextOccurrence(ev, from);
    return o ? { ev, ...o, left: daysBetween(from, o.date) } : null;
  }).filter(x => x && x.left >= 0).sort((a, b) => a.left - b.left);
}

function renderEventsView() {
  const el = $('#eventsView');
  const head = `<div class="seg">
      <button data-evmode="upcoming" class="${evMode === 'upcoming' ? 'active' : ''}">📅 Sắp tới</button>
      <button data-evmode="journey" class="${evMode === 'journey' ? 'active' : ''}">🌳 Hành trình gia đình</button>
    </div>`;
  el.innerHTML = head + (evMode === 'upcoming' ? renderUpcoming() : renderJourney());
}

function evRow(x) {
  const t = EV_TYPES[x.ev.type] || EV_TYPES.khac;
  const soon = x.left <= (x.ev.remindBefore || 0);
  const ml = milestoneLabel(x.ev, x.n);
  return `<div class="ev ${soon ? 'soon' : ''} ${x.left === 0 ? 'today' : ''}" data-evedit="${x.ev.id}" style="--c:${t.color}">
    <div class="ev-left"><b>${countdownText(x.left)}</b></div>
    <div class="ev-body">
      <div class="ev-title">${t.icon} ${esc(x.ev.title)}${ml ? ` <span class="badge">${ml}</span>` : ''}</div>
      <div class="ev-date">${DAY_FULL[x.date.getDay()]}, ${fmtD(x.date)} · ${lunarText(x.ev, x.date)}</div>
      ${x.ev.note ? `<div class="note">${esc(x.ev.note)}</div>` : ''}
    </div></div>`;
}

function renderUpcoming() {
  const missing = state.events.filter(e => !e.day || !e.month);
  let html = '';
  if (missing.length) {
    html += `<div class="card"><h3>✍️ Cần điền ngày</h3><p class="hint">Bấm vào để nhập ngày. Có thể chọn âm lịch hoặc dương lịch.</p>
      <div class="chips">${missing.map(e => `<button class="chip" data-evedit="${e.id}">${(EV_TYPES[e.type] || EV_TYPES.khac).icon} ${esc(e.title)}</button>`).join('')}</div></div>`;
  }
  const list = upcomingEvents().filter(x => x.left <= 400);
  let lastMonth = '';
  html += list.map(x => {
    const m = `Tháng ${x.date.getMonth() + 1}/${x.date.getFullYear()}`;
    const h = m !== lastMonth ? `<h4 class="month">${m}</h4>` : '';
    lastMonth = m;
    return h + evRow(x);
  }).join('') || '<p class="empty">Chưa có ngày nào. Bấm ＋ để thêm.</p>';
  html += `<div class="card"><h3>📆 Đưa vào lịch điện thoại</h3>
    <p class="hint">Xuất tất cả ngày đặc biệt ra file .ics (ngày âm lịch được tính sẵn cho 10 năm tới), kèm nhắc trước theo từng ngày.</p>
    <button id="exportEvIcs" class="primary">Tải file .ics ngày đặc biệt</button></div>`;
  return html;
}

// ---------- Hành trình gia đình ----------
function renderJourney() {
  const today = startOfDay(new Date());
  const rows = state.events
    .filter(e => e.type !== 'le' && e.type !== 'gio')
    .map(e => ({ ev: e, date: originDate(e) }))
    .filter(x => x.date)
    .sort((a, b) => a.date - b.date);

  // Thống kê nhanh
  const stats = [];
  const be = state.events.find(e => e.type === 'sinhnhat' && /bé/i.test(e.title) && e.year);
  if (be) {
    const d = originDate(be), days = daysBetween(d, today);
    const months = (today.getFullYear() - d.getFullYear()) * 12 + today.getMonth() - d.getMonth() - (today.getDate() < d.getDate() ? 1 : 0);
    stats.push(`🧒 Bé đã được <b>${Math.floor(months / 12)} tuổi ${months % 12} tháng</b> (${days.toLocaleString('vi-VN')} ngày)`);
  }
  const cuoi = state.events.find(e => e.type === 'cuoi' && e.year && e.day);
  if (cuoi) stats.push(`💍 Hai vợ chồng đã cưới nhau <b>${daysBetween(originDate(cuoi), today).toLocaleString('vi-VN')} ngày</b>`);
  const quen = state.events.find(e => e.type === 'kyniem' && /quen/i.test(e.title) && e.year && e.day);
  if (quen) stats.push(`💞 Bên nhau từ ngày quen: <b>${daysBetween(originDate(quen), today).toLocaleString('vi-VN')} ngày</b>`);

  let html = `<div class="card">${stats.length ? stats.map(s => `<p>${s}</p>`).join('') :
    '<p class="hint">Nhập ngày + <b>năm</b> cho ngày quen nhau, đính hôn, ngày cưới, sinh nhật mọi người… để thấy hành trình của cả gia đình.</p>'}</div>`;

  html += '<div class="journey">';
  let nowShown = false;
  for (const x of rows) {
    if (!nowShown && x.date > today) {
      html += `<div class="jr now-mark"><div class="jr-year">Hôm nay</div><div class="jr-body"><b>${fmtD(today)}</b> · Mỗi ngày sống khoẻ, bình tĩnh, yêu thương 💚</div></div>`;
      nowShown = true;
    }
    const t = EV_TYPES[x.ev.type] || EV_TYPES.khac;
    const diff = daysBetween(x.date, today);
    const ago = diff >= 0
      ? (diff >= 365 ? `${Math.floor(diff / 365.25)} năm trước` : `${diff} ngày trước`)
      : `còn ${countdownText(-diff)}`;
    html += `<div class="jr ${diff < 0 ? 'future' : ''}" data-evedit="${x.ev.id}" style="--c:${t.color}">
      <div class="jr-year">${x.date.getFullYear()}</div>
      <div class="jr-body"><b>${t.icon} ${esc(x.ev.title)}</b><div class="ev-date">${fmtD(x.date)} · ${ago}</div>
      ${x.ev.note && diff < 0 ? `<div class="note">${esc(x.ev.note)}</div>` : ''}</div></div>`;
  }
  if (!nowShown) html += `<div class="jr now-mark"><div class="jr-year">Hôm nay</div><div class="jr-body"><b>${fmtD(today)}</b> · Thêm một <b>🚩 mốc</b> cho tương lai (bé vào lớp 1, chuyến du lịch, có thêm em bé…)</div></div>`;
  html += '</div>';
  return html;
}

// ---------- Thẻ trên màn hình Hôm nay ----------
function renderEventsCard() {
  const card = $('#eventsCard');
  const soon = upcomingEvents().filter(x => x.left <= Math.max(x.ev.remindBefore || 0, 0)).slice(0, 4);
  if (!soon.length) { card.hidden = true; return; }
  card.hidden = false;
  card.innerHTML = `<div class="label">🎉 Sắp tới cần quan tâm</div>` + soon.map(x => {
    const t = EV_TYPES[x.ev.type] || EV_TYPES.khac, ml = milestoneLabel(x.ev, x.n);
    return `<div class="evmini" data-evedit="${x.ev.id}"><span class="cd ${x.left <= 1 ? 'hot' : ''}">${countdownText(x.left)}</span>
      <span>${t.icon} <b>${esc(x.ev.title)}</b>${ml ? ` · ${ml}` : ''}<br><small>${fmtD(x.date)}${x.ev.note ? ' · ' + esc(x.ev.note) : ''}</small></span></div>`;
  }).join('');
}

// ---------- Nhắc ----------
function checkEventReminders(fired) {
  const now = new Date();
  if (now.getHours() < 7 || now.getHours() >= 22) return;
  const k = dkey(now);
  for (const x of upcomingEvents(now)) {
    const rb = x.ev.remindBefore || 0;
    if (![rb, 1, 0].includes(x.left)) continue;
    const key = `${k}|ev|${x.ev.id}`;
    if (fired.has(key)) continue;
    fired.add(key);
    const t = EV_TYPES[x.ev.type] || EV_TYPES.khac, ml = milestoneLabel(x.ev, x.n);
    notify(`${t.icon} ${x.left === 0 ? 'Hôm nay' : 'Còn ' + x.left + ' ngày'}: ${x.ev.title}${ml ? ' (' + ml + ')' : ''}`,
      x.ev.note || `${DAY_FULL[x.date.getDay()]}, ${fmtD(x.date)}`, key);
  }
}

// ---------- Editor ----------
function buildEvEditorStatic() {
  $('#evType').innerHTML = Object.entries(EV_TYPES).map(([k, t]) => `<option value="${k}">${t.icon} ${t.label}</option>`).join('');
}
function openEvEditor(id) {
  evEditing = id;
  const ev = id ? state.events.find(e => e.id === id)
    : { title: '', person: '', type: 'sinhnhat', cal: 'solar', day: 0, month: 0, year: null, remindBefore: 7, note: '' };
  const f = $('#evForm');
  f.title.value = ev.title; f.person.value = ev.person || ''; f.type.value = ev.type;
  f.cal.value = ev.cal; f.day.value = ev.day || ''; f.month.value = ev.month || ''; f.year.value = ev.year || '';
  f.remindBefore.value = ev.remindBefore ?? 7; f.note.value = ev.note || '';
  $('#evHeading').textContent = id ? 'Sửa ngày đặc biệt' : 'Thêm ngày đặc biệt';
  $('#evDel').hidden = !id;
  updateEvPreview();
  $('#evEditor').showModal();
}
function readEvForm() {
  const f = $('#evForm');
  return {
    title: f.title.value.trim(), person: f.person.value.trim(), type: f.type.value, cal: f.cal.value,
    day: +f.day.value || 0, month: +f.month.value || 0, year: +f.year.value || null,
    remindBefore: Math.max(0, +f.remindBefore.value || 0), note: f.note.value.trim(),
  };
}
function updateEvPreview() {
  const v = readEvForm(), p = $('#evPreview');
  if (!v.day || !v.month) { p.textContent = 'Nhập ngày và tháng để xem lần tới.'; return; }
  if (v.type === 'moc' && !v.year) { p.textContent = 'Mốc 1 lần cần có năm.'; return; }
  const o = nextOccurrence(v);
  if (!o) { p.textContent = 'Ngày không hợp lệ.'; return; }
  const left = daysBetween(new Date(), o.date), ml = milestoneLabel(v, o.n);
  p.innerHTML = `Lần tới: <b>${DAY_FULL[o.date.getDay()]}, ${fmtD(o.date)}</b> (${left < 0 ? countdownText(left) : 'còn ' + countdownText(left).toLowerCase()})${ml ? ' · ' + ml : ''}<br><small>${lunarText(v, o.date)}</small>`;
}

// ---------- ICS ----------
function exportEventsIcs() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LichGiaDinh//VI', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ngày đặc biệt gia đình'];
  let count = 0;
  const push = (uid, d, title, note, rb, rrule) => {
    const e = new Date(d); e.setDate(e.getDate() + 1);
    lines.push('BEGIN:VEVENT', `UID:${uid}@lichgiadinh`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(e)}`, `SUMMARY:${icsEsc(title)}`);
    if (rrule) lines.push(rrule);
    if (note) lines.push(`DESCRIPTION:${icsEsc(note)}`);
    const alarms = new Set([rb, 1].filter(x => x > 0));
    for (const a of alarms) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:-P${a}DT0H`, 'END:VALARM');
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT8H', 'END:VALARM'); // 8h sáng hôm đó
    lines.push('END:VEVENT'); count++;
  };
  const thisYear = new Date().getFullYear();
  for (const ev of state.events) {
    if (!ev.day || !ev.month) continue;
    const t = EV_TYPES[ev.type] || EV_TYPES.khac, title = `${t.icon} ${ev.title}`;
    if (ev.type === 'moc') { const d = originDate(ev); if (d) push(ev.id, d, title, ev.note, ev.remindBefore); continue; }
    if (ev.cal === 'solar') {
      const d = new Date(ev.year || thisYear, ev.month - 1, ev.day);
      push(ev.id, d, title, ev.note, ev.remindBefore, 'RRULE:FREQ=YEARLY');
    } else {
      for (let y = thisYear; y < thisYear + 10; y++) {
        const d = lunarToSolarSafe(ev.day, ev.month, y);
        if (d) push(`${ev.id}-${y}`, d, `${title} (${ev.day}/${ev.month} ÂL)`, ev.note, ev.remindBefore);
      }
    }
  }
  lines.push('END:VCALENDAR');
  download('ngay-dac-biet.ics', lines.join('\r\n'), 'text/calendar');
  toast(`Đã tạo ${count} sự kiện.`);
}

// ---------- Sự kiện giao diện ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-evedit], [data-evmode], #exportEvIcs, #evDel, #evCancel');
  if (!t) return;
  if (t.dataset.evedit) return openEvEditor(t.dataset.evedit);
  if (t.dataset.evmode) { evMode = t.dataset.evmode; return renderEventsView(); }
  if (t.id === 'exportEvIcs') return exportEventsIcs();
  if (t.id === 'evCancel') return $('#evEditor').close();
  if (t.id === 'evDel' && confirm('Xoá ngày này?')) {
    state.events = state.events.filter(x => x.id !== evEditing); save(); $('#evEditor').close(); renderAll();
  }
});
document.addEventListener('input', e => { if (e.target.closest('#evForm')) updateEvPreview(); });
document.addEventListener('submit', e => {
  if (e.target.id !== 'evForm') return;
  const v = readEvForm();
  if (!v.title) { e.preventDefault(); return toast('Nhập tên'); }
  if (v.day && (v.day < 1 || v.day > 31 || v.month < 1 || v.month > 12)) { e.preventDefault(); return toast('Ngày/tháng không hợp lệ'); }
  if (v.type === 'moc' && (!v.year || !v.day)) { e.preventDefault(); return toast('Mốc 1 lần cần đủ ngày/tháng/năm'); }
  if (evEditing) Object.assign(state.events.find(x => x.id === evEditing), v);
  else state.events.push({ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...v });
  save(); renderAll();
});
