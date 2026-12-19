(() => {
const SV = ['assessment', 'animal_bite', 'consultation', 'treatment'];
const LB = { assessment: 'Assessment', animal_bite: 'Animal Bite', consultation: 'Consultation', treatment: 'Treatment' };
const PF = { assessment: 'A', animal_bite: 'AB', consultation: 'C', treatment: 'T' };
const PR = { second_dose: ['2nd Dose', 1], pwd: ['PWD', 2], senior: ['Senior Citizen', 2] };
const iso = (t) => new Date(t).toISOString();
const started = Date.now();
const defaults = () => ({ header: 'static/images/abclogo.png', services: Object.fromEntries(SV.map((s) => [s, `static/images/${s}.svg`])) });
const S = { id: 0, count: {}, tickets: [], last: null, pin: '0000', token: '', footer: 'Welcome to the Animal Bite Center. Please prepare your vaccination card.', title: 'Mercel Health Care Clinic', font: 'Segoe UI', size: 50, logos: defaults(),
  fun: { youtube_playlist_url: '', mode: 'slideshow', clock_only: false, media: ['wash', 'schedule', 'pets'].map((n, i) => ({ id: `m${i}`, type: 'image', name: `${n}.webp`, url: `media/${n}.webp` })) } };

function add(service, priority, at = Date.now()) {
  if (!SV.includes(service)) throw Error('invalid service');
  S.count[service] = (S.count[service] || 0) + 1;
  const n = S.count[service];
  const p = PR[priority];
  const t = { id: ++S.id, service, queue_number: n, ticket_code: `${PF[service]}-${String(n).padStart(3, '0')}`, priority_category: p ? priority : '', priority_label: p ? p[0] : '', priority_rank: p ? p[1] : 99, status: 'waiting', created_at: iso(at) };
  S.tickets.push(t);
  return t;
}
const waiting = (s) => S.tickets.filter((t) => t.service === s && t.status === 'waiting').sort((a, b) => a.priority_rank - b.priority_rank || a.id - b.id);
const serving = (s) => S.tickets.find((t) => t.station === s && t.status === 'serving');
const event = (t, action) => { S.last = { ticket_code: t.ticket_code, station: t.station, label: LB[t.station], message: `${action === 'recall' ? 'Recall: ' : ''}${t.ticket_code} please proceed to ${LB[t.station]}`, action, called_at: t.called_at }; return t; };
const act = {
  'call-next'(s, at = Date.now()) {
    if (serving(s)) throw Error(`finish the current ticket in ${LB[s]} first`);
    const t = waiting(s)[0];
    if (!t) throw Error(`no waiting tickets for ${LB[s]}`);
    Object.assign(t, { status: 'serving', station: s, station_label: LB[s], called_at: iso(at) });
    return event(t, 'call');
  },
  recall(s) { const t = serving(s); if (!t) throw Error(`no active ticket in ${LB[s]}`); t.called_at = iso(Date.now()); return event(t, 'recall'); },
  complete: (s, at) => end(s, 'completed', 'Completed', at),
  skip: (s) => end(s, 'skipped', 'Skipped'),
};
function end(s, status, notes, at = Date.now()) { const t = serving(s); if (!t) throw Error(`no active ticket in ${LB[s]}`); return Object.assign(t, { status, notes, finished_at: iso(at) }); }

(() => {
  const m = (n) => started - n * 60000;
  [['assessment', '', 96], ['animal_bite', '', 92], ['assessment', 'senior', 88], ['treatment', 'second_dose', 85], ['consultation', '', 80], ['animal_bite', 'second_dose', 74], ['assessment', '', 60], ['treatment', '', 55]].forEach(([s, p, a]) => add(s, p, m(a)));
  [['assessment', 90, 84], ['assessment', 82, 70], ['animal_bite', 80, 61], ['treatment', 72, 58], ['consultation', 64, 40], ['assessment', 44, 22]].forEach(([s, a, b]) => { act['call-next'](s, m(a)); act.complete(s, m(b)); });
  [['assessment', '', 34], ['animal_bite', 'pwd', 31], ['consultation', '', 28], ['assessment', 'second_dose', 24], ['animal_bite', 'second_dose', 19], ['treatment', 'senior', 16], ['consultation', 'senior', 12], ['assessment', '', 8], ['treatment', '', 5]].forEach(([s, p, a]) => add(s, p, m(a)));
  act['call-next']('animal_bite', m(6)); act['call-next']('treatment', m(3)); act['call-next']('consultation', m(1));
})();

function state() {
  const n = (s) => S.tickets.filter((t) => t.status === s).length;
  return { clinic_name: 'Animal Bite Center', today: new Date().toISOString().slice(0, 10),
    stations: SV.map((s) => ({ station: s, label: LB[s], service: s, service_label: LB[s], ticket: serving(s) || null })),
    summary: SV.map((s) => { const w = waiting(s); return { service: s, label: LB[s], waiting_count: w.length, next_up: w.slice(0, 5).map((t) => t.ticket_code) }; }),
    totals: { created: S.tickets.length, waiting: n('waiting'), active: n('serving'), completed: n('completed'), skipped: n('skipped') },
    recent_calls: S.tickets.filter((t) => t.called_at).sort((a, b) => (a.called_at < b.called_at ? 1 : -1)).slice(0, 6),
    last_event: S.last, entertainment: S.fun, logos: S.logos, footer_message: S.footer, header_title: S.title, header_font: S.font, header_font_size: S.size };
}

function handle(method, url, body, token) {
  const u = new URL(url, 'http://demo');
  const p = u.pathname.replace(/^.*(\/api\/)/, '$1');
  const bad = (msg, code = 400) => [code, { error: msg }];
  const staff = token && token === S.token;
  try {
    if (p === '/api/state') return [200, state()];
    if (p === '/api/tickets') return [201, add(body.service, body.priority_category)];
    if (p === '/api/staff/login') { if (body.pin !== S.pin) return bad('invalid PIN', 401); S.token = `demo-${started}`; return [200, { token: S.token, role: 'admin' }]; }
    if (p === '/api/staff/session') return u.searchParams.get('token') === S.token && S.token ? [200, { role: 'admin' }] : bad('unauthorized', 401);
    if (p.startsWith('/api/stations/')) { if (!staff) return bad('staff access required', 401); const f = act[p.slice(14)]; return f && SV.includes(body.station) ? [200, f(body.station)] : bad('invalid station'); }
    if (p === '/api/admin/change-pin') { if (!staff) return bad('admin access required', 401); if (!/^\d+$/.test(body.new_pin)) return bad('PIN must contain numbers only'); if (body.new_pin.length < 4) return bad('PIN must be at least 4 digits'); S.pin = body.new_pin; return [200, { message: 'Admin PIN changed' }]; }
    if (p === '/api/footer-message') { S.footer = body.message || S.footer; return [200, { message: S.footer }]; }
    if (p === '/api/header-font') { Object.assign(S, { title: body.title, font: body.font, size: body.font_size }); return [200, {}]; }
    if (p === '/api/entertainment/mode') { if (!['youtube', 'video', 'slideshow'].includes(body.mode)) return bad('invalid entertainment mode'); if (body.mode === 'youtube') return bad('YouTube is off in this demo. Try Photo Slideshow.'); S.fun.mode = body.mode; return [200, S.fun]; }
    if (p === '/api/entertainment/youtube') return bad('YouTube is off in this demo. Upload photos or a video instead.');
    if (p === '/api/entertainment/media/delete') { S.fun.media = S.fun.media.filter((x) => x.id !== body.id); return [200, S.fun]; }
    if (p === '/api/entertainment/upload') { if (!/^(image|video)\//.test(body.type)) return bad('please choose a photo or a video'); S.fun.media.push({ id: `u${Date.now()}${S.fun.media.length}`, type: body.type.split('/')[0], name: body.name, url: body.url }); return [200, S.fun]; }
    if (p === '/api/logos/upload') { if (!/^image\//.test(body.type)) return bad('please choose a logo image'); if (body.logo_type === 'header') S.logos.header = body.url; else if (SV.includes(body.service)) S.logos.services[body.service] = body.url; else return bad('invalid logo type'); return [200, S.logos]; }
    if (p === '/api/logos/reset') { S.logos = defaults(); return [200, S.logos]; }
  } catch (e) { return bad(e.message); }
  return bad('not found', 404);
}

const $ = (s) => document.querySelector(s);
const main = $('main'); const desk = $('#staff'); const dash = $('#staff iframe'); const tv = $('#tv'); const screen = $('#tv iframe'); const voice = $('#voice');
let quiet = false;
function fit() { const k = Math.min(tv.clientWidth / 1920, tv.clientHeight / 1080); screen.style.transform = `scale(${k}) translate(-50%,-50%)`;
  const w = desk.clientWidth; const want = innerWidth <= 760 ? 0 : main.classList.contains('both') ? 900 : 1600; const q = w < want ? w / want : 1;
  Object.assign(dash.style, { width: `${w / q}px`, height: `${desk.clientHeight / q}px`, transform: `scale(${q})` });
}
function view(v) {
  if (innerWidth <= 760 && v === 'both') v = 'staff';
  main.classList.toggle('both', v === 'both');
  ['staff', 'tv'].forEach((id) => $(`#${id}`).classList.toggle('on', v === id || v === 'both'));
  document.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
  fit();
  dash.contentWindow.postMessage({ abc: 1, both: v === 'both' }, '*');
}
document.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => view(b.dataset.v); });
voice.onclick = () => { quiet = !quiet; voice.textContent = quiet ? 'Voice off' : 'Voice on'; voice.setAttribute('aria-pressed', !quiet); if (quiet) speechSynthesis?.cancel(); };
$('#big').onclick = () => view('tv');
new ResizeObserver(fit).observe(main);
const tell = () => { const s = state(); document.querySelectorAll('iframe').forEach((f) => f.contentWindow.postMessage({ abc: 1, state: s }, '*')); };
function say(text, done) {
  if (quiet || !window.speechSynthesis) { setTimeout(done, 300); return; }
  const u = new SpeechSynthesisUtterance(text.replace(/\b([A-Z]{1,2})-(\d+)/g, (_, a, b) => `${a.split('').join(' ')} ${b.split('').join(' ')}`));
  u.lang = 'en-US'; u.rate = 0.95;
  let ended = false; const end = () => { if (!ended) { ended = true; done(); } };
  u.onend = end; u.onerror = end; setTimeout(end, 12000);
  speechSynthesis.speak(u);
}
addEventListener('message', (e) => {
  const d = e.data;
  if (!d || !d.abc) return;
  if (d.say) { say(d.say, () => e.source.postMessage({ abc: 1, spoken: 1 }, '*')); return; }
  if (!d.m) return;
  e.source.postMessage({ abc: 1, id: d.id, r: handle(d.m, d.u, d.b, d.t) }, '*');
  if (d.m === 'POST') tell();
});
view('both');
dash.addEventListener('load', () => dash.contentWindow.postMessage({ abc: 1, both: main.classList.contains('both') }, '*'));

})();
