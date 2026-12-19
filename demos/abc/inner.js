(() => {
  const real = window.fetch; const wait = new Map(); const live = new Set(); let n = 0;
  const ask = (m, u, b, t) => new Promise((ok) => { const id = ++n; wait.set(id, ok); parent.postMessage({ abc: 1, id, m, u, b, t }, '*'); });
  addEventListener('message', (e) => {
    const d = e.data; if (!d || !d.abc) return;
    if (d.r) { wait.get(d.id)?.(d.r); wait.delete(d.id); }
    if (d.state) live.forEach((s) => s.fire(d.state));
    if ('both' in d) document.documentElement.classList.toggle('beside', d.both);
    if (d.spoken) window.finishAnnouncementPlayback?.();
  });
  const readFile = (f) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
  window.fetch = async (u, o = {}) => {
    u = String(u);
    if (/open-meteo/.test(u)) throw Error('off in the demo');
    if (!u.startsWith('/api/')) return real(u, o);
    let b = {};
    if (o.body instanceof FormData) { const f = o.body.get('file'); b = { name: f.name, type: f.type, url: await readFile(f), logo_type: o.body.get('logo_type'), service: o.body.get('service') }; } else if (o.body) b = JSON.parse(o.body);
    const h = new Headers(o.headers || {});
    const [s, r] = await ask(o.method || 'GET', u, b, (h.get('Authorization') || '').replace('Bearer ', ''));
    return new Response(JSON.stringify(r), { status: s, headers: { 'Content-Type': 'application/json' } });
  };
  window.EventSource = class { constructor() { this.l = []; live.add(this); } addEventListener(k, f) { if (k === 'state') this.l.push(f); } fire(s) { this.l.forEach((f) => f({ data: JSON.stringify(s) })); } close() { live.delete(this); } };
  try { Object.defineProperty(navigator, 'geolocation', { value: undefined }); } catch {  }
  try { Object.defineProperty(window, 'speechSynthesis', { value: { speak() {}, cancel() {} } }); } catch {  }
  addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('pinModal');
    if (modal) {
      const pin = document.getElementById('pinInput');
      document.querySelector('#pinModal .modalText').textContent = 'The sample PIN is filled in. Press Login.';
      new MutationObserver(() => { if (!modal.classList.contains('hidden')) setTimeout(() => { if (!pin.value) pin.value = '0000'; }, 0); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
    window.showToast ??= (type, text) => { const a = document.getElementById('kioskAlert'); if (a) { a.className = type; a.textContent = text; } };
    const tv = document.getElementById('proceedOverlay');
    if (tv) {
      tv.remove();
      window.displayAudioReady = true;
      document.getElementById('audioUnlockBanner')?.remove();
      window.playNextAnnouncement = () => { if (window.isAnnouncementPlaying || !window.announcementQueue.length) return; window.isAnnouncementPlaying = true; parent.postMessage({ abc: 1, say: window.announcementQueue.shift() }, '*'); };
      let first = true; const hear = window.handleAnnouncementEvent;
      window.handleAnnouncementEvent = (e) => { if (first && e?.ticket_code) { first = false; window.lastAnnouncedEventKey = [e.ticket_code, e.station, e.action, e.called_at].join('|'); return; } hear(e); };
    }
  });
})();
