/* Demo shim: no network, no real accounts, links stay inside the demo. */
(function () {
  window.__L = { pathname: '/', search: '', hash: '' };
  ['localStorage', 'sessionStorage'].forEach(function (k) {
    var ok = false; try { window[k].setItem('__t', '1'); window[k].removeItem('__t'); ok = true; } catch (e) {}
    if (ok && window.__keepStorage) return;
    var m = {};
    var s = { getItem: function (a) { return a in m ? m[a] : null; }, setItem: function (a, b) { m[a] = String(b); }, removeItem: function (a) { delete m[a]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } };
    try { Object.defineProperty(window, k, { value: s, configurable: true }); } catch (e) {}
  });
  ['pushState', 'replaceState'].forEach(function (k) {
    history[k] = function (_s, _t, u) { if (u == null) return; var x = new URL(String(u), 'https://demo.local' + window.__L.pathname); window.__L.pathname = x.pathname; window.__L.search = x.search; window.__L.hash = x.hash; };
  });
  var real = window.fetch ? window.fetch.bind(window) : null;
  window.__json = function (o, s) { return new Response(JSON.stringify(o), { status: s || 200, headers: { 'Content-Type': 'application/json' } }); };
  window.__unused = function (u, i) {
    var url = String((u && u.url) || u);
    var r = window.__mock && window.__mock(url, i || {});
    return r ? Promise.resolve(r) : Promise.resolve(window.__json({ error: 'demo' }, 503));
  };
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; return; }
    if (/^(tel|mailto):/.test(h)) { e.preventDefault(); return; }
    var hash = /#(.+)$/.exec(h); var t = hash && document.getElementById(hash[1]);
    e.preventDefault(); if (t) t.scrollIntoView({ behavior: 'smooth' });
  });
})();

(function () {
  var items = { terms: true, privacy: true, medical: true, age: true, ai: true, photos: true, location: true, bitemap: true, notifs: true };
  localStorage.setItem('app_language', 'en'); localStorage.setItem('app_language_chosen', '1');
  localStorage.setItem('consent:demo', JSON.stringify({ version: 2, updatedAt: new Date().toISOString(), lang: 'en', appVersion: '1.0.0', items: items }));
})();
