'use strict';
// ===== Đồng bộ gia đình qua 1 repo GitHub RIÊNG TƯ =====
// Dữ liệu (lịch, ngày đặc biệt, dấu ✓, nước, ngày bình tĩnh) nằm trong file data.json của repo riêng tư.
// Mỗi máy lưu 1 "chìa khoá" (fine-grained token, chỉ có quyền với đúng repo đó) trong máy.
// Dùng các biến chung trong app.js: state, renderAll, toast.

const Sync = (() => {
  const CFG_KEY = 'dailytask.sync', BASE_KEY = 'dailytask.syncBase', SHA_KEY = 'dailytask.syncSha', DIRTY_KEY = 'dailytask.dirty';
  let cfg = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
  let busy = false, pushTimer = null, status = cfg ? 'Đang chờ' : 'Chưa bật', lastOk = null;

  // ---- UTF-8 base64 ----
  const b64enc = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
  const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

  // ---- Gộp 3 chiều: base = bản đồng bộ lần trước ----
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function merge3(base, local, remote) {
    if (same(local, remote)) return local;
    if (same(local, base)) return remote;   // chỉ máy kia sửa
    if (same(remote, base)) return local;   // chỉ máy này sửa
    if (isObj(local) && isObj(remote)) {     // cả hai cùng sửa → gộp từng khoá
      const out = {}, b = isObj(base) ? base : {};
      for (const k of new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(b)])) {
        const v = merge3(b[k], local[k], remote[k]);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (Array.isArray(local) && Array.isArray(remote) && local.every(x => x && x.id) && remote.every(x => x && x.id)) {
      return mergeById(Array.isArray(base) ? base : [], local, remote);
    }
    if (Array.isArray(local) && Array.isArray(remote) && [...local, ...remote].every(x => typeof x !== 'object')) {
      // danh sách đơn giản (vd. các việc đã ✓): giữ phần thêm của cả 2 bên, bỏ phần bị xoá ở bất kỳ bên nào
      const b = new Set(Array.isArray(base) ? base : []), L = new Set(local), R = new Set(remote);
      const removed = new Set([...b].filter(x => !L.has(x) || !R.has(x)));
      return [...new Set([...local, ...remote])].filter(x => !removed.has(x));
    }
    return local; // xung đột thật trên cùng 1 giá trị → ưu tiên máy này
  }
  // Danh sách có id (việc trong lịch, ngày đặc biệt): gộp theo từng phần tử
  function mergeById(base, local, remote) {
    const m = a => new Map(a.map(x => [x.id, x]));
    const B = m(base), L = m(local), R = m(remote), out = [];
    for (const id of new Set([...L.keys(), ...R.keys()])) {
      const v = merge3(B.get(id), L.get(id), R.get(id));
      if (v !== undefined) out.push(v);
    }
    return out;
  }

  // ---- GitHub API ----
  const api = (method, body) => fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${cfg.path || 'data.json'}`, {
    method, cache: 'no-store',
    headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: body ? JSON.stringify(body) : undefined,
  });
  async function fetchRemote() {
    const r = await api('GET');
    if (r.status === 404) return { data: null, sha: null };
    if (r.status === 401 || r.status === 403) throw new Error('Chìa khoá sai hoặc đã hết hạn');
    if (!r.ok) throw new Error('GitHub lỗi ' + r.status);
    const j = await r.json();
    return { data: JSON.parse(b64dec(j.content)), sha: j.sha };
  }
  async function putRemote(data, sha) {
    const r = await api('PUT', {
      message: `Cập nhật từ ${localStorage.getItem('dailytask.profile') || 'máy'} – ${new Date().toLocaleString('vi-VN')}`,
      content: b64enc(JSON.stringify(data, null, 1)), ...(sha ? { sha } : {}),
    });
    if (r.status === 409 || r.status === 422) return null; // có người vừa sửa → thử lại
    if (!r.ok) throw new Error('Không ghi được (' + r.status + ')');
    return (await r.json()).content.sha;
  }

  const dirty = () => localStorage.getItem(DIRTY_KEY) === '1';
  const setBase = (data, sha) => { localStorage.setItem(BASE_KEY, JSON.stringify(data)); localStorage.setItem(SHA_KEY, sha || ''); };
  const getBase = () => JSON.parse(localStorage.getItem(BASE_KEY) || 'null');
  function apply(data) {
    state = data;
    ensureDefaults(state);
    localStorage.setItem('dailytask.v1', JSON.stringify(state));
    // Đang gõ dở thì đợi gõ xong mới vẽ lại, tránh mất chữ
    const a = document.activeElement;
    const redraw = () => { renderAll(); if (!document.getElementById('kidView').hidden) renderKid(); };
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.addEventListener('blur', redraw, { once: true });
    else redraw();
  }

  // Kéo về + (nếu máy này có sửa) gộp và đẩy lên
  async function syncNow() {
    if (!cfg || busy || !navigator.onLine) return;
    busy = true; status = 'Đang đồng bộ…'; paint();
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: remote, sha } = await fetchRemote();
        if (!remote) { // repo trống → đưa dữ liệu máy này lên làm bản đầu tiên
          const ns = await putRemote(state, null);
          if (ns) { setBase(state, ns); localStorage.removeItem(DIRTY_KEY); break; }
          continue;
        }
        if (!dirty()) { if (!same(remote, state)) apply(remote); setBase(remote, sha); break; }
        const merged = merge3(getBase(), state, remote);
        if (same(merged, remote)) { apply(merged); setBase(remote, sha); localStorage.removeItem(DIRTY_KEY); break; }
        const ns = await putRemote(merged, sha);
        if (ns) { apply(merged); setBase(merged, ns); localStorage.removeItem(DIRTY_KEY); break; }
      }
      lastOk = new Date(); status = dirty() ? 'Chưa đẩy lên được, sẽ thử lại' : 'Đã đồng bộ';
    } catch (e) {
      status = '⚠️ ' + e.message;
    } finally { busy = false; paint(); }
  }

  function onLocalChange() {
    if (!cfg) return;
    localStorage.setItem(DIRTY_KEY, '1');
    status = 'Có thay đổi, chờ đẩy lên…'; paint();
    clearTimeout(pushTimer);
    pushTimer = setTimeout(syncNow, 2500);
  }

  function paint() {
    const dot = document.getElementById('syncDot');
    if (dot) {
      dot.hidden = !cfg;
      dot.textContent = busy ? '⏳' : status.startsWith('⚠️') ? '⚠️' : dirty() ? '⬆️' : '☁️';
      dot.title = status;
    }
    const st = document.getElementById('syncStatus');
    if (st) st.textContent = status + (lastOk ? ` · lần cuối ${lastOk.toLocaleTimeString('vi-VN')}` : '');
  }

  // ---- Cấu hình ----
  function guessOwner() { const h = location.hostname; return h.endsWith('.github.io') ? h.split('.')[0] : ''; }
  async function configure(owner, repo, token) {
    cfg = { owner: owner.trim(), repo: repo.trim(), token: token.trim(), path: 'data.json' };
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    localStorage.removeItem(BASE_KEY);
    // Máy mới: lấy dữ liệu chung về, bỏ dữ liệu mẫu trên máy này
    try {
      const { data, sha } = await fetchRemote();
      if (data) { apply(data); setBase(data, sha); localStorage.removeItem(DIRTY_KEY); }
      else localStorage.setItem(DIRTY_KEY, '1');
      status = 'Đã kết nối'; toast('☁️ Đã kết nối dữ liệu gia đình');
    } catch (e) { status = '⚠️ ' + e.message; toast(status); }
    paint();
    syncNow();
  }
  function disconnect() {
    cfg = null; [CFG_KEY, BASE_KEY, SHA_KEY, DIRTY_KEY].forEach(k => localStorage.removeItem(k));
    status = 'Chưa bật'; paint();
  }
  function shareLink() {
    if (!cfg) return '';
    const payload = b64enc(JSON.stringify({ o: cfg.owner, r: cfg.repo, t: cfg.token }));
    return `${location.origin}${location.pathname}#ketnoi=${encodeURIComponent(payload)}`;
  }
  // Mở link cài đặt (#ketnoi=...) → tự cấu hình rồi xoá khỏi thanh địa chỉ
  function readSetupLink() {
    const m = location.hash.match(/#ketnoi=([^&]+)/);
    if (!m) return;
    history.replaceState(null, '', location.pathname);
    try {
      const p = JSON.parse(b64dec(decodeURIComponent(m[1])));
      if (confirm(`Kết nối máy này với dữ liệu gia đình (${p.o}/${p.r})?`)) configure(p.o, p.r, p.t);
    } catch (e) { toast('Link kết nối không hợp lệ'); }
  }

  function settingsHtml() {
    const esc2 = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (cfg) return `<div class="card">
      <h3>☁️ Đồng bộ gia đình</h3>
      <p>Đang dùng chung dữ liệu: <b>${esc2(cfg.owner)}/${esc2(cfg.repo)}</b> (repo riêng tư)</p>
      <p class="hint" id="syncStatus"></p>
      <button id="syncNowBtn" class="primary">Đồng bộ ngay</button>
      <button id="syncShareBtn">📋 Copy link cài cho vợ / iPad của bé</button>
      <p class="hint">Gửi link này qua Zalo riêng cho người nhà. Ai có link là xem/sửa được lịch, đừng đăng công khai.</p>
      <button id="syncOffBtn" class="danger">Ngắt kết nối máy này</button>
    </div>`;
    return `<div class="card">
      <h3>☁️ Đồng bộ gia đình (riêng tư)</h3>
      <p>Bật để cả nhà dùng chung 1 lịch: ai sửa gì, máy khác tự cập nhật. Dữ liệu nằm trong 1 repo GitHub <b>riêng tư</b>.</p>
      <label>Chủ repo (tên GitHub)<input id="syncOwner" value="${esc2(guessOwner())}"></label>
      <label>Tên repo dữ liệu<input id="syncRepo" value="lich-gia-dinh-data"></label>
      <label>Chìa khoá (fine-grained token)<input id="syncToken" type="password" placeholder="github_pat_..."></label>
      <button id="syncConnect" class="primary">Kết nối</button>
      <p class="hint">Người nhà chỉ cần bấm link cài đặt do bố gửi, không cần nhập gì.</p>
    </div>`;
  }

  document.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'syncConnect') {
      const o = document.getElementById('syncOwner').value, r = document.getElementById('syncRepo').value, k = document.getElementById('syncToken').value;
      if (!o || !r || !k) return toast('Nhập đủ 3 ô');
      await configure(o, r, k); renderAll();
    }
    if (t.id === 'syncNowBtn') syncNow();
    if (t.id === 'syncOffBtn' && confirm('Ngắt kết nối? Dữ liệu trên máy này vẫn giữ nguyên nhưng không đồng bộ nữa.')) { disconnect(); renderAll(); }
    if (t.id === 'syncShareBtn') {
      const link = shareLink();
      try { await navigator.clipboard.writeText(link); toast('Đã copy link. Gửi riêng qua Zalo cho vợ.'); }
      catch { prompt('Copy link này:', link); }
    }
  });
  window.addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  setInterval(() => { if (!document.hidden) syncNow(); }, 60000);

  return { syncNow, onLocalChange, settingsHtml, paint, readSetupLink, merge3, get enabled() { return !!cfg; } };
})();
