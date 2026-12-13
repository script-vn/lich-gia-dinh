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
  // Ngày ăn chay 12 tháng tới: báo 20:00 tối hôm trước + 05:30 sáng hôm đó
  if (vegCfg().on) {
    const d = startOfDay(new Date());
    for (let k = 0; k < 366; k++, d.setDate(d.getDate() + 1)) {
      const vi = vegInfo(d); if (!vi) continue;
      const e = new Date(d); e.setDate(e.getDate() + 1);
      const title = `🥗 Ăn chay · ${vi.name}/${vi.l.month} ÂL`;
      lines.push('BEGIN:VEVENT', `UID:veg-${ymd(d)}@lichgiadinh`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(e)}`,
        `SUMMARY:${icsEsc(title)}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc('Ngày mai ăn chay')}`, 'TRIGGER:-PT4H', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc('Hôm nay ăn chay')}`, 'TRIGGER:PT5H30M', 'END:VALARM', 'END:VEVENT');
      count++;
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

// ===== Ngày ăn chay theo âm lịch =====
// settings.veg = { on, days: [1, 8, 14, 15, 23, 30], eve: '20:00', morn: '05:30' }
// 30 = ngày cuối tháng âm (tháng thiếu thì là ngày 29).
const VEG_DEFAULT = { on: false, days: [1, 8, 14, 15, 23, 30], eve: '20:00', morn: '05:30' };
const vegCfg = () => ({ ...VEG_DEFAULT, ...(state.settings.veg || {}) });

function vegInfo(date) {
  const v = vegCfg();
  if (!v.on) return null;
  const l = Lunar.toLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
  const t = new Date(date); t.setDate(t.getDate() + 1);
  const isLast = Lunar.toLunar(t.getDate(), t.getMonth() + 1, t.getFullYear()).day === 1;
  if (!(v.days.includes(l.day) || (isLast && v.days.includes(30)))) return null;
  const name = l.day === 1 ? 'Mùng 1' : l.day === 15 ? 'Rằm' : isLast ? `${l.day} (cuối tháng)` : `${l.day}`;
  return { l, name, text: `${name} tháng ${l.month}${l.leap ? ' nhuận' : ''} âm lịch` };
}
function nextVegDays(n = 6, from = new Date()) {
  const out = [], d = startOfDay(from);
  for (let k = 0; k < 120 && out.length < n; k++) {
    const vi = vegInfo(d);
    if (vi) out.push({ date: new Date(d), ...vi });
    d.setDate(d.getDate() + 1);
  }
  return out;
}
function renderVegCard() {
  const card = $('#vegCard');
  const today = vegInfo(viewDate);
  const tmr = new Date(viewDate); tmr.setDate(tmr.getDate() + 1);
  const tomorrow = vegInfo(tmr);
  if (!today && !tomorrow) { card.hidden = true; return; }
  card.hidden = false;
  card.innerHTML = today
    ? `<div class="veg-big">🥗 ${isToday(viewDate) ? 'Hôm nay' : 'Ngày này'} ăn chay</div>
       <div class="sub">${today.text} · Bữa sáng, trưa, tối đều nấu món chay.</div>
       ${tomorrow ? '<div class="sub"><b>Ngày mai cũng ăn chay.</b></div>' : ''}`
    : `<div class="veg-big">🌙 Ngày mai ăn chay</div>
       <div class="sub">${tomorrow.text} · Tối nay chuẩn bị sẵn đồ chay cho bữa sáng (đậu hũ, nấm, rau củ…).</div>`;
}

// Báo khi mở app: tối hôm trước (sau giờ "eve") và sáng hôm đó (sau giờ "morn"). Mỗi lần chỉ báo 1 lần trên máy.
function checkVegReminders() {
  const v = vegCfg();
  if (!v.on) return;
  const now = new Date(), k = dkey(now), nm = now.getHours() * 60 + now.getMinutes();
  const toM = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const done = JSON.parse(localStorage.getItem('dailytask.vegFired') || '[]');
  const fire = (key, title, body) => {
    if (done.includes(key)) return;
    done.push(key); localStorage.setItem('dailytask.vegFired', JSON.stringify(done.slice(-20)));
    notify(title, body, key);
  };
  const today = vegInfo(now);
  if (today && nm >= toM(v.morn) && nm < 14 * 60) fire(`${k}|veg-morn`, '🥗 Hôm nay ăn chay', `${today.text}. Nhớ nấu món chay cho cả nhà.`);
  const t = new Date(now); t.setDate(t.getDate() + 1);
  const tmr = vegInfo(t);
  if (tmr && nm >= toM(v.eve)) fire(`${k}|veg-eve`, '🌙 Ngày mai ăn chay', `${tmr.text}. Chuẩn bị sẵn đồ chay cho bữa sáng.`);
}

function vegSettingsHtml() {
  const v = vegCfg();
  const next = nextVegDays(6);
  return `<div class="card">
    <h3>🥗 Ngày ăn chay (âm lịch)</h3>
    <label class="check"><input type="checkbox" id="vegOn" ${v.on ? 'checked' : ''}> Bật nhắc ngày ăn chay</label>
    <label>Các ngày âm lịch (30 = ngày cuối tháng, tháng thiếu tự lấy 29)<input id="vegDays" value="${v.days.join(', ')}"></label>
    <div class="two">
      <label>Báo tối hôm trước lúc<input id="vegEve" type="time" value="${v.eve}"></label>
      <label>Báo sáng hôm đó lúc<input id="vegMorn" type="time" value="${v.morn}"></label>
    </div>
    <button id="saveVeg" class="primary">Lưu</button>
    ${v.on && next.length ? `<p class="hint">Sắp tới: ${next.map(x => `<b>${pad(x.date.getDate())}/${pad(x.date.getMonth() + 1)}</b> (${x.name})`).join(' · ')}</p>` : ''}
    <p class="hint">Lục trai: 1, 8, 14, 15, 23, 30 · Thập trai: 1, 8, 14, 15, 18, 23, 24, 28, 29, 30. Muốn nhắc chắc chắn: tab Kỷ niệm → Tải file .ics (đã kèm ngày chay 12 tháng tới).</p>
  </div>`;
}
document.addEventListener('click', e => {
  if (!e.target.closest('#saveVeg')) return;
  const days = [...new Set($('#vegDays').value.split(/[,\s]+/).map(Number).filter(n => n >= 1 && n <= 30))].sort((a, b) => a - b);
  if (!days.length) return toast('Nhập ít nhất 1 ngày');
  state.settings.veg = { on: $('#vegOn').checked, days, eve: $('#vegEve').value || '20:00', morn: $('#vegMorn').value || '05:30' };
  save(); renderAll(); toast('Đã lưu ngày ăn chay');
});
