import { Sim, VIEW } from './sim.js';

const STYLES = [
  { id: 'pixel', name: '16-Bit Sunset', load: () => import('./render-pixel.js').then((m) => m.PixelRenderer) },
  { id: 'toy', name: 'Handmade 3D', load: () => import('./render-toy.js').then((m) => m.ToyRenderer) },
  { id: 'crayon', name: 'Crayon Quest', load: () => import('./render-crayon.js').then((m) => m.CrayonRenderer) },
  { id: 'night', name: 'Lantern Night', load: () => import('./render-night.js').then((m) => m.NightRenderer) },
];
const $ = (q) => document.querySelector(q);
const stage = $('#stage'), hud = $('#hud'), logo = $('#logo'), note = $('#note');
const sim = new Sim();
const input = { left: false, right: false, jump: false, use: false };
let active = null, leaving = null, wipe = 0, busy = false, auto = false, autoAt = 0;

logo.innerHTML = ['JUMP', 'QUEST'].map((w) => `<span>${[...w].map((c, i) => `<b style="--i:${i}">${c}</b>`).join('')}</span>`).join(' ');

async function show(id) {
  const s = STYLES.find((x) => x.id === id);
  if (busy || active === s) return;
  busy = true;
  document.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === id)));
  if (!s.r) {
    note.textContent = `Loading ${s.name}`; note.hidden = false; await new Promise((ok) => setTimeout(ok, 60)); // let the message appear before the heavy work
    try {
      const R = await s.load(); await document.fonts.ready;
      const c = document.createElement('canvas'); c.className = `view ${id}`; stage.prepend(c);
      s.c = c; s.r = new R(c, sim); await s.r.ready;
    } catch (err) {
      console.error(err); note.textContent = `${s.name} could not start in this browser.`; busy = false; s.c?.remove(); return;
    }
    note.hidden = true;
  }
  leaving = active; active = s; wipe = leaving ? 0.001 : 1;
  for (const o of STYLES) if (o.c) { o.c.style.zIndex = o === s ? 2 : o === leaving ? 1 : 0; o.c.style.visibility = o === s || o === leaving ? 'visible' : 'hidden'; o.c.style.clipPath = ''; }
  s.r.enter?.(sim);
  document.body.dataset.style = id;
  logo.classList.remove('go'); void logo.offsetWidth; logo.classList.add('go');
  busy = false;
}

function hudUpdate() {
  const set = (q, v) => { const e = $(q); if (e.textContent !== v) e.textContent = v; };
  set('#h-coins', String(sim.coins).padStart(2, '0')); set('#h-score', String(sim.score).padStart(5, '0'));
  set('#h-lives', String(sim.lives));
  set('#h-power', sim.power === 'cloud' ? 'Cloud: jump twice' : sim.power === 'fireball' ? `Fireball ×${sim.ammo}` : 'No power-up');
  const b = sim.boss, on = b.state !== 'sleep' && !b.dead; $('#boss').hidden = !on; if (on) $('#boss i').style.width = `${b.hp / b.max * 100}%`;
  $('#won').hidden = !(sim.won > 1.2);
}

const STEP = 1 / 120; let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (active && !paused) advance(dt);
  requestAnimationFrame(frame);
}
function advance(dt) {
  acc += dt; while (acc >= STEP) { sim.step(STEP, input); acc -= STEP; }
  const ev = sim.events.slice();
  active.r.draw(sim, dt);
  if (leaving) {
    sim.events = ev; leaving.r.draw(sim, dt); sim.events = [];
    wipe += dt / 0.75; const k = 1 - (1 - Math.min(1, wipe)) ** 3;
    active.c.style.clipPath = `circle(${k * 110}% at ${(sim.p.x - sim.cam) / VIEW.w * 100}% ${(sim.p.y - 30) / VIEW.h * 100}%)`;
    if (wipe >= 1) { active.c.style.clipPath = ''; leaving.c.style.visibility = 'hidden'; leaving = null; }
  }
  if (auto) { autoAt += dt; if (autoAt > 5) { autoAt = 0; show(STYLES[(STYLES.indexOf(active) + 1) % 4].id); } }
  hudUpdate();
}

// Controls
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'use', KeyS: 'use' };
let paused = false, seen = true;
function take() { if (sim.bot) { sim.bot = false; sim.prev = {}; $('#mode').textContent = 'You are playing'; stage.classList.add('playing'); setAuto(false); } }
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^Digit[1-4]$/.test(e.code)) { setAuto(false); show(STYLES[+e.code.slice(5) - 1].id); return; }
  const onControl = e.target.closest?.('button,a') && e.code === 'Space';
  if (KEYS[e.code] && seen && !onControl) { e.preventDefault(); take(); input[KEYS[e.code]] = true; }
  if (e.code === 'KeyH' && seen) swapHero();
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });
addEventListener('blur', () => { for (const k in input) input[k] = false; });
document.querySelectorAll('[data-key]').forEach((b) => {
  const k = b.dataset.key, off = () => { input[k] = false; };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); take(); input[k] = true; });
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', (e) => e.preventDefault());
});
function swapHero() { sim.hero = sim.hero === 'tom' ? 'henry' : 'tom'; $('#hero').textContent = sim.hero === 'tom' ? 'Play as Henry' : 'Play as Tom'; }
function setAuto(v) { auto = v; autoAt = 0; $('#auto').setAttribute('aria-pressed', String(v)); }
$('#hero').addEventListener('click', swapHero);
$('#auto').addEventListener('click', () => setAuto(!auto));
$('#restart').addEventListener('click', () => { const h = sim.hero, b = sim.bot; sim.reset(); sim.hero = h; sim.bot = b; });
$('#bossgo').addEventListener('click', () => jumpTo(3060));
$('#watch').addEventListener('click', () => { sim.bot = true; $('#mode').textContent = 'Demo is playing itself'; stage.classList.remove('playing'); });
document.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { setAuto(false); show(b.dataset.pick); if (b.closest('article')) stage.scrollIntoView({ block: 'start' }); }));
function jumpTo(x) { Object.assign(sim.p, { x, y: 640, vx: 0, vy: 0, dead: 0, safe: x, ground: true }); sim.cam = Math.max(0, Math.min(4480 - 1280, x - 480)); }
const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; paused = !seen || window.__hold; }, { threshold: 0.1 }); io.observe(stage);

window.__demo = { sim, show, advance, jumpTo, STYLES, hold(v) { window.__hold = v; paused = v; }, get active() { return active; } };
show('pixel').then(() => requestAnimationFrame(frame));

// which world gets which style: kept on this device, and copied out as plain text
const rows = [...document.querySelectorAll('#worlds li')], label = { pixel: 'Pixel', toy: '3D' };
const put = (li, k) => { li.dataset.now = k; li.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === k))); };
try { const saved = JSON.parse(localStorage.getItem('jq-worlds') || '{}'); rows.forEach((li) => { if (label[saved[li.dataset.world]]) put(li, saved[li.dataset.world]); }); } catch { /* storage is off: start from the suggestion */ }
$('#worlds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; put(b.closest('li'), b.dataset.style); $('#copied').textContent = ''; try { localStorage.setItem('jq-worlds', JSON.stringify(Object.fromEntries(rows.map((li) => [li.dataset.world, li.dataset.now])))); } catch { /* not saved */ } });
$('#copyworlds').addEventListener('click', async () => {
  const text = rows.map((li) => `${li.dataset.world}: ${label[li.dataset.now]}`).join('\n'); let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  $('#copied').textContent = ok ? 'Copied. Paste it into the chat.' : text;
});
