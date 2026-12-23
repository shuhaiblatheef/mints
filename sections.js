// Everything below the opening flight. One live scene per section.
import {LOGO} from './logo.js';
import {LAND} from './land.js';
import Lenis from './vendor/lenis.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (calm) root.classList.add('calm');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), TAU = Math.PI * 2;
$$('[data-logo]').forEach(e => e.innerHTML = (e.dataset.logo === 'full' ? [6, 2, 3, 4, 5, 1, 0] : [6, 0]).map(i => `<path d="${LOGO.subs[i]}"/>`).join(''));

/* wheel and trackpad steps become one continuous glide; touch keeps the phone's own scrolling */
const glide = calm ? null : new Lenis({lerp: .115, wheelMultiplier: 1, anchors: true});
const goTo = y => glide ? glide.scrollTo(y, {duration: 1.4}) : scrollTo(0, y);
/* one clock: a scene only runs while its section is on screen */
const jobs = []; const run = (el, fn) => jobs.push({el, fn});
let last = 0; let VH = innerHeight, vw = innerWidth; addEventListener('resize', () => { if (innerWidth !== vw || Math.abs(innerHeight - VH) > 130) { vw = innerWidth; VH = innerHeight; } });
// measure everything first, then draw, so the browser lays the page out once per frame
function tick(now) { glide && glide.raf(now); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!document.hidden) { const on = []; for (const j of jobs) { const r = j.el.getBoundingClientRect(); if (r.bottom > -60 && r.top < VH + 60) on.push(j, r); } for (let i = 0; i < on.length; i += 2) on[i].fn(now / 1000, dt, on[i + 1]); } requestAnimationFrame(tick); }
const surface = c => { const x = c.getContext('2d'), s = {x, w: 0, h: 0, fit: null}; const f = () => { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5, Math.max(1, Math.sqrt(1.9e6 / (c.offsetWidth * c.offsetHeight || 1)))); s.w = c.offsetWidth; s.h = c.offsetHeight; c.width = s.w * d; c.height = s.h * d; x.setTransform(d, 0, 0, d, 0, 0); s.fit && s.fit(); }; const ob = new ResizeObserver(f); ob.observe(c); f(); return s; };
const through = r => clamp(-r.top / Math.max(1, r.height - VH));
const show = (e, o, dy = 0) => { e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.transform = dy ? `translateY(${dy.toFixed(1)}px)` : ''; };

/* headlines gain weight as they arrive */
const kin = $$('.kx').map(h => { h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map(w => `<span class="w" aria-hidden="true">${esc(w)}</span>`).join(' '); return h; });
function measure() { for (const h of kin) for (const w of h.children) { w.style.width = ''; w.style.fontWeight = h.dataset.w || 600; } const all = kin.map(h => [...h.children].map(w => w.getBoundingClientRect().width)); kin.forEach((h, i) => [...h.children].forEach((w, k) => w.style.width = all[i][k].toFixed(2) + 'px')); }
document.fonts.ready.then(measure); let mw = innerWidth; addEventListener('resize', () => { if (innerWidth !== mw) { mw = innerWidth; measure(); } });
if (!calm) for (const h of kin) run(h, (t, dt, r) => { const p = (innerHeight - r.top) / innerHeight; [...h.children].forEach((w, i) => { const v = ss(.08 + i * .06, .42 + i * .06, p), f = Math.round(12 + ((h.dataset.w || 600) / 25 - 12) * v) * 25; if (w._f !== f) { w._f = f; w.style.fontWeight = f; w.style.opacity = .25 + .75 * v; } }); });

/* ---------- about: one crowd of dots, three shapes ---------- */
{
  const sec = $('#about'), S = surface($('#morph')), says = $$('#about .say'), small = innerWidth < 760, N = small ? 2600 : 5200;
  const P = new Float32Array(N * 4), seed = Float32Array.from({length: N}, Math.random), T = []; let mx = -999, my = -999;
  const rad = y => 64 - 50 * clamp((y - 90) / 520);
  const draw = [
    (x, w, h) => { const s = Math.min(w / 1500, h / 660) * .98; x.translate(w / 2, h / 2); x.scale(s, s); x.translate(-740, -320); x.fill(new Path2D(LOGO.subs[6])); x.fill(new Path2D(LOGO.subs[0])); },
    (x, w, h) => { const s = Math.min(w, h) / 460; x.translate(w / 2, h / 2); x.scale(s, s); x.fill(new Path2D('M0-215C60-175 120-160 175-158V-10C175 100 90 175 0 220-90 175-175 100-175-10V-158C-120-160-60-175 0-215Z')); x.globalCompositeOperation = 'destination-out'; x.fill(new Path2D('M0-168C46-138 92-126 136-124V-12C136 74 72 136 0 174-72 136-136 74-136-12V-124C-92-126-46-138 0-168Z')); x.globalCompositeOperation = 'source-over'; x.fill(new Path2D('M0-92 82 0 0 92-82 0Z')); },
    (x, w, h) => { const s = h * .97 / 830; x.translate(w / 2, h * .985); x.scale(s, -s); for (let j = 0; j < 27; j++) { const t = j / 26, a = 64 - 49 * t, y = 95 + 515 * Math.pow(t, .94), side = j % 3; x.fillRect(side === 1 ? -a : -a * .62, 0, side === 2 ? a * 1.24 : a * 1.62, y); } x.fillRect(-9, 600, 18, 68); x.fillRect(-6, 660, 12, 52); x.fillRect(-3.4, 700, 6.8, 60); x.fillRect(-1.6, 750, 3.2, 74); for (let i = 0; i < 26; i++) { const k = (i * 53) % 97 / 97, X = (i / 25 - .5) * Math.min(760, w / s); if (Math.abs(X) > 80) x.fillRect(X, 0, 16 + k * 20, 50 + k * 150); } }];
  S.fit = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}), wide = S.w > 860, bw = wide ? S.w * .56 : S.w * .92, bh = wide ? S.h * .78 : S.h * .5, ox = wide ? S.w * .42 : S.w * .04, oy = wide ? S.h * .12 : S.h * .09; T.length = 0;
    T.push(Float32Array.from({length: N * 2}, (_, i) => i % 2 ? Math.random() * S.h : Math.random() * S.w));
    for (const d of draw) { c.width = bw; c.height = bh; x.save(); x.fillStyle = '#000'; d(x, bw, bh); x.restore(); const px = x.getImageData(0, 0, c.width, c.height).data, hit = []; for (let i = 3; i < px.length; i += 4) if (px[i] > 120) hit.push(i >> 2); const o = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const q = hit[Math.random() * hit.length | 0] || 0; o[i * 2] = ox + q % c.width + Math.random(); o[i * 2 + 1] = oy + (q / c.width | 0) + Math.random(); } T.push(o); }
    if (!P[0]) for (let i = 0; i < N; i++) { P[i * 4] = T[0][i * 2]; P[i * 4 + 1] = T[0][i * 2 + 1]; }
  };
  S.fit(); sec.addEventListener('pointermove', e => { const r = $('#morph').getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }); sec.addEventListener('pointerleave', () => mx = -999);
  const cols = ['#395d2d', '#2f5024', '#395d2d', '#5f9150'];
  run(sec, (t, dt, r) => {
    let p = through(r); if (calm) p = .3; const enter = ss(innerHeight * .75, 0, r.top), k = p < .37 ? 1 : p < .70 ? 2 : 3, x = S.x, out = ss(.97, 1, p); x.clearRect(0, 0, S.w, S.h);
    const go = calm ? 1 : enter > .55 ? 1 : 0, A = T[go ? k : 0], st = calm ? 1 : 1 - Math.exp(-dt * 60 * .5), R = S.w > 860 ? 3.1 : 2.2;
    for (let i = 0; i < N; i++) {
      const j = i * 4, s = seed[i]; let gx = A[i * 2] + Math.sin(t * .9 + s * 40) * (go ? 1.1 : 26), gy = A[i * 2 + 1] + Math.cos(t * .8 + s * 60) * (go ? 1.1 : 26);
      const dx = P[j] - mx, dy = P[j + 1] - my, d = dx * dx + dy * dy; if (d < 11000) { const f = (1 - d / 11000) * 34 / Math.sqrt(d + 1); gx += dx * f; gy += dy * f; }
      const e = calm ? 1 : (.035 + s * .075) * dt * 60; const vx = (gx - P[j]) * e, vy = (gy - P[j + 1]) * e, sw = go ? .55 : 0; P[j] += vx - vy * sw; P[j + 1] += vy + vx * sw;
    }
    for (let c = 0; c < 4; c++) { x.fillStyle = cols[c]; for (let i = c; i < N; i += 4) { const j = i * 4, q = R * (.7 + seed[i] * .8); x.fillRect(P[j], P[j + 1], q, q); } }
    says.forEach((e, i) => { const a = [-.2, .37, .70][i], b = [.33, .66, 2][i], o = calm ? +(i === 0) : (i ? ss(a, a + .05, p) : enter) * (1 - ss(b, b + .04, p)); show(e, o, calm ? 0 : (p < a + .05 && i ? 1 - o : o - 1) * 30); });
  });
}

/* ---------- clients in orbit ---------- */
{
  const names = {spinners: 'Spinners Italia', composite: 'Composite and Non-Metallic Expo 2025', sidr: 'Sidr Lab', bluecab: 'Blue Cab', gulfsteel: 'Gulf Steel Show 2025', clikon: 'Clikon', homeway: 'Homeway', idukki: 'Idukki Gold', fitness: 'Fitness Nation', m: 'M monogram'};
  $('#sats').innerHTML = Object.entries(names).map(([k, n]) => `<li role="img" aria-label="${n}" style="--m:url(img/o-${k}.png)"></li>`).join('');
  const sec = $('#orbit'), cv = $('#globe'), S = surface(cv), sat = [...$('#sats').children], n = LAND.length / 2, D = Math.PI / 180, vec = (la, lo) => [Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.cos(lo * D)];
  const pts = Array.from({length: n}, (_, i) => vec(LAND[i * 2] / 10, LAND[i * 2 + 1] / 10)), dxb = vec(25.2, 55.3), ends = [[21, 78.5, 'India'], [24.7, 46.7, 'Saudi Arabia'], [50, 9, 'Europe']].map(([a, b, l]) => ({v: vec(a, b), l}));
  const PX = new Float32Array(n), PY = new Float32Array(n), PZ = new Float32Array(n); let yaw = -48 * D, vel = .1, drag = null, spin = 0; const tilt = .42;
  cv.addEventListener('pointerdown', e => { drag = {x: e.clientX}; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag) { const d = (e.clientX - drag.x) * .006; yaw += d; vel = d * 40; drag.x = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null);
  const arc = (a, b, t) => { const om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), s = Math.sin(om), p = Math.sin((1 - t) * om) / s, q = Math.sin(t * om) / s, h = 1 + Math.sin(t * Math.PI) * (.1 + om * .28); return [0, 1, 2].map(i => (a[i] * p + b[i] * q) * h); };
  run(sec, (t, dt, r) => {
    const x = S.x, W = S.w, H = S.h, wide = W > 860, R = wide ? Math.min(W * .19, H * .30) : Math.min(W * .3, H * .19), cx = wide ? W * .635 : W * .5, cy = wide ? H * .53 : H * .64;
    // idles around the Gulf, so Dubai stays in view until someone spins it
    if (!drag) { vel *= Math.exp(-dt * 1.6); yaw += vel * dt; if (!calm) yaw += (-50 * D + Math.sin(t * .16) * .5 - yaw) * (Math.abs(vel) < .15 ? dt * .35 : 0); } if (yaw > Math.PI) yaw -= TAU; if (yaw < -Math.PI) yaw += TAU; if (!calm) spin += dt * .17 + vel * dt * .5;
    const cY = Math.cos(yaw), sY = Math.sin(yaw), cT = Math.cos(tilt), sT = Math.sin(tilt), pr = v => { const a = v[0] * cY + v[2] * sY, b = -v[0] * sY + v[2] * cY, y = v[1] * cT - b * sT, z = v[1] * sT + b * cT; return [cx + a * R, cy - y * R, z]; };
    x.clearRect(0, 0, W, H); const g = x.createRadialGradient(cx - R * .4, cy - R * .5, R * .1, cx, cy, R * 1.03); g.addColorStop(0, '#2f5125'); g.addColorStop(1, '#0c1709'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    const halo = x.createRadialGradient(cx, cy, R * .98, cx, cy, R * 1.3); halo.addColorStop(0, 'rgba(143,224,180,.32)'); halo.addColorStop(1, 'rgba(143,224,180,0)'); x.fillStyle = halo; x.beginPath(); x.arc(cx, cy, R * 1.3, 0, TAU); x.arc(cx, cy, R, 0, TAU, true); x.fill();
    const q = R / 105; for (let i = 0; i < n; i++) { const v = pts[i], b = -v[0] * sY + v[2] * cY, z = v[1] * sT + b * cT; PZ[i] = z; if (z > 0) { PX[i] = cx + (v[0] * cY + v[2] * sY) * R; PY[i] = cy - (v[1] * cT - b * sT) * R; } }
    for (let b = 0; b < 3; b++) { x.fillStyle = ['#5f8350', '#a9c98d', '#eef5dc'][b]; const lo = [0, .35, .72][b], hi = [.35, .72, 2][b]; for (let i = 0; i < n; i++) { const z = PZ[i]; if (z > lo && z <= hi) { const w = q * (.75 + z * .5); x.fillRect(PX[i] - q / 2, PY[i] - q / 2, w, w); } } }
    x.lineWidth = 2; x.lineCap = 'round'; x.font = `600 ${wide ? 16 : 14}px "Host Grotesk",sans-serif`;
    const dia = (p, s, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(p[0], p[1] - s); x.lineTo(p[0] + s, p[1]); x.lineTo(p[0], p[1] + s); x.lineTo(p[0] - s, p[1]); x.fill(); };
    ends.forEach((e, i) => { x.strokeStyle = '#8fe0b4'; x.beginPath(); let on = false; for (let k = 0; k <= 40; k++) { const p = pr(arc(dxb, e.v, k / 40)); if (p[2] > .02) { on ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); on = true; } else on = false; } x.stroke(); const u = calm ? .5 : (t * .32 + i * .33) % 1, m = pr(arc(i ? dxb : e.v, i ? e.v : dxb, u)); if (m[2] > 0) dia(m, 5, '#fefbf2'); const p = pr(e.v); if (p[2] > .1) { dia(p, 4, '#8fe0b4'); x.fillStyle = '#fefbf2'; x.textAlign = i === 1 || i === 2 ? 'right' : 'left'; const lx = p[0] + (i ? -12 : 12), ly = p[1] + (i === 1 ? 22 : 5); x.lineWidth = 6; x.strokeStyle = '#22391a'; x.lineJoin = 'round'; x.strokeText(e.l, lx, ly); x.fillText(e.l, lx, ly); x.lineWidth = 2; } });
    const d = pr(dxb); if (d[2] > 0) { const w = (t * .6) % 1; x.strokeStyle = `rgba(143,224,180,${1 - w})`; x.beginPath(); x.arc(d[0], d[1], 6 + w * 26, 0, TAU); x.stroke(); dia(d, 8, '#8fe0b4'); x.textAlign = 'left'; x.font = `600 ${wide ? 21 : 17}px "Host Grotesk",sans-serif`; x.fillStyle = '#fefbf2'; x.fillText('Dubai', d[0] + 14, d[1] - 10); }
    // one orbit, ten even slots, so no two logos ever cover each other
    const rx = wide ? Math.min(W - cx - 96, R * 1.98) : W * .5 - 48, ry = wide ? rx * .47 : Math.min(rx * 1.42, H - cy - 40);
    sat.forEach((e, i) => { const a = spin * .8 + i * TAU / 10, z = Math.cos(a), X = cx + Math.sin(a) * rx, Y = cy + z * ry - Math.sin(a) * rx * (wide ? .1 : 0), s = wide ? .74 + (z + 1) * .2 : .8 + (z + 1) * .1; e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${s.toFixed(3)})`; e.style.zIndex = z > 0 ? 3 : 1; e.style.opacity = (.82 + (z + 1) * .09).toFixed(2); });
  });
}

/* ---------- services ---------- */
export const pillars = [['Digital marketing', ['Branding', 'SEO', 'Social media', 'Google and Meta ads', 'Influencer marketing', 'Public relations', 'Email marketing', 'Creative design', 'Commercial video', 'Commercial photography']], ['Software development', ['Websites', 'Web applications', 'Mobile apps', 'Full-stack development', 'E-commerce', 'WordPress and WooCommerce', 'CRM systems', 'ERP systems']], ['Cybersecurity', ['Offensive security', 'Incident response and forensics', 'Cloud security', 'OT and IoT security', 'Compliance and governance', 'Managed security', 'Training']]];
{
  const pl = $$('.pl'); pl.forEach((e, i) => e.querySelector('ul').innerHTML = pillars[i][1].map(s => `<li>${s}</li>`).join(''));
  if (!calm) run($('#stack'), () => { if (innerWidth <= 860) return pl.forEach(e => e.style.transform = ''); pl.map(e => e.getBoundingClientRect().top).forEach((_, i, T) => { const e = pl[i]; if (i > 1) return; const c = clamp(1 - T[i + 1] / VH); if (e._c === c) return; e._c = c; e.firstElementChild.style.transform = `scale(${1 - c * .09}) translateY(${-c * 5}%)`; e.firstElementChild.style.opacity = 1 - c * .75; }); });
  // formats: crop insets inside a 4:5 photo
  const F = [['Print', 1, 1], ['Feed', 1, .8], ['Story', .703, 1], ['Banner', 1, .45]], fm = $('#crop .fm'), box = $('#crop .crop'); let at = 0, next = 0, held = 0;
  fm.innerHTML = F.map(f => `<button type="button" aria-pressed="false">${f[0]}</button>`).join('');
  const set = i => { at = i; box.style.setProperty('--x', (1 - F[i][1]) * 50 + '%'); box.style.setProperty('--y', (1 - F[i][2]) * 50 + '%'); [...fm.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }; set(0);
  fm.addEventListener('click', e => { const i = [...fm.children].indexOf(e.target); if (i >= 0) { set(i); held = performance.now() / 1000 + 7; } });
  if (!calm) run($('#crop'), t => { if (t > next && t > held) { next = t + 2; set((at + 1) % 4); } });
  // code types itself, the shop assembles
  const cd = $('#build .code'), parts = [...$('#build .app').children], bn = $('.bn'); let ch = 0, wait = 0;
  const src = () => { const b = ($('#co').value || $('#brand').value || 'Your brand').trim().slice(0, 14); return [`<em>import</em> { store } <em>from</em> <u>"@mints/build"</u>`, `store({`, `  brand: <u>"${esc(b)}"</u>,`, `  hero:  <u>"golden-hour.jpg"</u>,`, `  title: <u>"Made for the golden hour"</u>,`, `  shelf: [<u>"rose"</u>, <u>"amber"</u>],`, `  bag:   <em>true</em>,`, `}).<em>launch</em>()`]; }, strip = s => s.replace(/<[^>]+>/g, '').replace(/&#\d+;/g, '_');
  const paint = () => { const L = src(); let left = ch, o = [], done = -1; for (let i = 0; i < L.length; i++) { const len = strip(L[i]).length; if (left >= len) { o.push(L[i]); left -= len; done = i; } else { let c = 0, h = ''; for (const m of L[i].match(/<[^>]+>|&#\d+;|[^]/g)) { if (m[0] === '<' && m.length > 1) { h += m; continue; } if (c++ >= left) break; h += m; } o.push(h); break; } } o[o.length - 1] = `<span class="c">${o[o.length - 1]}</span>`; cd.innerHTML = o.join('\n'); parts.forEach((p, i) => p.classList.toggle('in', done >= i + 2)); const nm = ($('#co').value || $('#brand').value || 'Your brand').trim(); if (bn.textContent !== nm) bn.textContent = nm; return done === L.length - 1; };
  if (calm) { ch = 9999; paint(); } else run($('#build'), (t, dt) => { if (wait) { if (t > wait) { wait = 0; ch = 0; } return; } const b = Math.floor(ch); ch += dt * 34; if (Math.floor(ch) !== b && paint()) wait = t + 5; });
  // shield
  const cv = $('#shield'), S = surface(cv), note = $('#blocked'); let shots = [], rip = [], bits = [], due = 0, count = 0;
  const fire = (x, y) => { if (shots.length < 40) shots.push({x, y, v: 210 + Math.random() * 160}); };
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); for (let i = 0; i < 6; i++) fire(e.clientX - r.left + (Math.random() - .5) * 60, e.clientY - r.top + (Math.random() - .5) * 60); });
  run(cv, (t, dt) => {
    const x = S.x, W = S.w, H = S.h - 40, cx = W / 2, cy = H / 2, R = Math.min(W, H) * .33; x.clearRect(0, 0, W, S.h);
    if (!calm && t > due) { due = t + .14 + Math.random() * .3; const a = Math.random() * TAU, d = Math.hypot(W, H) * .56; fire(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
    // lattice, brighter where it has just been struck
    const s = R / 7.5, hx = s * 1.732; for (let r = -9; r <= 9; r++) for (let c = -9; c <= 9; c++) { const X = (c + (r & 1) / 2) * hx, Y = r * s * 1.5, d = Math.hypot(X, Y); if (d > R - s * .5) continue; const b = Math.pow(d / R, 3); let h = .10 + b * .22 + .06 * Math.sin(t * 2 - d * .05); for (const q of rip) { const e = Math.hypot(X - q.x, Y - q.y); h += Math.exp(-Math.pow((e - q.t * R * 1.7) / (s * 1.7), 2)) * (1 - q.t) * 1.1; } const k = s * .86 * (1 - .12 * b); x.strokeStyle = `rgba(143,224,180,${Math.min(1, h).toFixed(3)})`; x.lineWidth = 1.3; x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(cx + X + Math.cos(a) * k, cy + Y + Math.sin(a) * k); } x.closePath(); x.stroke(); }
    const pu = 1 + .06 * Math.sin(t * 2.2), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * .6); g.addColorStop(0, 'rgba(143,224,180,.55)'); g.addColorStop(1, 'rgba(143,224,180,0)'); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.save(); x.translate(cx, cy); x.scale(pu * Math.cos(Math.sin(t * .7) * .9), pu); x.fillStyle = '#fefbf2'; const z = R * .24; x.beginPath(); x.moveTo(0, -z * 1.2); x.lineTo(z, 0); x.lineTo(0, z * 1.2); x.lineTo(-z, 0); x.fill(); x.fillStyle = '#8fe0b4'; x.beginPath(); x.moveTo(0, -z * 1.2); x.lineTo(z, 0); x.lineTo(0, z * 1.2); x.fill(); x.restore();
    x.lineCap = 'round'; shots = shots.filter(o => { const dx = cx - o.x, dy = cy - o.y, d = Math.hypot(dx, dy); o.x += dx / d * o.v * dt; o.y += dy / d * o.v * dt; if (d < R + 3) { const a = Math.atan2(-dy, -dx); rip.push({x: Math.cos(a) * R, y: Math.sin(a) * R, t: 0}); for (let i = 0; i < 5; i++) { const b = a + (Math.random() - .5) * 2, v = 90 + Math.random() * 170; bits.push({x: o.x, y: o.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, l: 1}); } count++; note.textContent = `${count} blocked in this simulation. Tap to attack it.`; return false; } x.strokeStyle = '#ff8a6b'; x.lineWidth = 3; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x - dx / d * 22, o.y - dy / d * 22); x.stroke(); return true; });
    rip = rip.filter(q => (q.t += dt * 1.15) < 1).slice(-14); x.fillStyle = '#ff8a6b'; bits = bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt * 1.9; if (b.l <= 0) return false; x.globalAlpha = b.l; x.fillRect(b.x, b.y, 4, 4); return true; }); x.globalAlpha = 1;
  });
}

/* ---------- the reel: a drum of photos seen from inside ---------- */
{
  const work = [['velora', 'Photography', .8, 'Velora perfume'], ['nuxbox', 'Branding', 1.5, 'Nux Jewelry Studio, packaging'], ['gym', 'Film', .63, 'Gym film, still'], ['dune', 'Photography', .78, 'Perfume in the desert'], ['idukki', 'Branding', 1.905, 'Idukki Gold, identity'], ['earring', 'Photography', .8, 'Jewellery campaign'], ['red', 'Social', .8, 'Abitos sportswear'], ['fryer', 'Social', .8, 'Clikon air fryer'], ['blush', 'Film', .602, 'Sweet Blush, film still'], ['bouquet', 'Photography', .8, 'Floral editorial'], ['polaroid', 'Branding', 1.497, 'Idukki Gold, print'], ['fleur', 'Film', .766, 'Fleur de Amour, film still'], ['abitos', 'Social', .8, 'Abitos autumn and winter 2025'], ['rings', 'Photography', .78, 'Jewellery editorial'], ['nux', 'Branding', 1.608, 'Nux Jewelry Studio, logo'], ['eid', 'Social', .8, 'Honey Badger, Eid Al Adha'], ['pink', 'Photography', .78, 'Perfume product shoot'], ['kit', 'Film', .593, 'Abitos football kit'], ['jar', 'Branding', 1.224, 'Idukki Gold, jar'], ['amber', 'Photography', .78, 'Perfume at golden hour'], ['dining', 'Photography', .75, 'Restaurant shoot'], ['sweet', 'Social', .8, 'Honey Badger, social post']];
  const reel = $('#reel'), drum = $('#drum'), cap = $('#cap'), box = $('#box'); let cat = 'All', cards = [], R = 1400, a = 0, v = 0, goal = null, drag = null, moved = 0, cur = -1, fan = 0, sy = scrollY;
  $('#fil').innerHTML = ['All', 'Photography', 'Film', 'Branding', 'Social'].map(c => `<button aria-pressed="${c === cat}">${c}</button>`).join('');
  function load() {
    const h = reel.clientHeight * (innerWidth < 760 ? .74 : .72), gap = 14, one = work.filter(w => cat === 'All' || w[1] === cat); let set = [], len = 0; const min = Math.max(5200, innerWidth * 4.4); do { set.push(...one); len = set.reduce((s, w) => s + w[2] * h + gap, 0); } while (len < min);
    R = len / TAU; let u = 0; drum.innerHTML = set.map((w, i) => `<button type="button" tabindex="-1" data-i="${i}" aria-label="Open ${w[3]}" style="width:${(w[2] * h).toFixed(1)}px;height:${h.toFixed(1)}px"><img src="img/${w[0]}.webp" alt="" decoding="async" draggable="false"></button>`).join('');
    cards = [...drum.children].map((e, i) => { const W = set[i][2] * h + gap, c = {e, w: set[i], a: (u + W / 2) / R}; u += W; return c; }); a = cards[0].a; goal = null; v = 0; cur = -1; fan = calm ? 1 : 0;
  }
  $('#fil').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.textContent; for (const x of $('#fil').children) x.setAttribute('aria-pressed', x === b); load(); });
  const wrap = x => ((x + Math.PI) % TAU + TAU) % TAU - Math.PI, near = () => { let b = 0, d = 9; cards.forEach((c, i) => { const q = Math.abs(wrap(c.a - a)); if (q < d) { d = q; b = i; } }); return b; }, to = i => { goal = a + wrap(cards[(i + cards.length) % cards.length].a - a); v = 0; };
  const step = d => to((goal === null ? near() : cards.findIndex(c => Math.abs(wrap(c.a - goal)) < 1e-4)) + d);
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1); reel.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } if (e.key === 'Enter' && e.target === reel) open(near()); });
  reel.addEventListener('pointerdown', e => { drag = e.clientX; moved = 0; goal = null; v = 0; }); addEventListener('pointermove', e => { if (drag === null) return; const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); a -= d / R; v = v * .6 - d / R * 24; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => drag = null);
  drum.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || moved > 6) return; const i = +b.dataset.i; i === near() ? open(i) : to(i); });
  function open(i) { const w = cards[i].w, im = box.querySelector('img'), f = cards[i].e.getBoundingClientRect(); im.src = `img/${w[0]}.webp`; im.alt = w[3]; box.querySelector('p').textContent = w[3]; box.showModal(); glide && glide.stop(); const go = () => { const r = im.getBoundingClientRect(); if (!calm && r.width) im.animate([{transform: `translate(${f.left + f.width / 2 - r.left - r.width / 2}px,${f.top + f.height / 2 - r.top - r.height / 2}px) scale(${f.width / r.width})`}, {transform: 'none'}], {duration: 520, easing: 'cubic-bezier(.3,.9,.3,1)'}); }; im.complete ? go() : im.onload = go; }
  box.addEventListener('click', e => e.target.tagName !== 'IMG' && box.close());
  box.addEventListener('close', () => glide && glide.start());
  let rw = 0; new ResizeObserver(() => { if (Math.abs(reel.clientWidth - rw) > 1) { rw = reel.clientWidth; load(); } }).observe(reel);
  run(reel, (t, dt) => {
    const dy = scrollY - sy; sy = scrollY; if (goal !== null) { a += (goal - a) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - a) < .0004) a = goal; } else if (drag === null) { v *= Math.exp(-dt * 2.6); a += v * dt; if (!calm && !box.open) a += (dt * 26 + clamp(dy, -60, 60) * .55) / R; }
    fan += (1 - fan) * (1 - Math.exp(-dt * 2.6)); drum.style.transform = `translateZ(${R.toFixed(0)}px)`;
    const i = near(); cards.forEach((c, k) => { const q = wrap(c.a - a), vis = Math.abs(q) < 1.12; if (c.vis !== vis) { c.vis = vis; c.e.style.visibility = vis ? '' : 'hidden'; } if (vis) { const s = k === i ? 1.12 : 1; c.s = (c.s || 1) + (s - (c.s || 1)) * (1 - Math.exp(-dt * 9)); const g = 1 - fan; c.e.style.transform = `translate(-50%,-50%) rotateY(${(-q * fan * 57.2958).toFixed(3)}deg) translateZ(${(-R + (c.s - 1) * 420 - g * 700).toFixed(1)}px) rotateZ(${(g * q * 40).toFixed(2)}deg) scale(${c.s.toFixed(3)})`; } });
    if (i !== cur) { cur = i; cap.textContent = cards[i].w[3]; }
  });
}

/* ---------- process: the tower, from survey to skyline ---------- */
{
  const steps = [['Discovery', 'We survey the ground: your business, goals, competitors and audience.'], ['Strategy', 'We draw the plan, lining up technology, creative work and business objectives.'], ['Design and development', 'Creative and technical teams raise the experience, the software and the security together.'], ['Launch and optimisation', 'We test, switch on the lights, then tune performance on real user data.'], ['Ongoing growth', 'Support, monitoring and improvements, while the city grows around you.']];
  $('#stp').innerHTML = steps.map(([t, p], i) => `<li><b>${i + 1}</b><h3>${t}</h3><p>${p}</p></li>`).join(''); $('#lift').innerHTML = [5, 4, 3, 2, 1].map(n => `<button aria-label="Step ${n}, ${steps[n - 1][0]}">${n}</button>`).join('') + '<i></i>';
  const sec = $('#process'), S = surface($('#tower')), li = [...$('#stp').children], lift = [...$$('#lift button')], car = $('#lift i');
  lift.forEach((b, i) => b.onclick = () => { const r = sec.getBoundingClientRect(); goTo(scrollY + r.top + (r.height - VH) * ((4 - i) * .2 + .11)); });
  // geometry: rings [y, x, z, ...] per floor plate, posts between them
  const rings = [], posts = [], wing = (R, w, g) => { const o = [], r = w / 2, L = R - r, c = Math.cos(g), s = Math.sin(g), P = (x, y) => o.push(x * c - y * s, x * s + y * c); P(4, -r); for (let i = 0; i <= 5; i++) { const q = -Math.PI / 2 + Math.PI * i / 5; P(L + r * Math.cos(q), r * Math.sin(q)); } P(4, r); return o; };
  for (let j = 0; j < 27; j++) { const t = j / 26, h = 95 + 515 * Math.pow(t, .94), g = [Math.PI / 6, Math.PI * 5 / 6, -Math.PI / 2][j % 3], o = wing(64 - 49 * t, 24 - t * 9, g), pv = j > 2 ? 95 + 515 * Math.pow((j - 3) / 26, .94) : 0; for (let y = Math.ceil(pv / 24) * 24; y < h; y += 24) rings.push([y, o]); rings.push([h, o]); for (let k = 0; k < o.length; k += 4) posts.push([o[k], o[k + 1], pv, h]); }
  for (const [y, r] of [[632, 11], [668, 9], [712, 6], [752, 3]]) rings.push([y, Array.from({length: 18}, (_, i) => r * (i % 2 ? Math.sin((i >> 1) / 8 * TAU) : Math.cos((i >> 1) / 8 * TAU)))]); posts.push([0, 0, 610, 828]);
  rings.sort((p, q) => p[0] - q[0]); const plan = [0, 1, 2].map(j => wing(64, 24, [Math.PI / 6, Math.PI * 5 / 6, -Math.PI / 2][j])), wins = Array.from({length: 520}, () => { const j = Math.random() * 27 | 0, t = j / 26, o = wing(64 - 49 * t, 24 - t * 9, [Math.PI / 6, Math.PI * 5 / 6, -Math.PI / 2][j % 3]), k = (Math.random() * (o.length / 2 - 1) | 0) * 2, m = Math.random(); return [mix(o[k], o[k + 2], m), Math.random() * (95 + 515 * Math.pow(t, .94)), mix(o[k + 1], o[k + 3], m), Math.random()]; });
  const city = Array.from({length: 54}, (_, i) => { const g = i * 2.4, d = 125 + (i * 37 % 100) * 3.4, w = 10 + i * 13 % 14; return [Math.cos(g) * d, Math.sin(g) * d, w, 60 + (i * 71 % 100) * 1.9, (i * 29 % 54) / 54]; });
  let q = 0;
  run(sec, (t, dt, r) => {
    const target = calm ? 1 : through(r); q += (target - q) * (calm ? 1 : 1 - Math.exp(-dt * 7)); const f = clamp(q) * 5, x = S.x, W = S.w, H = S.h, wide = W > 860; x.clearRect(0, 0, W, H);
    const tall = ss(1.02, 1.8, f), sc = (wide ? H * .86 : H * .52) / mix(330, 880, tall), cx = wide ? W * .64 : W * .54, cy = wide ? mix(H * .62, H * .93, tall) : mix(H * .46, H * .67, tall), ang = t * .13 * (calm ? 0 : 1) + q * 4.2, pt = mix(.98, .2, ss(.55, 2.3, f)), ca = Math.cos(ang), sa = Math.sin(ang), cp = Math.cos(pt), sp = Math.sin(pt);
    for (const g of rings) { const o = g[1], q = g[2] || (g[2] = new Float32Array(o.length)), y = g[0] * cp; for (let k = 0; k < o.length; k += 2) { q[k] = cx + (o[k] * ca - o[k + 1] * sa) * sc; q[k + 1] = cy + ((o[k] * sa + o[k + 1] * ca) * sp - y) * sc; } }
    const plate = q => { x.moveTo(q[0], q[1]); for (let k = 2; k < q.length; k += 2) x.lineTo(q[k], q[k + 1]); x.closePath(); };
    const P = (X, Y, Z) => { const a = X * ca - Z * sa, b = X * sa + Z * ca; return [cx + a * sc, cy + (b * sp - Y * cp) * sc]; }, poly = (o, y, n = o.length) => { for (let k = 0; k < n; k += 2) { const p = P(o[k], y, o[k + 1]); k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } };
    // ground grid, then the survey sweep
    const gr = ss(0, .35, f + .2); x.strokeStyle = 'rgba(254,251,242,.16)'; x.lineWidth = 1; x.beginPath(); for (let i = -8; i <= 8; i++) { const L = 400 * gr, a = P(i * 50, 0, -L), b = P(i * 50, 0, L), c = P(-L, 0, i * 50), d = P(L, 0, i * 50); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.moveTo(c[0], c[1]); x.lineTo(d[0], d[1]); } x.stroke();
    const sv = 1 - ss(1, 1.6, f); if (sv > .01) { for (let k = 0; k < 3; k++) { const w = (t * .28 + k / 3) % 1; x.strokeStyle = `rgba(143,224,180,${(1 - w) * sv})`; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 48; i++) { const p = P(Math.cos(i / 48 * TAU) * w * 230, 0, Math.sin(i / 48 * TAU) * w * 230); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } city.forEach((c, i) => { if (i > 26) return; const d = Math.hypot(c[0], c[1]) / 230, w = (t * .28 * 3 % 1), b = Math.exp(-Math.pow((((d - w) % 1 + 1) % 1) * 5, 2)), p = P(c[0] * .6, 0, c[1] * .6); x.fillStyle = `rgba(143,224,180,${(.35 + b * .65) * sv})`; const s = 4 + b * 5; x.beginPath(); x.moveTo(p[0], p[1] - s); x.lineTo(p[0] + s, p[1]); x.lineTo(p[0], p[1] + s); x.lineTo(p[0] - s, p[1]); x.fill(); }); }
    x.strokeStyle = '#fefbf2'; x.lineWidth = 2.6; const pd = ss(.15, .85, f); x.beginPath(); for (const o of plan) { const n = Math.max(2, Math.round(o.length * pd / 2) * 2); poly(o, 0, n); } if (pd > 0) x.stroke();
    // blueprint
    const bp = ss(1.05, 1.9, f) * 700 * 1.2; if (bp > 1) { x.strokeStyle = 'rgba(207,220,182,.36)'; x.lineWidth = 1; x.beginPath(); for (const g of rings) if (g[0] < bp) plate(g[2]); for (const [X, Z, a, b] of posts) if (a < bp) { const p = P(X, a, Z), s = P(X, Math.min(b, bp), Z); x.moveTo(p[0], p[1]); x.lineTo(s[0], s[1]); } x.stroke(); }
    // construction
    const up = ss(2.02, 2.96, f) * 830; if (up > 1) { x.fillStyle = 'rgba(254,251,242,.07)'; x.beginPath(); for (const g of rings) if (g[0] < up) plate(g[2]); x.fill(); x.strokeStyle = '#fefbf2'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); for (const [X, Z, a, b] of posts) if (a < up) { const p = P(X, a, Z), s = P(X, Math.min(b, up), Z); x.moveTo(p[0], p[1]); x.lineTo(s[0], s[1]); } x.stroke(); if (up < 820) { x.strokeStyle = '#8fe0b4'; x.lineWidth = 3; const w = 64 - 50 * clamp((up - 90) / 520) + 16; x.beginPath(); for (let i = 0; i <= 32; i++) { const p = P(Math.cos(i / 32 * TAU) * w, up, Math.sin(i / 32 * TAU) * w); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } }
    // lights, beacon, city
    const lt = ss(3.05, 3.75, f); if (lt > 0) { for (const w of wins) if (w[1] < lt * 640) { const p = P(w[0], w[1], w[2]); x.fillStyle = w[3] < .3 ? '#fefbf2' : '#8fe0b4'; x.globalAlpha = .55 + .45 * Math.sin(t * (1 + w[3] * 2) + w[3] * 30); const s = Math.max(2, 3.4 * sc); x.fillRect(p[0] - s / 2, p[1] - s, s, s * 1.8); } x.globalAlpha = 1; }
    const be = ss(3.6, 3.95, f); if (be > 0) { const p = P(0, 838, 0), s = (9 + 2 * Math.sin(t * 2.4)) * be, g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], 110 * be); g.addColorStop(0, 'rgba(143,224,180,.75)'); g.addColorStop(1, 'rgba(143,224,180,0)'); x.fillStyle = g; x.fillRect(p[0] - 110, p[1] - 110, 220, 220); x.fillStyle = '#fefbf2'; x.beginPath(); x.moveTo(p[0], p[1] - s * 1.3); x.lineTo(p[0] + s, p[1]); x.lineTo(p[0], p[1] + s * 1.3); x.lineTo(p[0] - s, p[1]); x.fill(); }
    const cg = ss(4, 4.75, f); if (cg > 0) { x.strokeStyle = 'rgba(207,220,182,.8)'; x.lineWidth = 1.2; x.beginPath(); for (const [X, Z, w, h, d] of city) { const k = ss(d * .7, d * .7 + .3, cg) * h; if (k < 1) continue; const c = [[-w, -w], [w, -w], [w, w], [-w, w]], T = c.map(o => P(X + o[0], k, Z + o[1])), B = c.map(o => P(X + o[0], 0, Z + o[1])); T.forEach((p, i) => { const n = T[(i + 1) % 4]; x.moveTo(p[0], p[1]); x.lineTo(n[0], n[1]); x.moveTo(p[0], p[1]); x.lineTo(B[i][0], B[i][1]); }); } x.stroke(); }
    const cur = Math.min(4, Math.floor(f)); if (!calm) li.forEach((e, i) => { const o = (i ? ss(i, i + .14, f) : 1) * (i < 4 ? 1 - ss(i + .86, i + 1, f) : 1); show(e, o, (f < i + .2 && i ? 1 - o : o - 1) * 46); });
    lift.forEach((b, i) => b.toggleAttribute('aria-current', false)); lift[4 - cur].setAttribute('aria-current', 'step'); const lh = lift[0].offsetHeight; car.style.transform = `translateY(${lh * (4.5 - clamp(cur + ss(.86, 1, f - cur) * (cur < 4), 0, 4))}px) rotate(45deg)`;
  });
}

/* ---------- industries: split-flap board ---------- */
{
  const list = ['Real estate', 'Healthcare', 'Hospitality', 'Retail and e-commerce', 'Education', 'Financial services', 'Manufacturing', 'Construction', 'Automotive', 'Government', 'Professional services', 'Startups and SMEs'], AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-', bd = $('#board');
  bd.innerHTML = list.map(w => `<li aria-label="${w}">${'<s aria-hidden="true"></s>'.repeat(21)}</li>`).join('');
  const rows = [...bd.children].map((e, i) => ({e, c: [...e.children], w: list[i].toUpperCase().padEnd(21), n: null}));
  const start = (r, d = 0) => { if (r.n === null || r.n <= -900) r.n = r.w.split('').map((c, i) => c === ' ' ? 2 + d + (i >> 1) : 5 + d + i + (Math.random() * 5 | 0)); };
  let clk = 0, seen = false; if (calm) rows.forEach(r => r.c.forEach((s, i) => s.textContent = r.w[i])); else {
    rows.forEach(r => r.e.addEventListener('pointerenter', () => seen && start(r))); let idle = 0;
    run(bd, (t, dt, b) => { if (!seen && b.top < innerHeight * .78) { seen = true; rows.forEach((r, i) => start(r, i * 4)); idle = t + 7; } if (!seen) return; if (t > idle) { idle = t + 2.6; start(rows[Math.random() * 12 | 0]); } clk += dt; if (clk < .055) return; clk = 0;
      for (const r of rows) { if (!r.n || r.n <= -900) continue; let live = false; r.c.forEach((s, i) => { if (r.n[i] < 0) return; live = true; r.n[i]--; const c = r.n[i] < 0 ? r.w[i] : r.w[i] === ' ' ? ' ' : AB[Math.random() * 27 | 0]; if (s.textContent !== c) { s.textContent = c; s.className = s.className === 'f' ? 'g' : 'f'; } }); if (!live) r.n = null; } });
  }
}

/* ---------- crew: portraits open from visors ---------- */
{
  $('#crew').innerHTML = [['jishnu', 'Jishnu Das', 'Chief Client Officer'], ['arya', 'Arya Lakshmi', 'Chief Executive Officer'], ['razal', 'Razal Basheer', 'Creative Director'], ['anand', 'Anand B Arjun', 'Director, IT and Cybersecurity'], ['febin', 'Febin N Sani', 'Advisor']].map(([k, n, r]) => `<li><div class="ph"><div><img src="img/t-${k}.webp" alt="Portrait of ${n}" loading="lazy"><span class="gl"></span></div><span class="rm"></span></div><h3>${n}</h3><p>${r}</p></li>`).join('');
  const li = [...$('#crew').children]; if (!calm) {
    run($('#team'), () => li.map(e => e.getBoundingClientRect()).forEach((r, i) => { const e = li[i], top = r.top - (e._d || 0), p = 1 - top / innerHeight, o = ss(.30 + i * .035, .68 + i * .035, p); e._d = innerWidth > 900 ? (1 - clamp(p)) * [30, 130, 60, 160, 90][i] + [0, 34, 8, 44, 18][i] : 0; e.style.setProperty('--o', o.toFixed(3)); e.style.setProperty('--d', e._d.toFixed(1)); }));
    li.forEach(e => { const ph = e.firstElementChild; ph.addEventListener('pointermove', v => { if (v.pointerType === 'touch') return; const r = e.getBoundingClientRect(); ph.style.setProperty('--ry', ((v.clientX - r.left) / r.width - .5) * 22 + 'deg'); ph.style.setProperty('--rx', -((v.clientY - r.top) / r.height - .4) * 16 + 'deg'); }); ph.addEventListener('pointerleave', () => { ph.style.removeProperty('--rx'); ph.style.removeProperty('--ry'); }); });
  }
}

/* ---------- contact: the brief prints a pass ---------- */
{
  $('#chips').innerHTML = pillars.map(([t], i) => `<label><input type="checkbox" id="need${i}" value="${t}"><span>${t}</span></label>`).join('');
  const val = i => $(i).value.trim(), need = () => $$('#chips input:checked').map(x => x.value), brief = () => [need().length && 'We need: ' + need().join(', '), val('#who') && 'Name: ' + val('#who'), val('#co') && 'Brand: ' + val('#co'), val('#what')].filter(Boolean).join('\n\n');
  $('#pd').textContent = new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}); $('#bars').innerHTML = '<i></i>'.repeat(61);
  function sync() {
    $('#pn').textContent = val('#who') || 'Your name'; $('#pf').textContent = val('#co') || 'You'; $('#ps').textContent = need().join(', ') || 'Choose a service'; let h = 7; for (const c of brief() || 'mints') h = (h * 31 + c.codePointAt(0)) >>> 0; [...$('#bars').children].forEach(b => { h = (h * 1103515245 + 12345) >>> 0; b.style.setProperty('--n', 1 + (h >>> 16) % 4); });
    const done = !!need().length + !!val('#who') + !!val('#co') + !!val('#what'); $('.pass .rt i').style.setProperty('--go', [8, 28, 48, 68, 88][done] + '%'); $('#send').href = 'mailto:info@mintsglobal.ae?subject=' + encodeURIComponent('New project' + (val('#co') ? ' for ' + val('#co') : '')) + '&body=' + encodeURIComponent(brief());
  }
  $('#brief').addEventListener('input', sync); $('#brief').addEventListener('submit', e => e.preventDefault()); sync(); const tear = () => { $('#pass').classList.add('torn'); setTimeout(() => $('#pass').classList.remove('torn'), 2600); }; $('#send').addEventListener('click', tear);
  $('#brand').addEventListener('change', () => { if (!val('#co') && val('#brand')) { $('#co').value = val('#brand'); sync(); } });
  $('#copy').addEventListener('click', async () => { const t = brief(); if (!t) return $('#msg').textContent = 'Choose a service or write a line first.'; try { await navigator.clipboard.writeText(t); tear(); $('#msg').textContent = 'Brief copied. Paste it into an email to info@mintsglobal.ae.'; } catch { $('#msg').textContent = 'Copying is blocked here. Use “Email this brief” instead.'; } });
  if (!calm) $('#contact').addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = $('#pz').getBoundingClientRect(); $('#pass').style.setProperty('--ry', clamp((e.clientX - r.left - r.width / 2) / innerWidth, -.6, .6) * 26 + 'deg'); $('#pass').style.setProperty('--rx', -clamp((e.clientY - r.top - r.height / 2) / innerHeight, -.6, .6) * 20 + 'deg'); });
  new IntersectionObserver(([e]) => e.isIntersecting && $('#foot').classList.add('in'), {threshold: .4}).observe($('#foot'));
}
requestAnimationFrame(tick);
