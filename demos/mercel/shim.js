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
var SITE={"settings":{"clinic_name":"Mercel Healthcare Clinic","clinic_tagline":"Primary Health Care for all","hero_title":"\"Kalusugan para sa lahat\"","hero_subtitle":"Reliable primary health care for the community, using PhilHealth and DOH programs to keep services affordable.","emergency_phone":"+63 917 318 9027","emergency_email":"info@mercelhealthcareclinic.com","contact_phone":"+63 917 318 9027","contact_mobile":"+63 906 249 0949","contact_email":"info@mercelhealthcareclinic.com","contact_address":"Mercel Bldg. Maharlika Highway, Brgy. Lumingon, Tiaong, Quezon","operating_hours":"Mon-Sun 8:00 AM - 5:00 PM, 24-hour on-call emergency service","map_lat":"13.958295","map_lng":"121.325993","about_highlights":"PhilHealth YAKAP accredited\nGeneral Mental Health Program\nPhilHealth GAMOT accredited\nAnimal Bite Program\nEmergency Services Program","footer_about":"A primary care clinic in Tiaong, Quezon.","hero_image":"uploads/hero.jpg","about_image":"uploads/about.jpg","logo_image":"uploads/logo.png","about_text":"MerCel Health Care Clinic provides accessible, patient-centered outpatient care for the families it serves.\n\nThis is a portfolio copy of the site. Booking and messages are switched off."},"services":[{"id":8,"icon":"stethoscope","icon_image":"uploads/s8.jpg","title":"Medical Consultation","description":"Consultations with family medicine doctors and pediatricians.","details":"Consultations with family medicine doctors and pediatricians."},{"id":11,"icon":"brain","icon_image":"uploads/s11.jpg","title":"General Mental Health Program","description":"Assessment, consultation and psychoeducation.","details":"Assessment, consultation and psychoeducation."},{"id":16,"icon":"ambulance","icon_image":"","title":"Mercel EMS","description":"Ambulance transport in the 2nd district of Quezon.","details":"Ambulance transport in the 2nd district of Quezon."},{"id":10,"icon":"shield-plus","icon_image":"","title":"Animal Bite Center","description":"Assessment and post-exposure care for animal bites.","details":"Assessment and post-exposure care for animal bites."},{"id":15,"icon":"pill","icon_image":"","title":"Botica Mercel","description":"PhilHealth GAMOT accredited community pharmacy.","details":"PhilHealth GAMOT accredited community pharmacy."},{"id":17,"icon":"eye","icon_image":"","title":"Optometric Service","description":"Vision assessment for children up to 15 years old.","details":"Vision assessment for children up to 15 years old."}],"news":[{"id":1,"image":"uploads/about.jpg","title":"Community health update","description":"Sample post for the portfolio demo.","link":"","display_date":null},{"id":2,"image":"uploads/n3.jpg","title":"New queue display at the clinic","description":"Sample post for the portfolio demo.","link":"","display_date":null},{"id":3,"image":"uploads/s8.jpg","title":"Rabies awareness","description":"Sample post for the portfolio demo.","link":"","display_date":null}],"events":[{"id":11,"image":"uploads/about.jpg","title":"Community visit","description":"","link":"","display_date":null},{"id":12,"image":"uploads/n3.jpg","title":"Health training","description":"","link":"","display_date":null},{"id":13,"image":"uploads/s8.jpg","title":"Awareness drive","description":"","link":"","display_date":null}],"partners":[{"id":1,"name":"DOH Philippines","logo":"uploads/doh.png","link":"https://doh.gov.ph"},{"id":2,"name":"PhilHealth","logo":"uploads/ph.png","link":"https://philhealth.gov.ph"}],"formToken":"demo"};window.__mock=function(u){ if(/\/api\/site/.test(u)) return __json(SITE); if(/\/api\//.test(u)) return __json({ok:true,message:'Demo only. Nothing was sent.'}); };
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
