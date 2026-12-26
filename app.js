(() => {
'use strict';
const E = GSEngine, $ = id => document.getElementById(id), own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = ft => DB.names[ft] || DB.namesEN[ft] || ft, tr = s => DB.tr[s] || s;
const num = (n, d = 2) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: d });
const clamp = (v, a, b, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : def; };
const CAL = { 9: '9 mm', 10: '10 mm Auto', 12: 'Calibre 12', 22: '.22 LR', 25: '.25 ACP', 38: '.38 Special', 40: '.40 S&W', 44: '.44 Magnum', 45: '.45 ACP', 357: '.357 Magnum', 380: '.380 ACP', 556: '5,56 mm / .223', 652: '6,5 mm Carcano', 762: '7,62 NATO / .308', 792: '7,92 mm Mauser', 3006: '.30-06', 3030: '.30-30', 76225: '7,62×25 Tokarev', 76239: '7,62×39', 76254: '7,62×54R' };
const cal = c => CAL[c] || (c === '50' || c === '50AE' ? '.50 AE' : c === '41' ? '.41 Magnum' : c);
const PLACE = { retail: 'Armerías', retailMags: 'Armerías, expositor de cargadores', retailGuns: 'Armerías, expositor de rifles', police: 'Comisarías, SWAT y sus vehículos', policeAmmo: 'Comisarías, SWAT y sus vehículos', military: 'Bases y excedentes del ejército', militaryAmmo: 'Bases del ejército y sus vehículos', redneck: 'Casas rurales y taquillas de caza', criminal: 'Laboratorios de droga y escondites', tools: 'Tiendas de herramientas, garajes y talleres', mechanic: 'Talleres mecánicos', reloading: 'Armerías y taquillas de caza', ammo: 'Armerías', huntingAmmo: 'Armerías y taquillas de caza', surplus: 'Tiendas de excedentes militares', surplusAmmo: 'Tiendas de excedentes militares', pawn: 'Casas de empeño', books: 'Librerías' };
const RAR = { stocked: ['Muy frecuente', 5], common: ['Común', 4], uncommon: ['Poco común', 3], rare: ['Raro', 2], 'very rare': ['Muy raro', 1] };
const MODE = { Single: 'tiro a tiro', Burst: 'ráfaga', Auto: 'automático', Safe: 'seguro' };
const SKILL = [['aiming', 'Puntería', 'Acierto, alcance de mira, crítico y retroceso'], ['reloading', 'Recarga', 'Velocidad al recargar'], ['strength', 'Fuerza', 'Menos retroceso'], ['nimble', 'Destreza', 'Menos penalización al moverte'], ['handloading', 'Recarga de munición', 'Calidad de la munición que fabricas'], ['maint', 'Mantenimiento de armas', 'Limpieza mejor y más rápida']];
const TRAIT = [['marksman', 'Tirador experto'], ['eagle', 'Vista de águila'], ['shortSighted', 'Miope, sin gafas'], ['dextrous', 'Hábil'], ['thumbs', 'Dedos gordos'], ['outdoors', 'Amante de la naturaleza'], ['handloader', 'Recargador'], ['careless', 'Recargador descuidado']], LEARN = [['fast', 'Aprendiz rápido'], ['slow', 'Aprendiz lento']];
const LV = n => ['Nada', ...n];
const MOOD = [['panic', 'Pánico', LV(['Asustado', 'Muy asustado', 'Ataque de pánico', 'Pánico extremo'])], ['stress', 'Estrés', LV(['Ansioso', 'Agitado', 'Estresado', 'Manojo de nervios'])], ['tired', 'Sueño', LV(['Somnoliento', 'Cansado', 'Muy cansado', 'Ridículamente cansado'])], ['endurance', 'Esfuerzo', LV(['Moderado', 'Elevado', 'Excesivo', 'Agotado'])], ['drunk', 'Alcohol', LV(['Un poco achispado', 'Ebrio', 'Como una cuba', 'Totalmente borracho'])], ['heavy', 'Carga', LV(['Bastante pesada', 'Pesada', 'Muy pesada', 'Extremadamente pesada'])]];
const pct = v => Math.round(v * 100) + ' %';
const SIT = [['dist', 'Distancia al objetivo', 1, 40, 1, v => v + (v === 1 ? ' casilla' : ' casillas')], ['aimed', 'Tiempo apuntando', 0, 1, .05, v => v >= 1 ? 'apuntado del todo' : pct(v)], ['moving', 'Movimiento reciente', 0, 70, 5, v => v ? pct(v / 70) : 'quieto'], ['light', 'Luz', 0, 1, .05, v => v >= .75 ? 'suficiente' : pct(v)], ['wind', 'Viento', 0, 1, .05, pct], ['rain', 'Lluvia', 0, 1, .05, pct], ['fog', 'Niebla', 0, 1, .05, pct], ['pain', 'Dolor en los brazos', 0, 100, 5, v => String(v)]];
const SRV = [['mMoodle', 'Multiplicador de estado de ánimo para armas de fuego', 0, 5, .05, v => '×' + num(v)], ['mWeather', 'Multiplicador de clima para armas de fuego', 0, 5, .05, v => '×' + num(v)], ['mJam', 'Multiplicador de atascos de armas de fuego', 0, 10, .05, v => '×' + num(v)], ['mXp', 'Multiplicador de experiencia', .1, 20, .1, v => '×' + num(v)]];
const WEAR = [['fouling', 'Suciedad del mecanismo', 0, 3000, 50, v => v + ' disparos'], ['bore', 'Suciedad del cañón', 0, 2000, 50, v => v + ' disparos'], ['heat', 'Calor del cañón', 0, 1.5, .05, pct], ['bend', 'Cañón doblado', 0, 100, 1, v => v + ' %']];
const C0 = { aiming: 3, reloading: 2, strength: 5, nimble: 2, handloading: 0, maint: 0, dist: 8, aimed: 1, moving: 0, light: 1, wind: 0, rain: 0, fog: 0, pain: 0, outside: true, panic: 0, stress: 0, tired: 0, endurance: 0, drunk: 0, heavy: 0, mMoodle: 1, mWeather: 1, mJam: 1, mXp: 1, toughness: 2 };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('gs93.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('gs93.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };

/* ---------- builds ---------- */
const plat = g => DB.platforms[DB.guns[g].platform];
const defMag = (g, parts) => { if (E.isInternal(DB, g)) return null; const l = E.magazines(DB, g, parts), m = DB.items[g].MagazineType; return l.includes(m) ? m : l[0] || null; };
const defAmmo = (g, parts) => DB.calibers[E.caliberOf(DB, g, parts)]?.default || null;
function factory(g) { const p = { ...DB.guns[g].factory }; return { gun: g, parts: p, mag: defMag(g, p), ammo: defAmmo(g, p), cond: {}, tg: {}, be: {}, fouling: 0, bore: 0, heat: 0, bend: 0, magc: 1, unzeroed: false }; }
/* anything that comes from a link or from storage goes through here */
function clean(x) {
  if (!x || typeof x !== 'object' || !own(DB.guns, x.gun)) return null;
  const b = factory(x.gun), P = plat(x.gun); b.parts = {};
  for (const s of P.slots) { const f = own(x.parts, s.id) && x.parts[s.id]; if (typeof f === 'string' && own(DB.parts, f) && DB.parts[f].slot === s.id) b.parts[s.id] = f; }
  E.prune(DB, b.gun, b.parts);
  for (const k of ['cond', 'tg', 'be']) for (const s in b.parts) if (own(x[k], s)) b[k][s] = k === 'cond' ? clamp(x[k][s], 0, 100, 100) : k === 'be' ? !!x[k][s] : Object.fromEntries((DB.parts[b.parts[s]].toggles || []).map(t => [t.id, !!x[k][s]?.[t.id]]));
  for (const [k, , lo, hi] of WEAR) b[k] = clamp(x[k], lo, hi, 0);
  b.magc = clamp(x.magc, 0, 1, 1); b.unzeroed = !!x.unzeroed; b.mag = x.mag; b.ammo = x.ammo; fixFeed(b); return b;
}
function fixFeed(b) {
  const l = E.magazines(DB, b.gun, b.parts); if (E.isInternal(DB, b.gun)) b.mag = null; else if (!l.includes(b.mag)) b.mag = defMag(b.gun, b.parts);
  if (!own(DB.ammo, b.ammo) || DB.ammo[b.ammo].caliber !== E.caliberOf(DB, b.gun, b.parts)) b.ammo = defAmmo(b.gun, b.parts);
}
const calc = b => E.compute(DB, { gun: b.gun, parts: b.parts, ammo: b.ammo, magType: b.mag, magCond: b.magc, partCond: b.cond, fouling: b.fouling, bore: b.bore, heatShare: b.heat, bend: b.bend, unzeroed: b.unzeroed, toggles: b.tg, batteryEmpty: b.be });
const itm = b => DB.items[b.gun];
const hitAt = (b, r, o) => PZ.hit(r.stats, { ...ch, ...o }, r.lowLight).chance;

let ch = { ...C0 }; const sc = store.get('char') || {};
for (const k in C0) ch[k] = typeof C0[k] === 'boolean' ? (own(sc, k) ? !!sc[k] : C0[k]) : clamp(sc[k], 0, 100, C0[k]);
for (const [k] of [...TRAIT, ...LEARN]) ch[k] = !!sc[k];
for (const [k] of SKILL) ch[k] = Math.round(clamp(ch[k], 0, 10, C0[k]));
for (const [k] of MOOD) ch[k] = Math.round(clamp(ch[k], 0, 4, 0));
for (const [k, , lo, hi] of [...SIT, ...SRV]) ch[k] = clamp(ch[k], lo, hi, C0[k]);
ch.toughness = Math.round(clamp(ch.toughness, 1, 4, 2));

const fromHash = () => { try { const m = /^#b=([\w-]+)$/.exec(location.hash); return m && clean(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch { return null; } };
let B = fromHash() || clean(store.get('build')) || factory('ARGS.AR15A2');
let past = [], open = null, saves = (Array.isArray(store.get('saves')) ? store.get('saves') : []).map(s => ({ n: String(s?.n || '').slice(0, 60), b: clean(s?.b) })).filter(s => s.b);
const push = () => { past.push(JSON.stringify(B)); if (past.length > 60) past.shift(); };
let tt; const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 6000); };

/* ---------- pictures ---------- */
function geom(b, kind, w, h, maxZoom) {
  const v = DB.view[b.gun + '|' + kind], pad = 8, z = Math.min((w - pad) / (v[2] - v[0] + 1), (h - pad) / (v[3] - v[1] + 1), maxZoom);
  return { z, x: w / 2 - (v[0] + v[2]) / 2 * z, y: h / 2 - (v[1] + v[3]) / 2 * z };
}
function pic(b, kind, w, h, maxZoom, hot) {
  const { z, x, y } = geom(b, kind, w, h, maxZoom);
  return GSLayers.layers(DB, b.gun, b.parts, b.mag).filter(l => !own(DB.noImg, l.name)).map(l => `<img alt="" ${kind === 'F' ? 'loading="lazy" ' : ''}${l.slot === hot ? 'class="hot" ' : ''}src="img/capas/${encodeURIComponent(l.name)}.png" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(768 * z).toFixed(1)}px;height:${(192 * z).toFixed(1)}px">`).join('');
}
const icon = ft => { const i = DB.items[ft]?.Icon; return i && !own(DB.noIcon, ft) ? `<img class="ic" alt="" loading="lazy" src="img/iconos/${encodeURIComponent(i)}.png">` : '<span class="ic"></span>'; };

/* ---------- text for effects ---------- */
const EFF = { HitChance: ['precisión', 1], AimingTime: ['tiempo de apuntado', -1], RecoilDelay: ['retroceso', -1], MaxSightRange: ['alcance de mira', 1], MinSightRange: ['distancia mínima de mira', -1], CriticalChance: ['crítico', 1], MinDamage: ['daño mínimo', 1], MaxDamage: ['daño máximo', 1], SoundRadius: ['ruido', -1], ReloadTime: ['tiempo de recarga', -1], JamGunChance: ['encasquillamiento', -1], MaxRange: null, Weight: ['peso', -1], spread: ['dispersión', -1] };
function effects(from, to) { // difference between two computed guns, so the numbers are the final ones
  const o = [];
  for (const k of ['HitChance', 'MinDamage', 'MaxDamage', 'CriticalChance', 'MaxSightRange', 'MinSightRange', 'AimingTime', 'RecoilDelay', 'SoundRadius', 'ReloadTime', 'JamGunChance', 'Weight']) {
    const d = (to.stats[k] || 0) - (from.stats[k] || 0); if (Math.abs(d) < .004) continue;
    o.push(`<span class="${d * EFF[k][1] > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${num(Math.abs(d))} ${EFF[k][0]}</span>`);
  }
  if (to.capacity !== from.capacity && to.capacity && from.capacity) o.push(`<span class="${to.capacity > from.capacity ? 'up' : 'dn'}">${to.capacity} disparos</span>`);
  if (to.fireModes.modes.join() !== from.fireModes.modes.join()) o.push('modos: ' + to.fireModes.modes.map(m => MODE[m] || m).join(', '));
  if (to.lowLight !== from.lowLight) o.push(`<span class="${to.lowLight > from.lowLight ? 'up' : 'dn'}">${to.lowLight > from.lowLight ? 'mejor' : 'peor'} con poca luz</span>`);
  return o.join(', ');
}
const ammoName = ft => cal(DB.ammo[ft].caliber) + ' ' + tr(DB.ammo[ft].label);

/* ---------- configurator ---------- */
function setPart(slot, ft) {
  push(); const old = B.parts[slot], n = structuredClone(B); let msg = [];
  if (ft) n.parts[slot] = ft; else delete n.parts[slot];
  const swap = ft ? DB.parts[ft].swapOnInstall : old && DB.parts[old].swapOnRemove;
  if (swap && own(DB.guns, swap) && DB.guns[swap].platform === DB.guns[n.gun].platform) n.gun = swap;
  const gone = E.prune(DB, n.gun, n.parts);
  for (const s of [slot, ...plat(n.gun).slots.map(s => s.id).filter(i => !n.parts[i])]) for (const k of ['cond', 'tg', 'be']) delete n[k][s];
  const m = n.mag, a = n.ammo; fixFeed(n);
  if (gone.length) msg.push('También se ha quitado: ' + gone.map(nm).join(', ') + '.');
  if (m && n.mag && m !== n.mag) msg.push('Cargador cambiado a ' + nm(n.mag) + '.');
  if (a !== n.ammo && n.ammo) msg.push('Munición cambiada a ' + ammoName(n.ammo) + '.');
  B = n; if (msg.length) toast(msg.join(' ')); draw();
}
const withPart = (slot, ft) => { const n = structuredClone(B); if (ft) n.parts[slot] = ft; else delete n.parts[slot]; delete n.cond[slot]; delete n.tg[slot]; delete n.be[slot]; const g = ft && DB.parts[ft].swapOnInstall; if (g && own(DB.guns, g)) n.gun = g; E.prune(DB, n.gun, n.parts); fixFeed(n); return n; };
function optBtn(act, val, on, dis, ic, name, small) { return `<button class="opt" data-act="${act}" data-v="${esc(val)}" aria-pressed="${on}" ${dis ? 'disabled' : ''}>${ic}<span>${esc(name)}${(act === 'part' || act === 'mag') && val && have1(val) ? ' <em class="mine">La tienes</em>' : ''}<small>${small}</small></span></button>`; }
/* Slots with a picture hang around the gun; the rest go to a fixed row of extras. */
const EXTRA = [['Cargador', ['@mag']], ['Munición', ['@ammo']], ['Anillas de mira', ['rings']], ['Miras', ['sights']], ['Disparador', ['trigger']], ['Cerrojo', ['bcg', 'bolt']], ['Palanca de carga', ['charging']], ['Fiador automático', ['sear']], ['Cambio de calibre', ['caliber']], ['Funda de empuñadura', ['grip']], ['Retén del cargador', ['magrelease']]];
const seenCache = {};
function seenSlots(P) {
  return seenCache[P.id] ||= new Set(P.slots.filter(s => P.drawOrder.includes(s.id) && Object.values(DB.parts).some(d => { const v = d.preview; return d.slot === s.id && E.partFitsPlatform(DB, d, P.id) && v && (typeof v === 'string' || own(v, P.id)); })).map(s => s.id));
}
function anchor(id) { // where on the 768x192 picture this slot sits
  const at = parts => { const l = GSLayers.layers(DB, B.gun, parts, B.mag).find(x => x.slot === id), k = l && DB.box[l.name]; return k && [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2]; };
  if (B.parts[id]) { const p = at(B.parts); if (p) return p; }
  const c = Object.keys(DB.parts).filter(f => DB.parts[f].slot === id && E.partFitsPlatform(DB, DB.parts[f], plat(B.gun).id)).map(f => at({ ...B.parts, [id]: f })).filter(Boolean);
  return c.length ? [0, 1].map(i => c.reduce((s, p) => s + p[i], 0) / c.length) : null;
}
function square(id, label, ft, o = {}) {
  const tip = o.off || (ft ? nm(ft) : o.req ? 'Falta esta pieza' : 'Vacío');
  return `<button class="sq${ft ? ' full' : ''}${o.req && !ft ? ' miss' : ''}" ${o.off ? 'disabled' : `data-open="${id}" aria-expanded="${open === id}"`} aria-label="${esc(label)}: ${esc(tip)}" title="${esc(tip)}" style="${o.style || ''}">${ft ? icon(ft) : `<b aria-hidden="true">${o.off ? '–' : '+'}</b>`}<span>${esc(label)}</span></button>`;
}
let spot = null;
function drawBench() {
  const P = plat(B.gun), seen = seenSlots(P), st = $('stage'), g = $('gun'), W = st.clientWidth, SW = 92, SH = 92; if (!W) return;
  const vis = P.slots.filter(s => seen.has(s.id)).map(s => ({ s, a: anchor(s.id) })), row = Math.ceil(vis.length / 2), wide = W >= Math.max(620, row * (SW + 6));
  const gh = wide ? Math.min(330, W * .33) : Math.max(130, Math.min(260, W * .36)), top = wide && vis.length ? SH + 26 : 0;
  g.style.cssText = `width:${W}px;height:${gh}px;margin-top:${top}px`; const v = geom(B, 'A', W, gh, wide ? 2.6 : 2.2);
  for (const p of vis) p.p = p.a ? [v.x + p.a[0] * v.z, top + v.y + p.a[1] * v.z] : [W / 2, top + gh / 2];
  st.className = wide ? 'wide' : 'narrow'; st.style.height = wide ? top + gh + (vis.length ? 26 + SH : 0) + 'px' : '';
  spot = vis.find(p => p.s.id === open)?.p || null;
  let lines = '';
  if (wide) {
    const byY = [...vis].sort((a, b) => a.p[1] - b.p[1]), mid = top + gh / 2, lim = Math.max(row, Math.min(4, vis.length)); let n = byY.filter(p => p.p[1] < mid).length;
    n = Math.min(lim, Math.max(vis.length - lim, n));
    [byY.slice(0, n), byY.slice(n)].forEach((L, bottom) => {
      L.sort((a, b) => a.p[0] - b.p[0]); let x = 0;
      for (const p of L) { p.x = Math.max(x, p.p[0] - SW / 2); x = p.x + SW + 6; }
      x = W; for (let i = L.length - 1; i >= 0; i--) { L[i].x = Math.min(L[i].x, x - SW); x = L[i].x - 6; }
      for (const p of L) p.y = bottom ? top + gh + 26 : 0;
    });
  }
  for (const p of vis) {
    const on = p.s.id === open, [ax, ay] = p.p;
    if (wide) { const d = `M${p.x + SW / 2} ${p.y ? p.y : SH}L${ax} ${ay}`; lines += `<path d="${d}" stroke="#fff" stroke-width="4" opacity=".75"/><path d="${d}" stroke="${on ? '#d23c00' : '#141715'}" stroke-width="${on ? 2.5 : 1.5}"/>`; }
    if (wide || on) lines += `<circle cx="${ax}" cy="${ay}" r="${on ? 7 : 4.5}" fill="${on ? '#d23c00' : '#141715'}" stroke="#fff" stroke-width="2"/>`;
  }
  $('lines').innerHTML = lines;
  $('spots').innerHTML = vis.map(p => square(p.s.id, tr(p.s.label), B.parts[p.s.id], { req: p.s.required, style: wide ? `left:${p.x.toFixed(1)}px;top:${p.y}px` : '' })).join('');
  const inner = P.slots.filter(s => !seen.has(s.id)), used = new Set(), mags = E.magazines(DB, B.gun, B.parts);
  const X = EXTRA.map(([label, ids]) => {
    if (ids[0] === '@mag') return square('@mag', label, B.mag, mags.length ? {} : { off: 'Esta arma no usa cargador extraíble' });
    if (ids[0] === '@ammo') return square('@ammo', label, B.ammo);
    const s = inner.find(s => ids.includes(s.id)); if (s) { used.add(s.id); return square(s.id, label, B.parts[s.id], { req: s.required }); }
    return square('', label, null, { off: P.slots.some(s => ids.includes(s.id)) ? 'En esta arma se cambia en la foto' : 'Esta arma no lleva esta pieza' });
  });
  for (const s of inner) if (!used.has(s.id)) X.push(square(s.id, tr(s.label), B.parts[s.id], { req: s.required }));
  $('extras').innerHTML = X.join('');
  drawPic(W, gh, wide ? 2.6 : 2.2); place();
}
function drawPanel(r) {
  const P = plat(B.gun), mags = E.magazines(DB, B.gun, B.parts);
  if (open && (open === '@mag' ? !mags.length : open[0] !== '@' && !own(P.slotById, open))) open = null;
  $('slotp').hidden = !open; if (!open) { $('slotp').innerHTML = ''; return; }
  const base = calc(B), same = 'Sin cambios en las estadísticas'; let label, x = '';
  if (open === '@mag') { label = 'Cargador'; x = mags.map(m => optBtn('mag', m, m === B.mag, false, icon(m), nm(m), m === B.mag ? 'Puesto' : effects(base, calc({ ...B, mag: m })) || same)).join('') + range('magc', 'Estado del cargador', 0, 1, .05, B.magc, pct); }
  else if (open === '@ammo') { label = 'Munición, ' + cal(r.caliber); x = Object.keys(DB.ammo).filter(a => DB.ammo[a].caliber === r.caliber).map(a => optBtn('ammo', a, a === B.ammo, false, icon(a), tr(DB.ammo[a].label), a === B.ammo ? 'En uso' : effects(base, calc({ ...B, ammo: a })) || 'Mismas estadísticas')).join(''); }
  else {
    const s = P.slotById[open], ft = B.parts[s.id], hint = E.slotHint(DB, B.gun, B.parts, s.id); label = tr(s.label);
    const cs = E.candidates(DB, B.gun, B.parts, s.id).sort((a, b) => nm(a.fullType).localeCompare(nm(b.fullType), 'es')), ok = c => c.fullType === ft || (c.fits && !hint), yes = cs.filter(ok), no = cs.filter(c => !ok(c));
    if (hint) x += `<p>${esc(hint)}.</p>`;
    x = '<div class="none">' + optBtn('part', '', !ft, false, '<span class="ic"></span>', ft ? 'Vacío: quitar esta pieza' : 'Vacío', ft ? (s.required ? 'Dejará de disparar. ' : '') + (effects(base, calc(withPart(s.id, null))) || same) : 'Ahora no lleva nada') + '</div>' + x;
    x += yes.map(c => optBtn('part', c.fullType, c.fullType === ft, false, icon(c.fullType), nm(c.fullType), c.fullType === ft ? 'Montada' : effects(base, calc(withPart(s.id, c.fullType))) || same)).join('');
    if (!yes.length && !hint) x += '<p>Con lo que llevas montado no encaja ninguna. Abajo tienes el motivo de cada una.</p>';
    if (ft) {
      const d = DB.parts[ft]; x += range('cond:' + s.id, 'Estado de la pieza', 0, 100, 5, B.cond[s.id] ?? 100, v => v + ' %');
      for (const t of d.toggles || []) x += `<label class="chk"><input type="checkbox" data-tg="${s.id}|${esc(t.id)}" ${B.tg[s.id]?.[t.id] ? 'checked' : ''}>${esc(tr(t.label))} encendido</label>`;
      if (d.battery) x += `<label class="chk"><input type="checkbox" data-be="${s.id}" ${B.be[s.id] ? 'checked' : ''}>Pila agotada</label>`;
    }
    if (no.length) x += `<details class="more" ${yes.length ? '' : 'open'}><summary>Ver ${no.length} que no ${no.length === 1 ? 'encaja' : 'encajan'}</summary><div class="opts">${no.map(c => optBtn('part', c.fullType, false, true, icon(c.fullType), nm(c.fullType), esc(c.reason || hint))).join('')}</div></details>`;
  }
  $('slotp').innerHTML = `<div class="ph"><h2 id="slott">${esc(label)}</h2><button id="back">Cerrar</button></div><div class="opts">${x}</div>`;
}
/* Beside the clicked square, on the side that leaves the part itself in view. Phones get a sheet from CSS instead. */
function place() {
  const p = $('slotp'), q = open && document.querySelector(`.bench .sq[data-open="${CSS.escape(open)}"]`); if (!q) return;
  p.style.maxHeight = '';
  const bench = p.parentElement, o = bench.getBoundingClientRect(), r = q.getBoundingClientRect(), left = $('stage').getBoundingClientRect(), w = p.offsetWidth, up = r.top - left.top > 150, hgt = p.offsetHeight;
  const dot = spot && [left.left + spot[0], left.top + spot[1]], y0 = up ? r.bottom - hgt : r.top;
  const bad = x => (x < o.left + 8 || x + w > o.right - 8 ? 100 : 0) + (dot && dot[0] > x - 10 && dot[0] < x + w + 10 && dot[1] > y0 - 10 && dot[1] < y0 + hgt + 10 ? 10 : 0) + (x + w > left.right + 8 ? 1 : 0);
  const far = dot ? [dot[0] + 16, dot[0] - w - 16].filter(v => Math.max(v - r.right, r.left - v - w) > 0 && Math.max(v - r.right, r.left - v - w) < 150) : [];
  const x = [r.right + 8, r.left - w - 8, ...far].sort((a, b) => bad(a) - bad(b))[0];
  if (bad(x) % 100 >= 10) p.style.maxHeight = Math.max(180, up ? r.bottom - dot[1] - 16 : dot[1] - r.top - 16) + 'px'; // no free side: stay short of the part
  p.style.left = Math.max(8, Math.min(o.width - w - 8, x - o.left)) + 'px'; p.style.top = up ? 'auto' : r.top - o.top + 'px'; p.style.bottom = up ? o.bottom - r.bottom + 'px' : 'auto';
}
function shut(focus) { const id = open; open = null; drawPanel(cR); drawBench(); if (focus) document.querySelector(`.bench .sq[data-open="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }
function openSlot(id) {
  if (open === id) return shut(true);
  open = id; drawPanel(cR); $('slotp').scrollTop = 0; drawBench();
  if (matchMedia('(max-width:760px)').matches) $('stage').scrollIntoView({ block: 'start' }); else $('slotp').scrollIntoView({ block: 'nearest' });
  document.querySelector(`.bench .sq[data-open="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}
function range(k, label, lo, hi, st, v, f) { const id = 'r-' + k.replace(/\W/g, '-'); return `<div class="row"><label for="${id}">${esc(label)}<output>${esc(f(v))}</output></label><input type="range" id="${id}" data-r="${esc(k)}" min="${lo}" max="${hi}" step="${st}" value="${v}"></div>`; }

function drawWear(r) {
  const optic = Object.keys(r.assembly).some(s => ['optic', 'hkoptic'].includes(DB.parts[r.assembly[s]].slot) || DB.parts[r.assembly[s]].provides?.optic);
  $('wear').innerHTML = WEAR.map(w => range('b:' + w[0], w[1], w[2], w[3], w[4], B[w[0]], w[5])).join('') +
    (optic ? `<label class="chk"><input type="checkbox" id="unz" ${B.unzeroed ? 'checked' : ''}>Mira sin calibrar (se corrige con ${DB.K.ZERO.shots} disparos a un blanco)</label>` : '');
}
const nf = (k, r) => k === 'JamGunChance' ? num(PZ.jam(r.stats, itm(B), r, ch)) + ' %' : k === 'cap' ? (r.capacity || '—') : num(r.stats[k]);
function drawStats(r, f) {
  const row = (n, a, b, d, good, u = '') => `<tr><td>${n}</td><td><b>${a}</b></td><td>${b}</td><td>${Math.abs(d) < .004 ? '' : `<span class="${d * good > 0 ? 'up' : 'dn'}">${d > 0 ? '▲ +' : '▼ −'}${num(Math.abs(d))}${u}</span>`}</td></tr>`;
  const S = (n, k, g) => row(n, num(r.stats[k]), num(f.stats[k]), r.stats[k] - f.stats[k], g);
  const jr = PZ.jam(r.stats, itm(B), r, ch), jf = PZ.jam(f.stats, itm(B), f, ch), rr = PZ.recoil(r.stats, ch), rf = PZ.recoil(f.stats, ch), sr = PZ.sights(r.stats, ch), sf = PZ.sights(f.stats, ch);
  $('stats').innerHTML = '<thead><tr><th>Estadística</th><th>Ahora</th><th>Fábrica</th><th>Cambio</th></tr></thead><tbody>' +
    S('Precisión del arma', 'HitChance', 1) + S('Daño mínimo', 'MinDamage', 1) + S('Daño máximo', 'MaxDamage', 1) + S('Crítico del arma', 'CriticalChance', 1) +
    row('Mira, desde (casillas)', num(sr.min, 1), num(sf.min, 1), sr.min - sf.min, -1) + row('Mira, hasta (casillas)', num(sr.max, 1), num(sf.max, 1), sr.max - sf.max, 1) +
    S('Tiempo de apuntado', 'AimingTime', -1) + row('Retroceso con tu personaje', rr, rf, rr - rf, -1) + row('Encasquillamiento por disparo', num(jr) + ' %', num(jf) + ' %', jr - jf, -1) +
    S('Ruido (casillas)', 'SoundRadius', -1) + S('Tiempo de recarga', 'ReloadTime', -1) + row('Capacidad', r.capacity || '—', f.capacity || '—', (r.capacity || 0) - (f.capacity || 0), 1) + S('Peso sin munición ni cargador', 'Weight', -1) +
    `<tr><td>Velocidad de recarga</td><td><b>×${num(PZ.reloadSpeed(ch.reloading, ch.panic))}</b></td><td colspan="2">por tu nivel de Recarga</td></tr>` +
    `<tr><td>Modos de fuego</td><td colspan="3">${r.fireModes.modes.map(m => (MODE[m] || m) + (m === 'Burst' ? ' de ' + r.fireModes.burstSize : '')).join(', ')}</td></tr></tbody>`;
  $('rules').innerHTML = r.rules.length ? '<ul>' + r.rules.map(x => `<li>${esc(tr(x.label))}</li>`).join('') + '</ul>' : '';
}
function drawDmg(r) {
  const s = r.stats, pel = r.projectiles > 1, k = PZ.damageScale(pel) * E.falloffMult(DB, r.shotClass, ch.dist), cm = PZ.critMult(itm(B)), H = PZ.health(ch.toughness);
  const T = [['Cabeza', PZ.C.HEAD], ['Torso', 1], ['Brazo o pierna', PZ.C.LIMB]].map(([n, z]) => {
    const lo = Math.max(0, s.MinDamage) * k * z, hi = Math.max(0, s.MaxDamage) * k * z, a = Math.max(1, Math.ceil(H[0] / hi)), b = Math.max(1, Math.ceil(H[1] / lo));
    return `<tr><td>${n}</td><td><b>${num(lo)}–${num(hi)}</b></td><td>${num(lo * cm)}–${num(hi * cm)}</td>${pel ? '' : `<td>${a === b ? a : a + ' a ' + b}</td>`}</tr>`; }).join('');
  $('dmg').innerHTML = `<thead><tr><th>Dónde da</th><th>${pel ? 'Por perdigón' : 'Normal'}</th><th>Crítico</th>${pel ? '' : '<th>Impactos para matar</th>'}</tr></thead><tbody>${T}</tbody>`;
  const ap = E.armorPen(DB, r.shotClass, r.caliber, B.ammo);
  $('dmgnote').textContent = `A ${ch.dist} casillas, sin armadura y sin contar críticos. Un zombi tiene entre ${num(H[0], 1)} y ${num(H[1], 1)} de vida. ${pel ? `Cada cartucho lanza ${r.projectiles} perdigones. ` : ''}Si el zombi está de espaldas, ×1,5. Esta munición ignora el ${Math.round(ap * 100)} % de la armadura y puede atravesar hasta ${r.pierce} ${r.pierce === 1 ? 'objetivo' : 'objetivos'}.`;
}
function drawKeys(r, f) {
  const h = hitAt(B, r), pel = r.projectiles > 1, k = PZ.damageScale(pel) * E.falloffMult(DB, r.shotClass, ch.dist), hf = hitAt(B, f);
  $('keys').innerHTML = [[h + ' %', `de acierto a ${ch.dist} casillas, Puntería ${ch.aiming}` + (h === hf ? '' : ` (de fábrica, ${hf} %)`)], [PZ.crit(r.stats, itm(B), ch, r.lowLight) + ' %', 'de crítico'], [num(r.stats.MinDamage * k) + '–' + num(r.stats.MaxDamage * k), pel ? 'daño al torso por perdigón' : 'daño al torso'], [num(r.stats.SoundRadius), 'casillas de ruido'], [r.capacity || '—', r.capacity === 1 ? 'disparo' : 'disparos']].map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('');
  ['acierto', 'crítico', pel ? 'por perdigón' : 'daño', 'ruido', 'capacidad'].forEach((t, i) => { $('keys').children[i].dataset.s = t; });
}
let cR, cF;
/* hit chance by distance; the last line is drawn on top */
function lineChart(svg, L, say) {
  const W = svg.clientWidth; if (!W) return; const Hh = innerWidth <= 760 ? 280 : 420, l = 40, rgt = L[0].name ? 26 : 12, t = 10, b = 38, X = d => l + (d - 1) / 39 * (W - l - rgt), Y = p => t + (1 - p / 100) * (Hh - t - b);
  const path = f => { let s = ''; for (let d = 1; d <= 40; d += .5) s += (s ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(f(d)).toFixed(1); return s; };
  /* names at the line ends, pushed apart when they would touch */
  const ends = L.map(x => Y(x.f(40))); if (L[0].name && Math.abs(ends[0] - ends[1]) < 16) { const up = ends[0] < ends[1] ? 0 : 1, mid = Math.min((ends[0] + ends[1]) / 2, Hh - b - 8); ends[up] = mid - 8; ends[1 - up] = mid + 8; }
  svg.setAttribute('height', Hh); svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  svg.innerHTML = [0, 25, 50, 75, 100].map(p => `<path d="M${l} ${Y(p)}H${W - rgt}" stroke="var(--line)"/><text x="${l - 6}" y="${Y(p) + 4}" text-anchor="end">${p}</text>`).join('') +
    [1, 10, 20, 30, 40].map(d => `<text x="${X(d)}" y="${Hh - 20}" text-anchor="middle">${d}</text>`).join('') + `<text x="${(l + W) / 2}" y="${Hh - 3}" text-anchor="middle">Casillas hasta el objetivo (acierto en %)</text>` +
    L.map((x, i) => `<path d="${path(x.f)}" fill="none" stroke="${x.stroke}" stroke-width="${x.dash ? 2 : 2.5}" ${x.dash ? `stroke-dasharray="${x.dash}"` : ''} stroke-linejoin="round"/>` + (x.name ? `<text class="ln" x="${W - rgt + 8}" y="${ends[i] + 5}">${x.name}</text>` : '')).join('') +
    `<path class="xh" stroke="var(--ink)"/>` + L.map((x, i) => x.name || i === L.length - 1 ? `<circle data-i="${i}" r="5" fill="${x.stroke}" stroke="var(--bg)" stroke-width="2"/>` : '').join('');
  svg._show = d => { svg.querySelector('.xh').setAttribute('d', `M${X(d)} ${t}V${Hh - b}`); for (const c of svg.querySelectorAll('circle')) { c.setAttribute('cx', X(d)); c.setAttribute('cy', Y(L[+c.dataset.i].f(d))); } say(d); };
  svg._at = e => { const q = svg.getBoundingClientRect(); return Math.min(40, Math.max(1, Math.round(1 + (e.clientX - q.left - l) / (W - l - rgt) * 39))); };
  svg._show(ch.dist);
}
function drawChart() { if (cR) lineChart($('chart'), [{ f: d => hitAt(B, cF, { dist: d }), stroke: 'var(--soft)', dash: '6 5' }, { f: d => hitAt(B, cR, { dist: d }), stroke: 'var(--blaze)' }], tip); }
const tip = d => $('tip').textContent = `A ${d} ${d === 1 ? 'casilla' : 'casillas'}: ${hitAt(B, cR, { dist: d })} % con tu configuración, ${hitAt(B, cF, { dist: d })} % de fábrica.`;
function drawLevels(r) {
  const goal = +$('goal').value, v = []; for (let i = 0; i <= 10; i++) v.push(hitAt(B, r, { aiming: i })); const n = v.findIndex(x => x >= goal);
  $('need').innerHTML = n < 0 ? `Ni con Puntería 10 llegas al ${goal} % a ${ch.dist} casillas. Acércate o cambia la mira.` : n === 0 ? `A ${ch.dist} casillas lo consigues <b>desde Puntería 0</b>.` : `A ${ch.dist} casillas necesitas <b>Puntería ${n}</b>${n > ch.aiming ? `: te ${n - ch.aiming === 1 ? 'falta 1 nivel' : `faltan ${n - ch.aiming} niveles`}` : ' y ya la tienes'}.`;
  $('levels').innerHTML = v.map((x, i) => `<div class="lv${i === ch.aiming ? ' now' : ''}"><span>Nivel ${i}</span><i style="width:${x}%"></i><span>${x} %</span></div>`).join('');
}
const LOOT = {}; for (const l of DB.loot) (LOOT[l.item] ||= []).push(l);
function places(ft) {
  const m = new Map(); const src = own(DB.ammo, ft) ? [ft, ft.replace('.Ammo', '.Box'), ft.replace('.Ammo', '.Carton')] : [ft]; for (const l of src.flatMap(f => LOOT[f] || [])) { const p = PLACE[l.container] || l.container, r = RAR[l.rarity] || [l.rarity, 0]; if (!m.has(p) || m.get(p)[1] < r[1]) m.set(p, r); }
  const o = [...m].sort((a, b) => b[1][1] - a[1][1]).map(([p, r]) => `${p}: ${r[0].toLowerCase()}`);
  for (const k of ['hand', 'long']) if (own(DB.K.HomeGuns[k], ft)) o.push('Viviendas, como arma del dueño');
  if (src.some(f => own(DB.swap, f))) o.push('Donde el juego base pondría la suya: el mod la sustituye por esta');
  if (ft === 'GSSKS.SKSType56DM') o.push('Se consigue quitando el cargador fijo a la Norinco Type 56 SKS');
  if (ft.startsWith('Gunsmith.BookAmmoCrafting')) o.push('Donde el juego pone sus libros de Recarga');
  if (ft === 'GS527.CZ527_223') o.push('Retirada: el mod la convierte en la CZ 527 Carbine. Usa esa con el kit .223');
  return o;
}
const itemRow = (ft, head, tail = '') => { const p = places(ft); return `<div class="item">${icon(ft)}<div>${head || esc(own(DB.ammo, ft) ? ammoName(ft) : nm(ft))}<ul>${p.length ? (own(DB.ammo, ft) ? ['En cajas y cartones', ...p] : p).map(x => `<li>${esc(x)}</li>`).join('') : `<li>${DB.ammo[ft]?.crafted ? 'Se fabrica en la prensa de recarga' : 'No aparece suelto en las tablas de botín del mod'}</li>`}</ul>${tail}</div></div>`; };
function drawShop() { const f = DB.guns[B.gun].factory || {}, l = [B.gun, ...Object.keys(B.parts).filter(s => B.parts[s] !== f[s]).map(s => B.parts[s]), B.mag, B.ammo].filter(Boolean); $('shop').innerHTML = l.map(x => itemRow(x, '', gotBtn(x))).join(''); }

function calcDraw() {
  const r = cR = calc(B), f = cF = calc(factory(B.gun));
  drawKeys(r, f); drawChart(); drawLevels(r); drawDmg(r); drawStats(r, f);
  $('ready').textContent = r.missing.length ? 'No dispara. Falta: ' + r.missing.map(s => tr(s.label)).join(', ') : 'Lista para disparar';
  $('gsub').textContent = cal(r.caliber) + ', ' + r.fireModes.modes.filter(m => m !== 'Safe').map(m => MODE[m] || m).join(' y ');
  $('moreh').textContent = [...SIT.slice(1).map(s => s[0]), ...MOOD.map(m => m[0]), 'outside'].some(k => ch[k] !== C0[k]) ? 'con cambios' : '';
  $('wearh').textContent = WEAR.some(w => B[w[0]]) || B.unzeroed ? 'con cambios' : '';
  return r;
}
function drawPic(w, h, z) { const g = $('gun'), t = pic(B, 'A', w, h, z, open); if (g._h !== t) g.innerHTML = g._h = t; g.setAttribute('aria-label', nm(B.gun) + ' con las piezas elegidas'); }
function draw() {
  $('gname').textContent = nm(B.gun); const r = calcDraw(); drawPanel(r); drawBench(); drawWear(r); drawShop();
  $('undo').disabled = !past.length; store.set('build', B);
}

/* ---------- character ---------- */
const PRE = [['Novato', { aiming: 0, reloading: 0, strength: 5, nimble: 0, handloading: 0, maint: 0 }], ['Con práctica', { aiming: 4, reloading: 4, strength: 6, nimble: 3, handloading: 3, maint: 3 }], ['Veterano', { aiming: 8, reloading: 8, strength: 8, nimble: 6, handloading: 6, maint: 6 }]];
const stepper = (k, n, d) => `<div class="step"><span>${n}<small>${d}</small></span><button data-s="${k}|-1" aria-label="Bajar ${n}" ${ch[k] <= 0 ? 'disabled' : ''}>−</button><b>${ch[k]}</b><button data-s="${k}|1" aria-label="Subir ${n}" ${ch[k] >= 10 ? 'disabled' : ''}>+</button></div>`;
function drawChar() {
  $('presets').innerHTML = PRE.map((p, i) => `<button data-pre="${i}">${p[0]}</button>`).join('');
  const sm = { maint: () => `Un kit quita el ${Math.round((DB.K.CLEAN_SHARE.base + DB.K.CLEAN_SHARE.perLevel * ch.maint) * 100)} % de la suciedad, tiempo ×${num(DB.K.CLEAN_TIME.base - DB.K.CLEAN_TIME.perLevel * ch.maint)}`, handloading: () => `Fabricas calidad nv. ${grade()}`, reloading: () => `Recargas a velocidad ×${num(PZ.reloadSpeed(ch.reloading, ch.panic))}` };
  $('skills').innerHTML = SKILL.map(([k, n, d]) => stepper(k, n, sm[k] ? sm[k]() : d)).join('');
  $('traits').innerHTML = TRAIT.map(([k, n]) => `<label><input type="checkbox" data-c="${k}" ${ch[k] ? 'checked' : ''}>${n}</label>`).join('');
  $('aimstep').innerHTML = range('c:dist', SIT[0][1], SIT[0][2], SIT[0][3], SIT[0][4], ch.dist, SIT[0][5]) + stepper('aiming', 'Puntería', 'Tu nivel actual');
  $('sit').innerHTML = SIT.slice(1).map(s => range('c:' + s[0], s[1], s[2], s[3], s[4], ch[s[0]], s[5])).join('') + `<label class="chk"><input type="checkbox" data-c="outside" ${ch.outside ? 'checked' : ''}>Al aire libre (viento, lluvia y niebla)</label>`;
  $('mood').innerHTML = MOOD.map(([k, n, l]) => `<div class="sel"><label for="m-${k}">${n}</label><select id="m-${k}" data-m="${k}">${l.map((x, i) => `<option value="${i}" ${ch[k] === i ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('');
  $('srv').innerHTML = SRV.map(s => range('c:' + s[0], s[1], s[2], s[3], s[4], ch[s[0]], s[5])).join('') + `<div class="sel"><label for="tough">Resistencia de los zombis</label><select id="tough">${['Duro', 'Normal', 'Frágil', 'Aleatorio'].map((x, i) => `<option value="${i + 1}" ${ch.toughness === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`;
}
const grade = () => Math.min(DB.K.CRAFT_GRADES.length, Math.floor(ch.handloading / 3) + 1);
const charChanged = full => { store.set('char', ch); if (full) drawChar(); calcDraw(); };

/* ---------- other tabs ---------- */
const COL = [['name', 'Arma'], ['cal', 'Calibre'], ['hit', 'Acierto'], ['dmg', 'Daño al torso'], ['crit', 'Crítico'], ['rng', 'Mira hasta'], ['rec', 'Retroceso'], ['noise', 'Ruido'], ['cap', 'Capacidad'], ['kg', 'Peso']];
const TEXTCOL = ['name', 'cal'], LOW = ['rec', 'noise', 'kg'];
function drawCmp() {
  const q = $('cmpq').value.trim().toLowerCase(), k = $('cmpsort').value || 'hit';
  const L = [...saves.map((s, i) => ({ b: s.b, n: s.n, i })), ...Object.keys(DB.guns).map(g => ({ b: factory(g), n: nm(g), i: -1 }))].map(o => {
    const r = calc(o.b), pel = r.projectiles > 1, m = PZ.damageScale(pel) * E.falloffMult(DB, r.shotClass, ch.dist);
    return { ...o, pel, name: o.n, cal: cal(r.caliber), hit: hitAt(o.b, r), lo: r.stats.MinDamage * m, dmg: r.stats.MaxDamage * m, crit: PZ.crit(r.stats, DB.items[o.b.gun], ch, r.lowLight), rng: PZ.sights(r.stats, ch).max, rec: PZ.recoil(r.stats, ch), noise: r.stats.SoundRadius, cap: r.capacity || 0, kg: r.stats.Weight };
  }).filter(o => !q || (o.name + ' ' + o.cal).toLowerCase().includes(q)).sort((a, b) => TEXTCOL.includes(k) ? a[k].localeCompare(b[k], 'es') : LOW.includes(k) ? a[k] - b[k] : b[k] - a[k]);
  $('cmpnote').textContent = `De fábrica y limpias, a ${ch.dist} casillas con Puntería ${ch.aiming}. Tus armas guardadas también aparecen. En escopetas, el daño es por perdigón.`;
  $('cmp').innerHTML = `<thead><tr>${COL.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>` + L.map(o => '<tr>' + [`<button class="link" data-go="${o.i < 0 ? esc(o.b.gun) : '#' + o.i}">${esc(o.name)}</button>${o.i < 0 ? '' : ' (guardada)'}<span class="ab">${['a', 'b'].map(k => `<button data-dput="${k}|${o.i < 0 ? esc(o.b.gun) : '#' + o.i}" aria-label="Poner ${esc(o.name)} en ${SIDE[k]}">${SIDE[k]}</button>`).join('')}</span>`, esc(o.cal), o.hit + ' %', `${num(o.lo)}–${num(o.dmg)}${o.pel ? ' /perdigón' : ''}`, o.crit + ' %', num(o.rng, 1), o.rec, num(o.noise), o.cap || '—', num(o.kg)].map((c, i) => `<td data-l="${COL[i][1]}">${c}</td>`).join('') + '</tr>').join('') + '</tbody>';
}
function drawAmmo() {
  const c = $('cal').value, L = Object.keys(DB.ammo).filter(a => DB.ammo[a].caliber === c), h = ['Munición', 'Efecto', 'Atraviesa', 'Ignora armadura', 'Fallos'];
  const fx = a => { const o = [], s = a.stats || {}; for (const k in s) if (EFF[k] && s[k]) o.push(`<span class="${s[k] * EFF[k][1] > 0 ? 'up' : 'dn'}">${s[k] > 0 ? '+' : '−'}${num(Math.abs(s[k]))} ${EFF[k][0]}</span>`); for (const k in a.mult || {}) if (EFF[k]) o.push(`<span class="${(a.mult[k] - 1) * EFF[k][1] > 0 ? 'up' : 'dn'}">${EFF[k][0]} ×${num(a.mult[k])}</span>`); if (a.projectiles > 1) o.push(a.projectiles + ' perdigones'); return o.join(', ') || 'Estándar'; };
  $('ammo').innerHTML = `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>` + L.map(f => { const a = DB.ammo[f], sc = E.shotClass(DB, c, f, a.projectiles || 1); return '<tr>' + [esc(tr(a.label)), fx(a), a.pierce || 1, Math.round(E.armorPen(DB, sc, c, f) * 100) + ' %', a.crafted || a.jam || a.dud ? `+${num((a.jam || 0) * DB.K.JAM_SCALE)} % encasquillamiento, ${num((a.dud || 0) * 100)} % no dispara` : 'ninguno añadido'].map((x, i) => `<td data-l="${h[i]}">${x}</td>`).join('') + '</tr>'; }).join('') + '</tbody>';
  $('tofab').hidden = !recipe(c);
}

/* ---------- making ammo ---------- */
const recipe = c => own(DB.recipes, c) ? DB.recipes[c] : null, F = DB.fab;
const fab = { c: '', n: 200, poor: false, cast: false, mode: 'want' };
const GUNPOWDER = 'Base.GunPowder', uses = f => Math.floor(Math.fround(1 / Math.fround(F.use[f]))), pn = f => f === GUNPOWDER ? 'Pólvora improvisada' : nm(f);
const plural = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
/* one timed-action unit is 20 ms */
const secs = (press, n) => n * Math.floor(F.press[press] * (ch.handloader ? F.fast : 1) + .5) * .02;
const clock = s => s < 90 ? `${num(s, 0)} s` : s < 5400 ? `${num(s / 60, 0)} min` : `${num(s / 3600, 1)} h`;
/* what n rounds take; a careless loader burns a primer and a charge once in F.spoil tries */
function plan(c, n, poor, cast) {
  const R = recipe(c), tries = ch.careless ? Math.ceil(n * F.spoil / (F.spoil - 1)) : n, bullet = cast && R.castBullet ? R.castBullet : R.bullet;
  const box = (f, k) => ({ f, k, per: uses(f), boxes: Math.ceil(k / uses(f)) });
  return { R, tries, casing: { f: R.casing, k: n }, primer: box(R.primer, tries), powder: box(poor ? GUNPOWDER : R.powder[0], tries), bullet: box(bullet, n) };
}
const gradeWith = poor => poor && !ch.handloader ? Math.max(1, grade() - 1) : grade();
/* the game stores each level's cost ×1.5, and a skill without a starting bonus earns a quarter */
const lvXp = l => Math.trunc(F.xp[l] * 1.5), xpEach = () => F.xpRound * (ch.handloader ? 1.33 : .25) * (ch.fast ? 1.3 : 1) * (ch.slow ? .7 : 1) * ch.mXp;
function drawFab() {
  const c = fab.c, R = recipe(c); $('fcal').value = c; const have = fab.mode === 'have'; $('fab').hidden = !R || have; $('fno').hidden = !!R; $('have').hidden = !have; $('fq').hidden = have;
  $('fmode').innerHTML = [['want', 'Quiero fabricar…', 'Te digo qué materiales necesitas'], ['have', 'Tengo esto…', 'Te digo cuántos cartuchos te salen']].map(([k, a, b]) => `<button data-fm="${k}" aria-pressed="${k === fab.mode}"><b>${a}</b><small>${b}</small></button>`).join('');
  if (have) return drawHave(); if (!R) return;
  const cast = fab.cast && !!R.castBullet, P = plan(c, fab.n, fab.poor, cast), g = gradeWith(fab.poor), out = `Gunsmith.Ammo${c}_Craft${g}`;
  const card = (f, t, d) => `<li>${icon(f)}<b>${esc(t)}</b><small>${esc(d)}</small></li>`;
  $('chain').innerHTML = card(R.casing, 'Vaina', nm(R.casing)) + card(R.primer, 'Fulminante', nm(R.primer)) + card(P.powder.f, 'Pólvora', pn(P.powder.f)) + card(P.bullet.f, c === '12' ? 'Tacos y postas' : 'Bala', nm(P.bullet.f)) + card(out, 'Cartucho', `Calidad ${g} de ${DB.K.CRAFT_GRADES.length}`);
  $('fneedt').textContent = `Qué necesitas para ${plural(fab.n, 'cartucho', 'cartuchos')}`;
  $('fopts').innerHTML = `<label><input type="checkbox" data-f="poor" ${fab.poor ? 'checked' : ''}>Usar pólvora improvisada</label>` + (R.castBullet ? `<label><input type="checkbox" data-f="cast" ${cast ? 'checked' : ''}>Usar balas fundidas por mí</label>` : '');
  const li = (f, head, where) => `<div class="item">${icon(f)}<div><b>${esc(head)}</b><br>${esc(pn(f))}<ul>${(where || places(f)).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
  const bx = (b, one, many) => `${plural(b.boxes, one, many)} (gastas ${num(b.k)} de ${num(b.boxes * b.per)})`, S = 'Gunsmith.ReloadingPressSingle', Q = 'Gunsmith.ReloadingPressProgressive';
  const kg = P.casing.k * (DB.items[R.casing].Weight || 0) + [P.primer, P.powder, P.bullet].reduce((s, b) => s + b.boxes * (b.f === GUNPOWDER ? .5 : DB.items[b.f].Weight), 0);
  $('fneed').innerHTML = '<h3>Materiales</h3>' + li(R.casing, plural(P.casing.k, 'vaina', 'vainas'), ['Se recogen del suelo después de disparar', 'También salen al desmontar cartuchos con el extractor de balas']) + li(R.primer, bx(P.primer, 'caja', 'cajas')) +
    li(P.powder.f, bx(P.powder, 'bote', 'botes'), fab.poor ? ['Con alicates sacas una carga de cada cartucho que desmontes'] : 0) + li(P.bullet.f, bx(P.bullet, 'caja', 'cajas'), cast ? ['Las fundes tú: mira «Fundir tus propias balas» más abajo'] : 0) +
    `<p class="note" style="margin-top:12px">Todo junto pesa unos ${num(kg, 1)} kg con las cajas llenas.${ch.careless ? ` Cuenta con ${plural(P.tries - fab.n, 'intento fallido', 'intentos fallidos')} de media por ser descuidado.` : ''}</p>` +
    '<h3>Herramientas, no se gastan</h3>' + li(R.die, c === '12' ? 'Recargadora, en el inventario' : 'Matriz, en el inventario') + li(S, 'Una prensa, en el suelo a tu lado') + li(Q, 'O esta otra, más rápida');
  const GR = DB.K.CRAFT_GRADES, lo = i => i * 3, hi = i => i === GR.length - 1 ? 10 : i * 3 + 2, h = ['Nivel', 'Calidad', 'No dispara', 'Se encasquilla', 'Ensucia el arma', 'Acierto'];
  $('fgrade').innerHTML = stepper('handloading', 'Recarga de munición', 'Nivel de tu personaje') + `<p style="margin-top:12px">Fabricas <b>calidad ${g}</b>. ${fab.poor && g < grade() ? `Con pólvora buena sería ${grade()}.` : fab.poor && ch.handloader ? 'Por ser Recargador, la pólvora improvisada no te resta calidad.' : fab.poor ? 'La pólvora improvisada no te baja más, ya es la mínima.' : grade() < GR.length ? `La siguiente llega en el nivel ${lo(grade())}.` : 'Es la mejor posible.'}</p>
  <table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>` + GR.map((G, i) => `<tr${i === g - 1 ? ' class="now"' : ''}>` + [`${lo(i)} a ${hi(i)}`, i + 1, num(G.dud * 100) + ' %', G.jam ? `+${num(G.jam * DB.K.JAM_SCALE)} %` : 'como la de fábrica', DB.K.CRAFT_DIRT[i] > 1 ? `×${num(DB.K.CRAFT_DIRT[i])}` : 'lo normal', G.stats?.HitChance ? `+${G.stats.HitChance}` : 'igual'].map((x, k) => `<td data-l="${h[k]}">${x}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
  $('ftime').innerHTML = `<div class="checks" id="ftr">${TRAIT.filter(t => t[0] === 'handloader' || t[0] === 'careless').map(([k, n]) => `<label><input type="checkbox" data-c="${k}" ${ch[k] ? 'checked' : ''}>${n}${k === 'handloader' ? ', un 25 % más rápido' : ', estropea 1 de cada 20'}</label>`).join('')}</div>` + [S, Q].map(p => `<div class="item">${icon(p)}<div><b>${clock(secs(p, P.tries))}</b><br>${esc(nm(p))}<ul><li>${num(secs(p, 1), 1)} s por cartucho</li></ul></div></div>`).join('');
  const same = k => Object.values(DB.recipes).filter(r => r.caliber !== c && (k === 'powder' ? r.powder[0] === R.powder[0] : r[k] === R[k])).map(r => cal(r.caliber)).join(', ');
  $('fshare').innerHTML = [[c === '12' ? 'La recargadora' : 'La matriz', 'die'], ['Las balas', 'bullet'], ['Los fulminantes', 'primer'], ['La pólvora', 'powder']].map(([n, k]) => { const s = same(k), v = k === 'die' || k === 'powder' ? 'sirve' : 'sirven'; return `<p><b>${n}</b> ${s ? `también ${v} para ${esc(s)}.` : `solo ${v} para este calibre.`}</p>`; }).join('') + '<p class="note">La vaina siempre tiene que ser de su calibre.</p>';
  drawHow(R, P, g); drawCast(R, P); drawXp();
}
/* the steps, with the names and menu words the player will actually see for this calibre */
function drawHow(R, P, g) {
  const c = R.caliber, gauge = c === '12', b = f => `<b>${esc(pn(f))}</b>`, menu = [1, 10, 20, 50].includes(fab.n) ? `fabricar ${fab.n}` : `fabricar todas ${fab.n}`;
  const carry = [R.die, R.casing, R.primer, P.powder.f, P.bullet.f].map((f, i) => `<li>${icon(f)}<span>${b(f)}<small>${[gauge ? 'Hace de matriz. No se gasta' : 'La matriz. No se gasta', plural(P.casing.k, 'vaina', 'vainas'), plural(P.primer.boxes, 'caja', 'cajas'), plural(P.powder.boxes, 'bote', 'botes'), plural(P.bullet.boxes, 'caja', 'cajas')][i]}</small></span></li>`).join('');
  $('fhowt').textContent = 'Cómo se hace en el juego: ' + cal(c);
  $('fhow').innerHTML = (gauge ? '<p class="warn"><b>La recargadora MEC no sustituye a la prensa.</b> Lleva la MEC en el inventario y coloca además una prensa normal a tu lado. Sin la prensa, la opción «Recargar munición» no aparece.</p>' : '') +
    `<p>No hace falta ninguna revista ni receta. Puedes hacerlo desde el nivel 0.</p><ol class="how">
    <li><b>Coloca una prensa.</b> Clic derecho sobre ella, «Colocar ítem», y ponla en el suelo o en una mesa. Vale la ${b('Gunsmith.ReloadingPressSingle')} o la ${b('Gunsmith.ReloadingPressProgressive')}. Guardada en el inventario o en un armario no funciona.</li>
    <li><b>Lleva esto encima</b>, en el inventario o en la mochila:<ul class="carry">${carry}</ul></li>
    <li><b>Ponte junto a la prensa</b>, a una casilla como mucho y en la misma planta.</li>
    <li><b>Haz clic derecho en una vaina</b> de tu inventario, o en el suelo, y elige «Recargar munición».</li>
    <li><b>Elige «${esc(R.label)}: ${menu} (nivel ${grade()})».</b> ${[1, 10, 20, 50].includes(fab.n) ? '' : '«Todas» fabrica lo que den tus materiales. '}El nivel del menú es la calidad${g < grade() ? `, pero con pólvora improvisada te saldrá calidad ${g}` : ''}.</li>
    <li><b>No camines hasta que termine.</b> Si te mueves se para, pero conservas lo ya hecho.</li></ol>
    <p><b>Resultado:</b> ${gauge ? 'cartuchos de 9 postas. No se pueden fabricar de bala única ni de perdigón fino' : `munición recargada de ${esc(cal(c))}, calidad ${g}`}.</p>
    <h3>Si no te sale</h3><ul><li><b>No aparece «Recargar munición»:</b> no hay una prensa colocada a tu lado. Si otro mod agrupa las opciones, mira también en «Más».</li><li><b>Sale en gris:</b> te falta algo, y el propio texto dice qué: «${esc(R.label)}: necesita…».</li></ul>`;
}
function drawCast(R, P) {
  if (!R.castBullet) { const L = Object.values(DB.recipes).filter(r => r.castBullet).map(r => cal(r.caliber)); $('fcast').innerHTML = `<p>Para este calibre no se pueden fundir balas. Se puede para ${esc(L.join(', '))}.</p>`; return; }
  const C = F.cast[R.castBullet], per = uses(R.castBullet), boxes = Math.ceil(fab.n / per), lead = boxes * C.lead, pipes = Math.ceil(lead / F.melt);
  $('fcast').innerHTML = `<p>Para ${plural(fab.n, 'cartucho', 'cartuchos')} fundes <b>${plural(boxes, 'caja', 'cajas')} de ${per} balas</b>. Dan la misma calidad de cartucho que las compradas.</p><ol>
  <li><b>Haz lingotes.</b> ${plural(pipes, 'tubería de plomo da', 'tuberías de plomo dan')} ${pipes * F.melt} lingotes y necesitas ${lead}. También puedes encontrar los lingotes ya hechos.</li>
  <li><b>Funde las balas.</b> Cada caja gasta ${C.lead} lingotes.</li></ol>
  <h3>Qué hace falta</h3><ul><li>Herrería a nivel 3.</li><li>Una forja, vale la primitiva.</li><li>Un crisol cerámico y unas tenazas. No se gastan, aunque las tenazas se desgastan.</li><li>${plural(pipes + boxes, 'carga de carbón', 'cargas de carbón')}: una por cada fundición.</li><li>Un molde de lingotes, solo para el primer paso.</li></ul>` + itemRow(C.mould) + itemRow('Gunsmith.LeadIngot');
}
function drawXp() {
  const e = xpEach(), h = ['Subida', 'Cartuchos sin libro', 'Con el libro leído', 'Libro que toca']; let rows = '';
  for (let l = ch.handloading; l < 10; l++) { const v = Math.floor(l / 2); rows += '<tr>' + [`${l} → ${l + 1}`, num(Math.ceil(lvXp(l) / e)), num(Math.ceil(lvXp(l) / (e * F.book[v]))), esc(nm('Gunsmith.BookAmmoCrafting' + (v + 1))) + `, ×${F.book[v]}`].map((x, i) => `<td data-l="${h[i]}">${x}</td>`).join('') + '</tr>'; }
  $('fxp').innerHTML = `<div class="checks">${[...TRAIT.filter(t => t[0] === 'handloader'), ...LEARN].map(([k, n]) => `<label><input type="checkbox" data-c="${k}" ${ch[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>` + (rows ? `<p>Cada cartucho te da <b>${num(e)}</b> de experiencia${ch.mXp !== 1 ? `, con el multiplicador ×${num(ch.mXp)} de tu servidor` : ''}. Lee el libro <b>antes</b> de ponerte a fabricar.</p><table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>` : '<p>Ya tienes el nivel máximo.</p>') +
    `<p class="note" style="margin-top:12px">${ch.handloader ? '' : 'Sin el rasgo Recargador el juego solo cuenta una cuarta parte de la experiencia. '}Si tu servidor multiplica la experiencia, ponlo en la pestaña Servidor.</p>` + itemRow('Gunsmith.BookAmmoCrafting' + (Math.floor(Math.min(9, ch.handloading) / 2) + 1));
}
/* ---------- "this is what I have": one stock shared by every calibre ---------- */
const KIT = {}; /* item -> kind, for everything any recipe uses */
for (const R of Object.values(DB.recipes)) { KIT[R.casing] = 'casing'; KIT[R.primer] = 'primer'; KIT[R.powder[0]] = 'powder'; KIT[R.bullet] = 'bullet'; if (R.castBullet) KIT[R.castBullet] = 'cast'; KIT[R.die] = 'die'; } KIT[GUNPOWDER] = 'poor';
const stock = {}; { const s = store.get('stock'); for (const f in KIT) if (own(s, f) && s[f]) stock[f] = { n: Math.floor(clamp(s[f].n, 0, 9999, 0)), o: [0, .25, .5, .75].includes(s[f].o) ? s[f].o : 0 }; }
const units = f => { const s = stock[f]; return !s ? 0 : KIT[f] === 'casing' || KIT[f] === 'die' ? s.n : s.n * uses(f) + Math.floor(uses(f) * s.o); };
/* same order as the mod: good powder before improvised, bought bullets before cast; a careless loader loses one primer and charge in F.spoil */
function haveFor(c) {
  const R = recipe(c), good = units(R.powder[0]), poor = units(GUNPOWDER), bought = units(R.bullet), cast = R.castBullet ? units(R.castBullet) : 0, prim = units(R.primer), cas = units(R.casing);
  const real = t => ch.careless && t ? Math.max(1, Math.floor(t * (F.spoil - 1) / F.spoil)) : t, need = n => ch.careless ? Math.ceil(n * F.spoil / (F.spoil - 1)) : n;
  const caps = [['casing', cas], ['primer', real(prim)], ['powder', real(good + poor)], ['bullet', bought + cast]], n = Math.min(...caps.map(x => x[1])), tries = Math.min(need(n), prim, good + poor), gt = Math.min(good, tries), ng = tries ? Math.round(n * gt / tries) : 0;
  const more = caps.map(x => x[1]).filter(x => x > n), next = more.length ? Math.min(...more) : 0;
  return { R, n, tries, ng, np: n - ng, caps, next, stop: caps.filter(x => x[1] === n).map(x => x[0]), die: units(R.die) > 0,
    lack: { casing: next - cas, primer: need(next) - prim, powder: need(next) - good - poor, bullet: next - bought - cast },
    left: [[R.casing, cas - n], [R.primer, prim - tries], [R.powder[0], good - gt], [GUNPOWDER, poor - (tries - gt)], [R.bullet, bought - Math.min(bought, n)], ...(R.castBullet ? [[R.castBullet, cast - Math.max(0, n - bought)]] : [])] };
}
const partOf = (R, k) => k === 'powder' ? R.powder[0] : R[k];
const THING = { casing: ['vaina', 'vainas', 'las vainas'], primer: ['caja de fulminantes', 'cajas de fulminantes', 'los fulminantes'], powder: ['bote de pólvora', 'botes de pólvora', 'la pólvora'], bullet: ['caja de balas', 'cajas de balas', 'las balas'] };
const thing = (R, k) => k === 'bullet' && R.caliber === '12' ? ['caja de tacos y postas', 'cajas de tacos y postas', 'los tacos y las postas'] : THING[k];
const found = f => KIT[f] === 'casing' ? 'Se recogen del suelo después de disparar' : KIT[f] === 'cast' ? 'Las fundes tú' : f === GUNPOWDER ? 'La sacas de cartuchos con unos alicates' : places(f)[0] || '';
function stockRow(f) {
  const s = stock[f] || { n: 0, o: 0 }, k = KIT[f], n = esc(pn(f)), box = k !== 'casing', w = k === 'powder' || k === 'poor' ? 'bote' : 'caja', a = w === 'bote' ? 'uno' : 'una', z = w === 'bote' ? 'o' : 'a';
  if (k === 'die') return `<label class="stk">${icon(f)}<span><b>${n}</b></span><input type="checkbox" data-die="${esc(f)}" ${s.n ? 'checked' : ''} aria-label="Tengo ${n}"></label>`;
  return `<div class="stk">${icon(f)}<span><b>${n}</b><small>${box ? `${w === 'bote' ? 'Botes' : 'Cajas'} para ${num(uses(f))} cartuchos` : 'Vainas sueltas'}</small></span><span class="qty"><button data-kp="${esc(f)}|-1" aria-label="Quitar ${n}">−</button><input type="number" min="0" max="9999" inputmode="numeric" data-k="${esc(f)}" value="${s.n}" aria-label="Cuántas: ${n}"><button data-kp="${esc(f)}|1" aria-label="Añadir ${n}">+</button></span>${box ? `<select data-o="${esc(f)}" aria-label="${w} empezad${z}: ${n}">${[[0, `Ningun${z === 'o' ? 'o' : 'a'} empezad${z}`], [.75, `Y ${a} casi llen${z}`], [.5, `Y ${a} a medias`], [.25, `Y ${a} casi vací${z}`]].map(([v, t]) => `<option value="${v}" ${s.o === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div>`;
}
function drawHave() {
  const R = recipe(fab.c); $('hone').hidden = !R;
  if (R) $('hin').innerHTML = [R.casing, R.primer, R.powder[0], GUNPOWDER, R.bullet, R.castBullet, R.die].filter(Boolean).map(stockRow).join('');
  $('hlevel').innerHTML = stepper('handloading', 'Recarga de munición', 'Nivel de tu personaje') + `<div class="checks">${TRAIT.filter(t => t[0] === 'handloader' || t[0] === 'careless').map(([k, n]) => `<label><input type="checkbox" data-c="${k}" ${ch[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>`;
  const G = [['casing', 'Vainas'], ['primer', 'Fulminantes'], ['powder', 'Pólvora'], ['bullet', 'Balas'], ['cast', 'Balas fundidas por mí'], ['die', 'Matrices y recargadora']];
  $('hall').innerHTML = G.map(([k, t]) => `<h3>${t}</h3><div class="stks">${Object.keys(KIT).filter(f => KIT[f] === k || (k === 'powder' && f === GUNPOWDER)).sort((a, b) => pn(a).localeCompare(pn(b), 'es', { numeric: true })).map(stockRow).join('')}</div>`).join('');
  haveOut();
}
function haveOut() {
  if (recipe(fab.c)) haveOne(haveFor(fab.c)); const L = Object.keys(DB.recipes).map(c => ({ c, h: haveFor(c) })), can = L.filter(x => x.h.n).sort((a, b) => b.h.n - a.h.n), near = L.filter(x => !x.h.n && x.h.caps.filter(y => !y[1]).length === 1 && units(x.h.R.casing));
  const none = !Object.keys(KIT).some(units), h = ['Calibre', 'Cartuchos', 'Se te acaba antes', 'Matriz'];
  $('hcan').innerHTML = none ? '<p>Tu almacén está vacío. Abre «Rellenar todo mi almacén» y pon lo que tienes.</p>' : can.length ? `<table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>` + can.map(({ c, h: x }) => '<tr>' + [`<button class="link" data-hc="${esc(c)}">${esc(cal(c))}</button>`, `<b>${num(x.n)}</b>`, esc(joinY(x.stop.map(k => thing(x.R, k)[2]))), x.die ? 'La tienes' : `<span class="dn">Te falta</span>`].map((v, i) => `<td data-l="${h[i]}">${v}</td>`).join('') + '</tr>').join('') + '</tbody></table><p class="note" style="margin-top:12px">Cada línea cuenta como si lo gastaras todo en ese calibre. Varios comparten pólvora, fulminantes o balas, así que no se suman.</p>' : '<p>Con lo que tienes no sale ningún calibre completo. Hacen falta vainas, fulminantes, pólvora y balas.</p>';
  $('hnear').innerHTML = near.length ? '<h3>Te falta una sola cosa</h3><ul>' + near.map(({ c, h: x }) => { const k = x.caps.find(y => !y[1])[0], f = partOf(x.R, k); return `<li><b>${esc(cal(c))}:</b> ${esc(nm(f))}. ${esc(found(f))}.</li>`; }).join('') + '</ul>' : '';
}
function haveOne(x) {
  const { R, n } = x, die = `<p class="warn"><b>Te falta la herramienta:</b> ${esc(nm(R.die))}. Sin ella no puedes fabricar este calibre. ${esc(places(R.die)[0] || '')}.</p>`;
  if (!n) { const no = x.caps.filter(y => !y[1]).map(y => partOf(R, y[0])); $('hout').innerHTML = `<p class="hbig"><b>0</b> cartuchos de ${esc(cal(R.caliber))}</p><p>${no.length === 4 ? 'Pon a la izquierda lo que tienes.' : 'Todavía te falta:'}</p>${no.length === 4 ? '' : no.map(f => `<div class="item">${icon(f)}<div><b>${esc(nm(f))}</b><ul><li>${esc(found(f))}</li></ul></div></div>`).join('')}`; return; }
  const g = gradeWith(false), p = gradeWith(true), split = x.np && x.ng && g !== p, one = x.ng ? g : p, lead = x.next ? `<h3>Para llegar a ${num(x.next)}</h3>` + x.stop.map(k => { const f = partOf(R, k), q = k === 'casing' ? x.lack[k] : Math.ceil(x.lack[k] / uses(f)); return `<div class="item">${icon(f)}<div><b>${plural(q, ...thing(R, k))} más</b><br>${esc(nm(f))}<ul><li>${esc(found(f))}</li></ul></div></div>`; }).join('') : '<p>Todo se te acaba a la vez. Para hacer más necesitas de todo.</p>';
  const e = x.tries * xpEach(), l = ch.handloading, S = 'Gunsmith.ReloadingPressSingle', Q = 'Gunsmith.ReloadingPressProgressive'; let up = l, left = e; while (up < 10 && left >= lvXp(up)) left -= lvXp(up++);
  $('hout').innerHTML = `<p class="hbig"><b>${num(n)}</b> ${n === 1 ? 'cartucho' : 'cartuchos'} de ${esc(cal(R.caliber))}</p><p>${split ? `${num(x.ng)} de <b>calidad ${g}</b> y ${num(x.np)} de <b>calidad ${p}</b>, estos con la pólvora improvisada.` : `De <b>calidad ${one}</b>.`}${ch.careless ? ` Es una media: cuentas con perder ${plural(x.tries - n, 'fulminante y su pólvora', 'fulminantes y su pólvora')} por ser descuidado.` : ''}</p>${x.die ? '' : die}
    <p class="hstop"><b>Se te ${x.stop.length > 1 || x.stop[0] !== 'powder' ? 'acaban' : 'acaba'} antes ${esc(joinY(x.stop.map(k => thing(R, k)[2])))}.</b></p>${lead}
    <h3>Te sobra</h3>${x.left.some(y => y[1] > 0) ? '<ul class="hleft">' + x.left.filter(y => y[1] > 0).map(([f, q]) => `<li>${icon(f)}<span>${esc(pn(f))}<small>${KIT[f] === 'casing' ? plural(q, 'vaina', 'vainas') : `para ${plural(q, 'cartucho', 'cartuchos')} más`}</small></span></li>`).join('') + '</ul>' : '<p>Nada, lo gastas todo.</p>'}
    <h3>Tiempo y experiencia</h3><p><b>${clock(secs(S, x.tries))}</b> con la prensa sencilla o <b>${clock(secs(Q, x.tries))}</b> con la rápida. Te da ${num(e, 0)} de experiencia sin libro${l >= 10 ? '' : up > l ? `, bastante para subir ${up - l === 1 ? 'al nivel ' + up : `${up - l} niveles, hasta el ${up}`}` : `, el ${num(Math.floor(e / lvXp(l) * 100), 0)} % de lo que pide el nivel ${l + 1}`}.</p>
    <button class="main" id="hsteps">Ver los pasos para hacerlos</button>`;
}
function setStock(f, n, o) { const s = stock[f] ||= { n: 0, o: 0 }; if (n !== null) s.n = Math.floor(clamp(n, 0, 9999, 0)); if (o !== null) s.o = o; store.set('stock', stock); for (const e of document.querySelectorAll('#have [data-k],#have [data-o],#have [data-die]')) { if ((e.dataset.k || e.dataset.o || e.dataset.die) !== f) continue; if (e.dataset.k) { if (e !== document.activeElement) e.value = s.n; } else if (e.dataset.o) e.value = s.o; else e.checked = !!s.n; } haveOut(); }
{ const H = $('have');
  H.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if (d.kp) { const i = d.kp.lastIndexOf('|'), f = d.kp.slice(0, i); setStock(f, (stock[f]?.n || 0) + +d.kp.slice(i + 1) * (KIT[f] === 'casing' ? 10 : 1), null); }
    else if (d.hc) { fab.c = d.hc; drawFab(); $('fmode').scrollIntoView({ block: 'start' }); }
    else if (b.id === 'hsteps') { const x = haveFor(fab.c), R = x.R; fab.n = x.n; $('fn').value = x.n; fab.poor = !x.ng; fab.cast = !!R.castBullet && !units(R.bullet); fab.mode = 'want'; drawFab(); $('fhowt').scrollIntoView({ block: 'start' }); }
    else if (b.id === 'hclear' && confirm('¿Vaciar todo tu almacén?')) { for (const f in stock) delete stock[f]; store.set('stock', stock); drawHave(); } });
  H.addEventListener('input', e => { if (e.target.dataset.k) setStock(e.target.dataset.k, e.target.value || 0, null); });
  H.addEventListener('change', e => { const d = e.target.dataset; if (d.k) e.target.value = stock[d.k]?.n || 0; if (d.o) setStock(d.o, null, +e.target.value); if (d.die) setStock(d.die, e.target.checked ? 1 : 0, null); });
}
let lootN = 60;
function drawLoot() {
  const q = $('lootq').value.trim().toLowerCase(), p = $('lootp').value, label = f => own(DB.ammo, f) ? ammoName(f) : nm(f);
  const all = [...new Set([...Object.keys(LOOT), ...Object.keys(DB.K.HomeGuns.hand), ...Object.keys(DB.K.HomeGuns.long)])].filter(f => (!q || label(f).toLowerCase().includes(q)) && (!p || (LOOT[f] || []).some(l => PLACE[l.container] === p))).sort((a, b) => label(a).localeCompare(label(b), 'es'));
  $('loot').innerHTML = all.length ? `<p>${all.length} objetos</p>` + all.slice(0, lootN).map(f => itemRow(f)).join('') + (all.length > lootN ? '<p><button id="more">Ver más</button></p>' : '') : '<p>Nada coincide. Prueba con otra palabra o quita el filtro de lugar.</p>';
}
function drawGrid() {
  const q = $('gq').value.trim().toLowerCase(), t = $('gc').value;
  const mine = duel.pick ? '<h3>Las que tienes a mano</h3><p class="line"><button data-go="@now">La de Configurar: ' + esc(nm(B.gun)) + '</button>' + rec.out.map((x, i) => `<button data-go="@rec${i}">Recomendada: ${esc(nm(x.b.gun))}, ${esc(x.t[0].toLowerCase() + x.t.slice(1))}</button>`).join('') + '</p>' : '';
  $('dlgt').textContent = duel.pick ? 'Elige el arma ' + SIDE[duel.pick] : 'Elige un arma';
  $('saved').innerHTML = mine + (saves.length ? '<h3>Tus armas guardadas</h3>' + saves.map((s, i) => `<p class="line"><button data-go="#${i}">${esc(s.n)}</button><button data-del="${i}" aria-label="Borrar ${esc(s.n)}">Borrar</button></p>`).join('') : '');
  const L = Object.keys(DB.guns).filter(g => (!t || E.gunClass(DB, g, DB.guns[g].caliber) === t) && (!q || (nm(g) + ' ' + cal(DB.guns[g].caliber)).toLowerCase().includes(q))).sort((a, b) => nm(a).localeCompare(nm(b), 'es'));
  $('grid').innerHTML = L.map(g => `<button class="card" data-go="${esc(g)}"><span class="pic"><span>${pic(factory(g), 'F', 206, 88, 1.4)}</span></span>${esc(nm(g))}<small>${esc(cal(DB.guns[g].caliber))}${plat(g).slots.length ? '' : ', sin piezas cambiables'}</small></button>`).join('') || '<p>Ningún arma coincide.</p>';
}
/* ---------- recommender ---------- */
/* Each goal is a weighted sum of logarithms, so "10 % better" counts the same on any gun. */
const GOAL = {
  dano: ['Más daño', 'Tumbar zombis con pocos disparos', 8, { dmg: 1, aim: .1, rec: .1, cap: .08, noise: .05, kg: .05 }],
  lejos: ['Puntería a distancia', 'Acertar desde lejos', 20, { hit: 1, dmg: .25, reach: .2, aim: .1, rec: .1, cap: .05, kg: .03 }],
  sigilo: ['Poco ruido', 'Atraer a los menos posibles', 8, { noise: 1, dmg: .5, aim: .05, rec: .05, cap: .08, kg: .03 }],
  rapido: ['Manejo rápido', 'Apuntar, disparar y recargar rápido', 5, { aim: .6, rec: .4, dmg: .6, reload: .3, kg: .25, cap: .08 }],
  equil: ['Equilibrada', 'Un poco de todo', 8, { dmg: .8, noise: .25, hit: .2, aim: .2, rec: .15, cap: .15, kg: .1 }]
};
const MNAME = { dmg: 'daño medio por disparo, contando los fallos', hit: 'acierto', noise: 'poco ruido', aim: 'apuntar rápido', rec: 'poco retroceso', reload: 'recargar rápido', kg: 'poco peso', cap: 'capacidad (a partir de 40 disparos ya no suma)', reach: 'alcance de la mira' };
const LESS = ['noise', 'aim', 'rec', 'reload', 'kg'], RETIRED = 'GS527.CZ527_223';
const rec = { goal: 'equil', mode: 'mine', gun: '', dist: 8, type: '', cal: '', easy: false, keep: false, mine: false, kg: 0, no: new Set(), out: [], run: 0 };
function measure(b, dist = rec.dist) {
  const r = calc(b), s = r.stats, c = { ...ch, dist }, pel = r.projectiles > 1, top = PZ.health(ch.toughness)[1];
  const one = Math.max(0, (s.MinDamage + s.MaxDamage) / 2) * PZ.damageScale(pel) * E.falloffMult(DB, r.shotClass, dist), cr = PZ.crit(s, itm(b), c, r.lowLight) / 100, hit = PZ.hit(s, c, r.lowLight).chance / 100;
  /* damage past the zombie's health is wasted; shotguns count one pellet, the only one that is certain */
  return { r, hit, one, crit: cr, all: r.capacity || 0, dmg: hit * ((1 - cr) * Math.min(top, one) + cr * Math.min(top, one * PZ.critMult(itm(b)))), noise: s.SoundRadius, aim: s.AimingTime, rec: PZ.recoil(s, ch), reload: s.ReloadTime, kg: s.Weight, cap: Math.min(40, r.capacity || 1), reach: PZ.sights(s, ch).max, jam: PZ.jam(s, itm(b), r, ch), pel };
}
const FLOOR = { dmg: .01, hit: .01, noise: 1, aim: 5, rec: 2, reload: 5, kg: .2, cap: 1, reach: 1 };
function changed(b, f) { const o = []; for (const s of new Set([...plat(f.gun).slots, ...plat(b.gun).slots].map(s => s.id))) if (b.parts[s] !== f.parts[s]) o.push(s); if (b.mag !== f.mag) o.push('@mag'); if (b.ammo !== f.ammo) o.push('@ammo'); return o; }
const points = (m, w) => { let v = -.03 * m.jam; for (const k in w) v += (LESS.includes(k) ? -1 : 1) * w[k] * Math.log(Math.max(FLOOR[k], m[k])); return v; };
/* limits are heavy penalties, so the search can still walk back inside them */
function score(b, f, max) {
  const m = measure(b), n = changed(b, f).length;
  return points(m, GOAL[rec.goal][3]) - .004 * n - 1000 * (m.r.missing.length + (rec.kg && m.kg > rec.kg + 1e-9 ? 1 + m.kg - rec.kg : 0) + (rec.keep && m.r.caliber !== E.caliberOf(DB, f.gun, f.parts) ? 1 : 0) + (rec.cal && rec.mode === 'any' && m.r.caliber !== rec.cal ? 1 : 0) + (max ? Math.max(0, n - max) : 0));
}
const rarity = ft => { const src = own(DB.ammo, ft) ? [ft, ft.replace('.Ammo', '.Box'), ft.replace('.Ammo', '.Carton')] : [ft]; return Math.max(0, ...src.flatMap(f => LOOT[f] || []).map(l => (RAR[l.rarity] || [0, 0])[1]), src.some(f => own(DB.swap, f) || own(DB.K.HomeGuns.hand, f) || own(DB.K.HomeGuns.long, f)) ? 3 : 0); };
function moves(b, may) {
  const o = [];
  for (const s of plat(b.gun).slots) {
    if (E.slotHint(DB, b.gun, b.parts, s.id)) continue; const cur = b.parts[s.id];
    if (cur && !s.required) o.push([s.id, '']);
    for (const c of E.candidates(DB, b.gun, b.parts, s.id)) if (c.fits && c.fullType !== cur && may(c.fullType)) o.push([s.id, c.fullType]);
    for (const t of (cur && DB.parts[cur].toggles) || []) if (t.stats) o.push(['@tg', s.id, t.id]);
  }
  for (const m of E.magazines(DB, b.gun, b.parts)) if (m !== b.mag && may(m)) o.push(['@mag', m]);
  const c = E.caliberOf(DB, b.gun, b.parts); for (const a in DB.ammo) if (DB.ammo[a].caliber === c && !DB.ammo[a].crafted && a !== b.ammo && may(a)) o.push(['@ammo', a]);
  return o;
}
function apply(b, [k, v, t]) {
  if (k === '@mag') return { ...b, mag: v }; if (k === '@ammo') return { ...b, ammo: v };
  if (k === '@tg') return { ...b, tg: { ...b.tg, [v]: { ...b.tg[v], [t]: !b.tg[v]?.[t] } } };
  const n = { ...b, parts: { ...b.parts }, tg: { ...b.tg } }, g = v ? DB.parts[v].swapOnInstall : b.parts[k] && DB.parts[b.parts[k]].swapOnRemove;
  if (v) n.parts[k] = v; else delete n.parts[k]; delete n.tg[k];
  if (g && own(DB.guns, g) && DB.guns[g].platform === DB.guns[n.gun].platform) n.gun = g;
  E.prune(DB, n.gun, n.parts); for (const s in n.tg) if (!n.parts[s]) delete n.tg[s]; fixFeed(n); return n;
}
/* best single step each time; a step that unlocks others (rail, rings, sight) is judged together with them */
function climb(b, sc, may) {
  let s = sc(b);
  for (let i = 0; i < 40; i++) {
    const first = moves(b, may), seen = new Set(first.map(String)); let best = null, bs = s + 1e-9;
    const walk = (x, L, deep) => { for (const m of L) { const c = apply(x, m), v = sc(c); if (v > bs) { bs = v; best = c; } if (deep && m[0][0] !== '@') { const more = moves(c, may).filter(k => !seen.has(String(k))); if (more.length) walk(c, more, deep - 1); } } };
    walk(b, first, 2); if (!best) break; b = best; s = bs;
  }
  return { b, s };
}
function bestFor(g, o = {}) {
  const f = factory(g), std = new Set([...Object.values(f.parts), f.mag, f.ammo]), easy = rec.easy || o.easy, may = ft => !rec.no.has(ft) && (!rec.mine || own(DB.ammo, ft) || std.has(ft) || have1(ft)) && (!easy || std.has(ft) || rarity(ft) >= 3), sc = b => score(b, f, o.max);
  const start = [f]; if (B.gun === g && !changed(B, f).some(s => { const v = s === '@mag' ? B.mag : s === '@ammo' ? B.ammo : B.parts[s]; return v && !(may(v) && !DB.ammo[v]?.crafted); })) start.push({ ...f, parts: { ...B.parts }, mag: B.mag, ammo: B.ammo });
  const x = start.map(b => climb(b, sc, may)).sort((a, b) => b.s - a.s)[0]; return { ...x, f, ok: x.s > -500 };
}
const sameB = (a, b) => a.b.gun === b.b.gun && !changed(a.b, b.b).length;
/* chained timeouts keep the page alive while it compares; a newer request cancels this one */
function runRec(wait = 0) {
  const id = ++rec.run, st = $('rstate'); clearTimeout(runRec.t); drawAsk(); $('rout').setAttribute('aria-busy', 'true');
  const mine = rec.mode === 'mine', out = [], jobs = mine
    ? [['La mejor para esto', {}], ['Con 3 cambios como mucho', { max: 3 }], rec.easy || rec.mine ? ['Con 1 solo cambio', { max: 1 }] : ['Con piezas fáciles de encontrar', { easy: true }]].map(([t, o]) => () => { const x = bestFor(rec.gun, o); if (!x.ok) return; const d = out.find(y => sameB(x, y)); if (d) d.also.push(t); else out.push({ ...x, t, also: [] }); })
    : Object.keys(DB.guns).filter(g => g !== RETIRED && (!rec.type || E.gunClass(DB, g, DB.guns[g].caliber) === rec.type) && (!rec.easy || rarity(g) >= 3) && (!rec.mine || have1(g))).map(g => () => { const x = bestFor(g); if (x.ok) out.push({ ...x, also: [] }); });
  let i = 0; const step = () => {
    if (id !== rec.run) return;
    const t0 = performance.now(); while (i < jobs.length && performance.now() - t0 < 30) jobs[i++]();
    if (i < jobs.length) { st.textContent = mine ? 'Probando piezas…' : `Comparando armas: ${i} de ${jobs.length}…`; runRec.t = setTimeout(step); return; }
    if (mine) rec.out = out; else { out.sort((a, b) => b.s - a.s); const fam = new Set(); rec.out = out.filter(x => { const p = DB.guns[x.b.gun].platform; return !fam.has(p) && fam.add(p); }).slice(0, 3); rec.out.forEach((x, k) => x.t = ['Primera opción', 'Segunda opción', 'Tercera opción'][k]); }
    st.textContent = mine ? '' : `${out.length} ${out.length === 1 ? 'arma comparada' : 'armas comparadas'}, cada una con sus mejores piezas. Si varias son de la misma familia, solo sale la mejor.`;
    $('rout').removeAttribute('aria-busy'); drawRec();
  };
  runRec.t = setTimeout(step, wait);
}
const joinY = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) && !/^hie/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1];
function why(m, f, x) {
  const w = GOAL[rec.goal][3], T = TXT, up = [], dn = [];
  for (const k in T) { const v = edge(k, m, f); if (Math.abs(v) < .06) continue; (v > 0 ? up : dn).push([T[k][v > 0 ? 0 : 1], Math.abs(v) * ((w[T[k][2] || k] || 0) + .05)]); }
  if (m.jam - f.jam > .15) dn.push(['se encasquilla más', .2]);
  const pick = (l, n) => joinY(l.sort((a, b) => b[1] - a[1]).slice(0, n).map(a => a[0])), u = pick(up, 3), d = pick(dn, 2);
  if (!changed(x.b, x.f).length && !Object.keys(x.b.tg).length) return 'De fábrica ya es lo mejor que hay para esto. No necesita cambios.';
  return u ? `Comparada con la de fábrica, ${u}${d ? `, pero ${d}` : ''}.` : 'Los cambios mejoran poco: casi da igual dejarla de fábrica.';
}
const DTXT = { rifle: 'Fusiles, carabinas y subfusiles', handgun: 'Pistolas y revólveres', shotgun: 'Escopetas' };
function drawAsk() {
  const G = GOAL[rec.goal], tot = Object.values(G[3]).reduce((a, b) => a + b, 0);
  $('rgoal').innerHTML = Object.entries(GOAL).map(([k, g]) => `<button data-rg="${k}" aria-pressed="${k === rec.goal}"><b>${g[0]}</b><small>${g[1]}</small></button>`).join('');
  $('rmode').innerHTML = [['mine', 'La que tengo', 'Busca las mejores piezas para tu arma'], ['any', 'Recomiéndame una', 'Compara todas y elige por ti']].map(([k, a, b]) => `<button data-rm="${k}" aria-pressed="${k === rec.mode}"><b>${a}</b><small>${b}</small></button>`).join('');
  $('rmine').hidden = rec.mode !== 'mine'; $('rany').hidden = rec.mode !== 'any'; $('rgun').value = rec.gun; $('rtype').value = rec.type; $('rcal').value = rec.cal; $('reasy').checked = rec.easy; $('rkeep').checked = rec.keep; $('rmy').checked = rec.mine; $('rkg').value = rec.kg || '';
  $('rlevel').innerHTML = stepper('aiming', 'Puntería', 'Nivel de tu personaje') + stepper('strength', 'Fuerza', 'Menos retroceso');
  if (document.activeElement?.id !== 'r-x-dist') $('rdist').innerHTML = range('x:dist', 'Distancia a la que disparas', 1, 40, 1, rec.dist, SIT[0][5]);
  $('rmoreh').textContent = rec.easy || rec.keep || rec.mine || rec.kg || rec.no.size ? 'con filtros' : '';
  $('rno').innerHTML = rec.no.size ? '<h3>Piezas que has descartado</h3>' + [...rec.no].map(f => `<p class="line"><span>${esc(own(DB.ammo, f) ? ammoName(f) : nm(f))}</span><button data-ryes="${esc(f)}" aria-label="Volver a permitir ${esc(nm(f))}">Volver a permitir</button></p>`).join('') : '';
  $('rhow').innerHTML = `<p>Para «${G[0]}», esto es lo que pesa cada cosa en la decisión:</p><ul>` + Object.entries(G[3]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><b>${Math.round(v / tot * 100)} %</b> ${MNAME[k]}</li>`).join('') + '</ul><p>Encasquillarse resta puntos, y cada cambio resta un poquito, para no proponerte piezas que no aportan nada. El reparto lo ha elegido esta web, no el mod.</p><p>En las escopetas solo se cuenta un perdigón por disparo, porque no se sabe cuántos darán. La munición fabricada no se propone, porque depende de tu nivel.</p>';
}
function drawRec() {
  if (!rec.out.length) { $('rout').innerHTML = `<p class="warn">No hay ninguna opción con esos filtros. ${rec.mine && rec.mode === 'any' ? 'Solo busco entre las armas que has apuntado en Mi arsenal.' : rec.kg ? 'Prueba a subir el peso máximo.' : rec.cal ? 'Prueba con otro calibre o tipo de arma.' : 'Prueba a quitar alguno.'}</p>`; return; }
  $('rout').innerHTML = rec.out.map((x, i) => {
    const b = x.b, m = measure(b), f = measure(x.f), k = o => o.r.stats.MinDamage * PZ.damageScale(o.pel) * E.falloffMult(DB, o.r.shotClass, rec.dist), K = o => o.r.stats.MaxDamage * PZ.damageScale(o.pel) * E.falloffMult(DB, o.r.shotClass, rec.dist);
    const row = (n, a, v, w, good, u = '') => { const d = v - w; return `<tr><td>${n}</td><td><b>${a}</b></td><td>${Math.abs(d) < .005 ? 'igual' : `<span class="${d * good > 0 ? 'up' : 'dn'}">${d > 0 ? '▲ +' : '▼ −'}${num(Math.abs(d))}${u}</span>`}</td></tr>`; };
    const ch1 = changed(b, x.f), item = (ft, pre) => { const p = places(ft)[0], n = own(DB.ammo, ft) ? ammoName(ft) : nm(ft); return `<li>${icon(ft)}<span>${pre ? `<small>${esc(pre)}</small>` : ''}<b>${esc(n)}</b><small>${esc(p || 'No aparece suelta en las tablas de botín')}</small></span><span class="two">${gotBtn(ft)}<button data-rno="${esc(ft)}" aria-label="No quiero ${esc(n)}">No la quiero</button></span></li>`; };
    const lab = s => tr((plat(b.gun).slotById[s] || plat(x.f.gun).slotById[s]).label), put = ch1.filter(s => s[0] !== '@' && b.parts[s]).map(s => item(b.parts[s], lab(s))), off = ch1.filter(s => s[0] !== '@' && !b.parts[s]).map(s => nm(x.f.parts[s]));
    if (ch1.includes('@mag') && b.mag) put.push(item(b.mag, 'Cargador')); if (ch1.includes('@ammo') && b.ammo) put.push(item(b.ammo, 'Munición'));
    const on = Object.entries(b.tg).flatMap(([s, t]) => (DB.parts[b.parts[s]]?.toggles || []).filter(z => t[z.id]).map(z => tr(z.label)));
    return `<article class="rcard"><h2>${esc(x.t)}</h2>${x.also.length ? `<p class="note">También es la mejor opción «${x.also.map(a => esc(a[0].toLowerCase() + a.slice(1))).join('» y «')}».</p>` : ''}
      <div class="rpic"><span>${pic(b, 'A', 330, 130, 1.6)}</span></div><h3>${esc(nm(b.gun))}</h3><p class="note">${esc(cal(m.r.caliber))}${rec.mode === 'any' && places(b.gun)[0] ? '. ' + esc(places(b.gun)[0]) : ''}</p>
      <p class="rwhy">${esc(why(m, f, x))}</p>${m.r.caliber !== f.r.caliber ? `<p class="note">Cambia el calibre a ${esc(cal(m.r.caliber))}. En este mod el kit no baja el daño del arma. Si no quieres cambiarlo, márcalo en Más opciones.</p>` : ''}
      <table><thead><tr><th>A ${rec.dist} ${rec.dist === 1 ? 'casilla' : 'casillas'}</th><th>Así</th><th>Respecto a fábrica</th></tr></thead><tbody>${row('Acierto', Math.round(m.hit * 100) + ' %', m.hit * 100, f.hit * 100, 1)}${row(m.pel ? 'Daño al torso por perdigón' : 'Daño al torso', num(k(m)) + '–' + num(K(m)), m.pel === f.pel ? m.one : 0, m.pel === f.pel ? f.one : 0, 1)}${row('Ruido (casillas)', num(m.noise), m.noise, f.noise, -1)}${row('Tiempo de apuntado', num(m.aim), m.aim, f.aim, -1)}${row('Retroceso', m.rec, m.rec, f.rec, -1)}${row('Capacidad', m.all || '—', m.all, f.all, 1)}${row('Peso', num(m.kg), m.kg, f.kg, -1)}</tbody></table>
      <button class="main" data-ropen="${i}">Abrir en Configurar</button><button data-rcmp="${i}">Comparar cara a cara</button>
      ${put.length ? `<h3>Qué ponerle</h3><ul class="rparts">${put.join('')}</ul>` : ''}${off.length ? `<p>Quítale: ${esc(off.join(', '))}.</p>` : ''}${on.length ? `<p>Contando con esto activado: ${esc(on.join(', '))}.</p>` : ''}
      </article>`;
  }).join('');
}
/* ---------- two builds face to face ---------- */
const duel = { a: null, b: null, edit: null, pick: null };
{ const s = store.get('duel') || {}; for (const k of ['a', 'b']) duel[k] = clean(s[k]); }
const SIDE = { a: 'A', b: 'B' }, copyB = b => clean(JSON.parse(JSON.stringify(b)));
const keepDuel = () => store.set('duel', { a: duel.a, b: duel.b });
const sameAll = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));
function setSide(k, b) { duel[k] = copyB(b); if (duel.edit === k) duel.edit = null; keepDuel(); }
/* buttons outside the tab fill the free side, or B when both are taken */
function sendDuel(b) { const k = !duel.a ? 'a' : 'b'; if (!(duel.a && sameAll(duel.a, b))) setSide(k, b); go('comparar'); toast(duel.b ? 'Lista para comparar.' : 'Puesta en A. Ahora elige la B.'); }
function editBar() { $('editbar').hidden = !duel.edit; if (duel.edit) $('editt').textContent = `Estás cambiando el arma ${SIDE[duel.edit]} de la comparación.`; }
function syncEdit() { if (!duel.edit) return; duel[duel.edit] = copyB(B); duel.edit = null; keepDuel(); editBar(); }
const TXT = { hit: ['acierta más', 'acierta menos', 'hit'], one: ['hace más daño', 'hace menos daño', 'dmg'], noise: ['hace menos ruido', 'hace más ruido'], aim: ['se apunta antes', 'se tarda más en apuntar'], rec: ['tiene menos retroceso', 'tiene más retroceso'], reload: ['se recarga antes', 'se tarda más en recargar'], kg: ['pesa menos', 'pesa más'], cap: ['tiene más capacidad', 'tiene menos capacidad'] };
/* signed log ratio of one figure: positive when m is the better one */
const edge = (k, m, f) => k === 'one' && m.pel !== f.pel ? 0 : Math.log(Math.max(.01, m[k]) / Math.max(.01, f[k])) * (LESS.includes(k) ? -1 : 1);
function duelWords(m, n) {
  const A = [], Z = []; for (const k in TXT) { const v = edge(k, m, n); if (Math.abs(v) >= .06) (v > 0 ? A : Z).push([TXT[k][0], Math.abs(v)]); }
  const j = m.jam - n.jam; if (Math.abs(j) > .15) (j < 0 ? A : Z).push(['se encasquilla menos', .2]);
  const say = (s, l) => l.length ? `<b>${s}</b> ${joinY(l.sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]))}. ` : '';
  return say('A', A) + say('B', Z) || 'Con tu personaje y a esta distancia son prácticamente iguales.';
}
/* stretches of distance where one side hits more */
function duelSpans(ra, rb) {
  const o = []; for (let d = 1; d <= 40; d++) { const x = hitAt(duel.a, ra, { dist: d }) - hitAt(duel.b, rb, { dist: d }), w = Math.abs(x) < 2 ? '' : x > 0 ? 'A' : 'B', l = o[o.length - 1]; if (l && l.w === w) l.to = d; else o.push({ w, from: d, to: d }); }
  return o;
}
function spanText(o) {
  const w = o.filter(x => x.w); if (!w.length) return 'Aciertan prácticamente lo mismo a cualquier distancia.';
  return ['A', 'B'].map(s => { const l = w.filter(x => x.w === s); return l.length ? `<b>${s} acierta más</b> ${l.length === 1 && l[0].from === 1 && l[0].to === 40 ? 'a cualquier distancia' : joinY(l.map(x => x.from === x.to ? `a ${x.from}` : `de ${x.from} a ${x.to}`)) + ' casillas'}.` : ''; }).join(' ') + (o.some(x => !x.w) ? ' En el resto van casi iguales.' : '');
}
function drawDuel() {
  const a = duel.a, b = duel.b, both = a && b, W = $('duel').clientWidth, w = Math.floor((innerWidth <= 760 ? W : (W - 24) / 2) - 36), h = Math.round(Math.max(120, Math.min(230, w * .4)));
  $('duel').innerHTML = ['a', 'b'].map(k => {
    const x = duel[k], S = SIDE[k]; if (!x) return `<article class="side s${k} void"><h3><i>${S}</i>Falta elegir</h3><button class="main" data-dpick="${k}">Elegir el arma ${S}</button></article>`;
    const r = calc(x), n = changed(x, factory(x.gun)).length, worn = WEAR.some(z => x[z[0]]) || Object.keys(x.cond).some(s => x.cond[s] < 100) || x.magc < 1 || x.unzeroed;
    return `<article class="side s${k}"><h3><i>${S}</i>${esc(nm(x.gun))}</h3><p class="note">${esc(cal(r.caliber))}. ${n ? plural(n, 'cambio', 'cambios') + ' respecto a fábrica' : 'De fábrica'}${worn ? '. Con desgaste' : ''}</p><div class="rpic" style="height:${h}px"><span style="width:${w}px;height:${h}px;margin-left:${-w / 2}px">${pic(x, 'A', w, h, 2.4)}</span></div>${r.missing.length ? `<p class="warn">No dispara. Falta: ${esc(r.missing.map(s => tr(s.label)).join(', '))}.</p>` : ''}<div class="dacts"><button data-dpick="${k}" aria-label="Elegir otra para ${S}">Elegir otra</button><button data-dedit="${k}" aria-label="Editar el arma ${S}">Editar esta</button></div></article>`;
  }).join('');
  $('dswap').disabled = !a && !b; $('dres').hidden = !both;
  if (document.activeElement?.id !== 'r-y-dist') $('ddist').innerHTML = range('y:dist', SIT[0][1], SIT[0][2], SIT[0][3], SIT[0][4], ch.dist, SIT[0][5]); $('dlevel').innerHTML = stepper('aiming', 'Puntería', 'Nivel de tu personaje');
  if (!both) return;
  const m = measure(a, ch.dist), n = measure(b, ch.dist), same = sameAll(a, b), fire = [!m.r.missing.length, !n.r.missing.length];
  $('dsum').innerHTML = same ? 'Las dos son exactamente iguales.' : duelWords(m, n);
  $('duses').innerHTML = Object.values(GOAL).map(g => {
    const v = points(m, g[3]) - points(n, g[3]), z = Math.abs(v), s = !fire[0] || !fire[1] ? (fire[0] ? 'A' : fire[1] ? 'B' : '') : z < .03 ? '' : v > 0 ? 'A' : 'B';
    return `<li><span>${g[0]}</span>${s ? `<b class="s${s.toLowerCase()}"><i>${s}</i>${!fire[0] || !fire[1] ? 'la otra no dispara' : z < .15 ? 'algo mejor' : 'bastante mejor'}</b>` : `<b>${fire[0] ? 'casi iguales' : 'ninguna dispara'}</b>`}</li>`;
  }).join('');
  const T = o => { const k = PZ.damageScale(o.pel) * E.falloffMult(DB, o.r.shotClass, ch.dist); return num(Math.max(0, o.r.stats.MinDamage) * k) + '–' + num(Math.max(0, o.r.stats.MaxDamage) * k) + (o.pel ? ' por perdigón' : ''); };
  const pc = v => Math.round(v * 100) + ' %', R = [['Acierto', 'hit', 1, o => pc(o.hit)], ['Crítico', 'crit', 1, o => pc(o.crit)], ['Daño al torso', 'one', 1, T], ['Ruido (casillas)', 'noise', -1, o => num(o.noise)], ['Tiempo de apuntado', 'aim', -1, o => num(o.aim)], ['Retroceso', 'rec', -1, o => num(o.rec)], ['Tiempo de recarga', 'reload', -1, o => num(o.reload)], ['Mira, hasta (casillas)', 'reach', 1, o => num(o.reach, 1)], ['Capacidad', 'all', 1, o => o.all || '—'], ['Encasquillamiento por disparo', 'jam', -1, o => num(o.jam) + ' %'], ['Peso', 'kg', -1, o => num(o.kg)]];
  $('dstats').innerHTML = '<thead><tr><th>A ' + (ch.dist === 1 ? '1 casilla' : ch.dist + ' casillas') + '</th><th>Arma A</th><th>Arma B</th></tr></thead><tbody>' + R.map(([t, k, good, f]) => { const x = f(m), y = f(n), d = x === y || (k === 'one' && m.pel !== n.pel) ? 0 : (m[k] - n[k]) * good, c = (v, win) => `<td${win ? ' class="win"' : ''}>${v}${win ? '<small>mejor</small>' : ''}</td>`; return `<tr><td>${t}</td>${c(x, d > 0)}${c(y, d < 0)}</tr>`; }).join('') + '</tbody>';
  $('dpel').hidden = m.pel === n.pel;
  drawDiff(a, b); drawDuelChart(m.r, n.r);
}
function drawDiff(a, b) {
  const ids = [...new Map([...plat(a.gun).slots, ...plat(b.gun).slots].map(s => [s.id, tr(s.label)]))], one = (x, s) => { const f = x.parts[s]; if (!f) return '<span class="note">Nada</span>'; const on = (DB.parts[f].toggles || []).filter(t => x.tg[s]?.[t.id]).map(t => tr(t.label).toLowerCase()); return `<span class="pc">${icon(f)}<span>${esc(nm(f))}${on.length ? `<small>${esc(on.join(', '))}: activado</small>` : ''}</span></span>`; };
  const L = ids.filter(([s]) => a.parts[s] || b.parts[s]).map(([s, t]) => [t, one(a, s), one(b, s)]);
  const kit = (f, n) => f ? `<span class="pc">${icon(f)}<span>${esc(n)}</span></span>` : '<span class="note">No usa</span>';
  if (a.mag || b.mag) L.push(['Cargador', kit(a.mag, a.mag && nm(a.mag)), kit(b.mag, b.mag && nm(b.mag))]); L.push(['Munición', kit(a.ammo, a.ammo && ammoName(a.ammo)), kit(b.ammo, b.ammo && ammoName(b.ammo))]);
  const dif = L.filter(x => x[1] !== x[2]), eq = L.filter(x => x[1] === x[2]);
  $('ddiff').innerHTML = dif.length ? '<table><thead><tr><th>Hueco</th><th>Arma A</th><th>Arma B</th></tr></thead><tbody>' + dif.map(x => `<tr><td>${esc(x[0])}</td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('') + '</tbody></table>' : '<p>Llevan las mismas piezas.</p>';
  $('dsame').hidden = !eq.length; $('dsamet').textContent = `Ver ${eq.length} ${eq.length === 1 ? 'que es igual' : 'que son iguales'}`; $('dsamel').innerHTML = eq.map(x => `<li><b>${esc(x[0])}</b>${x[1]}</li>`).join('');
}
function drawDuelChart(ra, rb) {
  const f = k => d => hitAt(duel[k], k === 'a' ? ra : rb, { dist: d });
  $('dspan').innerHTML = spanText(duelSpans(ra, rb));
  lineChart($('dchart'), [{ f: f('b'), stroke: 'var(--blue)', dash: '8 5', name: 'B' }, { f: f('a'), stroke: 'var(--blaze)', name: 'A' }], d => $('dtip').textContent = `A ${d} ${d === 1 ? 'casilla' : 'casillas'}: ${f('a')(d)} % el arma A, ${f('b')(d)} % el arma B.`);
}
/* ---------- what the player owns: guns, parts and magazines, with amounts ---------- */
const kindOf = f => own(DB.guns, f) ? (f === RETIRED ? '' : 'gun') : own(DB.parts, f) ? 'part' : own(DB.magazines, f) ? 'mag' : '';
const ars = {}; { const s = store.get('arsenal') || {}; for (const f in s) if (own(s, f) && kindOf(f)) { const n = Math.floor(clamp(s[f], 0, 999, 0)); if (n) ars[f] = n; } }
const have1 = f => (ars[f] || 0) > 0;
let route = (Array.isArray(store.get('route')) ? store.get('route') : [{ now: true }]).slice(0, 20).map(x => x?.now ? { now: true } : { n: String(x?.n || '').slice(0, 80), b: clean(x?.b) }).filter(x => x.now || x.b);
const gotBtn = f => !kindOf(f) ? '' : have1(f) ? '<span class="mine">La tienes</span>' : `<button data-got="${esc(f)}" aria-label="Ya tengo ${esc(nm(f))}">Ya la tengo</button>`;
function setArs(f, n) {
  n = Math.floor(clamp(n, 0, 999, 0)); if (n) ars[f] = n; else delete ars[f]; store.set('arsenal', ars);
  for (const e of document.querySelectorAll('#alist [data-a]')) if (e.dataset.a === f && e !== document.activeElement) e.value = n;
  if (tab === 'arsenal') { arsSum(); drawRoute(); drawPlan(); } else if (tab === 'config') drawShop(); else if (tab === 'recomendar') rec.mine ? runRec() : drawRec();
}
/* a found gun brings its factory parts: offer to write them down too */
function gain(f) {
  setArs(f, (ars[f] || 0) + 1); if (kindOf(f) !== 'gun') return toast(nm(f) + ': apuntada en Mi arsenal.');
  const l = Object.values(factory(f).parts); if (!l.length) return toast(nm(f) + ': apuntada en Mi arsenal.');
  $('toast').hidden = true; $('aask').dataset.gun = f; $('askt').textContent = `${nm(f)}: apuntada. ¿Lleva puestas sus ${l.length} piezas de fábrica?`; $('aask').hidden = false;
}
function arsSum() {
  const c = { gun: 0, part: 0, mag: 0 }; for (const f in ars) c[kindOf(f)] += ars[f];
  $('asum').textContent = c.gun + c.part + c.mag ? `Tienes ${joinY([plural(c.gun, 'arma', 'armas'), plural(c.part, 'pieza', 'piezas'), plural(c.mag, 'cargador', 'cargadores')])}.` : 'Todavía no has apuntado nada. Busca algo y pulsa +.';
}
let arsN = 30;
function drawArsList() {
  const q = $('aq').value.trim().toLowerCase(), k = $('ak').value, only = $('aonly').checked, order = { gun: 0, part: 1, mag: 2 };
  const L = [...new Set([...Object.keys(DB.guns), ...Object.keys(DB.parts), ...Object.keys(DB.magazines)])].filter(f => kindOf(f) && (!k || kindOf(f) === k) && (!only || have1(f)) && (!q || nm(f).toLowerCase().includes(q))).sort((a, b) => have1(b) - have1(a) || order[kindOf(a)] - order[kindOf(b)] || nm(a).localeCompare(nm(b), 'es', { numeric: true }));
  const what = f => { const t = kindOf(f); if (t === 'gun') return 'Arma, ' + cal(DB.guns[f].caliber); if (t === 'mag') return 'Cargador'; const d = DB.parts[f], p = Object.values(DB.platforms).find(p => own(p.slotById, d.slot) && E.partFitsPlatform(DB, d, p.id)); return p ? tr(p.slotById[d.slot].label) : 'Pieza'; };
  $('alist').innerHTML = L.length ? `<p class="note">${plural(L.length, 'resultado', 'resultados')}</p><div class="stks">` + L.slice(0, arsN).map(f => `<div class="stk">${icon(f)}<span><b>${esc(nm(f))}</b><small>${esc(what(f))}</small></span><span class="qty"><button data-ak="${esc(f)}|-1" aria-label="Quitar ${esc(nm(f))}">−</button><input type="number" min="0" max="999" inputmode="numeric" data-a="${esc(f)}" value="${ars[f] || 0}" aria-label="Cuántas: ${esc(nm(f))}"><button data-ak="${esc(f)}|1" aria-label="Añadir ${esc(nm(f))}">+</button></span></div>`).join('') + '</div>' + (L.length > arsN ? `<p style="margin-top:12px"><button id="amore">Ver más</button></p>` : '') : only && !q ? '<p>No tienes nada apuntado de este tipo.</p>' : '<p>Nada coincide. Prueba con otra palabra o quita los filtros.</p>';
}
/* ---------- what is missing and where to look ---------- */
const routeB = () => route.map(x => x.now ? { n: 'La de Configurar: ' + nm(B.gun), b: B } : x);
/* Every gun brings its factory parts, so a part taken off one gun can serve another.
   For owned guns those parts may already be written down, hence the maximum and not the sum. */
function missingFor(L) {
  const need = {}, extra = {}, mine = {}, show = {}, guns = {}, add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  for (const { b } of L) {
    const f = factory(b.gun).parts; add(need, b.gun); add(show, b.gun); add(guns, b.gun); const owned = guns[b.gun] <= (ars[b.gun] || 0);
    for (const p of Object.values(f)) add(owned ? mine : extra, p);
    for (const s in b.parts) { add(need, b.parts[s]); if (b.parts[s] !== f[s]) add(show, b.parts[s]); }
    if (b.mag) { add(need, b.mag); add(show, b.mag); }
  }
  const lack = {}; for (const k in need) { const n = need[k] - Math.max(ars[k] || 0, mine[k] || 0) - (extra[k] || 0); if (n > 0) lack[k] = n; }
  const sum = o => Object.values(o).reduce((a, x) => a + x, 0); return { lack, show, total: sum(show), left: sum(lack) };
}
const zone = p => p.startsWith('Armerías') ? 'Armerías' : p.startsWith('Bases') ? 'Bases y excedentes del ejército' : p.startsWith('Tiendas de excedentes') ? 'Tiendas de excedentes militares' : p;
function spots(f) { /* zone -> [rarity rank, rarity text, exact place] */
  const m = new Map(), put = (p, r, t) => { const z = zone(p); if (!m.has(z) || m.get(z)[0] < r) m.set(z, [r, t, p]); };
  for (const l of LOOT[f] || []) { const r = RAR[l.rarity] || [l.rarity, 0]; put(PLACE[l.container] || l.container, r[1], r[0].toLowerCase()); }
  if (own(DB.K.HomeGuns.hand, f) || own(DB.K.HomeGuns.long, f)) put('Viviendas, como arma del dueño', 1, ''); return m;
}
/* go first where most of what is left can turn up; ties go to the place where it is easier */
function planRoute(lack) {
  const left = new Map(Object.keys(lack).map(f => [f, spots(f)])), stops = [], none = []; for (const [f, m] of left) if (!m.size) { none.push(f); left.delete(f); }
  while (left.size) {
    const z = {}; for (const [f, m] of left) for (const [p, r] of m) { z[p] ||= { p, l: [], v: 0 }; z[p].l.push(f); z[p].v += r[0]; }
    const best = Object.values(z).sort((a, b) => b.l.length - a.l.length || b.v - a.v || a.p.localeCompare(b.p, 'es'))[0];
    stops.push({ p: best.p, l: best.l.map(f => { const m = left.get(f), here = m.get(best.p), e = [...m].sort((a, b) => b[1][0] - a[1][0])[0]; return { f, here, easier: e[1][0] > here[0] ? [e[0], e[1][1]] : null }; }).sort((a, b) => b.here[0] - a.here[0]) }); for (const f of best.l) left.delete(f);
  }
  return { stops, none };
}
function drawRoute() {
  const L = routeB(), M = missingFor(L), P = planRoute(M.lack), name = f => esc(nm(f)) + (M.lack[f] > 1 ? ` <span class="note">(${M.lack[f]})</span>` : '');
  $('rlist').innerHTML = L.map((x, i) => `<p class="line"><span>${esc(x.n)}</span><button data-rdel="${i}" aria-label="Quitar de la ruta ${esc(x.n)}">Quitar</button></p>`).join('') || '<p>No has elegido ningún arma. Añade una aquí abajo.</p>';
  const opts = [...(route.some(x => x.now) ? [] : [['@now', 'La de Configurar: ' + nm(B.gun)]]), ...saves.map((s, i) => ['#' + i, 'Guardada: ' + s.n]), ...rec.out.map((x, i) => ['@rec' + i, `Recomendada: ${nm(x.b.gun)}, ${x.t[0].toLowerCase() + x.t.slice(1)}`])];
  $('raddl').hidden = !opts.length; $('radd').innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  const row = (f, d) => `<div class="item got">${icon(f)}<div><b>${name(f)}</b><ul>${d.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div><button data-got="${esc(f)}" aria-label="Ya tengo ${esc(nm(f))}">Ya la tengo</button></div>`;
  const am = [...new Set(L.map(x => x.b.ammo).filter(Boolean))];
  $('rroute').innerHTML = !L.length ? '' : `<p class="hbig"><b>${M.total - M.left}</b> de ${M.total} ${M.left ? 'cosas ya las tienes' : 'cosas. Lo tienes todo'}</p>` + (M.left ? '<ol class="stops">' + P.stops.map(s => `<li><h3>${esc(s.p)}</h3><p class="note">${s.l.length === 1 ? 'Aquí puede salir 1 cosa de las que faltan' : `Aquí pueden salir ${s.l.length} cosas de las que faltan`}</p>` + s.l.map(x => row(x.f, [[x.here[1] && x.here[1][0].toUpperCase() + x.here[1].slice(1), x.here[2] !== s.p ? x.here[2] : ''].filter(Boolean).join('. ') || 'Puede salir aquí', ...(x.easier ? [`Más fácil en: ${x.easier[0]}${x.easier[1] ? ` (${x.easier[1]})` : ''}`] : [])])).join('') + '</li>').join('') + '</ol>' + (P.none.length ? '<h3>Sin un sitio concreto</h3>' + P.none.map(f => row(f, places(f).length ? places(f) : ['No aparece suelto en las tablas de botín del mod'])).join('') : '') : '') +
    (am.length ? `<h3>Munición que usan</h3>` + am.map(f => `<div class="item">${icon(f)}<div>${esc(ammoName(f))}<ul><li>${esc(places(f)[0] || 'Se fabrica en la prensa de recarga')}</li></ul></div></div>`).join('') : '') + '<p class="note" style="margin-top:12px">Un arma encontrada cuenta como si trajera sus piezas de fábrica. El mod dice en qué tipo de sitio puede salir cada cosa, no en qué edificio, así que nada es seguro.</p>';
}
const keepRoute = () => { store.set('route', route); drawRoute(); };
/* ---------- what to take: the best owned kit within a weight ---------- */
/* Weights as in the game: a gun is its parts plus the magazine inside plus every round; what is in your hands counts 30 %,
   hung on you 70 %, and what goes in a worn bag loses the bag's reduction. */
const HOLD = { hand: ['En las manos', .3], hung: ['Colgada o en funda', .7], bag: ['Guardada', 1] }, BAGS = [0, 30, 50, 60, 65, 70, 80, 85], CARRY = [.8, .9, 1.07, 1.24, 1.41, 1.58, 1.75, 1.92, 2.09, 2.26, 2.5];
const PLAN = { goal: 'equil', kg: 5, n: 90, hold: 'hand', bag: 0, two: false };
const planOf = x => { x = x && typeof x === 'object' ? x : {}; return { goal: own(GOAL, x.goal) ? x.goal : 'equil', kg: clamp(x.kg, .5, 50, 5), n: Math.round(clamp(x.n, 1, 999, 90)), hold: own(HOLD, x.hold) ? x.hold : 'hand', bag: BAGS.includes(+x.bag) ? +x.bag : 0, two: x.two === true }; };
const trip = planOf(store.get('plan') || PLAN), rounds = {}; { const r = store.get('ammo') || {}; for (const f in r) if (own(r, f) && own(DB.ammo, f)) { const n = Math.floor(clamp(r[f], 0, 9999, 0)); if (n) rounds[f] = n; } }
const maxKg = () => Math.floor(8 * CARRY[ch.strength] + 1e-6), W1 = f => DB.items[f]?.Weight || 0, sumO = o => Object.values(o).reduce((a, x) => a + x, 0);
/* what is left to use: a second gun cannot take what the first one has */
const pool = used => ({ part: f => (ars[f] || 0) - (used.item[f] || 0), noted: Object.keys(rounds).length > 0, ammo: f => (rounds[f] || 0) - (used.ammo[f] || 0) });
/* magazines you can count on for this build; with none written down, the one the gun came with */
function magsFor(b, P, used) {
  if (!b.mag) return [];
  const all = E.magazines(DB, b.gun, b.parts), L = all.map(f => ({ f, n: P.part(f), cap: E.capacity(DB, b.gun, b.parts, f) || 0 })).filter(m => m.n > 0 && m.cap > 0); if (L.length || all.some(f => have1(f))) return L;
  const d = defMag(b.gun, b.parts); return d ? [{ f: d, n: 1, cap: E.capacity(DB, b.gun, b.parts, d) || 0, guess: true }] : [];
}
const gunKg = b => calc(b).stats.Weight;
/* fills magazines first, then loose rounds, until the rounds, the weight or the amount asked for run out */
function fill(b, P, max, want, hold, first) {
  const w = W1(b.ammo), h = HOLD[hold][1] * (hold === 'bag' ? 1 - trip.bag / 100 : 1), k = 1 - trip.bag / 100, gun = gunKg(b), mags = magsFor(b, P), inner = b.mag ? mags.find(m => m.f === b.mag) : { cap: calc(b).capacity || 0, f: null };
  if (!inner) return null; let left = Math.min(want, P.noted ? P.ammo(b.ammo) : Infinity), kg = (gun + (inner.f ? W1(inner.f) : 0)) * h; if (kg > max + 1e-9) return null;
  const fits = (n, each) => each <= 0 ? n : Math.max(0, Math.min(n, Math.floor((max - kg) / each + 1e-9))), rows = [];
  const inN = fits(Math.min(inner.cap, left), w * h); if (inN < 1) return null; kg += inN * w * h; left -= inN; const load = { gun: b.gun, raw: gun + (inner.f ? W1(inner.f) : 0) + inN * w, kg, mag: inner.f, n: inN, cap: inner.cap };
  if (!first) { const L = mags.map(m => ({ ...m, n: m.n - (m.f === inner.f ? 1 : 0) })).filter(m => m.n > 0).sort((a, c) => (c.f === inner.f) - (a.f === inner.f) || c.cap - a.cap);
    for (const m of L) for (let i = 0; i < m.n && left > 0; i++) { const room = max - kg - W1(m.f) * k; if (room < w * k) break; const n = fits2(room, w * k, Math.min(m.cap, left)); if (n < 1) break; const r = W1(m.f) + n * w; kg += r * k; left -= n; const same = rows.find(x => x.f === m.f && x.each === n); same ? (same.c++, same.raw += r, same.kg += r * k) : rows.push({ f: m.f, c: 1, each: n, cap: m.cap, raw: r, kg: r * k }); }
    const n = fits(left, w * k); if (n > 0) { rows.push({ f: b.ammo, loose: true, c: n, raw: n * w, kg: n * w * k }); kg += n * w * k; left -= n; } }
  const got = inN + rows.reduce((a, r) => a + (r.loose ? r.c : r.c * r.each), 0); return { load, rows, kg, got, guess: !!inner.guess, short: P.noted && got < want && got >= P.ammo(b.ammo), asked: want };
}
const fits2 = (room, each, n) => each <= 0 ? n : Math.min(n, Math.floor(room / each + 1e-9));
const useUp = (used, b, F) => { const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; }; add(used.item, b.gun); for (const p of Object.values(b.parts)) add(used.item, p); if (F.load.mag) add(used.item, F.load.mag); for (const r of F.rows) if (!r.loose) add(used.item, r.f, r.c); add(used.ammo, b.ammo, F.got); return used; };
/* the best way to set one gun up with what is left */
function planGun(g, used, o) {
  const f = factory(g), std = new Set(Object.values(f.parts)), P = pool(used), w = GOAL[trip.goal][3], D = GOAL[trip.goal][2], want = o.want;
  const may = x => own(DB.ammo, x) ? !P.noted || P.ammo(x) > 0 : (std.has(x) && !(have1(x) && used.item[x] && P.part(x) < 1)) || P.part(x) > 0 || (x === f.mag && !have1(x));
  const sc = b => {
    const m = measure(b, D), h = HOLD[o.hold][1] * (o.hold === 'bag' ? 1 - trip.bag / 100 : 1), min = (m.kg + (b.mag ? W1(b.mag) : 0) + W1(b.ammo)) * h, bad = Object.values(b.parts).filter(x => !may(x)).length;
    return points(m, w) - .004 * changed(b, f).length - 1000 * (m.r.missing.length + bad + (b.ammo && may(b.ammo) ? 0 : 1) + (b.mag && !may(b.mag) ? 1 : 0) + (min > o.max ? 1 + min - o.max : 0));
  };
  let starts = [f]; for (const s of plat(g).slots) if (f.parts[s.id] && !may(f.parts[s.id])) { const p = { ...f.parts }; delete p[s.id]; starts = [{ ...f, parts: p }]; }
  const kits = [...new Set([E.caliberOf(DB, g, f.parts), ...plat(g).slots.flatMap(s => E.candidates(DB, g, f.parts, s.id)).filter(c => DB.parts[c.fullType].setsCaliber && may(c.fullType)).map(c => DB.parts[c.fullType].setsCaliber)])];
  let best = null; const consider = x => { if (x.s <= -500) return; const F = fill(x.b, P, o.max, want, o.hold, o.first); if (!F) return; const s = x.s + .35 * Math.log(F.got / want); if (!best || s > best.s) best = { b: x.b, f, F, s }; };
  if (P.noted) { const L = Object.keys(rounds).filter(a => P.ammo(a) > 0 && kits.includes(DB.ammo[a].caliber)); if (!L.length) return null; starts = L.filter(a => DB.ammo[a].caliber === E.caliberOf(DB, g, starts[0].parts)).map(a => ({ ...starts[0], ammo: a })); if (!starts.length) starts = [f]; }
  /* one search, then every owned ammunition of that calibre and every magazine on the result */
  const x = starts.map(b => ({ b, s: sc(b) })).sort((a, b) => b.s - a.s)[0], c = climb(x.b, sc, may), cb = E.caliberOf(DB, c.b.gun, c.b.parts), am = P.noted ? Object.keys(rounds).filter(a => DB.ammo[a].caliber === cb && P.ammo(a) > 0) : [c.b.ammo], mg = c.b.mag ? magsFor(c.b, P).map(m => m.f) : [null];
  for (const a of am) for (const m of mg) { const b = { ...c.b, ammo: a, mag: m }; consider({ b, s: sc(b) }); } return best;
}
let planOut = null, planRun = 0, planT = 0;
function runPlan(done) {
  const id = ++planRun, G = Object.keys(ars).filter(f => kindOf(f) === 'gun'), out = []; clearTimeout(planT); $('pout').setAttribute('aria-busy', 'true'); if (!G.length) { planOut = null; showPlan('none'); return done?.(); }
  const u0 = () => ({ item: {}, ammo: {} }), jobs = G.map(g => () => { const x = planGun(g, u0(), { max: trip.kg, want: trip.n, hold: trip.hold }); if (x) out.push(x); }); let i = 0, second = null, seconds = [];
  const step = () => { if (id !== planRun) return; const t0 = performance.now(); while (i < jobs.length && performance.now() - t0 < 30) jobs[i++]();
    if (i < jobs.length) { $('pstate').textContent = `Comparando lo que tienes: ${i} de ${jobs.length}…`; planT = setTimeout(step); return; }
    if (!second) { out.sort((a, b) => b.s - a.s); second = []; if (trip.two && out.length) for (const a of out.slice(0, 3)) for (const g of G) if (g !== a.b.gun || ars[g] > 1) jobs.push(() => { const lite = fill(a.b, pool(u0()), trip.kg, Math.min(trip.n, calc(a.b).capacity || 1), trip.hold, true); if (!lite) return; const used = useUp(u0(), a.b, lite), x = planGun(g, used, { max: trip.kg - lite.kg, want: Math.max(1, Math.min(60, Math.round(trip.n / 3))), hold: 'hung' }); if (!x) return; const F = fill(a.b, pool(useUp(u0(), x.b, x.F)), trip.kg - x.F.kg, trip.n, trip.hold); if (F) seconds.push({ a: { ...a, F }, x, s: a.s - .35 * Math.log(a.F.got / a.F.asked) + .35 * Math.log(F.got / F.asked) + .3 * x.s + (E.gunClass(DB, x.b.gun, DB.guns[x.b.gun].caliber) === E.gunClass(DB, a.b.gun, DB.guns[a.b.gun].caliber) ? 0 : .3) }); }); if (i < jobs.length) { planT = setTimeout(step); return; } }
    seconds.sort((a, b) => b.s - a.s); planOut = !out.length ? { l: [] } : seconds.length ? { l: [seconds[0].a, seconds[0].x] } : { l: [out[0]], alone: trip.two }; planOut.other = out.map(x => x.b.gun).filter(g => !planOut.l.some(x => x.b.gun === g)).slice(0, 3); showPlan(); done?.(); };
  planT = setTimeout(step);
}
let planW = 0; const planSoon = () => { clearTimeout(planW); planW = setTimeout(() => { if (tab === 'arsenal') runPlan(); }, 250); };
function showPlan(none) {
  const O = $('pout'), n2 = x => num(x, 2); O.removeAttribute('aria-busy'); $('pstate').textContent = '';
  if (none) { O.innerHTML = '<p>Apunta arriba al menos un arma y te preparo el equipo.</p>'; return; }
  if (!planOut.l.length) { O.innerHTML = `<p class="warn">Con lo que has apuntado no sale ningún equipo que pese ${n2(trip.kg)} o menos${Object.keys(rounds).length ? ' y use las balas que tienes' : ''}. Sube el peso o revisa tus balas y piezas.</p>`; return; }
  const all = planOut.l.reduce((a, x) => a + x.F.kg, 0), raw = planOut.l.reduce((a, x) => a + x.F.load.raw + x.F.rows.reduce((t, r) => t + r.raw, 0), 0);
  O.innerHTML = `<p class="hbig"><b>${n2(all)}</b> de ${n2(trip.kg)} de peso</p><div class="pbar"><i style="width:${Math.min(100, all / trip.kg * 100).toFixed(1)}%"></i></div><p class="note">En la báscula son ${n2(raw)}, pero el juego cuenta menos por lo que llevas en las manos${trip.two ? ', colgado' : ''}${trip.bag ? ' o en la mochila' : ''}. Con Fuerza ${ch.strength} cargas ${maxKg()} en total, contando ropa y todo lo demás.</p>${planOut.alone ? '<p class="warn">No cabe o no tienes una segunda arma que puedas cargar.</p>' : ''}` +
    planOut.l.map((x, i) => {
      const { b, f, F } = x, m = measure(b, GOAL[trip.goal][2]), sh = m.pel ? 'cartuchos' : 'balas', put = changed(b, f).filter(s => s[0] !== '@' && b.parts[s] && b.parts[s] !== f.parts[s]).map(s => nm(b.parts[s])), off = changed(b, f).filter(s => s[0] !== '@' && !b.parts[s] && f.parts[s]).map(s => nm(f.parts[s])), on = Object.entries(b.tg).flatMap(([s, t]) => (DB.parts[b.parts[s]]?.toggles || []).filter(z => t[z.id]).map(z => tr(z.label)));
      const row = (ic, t, d, w, k) => `<li>${icon(ic)}<span><b>${t}</b><small>${d}</small></span><span class="pk">${n2(k)}<small>pesa ${n2(w)}</small></span></li>`;
      return `<article class="rcard"><h2>${planOut.l.length > 1 ? ['Arma principal', 'Segunda arma'][i] : 'Tu mejor equipo'}</h2><div class="rpic"><span>${pic(b, 'A', 330, 130, 1.6)}</span></div><h3>${esc(nm(b.gun))}</h3><p class="note">${esc(ammoName(b.ammo))}. En total, ${F.got} ${F.got === 1 ? sh.slice(0, -1) : sh}. Acierto a ${GOAL[trip.goal][2]} casillas: ${Math.round(m.hit * 100)} %.</p>
      <ul class="rparts">${row(b.gun, `El arma cargada con ${F.load.n}`, `${HOLD[i ? 'hung' : trip.hold][0]}${F.load.mag ? '. Lleva puesto: ' + esc(nm(F.load.mag)) : ''}`, F.load.raw, F.load.kg)}${F.rows.map(r => r.loose ? row(r.f, `${r.c} ${r.c === 1 ? sh.slice(0, -1) + (m.pel ? ' suelto' : ' suelta') : sh + (m.pel ? ' sueltos' : ' sueltas')}`, esc(ammoName(r.f)), r.raw, r.kg) : row(r.f, `${r.c} × ${esc(nm(r.f))}`, `Con ${r.each}${r.each < r.cap ? ` de ${r.cap}` : ''} ${sh}${r.c > 1 ? ' cada uno' : ''}`, r.raw, r.kg)).join('')}</ul>
      ${put.length ? `<p><b>Ponle:</b> ${esc(joinY(put))}.</p>` : ''}${off.length ? `<p><b>Quítale:</b> ${esc(joinY(off))}.</p>` : ''}${on.length ? `<p><b>Activa:</b> ${esc(joinY(on))}.</p>` : ''}${F.guess ? '<p class="note">No has apuntado cargadores para esta arma: cuento solo con el que suele traer.</p>' : ''}${F.short ? `<p class="note">No tienes más ${sh} de este tipo.</p>` : ''}
      <button class="main" data-popen="${i}">Abrir en Configurar</button><button data-psim="${i}">Probar en el simulador</button></article>`; }).join('') +
    (planOut.other.length && !trip.two ? `<p class="note">Detrás quedan: ${esc(joinY(planOut.other.map(nm)))}.</p>` : '') + (Object.keys(rounds).length ? '' : '<p class="note">No has apuntado balas, así que supongo que tienes todas las que hacen falta. Apúntalas en «Balas que tengo» para que salga con lo tuyo.</p>');
}
function drawAmmoHave() {
  const C = new Set(); for (const g in ars) if (kindOf(g) === 'gun') { const p = factory(g).parts; C.add(String(E.caliberOf(DB, g, p))); for (const s of plat(g).slots) for (const c of E.candidates(DB, g, p, s.id)) if (DB.parts[c.fullType].setsCaliber && have1(c.fullType)) C.add(String(DB.parts[c.fullType].setsCaliber)); }
  const L = Object.keys(DB.ammo).filter(a => C.has(String(DB.ammo[a].caliber)) || rounds[a]).sort((a, b) => String(DB.ammo[a].caliber).localeCompare(String(DB.ammo[b].caliber), 'es', { numeric: true }) || !!DB.ammo[a].crafted - !!DB.ammo[b].crafted), n = sumO(rounds);
  $('pbalt').textContent = n ? plural(n, 'apuntada', 'apuntadas') : 'ninguna apuntada'; $('pbal').innerHTML = L.length ? '<div class="stks">' + L.map(a => `<div class="stk">${icon(a)}<span><b>${esc(ammoName(a))}</b></span><input type="number" class="pn" min="0" max="9999" inputmode="numeric" data-pa="${esc(a)}" value="${rounds[a] || 0}" aria-label="Cuántas tengo: ${esc(ammoName(a))}"></div>`).join('') + '</div>' : '<p>Aquí saldrán las balas que usan las armas que apuntes.</p>';
}
function drawPlanAsk() {
  const opt = (L, v) => L.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${t}</option>`).join('');
  $('pgoal').innerHTML = opt(Object.entries(GOAL).map(([k, g]) => [k, g[0]]), trip.goal); $('phold').innerHTML = opt(Object.entries(HOLD).map(([k, h]) => [k, h[0]]), trip.hold); $('pbag').innerHTML = opt(BAGS.map(b => [b, b ? `Mochila que quita ${b} %` : 'Sin mochila']), trip.bag); $('pkg').value = trip.kg; $('pn').value = trip.n; $('ptwo').checked = trip.two;
}
let planG = ''; function drawPlan() { const k = Object.keys(ars).filter(f => kindOf(f) === 'gun' || DB.parts[f]?.setsCaliber).join(); if (k !== planG || !$('pbal').innerHTML) { planG = k; drawAmmoHave(); } drawPlanAsk(); planSoon(); }
{ const H = $('t-arsenal'), S = () => { store.set('plan', trip); planSoon(); };
  H.addEventListener('input', e => { const t = e.target; if (t.dataset.pa) { const n = Math.floor(clamp(t.value || 0, 0, 9999, 0)); if (n) rounds[t.dataset.pa] = n; else delete rounds[t.dataset.pa]; store.set('ammo', rounds); const c = sumO(rounds); $('pbalt').textContent = c ? plural(c, 'apuntada', 'apuntadas') : 'ninguna apuntada'; planSoon(); } else if (t.id === 'pkg' && t.value) { trip.kg = clamp(t.value, .5, 50, trip.kg); S(); } else if (t.id === 'pn' && t.value) { trip.n = Math.round(clamp(t.value, 1, 999, trip.n)); S(); } });
  H.addEventListener('change', e => { const t = e.target; if (t.dataset.pa) t.value = rounds[t.dataset.pa] || 0; else if (t.id === 'pkg') t.value = trip.kg; else if (t.id === 'pn') t.value = trip.n; else if (t.id === 'pgoal') { trip.goal = t.value; S(); } else if (t.id === 'phold') { trip.hold = t.value; S(); } else if (t.id === 'pbag') { trip.bag = +t.value; S(); } else if (t.id === 'ptwo') { trip.two = t.checked; S(); } });
  H.addEventListener('click', e => { const d = e.target.closest('button')?.dataset, i = d?.popen ?? d?.psim; if (i === undefined || !planOut?.l[i]) return; push(); B = structuredClone(planOut.l[i].b); open = null; draw(); go(d.psim !== undefined ? 'simular' : 'config'); scrollTo(0, 0); }); }
/* ---------- backup ---------- */
const SAVED = ['build', 'saves', 'char', 'duel', 'stock', 'arsenal', 'route', 'ammo', 'plan']; let incoming = null;
const pack = () => ({ app: 'armeria-gunsmith-1993', v: 1, date: new Date().toISOString(), data: Object.fromEntries(SAVED.map(k => [k, store.get(k)])) });
function readPack(t) {
  let x; try { x = JSON.parse(t); } catch { return null; } if (!x || x.app !== 'armeria-gunsmith-1993' || typeof x.data !== 'object' || !x.data) return null;
  const d = x.data, size = o => o && typeof o === 'object' ? Object.keys(o).length : 0, when = new Date(x.date);
  return { data: d, say: `Copia ${isNaN(when) ? 'sin fecha' : 'del ' + when.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}. Trae ${joinY([plural(size(d.saves), 'arma guardada', 'armas guardadas'), plural(size(d.arsenal), 'objeto distinto en tu arsenal', 'objetos distintos en tu arsenal'), plural(size(d.stock), 'material de munición', 'materiales de munición'), plural(size(d.ammo), 'tipo de balas', 'tipos de balas'), d.char ? 'tu personaje' : 'ningún personaje'])}.` };
}
/* values are checked by the normal start-up code, the same as anything else in storage */
function restore(d) { const before = SAVED.map(k => [k, store.get(k)]); for (const k of SAVED) store.set(k, own(d, k) ? d[k] : null); if (SAVED.every(k => JSON.stringify(store.get(k)) === JSON.stringify(own(d, k) ? d[k] : null))) return true; for (const [k, v] of before) store.set(k, v); return false; }
function backState(p, msg) { incoming = p; $('bask').hidden = !p; $('bsay').textContent = p ? p.say : msg || ''; }
function drawArs() { arsSum(); drawArsList(); drawRoute(); drawPlan(); }
{ const H = $('t-arsenal');
  H.addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if (d.ak) { const i = d.ak.lastIndexOf('|'), f = d.ak.slice(0, i); if (d.ak.slice(i + 1) === '1' && kindOf(f) === 'gun') gain(f); else setArs(f, (ars[f] || 0) + +d.ak.slice(i + 1)); }
    else if (b.id === 'amore') { arsN += 60; drawArsList(); }
    else if (d.rdel) { route.splice(+d.rdel, 1); keepRoute(); }
    else if (b.id === 'raddb') { const v = $('radd').value; if (!v) return; route.push(v === '@now' ? { now: true } : { n: $('radd').selectedOptions[0].textContent, b: copyB(fromPick(v)) }); keepRoute(); }
    else if (b.id === 'bsave') { const u = URL.createObjectURL(new Blob([JSON.stringify(pack())], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `armeria-gunsmith-copia-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); toast('Copia creada. Búscala en tus descargas.'); }
    else if (b.id === 'bload') $('bfile').click();
    else if (b.id === 'bno') backState(null, 'No se ha cambiado nada.');
    else if (b.id === 'byes' && incoming) { if (restore(incoming.data)) { history.replaceState(null, '', location.pathname + location.search); location.reload(); } else backState(null, 'No se ha podido recuperar: el navegador no deja guardar datos. No se ha cambiado nada.'); } });
  H.addEventListener('input', e => { const t = e.target; if (t.dataset.a) setArs(t.dataset.a, t.value || 0); else if (t.id === 'aq') { arsN = 30; drawArsList(); } });
  H.addEventListener('change', async e => { const t = e.target; if (t.dataset.a) t.value = ars[t.dataset.a] || 0; else if (t.id === 'ak' || t.id === 'aonly') { arsN = 30; drawArsList(); }
    else if (t.id === 'bfile') { const f = t.files[0]; t.value = ''; if (!f) return; const p = f.size > 5e6 ? null : readPack(await f.text()); backState(p, 'Ese archivo no es una copia de esta web. No se ha cambiado nada.'); } });
}
$('aask').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'askyes') { for (const p of Object.values(factory($('aask').dataset.gun).parts)) setArs(p, (ars[p] || 0) + 1); toast('Piezas de fábrica apuntadas.'); } $('aask').hidden = true; });
const TAB = { arsenal: drawArs, recomendar: () => runRec(), config: () => { drawShop(); drawBench(); drawChart(); }, comparar: () => { syncEdit(); drawDuel(); drawCmp(); }, simular: () => drawSim(), municion: drawAmmo, fabricar: drawFab, donde: drawLoot };
let tab = 'config';
/* ---------- phone bar ---------- */
const sheet = on => { $('msheet').hidden = !on; $('mmore').setAttribute('aria-expanded', !!on); };
function markBar(t) { sheet(false); let hit = false; for (const b of document.querySelectorAll('#mnav [data-tab],#msheet [data-tab]')) { const on = b.dataset.tab === t; on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); if (on && b.closest('#mnav')) hit = true; } hit ? $('mmore').removeAttribute('aria-current') : $('mmore').setAttribute('aria-current', 'true'); }
$('mmore').onclick = () => { const on = $('msheet').hidden; sheet(on); if (on) $('msheet').querySelector('button').focus({ preventScroll: true }); };
document.addEventListener('pointerdown', e => { if (!e.target.closest('#msheet,#mmore')) sheet(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('msheet').hidden) { sheet(false); $('mmore').focus(); } });
function go(t) { tab = t; markBar(t); $('aask').hidden = true; for (const b of $('tabs').children) b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== 't-' + t; TAB[t]?.(); scrollTo(0, 0); }
const fromPick = v => v === '@now' ? B : v.startsWith('@rec') ? rec.out[+v.slice(4)].b : v[0] === '#' ? saves[+v.slice(1)].b : factory(v);
function pickGun(v) { const k = duel.pick; if (k) { duel.pick = null; setSide(k, fromPick(v)); $('dlg').close(); drawDuel(); document.querySelector(`[data-dpick="${k}"]`).focus({ preventScroll: true }); return; } push(); B = v[0] === '#' ? structuredClone(saves[+v.slice(1)].b) : factory(v); open = null; $('dlg').close(); go('config'); draw(); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) go(d.tab);
  else if (d.open) openSlot(d.open);
  else if (b.id === 'back') openSlot(open);
  else if (d.act) {
    const id = open, now = d.act === 'part' ? B.parts[id] || '' : B[d.act]; open = null;
    if (now === d.v) shut(false); else if (d.act === 'part') setPart(id, d.v || null); else { push(); B = { ...B, [d.act]: d.v }; draw(); }
    document.querySelector(`.bench .sq[data-open="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }
  else if (d.s) { const [k, n] = d.s.split('|'), box = '#' + b.closest('[id]').id; ch[k] = Math.min(10, Math.max(0, ch[k] + +n)); charChanged(true); if (tab === 'fabricar') drawFab(); if (tab === 'recomendar') runRec(); if (tab === 'simular') drawSim(); if (tab === 'comparar') { drawDuel(); drawCmp(); } (document.querySelector(`${box} [data-s="${d.s}"]:not(:disabled)`) || document.querySelector(`${box} [data-s^="${k}|"]:not(:disabled)`))?.focus({ preventScroll: true }); }
  else if (d.rg) { rec.goal = d.rg; rec.dist = GOAL[d.rg][2]; runRec(); document.querySelector(`[data-rg=${d.rg}]`).focus({ preventScroll: true }); }
  else if (d.rm) { rec.mode = d.rm; runRec(); document.querySelector(`[data-rm=${d.rm}]`).focus({ preventScroll: true }); }
  else if (d.rno) { rec.no.add(d.rno); $('rmored').open = true; toast('Descartada. Puedes volver a permitirla en Más opciones.'); runRec(); }
  else if (d.ryes) { rec.no.delete(d.ryes); runRec(); }
  else if (d.ropen) { push(); B = structuredClone(rec.out[+d.ropen].b); open = null; go('config'); draw(); toast('Montada. Pulsa Deshacer para volver a la que tenías.'); }
  else if (d.got) gain(d.got);
  else if (b.id === 'toroute') { if (!route.some(x => x.now)) { route.unshift({ now: true }); store.set('route', route); } go('arsenal'); $('routeh').scrollIntoView({ block: 'start' }); }
  else if (d.rcmp) sendDuel(rec.out[+d.rcmp].b);
  else if (b.id === 'tocmp') { if (duel.edit) go('comparar'); else sendDuel(B); }
  else if (d.dput) { const [k, v] = d.dput.split('|'); setSide(k, fromPick(v)); drawDuel(); toast(`${nm(duel[k].gun)}: puesta en ${SIDE[k]}.`); if (duel.a && duel.b) $('duelh').scrollIntoView({ block: 'start' }); }
  else if (d.dpick) { duel.pick = d.dpick; $('dlg').showModal(); drawGrid(); $('dlg').scrollTop = 0; }
  else if (d.dedit) { push(); B = copyB(duel[d.dedit]); duel.edit = d.dedit; open = null; go('config'); draw(); editBar(); }
  else if (b.id === 'editback') go('comparar');
  else if (b.id === 'dswap') { [duel.a, duel.b] = [duel.b, duel.a]; keepDuel(); drawDuel(); }
  else if (b.id === 'better') { rec.mode = 'mine'; rec.gun = B.gun; go('recomendar'); }
  else if (d.fm) { fab.mode = d.fm; drawFab(); document.querySelector(`[data-fm=${d.fm}]`).focus({ preventScroll: true }); }
  else if (d.n) { fab.n = +d.n; $('fn').value = fab.n; drawFab(); }
  else if (b.id === 'tofab') { fab.mode = 'want'; fab.c = $('cal').value; go('fabricar'); }
  else if (d.pre) { Object.assign(ch, PRE[+d.pre][1]); charChanged(true); }
  else if (d.go) pickGun(d.go);
  else if (d.del) { saves.splice(+d.del, 1); store.set('saves', saves); drawGrid(); }
  else if (b.id === 'more') { lootN += 100; drawLoot(); }
});
$('dlg').onclose = () => { duel.pick = null; };
$('pick').onclick = () => { duel.pick = null; $('dlg').showModal(); drawGrid(); };
$('dlgx').onclick = () => $('dlg').close();
$('undo').onclick = () => { if (past.length) { B = JSON.parse(past.pop()); draw(); } };
$('reset').onclick = () => { push(); B = factory(B.gun); draw(); toast('Arma de fábrica. Puedes deshacerlo.'); };
$('save').onclick = () => { const n = prompt('Nombre para guardar esta arma', nm(B.gun)); if (n && n.trim()) { saves.push({ n: n.trim().slice(0, 60), b: structuredClone(B) }); store.set('saves', saves); toast('Guardada en este navegador. La verás en Cambiar arma y en Comparar.'); } };
$('share').onclick = async () => { const u = location.href.split('#')[0] + '#b=' + btoa(JSON.stringify(B)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); try { await navigator.clipboard.writeText(u); toast(location.protocol === 'file:' ? 'Enlace copiado. Solo se abrirá en este ordenador mientras la web no esté publicada.' : 'Enlace copiado con esta configuración.'); } catch { prompt('Copia este enlace', u); } };
addEventListener('hashchange', () => { const b = fromHash(); if (b) { push(); B = b; go('config'); draw(); } });
document.addEventListener('pointerdown', e => { if (open && !e.target.closest('#slotp,.sq')) shut(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) shut(true); });
let held = null;
document.addEventListener('input', e => {
  const t = e.target, r = t.dataset?.r; if (!r) return; const v = +t.value, out = t.previousElementSibling?.querySelector('output');
  if (r.startsWith('z:')) return simInput(r.slice(2), v, out);
  if (r === 'y:dist') { ch.dist = v; out.textContent = SIT[0][5](v); charChanged(true); drawDuel(); drawCmp(); return; }
  if (r === 'x:dist') { rec.dist = v; out.textContent = SIT[0][5](v); runRec(200); return; }
  if (r.startsWith('c:')) { const k = r.slice(2), s = [...SIT, ...SRV].find(x => x[0] === k); ch[k] = v; out.textContent = s[5](v); charChanged(false); return; }
  if (held !== r) { push(); held = r; $('undo').disabled = false; }
  if (r.startsWith('b:')) { const k = r.slice(2); B = { ...B, [k]: v }; out.textContent = WEAR.find(x => x[0] === k)[5](v); }
  else if (r === 'magc') { B = { ...B, magc: v }; out.textContent = pct(v); }
  else { B = { ...B, cond: { ...B.cond, [r.slice(5)]: v } }; out.textContent = v + ' %'; }
  calcDraw(); store.set('build', B);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {}; held = null;
  if (d.c) { ch[d.c] = t.checked; if (d.c === 'dextrous' && t.checked) ch.thumbs = false; if (d.c === 'thumbs' && t.checked) ch.dextrous = false; if (d.c === 'eagle' && t.checked) ch.shortSighted = false; if (d.c === 'shortSighted' && t.checked) ch.eagle = false; for (const [x, y] of [['handloader', 'careless'], ['fast', 'slow']]) { if (d.c === x && t.checked) ch[y] = false; if (d.c === y && t.checked) ch[x] = false; } const box = t.closest('[id]:not(input)').id; charChanged(true); if (tab === 'fabricar') drawFab(); $(box)?.querySelector(`[data-c="${d.c}"]`)?.focus({ preventScroll: true }); }
  else if (d.f) { fab[d.f] = t.checked; drawFab(); document.querySelector(`[data-f="${d.f}"]`)?.focus({ preventScroll: true }); }
  else if (d.m) { ch[d.m] = +t.value; charChanged(false); }
  else if (t.id === 'tough') { ch.toughness = +t.value; charChanged(false); }
  else if (d.tg) { push(); const [s, i] = d.tg.split('|'); B = { ...B, tg: { ...B.tg, [s]: { ...B.tg[s], [i]: t.checked } } }; draw(); }
  else if (d.be) { push(); B = { ...B, be: { ...B.be, [d.be]: t.checked } }; draw(); }
  else if (t.id === 'unz') { push(); B = { ...B, unzeroed: t.checked }; draw(); }
  else if (t.id === 'goal') drawLevels(cR);
});
for (const id of ['chart', 'dchart']) { const g = $(id); g.addEventListener('pointermove', e => g._show?.(g._at(e))); g.addEventListener('pointerleave', () => g._show?.(ch.dist)); g.addEventListener('click', e => { if (!g._at) return; ch.dist = g._at(e); charChanged(true); if (tab === 'comparar') { drawDuel(); drawCmp(); } }); }
$('gq').oninput = $('gc').onchange = drawGrid; $('cmpq').oninput = $('cmpsort').onchange = drawCmp; $('cal').onchange = drawAmmo;
$('fcal').onchange = () => { fab.c = $('fcal').value; drawFab(); }; $('fn').oninput = () => { const v = Math.floor(+$('fn').value); if (v >= 1) { fab.n = Math.min(10000, v); drawFab(); } }; $('fn').onchange = () => { $('fn').value = fab.n; };
$('rgun').onchange = () => { rec.gun = $('rgun').value; runRec(); }; $('rtype').onchange = () => { rec.type = $('rtype').value; runRec(); }; $('rcal').onchange = () => { rec.cal = $('rcal').value; runRec(); }; $('reasy').onchange = () => { rec.easy = $('reasy').checked; runRec(); }; $('rmy').onchange = () => { rec.mine = $('rmy').checked; runRec(); }; $('rkeep').onchange = () => { rec.keep = $('rkeep').checked; runRec(); }; $('rkg').onchange = () => { rec.kg = clamp($('rkg').value || 0, 0, 50, 0); runRec(); };
$('lootq').oninput = $('lootp').onchange = () => { lootN = 60; drawLoot(); };

/* ---------- start ---------- */
$('cmpsort').innerHTML = COL.map(c => `<option value="${c[0]}" ${c[0] === 'hit' ? 'selected' : ''}>${c[1]}</option>`).join('');
$('cal').innerHTML = Object.keys(DB.calibers).filter(c => Object.values(DB.ammo).some(a => a.caliber === c)).map(c => `<option value="${esc(c)}">${esc(cal(c))}</option>`).join(''); $('cal').value = E.caliberOf(DB, B.gun, B.parts);
$('fcal').innerHTML = $('cal').innerHTML; if (!own(DB.calibers, fab.c)) fab.c = $('cal').value; $('fn').value = fab.n;
$('lootp').innerHTML = '<option value="">Todos</option>' + [...new Set(Object.values(PLACE))].map(p => `<option>${esc(p)}</option>`).join('');
{ const h = ['Opción', 'Por defecto', 'Rango', 'Qué hace']; $('sbx').innerHTML = `<thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>` + DB.sandbox.map(s => '<tr>' + [`<b>${esc(s.name)}</b>`, num(s.def), num(s.min) + ' a ' + num(s.max), esc(s.tip)].map((x, i) => `<td data-l="${h[i]}">${x}</td>`).join('') + '</tr>').join('') + '</tbody>'; }
rec.gun = B.gun; $('rgun').innerHTML = Object.keys(DB.guns).sort((a, b) => nm(a).localeCompare(nm(b), 'es')).map(g => `<option value="${esc(g)}">${esc(nm(g))}</option>`).join(''); $('rcal').innerHTML = '<option value="">Todos</option>' + $('cal').innerHTML; $('rcal').value = '';
$('rtype').innerHTML = '<option value="">Todas</option>' + Object.entries(DTXT).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
drawChar(); go('config'); draw();
const ro = new ResizeObserver(() => { if (tab === 'config') { drawBench(); drawChart(); } if (tab === 'comparar') drawDuel(); }); ro.observe($('chart')); ro.observe($('dchart')); ro.observe($('duelh')); ro.observe($('stage'));
const mq = matchMedia('(min-width:1100px)'), fit = () => $('listd').open = mq.matches; fit(); mq.onchange = fit;
/* ---------- shooting simulator ---------- */
/* Order and rolls as in the game (CombatManager, HandWeapon.checkJam, ISReloadWeaponAction, ISRackFirearm) and the mod's dud roll (Ammo.lua). */
const AIM = { torso: 'al torso', head: 'a la cabeza', limb: 'a brazos o piernas', any: 'sin precisar' };
const PARTN = { torso: 'torso', head: 'cabeza', limb: 'brazo o pierna' };
const sim = { aim: 'torso', n: 0, pel: 0, S: null, log: [], shots: 0, rnd: Math.random, x: 0, y: 0, free: true, stuck: '', mode: '', last: 0, down: 0, fast: false, sound: false };
function simP() {
  const r = calc(B), s = r.stats, it = itm(B), k = PZ.damageScale(r.projectiles > 1) * E.falloffMult(DB, r.shotClass, ch.dist), cap = r.capacity || 1, rev = !!it.ManuallyRemoveSpentRounds;
  const worn = r.gunCond < r.gunMax ? (r.gunMax - r.gunCond) / (8 * r.gunCond / r.gunMax) : 0, stuck = Math.max(1, 8 - ch.aiming * .5 + (ch.panic + ch.stress + ch.drunk) * 3 - (ch.dextrous ? 2 : 0) + (ch.thumbs ? 2 : 0)) + worn;
  return { r, cap, rev, chance: hitAt(B, r), hit: Math.min(1, (hitAt(B, r) + 1) / 100), crit: PZ.crit(s, it, ch, r.lowLight) / 100, cm: PZ.critMult(it), lo: Math.max(0, s.MinDamage) * k, hi: Math.max(0, s.MaxDamage) * k,
    jam: PZ.jam(s, it, r, ch) / 100, rack: PZ.jam(s, it, r, ch, true) / 100, dud: rev ? 0 : DB.ammo[B.ammo]?.dud || 0, stuck: Math.min(.95, stuck / 100),
    n: clamp(sim.n || cap, 1, cap, cap), pellets: r.projectiles, pel: r.projectiles > 1 ? clamp(sim.pel || Math.ceil(r.projectiles / 2), 1, r.projectiles, 1) : 1, H: PZ.health(ch.toughness), aim: sim.aim };
}
const life = P => { const R = sim.rnd; return ch.toughness === 4 ? .5 + R() * 3 + R() * .3 : P.H[0] + R() * .3; };
/* where a hit lands when you are not on a precise spot, zombie facing you */
function landing(crit) {
  const R = sim.rnd; if (R() < (R() < .5 ? 1 / 4 : 5 / 9)) return crit ? 'head' : 'torso';
  return crit && R() < .25 ? 'head' : R() < .4 ? 'torso' : 'limb';
}
/* getting the gun going again costs the round in the chamber, and the next one can jam too */
function unjam(P, S, ev) {
  const R = sim.rnd;
  for (let again = true; again;) { ev.jams++; do ev.racks++; while (!P.rev && R() < P.stuck); if (P.rev) return; S.left--; ev.lost++; again = S.left > 0 && R() < P.rack; }
}
function shoot(P, S) {
  const R = sim.rnd, ev = { hits: [], jams: 0, racks: 0, lost: 0 };
  if (P.dud && R() < P.dud) { ev.dud = true; unjam(P, S, ev); return ev; }
  S.left--;
  for (let i = 0; i < P.pel && S.hp > 0; i++) if (R() < P.hit) { const roll = P.lo + R() * (P.hi - P.lo), crit = R() < P.crit, part = P.aim === 'any' ? landing(crit) : P.aim, d = roll * (crit ? P.cm : 1) * (part === 'head' ? PZ.C.HEAD : part === 'limb' ? PZ.C.LIMB : 1); S.hp -= d; ev.hits.push({ d, crit, part }); }
  if (S.left > 0 && R() < (itm(B).RackAfterShoot ? P.rack : P.jam)) unjam(P, S, ev);
  return ev;
}
const MANY = 1000, LIMIT = 400;
function trial(P) { const S = { hp: life(P), left: P.n }; let used = 0, first = true; while (S.hp > 0 && used < LIMIT) { const a = S.left; shoot(P, S); used += a - S.left; if (S.hp > 0 && S.left < 1) { first = false; S.left = P.n; } } return { used, first: first && S.hp <= 0 }; }
function many(P) { const T = Array.from({ length: MANY }, () => trial(P)), u = T.map(t => t.used).sort((a, b) => a - b); return { u, mid: u[MANY / 2 - 1], bad: u[MANY * .9 - 1], first: T.filter(t => t.first).length / MANY }; }
const shell = () => E.caliberOf(DB, B.gun, B.parts) === '12' ? ['cartucho', 'cartuchos'] : ['bala', 'balas'], bul = n => plural(n, ...shell());
let T3 = null, T3try = false;
function newZombie(P, look = true) { const hp = life(P); sim.S = { hp, max: hp, left: P.n }; sim.log = []; sim.shots = 0; sim.stuck = ''; sim.down = 0; if (look) T3?.fresh(); }
function aimAt(part) { if (!T3) return; const [x, y] = T3.middle(part === 'any' ? 'torso' : part), h = T3.pick(x, y); const q = h && (part === 'any' || h.part === part) ? h : T3.spot(part) || { x, y }; sim.x = q.x; sim.y = q.y; sim.free = true; reticle(); }
/* ---- the two views ---- */
const CAR = 4.74, ZOOM = [.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5]; let vz = 0, view = 'front';
const screenPx = () => { const r = devicePixelRatio || 1, w = Math.round(screen.width * r), h = Math.round(screen.height * r); return w >= 1200 && w > h ? [w, h] : [1920, 1080]; };
/* tiles you see to every side with the camera still: a tile is 90.5 pixels sideways and 45.25 up at zoom 100 % */
const reach = z => { const [w, h] = screenPx(); return Math.floor(Math.min(w / 2 * z / 90.51, h / 2 * z / 45.25)); };
function drawView() {
  const on = !!T3, i = on && view === 'iso', [w, h] = screenPx(), used = on ? T3.setIso(i, vz, w, h) : 1, n = ch.dist / CAR; $('zview').hidden = !on; $('zstage').classList.toggle('iso', i); $('zzoom').hidden = !i;
  for (const b of $('zview').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.zv === view);
  $('zz').innerHTML = `<option value="0" ${vz ? '' : 'selected'}>Automático</option>` + ZOOM.map(z => `<option value="${z}" ${z === vz ? 'selected' : ''}>${num(z * 100, 0)} %</option>`).join('');
  $('zcap').innerHTML = `${SIT[0][5](ch.dist)}: ${n < .75 ? 'menos que el largo de un coche normal' : n < 1.25 ? 'más o menos el largo de un coche normal' : `como <b>${num(n, 1)} coches</b> normales en fila`}.` + (i ? (vz && used > vz ? ` Con zoom ${num(vz * 100, 0)} % no cabéis los dos: lo ves al <b>${num(used * 100, 0)} %</b>.` : '') + ` En tu pantalla (${w} × ${h}) y con zoom ${num(used * 100, 0)} %, sin mover la cámara ves <b>${reach(used)} casillas</b> hacia cualquier lado.` : '');
  if (on) { T3.me(OneHand() ? 'AimP' : 'AimR'); T3.warp(); if (sim.free) aimAt(sim.aim); }
}
const OneHand = () => { const i = itm(B); return i.SwingAnim ? i.SwingAnim === 'Handgun' : !i.RequiresEquippedBothHands && !i.TwoHandWeapon; };
function reticle() { const r = $('zret'); r.style.left = (sim.x + 1) * 50 + '%'; r.style.top = (1 - sim.y) * 50 + '%'; }
/* ---- sound: made here with noise, off until asked for ---- */
let AC = null;
function noise(len, freq, vol, type = 'lowpass', at = 0) { if (!sim.sound || !AC) return; const n = Math.ceil(AC.sampleRate * len), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime + at); }
const bang = P => { const r = P.r.stats.SoundRadius; if (r < 45) { noise(.12, 1400, .25); noise(.04, 3000, .1, 'highpass'); } else { const v = Math.min(.8, .3 + r / 350); noise(.45, 500 + r * 3, v); noise(.07, 2200, v * .5, 'highpass'); } };
const clack = (at = 0) => noise(.05, 1800, .3, 'highpass', at);

function drawSimAsk(P) {
  const w = 284, h = 120, g = geom(B, 'F', w, h, 2), L = GSLayers.layers(DB, B.gun, B.parts, B.mag).map(l => DB.box[l.name]).filter(Boolean), tip = L.sort((a, b) => b[2] - a[2])[0], mx = tip ? g.x + tip[2] * g.z : w - 8, my = tip ? g.y + (tip[1] + tip[3]) / 2 * g.z : h * .4;
  $('zgun').innerHTML = `<div class="rpic"><span id="zkick">${pic(B, 'F', w, h, 2)}<i id="zflash" style="left:${mx.toFixed(0)}px;top:${my.toFixed(0)}px"></i></span></div><h2>${esc(nm(B.gun))}</h2><p class="note">${esc(ammoName(B.ammo))}. Es la que tienes en Configurar.</p><button data-tab="config">Cambiar piezas o munición</button>`;
  $('zset').innerHTML = range('z:dist', SIT[0][1], SIT[0][2], SIT[0][3], SIT[0][4], ch.dist, SIT[0][5]) + (P.cap > 1 ? range('z:n', shell()[1] === 'balas' ? 'Balas cargadas' : 'Cartuchos cargados', 1, P.cap, 1, P.n, v => `${v} de ${P.cap}`) : '') +
    (P.pellets > 1 ? range('z:pel', 'Perdigones que llegan al zombi', 1, P.pellets, 1, P.pel, v => `${v} de ${P.pellets}`) + '<p class="note">Depende de la distancia y de cómo se abre el tiro. No se puede calcular aquí: elígelo tú.</p>' : '') +
    stepper('aiming', 'Puntería', 'Nivel de tu personaje') + `<div class="sel"><label for="ztough">Zombis</label><select id="ztough">${['Duros', 'Normales', 'Frágiles', 'Aleatorios'].map((x, i) => `<option value="${i + 1}" ${ch.toughness === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`;
  const M = P.r.fireModes.modes.filter(m => m !== 'Safe'); if (!M.includes(sim.mode)) sim.mode = M[0] || 'Single';
  $('zmodel').hidden = M.length < 2; $('zmode').innerHTML = M.map(m => `<option value="${m}" ${m === sim.mode ? 'selected' : ''}>${MODE[m][0].toUpperCase() + MODE[m].slice(1)}</option>`).join('');
}
function drawSimOne(P) {
  const S = sim.S, dead = S.hp <= 0, dry = !dead && S.left < 1, left = Math.max(0, S.hp);
  $('zhp').innerHTML = `<div class="zbar" role="img" aria-label="Vida del zombi: ${pct(left / S.max)}"><i style="width:${left / S.max * 100}%"></i></div><span>${dead ? 'Ha caído' : `Vida ${num(left)} de ${num(S.max)}`}</span>`;
  $('zammo').innerHTML = (P.n <= 60 ? `<span class="zrounds" aria-hidden="true">${'<i></i>'.repeat(S.left)}${'<i class="no"></i>'.repeat(Math.max(0, P.n - S.left))}</span>` : '') + `<b>${S.left}</b> de ${P.n}`;
  $('zfire').textContent = dead ? 'Otro zombi' : sim.stuck ? 'Desatascar' : dry ? 'Recargar' : 'Disparar';
  $('zmsg').hidden = !(dead || sim.stuck || dry); $('zmsg').innerHTML = dead ? `<b>Cae con ${bul(sim.shots)}</b>` : sim.stuck ? `<b>Se atasca</b>${sim.stuck}` : dry ? '<b>Sin munición</b>Pulsa para recargar' : '';
  $('zlog').innerHTML = sim.log.length ? sim.log.map(l => `<li class="${l.c || ''}">${l.t}</li>`).join('') : '<li class="note">Aún no has disparado.</li>';
}
function float(q, t, c) { const e = document.createElement('span'); e.className = 'zfl ' + c; e.innerHTML = t; e.style.left = clamp((q.x + 1) * 50, 6, 94, 50) + '%'; e.style.top = clamp((1 - q.y) * 50, 12, 90, 50) + '%'; $('zfloat').append(e); while ($('zfloat').children.length > 12) $('zfloat').firstChild.remove(); setTimeout(() => e.remove(), 1100); }
function again(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
function fireOne(P, pressed) {
  const S = sim.S, a = S.left, at = T3 ? T3.pick(sim.x, sim.y) : null, off = T3 && !at; if (T3) { P = { ...P, aim: at ? at.part : P.aim, hit: at ? P.hit : 0 }; }
  const ev = shoot(P, S); sim.shots += a - S.left; const n = `<b>${sim.shots}.</b> `, h = ev.hits, sum = h.reduce((t, x) => t + x.d, 0), cr = h.filter(x => x.crit).length, dead = S.hp <= 0;
  const clean = ev.jams ? (P.rev ? 'No pierdes nada al liberarla.' : `Pierdes ${bul(ev.lost)} al desatascar.`) : '';
  if (ev.dud) { sim.log.unshift({ c: 'dn', t: n + 'El cartucho no dispara. ' + clean }); sim.stuck = 'El cartucho no dispara. ' + clean; clack(); }
  else {
    sim.log.unshift({ c: h.length ? '' : 'miss', t: n + (!h.length ? off ? 'No apuntabas al zombi.' : 'Fallo.' : P.pel > 1 ? `${h.length} de ${P.pel} perdigones hacen <b>${num(sum)}</b> de daño${cr ? `, ${cr} con crítico` : ''}.` : `${h[0].crit ? '<b class="up">Crítico</b>' : 'Acierto'}, ${PARTN[h[0].part]}: <b>${num(sum)}</b> de daño.`) });
    if (ev.jams) { sim.log.unshift({ c: 'dn', t: 'Se atasca. ' + clean }); sim.stuck = clean; clack(.15); }
    bang(P); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { again($('zkick'), 'go'); T3?.kick(P.pel > 1 ? 2 : 1); } again($('zflash'), 'go');
    let first = null; const land = [], many = P.pellets > 1;
    if (T3) { for (const [i, x] of h.entries()) { const q = T3.spot(x.part, sim.x, sim.y, many ? .22 : i ? .1 : .025) || at; T3.wound(q, x.crit); land.push(q); first ||= q; } const lost = many ? Math.min(12, P.pellets - h.length) : h.length ? 0 : 1; for (let i = 0; i < lost; i++) { const q = T3.stray(sim.x, sim.y); if (!h.length && !i) first = q; land.push(q); } T3.shot(land); if (h.length) T3.react(first, dead); }
    first ||= { x: 0, y: .2 }; h.length ? float(first, (cr ? '¡Crítico! ' : '') + num(sum), cr ? 'cr' : '') : float(first, 'Fallo', 'no');
  }
  if (dead) { sim.stuck = ''; sim.down = performance.now(); sim.log.unshift({ c: 'fin', t: `Cae con ${bul(sim.shots)}.` }); } else if (S.left < 1) sim.log.unshift({ c: 'fin', t: `Te has quedado sin ${shell()[1]}.` });
  if (pressed && at && at.part !== sim.aim) { sim.aim = at.part; $('zsel').value = sim.aim; drawSimMany(P); }
}
/* one press of the trigger; false when there is nothing more to hold it for */
function trigger(pressed) {
  const S = sim.S, t = performance.now(), P = simP(); if (P.r.missing.length) return false;
  if (S.hp <= 0) { if (sim.fast || t - sim.down > 700) { newZombie(P); aimAt(sim.aim); drawSimOne(P); } return false; }
  if (sim.stuck) { sim.stuck = ''; clack(); clack(.12); sim.last = t; drawSimOne(P); return false; }
  if (S.left < 1) { S.left = P.n; sim.log.unshift({ t: 'Recargas.' }); clack(); clack(.25); sim.last = t + 300; drawSimOne(P); return false; }
  if (!sim.fast && t - sim.last < (itm(B).RackAfterShoot ? 750 : sim.mode === 'Auto' ? 85 : 130)) return true;
  if (sim.free) aimAt(sim.aim);
  sim.last = t; fireOne(P, pressed); drawSimOne(P); return S.hp > 0 && S.left > 0 && !sim.stuck;
}
let holdT = 0; const release = () => { clearInterval(holdT); holdT = 0; };
function pull() { release(); const P = simP(), fresh = sim.S.hp > 0 && !sim.stuck && sim.S.left > 0, on = trigger(true); if (!on || !fresh) return; if (sim.mode === 'Auto') holdT = setInterval(() => { if (tab !== 'simular' || !trigger()) release(); }, 100); else if (sim.mode === 'Burst') { let k = (P.r.fireModes.burstSize || 3) - 1; const step = () => { if (k-- > 0 && sim.S.hp > 0 && !sim.stuck && sim.S.left > 0) { sim.last = 0; trigger(); setTimeout(step, 80); } }; setTimeout(step, 80); } }
function drawSimMany(P) {
  P = { ...P, aim: sim.aim, hit: simP().hit }; const M = many(P), never = M.mid >= LIMIT, w = Math.max(1, Math.ceil(M.u[Math.floor(MANY * .95) - 1] / 10)), rows = []; sim.many = M;
  for (let i = 0; i < 10; i++) { const a = i * w + 1, b = a + w - 1, c = M.u.filter(x => x >= a && x <= b).length; rows.push([w === 1 ? String(a) : `${a} a ${b}`, c, M.mid >= a && M.mid <= b]); } rows.push([`Más de ${10 * w}`, M.u.filter(x => x > 10 * w).length, M.mid > 10 * w]);
  while (rows.length > 2 && !rows[rows.length - 1][1]) rows.pop(); const top = Math.max(...rows.map(x => x[1])), j = P.dud + (1 - P.dud) * (itm(B).RackAfterShoot ? P.rack : P.jam);
  $('zsum').innerHTML = never ? `<p class="zbig">Así no lo tumbas</p><p>Ni con ${LIMIT} ${shell()[1]} en la mitad de las pruebas. Acércate, apunta a otro sitio o usa otra munición.</p>` :
    `<p class="zbig">Sueles necesitar <b>${M.mid}</b> ${shell()[M.mid === 1 ? 0 : 1]}</p><ul class="zfacts"><li>En un mal día, <b>${M.bad >= LIMIT ? `más de ${LIMIT}` : M.bad}</b>. Solo 1 de cada 10 veces hacen falta más.</li><li>Con ${P.n === P.cap ? 'el arma llena' : 'lo cargado'} (${P.n}) cae el <b>${num(M.first * 100, 1)} %</b> de las veces.</li><li>${j > 0 ? `Se atasca o no dispara más o menos <b>1 de cada ${num(Math.max(1, 1 / j), 0)}</b> tiros.` : 'No se atasca.'}</li></ul>`;
  $('zhist').innerHTML = never ? '' : `<h3>${shell()[1] === 'balas' ? 'Cuántas balas' : 'Cuántos cartuchos'} hicieron falta</h3>` + rows.map(([t, c, on]) => `<div class="lv${on ? ' now' : ''}"><span>${t}</span><i style="width:${(c / top * 100).toFixed(1)}%"></i><span>${c && c < 10 ? '<1' : num(c / 10, 0)} %</span></div>`).join('') + '<p class="note">Porcentaje de las 1.000 pruebas. Destacado, el punto medio: la mitad de las veces bastan esos disparos o menos. Cuenta también lo que se pierde al desatascar.</p>';
}
function drawSim(keep) {
  const miss = calc(B).missing.length; $('zno').hidden = !miss; $('zyes').hidden = !!miss; release(); if (miss) return;
  if (!T3try) { T3try = true; try { T3 = window.Tiro3D ? Tiro3D($('z3d'), window.ZOMBIE) : null; } catch (e) { T3 = null; } $('zflat').hidden = !!T3; $('zret').hidden = !T3; T3?.setDist(ch.dist); T3?.warp(); }
  const P = simP(), used = !sim.S || sim.shots > 0; newZombie(P, used); if (!keep) drawSimAsk(P); T3?.setDist(ch.dist);
  $('zsel').innerHTML = Object.entries(AIM).map(([k, t]) => `<option value="${k}" ${k === sim.aim ? 'selected' : ''}>${t}</option>`).join('');
  $('zodds').innerHTML = `<b>${P.chance} %</b> de acertar. Al acertar, <b>${num(P.crit * 100, 0)} %</b> de crítico y <b>${num(P.lo)}</b> a <b>${num(P.hi)}</b> de daño${P.pellets > 1 ? ' por perdigón' : ''} en el torso.`; drawSimOne(P); drawSimMany(P);
  if (T3) T3.start(); drawView();
}
{ const H = $('t-simular'), st = $('zstage'), aim = e => { const r = st.getBoundingClientRect(); sim.x = (e.clientX - r.left) / r.width * 2 - 1; sim.y = 1 - (e.clientY - r.top) / r.height * 2; sim.free = false; reticle(); };
  st.addEventListener('pointermove', aim); st.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); aim(e); pull(); });
  st.addEventListener('pointerleave', () => { release(); aimAt(sim.aim); });
  $('zfire').addEventListener('pointerdown', e => { if (!e.button) { sim.free = true; pull(); } }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, release);
  $('zfire').addEventListener('click', e => { if (!e.detail) { sim.free = true; pull(); release(); } });
  H.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.zv) { view = b.dataset.zv; sim.free = true; drawView(); }
    else if (b.id === 'zagain') drawSimMany(simP());
    else if (b.id === 'zsound') { sim.sound = !sim.sound; if (sim.sound) { AC ||= new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); clack(); } b.setAttribute('aria-pressed', sim.sound); b.textContent = sim.sound ? 'Sonido: sí' : 'Sonido: no'; } });
  addEventListener('resize', () => { if (tab === 'simular' && T3 && sim.S) { sim.free = true; drawView(); } });
  H.addEventListener('change', e => { const t = e.target; if (t.id === 'ztough') { ch.toughness = +t.value; charChanged(true); drawSim(true); } else if (t.id === 'zmode') sim.mode = t.value; else if (t.id === 'zz') { vz = +t.value; sim.free = true; drawView(); } else if (t.id === 'zsel') { sim.aim = t.value; aimAt(sim.aim); drawSimMany(simP()); } }); }
function simInput(k, v, out) { if (k === 'dist') { ch.dist = v; charChanged(true); out.textContent = SIT[0][5](v); } else { sim[k] = v; out.textContent = out.textContent.replace(/^\d+/, v); } drawSim(true); }
/* ---------- search and item sheet ---------- */
const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/×/g, 'x').replace(/,/g, '.').replace(/(\d)\s+mm\b/g, '$1mm');
const label = f => own(DB.ammo, f) ? ammoName(f) : nm(f), GROUP = [['gun', 'Armas'], ['part', 'Piezas y cargadores'], ['ammo', 'Munición'], ['other', 'Materiales y otros']];
const slotName = d => { const p = Object.values(DB.platforms).find(p => own(p.slotById, d.slot) && E.partFitsPlatform(DB, d, p.id)); return p ? tr(p.slotById[d.slot].label) : 'Pieza'; };
const INDEX = [...new Set([...Object.keys(DB.guns), ...Object.keys(DB.parts), ...Object.keys(DB.magazines), ...Object.keys(DB.ammo), ...Object.keys(LOOT), ...Object.keys(KIT)])]
  .filter(f => f !== RETIRED && !own(DB.ammo, f.replace(/\.(Box|Carton)/, '.Ammo')) || own(DB.ammo, f)).map(f => {
    const k = kindOf(f), g = k === 'mag' ? 'part' : k || (own(DB.ammo, f) ? 'ammo' : 'other');
    const what = k === 'gun' ? cal(DB.guns[f].caliber) : k === 'part' ? slotName(DB.parts[f]) : k === 'mag' ? 'Cargador' : g === 'ammo' ? 'Munición' : 'Material';
    return { f, g, what, name: plain(label(f)), all: plain([label(f), DB.namesEN[f] || '', what, k === 'gun' ? DTXT[E.gunClass(DB, f, DB.guns[f].caliber)] : ''].join(' ')) };
  });
function search(q) {
  q = plain(q).trim(); if (!q) return [];
  const T = q.split(/\s+/).map(t => new RegExp('(?<![a-z0-9]|\\d\\.)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))), glued = /^[a-z].*\d/.test(q) && q.replace(/[\s.-]/g, '');
  return INDEX.map(x => ({ x, r: x.name.startsWith(q) ? 0 : T.every(t => t.test(x.name)) ? 1 : T.every(t => t.test(x.all)) ? 2 : glued && x.all.replace(/[\s.-]/g, '').includes(glued) ? 3 : 9 })).filter(o => o.r < 9)
    .sort((a, b) => a.r - b.r || a.x.name.localeCompare(b.x.name, 'es', { numeric: true })).map(o => o.x);
}
/* the gun with this item on it, or null if it does not go on as the gun stands */
function wear(b, f) {
  if (own(DB.ammo, f)) return E.caliberOf(DB, b.gun, b.parts) === DB.ammo[f].caliber ? { ...b, ammo: f } : null;
  if (own(DB.magazines, f)) return E.magazines(DB, b.gun, b.parts).includes(f) ? { ...b, mag: f } : null;
  const d = DB.parts[f], n = apply(b, [d.slot, f]); if (n.parts[d.slot] !== f || E.missingRequired(DB, n.gun, n.parts).length) return null;
  const bare = { ...n.parts }; delete bare[d.slot]; if (E.slotHint(DB, n.gun, bare, d.slot)) return null;
  return d.toggles ? { ...n, tg: { ...n.tg, [d.slot]: Object.fromEntries(d.toggles.map(t => [t.id, true])) } } : n;
}
const worth = b => points(measure(b, GOAL.equil[2]), GOAL.equil[3]);
/* straight on if possible; otherwise with one or two other changes first, the best of the shortest */
function fitOn(b, f) {
  const d = DB.parts[f], P = plat(b.gun); if (d && (!own(P.slotById, d.slot) || !E.partFitsPlatform(DB, d, P.id))) return null;
  const now = wear(b, f); if (now) return now;
  if (d && E.candidates(DB, b.gun, b.parts, d.slot).find(c => c.fullType === f)?.reason === 'No encaja en esta arma') return null;
  const step = x => plat(x.gun).slots.filter(s => s.id !== d?.slot && !E.slotHint(DB, x.gun, x.parts, s.id)).flatMap(s => [...(x.parts[s.id] && !s.required ? [[s.id, '']] : []), ...E.candidates(DB, x.gun, x.parts, s.id).filter(c => c.fits && c.fullType !== x.parts[s.id] && (c.def.provides || c.def.occupies || c.def.setsCaliber || c.def.railLength || c.def.caliber || c.def.calibers || c.def.swapOnInstall)).map(c => [s.id, c.fullType])]);
  let L = [b]; const seen = new Set();
  for (let i = 0; i < 2; i++) {
    const next = [], hit = [];
    for (const x of L) for (const m of step(x)) { const c = apply(x, m), k = c.gun + JSON.stringify(Object.entries(c.parts).sort()); if (seen.has(k)) continue; seen.add(k); const r = wear(c, f); if (r) hit.push(r); else next.push(c); }
    if (hit.length) return hit.map(h => [worth(h), h]).sort((x, y) => y[0] - x[0])[0][1]; L = next;
  }
  return null;
}
function fits(f) {
  const o = [], v0 = worth(B);
  for (const g of Object.keys(DB.guns)) { if (g === RETIRED || g === B.gun) continue; const b = factory(g), std = b.mag === f || b.ammo === f || Object.values(b.parts).includes(f), n = std ? b : fitOn(b, f); if (n) o.push({ g, b, n, std, v: std ? -99 : worth(n) - worth(b) }); }
  o.sort((x, y) => y.v - x.v || nm(x.g).localeCompare(nm(y.g), 'es'));
  const on = B.mag === f || B.ammo === f || Object.values(B.parts).includes(f), n = on ? B : fitOn(B, f); return { here: n && { g: B.gun, b: B, n, on, v: worth(n) - v0 }, rest: o };
}
const find = { f: '', more: {}, res: null };
function drawFind() {
  const q = $('findq').value, L = search(q), at = document.activeElement; find.f = ''; $('finds').hidden = true; $('findr').hidden = false;
  $('findr').innerHTML = !q.trim() ? '<p class="note">Escribe un arma, una pieza, un calibre o un material. Vale en español o con el nombre en inglés.</p>' : !L.length ? '<p>Nada coincide. Prueba con una sola palabra o con menos letras.</p>' :
    GROUP.map(([g, t]) => { const l = L.filter(x => x.g === g), n = find.more[g] ? l.length : 8; return l.length ? `<h3>${t} <small class="note">${l.length}</small></h3><div class="fres">${l.slice(0, n).map(x => `<button class="opt" data-fo="${esc(x.f)}">${icon(x.f)}<span>${esc(label(x.f))}<small>${esc(x.what)}${have1(x.f) ? ', <em class="mine">la tienes</em>' : ''}</small></span></button>`).join('')}</div>${l.length > n ? `<p class="fmore"><button data-fm2="${g}">Ver los ${l.length}</button></p>` : ''}` : ''; }).join('');
  if (at && !at.isConnected) $('findq').focus();
}
function fitRow(x) {
  const own1 = own(DB.parts, find.f) ? DB.parts[find.f].slot : own(DB.ammo, find.f) ? '@ammo' : '@mag', P = [...plat(x.b.gun).slots, ...plat(x.n.gun).slots].map(s => s.id), add = [], off = [];
  for (const s of new Set(P)) if (s !== own1 && x.b.parts[s] !== x.n.parts[s]) (x.n.parts[s] ? add : off).push(nm(x.n.parts[s] || x.b.parts[s]));
  if (own1 !== '@mag' && x.n.mag && x.n.mag !== x.b.mag) add.push(nm(x.n.mag)); if (own1 !== '@ammo' && x.n.ammo && x.n.ammo !== x.b.ammo) add.push(ammoName(x.n.ammo));
  const fx = x.on ? 'Ya la lleva puesta' : x.std ? 'La lleva de fábrica' : effects(calc(x.b), calc(x.n)) || 'No cambia las estadísticas';
  return `<li><span class="pic"><span>${pic(x.n, 'F', 206, 88, 1.4)}</span></span><div><b>${esc(nm(x.g))}</b>${x.n.gun !== x.b.gun ? ` <small>Pasa a ser ${esc(nm(x.n.gun))}</small>` : ''}<small>${fx}</small>${add.length ? `<small><b>Necesita también:</b> ${esc(add.join(', '))}</small>` : ''}${off.length ? `<small><b>Hay que quitar:</b> ${esc(off.join(', '))}</small>` : ''}</div>${x.on ? '' : `<button data-ftry="${esc(x.g)}" aria-label="${x.std ? 'Abrir' : 'Probar en'} ${esc(nm(x.g))}">${x.std ? 'Abrir' : 'Probar'}</button>`}</li>`;
}
function drawSheet() {
  const f = find.f, x = INDEX.find(i => i.f === f), gun = x.g === 'gun', part = x.g === 'part', d = DB.parts[f] || {}, am = own(DB.ammo, f);
  let h = `<p><button data-fback="1">Volver a los resultados</button></p>${gun ? `<div class="rpic"><span>${pic(factory(f), 'F', 330, 130, 2)}</span></div>` : ''}<div class="fhead">${icon(f)}<div><h2 id="findt" tabindex="-1">${esc(label(f))}</h2><p class="note">${esc(x.what)}${DB.namesEN[f] && DB.namesEN[f] !== nm(f) ? '. En inglés: ' + esc(DB.namesEN[f]) : ''}</p></div></div><p class="line">`;
  if (gun) h += `<button class="main" data-fgun="${esc(f)}">Abrir en Configurar</button>`; if (kindOf(f)) h += gotBtn(f);
  if (am) h += `<button data-fammo="${esc(DB.ammo[f].caliber)}">Ver todas las de este calibre</button>`; h += '</p>';
  const p = places(f); h += '<h3>Dónde se encuentra</h3><ul class="fwhere">' + (p.length ? (am ? ['En cajas y cartones', ...p] : p) : [DB.ammo[f]?.crafted ? 'Se fabrica en la prensa de recarga' : KIT[f] ? found(f) || 'No aparece suelto en las tablas de botín del mod' : 'No aparece suelto en las tablas de botín del mod']).map(t => `<li>${esc(t)}</li>`).join('') + '</ul>';
  if (part || am) {
    const { here, rest } = find.res ||= fits(f), n = find.more.fit ? rest.length : 8;
    h += `<h3>En el arma que tienes en Configurar</h3>${here ? `<ul class="ffit">${fitRow(here)}</ul>` : `<p>No encaja en ${esc(nm(B.gun))}.</p>`}`;
    if (rest.length) h += `<h3>En ${here ? 'otras ' : ''}${plural(rest.length, 'arma', 'armas')}</h3><p class="note">Primero las que más mejoran, comparadas con cómo vienen de fábrica y con los criterios de «Equilibrada» de Recomiéndame.${d.toggles ? ' Con la pieza encendida.' : ''}</p><ul class="ffit">${rest.slice(0, n).map(fitRow).join('')}</ul>${rest.length > n ? `<p><button data-fm2="fit">Ver las ${rest.length}</button></p>` : ''}`;
    else if (!here) h += '<p>No hay ningún arma del mod en la que se pueda montar.</p>';
  } else if (!gun && KIT[f]) { const c = Object.keys(DB.recipes).filter(c => { const R = DB.recipes[c]; return [R.casing, R.primer, R.powder[0], R.bullet, R.castBullet, R.die].includes(f) || f === GUNPOWDER; }); h += `<h3>Sirve para fabricar</h3><p class="line">${c.map(c => `<button data-ffab="${esc(c)}">${esc(cal(c))}</button>`).join('')}</p>`; }
  $('finds').innerHTML = h; $('findr').hidden = true; $('finds').hidden = false;
}
function openFind() { if (document.querySelector('dialog[open]')) return; if (open) shut(false); $('find').append($('toast'), $('aask')); $('find').showModal(); drawFind(); $('findq').focus(); $('findq').select(); }
/* messages live inside the window while it is open; the close event comes late, so leaving puts them back at once */
const msgHome = () => { if ($('find').open || $('toast').parentElement === document.body) return; $('toast').hidden = $('aask').hidden = true; document.body.append($('toast'), $('aask')); };
$('find').onclose = msgHome;
$('findb').onclick = openFind; $('findx').onclick = () => $('find').close(); $('findq').oninput = () => { find.more = {}; drawFind(); $('find').scrollTop = 0; };
document.addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest?.('input:not([type=range],[type=checkbox]),select,textarea')) { e.preventDefault(); openFind(); } });
$('findq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('findr').querySelector('[data-fo]')?.click(); } });
$('find').addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset; if (!b) return; const leave = t => { $('find').close(); msgHome(); go(t); };
  if (d.fo) { find.f = d.fo; find.res = null; find.more.fit = false; drawSheet(); $('find').scrollTop = 0; $('findt').focus({ preventScroll: true }); }
  else if (d.fback) { const f = find.f; drawFind(); $('findr').querySelector(`[data-fo="${CSS.escape(f)}"]`)?.focus(); }
  else if (d.fm2) { find.more[d.fm2] = true; const y = $('find').scrollTop; d.fm2 === 'fit' ? drawSheet() : drawFind(); $('find').scrollTop = y; }
  else if (d.fgun) { leave('config'); push(); B = factory(d.fgun); draw(); }
  else if (d.fammo) { $('cal').value = d.fammo; leave('municion'); }
  else if (d.ffab) { fab.mode = 'want'; fab.c = d.ffab; leave('fabricar'); }
  else if (d.ftry) { const r = find.res, x = r.here?.g === d.ftry ? r.here : r.rest.find(x => x.g === d.ftry), n = structuredClone(x.n); for (const s of changed(n, x.b)) for (const k of ['cond', 'be']) delete n[k][s]; push(); B = clean(n); leave('config'); draw(); toast(x.std ? 'Abierta en Configurar. Pulsa Deshacer para volver a la que tenías.' : 'Montada. Pulsa Deshacer para volver a la que tenías.'); }
  else if (d.got) setTimeout(() => { const y = $('find').scrollTop; drawSheet(); $('find').scrollTop = y; });
});

/* scrollbars are hidden, so lists fade at the bottom while there is more below */
{ const L = [$('slotp'), document.querySelector('.pin'), $('dlg'), $('find')], see = () => { for (const e of L) e.classList.toggle('below', e.scrollHeight - e.scrollTop - e.clientHeight > 8); };
  document.addEventListener('scroll', see, true); const r = new ResizeObserver(see), m = new MutationObserver(see); for (const e of L) { r.observe(e); m.observe(e, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'style'] }); } see(); }
window.GSApp = { get: () => B, set: b => { B = b; draw(); }, char: ch, factory, calc, clean, rec, bestFor, score, measure, duel, have: { stock, units, uses, haveFor, gradeWith }, mine: { ars, missingFor, planRoute, pack, readPack, restore }, search, fits, fitOn, sim, simP, trial, many, plan: trip, rounds, runPlan, planOf, get planOut() { return planOut; }, get t3() { return T3; } };
})();
