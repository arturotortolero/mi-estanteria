{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const FONT = { c: '500 1px Oswald', s: '600 1px Lora', g: '700 1px Archivo' };
const SHELVES = [['leer', 'Por leer'], ['leyendo', 'Leyendo'], ['leido', 'Leídos'], ['dejado', 'Abandonados']];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const big = matchMedia('(min-width:760px)');
let genre = '', open = null, ready = false, store = null;

// ---- estanterías y libros
$('#main').innerHTML = SHELVES.map(([k, t]) => `<section id="s-${k}"><h2>${t}<sup></sup></h2><div class="stage"><div class="board"></div><div class="scroll"><div class="row"></div></div></div><div class="hold"></div></section>`).join('');
const shelf = k => $('#s-' + k);
const ctx = document.createElement('canvas').getContext('2d');

// Los libros añadidos desde la app llevan own:true y su portada en b.img (data: o dirección de Open Library)
const OL = 'https://covers.openlibrary.org/';
const cover = b => b.img ? b.img : b.art ? `covers/${b.id}.jpg` : '';
function build(b) {
  const old = b.el, el = b.el = document.createElement('button');
  el.type = 'button';
  el.className = 'slot';
  el.setAttribute('aria-label', `${b.t}, ${b.a}`);
  el.setAttribute('aria-expanded', 'false');
  el.style.cssText = `--c:${b.c};--i:${b.i}`;
  el.innerHTML = `<span class="bk"><span class="f ba"></span><span class="f sp"><span>${esc(b.s)}</span><i>${esc(b.a.split(',')[0].split(' ').pop())}</i></span><span class="f cv"><b>${esc(b.t)}</b><span>${esc(b.a)}</span>${cover(b) ? `<img src="${esc(cover(b))}" alt="" decoding="async">` : ''}</span></span>`;
  const im = $('img', el); if (im) im.onerror = () => im.remove(); // sin conexión queda la portada dibujada
  el.onclick = () => toggle(open === b ? null : b);
  if (open === b) { el.classList.add('on'); el.setAttribute('aria-expanded', 'true'); }
  old?.replaceWith(el);
  fit(b);
}
function size() { LIBROS.forEach(fit); same(); SHELVES.forEach(([k]) => eye(shelf(k))); }
function fit(b) {
  const k = big.matches ? 1.3 : 1;
  {
    const h = Math.round((172 + (b.n * 37) % 29) * k), t = Math.round((17 + b.p * .029) * k), s = b.el.style;
    s.setProperty('--h', h + 'px'); s.setProperty('--t', t + 'px'); s.setProperty('--w', Math.round(h * b.r) + 'px');
    // el título ocupa lo que deja libre el autor
    const tt = $('.sp span', b.el), au = $('.sp i', b.el);
    ctx.font = '500 8.5px Archivo';
    let room = h - 30 - ctx.measureText(au.textContent).width;
    ctx.font = FONT[b.f].replace('1px', '100px');
    const unit = ctx.measureText(b.s).width / 100;
    au.hidden = room / unit < 9; if (au.hidden) room = h - 20;
    tt.style.font = FONT[b.f].replace('1px', Math.min(t * .56, 21 * k, room / unit).toFixed(1) + 'px');
  }
}
const seen = b => !genre || b.g === genre;
function place() {
  same();
  for (const [k] of SHELVES) {
    const s = shelf(k), row = $('.row', s), list = LIBROS.filter(b => b.st === k).sort((a, b) => b.at - a.at || a.n - b.n);
    list.forEach((b, i) => { if (row.children[i] !== b.el) row.insertBefore(b.el, row.children[i] || null); b.el.hidden = !seen(b); b.el.style.display = seen(b) ? '' : 'none'; });
    const n = list.filter(seen).length;
    if (k === 'dejado') s.hidden = !list.length; // solo aparece si hay alguno
    $('sup', s).textContent = n;
    $('.empty', s)?.remove();
    if (!n) $('.scroll', s).insertAdjacentHTML('beforebegin', `<p class="empty">${genre ? 'Nada de este género aquí.' : k === 'leyendo' ? 'Toca un libro y márcalo como «Leyendo» para ponerlo aquí.' : 'Estantería vacía.'}</p>`);
    eye(s);
  }
}
// Un único punto de fuga por balda: sigue al scroll o, si hay un libro abierto, a ese libro.
// Los libros más cercanos a él se pintan encima, para que ningún canto tape el lomo del vecino.
let moving = 0;
const same = () => SHELVES.forEach(([k]) => shelf(k).mids = null); // las posiciones guardadas ya no valen
function eye(s) {
  const c = $('.scroll', s), row = $('.row', s), w = c.clientWidth, at = c.scrollLeft + w / 2;
  const mids = s.mids ||= [...row.children].map(e => [e, e.offsetLeft + e.offsetWidth / 2]);
  const x = open && row.contains(open.el) ? mids.find(m => m[0] === open.el)?.[1] ?? at : at;
  row.style.perspectiveOrigin = `${x}px 35%`;
  s.x = x;
  if (!moving) stack(s);
  for (const [e, mid] of mids) { const far = Math.abs(mid - at) > w * 1.5; if (!(far && moving)) e.classList.toggle('far', far); } // lo que queda lejos no se dibuja
}
// Orden de pintado según dónde se ve cada libro. A media animación (p < 1) usa la posición de ese instante,
// para que nadie salte por delante o por detrás de su vecino.
function stack(s, p = 1, shift = null) {
  const x = s.x + (shift ? shift.eye * (1 - p) : 0);
  s.mids.map(([e, mid]) => [e, e === open?.el && p > .08 ? -1 : Math.abs(mid + (shift?.at.get(e) || 0) * (1 - p) - x)])
    .sort((a, b) => a[1] - b[1]).forEach(([e], i) => { if (+e.style.zIndex !== 999 - i) e.style.zIndex = 999 - i; });
}
for (const [k] of SHELVES) $('.scroll', shelf(k)).addEventListener('scroll', () => eye(shelf(k)), { passive: true });
// Los libros se colocan de una vez en su sitio final y solo se anima la diferencia con transformaciones:
// así el navegador no rehace la página en cada fotograma. Si se interrumpe, sigue desde donde se ve.
const EASE = { duration: 650, easing: 'cubic-bezier(.4,.05,.15,1)' }; // lo mismo que --d y --e
function flow(change) {
  const look = () => SHELVES.map(([k]) => {
    const row = $('.row', shelf(k)), left = row.getBoundingClientRect().left;
    return { row, left, eye: left + parseFloat(getComputedStyle(row).perspectiveOrigin), at: new Map([...row.children].map(e => { const b = e.getBoundingClientRect(); return [e, b.left + b.width / 2]; })) };
  });
  const was = calm.matches ? [] : look();
  clearTimeout(moving); moving = setTimeout(() => { moving = 0; SHELVES.forEach(([k]) => eye(shelf(k))); }, EASE.duration + 50);
  change();
  for (const { row, at } of was) for (const e of [row, ...at.keys()]) { e.flow?.cancel(); e.flow = null; }
  same();
  if (open) { const c = open.el.closest('.scroll'); c.scrollLeft = open.el.offsetLeft + open.el.offsetWidth / 2 - c.clientWidth / 2; }
  for (const [k] of SHELVES) eye(shelf(k));
  if (!was.length) { clearTimeout(moving); moving = 0; return SHELVES.forEach(([k]) => eye(shelf(k))); }
  const near = x => x > -innerWidth * .5 && x < innerWidth * 1.5;
  const runs = look().map((now, i) => {
    const old = was[i], shift = { eye: old.eye - now.eye, at: new Map() }; let lead = null;
    if (Math.abs(old.eye - now.eye) > 1) now.row.flow = now.row.animate({ perspectiveOrigin: [`${old.eye - now.left}px 35%`, `${now.eye - now.left}px 35%`] }, EASE);
    for (const [e, x] of now.at) { const x0 = old.at.get(e), d = x0 - x; if (Math.abs(d) > .5 && (near(x) || near(x0))) { shift.at.set(e, d); lead = e.flow = e.animate({ transform: [`translateX(${d}px)`, 'none'] }, EASE); } }
    return [shelf(SHELVES[i][0]), shift, lead];
  });
  const me = moving, tick = () => {
    if (me !== moving) return;
    for (const [s, shift, lead] of runs) if (s.mids) stack(s, lead?.effect.getComputedTiming().progress ?? 1, shift);
    requestAnimationFrame(tick);
  };
  tick();
}

// ---- ficha
function toggle(b) {
  flush(); dating = null;
  flow(() => {
    if (open) { open.el.classList.remove('on'); open.el.setAttribute('aria-expanded', 'false'); }
    open = b;
    if (b) { b.el.classList.add('on'); b.el.setAttribute('aria-expanded', 'true'); }
  });
  $('.panel')?.remove();
  if (!b) return;
  const p = document.createElement('div');
  p.className = 'panel';
  p.innerHTML = `<hgroup><h3>${esc(b.t)}</h3><p>${esc(b.a)}</p><p>${esc(b.g)}</p></hgroup><button class="x" aria-label="Cerrar">×</button>
<div class="seg st">${SHELVES.map(([k, t]) => `<button data-k="${k}">${t.replace(/dos$/, 'do')}</button>`).join('')}</div>
<div class="syn"></div>
<div class="plan"></div>
<div class="dates"></div>
<div class="rate"><div class="stars" role="slider" tabindex="0" aria-label="Tu valoración" aria-valuemin="0" aria-valuemax="5">${['☆', '★'].map(x => `<div>${`<i>${x}</i>`.repeat(5)}</div>`).join('')}</div><output></output></div>
<textarea id="nota" aria-label="Notas" placeholder="Notas sobre el libro" maxlength="5000"></textarea>${b.own ? '<div class="own"><button data-o="edit">Editar</button><button data-o="del">Eliminar</button></div>' : ''}`;
  $('.hold', shelf(b.st)).append(p);
  $('.x', p).onclick = () => { const e = b.el; toggle(null); e.focus({ preventScroll: true }); };
  p.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !ready) return;
    if (t.dataset.k && t.dataset.k !== b.st) { flush(); move(b, t.dataset.k); b.at = Date.now(); save(b); place(); habit(); toggle(b); shelf(b.st).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
    if (t.dataset.o === 'edit') { flush(); form(b); }
    if (t.dataset.o === 'del') { const o = t.parentNode; o.innerHTML = '<span>¿Eliminar este libro y sus notas?</span><button data-o="yes" class="bad">Sí, eliminar</button><button data-o="no">Cancelar</button>'; $('[data-o=no]', o).focus(); }
    if (t.dataset.o === 'no') toggle(b);
    if (t.dataset.o === 'yes') remove(b);
  });
  rating($('.stars', p), b);
  $('textarea', p).oninput = e => { b.note = e.target.value; clearTimeout(timer); dirty = b; timer = setTimeout(flush, 800); };
  paint();
}
function paint() {
  const p = $('.panel'); if (!p) return;
  p.querySelectorAll('.st button').forEach(e => { e.setAttribute('aria-pressed', e.dataset.k === open.st); e.disabled = !ready; });
  stars(open.r5); dates(); synUI(); planUI();
  const t = $('textarea', p); t.disabled = !ready;
  if (document.activeElement !== t) t.value = open.note;
}

// ---- valoración: se toca o se arrastra, de media en media estrella
const num5 = n => n.toLocaleString('es');
function stars(n) {
  const e = $('.panel .stars'); if (!e) return;
  e.lastChild.style.width = n * 20 + '%'; e.setAttribute('aria-valuenow', n); e.setAttribute('aria-valuetext', n ? `${num5(n)} de 5` : 'Sin valorar');
  $('.rate output').textContent = n ? num5(n) : '';
}
function rating(e, b) {
  let from = null, now = 0, moved = false;
  const at = ev => { const q = e.getBoundingClientRect(); return Math.min(5, Math.max(0, Math.ceil((ev.clientX - q.left) / q.width * 10) / 2)); };
  const set = n => { if (n !== b.r5) { b.r5 = n; save(b); } stars(n); };
  e.onpointerdown = ev => { if (!ready || ev.button) return; from = ev.clientX; moved = false; e.setPointerCapture(ev.pointerId); stars(now = Math.max(.5, at(ev))); };
  e.onpointermove = ev => { if (from === null) return; if (Math.abs(ev.clientX - from) > 6) moved = true; if (moved) stars(now = at(ev)); };
  e.onpointerup = () => { if (from === null) return; from = null; set(!moved && now === b.r5 ? 0 : now); }; // tocar la misma nota la quita
  e.onpointercancel = () => { from = null; stars(b.r5); };
  e.onkeydown = ev => { const n = { ArrowRight: b.r5 + .5, ArrowUp: b.r5 + .5, ArrowLeft: b.r5 - .5, ArrowDown: b.r5 - .5, Home: 0, End: 5 }[ev.key]; if (n === undefined || !ready) return; ev.preventDefault(); set(Math.min(5, Math.max(0, n))); };
}

// ---- fechas: ini y end son las de la última lectura; past guarda las anteriores
function move(b, st) {
  const t = today(), was = b.st;
  if (st === was) return;
  const back = was === 'leer' && b.past.length && b.at && iso(new Date(b.at)) === t && st === 'leido'; // vuelve atrás el mismo día
  const justBegun = was === 'leyendo' && b.ini === t && !LOG[t]?.[b.id];
  if (back || justBegun && b.past.length && st !== 'dejado') { [b.ini, b.end] = b.past.at(-1); b.past = b.past.slice(0, -1); if (st === 'leer') close(); } // se tocó «Leyendo» sin querer
  else if (st === 'leido' || st === 'dejado') { if (was !== 'leido' && was !== 'dejado') b.end = t; }
  else if (was === 'leido' && b.end !== t) { close(); if (st === 'leyendo') b.ini = t; }
  else { b.end = ''; if (st === 'leyendo') b.ini ||= t; else if (b.ini === t) b.ini = ''; }
  b.st = st;
  function close() { b.past = [...b.past, [b.ini, b.end]]; b.ini = b.end = ''; }
}
const short = d => nice(d, { day: 'numeric', month: 'short', year: 'numeric' });
const period = ([a, z]) => a && z ? a === z ? short(z) : `${short(a)} – ${short(z)}` : z ? short(z) : a ? `desde el ${short(a)}` : 'sin fecha';
let dating = null;
function dates() {
  const box = $('.panel .dates'), b = open; if (!box || !b) return;
  if (dating !== b) dating = null;
  if (dating && $('form', box) && box.contains(document.activeElement)) return; // no pisar lo que se está escribiendo
  const done = b.st === 'leido' || b.st === 'dejado', word = b.st === 'dejado' ? 'Abandonado' : 'Terminado', off = ready ? '' : 'disabled';
  if (b.st === 'leer') { dating = null; box.innerHTML = b.past.length ? `<p>Ya leído: ${b.past.map(period).join(' · ')}</p>` : ''; return; }
  if (!dating) {
    const len = b.ini && b.end ? span(b.ini, b.end) + 1 : 0;
    const main = !done ? b.ini && `Empezado el ${short(b.ini)}` : b.end ? b.ini ? `${b.st === 'dejado' ? 'Abandonado' : 'Leído'}: ${period([b.ini, b.end])} · ${ds(len)}` : `${word} el ${short(b.end)}` : b.ini && `Empezado el ${short(b.ini)}`;
    box.innerHTML = `<p><span>${main || 'Sin fechas'}</span><button class="lk" ${off}>${main ? 'Cambiar fechas' : 'Añadir fechas'}</button></p>${b.past.length ? `<p>Antes: ${b.past.map(period).join(' · ')}</p>` : ''}`;
    $('button', box).onclick = () => { dating = b; dates(); };
    return;
  }
  let past = [...b.past];
  box.innerHTML = `<form class="pl two"><label>Empezado<input type="date" name="ini" max="${today()}" value="${b.ini}"></label>${done ? `<label>${word}<input type="date" name="end" max="${today()}" value="${b.end}"></label>` : ''}<div class="old"></div><p class="hint">Deja en blanco la que no recuerdes.</p><p class="err" role="alert"></p><div class="act"><button type="button" class="alt" data-x>Cancelar</button><button class="go">Guardar fechas</button></div></form>`;
  const f = $('form', box), old = () => { $('.old', f).innerHTML = past.map((p, i) => `<p><span>Antes: ${period(p)}</span><button type="button" class="lk" data-i="${i}">Quitar</button></p>`).join(''); };
  old();
  $('.old', f).onclick = e => { const i = e.target.dataset.i; if (i) { past.splice(i, 1); old(); } };
  const shut = () => { dating = null; document.activeElement.blur(); dates(); };
  $('[data-x]', f).onclick = shut;
  f.noValidate = true;
  f.onsubmit = e => {
    e.preventDefault(); const ini = f.elements.ini.value, end = done ? f.elements.end.value : '', t = today();
    const err = ini > t || end > t ? 'La fecha no puede ser posterior a hoy.' : ini && end && ini > end ? 'La fecha de inicio es posterior a la del final.' : '';
    if (err) { $('.err', f).textContent = err; return; }
    Object.assign(b, { ini, end, past }); flush(); save(b); shut();
  };
}

// ---- sinopsis: la escrita o encontrada para el libro o, si no, la de sinopsis.js
let seeking = null;
function synUI(msg = '') {
  const box = $('.panel .syn'), b = open; if (!box || !b) return;
  const s = b.sin || SINOPSIS[b.id];
  if (s) { box.innerHTML = '<p class="sin"></p>'; $('p', box).textContent = s; return; }
  const wait = seeking === b;
  box.innerHTML = `<button class="alt" ${ready && !wait ? '' : 'disabled'}>${wait ? 'Buscando sinopsis…' : 'Buscar sinopsis'}</button><p role="status">${esc(msg)}</p>`;
  $('button', box).onclick = async () => {
    seeking = b; synUI(); let out = 'Open Library no tiene sinopsis de este libro.';
    try {
      const t = plain(b.t), list = await ask(`${b.t} ${b.a}`, BASIC + ',editions,editions.title', AbortSignal.timeout?.(20000));
      const h = list.find(x => x.key && plain(x.t) === t) || list.find(x => x.key && (plain(x.t).startsWith(t) || t.startsWith(plain(x.t)))); // nunca la de otro libro
      const sin = h && (await work(h.key)).sin;
      if (sin && LIBROS.includes(b)) { b.sin = sin; save(b); }
    } catch { out = navigator.onLine ? 'Open Library no responde. Inténtalo de nuevo.' : 'No hay conexión.'; }
    seeking = null; if (open === b) synUI(out);
  };
}

// ---- guardado en este dispositivo
let timer = 0, dirty = null;
const say = t => $('#save').textContent = t;
const queue = {};
function flush() { clearTimeout(timer); if (dirty) { const b = dirty; dirty = null; save(b); } }
const META = ['t', 'a', 'g', 'p', 'r', 'c', 'i', 'f', 'img', 'n'];
const pack = b => ({ st: b.st, r5: b.r5, note: b.note, at: b.at, ini: b.ini, end: b.end, ...(b.past.length && { past: b.past }), ...(b.tot && { tot: b.tot, pg: b.pg, fin: b.fin }), ...(b.sin && { sin: b.sin }), ...(b.own && Object.fromEntries(META.map(k => [k, b[k]]))) });
function save(b) {
  const v = pack(b);
  queue[b.id] = (queue[b.id] || Promise.resolve()).then(() => store.put(b.id, v)).then(() => say(store.label), () => say('No se ha podido guardar el último cambio. Puede que no quede espacio en el dispositivo.'));
}
function apply(id, v) {
  let b = LIBROS.find(x => x.id === id); if (!v || b && dirty === b) return;
  if (!b && !v.t) return;
  if (!b) LIBROS.push(b = { id, own: true, ini: '', end: '', past: [] });
  if (b.own) {
    const m = { t: String(v.t), a: String(v.a || ''), g: String(v.g || 'Otros'), p: Math.min(1500, +v.p || 300), r: Math.min(1, Math.max(.45, +v.r || .65)), c: hex(v.c, '#444444'), i: hex(v.i, '#ffffff'), f: FONT[v.f] ? v.f : 's', img: /^data:image\//.test(v.img) || String(v.img).startsWith(OL) ? v.img : '', n: +v.n || 0 };
    const changed = !b.el || META.some(k => b[k] !== m[k]);
    Object.assign(b, m, { s: m.t });
    if (changed) build(b);
  }
  const was = b.st, when = +v.at ? iso(new Date(+v.at)) : '', day = x => DAY.test(x) ? x : '';
  if (SHELVES.some(s => s[0] === v.st)) b.st = v.st;
  if (v.end !== undefined) { b.ini = day(v.ini); b.end = day(v.end); b.past = (Array.isArray(v.past) ? v.past : []).filter(Array.isArray).map(p => [day(p[0]), day(p[1])]); }
  else if (!b.own && was !== b.st && when) { if (b.st === 'leido') b.end = when; else if (b.st === 'leyendo') b.ini = when; } // guardado antes de que hubiera fechas
  b.r5 = Math.min(5, Math.max(0, Math.round(v.r5 * 2) / 2 || 0)); b.note = String(v.note ?? ''); b.sin = String(v.sin ?? '').slice(0, 1500); b.at = +v.at || 0;
  b.tot = Math.max(0, +v.tot || 0); b.pg = Math.min(b.tot, Math.max(0, +v.pg || 0)); b.fin = DAY.test(v.fin) ? v.fin : '';
}
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
function start(s) { store = s; ready = true; say(s.label); $('#add').disabled = false; settle(); }
function settle() { const o = open; chips(); place(); habit(); if (o && !o.el.closest('section').contains($('.panel'))) toggle(o); else paint(); }
let all = {};
function connect() {
  try { all = JSON.parse(localStorage.estanteria || '{}'); } catch {}
  for (const id in all) apply(id, all[id]);
  for (const [d, v] of Object.entries(all._log?.days || {})) if (DAY.test(d) && v && typeof v === 'object') LOG[d] = Object.fromEntries(Object.entries(v).map(([k, n]) => [k, +n || 0]));
  const write = next => { localStorage.estanteria = JSON.stringify(next); all = next; };
  start({
    label: 'Tus cambios se guardan en este dispositivo.',
    put: async (id, v) => write({ ...all, [id]: v }),
    del: async id => { const { [id]: _, ...rest } = all; write(rest); }
  });
  navigator.storage?.persist?.().catch(() => {});
}

// ---- plan de lectura: cuántas páginas al día para acabar a tiempo
const DAY = /^\d{4}-\d\d-\d\d$/, LOG = {}; // LOG: fecha -> { idLibro: páginas }; «_» es un día marcado sin páginas
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const date = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const span = (a, b) => Math.round((date(b) - date(a)) / 864e5);
const nice = (s, o = { day: 'numeric', month: 'long' }) => date(s).toLocaleDateString('es', o);
const pgs = n => `${n} ${n === 1 ? 'página' : 'páginas'}`, ds = n => `${n} ${n === 1 ? 'día' : 'días'}`;
function saveLog() { queue._log = (queue._log || Promise.resolve()).then(() => store.put('_log', { days: LOG })).then(() => say(store.label), () => say('No se ha podido guardar el registro de lectura.')); habit(); }
function plan(b) {
  const done = LOG[today()]?.[b.id] || 0, left = b.tot - b.pg, days = b.fin ? span(today(), b.fin) + 1 : 0;
  // la meta de hoy se calcula con lo que faltaba al empezar el día, para que no baje mientras lees
  const goal = days > 0 ? Math.ceil((left + done) / days) : 0;
  return { done, left, days, goal, rest: Math.min(left, Math.max(0, goal - done)) };
}
let setup = false, setupFor = null;
function planUI() {
  const box = $('.panel .plan'), b = open; if (!box || !b) return;
  if (box.contains(document.activeElement) && document.activeElement.matches('input')) return;
  if (setupFor !== b) { setup = false; setupFor = b; }
  if (b.st === 'leido' || b.st === 'dejado') return box.replaceChildren();
  const off = ready ? '' : 'disabled';
  if (!setup && !(b.tot && b.st === 'leyendo')) { box.innerHTML = `<button class="alt" ${off}>Calcular cuánto leer al día</button>`; $('button', box).onclick = () => { setup = true; planUI(); }; return; }
  if (setup || !b.tot) {
    const d = b.fin ? Math.max(1, span(today(), b.fin) + 1) : 14;
    box.innerHTML = `<form class="pl"><label>Páginas<input name="tot" id="ptot" type="number" inputmode="numeric" min="1" max="9999" required value="${b.tot || b.p}"></label><label>Página actual<input name="pg" id="ppg" type="number" inputmode="numeric" min="0" max="9999" required value="${b.pg || 0}"></label><label>Días<input name="dias" id="pdias" type="number" inputmode="numeric" min="1" max="730" required value="${d}"></label>
${b.tot ? '' : '<p class="hint">El número de páginas es aproximado: compruébalo en tu ejemplar.</p>'}<p class="big" role="status"></p><div class="act"><button type="button" class="alt" data-x>Cancelar</button><button class="go">${b.st === 'leer' ? 'Empezar a leer' : 'Guardar plan'}</button></div></form>`;
    const f = $('form', box), num = k => Math.round(+f.elements[k].value);
    const calc = () => { const n = num('tot') - num('pg'), k = num('dias'); $('.big', f).textContent = n > 0 && k > 0 ? `${pgs(Math.ceil(n / k))} al día, hasta el ${nice(plus(today(), k - 1))}` : 'Revisa los números'; };
    f.oninput = calc; calc();
    $('[data-x]', f).onclick = () => { setup = false; planUI(); };
    f.onsubmit = e => {
      e.preventDefault();
      if (num('pg') >= num('tot')) return calc();
      flush(); document.activeElement.blur();
      b.tot = num('tot'); b.pg = num('pg'); b.fin = plus(today(), num('dias') - 1); setup = false;
      if (LOG[today()]?.[b.id] > b.pg) { LOG[today()][b.id] = b.pg; tidy(today()); saveLog(); }
      const moved = b.st !== 'leyendo'; if (moved) { move(b, 'leyendo'); b.at = Date.now(); }
      save(b); habit();
      if (moved) { place(); toggle(b); shelf('leyendo').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); } else planUI();
    };
    return;
  }
  const q = plan(b), end = q.left <= 0;
  const head = end ? '¡Terminado!' : q.days < 1 ? 'La fecha ya ha pasado' : q.rest ? `Hoy: ${pgs(q.rest)}${q.done ? ' más' : ''}` : 'Meta de hoy cumplida';
  const sub = end ? 'Márcalo como leído para guardar la fecha de hoy.' : q.days < 1 ? `Te quedan ${pgs(q.left)}. Cambia el plan para poner otra fecha.` : `${q.rest ? `Hasta la página ${b.pg + q.rest}. ` : ''}${pgs(q.goal)} al día para acabar el ${nice(b.fin)} (${q.days === 1 ? 'hoy' : `quedan ${ds(q.days)}`}).`;
  box.innerHTML = `<p class="big">${head}</p><p>${sub}</p><div class="bar" role="img" aria-label="Página ${b.pg} de ${b.tot}"><i style="width:${b.pg / b.tot * 100}%"></i></div>
<form class="pl log"><label>Voy por la página (de ${b.tot})<input name="pg" id="lpg" type="number" inputmode="numeric" min="0" max="${b.tot}" required placeholder="${b.pg}"></label><button class="go" ${off}>Anotar</button><button type="button" class="alt" data-x ${off}>Cambiar plan</button></form>`;
  const f = $('form', box);
  $('[data-x]', f).onclick = () => { setup = true; planUI(); };
  f.onsubmit = e => {
    e.preventDefault(); const n = Math.round(+f.elements.pg.value), d = today(); document.activeElement.blur();
    const read = Math.max(0, (LOG[d]?.[b.id] || 0) + n - b.pg);
    b.pg = n; (LOG[d] ||= {})[b.id] = read; tidy(d);
    flush(); save(b); saveLog(); planUI();
  };
}
function tidy(d) { for (const k in LOG[d]) if (!LOG[d][k]) delete LOG[d][k]; if (!Object.keys(LOG[d]).length) delete LOG[d]; }

// ---- hábito de lectura
$('#main').insertAdjacentHTML('beforeend', '<section id="habit"><h2>Hábito de lectura</h2><div class="hb"><div class="nums"></div><div class="cal"></div></div></section>');
$('#s-leyendo h2').insertAdjacentHTML('afterend', '<p class="due" hidden></p>');
let month = today().slice(0, 7), picked = '';
const count = d => Object.entries(LOG[d] || {}).reduce((n, [k, v]) => n + (k === '_' ? 0 : v), 0);
function streaks() {
  const t = today(); let now = 0, best = 0, run = 0, last = '';
  for (let d = LOG[t] ? t : plus(t, -1); LOG[d]; d = plus(d, -1)) now++;
  for (const d of Object.keys(LOG).sort()) { run = last && plus(last, 1) === d ? run + 1 : 1; best = Math.max(best, run); last = d; }
  return [now, best];
}
function habit() {
  const t = today(), due = LIBROS.filter(b => b.st === 'leyendo' && b.tot && b.fin).map(plan).filter(q => q.left > 0 && q.days > 0), rest = due.reduce((n, q) => n + q.rest, 0);
  const p = $('.due'); p.hidden = !due.length; p.textContent = rest ? `Hoy te tocan ${pgs(rest)}` : 'Meta de hoy cumplida';
  const [now, best] = streaks(), mon = plus(t, -((date(t).getDay() + 6) % 7));
  let week = 0; for (let d = mon; d <= t; d = plus(d, 1)) week += count(d);
  const mark = LOG[t]?._, n = count(t);
  $('#habit .nums').innerHTML = `<dl><div><dt>Racha</dt><dd>${ds(now)}</dd></div><div><dt>Mejor racha</dt><dd>${ds(best)}</dd></div><div><dt>Esta semana</dt><dd>${pgs(week)}</dd></div></dl>
<button class="${n || mark ? 'alt' : 'go'}" data-d="${t}" ${n || !ready ? 'disabled' : ''}>${n ? `Hoy: ${pgs(n)}` : mark ? 'Hoy leído. Quitar' : 'Hoy he leído'}</button>`;
  const first = month + '-01', pad = (date(first).getDay() + 6) % 7, len = new Date(+month.slice(0, 4), +month.slice(5), 0).getDate();
  const cells = Array.from({ length: len }, (_, i) => { const d = plus(first, i), c = count(d), l = !LOG[d] ? 0 : c >= 50 ? 3 : c >= 20 ? 2 : 1; return `<button data-d="${d}" class="l${l}${d === t ? ' t' : ''}" ${d > t || !ready ? 'disabled' : ''} aria-label="${nice(d)}: ${c ? pgs(c) : l ? 'leído' : 'sin lectura'}">${i + 1}</button>`; }).join('');
  const names = Object.entries(LOG[picked] || {}).filter(e => e[0] !== '_').map(([k, v]) => `${esc(LIBROS.find(b => b.id === k)?.t || 'Libro eliminado')}, ${pgs(v)}`).join(' · ');
  $('#habit .cal').innerHTML = `<div class="mo"><button data-m="-1" aria-label="Mes anterior">‹</button><b>${nice(first, { month: 'long', year: 'numeric' })}</b><button data-m="1" aria-label="Mes siguiente" ${month >= t.slice(0, 7) ? 'disabled' : ''}>›</button></div>
<div class="days">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<i></i>'.repeat(pad)}${cells}</div><p class="hint" role="status">${names ? `${nice(picked)}: ${names}` : 'Toca un día para marcar que leíste.'}</p>`;
}
$('#habit').onclick = e => {
  const t = e.target.closest('button'); if (!t || !ready) return;
  if (t.dataset.m) { const [y, m] = month.split('-'); month = iso(new Date(y, m - 1 + +t.dataset.m, 1)).slice(0, 7); picked = ''; habit(); return $(`#habit [data-m="${t.dataset.m}"]:enabled`)?.focus({ preventScroll: true }); }
  const d = t.dataset.d; picked = d;
  if (count(d)) habit(); else { (LOG[d] ||= {})._ = LOG[d]._ ? 0 : 1; tidy(d); saveLog(); }
  $(`#habit ${t.closest('.cal') ? '.cal' : '.nums'} [data-d="${d}"]:enabled`)?.focus({ preventScroll: true });
};
// si la app se queda abierta de un día para otro, se recalcula al volver
let shown = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== today()) { if (month === shown.slice(0, 7)) month = today().slice(0, 7); shown = today(); habit(); if (!setup) planUI(); } });

// ---- copia de seguridad
$('#export').onclick = async () => {
  flush(); await Promise.all(Object.values(queue));
  const name = `estanteria-${new Date().toLocaleDateString('sv')}.json`;
  const file = new File([JSON.stringify({ app: 'estanteria', v: 1, libros: all })], name, { type: 'application/json' });
  try {
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
$('#import').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  let d; try { d = JSON.parse(await file.text()); } catch {}
  if (d?.app !== 'estanteria' || !d.libros || typeof d.libros !== 'object' || Array.isArray(d.libros)) return say('Ese archivo no es una copia de tu estantería.');
  if (!confirm('Se sustituirán los datos de este dispositivo por los de la copia. ¿Continuar?')) return;
  dirty = null; clearTimeout(timer);
  try { localStorage.estanteria = JSON.stringify(d.libros); location.reload(); } catch { say('No hay espacio suficiente para importar la copia.'); }
};

// ---- añadir, editar y eliminar libros
const dlg = $('#dlg'), F = $('#form'), field = k => F.elements[k];
let draft = null, editing = null, busy = false;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = c => c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
function palette(d) { // colores más repetidos, agrupados
  const m = {};
  for (let i = 0; i < d.length; i += 4) { const k = [d[i] >> 5, d[i + 1] >> 5, d[i + 2] >> 5].join(), e = m[k] ||= [0, 0, 0, 0]; e[0]++; for (let j = 0; j < 3; j++) e[j + 1] += d[i + j]; }
  return Object.values(m).sort((a, b) => b[0] - a[0]).map(e => [e[1] / e[0], e[2] / e[0], e[3] / e[0]]);
}
// tinta: el color más vivo de la portada que se lea bien sobre el lomo
function inkFor(c, pal = []) {
  const base = rgb(c), ok = pal.filter(x => contrast(x, base) >= 4.5).sort((x, y) => Math.max(...y) - Math.min(...y) - Math.max(...x) + Math.min(...x));
  return ok[0] ? toHex(ok[0]) : lum(base) > .18 ? '#16110e' : '#ffffff';
}
async function readCover(src) { // archivo o dirección
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const im = new Image(); if (url === src) im.crossOrigin = 'anonymous'; im.src = url; await im.decode();
    const h = Math.min(480, im.naturalHeight), w = Math.round(h * im.naturalWidth / im.naturalHeight), cv = document.createElement('canvas');
    cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    const c = toHex(palette(g.getImageData(0, 0, Math.max(1, w * .14 | 0), h).data)[0]), pal = palette(g.getImageData(0, 0, w, h).data).slice(0, 24);
    return { img: url === src ? src : cv.toDataURL('image/jpeg', .85), r: Math.min(1, Math.max(.45, w / h)), c, i: inkFor(c, pal) };
  } finally { if (url !== src) URL.revokeObjectURL(url); }
}
const blank = () => ({ t: '', a: '', g: genre || genres()[0][0], p: '', st: 'leer', c: '#2f4a7d', i: '#ffffff', r: .65, f: 's', img: '' });

// ---- buscador (Open Library)
const Q = $('#q'), found = $('#found'), lang = $('#lang');
let hits = [], search = 0, asking = null;
try { lang.value = localStorage.idioma || ''; } catch {}
const GENRES = [['Terror', /horror|ghost stor|vampire/i], ['Fantasía', /fantas|magic|wizard|dragon/i], ['Ciencia ficción', /science.?fiction|dystop|space opera|time travel/i], ['Misterio', /myster|thriller|detective|suspense|crime|murder/i]];
function guess(sub = []) {
  if (!sub.length) return 'Novela';
  const best = GENRES.map(([g, re]) => [g, sub.filter(x => re.test(x)).length]).sort((a, b) => b[1] - a[1])[0];
  const fic = sub.some(x => /fiction|novel|ficci|roman|stories/i.test(x) && !/non-?fiction/i.test(x));
  return !fic ? 'No ficción' : best[1] ? best[0] : 'Novela';
}
const plain = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const mine = t => LIBROS.find(b => plain(b.t) === plain(t));
const note = t => $('#fstate').textContent = t;
// Open Library tarda varios segundos en dar el título y la portada de cada edición. Por eso se piden dos
// listas a la vez: la rápida se enseña en cuanto llega y la completa corrige sus títulos y portadas.
const memo = new Map(), BASIC = 'key,title,author_name,cover_i,first_publish_year,number_of_pages_median';
async function ask(q, fields, signal) {
  const u = new URLSearchParams({ q, limit: 20, fields }); if (lang.value) u.set('lang', lang.value);
  const get = async () => { const r = await fetch('https://openlibrary.org/search.json?' + u, { signal }); if (!r.ok) throw Error(r.status); return r; };
  const res = await get().catch(async e => { if (signal?.aborted || !navigator.onLine) throw e; await new Promise(f => setTimeout(f, 400)); return get(); }); // un corte suelto no debe parecer un fallo
  return ((await res.json()).docs || []).map(d => { const e = d.editions?.docs?.[0] || {}; return { key: WORK.test(d.key) ? d.key : '', t: String(e.title || d.title || '').slice(0, 200), a: (d.author_name || []).slice(0, 2).join(', ').slice(0, 150), y: +d.first_publish_year || '', p: +d.number_of_pages_median || '', k: Math.max(0, +(e.cover_i > 0 ? e.cover_i : d.cover_i) || 0) }; }).filter(h => h.t);
}
const pic = (k, s) => k ? `${OL}b/id/${k}-${s}.jpg` : '';
const row = h => { const m = mine(h.t); return `<span class="th">${h.k ? `<img src="${pic(h.k, 'M')}" alt="">` : ''}</span><span><b>${esc(h.t)}</b><span>${esc([h.a, h.y].filter(Boolean).join(' · '))}</span>${m ? `<em>Ya está en «${SHELVES.find(s => s[0] === m.st)[1]}»</em>` : ''}</span>`; };
const fill = (btn, h) => { btn.innerHTML = row(h); const im = $('img', btn); if (im) im.onerror = () => im.remove(); };
function show(list) {
  hits = list;
  found.innerHTML = hits.map((h, i) => `<li><button type="button" data-h="${i}"></button></li>`).join('');
  found.querySelectorAll('button').forEach((e, i) => fill(e, hits[i]));
  if (hits.length) note('');
}
// Cambia lo que ha mejorado sin mover la lista, y también el libro que ya se esté añadiendo.
function refine(list) {
  hits.forEach((h, i) => {
    const x = h.key && list.find(l => l.key === h.key); if (!x || x.t === h.t && x.k === h.k) return;
    const old = { ...h }; Object.assign(h, { t: x.t, k: x.k });
    fill(found.children[i].firstChild, h);
    if (draft?.hit !== h) return;
    if (field('ft').value === old.t) field('ft').value = h.t;
    if (h.k !== old.k && draft.img === pic(old.k, 'L')) { draft.img = pic(h.k, 'L'); tint(draft); }
    preview();
  });
}
function lookup() {
  clearTimeout(search); asking?.abort(); asking = null;
  const text = Q.value.trim();
  if (text.length < 3) { show([]); return note(''); }
  const isbn = text.replace(/[\s-]/g, ''), q = /^(97[89])?\d{9}[\dXx]$/.test(isbn) ? 'isbn:' + isbn : text, id = lang.value + '|' + plain(q);
  if (memo.has(id)) { show(memo.get(id)); return note(''); }
  note('Buscando…'); // mientras tanto sigue a la vista la lista anterior
  search = setTimeout(async () => {
    const me = asking = new AbortController(), late = setTimeout(() => me.abort('late'), 20000);
    let shown = false;
    const quick = ask(q, BASIC, me.signal).then(l => { if (me === asking && !shown && l.length) { shown = true; show(l); } return l; });
    const full = ask(q, BASIC + ',editions,editions.title,editions.cover_i', me.signal).then(l => { if (me === asking) { if (shown) refine(l); else if (l.length) { shown = true; show(l); } } return l; });
    const [a, b] = await Promise.allSettled([quick, full]);
    clearTimeout(late);
    if (me !== asking) return;
    if (shown) { if (b.value) { memo.set(id, hits); if (memo.size > 30) memo.delete(memo.keys().next().value); } return; }
    show([]);
    note(a.value || b.value ? 'Sin resultados. Prueba con menos palabras o añádelo a mano.' : navigator.onLine ? 'Open Library no responde. Inténtalo de nuevo o añádelo a mano.' : 'No hay conexión. Puedes añadirlo a mano.');
  }, 300);
}
// ficha de la obra: sinopsis (a menudo en inglés) y temas, que deciden el género
const WORK = /^\/works\/OL\d+W$/;
async function work(key) {
  const get = async () => { const r = await fetch(`https://openlibrary.org${key}.json`, { signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw Error(r.status); return r.json(); };
  const d = await get().catch(get);
  return { sin: brief(d.description?.value ?? d.description), g: Array.isArray(d.subjects) ? guess(d.subjects) : '' };
}
function brief(x) {
  let s = typeof x === 'string' ? x : '';
  s = s.replace(/\r/g, '').split(/\n\s*(?:-{3,}|\*{3,}|_{3,})|\(?\[source\]|\(source:/i)[0].replace(/^\s*\[\d+\]:.*$/gm, '').replace(/\[([^\]]+)\](?:\([^)]*\)|\[\d+\])/g, '$1').replace(/[*_]{2,}/g, '').replace(/\s+/g, ' ').trim();
  if (s.length <= 450) return s;
  const cut = s.slice(0, 450), end = Math.max(...['. ', '! ', '? ', '." ', '.” '].map(e => cut.lastIndexOf(e) < 0 ? -1 : cut.lastIndexOf(e) + e.length - 1));
  return end > 150 ? cut.slice(0, end) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
}
const saved = d => d.id && LIBROS.find(b => b.id === d.id);
async function tint(d) { // colores y proporción a partir de la portada pequeña, que llega antes
  const src = d.img, c = d.c;
  try {
    const { r, c: c2, i } = await readCover(src.replace('-L.jpg', '-M.jpg')), x = { r, c: c2, i };
    if (d === draft) { if (d.img !== src || d.c !== c) return; Object.assign(d, x); field('fc').value = x.c; return preview(); }
    const b = saved(d); if (b && b.img === src && b.c === c) { Object.assign(b, x); build(b); place(); save(b); }
  } catch { /* se queda el color por defecto */ }
}
async function enrich(d) {
  try {
    const { sin, g } = await work(d.hit.key);
    if (d === draft) {
      if (sin && !field('fsin').value) field('fsin').value = sin;
      if (g && field('fg').value === d.g0) { if (![...field('fg').options].some(o => o.value === g)) field('fg').prepend(new Option(g, g)); field('fg').value = g; }
      return preview();
    }
    const b = saved(d); if (b && sin && !b.sin) { b.sin = sin; save(b); if (open === b) synUI(); }
  } catch { /* se puede escribir a mano o buscar luego desde la ficha */ }
}
Q.oninput = lookup;
lang.onchange = () => { try { localStorage.idioma = lang.value; } catch {} lookup(); };
$('#find').onsubmit = e => { e.preventDefault(); Q.blur(); };
found.onclick = e => {
  const h = hits[e.target.closest('button')?.dataset.h]; if (!h) return;
  const d = { ...blank(), t: h.t, a: h.a, g: 'Novela', g0: 'Novela', p: h.p, img: pic(h.k, 'L'), hit: h };
  d.c = ['#2f4a7d', '#8c2f39', '#2d5d50', '#5b3a6e', '#a65a1f'][h.t.length % 5];
  form(null, d);
  if (d.img) tint(d);
  if (h.key) enrich(d);
};
// abre las conexiones mientras se escribe, para no esperarlas al buscar
const warm = () => { for (const [h, cors] of [['https://openlibrary.org', 1], [OL, 0], [OL, 1]]) { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; if (cors) l.crossOrigin = ''; document.head.append(l); setTimeout(() => l.remove(), 10000); } };
function showFind() { draft = editing = null; F.hidden = true; $('#find').hidden = false; dlg.setAttribute('aria-labelledby', 'qtitle'); if (!dlg.open) dlg.showModal(); Q.focus(); warm(); }
$('#byhand').onclick = () => form(null, { ...blank(), t: /^[\d\s-]+$/.test(Q.value) ? '' : Q.value.trim() });

function form(b, d) {
  editing = b || null;
  draft = d || { ...pack(b) };
  F.hidden = false; $('#find').hidden = true; dlg.setAttribute('aria-labelledby', 'ftitle');
  $('#cancel').textContent = b ? 'Cancelar' : 'Atrás';
  $('#ftitle').textContent = b ? 'Editar libro' : 'Añadir libro';
  field('fg').innerHTML = [...new Set([...genres().map(g => g[0]), draft.g])].map(g => `<option>${esc(g)}</option>`).join('') + '<option value="+">Nuevo género…</option>';
  for (const k of ['t', 'a', 'g', 'p', 'st', 'c', 'sin']) field('f' + k).value = draft[k] ?? '';
  field('fnew').value = draft.gnew || ''; if (draft.gnew !== undefined) field('fg').value = '+';
  field('fimg').value = ''; $('#ferr').textContent = '';
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0; preview();
}
function preview() {
  const nuevo = field('fg').value === '+';
  $('#newg').hidden = !nuevo; field('fnew').required = nuevo;
  Object.assign(draft, { t: field('ft').value, a: field('fa').value, g: nuevo ? field('fnew').value : field('fg').value, p: field('fp').value, st: field('fst').value, sin: field('fsin').value, gnew: nuevo ? field('fnew').value : undefined });
  const v = { ...draft, t: draft.t || 'Título', a: draft.a || 'Autor', p: +draft.p || 300, n: draft.n || 7, id: '' };
  v.s = v.t; build(v); v.el.classList.add('on'); v.el.tabIndex = -1; v.el.onclick = null; v.el.setAttribute('aria-hidden', 'true');
  $('#pv').replaceChildren(v.el);
  $('#piclabel').textContent = draft.img ? 'Cambiar portada' : 'Elegir foto de portada';
  $('#nopic').hidden = !draft.img;
  const same = LIBROS.find(b => b !== editing && plain(b.t) === plain(draft.t));
  $('#dup').textContent = same ? `Ya tienes un libro con este título en «${SHELVES.find(s => s[0] === same.st)[1]}».` : '';
}
F.addEventListener('input', async e => {
  const t = e.target;
  if (t.name === 'fimg') {
    const file = t.files[0], d = draft; if (!file) return;
    $('#ferr').textContent = '';
    try { const x = await readCover(file); if (d !== draft) return; Object.assign(draft, x); field('fc').value = x.c; }
    catch { $('#ferr').textContent = 'No se ha podido leer esa imagen. Prueba con una en JPG o PNG.'; }
  }
  if (t.name === 'fc') { draft.c = t.value; draft.i = inkFor(t.value); }
  preview();
});
$('#nopic').onclick = () => { draft.img = ''; draft.r = .65; preview(); };
$('#shut').onclick = () => dlg.close();
$('#cancel').onclick = () => editing ? dlg.close() : showFind();
dlg.addEventListener('cancel', e => busy && e.preventDefault());
dlg.addEventListener('close', () => { draft = null; $('#pv').replaceChildren(); Q.value = ''; lookup(); });
$('#add').onclick = () => { if (ready) { flush(); showFind(); } };
F.onsubmit = async e => {
  e.preventDefault(); if (busy) return; preview();
  const clean = k => draft[k].trim(), t = clean('t'), g = clean('g');
  if (!t || !g) { $('#ferr').textContent = !t ? 'Escribe el título.' : 'Escribe el nombre del género.'; return; }
  busy = true; $('#ok').disabled = $('#cancel').disabled = true; $('#ok').textContent = 'Guardando…'; $('#ferr').textContent = '';
  const b = editing, id = b?.id || 'mio-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), moved = !b || b.st !== draft.st;
  try {
    const v = { ...(b && pack(b)), st: draft.st, r5: b?.r5 || 0, note: b?.note || '', at: moved ? Date.now() : b.at, t, a: clean('a'), g, p: Math.max(1, Math.min(1500, +draft.p || 300)), r: draft.r, c: draft.c, i: draft.i, f: draft.f, img: draft.img, sin: clean('sin'), n: draft.n || 1 + Math.random() * 999 | 0 }, d = draft;
    if (b) { const x = { id, at: b.at, st: b.st, ini: b.ini, end: b.end, past: b.past }; move(x, v.st); Object.assign(v, { ini: x.ini, end: x.end, past: x.past }); }
    else { v.ini = v.st === 'leyendo' ? today() : ''; v.end = ''; }
    if (b) await queue[id];
    await store.put(id, v);
    apply(id, v); d.id = id; say(store.label);
    dlg.close();
    if (genre && genre !== g) genre = '';
    const nb = LIBROS.find(x => x.id === id);
    chips(); place(); toggle(nb);
    shelf(nb.st).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  } catch {
    $('#ferr').textContent = 'No se ha podido guardar. Puede que no quede espacio en el dispositivo.';
  } finally { busy = false; $('#ok').disabled = $('#cancel').disabled = false; $('#ok').textContent = 'Guardar'; }
};
async function remove(b) {
  flush();
  try {
    await queue[b.id]; await store.del(b.id);
    if (open === b) toggle(null);
    b.el.remove(); const i = LIBROS.indexOf(b); if (i >= 0) LIBROS.splice(i, 1);
    chips(); place(); habit(); say('Libro eliminado.');
  } catch { say('No se ha podido eliminar. Vuelve a intentarlo.'); if (open === b) toggle(b); }
}
// ---- controles
const genres = () => [...new Set(LIBROS.map(b => b.g))].map(g => [g, LIBROS.filter(b => b.g === g).length]).sort((a, b) => b[1] - a[1]);
function chips() {
  const all = genres(); if (genre && !all.some(g => g[0] === genre)) genre = '';
  $('#chips').innerHTML = [['', LIBROS.length], ...all].map(([g, n]) => `<button data-g="${esc(g)}" aria-pressed="${g === genre}">${esc(g) || 'Todos'}<sup>${n}</sup></button>`).join('');
}
chips();
$('#chips').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  genre = t.dataset.g; press('#chips', t); if (open && !seen(open)) toggle(null);
  document.querySelectorAll('.scroll').forEach(s => s.scrollLeft = 0); place();
};
$('#view').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  press('#view', t); flow(() => $('#main').className = t.dataset.v); try { localStorage.vista = t.dataset.v; } catch {}
};
function press(s, t) { document.querySelectorAll(s + ' button').forEach(b => b.setAttribute('aria-pressed', b === t)); }
addEventListener('keydown', e => {
  if (e.target.matches('textarea') || $('#dlg').open) return;
  if (e.key === 'Escape' && open) { const o = open.el; toggle(null); o.focus(); }
  const d = { ArrowRight: 'nextElementSibling', ArrowLeft: 'previousElementSibling' }[e.key];
  if (d && e.target.matches('.slot')) { let n = e.target[d]; while (n && n.hidden) n = n[d]; if (n) { e.preventDefault(); n.focus(); } }
});
addEventListener('pagehide', flush);
big.addEventListener('change', () => { size(); place(); });
addEventListener('resize', () => { same(); SHELVES.forEach(([k]) => eye(shelf(k))); });
try { if (localStorage.vista) $('#view [data-v=covers]').click(); } catch {}
LIBROS.forEach(build); place(); document.fonts?.ready.then(size);
Promise.all(['500 12px Oswald', '600 12px Lora', '700 12px Archivo'].map(f => document.fonts.load(f))).then(size, () => {});
connect();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
