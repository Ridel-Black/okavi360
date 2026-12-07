// Marche « comme en vrai » dans l'appartement (façon Matterport) :
// chaque point de vue = une image 360° posée sur sa vraie profondeur (carte rendue depuis la scène 3D).
// Un cercle suit la souris au sol, en perspective. Clic = la caméra se déplace réellement jusqu'au point
// choisi, la pièce bouge en 3D autour de vous et la vue suivante se fond dans la précédente.
(() => {
  const DATA = window.SKY_NODES;
  if (!DATA) return;
  const BASE = 'assets/nodes/';
  const D2R = Math.PI / 180;
  const SMALL = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nodes = DATA.nodes.map((n, i) => ({ ...n, i, p: [n.x, n.y, n.z], nb: new Set(), tex: null, vbo: null, dm: null, ready: null }));
  for (const [a, b] of DATA.links) { nodes[a].nb.add(b); nodes[b].nb.add(a); }

  const cv = document.createElement('canvas');
  cv.id = 'walk3d'; cv.setAttribute('aria-label', 'Visite : glissez pour regarder, cliquez au sol pour avancer');
  const gl = cv.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
  if (!gl) return;
  // dérivées dans le shader : repérer les triangles étirés (bords des meubles, cadres de porte) pendant qu'on avance
  const DER = !!gl.getExtension('OES_standard_derivatives');
  // Netteté selon l'appareil : tout le monde reçoit d'abord la 360 en 4K (légère) ; une fois arrivé sur un point,
  // la vue où l'on se trouve est remplacée par une version plus fine si l'appareil peut la tenir :
  // 8K sur ordinateur, 6K sur téléphone récent. Les appareils modestes restent en 4K (aucun risque de plantage).
  const MAXTEX = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
  const MEM = navigator.deviceMemory || 8;
  const HDOK = (n) => DATA.hd === true || (DATA.hdl || []).includes(n.id);
  const HDSUF = !(DATA.hd || (DATA.hdl || []).length) || MAXTEX < 8192 || MEM < 3 ? null : SMALL ? (MEM >= 4 ? '_md' : null) : '_hd';
  let hd = null; // { n, tex } : une seule vue fine à la fois en mémoire

  // ---------- shaders
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; };
  // la couleur de chaque point vient de SA direction vue depuis le centre de prise de vue : exact au repos,
  // et projection correcte pendant le déplacement
  const PM = prog(
    'attribute vec3 pos;uniform mat4 vp;varying vec3 wp;void main(){wp=pos;gl_Position=vp*vec4(pos,1.);}',
    (DER ? '#extension GL_OES_standard_derivatives : enable\n' : '') +
    `precision highp float;varying vec3 wp;uniform vec3 ctr;uniform sampler2D tex;uniform float alpha;uniform float lift;uniform float cut;
     void main(){vec3 r=wp-ctr;float dl=length(r);vec3 d=r/dl;` +
    // un triangle « étiré » change beaucoup de distance pour un tout petit changement de direction vu du point de prise de vue :
    // c'est le raccord entre un objet et le fond. Vu d'ailleurs, il fait une traînée : on le retire, l'autre vue le remplace.
    (DER ? `if(cut>.5){float rd=length(vec2(dFdx(dl),dFdy(dl)))/dl;float ad=length(vec2(length(dFdx(d)),length(dFdy(d))));if(rd>ad*16.)discard;}` : '') +
    `float u=atan(d.x,d.y)/6.2831853+.5;float v=.5-asin(clamp(d.z,-1.,1.))/3.1415927;
     vec3 c=texture2D(tex,vec2(u,v)).rgb;gl_FragColor=vec4(c*lift,alpha);}`);
  const PD = prog(
    'attribute vec2 q;uniform mat4 vp;uniform vec3 c;uniform float r;varying vec2 l;void main(){l=q;gl_Position=vp*vec4(c+vec3(q*r,0.),1.);}',
    `precision mediump float;varying vec2 l;uniform float a;uniform float fill;
     void main(){float d=length(l);if(d>1.)discard;float ring=smoothstep(.74,.8,d)*(1.-smoothstep(.93,1.,d));
     float al=max(ring,fill*(1.-smoothstep(.7,.8,d)));gl_FragColor=vec4(1.,1.,1.,al*a);}`);
  const L = (p, n) => gl.getUniformLocation(p, n);
  const U = { vp: L(PM, 'vp'), ctr: L(PM, 'ctr'), tex: L(PM, 'tex'), alpha: L(PM, 'alpha'), lift: L(PM, 'lift'), cut: L(PM, 'cut'), dvp: L(PD, 'vp'), dc: L(PD, 'c'), dr: L(PD, 'r'), da: L(PD, 'a'), dfill: L(PD, 'fill') };
  const aPos = gl.getAttribLocation(PM, 'pos'), aQ = gl.getAttribLocation(PD, 'q');

  // ---------- grille sphérique (indices communs à tous les points)
  const GW = SMALL ? 128 : 256, GH = SMALL ? 64 : 128;   // maillage fin : les objets gardent leur forme quand on avance
  const idx = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const a = j * (GW + 1) + i, b = a + 1, c = a + GW + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const NIDX = idx.length;
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  // ---------- chargement d'un point : image 360 + profondeur
  const DW = 512, DH = 256, LOG400 = Math.log(400);
  async function bitmap(url) {
    const b = await (await fetch(url)).blob();
    try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
    catch { return await createImageBitmap(b); }
  }
  function depthAt(n, dx, dy, dz) {
    const lon = Math.atan2(dx, dy), lat = Math.asin(Math.max(-1, Math.min(1, dz)));
    const i = Math.min(DW - 1, Math.max(0, Math.floor((lon / (2 * Math.PI) + 0.5) * DW)));
    const j = Math.min(DH - 1, Math.max(0, Math.floor((0.5 - lat / Math.PI) * DH)));
    return n.dm[j * DW + i];
  }
  function load(n) {
    if (n.ready) return n.ready;
    n.ready = (async () => {
      const [img, dimg] = await Promise.all([bitmap(BASE + n.id + '.jpg'), bitmap(BASE + n.id + '_d.png')]);
      // profondeur
      const c = document.createElement('canvas'); c.width = DW; c.height = DH;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(dimg, 0, 0, DW, DH);
      const px = x.getImageData(0, 0, DW, DH).data, dm = new Float32Array(DW * DH);
      for (let k = 0; k < DW * DH; k++) dm[k] = 0.1 * Math.exp(((px[k * 4] * 256 + px[k * 4 + 1]) / 65535) * LOG400);
      n.dm = dm;
      // maillage : chaque sommet posé à sa vraie distance
      const v = new Float32Array((GW + 1) * (GH + 1) * 3);
      let o = 0;
      for (let j = 0; j <= GH; j++) {
        const lat = Math.PI / 2 - (j / GH) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
        for (let i = 0; i <= GW; i++) {
          const lon = (i / GW - 0.5) * 2 * Math.PI, dx = Math.sin(lon) * cl, dy = Math.cos(lon) * cl;
          // plus petite profondeur autour du sommet : les bords des meubles restent nets
          let d = 1e9;
          const ci = Math.min(DW - 1, Math.floor((i / GW) * DW)), cj = Math.min(DH - 1, Math.floor((j / GH) * DH));
          for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
            const jj = Math.min(DH - 1, Math.max(0, cj + b)), ii = (ci + a + DW) % DW;
            d = Math.min(d, dm[jj * DW + ii]);
          }
          d = Math.min(d, 30);
          v[o++] = n.x + dx * d; v[o++] = n.y + dy * d; v[o++] = n.z + sl * d;
        }
      }
      n.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, n.vbo); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      // image
      let src = img;
      const MAXW = Math.min(4096, MAXTEX);
      if (img.width > MAXW) { const k = document.createElement('canvas'); k.width = MAXW; k.height = MAXW / 2; k.getContext('2d').drawImage(img, 0, 0, MAXW, MAXW / 2); src = k; }
      n.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, n.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      img.close?.(); dimg.close?.();
      return n;
    })().catch((e) => { n.ready = null; throw e; });
    return n.ready;
  }
  function mkTex(src) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  }
  // remplace la vue actuelle par sa version fine, dès qu'on s'y arrête
  let hdJob = 0;
  async function sharpen(n) {
    if (!HDSUF || !n || !HDOK(n) || hd?.n === n) return;
    const job = ++hdJob;
    await new Promise((r) => setTimeout(r, 350));            // on laisse d'abord finir le mouvement
    if (job !== hdJob || cur !== n || busy) return;
    let img;
    try { img = await bitmap(BASE + n.id + HDSUF + '.jpg'); } catch { return; }
    if (job !== hdJob || cur !== n || busy || !n.tex) { img.close?.(); return; }
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 0)));
    if (job !== hdJob || cur !== n || busy || !n.tex) { img.close?.(); return; }
    const tex = mkTex(img); img.close?.();
    if (hd) gl.deleteTexture(hd.tex);
    hd = { n, tex }; dirty = true;
  }
  // on libère la mémoire des points éloignés
  function trim(keep) {
    const near = new Set([keep.i, ...keep.nb]);
    for (const n of nodes) if (n.tex && !near.has(n.i) && n !== cur && n !== nxt) {
      gl.deleteTexture(n.tex); gl.deleteBuffer(n.vbo); n.tex = n.vbo = null; n.dm = null; n.ready = null;
    }
  }

  // ---------- caméra
  let pos = [0, 0, 1.5], yaw = 0, pitch = -4 * D2R, fov = 75, ty = 0, tp = pitch, tf = 75, vy = 0, vp = 0;
  let cur = null, nxt = null, mix = 0, busy = false, live = false, dirty = true, onArrive = null;
  const baseFov = () => (innerHeight > innerWidth ? 95 : 75);
  function basis() {
    const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.cos(yaw) * cp, Math.sin(pitch)];
    const r = [Math.cos(yaw), -Math.sin(yaw), 0];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f, r, u };
  }
  function viewProj() {
    const { f, r, u } = basis(), a = cv.width / cv.height, t = 1 / Math.tan((fov * D2R) / 2), n = 0.03, F = 80;
    const e = pos;
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0,
      -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), f[0] * e[0] + f[1] * e[1] + f[2] * e[2], 1];
    const P = [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, (2 * F * n) / (n - F), 0];
    const M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) {
      let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + rr] * V[c * 4 + k]; M[c * 4 + rr] = s;
    }
    return M;
  }
  function rayAt(x, y) {
    const rc = cv.getBoundingClientRect(), nx = ((x - rc.left) / rc.width) * 2 - 1, ny = 1 - ((y - rc.top) / rc.height) * 2;
    const t = Math.tan((fov * D2R) / 2), a = rc.width / rc.height, { f, r, u } = basis();
    const d = [0, 1, 2].map((k) => f[k] + r[k] * nx * t * a + u[k] * ny * t);
    const l = Math.hypot(...d); return d.map((v) => v / l);
  }

  // ---------- dessin
  function drawNode(n, alpha, M, lift = 1, cut = 0) {
    gl.useProgram(PM);
    gl.uniformMatrix4fv(U.vp, false, M); gl.uniform3fv(U.ctr, n.p); gl.uniform1i(U.tex, 0); gl.uniform1f(U.lift, lift); gl.uniform1f(U.cut, cut);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hd?.n === n ? hd.tex : n.tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, n.vbo); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    if (alpha < 1) {
      // pré-passe de profondeur : seul le premier plan de la vue suivante se fond dans l'image
      gl.colorMask(false, false, false, false); gl.uniform1f(U.alpha, 1); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
    }
    gl.uniform1f(U.alpha, alpha); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0);
    gl.depthFunc(gl.LESS);
  }
  function drawDisc(c, r, a, fill, M) {
    gl.useProgram(PD); gl.uniformMatrix4fv(U.dvp, false, M);
    gl.uniform3fv(U.dc, c); gl.uniform1f(U.dr, r); gl.uniform1f(U.da, a); gl.uniform1f(U.dfill, fill);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  let hover = null; // { hit:[x,y,z], target:node }
  const FLOORZ = 0.025;
  function draw() {
    if (!cur?.tex) return;
    const M = viewProj();
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0.05, 0.04, 0.035, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (nxt?.tex && DER) {
      // 1) fond complet : la vue d'arrivée, c'est elle qui voit ce que les meubles cachaient au départ
      drawNode(nxt, 1, M);
      // 2) la vue de départ sans ses parties étirées (raccords meuble/fond), 3) l'arrivée qui se fond par-dessus
      gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(cur, 1, M, 1, 1);
      if (mix > 0) { gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(nxt, mix, M, 1, 1); }
    } else if (nxt?.tex && mix > 0) {
      drawNode(cur, 1, M); gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(nxt, mix, M);
    } else {
      drawNode(cur, 1, M);
    }
    gl.disable(gl.DEPTH_TEST);
    if (!busy) {
      // petits ronds au sol : les endroits où l'on peut aller
      for (const k of cur.nb) {
        const n = nodes[k], dx = n.x - pos[0], dy = n.y - pos[1], dist = Math.hypot(dx, dy);
        if (dist > 7) continue;
        const on = hover?.target === n;
        drawDisc([n.x, n.y, FLOORZ], on ? 0.2 : 0.14, on ? 0.95 : Math.max(0.18, 0.5 - dist * 0.05), on ? 0.25 : 0.08, M);
      }
      // le cercle qui suit la souris, couché sur le sol
      if (hover?.hit) drawDisc(hover.hit, 0.28, hover.target ? 0.95 : 0.45, hover.target ? 0.16 : 0.05, M);
    }
  }

  // ---------- choix de la destination
  function pick(x, y) {
    if (!cur?.dm) return null;
    const d = rayAt(x, y);
    let hit = null;
    if (d[2] < -0.02) {
      const t = (FLOORZ - pos[2]) / d[2];
      const h = [pos[0] + d[0] * t, pos[1] + d[1] * t, FLOORZ];
      const v = [h[0] - cur.x, h[1] - cur.y, h[2] - cur.z], dl = Math.hypot(...v);
      if (dl < 12 && dl < depthAt(cur, v[0] / dl, v[1] / dl, v[2] / dl) * 1.03 + 0.06) hit = h;
    }
    let target = null, best = Infinity;
    for (const k of cur.nb) {
      const n = nodes[k];
      if (hit) {
        const s = Math.hypot(n.x - hit[0], n.y - hit[1]);
        if (s < 1.7 && s < best) { best = s; target = n; }
      } else {
        const w = [n.x - pos[0], n.y - pos[1], n.z - 1.2 - pos[2]], l = Math.hypot(...w);
        const ang = Math.acos((w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l);
        if (ang < 18 * D2R && ang < best) { best = ang; target = n; }
      }
    }
    return { hit, target };
  }

  // ---------- déplacement
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  async function goNode(n, opts = {}) {
    if (!n || n === cur || busy) return;
    busy = true; hover = null; cv.classList.add('moving');
    try { await load(n); } catch { busy = false; cv.classList.remove('moving'); return; }
    const near = cur && (cur.nb.has(n.i) || Math.hypot(n.x - cur.x, n.y - cur.y) < 2.2);
    const from = [...pos], to = [...n.p], dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (opts.yaw != null) { ty = opts.yaw * D2R; }
    if (!near || reduce) {
      // trop loin ou derrière un mur : fondu rapide (comme Matterport)
      cv.style.transition = 'opacity .28s ease'; cv.style.opacity = 0; await new Promise((r) => setTimeout(r, 300));
      cur = n; pos = [...to]; nxt = null; mix = 0; if (opts.yaw != null) yaw = ty; dirty = true; draw();
      cv.style.opacity = 1; await new Promise((r) => setTimeout(r, 300)); cv.style.transition = '';
    } else {
      nxt = n;
      const T = Math.max(750, Math.min(1500, 520 + dist * 330)), t0 = performance.now();
      await new Promise((res) => {
        const step = (now) => {
          const t = Math.min(1, (now - t0) / T), e = ease(t);
          pos = from.map((v, k) => v + (to[k] - v) * e);
          // petit balancement de la marche, très léger
          pos[2] = from[2] + (to[2] - from[2]) * e + Math.sin(e * Math.PI) * 0.025;
          mix = smooth(0.28, 0.74, t);
          dirty = true;
          if (t < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
      cur = n; nxt = null; mix = 0; pos = [...to];
    }
    busy = false; cv.classList.remove('moving'); dirty = true;
    onArrive?.(n);
    trim(n); preloadAround(n); sharpen(n);
  }
  function preloadAround(n) {
    const list = [...n.nb].map((k) => nodes[k]).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y)).slice(0, SMALL ? 2 : 4);
    list.reduce((p, m) => p.then(() => load(m).catch(() => {})), Promise.resolve());
  }

  // ---------- interactions
  const pts = new Map(); let drag = null, down = null, pinch = null, moved = 0, idleT = 0;
  cv.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch {}
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), f: tf }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY }; down = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; vy = vp = 0;
    cv.classList.add('drag');
  });
  cv.addEventListener('pointermove', (e) => {
    idleT = performance.now();
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; tf = Math.max(40, Math.min(100, pinch.f * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); return; }
    if (drag) {
      const k = (fov * D2R) / cv.clientHeight, dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
      moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      ty -= dx; tp += dy; vy = -dx * 0.3; vp = dy * 0.3; drag = { x: e.clientX, y: e.clientY };
      if (moved > 6) hover = null;
      return;
    }
    if (e.pointerType === 'mouse' && !busy) { hover = pick(e.clientX, e.clientY); dirty = true; cv.classList.toggle('can-go', !!hover?.target); }
  });
  const up = (e) => {
    const wasDown = down && pts.has(e.pointerId) && !pinch;
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (!pts.size) { drag = null; cv.classList.remove('drag'); }
    if (wasDown && moved < 8 && performance.now() - down.t < 600 && e.type === 'pointerup') {
      const h = pick(e.clientX, e.clientY);
      if (h?.target) goNode(h.target);
    }
    down = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { hover = null; dirty = true; });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); tf = Math.max(40, Math.min(100, tf * (1 + e.deltaY * 0.001))); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (!live || e.target.closest?.('input, textarea')) return;
    const s = 6 * D2R;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'z') {
      // avancer : le point le plus en face
      let best = null, ba = 35 * D2R;
      for (const k of cur?.nb || []) { const n = nodes[k], a = Math.abs(((Math.atan2(n.x - pos[0], n.y - pos[1]) - yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (a < ba) { ba = a; best = n; } }
      if (best) { e.preventDefault(); goNode(best); }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'a') ty -= s; else if (e.key === 'ArrowRight' || e.key === 'd') ty += s; else if (e.key === 'ArrowDown' || e.key === 's') tp -= s; else return;
  });

  function size() {
    const r = Math.min(devicePixelRatio || 1, SMALL ? 1.75 : 2), w = Math.round(cv.clientWidth * r) || Math.round(innerWidth * r), h = Math.round(cv.clientHeight * r) || Math.round(innerHeight * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; }
  }
  addEventListener('resize', () => { if (live) { size(); tf = baseFov(); } });
  function tick() {
    if (live) {
      if (!drag && !pinch) { ty += vy; tp += vp; vy *= 0.92; vp *= 0.88; }
      const lim = (88 - fov / 2) * D2R; tp = Math.max(-lim, Math.min(lim, tp));
      const k = drag || pinch ? 0.5 : 0.12;
      const dyw = (ty - yaw) * k, dp = (tp - pitch) * k, df = (tf - fov) * 0.1;
      if (Math.abs(dyw) + Math.abs(dp) + Math.abs(df) > 1e-5) { yaw += dyw; pitch += dp; fov += df; dirty = true; }
      if (dirty) { size(); draw(); dirty = false; }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- API pour le site
  const ROOM_SPOT = { salon: [5.9, 2.4], repas: [2.75, 4.5], cuisine: [1.4, 1.2], entree: [1.2, 5.6], ch1: [9.3, 1.6], ch2: [9.3, 1.6], sdb: [9.6, 5.1], couloir: [7.4, 5.2] };
  const ALIAS = { ch2: 'ch1' };
  function nodeForRoom(id) {
    const rid = ALIAS[id] || id, s = ROOM_SPOT[id] || [5.4, 3.3];
    let pool = nodes.filter((n) => n.room === rid && n.nb.size); if (!pool.length) pool = nodes.filter((n) => n.nb.size); if (!pool.length) pool = nodes;
    return pool.reduce((a, b) => (Math.hypot(a.x - s[0], a.y - s[1]) <= Math.hypot(b.x - s[0], b.y - s[1]) ? a : b));
  }
  // regard par défaut en arrivant dans une pièce : vers le centre de l'appartement
  const lookFrom = (n) => Math.atan2(5.4 - n.x, 3.2 - n.y) / D2R;
  const has = (id) => !!(ROOM_SPOT[id] || nodes.some((n) => n.room === id));
  async function open(roomId, opts = {}) {
    const n = opts.node ? nodes.find((m) => m.id === opts.node) : nodeForRoom(roomId);
    await load(n);
    cur = n; nxt = null; mix = 0; pos = [...n.p];
    yaw = ty = (opts.yaw ?? lookFrom(n)) * D2R; pitch = tp = -4 * D2R; vy = vp = 0;
    tf = baseFov(); fov = opts.fov ?? (reduce ? tf : tf * 0.8);  // opts.fov : reprendre exactement le cadre d'un clip vidéo
    live = true; cv.classList.add('on'); size(); dirty = true; draw();
    preloadAround(n); sharpen(n);
  }
  // à appeler un peu avant d'entrer (pendant le film de la porte) : la version fine est déjà téléchargée à l'arrivée
  function warm(roomId) {
    const n = nodeForRoom(roomId);
    if (!n) return;
    load(n).catch(() => {});
    if (HDSUF && HDOK(n)) fetch(BASE + n.id + HDSUF + '.jpg').catch(() => {});
  }
  function stop() { live = false; cv.classList.remove('on'); hover = null; }
  // Chemin le plus court d'un point à l'autre en passant par les points reliés (Dijkstra sur les distances)
  function route(a, b) {
    const dist = new Map([[a.i, 0]]), prev = new Map(), todo = new Set([a.i]);
    while (todo.size) {
      let u = null; for (const k of todo) if (u === null || dist.get(k) < dist.get(u)) u = k;
      todo.delete(u); if (u === b.i) break;
      for (const v of nodes[u].nb) {
        const d = dist.get(u) + Math.hypot(nodes[v].x - nodes[u].x, nodes[v].y - nodes[u].y);
        if (d < (dist.get(v) ?? Infinity)) { dist.set(v, d); prev.set(v, u); todo.add(v); }
      }
    }
    if (!dist.has(b.i)) return null;
    const path = [b]; let k = b.i; while (prev.has(k)) { k = prev.get(k); path.unshift(nodes[k]); }
    return path;
  }
  const angTo = (from, to) => Math.atan2(to.x - from[0], to.y - from[1]);
  const near = (target) => yaw + ((((target - yaw) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
  // Marche continue le long d'un chemin : on avance sans s'arrêter aux points intermédiaires, la tête suit la direction,
  // chaque vue se fond dans la suivante au moment où l'on passe dessus.
  async function walkPath(path) {
    if (busy || path.length < 2) return;
    busy = true; hover = null; cv.classList.add('moving');
    try { await Promise.all(path.map((n) => load(n))); } catch { busy = false; cv.classList.remove('moving'); return; }
    const seg = [], acc = [0];
    for (let i = 1; i < path.length; i++) { seg.push(Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)); acc.push(acc[i - 1] + seg[i - 1]); }
    const Ltot = acc[acc.length - 1];
    const T = Math.max(900, Math.min(4200, 450 + Ltot * 520)), t0 = performance.now();
    // la tête se tourne d'abord vers le premier passage
    ty = near(angTo(pos, path[1]));
    let i = 0;
    await new Promise((res) => {
      const step = (now) => {
        const t = Math.min(1, (now - t0) / T), sDist = ease(t) * Ltot;
        while (i < seg.length - 1 && sDist > acc[i + 1]) { i++; cur = path[i]; }
        const a = path[i], b = path[i + 1], lt = seg[i] ? (sDist - acc[i]) / seg[i] : 1;
        nxt = b;
        pos = a.p.map((v, k) => v + (b.p[k] - v) * lt);
        pos[2] += Math.sin(t * Math.PI) * 0.02;
        mix = smooth(0.3, 0.72, lt);
        // regarder où l'on va : vers le point suivant, puis un peu plus loin
        const look = path[Math.min(path.length - 1, i + 2)] || b;
        const toB = angTo(pos, lt > 0.6 && look !== b ? look : b);
        if (Math.hypot(b.x - pos[0], b.y - pos[1]) > 0.25) ty = near(toB);
        dirty = true;
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    cur = path[path.length - 1]; nxt = null; mix = 0; pos = [...cur.p];
    busy = false; cv.classList.remove('moving'); dirty = true;
    onArrive?.(cur);
    trim(cur); preloadAround(cur); sharpen(cur);
  }
  async function goRoom(roomId) {
    const n = nodeForRoom(roomId);
    if (!cur) return open(roomId);
    if (n === cur) return;
    const path = route(cur, n);
    if (path && path.length >= 2 && !reduce) return walkPath(path);
    return goNode(n, { yaw: lookFrom(n) });
  }
  window.SkyWalk = {
    canvas: cv, open, stop, goRoom, has, warm, get tier() { return HDSUF || 'base'; },
    set onArrive(f) { onArrive = f; },
    get live() { return live; }, get node() { return cur; },
    // contrôle : figer le passage vers le point voisin « id » à la fraction t (0 → 1)
    async _peek(id, t) { const n = nodes.find((m) => m.id === id); await load(n); const a = cur; busy = true; nxt = n; pos = a.p.map((v, k) => v + (n.p[k] - v) * t); mix = smooth(0.3, 0.72, t); dirty = true; },
    _release() { busy = false; nxt = null; mix = 0; pos = [...cur.p]; dirty = true; },
    _ders: DER,
    get view() { return { yaw: +(yaw / D2R).toFixed(1), pitch: +(pitch / D2R).toFixed(1), fov: +fov.toFixed(1), node: cur?.id }; },
  };
})();
