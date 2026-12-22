const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
root.classList.add('js');

// Runs draw() every frame, only while the element is on screen and the tab is visible.
function loop(el, draw) {
  let on = false, id = 0;
  const tick = t => { id = 0; draw(t); if (on && !calm) id = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(tick); }, { rootMargin: '80px' }).observe(el);
}
function once(els, fn, threshold = .25) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold });
  els.forEach(e => io.observe(e));
}
function fit(canvas) {
  const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  return { d, w, h };
}

/* Entrances, staggered inside each section */
$$('section, footer').forEach(s => {
  const parts = $$('.about-text p, .portrait, .numbers dl > div, .accordion, .liquid-frame, .tabs button, .note, .carousel, .car-nav, .par-copy p, .par-copy .btn, .index-intro, .iss-copy p, .people p, .fan, .foot-top .venom, .foot-top p', s);
  parts.forEach((p, i) => { p.dataset.in = ''; p.style.setProperty('--q', i % 5); });
});
once($$('[data-in]'), e => e.classList.add('in'), .08);

/* Dark mode wipe */
const themeBtn = $('#theme');
function paintTheme() {
  const dark = root.dataset.theme === 'dark';
  $('.theme-word').textContent = dark ? 'Light' : 'Dark';
  themeBtn.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  $('meta[name=theme-color]').content = dark ? '#123a63' : '#5bb6ee';
}
paintTheme();
themeBtn.onclick = () => {
  const go = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', root.dataset.theme); paintTheme(); };
  document.startViewTransition && !calm ? document.startViewTransition(go) : go();
};

/* Exploded before/after hero. Boxes are where ZenLens redacted its own sample form, in % of the page. */
const BOXES = [[52.8, 29.9, 15.3, 2, 'PHONE_1'], [6.5, 36.5, 23.3, 2.4, 'EMAIL_1'], [6.5, 50.7, 14.4, 2, 'AADHAAR_1'], [52.8, 50.7, 10.5, 2.2, 'PAN_1'], [19.1, 57.3, 8.8, 2.2, 'PASSPORT_1'], [61.4, 57.3, 10.7, 2, 'VOTER_ID_1'], [57.4, 69, 11.9, 2, 'IFSC_1'], [13.3, 69.2, 14.7, 1.8, 'BANK_ACCOUNT_1'], [6.5, 75.7, 18.4, 2.2, 'UPI_ID_1']];
['.s2', '.s3', '.s4'].forEach((s, k) => BOXES.forEach(([x, y, w, h, t]) => {
  const i = document.createElement('i');
  i.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  if (k === 2) i.textContent = `[${t}]`;
  $(s).append(i);
}));
const ex = $('#explode'), scrub = $('#scrub');
function setExplode(p) {
  ex.style.setProperty('--p', p);
  ex.style.setProperty('--e', Math.sin(Math.PI * p));
  scrub.setAttribute('aria-valuetext', p < .1 ? 'Before: the original form' : p > .9 ? 'After: private fields covered' : 'Taken apart');
}
let intro = 0;
scrub.oninput = () => { cancelAnimationFrame(intro); setExplode(scrub.value / 100); };
if (calm) setExplode(.5); else {
  const t0 = performance.now() + 500;
  setExplode(0); scrub.value = 0;
  const run = t => { const k = clamp((t - t0) / 1700, 0, 1), p = .5 * (1 - (1 - k) ** 4); setExplode(p); scrub.value = p * 100; if (k < 1) intro = requestAnimationFrame(run); };
  intro = requestAnimationFrame(run);
}

/* Venom button: blobs crawl round the edge and lunge at the pointer */
$$('.venom').forEach(b => {
  const blobs = $$('.goo i', b), pos = blobs.map(() => [0, 0]);
  let mx = 0, my = 0, near = 0, want = 0;
  addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    mx = e.clientX - r.left - r.width / 2; my = e.clientY - r.top - r.height / 2;
    want = Math.abs(mx) < r.width / 2 + 70 && Math.abs(my) < r.height / 2 + 70 ? 1 : 0;
  }, { passive: true });
  b.addEventListener('focus', () => { mx = b.offsetWidth / 2; my = -20; want = 1; });
  b.addEventListener('blur', () => { want = 0; });
  loop(b, t => {
    near += (want - near) * .08;
    const W = b.offsetWidth / 2 - 14, H = b.offsetHeight / 2 - 8;
    blobs.forEach((el, i) => {
      const a = i / blobs.length * 6.283 + t * .0005, wob = Math.sin(t * .0021 + i * 1.9);
      const hx = Math.cos(a) * (W + 4), hy = Math.sin(a) * (H + 3 + wob * 6);
      const reach = near * (.35 + .65 * (i % 3) / 2);
      const tx = hx + (clamp(mx, -W - 34, W + 34) - hx) * reach, ty = hy + (clamp(my, -H - 34, H + 34) - hy) * reach;
      const p = pos[i], ease = .05 + (i % 4) * .025;
      p[0] += (tx - p[0]) * ease; p[1] += (ty - p[1]) * ease;
      el.style.cssText = `--x:${p[0].toFixed(1)}px;--y:${p[1].toFixed(1)}px;--s:${(1 + wob * .25 + near * .35).toFixed(2)}`;
    });
  });
});

/* Text decode. Each letter keeps its own width so nothing reflows. */
const GLYPHS = 'abdeghkmnopqrsuvxyz0123456789#%&?';
if (!calm) once($$('[data-decode]'), h => {
  const text = h.textContent;
  h.setAttribute('aria-label', text); h.textContent = '';
  const chars = [];
  text.split(' ').forEach((w, i) => {
    if (i) h.append(' ');
    const s = document.createElement('span'); s.className = 'dw'; s.setAttribute('aria-hidden', 'true');
    for (const c of w) { const x = document.createElement('span'); x.className = 'dc'; x.textContent = c; s.append(x); chars.push([x, c]); }
    h.append(s);
  });
  chars.map(([x]) => x.getBoundingClientRect().width).forEach((w, i) => { chars[i][0].style.width = w + 'px'; });
  const t0 = performance.now(); let last = 0;
  const step = t => {
    const n = (t - t0) / 34;
    if (t - last > 45) { last = t; chars.forEach(([x, c], i) => { x.textContent = n > i + 8 ? c : GLYPHS[Math.random() * GLYPHS.length | 0]; }); }
    if (n < chars.length + 11) requestAnimationFrame(step); else { h.textContent = text; h.removeAttribute('aria-label'); }
  };
  requestAnimationFrame(step);
}, .4);

/* Number odometer */
$$('.odo').forEach(o => {
  const to = o.dataset.to, from = o.dataset.from.padStart(to.length, '0'), end = to.padStart(from.length, ' ');
  o.setAttribute('role', 'img'); o.setAttribute('aria-label', to); o.textContent = '';
  const cols = [...end].map((c, i) => {
    const s = document.createElement('span');
    if (c === '.') { s.textContent = c; o.append(s); return; }
    const col = document.createElement('span'); col.className = 'col'; col.style.setProperty('--d', +from[i] || 0);
    for (let k = 0; k < 10; k++) { const d = document.createElement('i'); d.textContent = k; col.append(d); }
    s.append(col); o.append(s);
    return [col, c, s];
  }).filter(Boolean);
  once([o], () => cols.forEach(([col, c, s], i) => {
    col.style.transitionDelay = i * 130 + 'ms'; col.style.setProperty('--d', +c || 0);
    if (c === ' ') { s.style.transition = 'width .7s 1s, opacity .5s .8s'; s.style.width = s.offsetWidth + 'px'; s.offsetWidth; s.style.width = 0; s.style.opacity = 0; }
  }), .5);
});

/* Particle portrait */
(() => {
  const c = $('#portrait'), g = c.getContext('2d'), img = new Image();
  const N = innerWidth < 760 ? 92 : 128;
  let parts = null, mx = -9, my = -9, born = 0;
  img.onload = () => {
    const o = document.createElement('canvas'); o.width = o.height = N;
    const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    let px;
    try { px = x.getImageData(0, 0, N, N).data; } catch { c.hidden = true; $('.fallback').style.display = 'block'; return; } // file:// blocks pixel reads
    parts = [];
    for (let i = 0; i < N * N; i++) {
      const a = Math.random() * 6.28, r = .5 + Math.random() * .7;
      const hx = (i % N + .5) / N, hy = ((i / N | 0) + .5) / N;
      parts.push({ hx, hy, x: calm ? hx : .5 + Math.cos(a) * r, y: calm ? hy : .5 + Math.sin(a) * r, vx: 0, vy: 0, k: .012 + Math.random() * .016, c: `rgb(${px[i * 4]},${px[i * 4 + 1]},${px[i * 4 + 2]})`, l: (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765 });
    }
    loop(c, t => {
      const { d, w } = fit(c), S = w * d, cell = S / N;
      if (!born) born = t;
      g.clearRect(0, 0, S, S);
      for (const p of parts) {
        const dx = p.x - mx, dy = p.y - my, q = dx * dx + dy * dy;
        if (q < .016) { const f = (.016 - q) * .22 / (Math.sqrt(q) + .01); p.vx += dx * f; p.vy += dy * f; }
        p.vx = (p.vx + (p.hx - p.x) * p.k) * .87; p.vy = (p.vy + (p.hy - p.y) * p.k) * .87;
        p.x += p.vx; p.y += p.vy;
        const s = cell * (.74 + p.l * .22 + Math.sin(t * .0016 + p.hx * 9 + p.hy * 7) * .1);
        g.fillStyle = p.c; g.fillRect(p.x * S - s / 2, p.y * S - s / 2, s, s);
      }
    });
  };
  img.src = 'img/avatar.jpg';
  c.onpointermove = e => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; };
  c.onpointerleave = () => { mx = my = -9; };
})();

/* Image accordion */
const arts = $$('.accordion article');
const openArt = a => arts.forEach(x => { x.classList.toggle('open', x === a); $('button', x).setAttribute('aria-expanded', x === a); });
arts.forEach(a => {
  $('button', a).onclick = () => openArt(a);
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') openArt(a); });
});

/* Liquid distortion: one WebGL quad that ripples under the pointer and melts between pictures */
(() => {
  const box = $('#liquid'), still = $('img', box), tabs = $$('.tabs button');
  const pick = b => tabs.forEach(t => t.setAttribute('aria-pressed', t === b));
  let swap = b => { still.src = b.dataset.src; };
  tabs.forEach(b => { b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') return; pick(b); still.alt = b.dataset.alt; cv.setAttribute('aria-label', b.dataset.alt); swap(b); }; });
  const cv = document.createElement('canvas'), gl = !calm && cv.getContext('webgl');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', still.alt);
  if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 sa,sb,m;uniform float t,p,f;
float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),u=fract(q);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
vec2 cov(vec2 u,vec2 s){return (u-vec2(.5,1.-.5*s.y))*s+vec2(.5,1.-.5*s.y);}
void main(){vec2 q=vec2(v.x,1.-v.y),d=q-m;float r=length(d);
float w=n(q*4.+t*.35)+.5*n(q*9.-t*.5);
vec2 warp=vec2(n(q*5.+t*.4)-.5,n(q*5.+7.-t*.4)-.5);
vec2 o=normalize(d+1e-4)*sin(r*38.-t*7.)*exp(-r*7.)*.028*f+warp*exp(-r*5.)*.13*f+warp*.006;
float e=smoothstep(0.,1.,clamp(p*1.9-w*.6,0.,1.)),b=sin(p*3.1416);
o+=warp*b*.35;
vec2 ua=(q+o-.5)*sa+vec2(.5),ub=(q+o-.5)*sb+vec2(.5);
gl_FragColor=mix(texture2D(A,clamp(ua,0.,1.)),texture2D(B,clamp(ub,0.,1.)),e);}`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(pr, k), u = Object.fromEntries(['A', 'B', 'sa', 'sb', 'm', 't', 'p', 'f'].map(k => [k, U(k)]));
  const load = src => new Promise((ok, no) => {
    const im = new Image(); im.onerror = no;
    im.onload = () => {
      const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { return no(e); }
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      ok({ x, r: im.width / im.height });
    };
    im.src = src;
  });
  const cache = {}, get = s => cache[s] ||= load(s);
  const bail = () => { still.style.visibility = ''; cv.remove(); swap = b => { still.src = b.dataset.src; }; }; // back to the plain picture
  cv.addEventListener('webglcontextlost', bail);
  let A, B, p = 0, force = 0, tf = 0, m = [.5, .5], tm = [.5, .5];
  get(tabs[0].dataset.src).then(first => {
    A = B = first; box.append(cv); still.style.visibility = 'hidden';
    swap = b => { still.src = b.dataset.src; get(b.dataset.src).then(x => { if (p > .5) A = B; B = x; p = .001; }).catch(bail); };
    box.onpointermove = e => { const r = box.getBoundingClientRect(); tm = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; tf = 1; };
    box.onpointerleave = () => { tf = 0; };
    const scale = (i, r) => i > r ? [r / i, 1] : [1, i / r];
    loop(box, t => {
      const { w, h } = fit(cv); gl.viewport(0, 0, cv.width, cv.height);
      force += (tf - force) * .06; tf *= .985; m = m.map((v, i) => v + (tm[i] - v) * .12);
      if (p > 0) { p += .017; if (p >= 1) { A = B; p = 0; } }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.x);
      gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);
      gl.uniform2fv(u.sa, scale(A.r, w / h)); gl.uniform2fv(u.sb, scale(B.r, w / h));
      gl.uniform2fv(u.m, m); gl.uniform1f(u.t, t / 1000 % 1000); gl.uniform1f(u.p, p); gl.uniform1f(u.f, force);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  }).catch(() => {});
})();

/* Carousel depth */
(() => {
  const c = $('#carousel'), figs = $$('figure', c), n = figs.length; let at = 0, x0 = null;
  const lay = () => figs.forEach((f, i) => {
    let o = ((i - at) % n + n) % n; if (o > n / 2) o -= n;
    const a = Math.abs(o);
    f.style.cssText = `--o:${o};--a:${a};--v:${[1, .75, .3][a]};z-index:${9 - a}`;
    f.classList.toggle('now', !o); f.setAttribute('aria-hidden', !!o);
  });
  const go = d => { at = (at + d + n) % n; lay(); };
  lay();
  $$('.car-nav button').forEach(b => { b.onclick = () => go(+b.dataset.dir); });
  c.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(d); } };
  c.onpointerdown = e => { x0 = e.clientX; };
  addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(e.clientX < x0 ? 1 : -1); x0 = null; });
  addEventListener('pointercancel', () => { x0 = null; });
})();

/* 3D parallax */
(() => {
  const s = $('#parallax'), scene = $('.scene', s); let tx = 0, ty = 0, x = 0, y = 0;
  $$('.lay', s).forEach(l => l.style.setProperty('--k', l.dataset.z));
  if (calm) return;
  s.onpointermove = e => { const r = s.getBoundingClientRect(); tx = .5 - (e.clientX - r.left) / r.width; ty = .5 - (e.clientY - r.top) / r.height; };
  s.onpointerleave = () => { tx = ty = 0; };
  loop(s, () => {
    x += (tx - x) * .07; y += (ty - y) * .07;
    const r = s.getBoundingClientRect(), sy = clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1) * .4;
    scene.style.setProperty('--mx', x.toFixed(4)); scene.style.setProperty('--my', y.toFixed(4)); scene.style.setProperty('--sy', sy.toFixed(4));
  });
})();

/* Spiral gallery, built from the project list below it */
const rows = $$('.row');
const byId = Object.fromEntries(rows.map(r => [r.dataset.id, r]));
const nameOf = id => $('h3', byId[id]).textContent;
(() => {
  const s = $('#spiral'), h = $('#helix');
  const cards = rows.map(r => {
    const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = `card t-${r.dataset.tint}`;
    if (r.dataset.img) { const i = new Image(); i.loading = 'lazy'; i.alt = ''; i.src = `img/${r.dataset.img}.jpg`; b.append(i); }
    else { const t = document.createElement('span'); t.textContent = $('h3', r).textContent; b.append(t); }
    b.onclick = () => { history.replaceState(null, '', '#' + r.id); r.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); r.animate?.([{ transform: 'translateX(14px)' }, { transform: 'none' }], { duration: 500, delay: 700, easing: 'ease-out' }); };
    h.append(b); return b;
  });
  if (calm) return;
  let cur = null;
  loop(s, t => {
    const r = s.getBoundingClientRect(), goal = clamp(-r.top / (r.height - innerHeight), 0, 1) * (cards.length - 1);
    cur = cur === null ? goal : cur + (goal - cur) * .1;
    const small = innerWidth < 760, R = small ? innerWidth * .4 : Math.min(innerWidth * .27, 480), gap = innerHeight * (small ? .1 : .125);
    cards.forEach((c, i) => {
      const k = i - cur, a = k * .82 + t * .00006, z = Math.cos(a);
      const y = k * gap;
      c.style.visibility = Math.abs(y) > innerHeight * .85 ? 'hidden' : 'visible';
      c.style.transform = `translate3d(${(Math.sin(a) * R).toFixed(1)}px,${y.toFixed(1)}px,${(z * R - R * .75).toFixed(1)}px) rotateY(${(a * 57.3).toFixed(1)}deg)`;
      c.style.zIndex = Math.round(z * 100) + 100;
      c.style.filter = `brightness(${(.62 + .38 * (z + 1) / 2).toFixed(2)})`;
      c.style.pointerEvents = z > 0 ? 'auto' : 'none';
    });
  });
})();

/* Toast stack */
const toasts = $('#toasts');
function toast(msg, undo) {
  const li = document.createElement('li'); li.className = 'enter';
  const s = document.createElement('span'); s.textContent = msg; li.append(s);
  let timer; const close = () => { clearTimeout(timer); if (li.gone) return; li.gone = true; li.classList.add('exit'); order(); setTimeout(() => li.remove(), 320); };
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); close(); }; li.append(b); }
  const order = () => [...toasts.children].filter(x => !x.gone).reverse().forEach((x, i) => { x.style.setProperty('--n', i); if (i > 3) x.shut(); });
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
  li.innerHTML = '<div><div class="in"><button class="grip" type="button"></button><button class="del" type="button">×</button></div></div>';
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

copy.onclick = async () => {
  const text = saved.map(id => { const a = $('.acts a', byId[id]); return `${nameOf(id)}${a ? ': ' + a.href : ''}`; }).join('\n');
  try { await navigator.clipboard.writeText(text); } catch { toast('Your browser blocked copying'); return; }
  copy.classList.add('done'); $('span', copy).textContent = 'Copied'; toast('Shortlist copied');
  setTimeout(() => { copy.classList.remove('done'); $('span', copy).textContent = 'Copy as text'; }, 2200);
};

/* Swipe actions on project rows */
rows.forEach(r => {
  const face = $('.row-face', r), id = r.dataset.id; let x0, y0, dx = 0, on = false, open = 0;
  const rest = v => { open = v; face.style.transform = v ? `translateX(${v}px)` : ''; };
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

/* ASCII globe with the live station */
(() => {
  const LAND = '00000000000000000000000000000000000000000000000000000000000000000001fe0ff800000000000000000000000fe3fffc00d00000180000000000192fc7fff80000002003800000000018bec07ff800000201fff4100003c003cbf83fe0000c0037ffffff8087ffffffae3f80007fcff7ffffffff03ffffffbc1c0600effffffffffffe07fffff8300c0003dfffffffffff5c0083fff83a000022cfffffffffe0400000fffe3f0000209fffffffff80c000007fffbf80005ffffffffffff08000001ffffc00001ffffffffffff00000001ffffc00001ffd7fffffffd00000001ffff800005df87fffffff900000001fffe000007073fffffff6000000001fffe000007097fffffffa200000000fffc000003e00fffffff0c000000007ff8000007f98fffffff90000000001f0800000fffef7fffff80000000000f0000001fffff8fffff0000000000060400001ffff7f1fdfc0000000000072080001ffff3e0f1e8000000000001e000003ffffbc0e1f08000000000003000003fffff00607000000000000011d0001fffff80601000000000000003f0000fffff80000040000000000003fe00043fff00008300000000000003fe00001ffe00006e00000000000007ff80001ffc00002688000000000007ffe0000ff800002007000000000007fff0000ff800000c03800000000003fff0000ff800000000000000000001ffe0000ffc80000019000000000000ffe0000ff98000007d8000000000007fe0000ff1000000ff8000000000007fc00007f3000003ffc00000000000ff000007e0000003ffe00000000000ff000007e0000003ffe00000000000fe000003c0000001ffe00000000000fc0000020000000103c00000000001f80000000000000001c02000000001e00000000000000000002000000000c00000000000000000004000000001c000000000000000000080000000018000000000000000000000000000018000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000004000000000f01fffff800000000000e000002efffefffffffc00000102f4f0001fffffffffffffff0001ffffff8001fffffffffffffffe0023fffffc01c3fffffffffffffffc0007fffffff3fffffffffffffffffe0ffdfffffffffffffffffffffffffffffffffffffffffffffffffffffffff', el = $('#globe'), W = 72, H = 52, ramp = '=+*%#@';
  const land = (la, lo) => { const r = clamp((90 - la) / 3 | 0, 0, 59), c = ((lo + 180) / 3 | 0) % 120, d = parseInt(LAND[r * 30 + (c >> 2)], 16); return d >> (3 - c % 4) & 1; };
  let pos = null, last = -99, spin = 80, asked = 0;
  const locate = async () => {
    const out = $('#iss-live');
    try {
      const j = await (await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: AbortSignal.timeout(8000) })).json();
      const { latitude: la, longitude: lo, altitude: al, velocity: v } = j;
      if (![la, lo, al, v].every(Number.isFinite)) throw 0;
      pos = [la, lo];
      out.textContent = `Right now it is ${Math.round(al)} km above ${Math.abs(la).toFixed(1)}°${la < 0 ? 'S' : 'N'}, ${Math.abs(lo).toFixed(1)}°${lo < 0 ? 'W' : 'E'}, moving at ${Math.round(v).toLocaleString('en')} km/h.`;
    } catch { if (!pos) out.textContent = 'The tracking service isn’t answering, so the globe is turning without it.'; }
  };
  loop(el, t => {
    if (!asked || t - asked > 10000) { asked = t || 1; locate().then(() => { if (calm) draw(); }); }
    if (t - last < 70) return;
    last = t; spin = pos ? pos[1] + Math.sin(t / 5000) * 55 : spin - 1.4; draw(); // sway about the station so it stays in view
  });
  function draw() {
    let mark = -1;
    if (pos) {
      const la = pos[0] / 57.3, lo = (pos[1] - spin) / 57.3, R = 1.09;
      const x = Math.cos(la) * Math.sin(lo) * R, z = Math.cos(la) * Math.cos(lo) * R, y = Math.sin(la) * R;
      if (z > 0 || x * x + y * y > 1) mark = Math.round((1 - y / 1.12) * H / 2 - .5) * W + Math.round((x / 1.12 + 1) * W / 2 - .5);
    }
    let s = '';
    for (let r = 0; r < H; r++) {
      const y = (1 - (r + .5) / H * 2) * 1.12;
      for (let c = 0; c < W; c++) {
        const x = ((c + .5) / W * 2 - 1) * 1.12, q = x * x + y * y;
        if (mark >= 0 && Math.abs(r * W + c - mark) < 2) { s += `<b>${'[@]'[r * W + c - mark + 1]}</b>`; continue; }
        if (q > 1) { s += ' '; continue; }
        const z = Math.sqrt(1 - q), lo = Math.atan2(x, z) * 57.3 + spin, light = clamp(z * .75 - x * .3 + y * .3, 0, .999);
        s += land(Math.asin(y) * 57.3, ((lo + 180) % 360 + 360) % 360 - 180) ? ramp[light * 6 | 0] : light > .45 ? '.' : ':';
      }
      s += '\n';
    }
    el.innerHTML = s; // only characters from the fixed ramp above
  }
})();

/* Tether explosion: skills hang off the core on springs; the core snaps them loose, then they reel back in */
(() => {
  const st = $('.tether-stage'), cv = $('canvas', st), g = cv.getContext('2d'), core = $('.core', st);
  let cut = 0, held = null, blast = -9999;
  const n = $$('li', st).map((el, i, a) => ({ el, i, a: i / a.length * 6.283, x: 0, y: 0, vx: 0, vy: 0, w: 0, h: 0, set: false }));
  const measure = () => n.forEach(o => { o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; });
  measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);
  core.onclick = () => {
    if (calm) return;
    cut = blast = performance.now();
    n.forEach(o => { const d = Math.hypot(o.x, o.y) || 1, v = 26 + Math.random() * 22; o.vx += o.x / d * v; o.vy += o.y / d * v - 6; });
  };
  n.forEach(o => {
    o.el.onpointerdown = e => { o.el.setPointerCapture(e.pointerId); held = o; };
    o.el.onpointermove = e => { if (held !== o) return; const r = st.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; o.vx = (x - o.x) * .6; o.vy = (y - o.y) * .6; o.x = x; o.y = y; };
    o.el.onpointerup = o.el.onpointercancel = () => { held = null; };
  });
  loop(st, t => {
    const { d, w, h } = fit(cv), loose = !!cut && t - cut < 1500, back = clamp((t - cut - 1500) / 900, 0, 1);
    const rx = w / 2 - 70, ry = h / 2 - 34;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = getComputedStyle(root).getPropertyValue('--ink'); g.lineCap = 'round';
    for (const o of n) {
      const k = o.i % 2 ? .58 : .92;
      // Phones get two columns, since a ring would pile the tags up.
      const small = w < 700, row = o.i >> 1;
      const hx = (small ? (o.i % 2 ? 1 : -1) * w * (row === 3 || row === 4 ? .325 : .25 + (row % 2) * .035) : Math.cos(o.a) * rx * k) + Math.sin(t * .0007 + o.i) * (small ? 4 : 9);
      const hy = (small ? (row - 3.5) / 3.5 * ry * .94 : Math.sin(o.a) * ry * (o.i % 2 ? .66 : .94)) + Math.cos(t * .0009 + o.i * 2) * (small ? 5 : 9);
      if (!o.set) { o.x = calm ? hx : 0; o.y = calm ? hy : 0; o.set = true; }
      if (o !== held) {
        if (loose) o.vy += .55; else { const s = cut ? .004 + .03 * back : .03; o.vx += (hx - o.x) * s; o.vy += (hy - o.y) * s; }
        const f = loose ? .985 : .86; o.vx *= f; o.vy *= f; o.x += o.vx; o.y += o.vy;
        const bx = w / 2 - o.w / 2, by = h / 2 - o.h / 2;
        if (Math.abs(o.x) > bx) { o.x = Math.sign(o.x) * bx; o.vx *= -.7; }
        if (Math.abs(o.y) > by) { o.y = Math.sign(o.y) * by; o.vy *= -.55; }
      }
      o.el.style.transform = `translate(${(w / 2 + o.x - o.w / 2).toFixed(1)}px,${(h / 2 + o.y - o.h / 2).toFixed(1)}px) rotate(${clamp(o.vx * .7, -24, 24).toFixed(1)}deg)`;
      const len = Math.hypot(o.x, o.y), sag = clamp(90 - len * .16, 0, 70), X = w / 2, Y = h / 2;
      g.lineWidth = clamp(7 - len * .008, 2.5, 7); g.beginPath();
      if (loose) { // two frayed ends curling away from the break
        const q = clamp((t - cut) / 420, 0, 1), a = .5 * (1 - q), c = Math.sin(t * .02 + o.i) * 14 * q;
        g.moveTo(X, Y); g.quadraticCurveTo(X + o.x * a * .5 + c, Y + o.y * a * .5 - c, X + o.x * a, Y + o.y * a);
        g.moveTo(X + o.x, Y + o.y); g.quadraticCurveTo(X + o.x * (1 - a * .5) - c, Y + o.y * (1 - a * .5) + c, X + o.x * (1 - a), Y + o.y * (1 - a));
      } else if (cut && back < .35) { g.moveTo(X, Y); g.lineTo(X + o.x * back / .35, Y + o.y * back / .35); }
      else { g.moveTo(X, Y); g.quadraticCurveTo(X + o.x / 2, Y + o.y / 2 + sag, X + o.x, Y + o.y); }
      g.stroke();
    }
    const b = (t - blast) / 600;
    if (b < 1 && b >= 0) { g.lineWidth = 22 * (1 - b); g.strokeStyle = '#ff8133'; g.beginPath(); g.arc(w / 2, h / 2, 66 + b * w * .5, 0, 6.283); g.stroke(); }
  });
})();

/* Avatar fan out */
const fan = $('#fan');
fan.onclick = () => { const o = fan.getAttribute('aria-expanded') !== 'true'; fan.setAttribute('aria-expanded', o); fan.classList.remove('hover'); fan.setAttribute('aria-label', o ? 'Teammates: Akanksha, Ridhima, Keshav, Dushyant, Rehan and Sakshi. Hide' : 'Show teammates'); };
fan.onpointerenter = e => { if (e.pointerType === 'mouse') fan.classList.add('hover'); };
fan.onpointerleave = () => fan.classList.remove('hover');
