const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
// Share of the remaining distance to cover in dt ms. Same feel at 60 Hz and 120 Hz.
const ease = (dt, tau) => calm ? 1 : 1 - Math.exp(-dt / tau);
const EASE = 'cubic-bezier(.23,1,.32,1)';

// Runs step(time, dt) while the element is on screen and step() returns true, then sleeps. Returns a function that wakes it.
function engine(el, step) {
  let seen = false, id = 0, last = 0;
  const tick = t => {
    id = 0;
    const more = step(t, last ? Math.min(40, t - last) : 8);
    last = more ? t : 0;
    if (more && seen && !calm) id = requestAnimationFrame(tick);
  };
  const wake = () => { if (!id && seen) id = requestAnimationFrame(tick); };
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; seen ? wake() : last = 0; }, { rootMargin: '60px' }).observe(el);
  return wake;
}
function once(els, fn, threshold = .25) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold });
  els.forEach(e => io.observe(e));
}
// Sizes are read by an observer, never inside a frame, so drawing does not force layout.
function sized(canvas, wake) {
  const s = { d: 1, w: 0, h: 0 };
  new ResizeObserver(([e]) => {
    s.d = Math.min(devicePixelRatio || 1, 2); s.w = e.contentRect.width; s.h = e.contentRect.height;
    canvas.width = Math.round(s.w * s.d); canvas.height = Math.round(s.h * s.d); wake();
  }).observe(canvas);
  return s;
}

/* Entrances */
const parts = $$('.shuttle .copy, .shuttle .deck, .liquid-frame, .lens .copy, .zen .copy, .policy, .dead-head .lead, .dead-facts > *, .otter .copy, .otter img, .index-head .lead, .accordion, .portrait, .about > .copy, .iss');
parts.forEach(p => { p.dataset.in = ''; });
once(parts, e => e.classList.add('in'), .12);

/* Night wipe. The night pictures load the first time someone goes for the button. */
const themeBtn = $('#theme');
function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  $('.theme-word').textContent = dark ? 'Day' : 'Night';
  themeBtn.setAttribute('aria-label', `Switch to ${dark ? 'day' : 'night'}`);
  $('meta[name=theme-color]').content = dark ? '#0f1a20' : '#dfe6e9';
}
paintTheme();
const ready = () => {
  const next = $$(root.dataset.theme === 'dark' ? '.layer .day' : '.layer .night');
  return Promise.all(next.map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
};
themeBtn.onpointerenter = themeBtn.onfocus = () => { ready(); };
let wiping = false;
themeBtn.onclick = async () => {
  if (wiping) return; wiping = true;
  await Promise.race([ready(), new Promise(r => setTimeout(r, 900))]);
  const r = themeBtn.getBoundingClientRect();
  root.style.setProperty('--wx', r.left + r.width / 2 + 'px'); root.style.setProperty('--wy', r.top + r.height / 2 + 'px');
  const go = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', root.dataset.theme); paintTheme(); };
  if (document.startViewTransition && !calm) await document.startViewTransition(go).finished.catch(() => {}); else go();
  wiping = false;
};

/* Exploded campus: five real layers that lift apart. The slider and the scroll both drive it. */
(() => {
  const box = $('#explode'), stage = $('.stage'), scrub = $('#scrub');
  const layers = $$('.layer').map(el => ({ el, y: +el.dataset.y, tag: $('b', el) }));
  let slide = 0, now = calm ? 0 : 1, start = 0, vh = innerHeight, fit = 1;
  const measure = () => { vh = innerHeight; fit = Math.min(1, box.clientHeight / (stage.offsetHeight * .72)); };
  measure();
  const paint = () => {
    for (const l of layers) { l.el.style.transform = `translate3d(0,${(l.y * now).toFixed(3)}%,0)`; l.tag.style.opacity = clamp(now * 2.4 - .7, 0, 1).toFixed(2); }
    stage.style.transform = `translate3d(0,${(-3.1 * now).toFixed(3)}%,0) scale(${(1 + (fit - 1) * now).toFixed(4)})`; // step back so the taller stack still fits
  };
  const goal = () => Math.max(slide, clamp((scrollY - vh * .08) / vh, 0, 1) * .8);
  const wake = engine(stage, (t, dt) => {
    if (!start) start = t;
    if (!calm && t - start < 450) { paint(); return true; } // hold the pieces apart for a beat, then let them land
    const g = goal(); now += (g - now) * ease(dt, t - start < 2200 ? 260 : 70);
    if (Math.abs(g - now) < .0008) now = g;
    paint(); return now !== g;
  });
  paint();
  const say = () => scrub.setAttribute('aria-valuetext', slide < .1 ? 'Together' : slide > .9 ? 'Fully apart' : 'Partly apart'); say();
  scrub.oninput = () => { slide = scrub.value / 100; say(); start = -9999; wake(); };
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(() => { measure(); paint(); wake(); }).observe(box);

  // Two carts drive the real route, as one compositor animation each.
  if (calm) return;
  const R = [[0.7999,0.5134],[0.8037,0.5169],[0.8033,0.5208],[0.8022,0.5248],[0.787,0.5296],[0.7833,0.5314],[0.7847,0.5342],[0.7787,0.5357],[0.7779,0.5339],[0.7558,0.5384],[0.7533,0.5372],[0.7509,0.5353],[0.7478,0.5361],[0.742,0.526],[0.7338,0.5062],[0.7308,0.4987],[0.729,0.4941],[0.7258,0.4888],[0.7105,0.4854],[0.6788,0.4797],[0.6781,0.4799],[0.6761,0.4801],[0.6662,0.4798],[0.6648,0.4802],[0.6633,0.48],[0.6619,0.4794],[0.6607,0.4784],[0.6598,0.4771],[0.6593,0.4758],[0.6254,0.4704],[0.5466,0.4538],[0.5373,0.4519],[0.5367,0.4537],[0.5357,0.4547],[0.5344,0.4553],[0.5336,0.4554],[0.533,0.4555],[0.5316,0.4552],[0.5304,0.4544],[0.5295,0.4532],[0.529,0.4519],[0.5294,0.4492],[0.5301,0.4482],[0.5312,0.4474],[0.5324,0.4471],[0.5297,0.4342],[0.5275,0.4243],[0.5229,0.4038],[0.515,0.3704],[0.508,0.3404],[0.4777,0.347],[0.4736,0.3476],[0.471,0.3479],[0.4688,0.3478],[0.4679,0.343],[0.4654,0.3468],[0.463,0.3487],[0.4585,0.3513],[0.4546,0.3528],[0.4512,0.3536],[0.4457,0.3545],[0.4425,0.3548],[0.4403,0.3552],[0.4385,0.3557],[0.437,0.3565],[0.4355,0.357],[0.4268,0.359],[0.3954,0.3661],[0.3948,0.3618],[0.386,0.31],[0.3607,0.3153],[0.3432,0.3188],[0.3411,0.3194],[0.3395,0.3204],[0.3383,0.3222],[0.3383,0.325],[0.3395,0.3382],[0.3325,0.3395],[0.2743,0.3522]], len = [0]; for (let i = 1; i < R.length; i++) len[i] = len[i - 1] + Math.hypot((R[i][0] - R[i - 1][0]) * 1.786, R[i][1] - R[i - 1][1]);
  const frames = () => R.map(([x, y], i) => ({ transform: `translate(${(x * stage.offsetWidth).toFixed(1)}px,${(y * stage.offsetHeight).toFixed(1)}px)`, offset: len[i] / len.at(-1) }));
  const runs = $$('.cart').map((c, i) => { c.style.opacity = 1; const a = c.animate(frames(), { duration: 46000, iterations: Infinity, direction: i ? 'alternate-reverse' : 'alternate' }); a.currentTime = i ? 9000 : 15000; return a; });
  // Safari keeps percentages at the size the animation started with, so set pixels again on every resize.
  new ResizeObserver(() => runs.forEach(a => a.effect.setKeyframes(frames()))).observe(stage);
  new IntersectionObserver(es => runs.forEach(a => es.at(-1).isIntersecting ? a.play() : a.pause())).observe(box.offsetHeight ? box : stage);
})();

/* Venom button: tendrils reach for the pointer. The filter is on only while they move. */
$$('.venom').forEach(b => {
  const goo = $('.goo', b), blobs = $$('i', goo), pos = blobs.map(() => [0, 0]);
  let mx = 0, my = 0, near = 0, want = 0, W = 0, H = 0;
  const wake = engine(b, (t, dt) => {
    near += (want - near) * ease(dt, 130);
    if (!want && near < .02) { near = 0; goo.classList.remove('live'); return false; }
    goo.classList.add('live');
    blobs.forEach((el, i) => {
      const a = i / blobs.length * 6.283 + t * .0006, wob = Math.sin(t * .0024 + i * 1.9);
      const hx = Math.cos(a) * (W - 12), hy = Math.sin(a) * (H - 12 + wob * 5 * near), reach = near * (.3 + .7 * (i % 3) / 2);
      const tx = hx + (clamp(mx, -W - 36, W + 36) - hx) * reach, ty = hy + (clamp(my, -H - 36, H + 36) - hy) * reach;
      const p = pos[i], k = ease(dt, 60 + (i % 4) * 45);
      p[0] += (tx - p[0]) * k; p[1] += (ty - p[1]) * k;
      el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) scale(${(.8 + wob * .15 + near * .3).toFixed(2)})`;
    });
    return true;
  });
  const track = e => {
    const r = b.getBoundingClientRect(); W = r.width / 2; H = r.height / 2;
    mx = e.clientX - r.left - W; my = e.clientY - r.top - H;
    const w = Math.abs(mx) < W + 80 && Math.abs(my) < H + 80 ? 1 : 0;
    if (w || want) { want = w; wake(); }
  };
  let on = false;
  new IntersectionObserver(es => { on = es.at(-1).isIntersecting; }).observe(b);
  if (calm) return;
  addEventListener('pointermove', e => { if (on) track(e); }, { passive: true });
  b.addEventListener('pointerdown', track);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') want = 0; });
  addEventListener('pointercancel', () => { want = 0; });
  b.addEventListener('focus', () => { W = b.offsetWidth / 2; H = b.offsetHeight / 2; mx = W; my = -H; want = 1; wake(); });
  b.addEventListener('blur', () => { want = 0; });
});

/* Text decode, once, on the project about hiding text. Each letter keeps its width so nothing reflows. */
if (!calm) once($$('[data-decode]'), h => {
  const text = h.textContent, G = 'abdeghkmnopqrsuvxyz0123456789#%&?';
  h.setAttribute('aria-label', text); h.textContent = '';
  const chars = [...text].map(c => { const x = document.createElement('span'); x.className = 'dc'; x.setAttribute('aria-hidden', 'true'); x.textContent = c; h.append(x); return [x, c]; });
  chars.map(([x]) => x.getBoundingClientRect().width).forEach((w, i) => { chars[i][0].style.width = w + 'px'; });
  let t0 = 0, last = 0;
  const step = t => {
    t0 ||= t; const n = (t - t0) / 110;
    if (t - last > 48) { last = t; chars.forEach(([x, c], i) => { x.textContent = n > i + 3 ? c : G[Math.random() * G.length | 0]; }); }
    if (n < chars.length + 4) requestAnimationFrame(step); else { h.textContent = text; h.removeAttribute('aria-label'); }
  };
  requestAnimationFrame(step);
}, .6);

/* Number odometer */
$$('.odo').forEach(o => {
  const to = o.dataset.to, from = o.dataset.from.padStart(to.length, '0'), end = to.padStart(from.length, ' ');
  o.setAttribute('role', 'img'); o.setAttribute('aria-label', to); o.textContent = '';
  const turn = (col, n) => { col.style.transform = `translateY(${-n}em)`; col.dataset.d = n; };
  const cols = [...end].map((c, i) => {
    const s = document.createElement('span'), col = document.createElement('span'); col.className = 'col';
    for (let k = 0; k < 10; k++) { const d = document.createElement('i'); d.textContent = k; col.append(d); }
    turn(col, +from[i]); s.append(col); o.append(s); return [col, c, s];
  });
  once([o], () => o.closest('.huge')?.classList.add('in'));
  once([o], () => setTimeout(() => cols.forEach(([col, c, s], i) => {
    col.style.transitionDelay = i * 130 + 'ms'; turn(col, +c || 0);
    // Close each column up to its new digit, so a 1 does not float in a wide gap.
    const r = document.createRange(); r.selectNodeContents(col.children[+c || 0]);
    if (c !== ' ') s.animate([{ width: s.offsetWidth + 'px' }, { width: r.getBoundingClientRect().width + 'px' }], { duration: calm ? 0 : 500, delay: calm ? 0 : 900 + i * 130, easing: EASE, fill: 'forwards' });
    else s.animate([{ width: s.offsetWidth + 'px', opacity: 1 }, { width: 0, opacity: 0 }], { duration: calm ? 0 : 600, delay: calm ? 0 : 1100, easing: EASE, fill: 'forwards' });
  }), calm ? 0 : 350), .6);
});

/* Carousel depth */
(() => {
  const c = $('#carousel'), figs = $$('figure', c), n = figs.length, cap = $('#car-cap'); let at = 0, x0 = null;
  const lay = () => figs.forEach((f, i) => {
    let o = ((i - at) % n + n) % n; if (o > n / 2) o -= n;
    const a = Math.abs(o), s = Math.sign(o);
    f.style.transform = `translate3d(${o * 74 - s * (a - 1) * 26}%,0,${-a * 210}px) rotateY(${-s * 24}deg)`;
    f.style.opacity = [1, 1, 0][a]; f.style.zIndex = 9 - a; f.classList.toggle('now', !o); f.setAttribute('aria-hidden', !!o);
  });
  const go = d => { at = (at + d + n) % n; lay(); cap.textContent = $('figcaption', figs[at]).textContent; };
  lay();
  $$('.car-nav button').forEach(b => { b.onclick = () => go(+b.dataset.dir); });
  c.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(d); } };
  c.onpointerdown = e => { x0 = e.clientX; };
  addEventListener('pointerup', e => {
    if (x0 === null) return; const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40) go(d < 0 ? 1 : -1);
    else { const r = c.getBoundingClientRect(), k = (e.clientX - r.left) / r.width; if (k < .3) go(-1); else if (k > .7) go(1); }
  });
  addEventListener('pointercancel', () => { x0 = null; });
})();

/* Image accordion: full-width panels sliding over each other, so only transforms move */
(() => {
  const box = $('.accordion'), ps = $$('button', box), n = ps.length;
  const open = k => ps.forEach((p, i) => {
    p.setAttribute('aria-expanded', i === k);
    p.style.transform = `translateX(${((i <= k ? i * 13 : 100 - (n - i) * 13) / 74 * 100).toFixed(2)}%)`;
  });
  open(0);
  ps.forEach((p, i) => { p.onclick = () => open(i); p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(i); }); });
})();

/* Dead reckoning replay: drag through 30 seconds without GPS. It plays once by itself. */
(() => {
  const D = JSON.parse($('#drive').textContent), inp = $('#blackout'), box = $('#replay'), STEP = .5;
  const at = (l, t) => { const i = Math.min(t / STEP | 0, l.length - 2), f = t / STEP - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * f, l[i][1] + (l[i + 1][1] - l[i][1]) * f]; };
  const lines = [['raw', '.t-raw', '.c-raw', '#off-raw'], ['model', '.t-model', '.c-model', '#off-model']].map(([k, ...q]) => [D[k], ...q.map(x => $(x))]), car = $('.c-true');
  const put = (c, p) => { c.setAttribute('cx', p[0].toFixed(1)); c.setAttribute('cy', p[1].toFixed(1)); };
  const draw = t => {
    const real = at(D.true, t); put(car, real); $('#secs').textContent = Math.round(t); inp.setAttribute('aria-valuetext', `${Math.round(t)} seconds without GPS`);
    for (const [l, path, dot, out] of lines) {
      const p = at(l, t); put(dot, p); out.textContent = Math.round(Math.hypot(p[0] - real[0], p[1] - real[1]));
      path.setAttribute('d', 'M' + [...l.slice(0, Math.floor(t / STEP) + 1), p].map(v => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L'));
    }
  };
  let t = 30, play = false;
  const wake = engine(box, (_, dt) => { if (!play) return false; t = Math.min(30, t + dt / 1000 * 5); inp.value = t; draw(t); return play = t < 30; });
  inp.oninput = () => { play = false; draw(t = +inp.value); };
  if (!calm) { inp.value = t = 0; draw(0); once([$('#plate')], () => setTimeout(() => { if (+inp.value === 0) { play = true; wake(); } }, 500), .6); }
})();

/* 3D parallax: the road, the traces and the cars float at three depths over a tilting plate */
(() => {
  const s = $('#parallax'), plate = $('#plate'); let tx = 0, ty = 0, x = 0, y = 0, sy = null, top = 0, h = 1, vh = innerHeight;
  if (calm) return;
  const measure = () => { let e = plate; top = 0; while (e) { top += e.offsetTop; e = e.offsetParent; } h = plate.offsetHeight; vh = innerHeight; };
  const wake = engine(s, (t, dt) => {
    const goal = clamp((scrollY + vh / 2 - top - h / 2) / vh, -1, 1); if (sy === null) sy = goal;
    const k = ease(dt, 110); x += (tx - x) * k; y += (ty - y) * k; sy += (goal - sy) * ease(dt, 55);
    plate.style.transform = `rotateX(${(sy * -34 - y * 10).toFixed(3)}deg) rotateY(${(x * 9).toFixed(3)}deg)`;
    return Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - sy) > .002;
  });
  new ResizeObserver(() => { measure(); wake(); }).observe(document.body);
  addEventListener('scroll', wake, { passive: true });
  s.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth - .5; ty = e.clientY / vh - .5; wake(); });
  s.addEventListener('pointerleave', () => { tx = ty = 0; wake(); });
})();

/* Shared WebGL setup */
function program(gl, vs, fs, names) {
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  return Object.fromEntries(names.map(k => [k, gl.getUniformLocation(pr, k)]));
}
// The graphics driver finishes building a shader on its first draw. Do that while the page is idle, not mid-scroll.
const warm = draw => { const go = () => (window.requestIdleCallback || setTimeout)(draw); document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }); };
const texture = (gl, src) => new Promise((ok, no) => {
  const im = new Image(); im.onerror = no;
  im.onload = async () => {
    try {
      await im.decode(); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      ok(x);
    } catch (e) { no(e); }
  };
  im.src = src;
});

/* Liquid distortion: ripples under the pointer, and melts the form into what the model sees */
(() => {
  const box = $('#liquid'), still = $('img', box), tabs = $$('.tabs button');
  let swap = b => { still.src = b.dataset.src; }, touched = false, dead = false;
  const choose = b => { if (b.getAttribute('aria-pressed') === 'true') return; tabs.forEach(t => t.setAttribute('aria-pressed', t === b)); still.alt = b.dataset.alt; cv.setAttribute('aria-label', b.dataset.alt); swap(b); };
  tabs.forEach(b => { b.onclick = () => { touched = true; choose(b); }; });
  const cv = document.createElement('canvas'), gl = !calm && cv.getContext('webgl', { alpha: false });
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', still.alt);
  if (!gl) return;
  const u = program(gl, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}', `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 m;uniform float t,p,f;
float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
void main(){vec2 q=vec2(v.x,1.-v.y),d=q-m;float r=length(d),b=sin(p*3.1416);
vec2 w=vec2(n(q*5.+t*.4)-.5,n(q*5.+7.-t*.4)-.5);
vec2 o=normalize(d+1e-4)*sin(r*38.-t*7.)*exp(-r*7.)*.026*f+w*(exp(-r*5.)*.12*f+b*.3);
float e=smoothstep(0.,1.,clamp(p*1.9-n(q*4.+t*.35)*.6-n(q*9.-t*.5)*.3,0.,1.));
gl_FragColor=mix(texture2D(A,clamp(q+o,0.,1.)),texture2D(B,clamp(q+o,0.,1.)),p>0.?e:0.);}`, ['A', 'B', 'm', 't', 'p', 'f']);
  if (!u) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);
  warm(() => { gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); });
  const cache = {}, get = s => cache[s] ||= texture(gl, s);
  const bail = () => { dead = true; still.style.visibility = ''; cv.remove(); swap = b => { still.src = b.dataset.src; }; }; // back to the plain picture
  cv.addEventListener('webglcontextlost', bail);
  // Start loading a little before the form scrolls in, not on page load.
  const io = new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) return; io.disconnect(); Promise.all(tabs.map(b => get(b.dataset.src))).then(run).catch(bail); }, { rootMargin: '500px' });
  io.observe(box);
  function run([first]) {
    let A = first, B = first, p = 0, force = 0, push = 0, m = [.5, .5], tm = [.5, .5], s;
    const wake = engine(box, (t, dt) => {
      if (!s.w || dead) return false;
      push *= Math.exp(-dt / 700); force += (push - force) * ease(dt, 160); const k = ease(dt, 90); m = m.map((v, i) => v + (tm[i] - v) * k);
      if (p > 0) { p += dt / 1000; if (p >= 1) { A = B; p = 0; } }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B);
      if (force < .004 && push < .004) force = push = 0;
      gl.uniform2fv(u.m, m); gl.uniform1f(u.t, t / 1000 % 1000); gl.uniform1f(u.p, p); gl.uniform1f(u.f, force);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (still.style.visibility !== 'hidden') still.style.visibility = 'hidden';
      return p > 0 || force > 0 || push > 0;
    });
    box.append(cv); s = sized(cv, wake);
    swap = b => get(b.dataset.src).then(x => { if (p > .5) A = B; B = x; p = .001; wake(); }).catch(bail);
    box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); tm = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; if (!push && !force) m = [...tm]; push = 1; wake(); });
    once([box], () => setTimeout(() => { if (!touched) choose(tabs[1]); }, 1100), .7);
  }
})();

/* Particle portrait: the graphics card places every point, so the page thread stays free. It settles, then stops. */
(() => {
  const c = $('#portrait'), box = c.parentElement;
  const gl = !calm && c.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  const N = innerWidth < 760 ? 100 : 136, pts = new Float32Array(N * N * 4);
  for (let i = 0; i < N * N; i++) pts.set([(i % N + .5) / N, ((i / N | 0) + .5) / N, Math.random(), Math.random()], i * 4);
  const u = program(gl, `attribute vec4 a;uniform sampler2D I;uniform vec2 m;uniform float g,f,s;varying vec3 c;
void main(){c=texture2D(I,a.xy).rgb;float k=clamp(g*1.7-a.z*.7,0.,1.);k=1.-pow(1.-k,4.);
float an=a.w*6.283+a.z*4.;vec2 h=a.xy,st=.5+vec2(cos(an),sin(an))*(.35+a.z*.28);vec2 p=mix(st,h,k);
vec2 d=p-m;float r=length(d);p+=normalize(d+1e-4)*exp(-r*r*70.)*(.055+.07*a.z)*f;
p=(p-.5)/1.24;gl_Position=vec4(p.x*2.,-p.y*2.,0.,1.);float l=dot(c,vec3(.33));gl_PointSize=s*(.86+l*.3+f*exp(-r*r*50.)*.25);}`,
  'precision mediump float;varying vec3 c;void main(){float d=length(gl_PointCoord-.5);float k=1.-smoothstep(.42,.5,d);gl_FragColor=vec4(c*k,k);}', ['I', 'm', 'g', 'f', 's']);
  if (!u || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  warm(() => { gl.drawArrays(gl.POINTS, 0, 1); gl.flush(); });
  const off = () => { c.hidden = true; box.classList.remove('live'); };
  c.addEventListener('webglcontextlost', off);
  const io = new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) return; io.disconnect(); texture(gl, 'img/avatar.jpg').then(run).catch(off); }, { rootMargin: '400px' });
  io.observe(box);
  function run() {
    let g = 0, f = 0, want = 0, m = [9, 9], tm = m, s; c.hidden = false; box.classList.add('live');
    const wake = engine(box, (t, dt) => {
      if (!s.w) return false;
      if (seen) g = Math.min(1, g + dt / 2400); f += (want - f) * ease(dt, 140); const k = ease(dt, 60); m = m.map((v, i) => v + (tm[i] - v) * k);
      if (!want && f < .004) f = 0;
      gl.viewport(0, 0, c.width, c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2fv(u.m, m); gl.uniform1f(u.g, g); gl.uniform1f(u.f, f); gl.uniform1f(u.s, c.width / 1.24 / N);
      gl.drawArrays(gl.POINTS, 0, N * N);
      return g < 1 || f > 0 && (f < .995 || Math.hypot(tm[0] - m[0], tm[1] - m[1]) > .0005);
    });
    let seen = false; once([box], () => { seen = true; wake(); }, .35);
    s = sized(c, wake);
    const at = e => { const r = c.getBoundingClientRect(); tm = [((e.clientX - r.left) / r.width - .5) * 1.24 + .5, ((e.clientY - r.top) / r.height - .5) * 1.24 + .5]; if (!f) m = [...tm]; want = 1; wake(); };
    c.onpointermove = c.onpointerdown = at; c.onpointerleave = c.onpointercancel = () => { want = 0; wake(); };
    c.onpointerup = e => { if (e.pointerType !== 'mouse') { want = 0; wake(); } };
  }
})();

/* Spiral gallery, built from the list and turned by it: the row you are reading faces you */
const rows = $$('.row');
const byId = Object.fromEntries(rows.map(r => [r.dataset.id, r]));
const nameOf = id => $('h3', byId[id]).textContent;
(() => {
  const s = $('#spiral'), h = $('#helix'), list = $('.rows');
  if (calm) return;
  const cards = rows.map((r, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = `card t-${r.dataset.tint}`;
    if (r.dataset.img) { const im = new Image(); im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.src = `img/${r.dataset.img}.webp`; b.append(im); }
    { const t = document.createElement('span'); t.textContent = $('h3', r).textContent; b.append(t); }
    b.onclick = () => { history.replaceState(null, '', '#' + r.id); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    const shade = document.createElement('i'); b.append(shade); b.shade = shade; h.append(b); return b;
  });
  let cur = null, tops = [], y0 = 0, total = 1, side = true, R = 200, gap = 90, vh = innerHeight, near = null, turn = 0;
  const measure = () => {
    vh = innerHeight; const lr = list.getBoundingClientRect(), sr = s.getBoundingClientRect(); y0 = lr.top + scrollY; total = lr.height;
    tops = rows.map(r => r.offsetTop + r.offsetHeight / 2 + (r.offsetParent === list ? 0 : -list.offsetTop));
    side = getComputedStyle(s).position === 'sticky'; R = Math.min(sr.width * .42, 250, (sr.width - cards[0].offsetWidth) / 2 + (side ? 40 : -10)); gap = cards[0].offsetHeight * 1.24;
    if (!side) y0 = sr.top + scrollY;
  };
  const goal = () => {
    if (!side) return clamp((scrollY + vh * .72 - y0) / (vh * 1.1), 0, 1) * (rows.length - 1); // on phones it turns as it passes by
    const y = scrollY + vh / 2 - y0; let i = 0; while (i < tops.length - 1 && tops[i + 1] < y) i++;
    return i >= tops.length - 1 ? tops.length - 1 : clamp(i + (y - tops[i]) / (tops[i + 1] - tops[i]), 0, tops.length - 1);
  };
  const wake = engine(s, (t, dt) => {
    const g = clamp(goal() + turn, 0, rows.length - 1); cur = cur === null ? g : cur + (g - cur) * ease(dt, 95);
    const lim = side ? vh * .62 : 330;
    cards.forEach((c, i) => {
      const k = i - cur, y = k * gap; // one card height apart on screen, so cards never cover each other
      if (Math.abs(y) > lim) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; return; }
      const a = k * .86, z = Math.cos(a);
      c.style.visibility = 'visible'; c.style.pointerEvents = z > .2 ? 'auto' : 'none';
      c.style.transform = `translate3d(${(Math.sin(a) * R).toFixed(1)}px,${(y * (1100 + (1 - z) * R) / 1100).toFixed(1)}px,${((z - 1) * R).toFixed(1)}px) rotateY(${(Math.sin(a) * 34).toFixed(1)}deg)`;
      c.shade.style.opacity = (.72 * (1 - (z + 1) / 2)).toFixed(2);
    });
    const r = side ? rows[Math.round(cur)] : null;
    if (r !== near) { near?.classList.remove('on'); r?.classList.add('on'); near = r; }
    return Math.abs(g - cur) > .002;
  });
  new ResizeObserver(() => { measure(); wake(); }).observe(document.body);
  addEventListener('scroll', wake, { passive: true });
  let x0 = null, t0 = 0;
  s.onpointerdown = e => { x0 = e.clientX; t0 = turn; };
  addEventListener('pointermove', e => { if (x0 !== null) { turn = t0 - (e.clientX - x0) / 90; wake(); } }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (x0 !== null) { x0 = null; if (side) { turn = 0; wake(); } } });
})();

/* Toast stack */
const toasts = $('#toasts');
function toast(msg, undo) {
  const li = document.createElement('li'); li.className = 'enter';
  const s = document.createElement('span'); s.textContent = msg; li.append(s);
  let timer; const close = () => { clearTimeout(timer); if (li.gone) return; li.gone = true; li.classList.add('exit'); order(); setTimeout(() => li.remove(), 320); };
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); close(); }; li.append(b); }
  const order = () => [...toasts.children].filter(x => !x.gone).reverse().forEach((x, i) => { x.style.transform = `translateY(${-i * 11}px) scale(${1 - i * .05})`; x.style.opacity = i > 2 ? 0 : 1; if (i > 3) x.shut(); });
  li.shut = close; toasts.append(li); order(); li.offsetWidth; li.classList.remove('enter');
  const arm = () => { timer = setTimeout(() => toasts.matches(':hover, :focus-within') ? arm() : close(), 5200); }; arm();
}

/* Shortlist: save, swipe, drag to reorder, delete with undo, copy */
const sl = $('#sl'), panel = $('#shortlist'), copy = $('#copy');
let saved = [];
try { saved = [...new Set(JSON.parse(store.get('shortlist')) || [])].filter(id => byId[id]); } catch {}
function sync() {
  store.set('shortlist', JSON.stringify(saved));
  rows.forEach(r => { const on = saved.includes(r.dataset.id); $('.save', r).setAttribute('aria-pressed', on); $('.swipe-save', r).textContent = on ? 'Remove' : 'Save'; });
  panel.classList.toggle('has', !!saved.length); copy.hidden = !saved.length;
}
function item(id) {
  const li = document.createElement('li'); li.dataset.id = id;
  li.innerHTML = '<div><div class="in"><button class="grip" type="button"></button><button class="del" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>';
  const grip = $('.grip', li), n = nameOf(id);
  grip.textContent = n; grip.setAttribute('aria-label', `${n}. Drag, or use the up and down arrow keys, to reorder`);
  $('.del', li).setAttribute('aria-label', `Remove ${n}`); $('.del', li).onclick = () => remove(id);
  grip.onkeydown = e => {
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault();
    const o = live(), j = o.indexOf(li) + d; if (!o[j]) return;
    d < 0 ? o[j].before(li) : o[j].after(li); reorder(); grip.focus();
  };
  grip.onpointerdown = e => lift(e, li, grip);
  return li;
}
const live = () => $$('li:not(.gone)', sl);
const reorder = () => { saved = live().map(l => l.dataset.id); sync(); };
function add(id, at = saved.length, quiet) {
  if (saved.includes(id)) return;
  const li = item(id), before = live()[at];
  li.classList.add('gone'); before ? before.before(li) : sl.append(li); li.offsetWidth; li.classList.remove('gone');
  saved.splice(at, 0, id); sync();
  if (!quiet) toast(`Saved ${nameOf(id)}`, () => remove(id, true));
}
function remove(id, quiet) {
  const at = saved.indexOf(id); if (at < 0) return;
  const li = live().find(l => l.dataset.id === id), hadFocus = li.contains(document.activeElement);
  li.classList.add('gone'); setTimeout(() => li.remove(), 340);
  saved.splice(at, 1); sync();
  if (hadFocus) (saved.length ? $('.del', live()[Math.min(at, saved.length - 1)]) : $('.save', byId[id])).focus({ preventScroll: true });
  if (!quiet) toast(`Removed ${nameOf(id)}`, () => add(id, at, true));
}
const toggle = id => saved.includes(id) ? remove(id) : add(id);
function lift(e, li, grip) {
  if (e.button) return;
  grip.setPointerCapture(e.pointerId); li.classList.add('lift');
  let y0 = e.clientY;
  const move = ev => {
    const dy = ev.clientY - y0; li.style.transform = `translateY(${dy}px)`;
    const o = live(), i = o.indexOf(li), nb = o[i + Math.sign(dy)];
    if (nb && Math.abs(dy) > nb.offsetHeight / 2) {
      const h = nb.offsetHeight, up = dy < 0;
      // Move the neighbour, not the held row: moving the held row would drop its pointer capture.
      up ? li.after(nb) : li.before(nb);
      nb.animate([{ transform: `translateY(${up ? -h : h}px)` }, { transform: 'none' }], { duration: calm ? 0 : 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      y0 += up ? -h : h; li.style.transform = `translateY(${ev.clientY - y0}px)`;
    }
  };
  const drop = () => { grip.onpointermove = grip.onpointerup = grip.onpointercancel = null; li.classList.remove('lift'); li.style.transform = ''; reorder(); };
  grip.onpointermove = move; grip.onpointerup = grip.onpointercancel = drop;
}
saved.forEach(id => sl.append(item(id))); sync();

$('#picks').onclick = () => { ['deadreckoning', 'zenlens', 'shuttle'].forEach(id => add(id, saved.length, true)); toast('Added three picks', () => ['deadreckoning', 'zenlens', 'shuttle'].forEach(id => remove(id, true))); $('.grip', live()[0]).focus({ preventScroll: true }); };
copy.onclick = async () => {
  const text = saved.map(id => { const a = $('.acts a', byId[id]); return `${nameOf(id)}${a ? ': ' + a.href : ''}`; }).join('\n');
  try { await navigator.clipboard.writeText(text); } catch { toast('Your browser blocked copying'); return; }
  copy.classList.add('done'); $('span', copy).textContent = 'Copied'; toast('Shortlist copied');
  setTimeout(() => { copy.classList.remove('done'); $('span', copy).textContent = 'Copy as text'; }, 2200);
};

/* Swipe actions on project rows */
rows.forEach(r => {
  const face = $('.row-face', r), id = r.dataset.id; let x0, y0, dx = 0, on = false, open = 0;
  const rest = v => { open = v; face.style.transform = v ? `translateX(${v}px)` : ''; r.classList.toggle('openx', !!v); };
  $('.save', r).onclick = () => toggle(id);
  $('.swipe-save', r).onclick = () => { toggle(id); rest(0); };
  face.onpointerdown = e => { if (e.button || e.target.closest('a,button')) return; x0 = e.clientX; y0 = e.clientY; on = true; dx = 0; };
  face.onpointermove = e => {
    if (!on) return;
    const mx = e.clientX - x0;
    if (!r.classList.contains('drag')) { if (Math.abs(mx) < 8 || Math.abs(mx) < Math.abs(e.clientY - y0)) return; r.classList.add('drag'); face.setPointerCapture(e.pointerId); getSelection().removeAllRanges(); }
    dx = clamp(open + mx, -260, 0); face.style.transform = `translateX(${dx}px)`;
  };
  const end = e => {
    if (!on) return; on = false;
    if (!r.classList.contains('drag')) { rest(0); return; }
    r.classList.remove('drag');
    if (e.type === 'pointerup' && dx < -190) { toggle(id); rest(0); } else rest(dx < -55 ? -110 : 0);
  };
  face.onpointerup = face.onpointercancel = end;
});

/* ASCII globe with the live station, drawn from a ready-made sheet of characters */
(() => {
  const LAND = '00000000000000000000000000000000000000000000000000000000000000000001fe0ff800000000000000000000000fe3fffc00d00000180000000000192fc7fff80000002003800000000018bec07ff800000201fff4100003c003cbf83fe0000c0037ffffff8087ffffffae3f80007fcff7ffffffff03ffffffbc1c0600effffffffffffe07fffff8300c0003dfffffffffff5c0083fff83a000022cfffffffffe0400000fffe3f0000209fffffffff80c000007fffbf80005ffffffffffff08000001ffffc00001ffffffffffff00000001ffffc00001ffd7fffffffd00000001ffff800005df87fffffff900000001fffe000007073fffffff6000000001fffe000007097fffffffa200000000fffc000003e00fffffff0c000000007ff8000007f98fffffff90000000001f0800000fffef7fffff80000000000f0000001fffff8fffff0000000000060400001ffff7f1fdfc0000000000072080001ffff3e0f1e8000000000001e000003ffffbc0e1f08000000000003000003fffff00607000000000000011d0001fffff80601000000000000003f0000fffff80000040000000000003fe00043fff00008300000000000003fe00001ffe00006e00000000000007ff80001ffc00002688000000000007ffe0000ff800002007000000000007fff0000ff800000c03800000000003fff0000ff800000000000000000001ffe0000ffc80000019000000000000ffe0000ff98000007d8000000000007fe0000ff1000000ff8000000000007fc00007f3000003ffc00000000000ff000007e0000003ffe00000000000ff000007e0000003ffe00000000000fe000003c0000001ffe00000000000fc0000020000000103c00000000001f80000000000000001c02000000001e00000000000000000002000000000c00000000000000000004000000001c000000000000000000080000000018000000000000000000000000000018000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000004000000000f01fffff800000000000e000002efffefffffffc00000102f4f0001fffffffffffffff0001ffffff8001fffffffffffffffe0023fffffc01c3fffffffffffffffc0007fffffff3fffffffffffffffffe0ffdfffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
  const el = $('#globe'), dot = $('.station'), g = el.getContext('2d'), out = $('#iss-live'), W = 74, H = 44, chars = '.:=+*%#@';
  const land = (la, lo) => { const r = clamp((90 - la) / 3 | 0, 0, 59), c = ((lo + 180) / 3 | 0) % 120, d = parseInt(LAND[r * 30 + (c >> 2)], 16); return d >> (3 - c % 4) & 1; };
  // Latitude, longitude and light never change per cell, so work them out once.
  const cells = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const x = ((c + .5) / W * 2 - 1) * 1.08, y = (1 - (r + .5) / H * 2) * 1.08, q = x * x + y * y; if (q > 1) continue;
    const z = Math.sqrt(1 - q), light = clamp(z * .75 - x * .3 + y * .3, 0, .999);
    cells.push([c, r, Math.asin(y) * 57.3, Math.atan2(x, z) * 57.3, 2 + (light * 6 | 0), light > .45 ? 0 : 1]);
  }
  let pos = null, last = 0, spin = 80, asked = 0, sheet, s, cw = 0, ch = 0;
  const makeSheet = () => {
    cw = Math.floor(el.width / W); ch = Math.floor(el.height / H);
    sheet = document.createElement('canvas'); sheet.width = cw * chars.length; sheet.height = ch;
    const x = sheet.getContext('2d'); x.font = `600 ${ch * .98}px ui-monospace, Menlo, Consolas, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    [...chars].forEach((k, i) => { x.fillStyle = i < 2 ? '#48606a' : '#cfe0dd'; x.fillText(k, cw * (i + .5), ch * .54); });
  };
  const locate = async () => {
    try {
      const j = await (await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: AbortSignal.timeout(8000) })).json();
      const { latitude: la, longitude: lo, altitude: al, velocity: v } = j;
      if (![la, lo, al, v].every(Number.isFinite)) throw 0;
      pos = [la, lo];
      out.textContent = `Right now it is ${Math.round(al)} km above ${Math.abs(la).toFixed(1)}°${la < 0 ? 'S' : 'N'}, ${Math.abs(lo).toFixed(1)}°${lo < 0 ? 'W' : 'E'}, moving at ${Math.round(v).toLocaleString('en')} km/h.`;
    } catch { if (!pos) out.textContent = 'The tracking service isn’t answering, so this globe is turning without it.'; }
    wake();
  };
  const wake = engine(el, t => {
    if (!s.w) return false;
    if (!asked || t - asked > 10000) { asked = t || 1; locate(); }
    if (t - last < 32) return true;
    const dt = Math.min(100, t - last); last = t;
    if (pos && !calm) { const d = ((pos[1] + Math.sin(t / 6000) * 40 - spin + 540) % 360) - 180; spin += clamp(d, -30, 30) * ease(dt, 900); } else if (pos) spin = pos[1]; else spin -= dt * .012;
    if (!sheet) makeSheet();
    const ox = (el.width - cw * W) >> 1, oy = (el.height - ch * H) >> 1;
    for (const q of cells) { // only repaint the characters that changed
      const [c, r, la, lo, a, b] = q, k = land(la, (((lo + spin + 180) % 360) + 360) % 360 - 180) ? a : b;
      if (q[6] === k) continue; q[6] = k;
      g.clearRect(ox + c * cw, oy + r * ch, cw, ch); g.drawImage(sheet, k * cw, 0, cw, ch, ox + c * cw, oy + r * ch, cw, ch);
    }
    let show = 0;
    if (pos) {
      const la = pos[0] / 57.3, lo = (pos[1] - spin) / 57.3, z = Math.cos(la) * Math.cos(lo);
      show = z > -.2 ? 1 : 0;
      dot.style.transform = `translate(${((Math.cos(la) * Math.sin(lo) * .98 + 1) * s.w / 2).toFixed(1)}px,${((1 - Math.sin(la) * .98) * s.h / 2).toFixed(1)}px)`;
    }
    dot.style.opacity = show; el.dataset.station = show ? 'on' : '';
    return true;
  });
  s = sized(el, () => { sheet = null; cells.forEach(q => { q[6] = -1; }); last = 0; wake(); });
})();

/* Tether explosion: tags hang off the button on springs. Snap it and they drop, then reel back in, then rest. */
(() => {
  const st = $('.tether-stage'), cv = $('canvas', st), g = cv.getContext('2d'), core = $('.core', st);
  const n = $$('li', st).map((el, i, a) => ({ el, i, a: i / a.length * 6.283, x: 0, y: 0, vx: 0, vy: 0, w: 0, h: 0 }));
  let pick = n[0], cut = 0, held = null, set = false, left = 0, s;
  const STEP = 1000 / 120;
  const home = o => [o.hx, o.hy];
  const place = () => { // start on a ring (on phones two columns, with a free row for the button), then nudge apart until no tag touches another or the button
    const wide = s.w >= 560, all = [...n, { hx: 0, hy: 0, w: core.offsetWidth, h: core.offsetHeight, fixed: true }];
    n.forEach(o => { [o.hx, o.hy] = wide ? [Math.cos(o.a) * s.w * (o.i % 2 ? .27 : .4), Math.sin(o.a) * s.h * (o.i % 2 ? .3 : .42)] : [(o.i % 2 ? 1 : -1) * s.w * .24, [-1, -.75, -.5, -.25, .33, .66, 1][o.i >> 1] * s.h * .43]; });
    for (let r = 0; r < 400; r++) all.forEach((p, i) => all.forEach((q, j) => {
      if (j <= i) return; const dx = q.hx - p.hx, dy = q.hy - p.hy, ox = (p.w + q.w) / 2 + 14 - Math.abs(dx), oy = (p.h + q.h) / 2 + 12 - Math.abs(dy); if (ox <= 0 || oy <= 0) return;
      const ax = ox < oy ? 'hx' : 'hy', d = Math.min(ox, oy) / 2 * (Math.sign(ax === 'hx' ? dx : dy) || 1); if (!p.fixed) p[ax] -= d; if (!q.fixed) q[ax] += d;
      for (const o of [p, q]) if (!o.fixed) { o.hx = clamp(o.hx, (o.w - s.w) / 2, (s.w - o.w) / 2); o.hy = clamp(o.hy, (o.h - s.h) / 2, (s.h - o.h) / 2); }
    }));
  };
  const seat = () => { // measure the tags and put them in place, before anyone scrolls here
    if (!s?.w) return; set = true; n.forEach(o => { o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; }); place();
    n.forEach(o => { [o.x, o.y] = home(o); o.vx = o.vy = 0; o.el.style.transform = `translate3d(${(s.w / 2 + o.x - o.w / 2).toFixed(1)}px,${(s.h / 2 + o.y - o.h / 2).toFixed(1)}px,0)`; });
  };
  const wake = engine(st, (t, dt) => {
    if (!s.w) return false;
    const { d, w, h } = s, loose = !!cut && t - cut < 1500, back = clamp((t - cut - 1500) / 900, 0, 1);
    if (!set) seat();
    let busy = !!held || !!cut && t - cut < 2500;
    for (left = Math.min(left + dt, 60); left >= STEP; left -= STEP) for (const o of n) {
      if (o === held) continue;
      const [hx, hy] = home(o);
      if (loose) o.vy += .14; else { const k = (cut ? .004 + .03 * back : .03) / 3.6; o.vx += (hx - o.x) * k; o.vy += (hy - o.y) * k; }
      const f = loose ? .9925 : .927; o.vx *= f; o.vy *= f; o.x += o.vx; o.y += o.vy;
      const bx = w / 2 - o.w / 2, by = h / 2 - o.h / 2;
      if (Math.abs(o.x) > bx) { o.x = Math.sign(o.x) * bx; o.vx *= -.7; }
      if (Math.abs(o.y) > by) { o.y = Math.sign(o.y) * by; o.vy *= -.55; }
    }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const ink = root.dataset.theme === 'dark' ? '#ffe3b4' : '#24170a'; g.lineCap = 'round';
    const X = w / 2, Y = h / 2;
    for (const o of n) {
      const [hx, hy] = home(o); if (Math.abs(hx - o.x) + Math.abs(hy - o.y) + Math.abs(o.vx) + Math.abs(o.vy) > .15) busy = true;
      o.el.style.transform = `translate3d(${(X + o.x - o.w / 2).toFixed(1)}px,${(Y + o.y - o.h / 2).toFixed(1)}px,0) rotate(${clamp(o.vx * 1.4, -24, 24).toFixed(1)}deg)`;
      const len = Math.hypot(o.x, o.y), sag = clamp(90 - len * .16, 0, 70);
      g.strokeStyle = o === pick ? '#fff' : ink; g.lineWidth = o === pick ? 7 : clamp(5 - len * .008, 2, 5); g.beginPath();
      if (loose) { // two frayed ends curling away from the break
        const q = clamp((t - cut) / 420, 0, 1), a = .5 * (1 - q), c = Math.sin(t * .02 + o.i) * 14 * q;
        g.moveTo(X, Y); g.quadraticCurveTo(X + o.x * a * .5 + c, Y + o.y * a * .5 - c, X + o.x * a, Y + o.y * a);
        g.moveTo(X + o.x, Y + o.y); g.quadraticCurveTo(X + o.x * (1 - a * .5) - c, Y + o.y * (1 - a * .5) + c, X + o.x * (1 - a), Y + o.y * (1 - a));
      } else if (cut && back < .35) { g.moveTo(X, Y); g.lineTo(X + o.x * back / .35, Y + o.y * back / .35); }
      else { g.moveTo(X, Y); g.quadraticCurveTo(X + o.x / 2, Y + o.y / 2 + sag, X + o.x, Y + o.y); }
      g.stroke();
    }
    const b = (t - cut) / 600;
    if (cut && b < 1 && b >= 0) { g.lineWidth = 22 * (1 - b); g.strokeStyle = '#fff'; g.beginPath(); g.arc(X, Y, 66 + b * w * .5, 0, 6.283); g.stroke(); }
    return busy;
  });
  s = sized(cv, () => { set = false; seat(); wake(); }); seat(); document.fonts?.ready.then(() => { seat(); wake(); });
  new MutationObserver(wake).observe(root, { attributeFilter: ['data-theme'] }); // redraw the ropes in the new ink
  const out = $('#readout');
  const show = o => { // name the projects behind a tool
    const ids = o.el.dataset.p.split(' '); pick.el.classList.remove('on'); (pick = o).el.classList.add('on');
    $('.tool', out).textContent = o.el.textContent; $('.lead', out).textContent = `${o.el.dataset.kind}, in ${ids.length} of these projects`;
    $('ul', out).replaceChildren(...ids.map(id => { const li = document.createElement('li'), a = document.createElement('a'); a.href = '#p-' + id; a.textContent = nameOf(id); li.append(a); return li; })); wake();
  };
  show(pick);
  core.onclick = () => {
    if (calm) return;
    cut = performance.now();
    n.forEach(o => { const d = Math.hypot(o.x, o.y) || 1, v = 13 + Math.random() * 11; o.vx += o.x / d * v; o.vy += o.y / d * v - 3; }); wake();
  };
  n.forEach(o => {
    o.el.onpointerenter = e => { if (e.pointerType === 'mouse' && !held && o !== pick && !(cut && performance.now() - cut < 2600)) show(o); };
    o.el.addEventListener('focusin', () => { if (o !== pick) show(o); });
    o.el.onpointerdown = e => { if (o !== pick) show(o); o.el.setPointerCapture(e.pointerId); held = o; wake(); };
    o.el.onpointermove = e => { if (held !== o) return; const r = st.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; o.vx = (x - o.x) * .3; o.vy = (y - o.y) * .3; o.x = x; o.y = y; wake(); };
    o.el.onpointerup = o.el.onpointercancel = () => { held = null; wake(); };
  });
})();

/* Avatar fan out: hovering spreads the team and names them, a tap or Enter keeps them open */
(() => {
  const fan = $('#fan'), names = $$('em', fan).map(e => e.textContent); let kept = false;
  const open = o => { fan.setAttribute('aria-expanded', o); fan.setAttribute('aria-label', o ? `Teammates: ${names.join(', ')}. Hide` : 'Show teammates'); };
  fan.onpointerenter = e => { if (e.pointerType === 'mouse') open(true); };
  fan.onpointerleave = e => { if (e.pointerType === 'mouse' && !kept) open(false); };
  fan.onclick = () => { kept = !kept; open(kept); };
  if (matchMedia('(hover: none)').matches) once([fan], () => { kept = true; open(true); }); // no hover on phones, so it opens by itself
})();

/* Nav bar: mark the section being read */
(() => {
  const links = $$('nav a[href^="#"]:not(.me)'), spots = links.map(a => $(a.hash)); let tops = [];
  const mark = () => { let k = -1; tops.forEach((t, i) => { if (scrollY + innerHeight * .4 >= t) k = i; }); if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) k = links.length - 1; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  new ResizeObserver(() => { tops = spots.map(e => e.getBoundingClientRect().top + scrollY); mark(); }).observe(document.body);
  addEventListener('scroll', mark, { passive: true });
})();
