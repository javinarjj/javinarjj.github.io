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
  window.fetch = function (u, i) {
    var url = String((u && u.url) || u);
    var r = window.__mock && window.__mock(url, i || {});
    return r ? Promise.resolve(r) : Promise.resolve(window.__json({ error: 'demo' }, 503));
  };
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; return; }
    if (/^(tel|mailto):/.test(h)) return;
    var hash = /#(.+)$/.exec(h); var t = hash && document.getElementById(hash[1]);
    e.preventDefault(); if (t) t.scrollIntoView({ behavior: 'smooth' });
  });
})();

var __BASE=document.baseURI,__META={url:document.baseURI};
window.__mock=function(u,i){ if(/enquiry/.test(u)) return __json({ok:true,success:true,message:'Demo only. Nothing was sent.'}); };
if (window.top === window) addEventListener('DOMContentLoaded', function () {
  var d = document.createElement('div'); d.textContent = 'Portfolio demo by Rolan Javiña. Nothing you enter here is sent.';
  d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#111;color:#fff;font:14px/1.4 system-ui;padding:8px 14px;text-align:center';
  document.body.appendChild(d);
});

addEventListener('submit', function (e) {
  e.preventDefault(); e.stopPropagation();
  var o = document.getElementById('demo-note') || document.createElement('div'); o.id = 'demo-note'; o.setAttribute('role', 'status');
  o.textContent = 'This is a portfolio demo. Nothing was sent.';
  o.style.cssText = 'position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:99999;background:#111;color:#fff;font:600 16px/1.4 system-ui;padding:14px 20px;border:1px solid #fff;max-width:90vw';
  document.body.appendChild(o); clearTimeout(window.__nt); window.__nt = setTimeout(function () { o.remove(); }, 4000);
}, true);

(function () {
  var st = document.createElement('style');
  st.textContent = 'html{scrollbar-width:thin}@media(max-width:600px){html,body{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}}';
  document.head.appendChild(st);
  window.open = function (u) { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); return null; };
  window.__note = function (t) {
    var o = document.getElementById('demo-note') || document.createElement('div'); o.id = 'demo-note'; o.setAttribute('role', 'status'); o.textContent = t;
    o.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:99999;background:#111;color:#fff;font:500 15px/1.4 system-ui;padding:12px 18px;border-radius:8px;width:max-content;max-width:90vw;text-align:center';
    document.body.appendChild(o); clearTimeout(window.__nt); window.__nt = setTimeout(function () { o.remove(); }, 3500);
  };
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"],a[href^="mailto:"]'); if (!a) return;
    e.preventDefault(); window.__note('Portfolio demo. This would open ' + a.getAttribute('href').replace(/^(tel|mailto):/, ''));
  }, true);
})();
