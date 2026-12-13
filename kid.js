'use strict';
// ===== Chế độ hình ảnh cho bé (iPad) =====
// Bé chưa biết đọc: mỗi việc là 1 thẻ hình to, bấm vào để nhận ⭐. Đủ sao thì đổi quà.
// Dùng chung: state, save, $, esc, pad, dkey, itemsFor, doneList, DAY_FULL, toMin, nowMin, toast, beep.

const KID_PID = 'be';
const KID_MODE_KEY = 'dailytask.kidmode';

function defaultKid() {
  return {
    spent: 0,
    redeemed: [],
    rewards: [
      { id: 'k1', icon: '🌳', title: 'Đi công viên', cost: 10 },
      { id: 'k2', icon: '🍦', title: 'Ăn kem', cost: 15 },
      { id: 'k3', icon: '📚', title: 'Truyện mới', cost: 25 },
      { id: 'k4', icon: '🎨', title: 'Bộ màu vẽ mới', cost: 40 },
      { id: 'k5', icon: '🎡', title: 'Đi khu vui chơi', cost: 60 },
    ],
  };
}

const EMOJI_HEAD = /^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic})️?\s*/u;
const KID_ICONS = [
  [/thánh thất/i, '🙏'], [/răng/i, '🪥'], [/giày/i, '👟'], [/cặp/i, '🎒'], [/sữa/i, '🥛'], [/tắm/i, '🛁'],
  [/truyện|đọc/i, '📖'], [/ngủ/i, '😴'], [/đàn|piano/i, '🎹'], [/vẽ/i, '🎨'], [/múa|ballet/i, '🩰'],
  [/tiếng anh/i, '🔤'], [/tiếng trung/i, '🐼'], [/đồ chơi|cất/i, '🧸'], [/thay đồ|mặc/i, '👕'], [/dậy/i, '🌞'],
  [/ipad/i, '📱'], [/rau|nấu/i, '🥬'], [/chén|dọn|bày bàn/i, '🍽️'], [/ăn|cơm/i, '🍚'], [/chữ|học/i, '✏️'],
  [/chơi|ngoài trời|công viên/i, '⚽'],
];
const PRAISE = ['Giỏi quá!', 'Tuyệt vời!', 'Con làm được rồi!', 'Bố mẹ tự hào về con!', 'Siêu quá!', 'Cố lên nào!'];

function kidIcon(i) {
  if (i.icon) return i.icon;
  const m = i.title.match(EMOJI_HEAD), isFlag = m && /\p{Regional_Indicator}/u.test(m[0]);
  if (m && !isFlag) return m[0].trim();
  for (const [r, e] of KID_ICONS) if (r.test(i.title)) return e;   // cờ 🇬🇧🇨🇳 → hình dễ hiểu hơn cho bé
  return m ? m[0].trim() : '⭐';
}
function kidLabel(i) { return i.title.replace(EMOJI_HEAD, '').replace(/\s*\([^)]*\)/g, '').trim(); }
function kidStars() {
  let n = 0;
  for (const v of Object.values(state.done)) n += (v?.[KID_PID] || []).length;
  return n - (state.kid.spent || 0);
}

function parentCheck() {
  const a = 3 + Math.floor(Math.random() * 6), b = 2 + Math.floor(Math.random() * 7);
  const ans = prompt(`Bố mẹ xác nhận: ${a} × ${b} = ?`);
  return ans !== null && +ans === a * b;
}

function renderKid() {
  const el = $('#kidView');
  if (!state.profiles[KID_PID]) { el.innerHTML = '<p>Chưa có hồ sơ Bé.</p>'; return; }
  const today = new Date(), nm = nowMin();
  const items = itemsFor(KID_PID, today).filter(i => i.track !== false);
  const done = doneList(KID_PID, today);
  const stars = kidStars();
  const next = [...state.kid.rewards].sort((a, b) => a.cost - b.cost).find(r => r.cost > stars);
  const gotToday = items.filter(i => done.includes(i.id)).length;
  el.innerHTML = `
    <div class="kid-top">
      <div class="kid-stars">⭐ <b>${stars}</b></div>
      <div class="kid-day">${DAY_FULL[today.getDay()]}<br><small>Hôm nay: ${gotToday}/${items.length} ⭐</small></div>
      <button id="kidExit" class="kid-exit" aria-label="Thoát">🔒</button>
    </div>
    ${next ? `<div class="kid-goal">${esc(next.icon)} Còn <b>${next.cost - stars}</b> ⭐ nữa là được <b>${esc(next.title)}</b>
      <div class="meter"><i style="width:${Math.min(100, stars / next.cost * 100)}%"></i></div></div>` : ''}
    <div class="kid-grid">${items.map(i => {
      const isDone = done.includes(i.id), s = toMin(i.start), e = toMin(i.end);
      const now = !isDone && nm >= s - 10 && nm < e;
      return `<button class="kid-card ${isDone ? 'done' : ''} ${now ? 'now' : ''}" data-kid="${i.id}">
        <span class="kid-icon">${esc(kidIcon(i))}</span><span class="kid-label">${esc(kidLabel(i))}</span>
        <span class="kid-time">${i.start}</span>${isDone ? '<span class="kid-check">⭐</span>' : ''}</button>`;
    }).join('') || '<p class="kid-empty">Hôm nay con chơi vui nhé! 🎈</p>'}</div>
    <h3 class="kid-h">🎁 Đổi sao lấy quà</h3>
    <div class="kid-shop">${state.kid.rewards.map(r => `<button class="kid-reward ${stars >= r.cost ? 'can' : ''}" data-kidbuy="${r.id}">
      <span class="kid-icon">${esc(r.icon)}</span><span class="kid-label">${esc(r.title)}</span><span class="kid-cost">${r.cost} ⭐</span></button>`).join('')}</div>
    ${fundMini()}
    <div id="kidBurst" class="kid-burst"></div>`;
}
function fundMini() {
  const f = state.fund;
  if (!f || !f.goal) return '';
  const have = fundTotal(), p = Math.min(100, Math.round(have / f.goal * 100));
  return `<div class="kid-goal">🐷 Heo đất du lịch cả nhà: <b>${p}%</b><div class="meter"><i style="width:${p}%"></i></div></div>`;
}
function celebrate() {
  const b = $('#kidBurst');
  b.innerHTML = `<div>⭐</div><p>${PRAISE[Math.floor(Math.random() * PRAISE.length)]}</p>`;
  b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523, 659, 784, 1047].forEach((f, k) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + k * 0.11;
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.26);
    });
  } catch (e) { /* bỏ qua */ }
}

function openKid() {
  $('#kidView').hidden = false; document.body.classList.add('kid-on');
  localStorage.setItem(KID_MODE_KEY, '1');
  renderKid();
}
function closeKid() {
  $('#kidView').hidden = true; document.body.classList.remove('kid-on');
  localStorage.removeItem(KID_MODE_KEY);
  renderAll();
}
function renderKidEntry() {
  const c = $('#kidEntry');
  c.hidden = current !== KID_PID || !isToday(viewDate);
  if (!c.hidden) c.innerHTML = `<button id="kidOpen" class="primary kid-open">🧒 Mở chế độ hình ảnh cho bé</button>
    <p class="hint">Màn hình thẻ hình to, bé tự bấm nhận ⭐. Thoát bằng nút 🔒 (bố mẹ trả lời 1 phép nhân).</p>`;
}
function kidRewardsText() { return state.kid.rewards.map(r => `${r.icon} ${r.title} | ${r.cost}`).join('\n'); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-kid],[data-kidbuy],#kidExit,#kidOpen,#saveKidRewards');
  if (!t) return;
  if (t.id === 'kidOpen') return openKid();
  if (t.id === 'kidExit') { if (parentCheck()) closeKid(); else toast('Chưa đúng rồi 🙂'); return; }
  if (t.dataset.kid) {
    const dl = doneList(KID_PID, new Date()), ix = dl.indexOf(t.dataset.kid);
    if (ix >= 0) dl.splice(ix, 1); else { dl.push(t.dataset.kid); setTimeout(celebrate, 30); }
    save(); renderKid(); return;
  }
  if (t.dataset.kidbuy) {
    const r = state.kid.rewards.find(x => x.id === t.dataset.kidbuy), stars = kidStars();
    if (stars < r.cost) return toast(`Con cần thêm ${r.cost - stars} ⭐ nữa nhé!`);
    if (!parentCheck()) return toast('Nhờ bố mẹ xác nhận nhé 🙂');
    state.kid.spent = (state.kid.spent || 0) + r.cost;
    state.kid.redeemed.push({ date: dkey(new Date()), title: `${r.icon} ${r.title}`, cost: r.cost });
    save(); renderKid(); celebrate(); toast(`🎉 Đổi được ${r.title}!`);
    return;
  }
  if (t.id === 'saveKidRewards') {
    const lines = $('#kidRewardsTxt').value.split('\n').map(l => l.trim()).filter(Boolean);
    const list = lines.map((l, k) => {
      const [left, cost] = l.split('|').map(x => x.trim());
      const m = left.match(EMOJI_HEAD);
      return { id: state.kid.rewards[k]?.id || 'k' + Date.now().toString(36) + k, icon: m ? m[0].trim() : '🎁', title: left.replace(EMOJI_HEAD, ''), cost: Math.max(1, +cost || 10) };
    });
    if (!list.length) return toast('Cần ít nhất 1 món quà');
    state.kid.rewards = list; save(); toast('Đã lưu danh sách quà của bé');
  }
});
// Trên iPad của bé: nếu lần trước đang ở chế độ bé thì mở lại luôn; tự làm mới mỗi phút
function initKid() {
  if (localStorage.getItem(KID_MODE_KEY) === '1') openKid();
  setInterval(() => { if (!$('#kidView').hidden) renderKid(); }, 60000);
}
function kidSettingsHtml() {
  const red = state.kid.redeemed.slice(-5).reverse();
  return `<div class="card">
    <h3>🧒 Chế độ bé: quà đổi sao</h3>
    <p class="hint">Mỗi dòng: <b>emoji Tên quà | số sao</b>. Bé đang có <b>${kidStars()} ⭐</b>.</p>
    <textarea id="kidRewardsTxt" rows="6">${esc(kidRewardsText())}</textarea>
    <button id="saveKidRewards" class="primary">Lưu danh sách quà</button>
    ${red.length ? `<p class="hint">Đã đổi gần đây: ${red.map(r => `${r.date.split('-').reverse().slice(0, 2).join('/')} ${esc(r.title)}`).join(' · ')}</p>` : ''}
    <p class="hint">Trên iPad của bé: chọn hồ sơ Bé → bấm "Mở chế độ hình ảnh cho bé". Lần sau mở app sẽ vào thẳng chế độ bé.</p>
  </div>`;
}
