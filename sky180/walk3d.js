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
  // point réservé au bouton de la pièce (cadrage du promoteur, trop près d'un mur) : on en repart à pied, on n'y va jamais à pied
  for (const b of nodes) if (b.bouton) for (const n of nodes) n.nb.delete(b.i);
  // où poser le pas vert vers un point, vu d'un autre : sur du sol libre et visible (jamais sur une table ou un fauteuil) ; sinon au point lui-même
  const SPOTS = DATA.spots || {};
  const spot = (from, n) => SPOTS[from.i + '>' + n.i] || [n.x, n.y];
  // traces de pas : petit chemin sur le sol libre (contourne le mobilier, passe par les portes) qui mène au point voisin
  const PATHS = DATA.paths || {};
  const trail = (from, n) => PATHS[from.i + '>' + n.i] || [spot(from, n)];

  const cv = document.createElement('canvas');
  cv.id = 'walk3d'; cv.setAttribute('aria-label', 'Visite : glissez pour regarder, cliquez au sol pour avancer');
  const gl = cv.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false });
  if (!gl) return;
  // dérivées dans le shader : repérer les triangles étirés (bords des meubles, cadres de porte) pendant qu'on avance
  // Certains GPU d'entrée de gamme (Mali-400/450…) n'ont pas la haute précision dans les pixels : on passe alors en
  // précision moyenne, sans les calculs fins de dérivées (ils deviendraient du bruit). La visite marche quand même.
  const HP = (() => { try { const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); return !!(f && f.precision > 0); } catch (e) { return true; } })();
  const DER = HP && !!gl.getExtension('OES_standard_derivatives');
  // Netteté selon l'appareil : tout le monde reçoit d'abord la 360 en 4K (légère) ; une fois arrivé sur un point,
  // la vue où l'on se trouve est remplacée par une version plus fine si l'appareil peut la tenir :
  // 8K sur ordinateur, 6K sur téléphone récent. Les appareils modestes restent en 4K (aucun risque de plantage).
  const MAXTEX = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
  // iPhone/iPad ne donnent pas leur mémoire : sur petit écran on reste prudent (360 en 4K, pas de 6K de 72 Mo)
  const MEM = navigator.deviceMemory || (SMALL ? 3 : 8);
  const HDOK = (n) => !n.nohd && (DATA.hd === true || (DATA.hdl || []).includes(n.id));
  const HDSUF = !(DATA.hd || (DATA.hdl || []).length) || MAXTEX < 8192 || MEM < 3 ? null : SMALL ? (MEM >= 4 ? '_md' : null) : '_hd';
  let hd = null; // { n, tex } : une seule vue fine à la fois en mémoire

  // ---------- shaders
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null; } return p; };
  // la couleur de chaque point vient de SA direction vue depuis le centre de prise de vue : exact au repos,
  // et projection correcte pendant le déplacement
  // iPhone : en revenant d'une autre appli (WhatsApp…), Safari peut effacer la 3D ; tout ce qui est sur la carte
  // graphique est alors recréé par gpu() (sinon écran noir).
  let PM, PD, U, aPos, aQ, ibo, quad, PAS, lost = false;
  function gpu() {
  if (DER) gl.getExtension('OES_standard_derivatives');   // à réactiver après chaque retour de la 3D
  PM = prog(
    'attribute vec3 pos;uniform mat4 vp;varying vec3 wp;void main(){wp=pos;gl_Position=vp*vec4(pos,1.);}',
    (DER ? '#extension GL_OES_standard_derivatives : enable\n' : '') +
    `precision ${HP ? 'highp' : 'mediump'} float;varying vec3 wp;uniform vec3 ctr;uniform sampler2D tex;uniform float alpha;uniform float lift;uniform float cut;uniform vec3 eye;uniform vec2 mgk;
     void main(){vec3 r=wp-ctr;float dl=length(r);vec3 d=r/dl;float a=alpha;` +
    // un triangle « étiré » change beaucoup de distance pour un tout petit changement de direction vu du point de prise de vue :
    // c'est le raccord entre un objet et le fond. Vu d'ailleurs, il fait une traînée : on le retire, l'autre vue le remplace.
    (DER ? `if(cut>.5){float rd=length(vec2(dFdx(dl),dFdy(dl)))/dl;float ad=length(vec2(length(dFdx(d)),length(dFdy(d))));if(rd>ad*16.)discard;
      vec3 de=normalize(wp-eye);float mg=length(vec2(length(dFdx(de)),length(dFdy(de))))/max(ad,1e-6);a*=1.-smoothstep(mgk.x,mgk.y,mg);if(a<.004)discard;}` : '') +
    `float u=atan(d.x,d.y)/6.2831853+.5;float v=.5-asin(clamp(d.z,-1.,1.))/3.1415927;
     vec3 c=texture2D(tex,vec2(u,v)).rgb;gl_FragColor=vec4(c*lift,a);}`);
  PD = prog(
    'attribute vec2 q;uniform mat4 vp;uniform vec3 c;uniform float r;uniform float rot;varying vec2 l;void main(){l=q;float cs=cos(rot),sn=sin(rot);vec2 p=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);gl_Position=vp*vec4(c+vec3(p*r,0.),1.);}',
    `precision mediump float;varying vec2 l;uniform float a;uniform float fill;uniform float feet;uniform sampler2D st;
     void main(){if(feet>.5){vec4 t=texture2D(st,vec2(l.x*.5+.5,.5-l.y*.5));gl_FragColor=vec4(t.rgb,t.a*a);return;}
     float d=length(l);if(d>1.)discard;float ring=smoothstep(.74,.8,d)*(1.-smoothstep(.93,1.,d));
     float al=max(ring,fill*(1.-smoothstep(.7,.8,d)));gl_FragColor=vec4(1.,1.,1.,al*a);}`);
  if (!PM || !PD) return false;
  const L = (p, n) => gl.getUniformLocation(p, n);
  U = { vp: L(PM, 'vp'), ctr: L(PM, 'ctr'), tex: L(PM, 'tex'), alpha: L(PM, 'alpha'), lift: L(PM, 'lift'), cut: L(PM, 'cut'), eye: L(PM, 'eye'), mgk: L(PM, 'mgk'), dvp: L(PD, 'vp'), dc: L(PD, 'c'), dr: L(PD, 'r'), da: L(PD, 'a'), dfill: L(PD, 'fill'), drot: L(PD, 'rot'), dfeet: L(PD, 'feet'), dst: L(PD, 'st') };
  // les petits pas verts (icône du client) posés au sol à la place des ronds : texture chargée une fois, recréée si la 3D est perdue
  if (!window.__pasImg) { window.__pasImg = new Image(); window.__pasImg.src = BASE + '../pas.png'; }
  PAS = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PAS); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([57, 217, 138, 0]));
  const upPas = () => { if (!window.__pasImg.naturalWidth) return; gl.bindTexture(gl.TEXTURE_2D, PAS); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, window.__pasImg); gl.generateMipmap?.(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); try { dirty = true; } catch (e) {} };
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (window.__pasImg.complete) upPas(); else window.__pasImg.addEventListener('load', upPas, { once: true });
  aPos = gl.getAttribLocation(PM, 'pos'); aQ = gl.getAttribLocation(PD, 'q');
  ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IDX, gl.STATIC_DRAW);
  quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  return true;
  }

  // ---------- grille sphérique (indices communs à tous les points)
  // maillage fin, LE MÊME sur tous les appareils (téléphone, iPhone, ordinateur) : les objets gardent leur forme quand on
  // avance. Un maillage plus grossier sur téléphone déformait les meubles en passant d'une pièce à l'autre.
  const GW = 256, GH = 128;
  const idx = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const a = j * (GW + 1) + i, b = a + 1, c = a + GW + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const IDX = new Uint16Array(idx);
  const NIDX = idx.length;
  if (!gpu()) return;   // shaders refusés par ce téléphone : la visite garde la photo 360 simple (pas d'écran noir)

  // ---------- chargement d'un point : image 360 + profondeur
  const DW = 512, DH = 256, LOG400 = Math.log(400);
  // 28/12 : chaque téléchargement peut être arrêté : quand on touche un pas, l'image visée passe avant tout le reste
  const arret = () => (window.AbortController ? new AbortController() : null);
  const fichier = async (url, stop) => { const r = await fetch(url, stop ? { signal: stop.signal } : {}); if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); };   // réponse d'erreur : jamais prise pour une image
  // les deux fichiers d'un point (image + profondeur), demandés une seule fois : d'avance pour les autres pièces, ou au moment d'y aller
  function fichiers(n) {
    if (n.fic && (n.fic.fini || !n.fic.stop?.signal.aborted)) return n.fic;   // fichiers complets : gardés même si l'attente a été annulée
    const stop = arret(), f = { stop, fini: false }; n.fic = f;
    f.p = Promise.all([fichier(BASE + n.id + '.jpg', stop), fichier(BASE + n.id + '_d.png', stop)])
      .then((r) => { f.fini = true; return r; }, (e) => { if (n.fic === f) n.fic = null; throw e; });
    return f;
  }
  async function decode(b) {
    if (typeof createImageBitmap !== 'function') { // vieux Safari : image classique
      const u = URL.createObjectURL(b), im = new Image(); im.src = u;
      try { await (im.decode ? Promise.race([im.decode(), new Promise((r) => setTimeout(r, 2500))]) : new Promise((r, j) => { im.onload = r; im.onerror = j; })); }
      finally { URL.revokeObjectURL(u); } // l'image décodée reste utilisable, le fichier téléchargé est libéré
      return im;
    }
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
    const f = fichiers(n), stop = n.stop = f.fini ? arret() : f.stop;   // n.stop : non nul tant qu'on peut encore annuler ce point
    const p = (async () => {
      const [fi, fd] = await f.p;
      // un voisin arrivé pendant qu'on marche attend la fin du pas pour être décodé (sinon la marche saccade)
      while ((busy || (performance.now() < settleUntil && Math.abs(ty - yaw) > 0.03)) && n !== cur && !vise.includes(n) && !stop?.signal.aborted) await new Promise((r) => setTimeout(r, 50));
      if (stop?.signal.aborted) throw new Error('annulé');
      if (n.stop === stop) n.stop = null;
      if (n.fic === f) n.fic = null;   // rendus avant le décodage : un fichier illisible sera redemandé, jamais repris
      const [img, dimg] = await Promise.all([decode(fi), decode(fd)]);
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
    })().catch((e) => { if (n.ready === p) n.ready = n.stop = null; throw e; });   // un point annulé puis redemandé garde sa nouvelle demande
    return (n.ready = p);
  }
  function mkTex(src) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  }
  // remplace la vue actuelle par sa version fine, dès qu'on s'y arrête
  let hdJob = 0, hdNet = null, preJob = 0, vise = [];   // hdNet : version fine en route ou gardée pour l'arrivée { id, stop, fini, p } ; vise : là où l'on va
  function hdBlob(id) {
    if (hdNet?.id === id) return hdNet.p;   // déjà en route (demandée devant la porte) : jamais deux fois le même fichier
    hdStop();
    const run = hdNet = { id, stop: arret(), fini: false };
    run.p = fichier(BASE + id + HDSUF + '.jpg', run.stop).then((b) => { run.fini = true; return b; }, (e) => { if (hdNet === run) hdNet = null; throw e; });
    return run.p;
  }
  function hdStop() { const r = hdNet; hdNet = null; if (r && !r.fini) r.stop?.abort(); }
  // 28/12 : on part vers « but » (un point, ou tous ceux du chemin) : tout ce qui n'y sert pas libère le réseau
  // (version fine de la vue qu'on quitte, voisins préchargés). Rien n'est perdu : c'est redemandé à l'arrivée.
  function priorite(but) {
    preJob++; hdJob++; vise = but;
    const pret = but.length > 0 && but.every((n) => n.tex || (n.ready && !n.stop)), fin = but[but.length - 1];
    if (hdNet && (hdNet.id !== fin?.id || (!pret && !hdNet.fini))) hdStop();
    for (const n of nodes) {
      // la vue actuelle n'est jamais annulée ; point visé déjà là : ses propres voisins peuvent finir d'arriver
      if (!n.stop || n === cur || but.includes(n) || (pret && fin.nb.has(n.i))) continue;
      const s = n.stop; n.stop = n.ready = null; s.abort();
    }
    for (const n of nodes) if (n.fic && !n.fic.fini && !n.stop && !n.ready && !but.includes(n)) { const s = n.fic.stop; if (s) { n.fic = null; s.abort(); } }   // pièces demandées d'avance
  }
  // l'image visée n'est pas arrivée (réseau coupé, visite quittée) : on reste où l'on est, et les téléchargements reprennent
  function renonce() {
    busy = false; cv.classList.remove('moving'); dirty = true;
    if (live && cur) { preloadAround(cur); sharpen(cur); }
  }
  async function sharpen(n) {
    if (!live || !HDSUF || !n || !HDOK(n) || hd?.n === n) return;
    const job = ++hdJob;
    await new Promise((r) => setTimeout(r, 350));            // on laisse d'abord finir le mouvement
    if (job !== hdJob || cur !== n || busy) return;
    let img;
    try { img = await decode(await hdBlob(n.id)); } catch { return; }
    if (hdNet?.id === n.id && hdNet.fini) hdNet = null;   // le fichier téléchargé est libéré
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
  let wantRoom = null, cur = null, nxt = null, mix = 0, busy = false, live = false, dirty = true, onArrive = null, walking = false, yw = 0, settleUntil = 0;
  const baseFov = () => (innerHeight > innerWidth ? 95 : 75);
  function basis() {
    const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.cos(yaw) * cp, Math.sin(pitch)];
    const r = [Math.cos(yaw), -Math.sin(yaw), 0];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return { f, r, u };
  }
  function viewProj(e = pos, fv = fov) {
    const { f, r, u } = basis(), a = cv.width / cv.height, t = 1 / Math.tan((fv * D2R) / 2), n = 0.03, F = 80;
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
  function drawNode(n, alpha, M, lift = 1, cut = 0, E = pos) {
    gl.useProgram(PM);
    gl.uniform3fv(U.eye, E); gl.uniform2f(U.mgk, MG0, MG1);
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
  function drawDisc(c, r, a, fill, M, rot = null) {
    gl.useProgram(PD); gl.uniformMatrix4fv(U.dvp, false, M);
    gl.uniform3fv(U.dc, c); gl.uniform1f(U.dr, r); gl.uniform1f(U.da, a); gl.uniform1f(U.dfill, fill);
    // rot != null : on dessine les petits pas verts, orteils tournés vers le point (rot = cap en radians)
    gl.uniform1f(U.drot, rot ?? 0); gl.uniform1f(U.dfeet, rot === null ? 0 : 1);
    if (rot !== null) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, PAS); gl.uniform1i(U.dst, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // ---------- passage d'une vue à l'autre SANS déformation
  // Une photo 360 posée sur sa profondeur ne se déforme pas tant qu'on la regarde depuis près de son point de prise
  // de vue ; plus on s'en éloigne, plus les meubles s'étirent. Pendant un passage, chaque photo n'est donc regardée
  // qu'à SEG_A (40 %) au plus de la distance depuis son propre centre ; le reste de l'avancée est un travelling
  // optique (zoom), qui ne déforme rien. Le zoom de chaque vue est réglé pour que le fond de la pièce, devant,
  // garde exactement la même taille dans les deux photos pendant le fondu.
  const SEG_A = 0.35;
  // …et jamais à plus de SEG_MAX mètres : entre deux pièces éloignées (4-5 m), 35 % faisait regarder une photo à presque
  // 2 m de son point de prise de vue, et les meubles se déchiraient en dents de scie. Le reste est fait par le zoom.
  // 16/12 : même 40 cm suffisaient encore à déchirer le lustre, la télé et le sol (Ridel). Chaque photo n'est donc
  // plus JAMAIS regardée hors de son point de prise : l'avancée est 100 % zoom optique + fondu court.
  const SEG_MAX = 0;
  // Fondu COURT (45 → 55 % du passage) : les deux photos ne sont vues du même endroit qu'à peu près ; plus le fondu
  // dure, plus on voit d'images doubles (deux miroirs, deux tableaux). Un dixième du passage suffit à l'œil.
  // Et pendant le passage, un point de la photo « tiré » plus de MG0 fois (mur vu de biais, marche d'escalier)
  // s'efface progressivement jusqu'à MG1 : c'est l'autre photo, en dessous, qui le montre.
  const MG0 = 2.0, MG1 = 3.2;
  let SEG_ON = true;
  // Le fondu suit la distance : 45 → 55 % du passage sur un téléphone fluide. Sur un téléphone qui affiche peu d'images
  // par seconde (ou un passage très court), la fenêtre s'élargit juste assez pour montrer au moins 3 images du fondu,
  // au lieu d'un changement sec. (Un fondu plus long en TEMPS à distance fixe ferait réapparaître les images doubles.)
  let mixK = null, mixE = 0, mixW = 0.05;
  function mixAt(key, e) {
    if (!SEG_ON) return smooth(0.3, 0.7, e);
    if (key === mixK) { const de = e - mixE; if (de > 0 && de < 0.5) mixW += (Math.min(0.15, Math.max(0.05, 1.5 * de)) - mixW) * 0.3; }
    mixK = key; mixE = e;
    return smooth(0.5 - mixW, 0.5 + mixW, e);
  }
  let seg = null; // { a, b, lt, L, dv:[x,y,z], DC }
  // pas qui franchissent un rideau ou une baie (salon → balcon, chambre 2 → balcon), dans les deux sens
  const BAIE = new Set(['a_m20>a_m21', 'a_m21>a_balcon_n', 'a_m15>a_m16']);
  // Passage « propre » d'une pièce à l'autre (boutons de pièce) : chaque photo n'est montrée QUE depuis son propre point
  // de prise de vue (image exacte, aucune déformation possible) ; on avance par un zoom optique et la pièce d'arrivée
  // se fond par-dessus, déjà tournée dans le sens de la marche. { a, b, e } (e : 0 → 1)
  let jump = null;
  function setSeg(a, b, lt) {
    if (!seg || seg.a !== a || seg.b !== b) {
      const dv = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
      seg = { a, b, dv, L: Math.hypot(dv[0], dv[1]) || 1e-3 };
    }
    seg.lt = lt;
  }
  function segCams() {
    const { a, b, lt, L, dv } = seg;
    // le zoom agrandit autour du centre de l'écran : on le cale sur ce qu'on regarde (profondeur au centre de la vue)
    const fx = Math.sin(yaw), fy = Math.cos(yaw);
    const Lf = Math.max(0, (dv[0] * fx + dv[1] * fy));            // part de l'avancée dans l'axe du regard
    let D = Lf + 2;
    if (a.dm) {
      const ds = [];
      for (let k = -3; k <= 3; k++) { const an = yaw + k * 4 * D2R; ds.push(depthAt(a, Math.sin(an) * Math.cos(pitch), Math.cos(an) * Math.cos(pitch), Math.sin(pitch))); }
      ds.sort((x, y) => x - y); D = ds[3];
      // ville au loin à hauteur d'horizon : c'est elle qui sert de repère, pas le parapet (sinon elle grossit puis rétrécit à chaque pas)
      // (décidé une fois au départ du pas : tourner la tête en marchant ne fait pas sauter l'image)
      if (seg.loin == null) {
        // rayons d'horizon (un tous les 5°, q de chaque côté du regard) qui voient la ville depuis le point m
        const voit = (m, q) => { let n = 0; for (let k = -q; k <= q; k++) { const an = yaw + k * 5 * D2R; if (depthAt(m, Math.sin(an) * 0.9994, Math.cos(an) * 0.9994, 0.035) > 22) n++; } return n; };
        // au passage du rideau, le tissu ou le cadre est tout contre nous et on le dépasse : il ne peut pas servir de repère
        // (la ville grossissait puis rétrécissait d'un coup) → la ville suffit, même en partie visible, d'un côté ou de l'autre
        const baie = BAIE.has(a.id + '>' + b.id) || BAIE.has(b.id + '>' + a.id);
        seg.loin = Math.abs(pitch) < fov * D2R * 0.4 && (voit(a, 3) >= 5 || (baie && (voit(a, 9) >= 3 || (!!b.dm && voit(b, 9) >= 3))));
      }
      if (seg.loin) D = 25;
      // marche continue, le regard tourne : le repère peut passer d'un coup du rideau au parapet (saut de 15 % en une image)
      // → il glisse avec l'avancée, sans à-coup, quel que soit le nombre d'images par seconde
      if (walking) {
        const v = 1 / Math.max(D, Lf + 0.9);
        seg.v = seg.v == null ? v : seg.v + (v - seg.v) * Math.min(1, Math.abs(lt - seg.vl) * 8);
        seg.vl = lt; D = 1 / seg.v;
      }
    }
    D = Math.min(25, Math.max(D, Lf + 0.9));
    const sa = Math.min(SEG_A, SEG_MAX / L);
    const pc = a.p.map((v, k) => v + dv[k] * lt * sa);
    const pn = b.p.map((v, k) => v - dv[k] * (1 - lt) * sa);
    const R = Math.max(0.5, D - lt * Lf);                          // distance réelle du sujet depuis la position « vraie »
    const mc = Math.min(2, Math.max(1, (D - lt * Lf * sa) / R));             // vue de départ : on zoome (on est censé être plus près)
    const mn = Math.min(1, Math.max(0.35, (D - Lf + (1 - lt) * Lf * sa) / R)); // vue d'arrivée : on dézoome
    const tf2 = Math.tan((fov * D2R) / 2);
    const fc = (2 * Math.atan(tf2 / mc)) / D2R, fn = Math.min(150, (2 * Math.atan(tf2 / mn)) / D2R);
    return { Mc: viewProj(pc, fc), Mn: viewProj(pn, fn), ec: pc, en: pn };
  }
  let hover = null; // { hit:[x,y,z], target:node }
  let stepsScr = [];   // contrôle : position à l'écran des pas dessinés
  const FLOORZ = 0.012;
  // le sol est-il libre et visible sous tout le pas (centre + 6 points du bord) ? sinon le pas toucherait un meuble
  function floorFree(x, y, centre = false) {
    for (let a = -1; a < (centre ? 0 : 6); a++) {
      const px = a < 0 ? x : x + 0.17 * Math.cos(a * Math.PI / 3), py = a < 0 ? y : y + 0.17 * Math.sin(a * Math.PI / 3);
      const v = [px - cur.x, py - cur.y, FLOORZ - cur.z], dl = Math.hypot(...v);
      if (dl > 0.3 && depthAt(cur, v[0] / dl, v[1] / dl, v[2] / dl) < dl - 0.1) return false;
    }
    return true;
  }
  function draw() {
    if (!cur?.tex || lost) return;
    const M = viewProj();
    const C = seg && nxt && SEG_ON ? segCams() : { Mc: M, Mn: M, ec: pos, en: pos };
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0.05, 0.04, 0.035, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (jump && jump.b.tex) {
      const e = jump.e, t = Math.tan((fov * D2R) / 2);
      const kc = 1 + 0.45 * e, kn = 0.72 + 0.28 * e;            // départ : on zoome vers l'avant ; arrivée : plus large → normal
      const fc = (2 * Math.atan(t / kc)) / D2R, fn = (2 * Math.atan(t / kn)) / D2R;
      drawNode(jump.a, 1, viewProj(jump.a.p, fc), 1, 0, jump.a.p);
      if (mix > 0) { gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(jump.b, mix, viewProj(jump.b.p, fn), 1, 0, jump.b.p); }
      gl.disable(gl.DEPTH_TEST);
      return;
    }
    if (nxt?.tex && SEG_ON && SEG_MAX === 0) {
      // chaque photo depuis son propre point (zoom optique) : rien à découper, la photo de départ reste entière
      // (découper ses bords laissait voir l'autre photo, mal alignée, à travers : lustre, tringles, télé « déchirés »)
      drawNode(cur, 1, C.Mc, 1, 0, C.ec);
      if (mix > 0) { gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(nxt, mix, C.Mn, 1, 0, C.en); }
    } else if (nxt?.tex && DER) {
      // 1) fond complet : la vue d'arrivée, c'est elle qui voit ce que les meubles cachaient au départ
      drawNode(nxt, 1, C.Mn, 1, 0, C.en);
      // 2) la vue de départ sans ses parties étirées (raccords meuble/fond), 3) l'arrivée qui se fond par-dessus
      gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(cur, 1, C.Mc, 1, 1, C.ec);
      if (mix > 0) { gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(nxt, mix, C.Mn, 1, 1, C.en); }
    } else if (nxt?.tex && mix > 0) {
      drawNode(cur, 1, C.Mc); gl.clear(gl.DEPTH_BUFFER_BIT); drawNode(nxt, mix, C.Mn);
    } else {
      drawNode(cur, 1, M);
    }
    stepsScr = [];
    // 16/12 (Ridel) : les pas sont « collés » au sol : la profondeur de la photo cache, au pixel près, ce qui passe
    // derrière un meuble (avant, un pas pouvait se dessiner par-dessus le bord d'une table ou d'un canapé)
    gl.disable(gl.DEPTH_TEST);
    if (!busy) {
      // petits ronds au sol : les endroits où l'on peut aller
      const rc = cv.getBoundingClientRect(), tq = Math.tan((fov * D2R) / 2), aq = rc.width / rc.height, B = basis();
      for (const k of cur.nb) {
        const n = nodes[k], tr0 = trail(cur, n), on = hover?.target === n, e0 = tr0[tr0.length - 1];
        // 17/12 soir : un chemin qui s'arrête à la porte (petite pièce, cuisine) → on montre aussi un pas là où l'on arrive,
        // s'il est sur le sol libre, pour qu'on voie toujours où mène le passage
        const tr = Math.hypot(e0[0] - n.x, e0[1] - n.y) > 1.2 ? [...tr0, [(e0[0] + n.x) / 2, (e0[1] + n.y) / 2], [n.x, n.y]] : tr0;
        // un pas caché derrière un meuble ou un mur (carte de profondeur du point actuel) n'est pas dessiné
        // 16/12 (Ridel) : le pas doit être « collé » au sol : s'il touche un meuble (centre ou bords), on ne le dessine pas
        // 17/12 soir (Ridel : « toutes les pièces doivent être visitables au pas ») : si AUCUN pas d'un passage n'est visible
        // (seuil de porte étroit, petite salle d'eau), on montre quand même ceux dont le centre est sur le sol visible
        const vis = (sp, c) => { const dist = Math.hypot(sp[0] - pos[0], sp[1] - pos[1]); return dist <= 8 && dist >= (c ? 0.45 : 0.6) && (!cur.dm || floorFree(sp[0], sp[1], c)); };
        let show = tr.map((sp) => vis(sp, false));
        if (!show.some(Boolean)) show = tr.map((sp) => vis(sp, true));
        for (let t = 0; t < tr.length; t++) {
          const sp = tr[t];
          if (!show[t]) continue;
          const nx = tr[t + 1] || null, pv = tr[t - 1] || [cur.x, cur.y];
          const hx = nx ? nx[0] - sp[0] : sp[0] - pv[0], hy = nx ? nx[1] - sp[1] : sp[1] - pv[1], last = t === tr.length - 1;
          drawDisc([sp[0], sp[1], FLOORZ], (on ? 0.14 : 0.105) * (last ? 1.1 : 0.9), on ? 0.55 : 0.24, 0, M, Math.atan2(hy, hx) - Math.PI / 2);
          { const v = [sp[0] - pos[0], sp[1] - pos[1], FLOORZ - pos[2]], z = v[0] * B.f[0] + v[1] * B.f[1] + v[2] * B.f[2];
            if (z > 0.1) stepsScr.push({ to: n.id, x: rc.left + (1 + (v[0] * B.r[0] + v[1] * B.r[1] + v[2] * B.r[2]) / (z * tq * aq)) * rc.width / 2, y: rc.top + (1 - (v[0] * B.u[0] + v[1] * B.u[1] + v[2] * B.u[2]) / (z * tq)) * rc.height / 2 }); }
        }
      }
      // le cercle qui suit la souris, couché sur le sol
      if (hover?.hit) drawDisc(hover.hit, 0.16, hover.target ? 0.95 : 0.45, hover.target ? 0.16 : 0.05, M);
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
        const tr = trail(cur, n); let s = 1e9; for (const q of tr) s = Math.min(s, Math.hypot(q[0] - hit[0], q[1] - hit[1]));
        // on peut aussi toucher le sol plus loin, dans la direction du passage (les pas proches sont parfois sous les boutons)
        const e = tr[tr.length - 1], ex = e[0] - pos[0], ey = e[1] - pos[1], el = Math.hypot(ex, ey) || 1;
        const al = ((hit[0] - pos[0]) * ex + (hit[1] - pos[1]) * ey) / el, pp = Math.abs((hit[0] - pos[0]) * ey - (hit[1] - pos[1]) * ex) / el;
        if (al > 0.6 && al < Math.max(el + 3, 5) && pp < 0.45 + 0.12 * al) s = Math.min(s, 0.2 + pp * 0.5);
        if (s < 1.4 && s < best) { best = s; target = n; }
      } else {
        const tr = trail(cur, n), sp = tr[tr.length - 1], w = [sp[0] - pos[0], sp[1] - pos[1], FLOORZ - pos[2]], l = Math.hypot(...w);
        const ang = Math.acos((w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l);
        if (ang < 18 * D2R && ang < best) { best = ang; target = n; }
      }
    }
    if (!target) {
      // 16/12 : un seul toucher doit suffire : sol touché un peu à côté des pas → le passage le plus proche dans la direction visée
      for (const k of cur.nb) {
        const n = nodes[k], tr = trail(cur, n);
        for (const sp of tr) {
          const w = [sp[0] - pos[0], sp[1] - pos[1], FLOORZ - pos[2]], l = Math.hypot(...w);
          const ang = Math.acos(Math.max(-1, Math.min(1, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l)));
          if (ang < 16 * D2R && ang < best) { best = ang; target = n; }
        }
      }
    }
    if (!target && hit) {   // 18/12 (Ridel) : « tu cliques où tu veux au sol, ça avance » → le point visitable le plus proche, on y marche par les points intermédiaires
      let bd = 1.8;
      for (const n of nodes) { if (n === cur || !String(n.id).startsWith('a_')) continue; const dd = Math.hypot(n.x - hit[0], n.y - hit[1]); if (dd < bd && route(cur, n)) { bd = dd; target = n; } }
    }
    return { hit, target };
  }

  // ---------- déplacement
  const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Mouvement façon film FPV : départ en douceur, vitesse de croisière régulière (m/s), atterrissage doux.
  // La vitesse monte et descend en courbe douce (smoothstep) : pas de pic de vitesse au milieu, rien ne « part vite ».
  // Renvoie { T (ms), at(ms) → distance parcourue (m) }.
  function fpvMove(L, single = false) {
    let V = Math.max(0.8, Math.min(1.3, 0.75 + L * 0.1)) * (single ? 0.95 : 1);   // m/s : pas de marche naturel (Ridel 16/12)   // m/s : calme sur un pas, plus d'élan dans les longs passages (film FPV : 0,5 à 2,8 m/s)
    if (single) V = Math.max(0.8, Math.min(1.8, L / 0.975));   // 29/12 (Ridel : « ça traîne ») : un pas dure 1,6 s (2 à 2,4 s pour les plus longs), au lieu de 2,2 à 4 s
    let ta = single ? 0.55 : 0.75, td = single ? 0.7 : 0.95;                                                      // s : mise en route, ralenti d'arrivée
    if (L < V * (ta + td) / 2) { const k = Math.sqrt(L / (V * (ta + td) / 2)); V *= k; ta *= Math.max(k, 0.8); td *= Math.max(k, 0.8); }
    const ramp = (V * (ta + td)) / 2, Tc = Math.max(0, (L - ramp) / V), T = ta + Tc + td;
    const S = (x) => x * x * x - (x * x * x * x) / 2;                                // ∫ smoothstep : 0 → 1/2
    const at = (ms) => {
      const t = Math.min(T, Math.max(0, ms / 1000));
      if (t < ta) return V * ta * S(t / ta);
      if (t < ta + Tc) return (V * ta) / 2 + V * (t - ta);
      return Math.min(L, L - V * td * S((T - t) / td));
    };
    return { T: T * 1000, at };
  }
  // pendant la marche, l'angle se resserre doucement (objectif du film FPV) : les meubles des bords ne s'étirent plus
  const walkFov = () => baseFov();   // angle inchangé : on ne grossit jamais la photo pendant la marche
  async function goNode(n, opts = {}) {
    if (!n || n === cur || busy) return;
    // Points de transition FIXES partout (toucher au sol compris) : une photo n'est jamais regardée ailleurs que depuis
    // son point de prise, donc rien ne peut se déchirer. (L'ancien passage « en marchant » ci-dessous n'est plus utilisé.)
    // toucher un pas vert (point voisin) : on MARCHE vraiment dans la maison, en suivant les pas au sol (comme la démo).
    // boutons de pièce / points lointains : passage fluide en fondu (jumpTo).
    if (cur && !cur.nb.has(n.i)) return jumpTo(n, opts.yaw ?? null);
    busy = true; hover = null; cv.classList.add('moving'); priorite([n]);
    try { await load(n); } catch { return renonce(); }
    if (!live) return renonce();   // sorti de la visite pendant l'attente
    preloadAround(n);              // pendant le pas, le réseau est libre : les vues suivantes arrivent déjà
    const isNear = cur && (cur.nb.has(n.i) || Math.hypot(n.x - cur.x, n.y - cur.y) < 2.2);
    const from = [...pos], to = [...n.p];
    // chemin : les pas au sol (contournent les meubles), à hauteur des yeux, puis le point d'arrivée
    const way = [from, ...(cur ? trail(cur, n) : []).map((q) => [q[0], q[1], from[2] + (to[2] - from[2]) * 0.5]), to];
    const segL = []; let dist = 0; for (let k = 1; k < way.length; k++) { const l = Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1], way[k][2] - way[k - 1][2]); segL.push(l); dist += l; }
    const along = (d) => { for (let k = 0; k < segL.length; k++) { if (d <= segL[k] || k === segL.length - 1) { const f = segL[k] > 1e-6 ? Math.min(1, d / segL[k]) : 1; return way[k].map((v, j) => v + (way[k + 1][j] - v) * f); } d -= segL[k]; } return to; };
    const endYaw = opts.yaw ?? bestYaw(n); let turned = false;
    // en marchant, on regarde devant soi (vers où l'on va), puis on se tourne vers le plus beau plan à l'arrivée
    // 17/12 nuit (Ridel : « quand je clique sur un pas, ça ne doit pas tourner ») : le regard ne bouge PAS pendant le pas.
    // Seule exception : la pièce visée est franchement sur le côté ou derrière (> 70°) → un seul quart de tour doux vers elle.
    // 18/12 (Ridel) : aucune rotation, aucun zoom ; le regard revient doucement à hauteur d'homme (droit devant, -4°) pendant qu'on avance
    ty = yaw; tp = -10 * D2R;
    if (opts.yaw != null) { ty = opts.yaw * D2R; }
    if (opts.face) { ty = near(endYaw * D2R); turned = true; }   // pas d'entrée : le regard reste sur le séjour du début à la fin
    if (!isNear || reduce) {
      // trop loin ou derrière un mur : fondu rapide (comme Matterport)
      cv.style.transition = 'opacity .28s ease'; cv.style.opacity = 0; await new Promise((r) => setTimeout(r, 300));
      cur = n; pos = [...to]; nxt = null; mix = 0; if (opts.yaw != null) yaw = ty; dirty = true; draw();
      cv.style.opacity = 1; await new Promise((r) => setTimeout(r, 300)); cv.style.transition = '';
    } else {
      nxt = n;
      const mv = fpvMove(Math.max(dist, 0.05), true), t0 = performance.now();
      tf = walkFov();
      await new Promise((res) => {
        const step = (now) => {
          const ms = now - t0, t = Math.min(1, ms / mv.T), e = dist > 0.05 ? mv.at(ms) / dist : t;
          pos = along(e * dist);
          // 17/12 (Ridel) : toucher un pas = on AVANCE dans la maison, le regard suit le chemin (devant soi), aucune rotation vers un « plus beau plan ».
          // Le cadrage du promoteur ne sert qu'aux boutons de pièce (goRoom / jumpTo).
          if (opts.yaw != null && !turned && ms > mv.T - 1500) { ty = near(endYaw * D2R); turned = true; }

          setSeg(cur, n, e);
          mix = mixAt(n, e);
          if (ms > mv.T - 900) tf = baseFov();   // l'angle se rouvre pendant l'atterrissage
          dirty = true;
          if (t < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
      cur = n; nxt = null; mix = 0; seg = null; pos = [...to]; tf = baseFov();
    }
    busy = false; cv.classList.remove('moving'); dirty = true;
    if (wantRoom) { const r = wantRoom; wantRoom = null; setTimeout(() => goRoom(r), 0); }
    if (live) onArrive?.(n);   // sorti en plein pas : la barre des pièces ne revient pas sur la maquette
    trim(n); preloadAround(n); sharpen(n);
  }
  function preloadAround(n) {
    if (!live) return;
    const job = ++preJob;   // un nouveau départ (ou la sortie) arrête cette série
    const list = [...n.nb].map((k) => nodes[k]).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y)).slice(0, SMALL ? 2 : 4);
    list.reduce((p, m) => p.then(() => (job === preJob ? load(m).catch(() => {}) : null)), Promise.resolve()).then(() => piecesDavance(n, job));
  }
  // 29/12 (Ridel : « d'une pièce à l'autre, ça traîne ») : une fois la vue actuelle nette et ses voisines là, les images des
  // autres pièces de l'appartement arrivent d'avance, une à la fois (fichiers seulement, pas de mémoire graphique) :
  // toucher un bouton de pièce ne fait plus attendre le réseau. Tout départ les interrompt, sauf la pièce visée.
  async function piecesDavance(n, job) {
    if (navigator.connection?.saveData) return;
    await new Promise((r) => setTimeout(r, 500));
    try { await hdNet?.p; } catch {}
    const app = n.id.startsWith('a_'), dist = (m) => Math.hypot(m.x - n.x, m.y - n.y);
    const buts = [...new Set([...new Set(nodes.filter((m) => m.id.startsWith('a_') === app).map((m) => m.room))].map(nodeForRoom))].filter(Boolean).sort((a, b) => dist(a) - dist(b));
    for (const m of buts) {
      if (job !== preJob || !live || busy || cur !== n) return;   // pendant un passage, rien : la série repart à l'arrivée, après la vue nette
      if (!m.tex && !m.ready) try { await fichiers(m).p; } catch { if (job === preJob) return; }   // réseau coupé : on réessaiera à la prochaine arrivée
    }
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
      if (h?.target) { if (cur.nb.has(h.target.i)) goNode(h.target); else { const r = route(cur, h.target); if (r) walkPath(r); } }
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
  let lastT = performance.now();
  function tick(now = performance.now()) {
    // tout est réglé pour 60 images/s : sur un écran 120 Hz (Mac récents), mêmes vitesses, pas deux fois plus vite
    const f60 = Math.min(4, Math.max(0.25, (now - lastT) / (1000 / 60))); lastT = now;
    const damp = (k) => 1 - Math.pow(1 - k, f60);
    if (live) {
      if (!drag && !pinch) { ty += vy * f60; tp += vp * f60; vy *= Math.pow(0.92, f60); vp *= Math.pow(0.88, f60); }
      const lim = (88 - fov / 2) * D2R; tp = Math.max(-lim, Math.min(lim, tp));
      const k = damp(drag || pinch ? 0.5 : 0.12);
      let dyw;
      if (drag || pinch) settleUntil = 0;   // on reprend la main : le pivot automatique s'arrête
      if (walking || (now < settleUntil && Math.abs(ty - yaw) > 0.002)) {
        // pendant la marche : regard façon nacelle de drone FPV (ressort amorti, vitesse de rotation bornée) :
        // la tête accélère et ralentit en douceur, jamais de pivot brusque, même pour se retourner
        const dt = f60 / 60, st = 0.42, om = 2 / st, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
        const maxW = 120 * D2R, ch = Math.max(-maxW * st, Math.min(maxW * st, yaw - ty));
        const tmp = (yw + om * ch) * dt;
        yw = (yw - om * tmp) * ex;
        let ny = yaw - ch + (ch + tmp) * ex;                       // SmoothDamp (amorti critique)
        if ((ty - yaw > 0) === (ny > ty)) { ny = ty; yw = 0; }      // pas de dépassement
        dyw = ny - yaw;
      } else { yw = 0; dyw = (ty - yaw) * k; }
      const dp = (tp - pitch) * k, df = (tf - fov) * damp(walking ? 0.05 : 0.1);
      if (Math.abs(dyw) + Math.abs(dp) + Math.abs(df) > 1e-5) { yaw += dyw; pitch += dp; fov += df; dirty = true; }
      if (dirty) { size(); draw(); dirty = false; }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => {
    lost = false; hdJob++; hd = null;
    for (const n of nodes) { n.tex = n.vbo = null; n.ready = null; }
    if (!gpu()) return;
    const a = cur, b = nxt;
    if (a) load(a).then(() => { dirty = true; if (b) load(b).catch(() => {}); if (!busy) sharpen(a); }).catch(() => {});
  });

  // ---------- API pour le site
  const ROOM_SPOT = { salon: [5.9, 2.4], repas: [2.75, 4.5], cuisine: [1.4, 1.2], entree: [1.2, 5.6], ch1: [9.3, 1.6], ch2: [9.3, 1.6], sdb: [9.6, 5.1], couloir: [7.4, 5.2] };
  const ALIAS = { ch2: 'ch1' };
  function nodeForRoom(id) {
    const rid = ALIAS[id] || id, s = ROOM_SPOT[id] || [5.4, 3.3];
    let pool = nodes.filter((n) => n.room === rid && n.nb.size); if (!pool.length) pool = nodes.filter((n) => n.nb.size); if (!pool.length) pool = nodes;
    const mainN = pool.find((n) => n.main); if (mainN) return mainN;   // pièces du 104 : le point principal de la pièce
    return pool.reduce((a, b) => (Math.hypot(a.x - s[0], a.y - s[1]) <= Math.hypot(b.x - s[0], b.y - s[1]) ? a : b));
  }
  // regard par défaut en arrivant dans une pièce : vers le centre de l'appartement
  const lookFrom = (n) => Math.atan2(5.4 - n.x, 3.2 - n.y) / D2R;
  // Meilleur plan de chaque pièce (choisi à l'œil sur 12 vues autour de chaque point d'arrivée) :
  // jamais face à un mur ni derrière un fauteuil. Degrés, même repère que la visite.
  const BEST = { n05: 272, n00: 178, n01: 348, n08: 105, n15: 298, n14: 122, n07: 92 };
  const lvl = (n) => { if (n && n.pitch0 != null) tp = n.pitch0 * D2R; };   // arrivée : regard droit comme la photo du promoteur
  const bestYaw = (n) => n.yaw0 ?? BEST[n.id] ?? lookFrom(n);
  const has = (id) => !!(ROOM_SPOT[id] || nodes.some((n) => n.room === id));
  async function open(roomId, opts = {}) {
    const n = opts.node ? nodes.find((m) => m.id === opts.node) : nodeForRoom(roomId);
    const job = ++entree;
    priorite([n]);
    await load(n);
    if (job !== entree) return;   // ressorti entre-temps : la visite ne se rallume pas derrière la maquette
    cur = n; nxt = null; mix = 0; pos = [...n.p];
    yaw = ty = (opts.yaw ?? bestYaw(n)) * D2R; pitch = tp = (opts.pitch ?? n.pitch0 ?? (-10)) * D2R; vy = vp = 0;   // pitch0 : cadrage de la photo du promoteur (17/12) ; appartement : pièces petites, les pas verts proches doivent rester à l'écran
    tf = baseFov(); fov = opts.fov ?? (reduce ? tf : tf * 0.8);  // opts.fov : reprendre exactement le cadre d'un clip vidéo
    live = true; cv.classList.add('on'); size(); dirty = true; draw();
    preloadAround(n); sharpen(n);
  }
  // à appeler un peu avant d'entrer (pendant le film de la porte) : la version fine est déjà téléchargée à l'arrivée
  let hdLater = null;   // version fine demandée d'avance puis suspendue (cède la place au film, reprend après)
  let entree = 0;       // numéro d'entrée dans la visite : ressortir pendant le téléchargement annule cette entrée
  function warm(roomId) {
    const n = nodeForRoom(roomId);
    if (!n || live) return;   // déjà dans la visite : la marche gère elle-même ses images
    load(n).catch(() => {});
    if (HDSUF && HDOK(n) && !window.SKY_SLOW) hdBlob(n.id).catch(() => {});   // réseau lent : la HD viendra dans la pièce
  }
  function pauseWarm() { if (!live && hdNet?.stop && !hdNet.fini) { hdLater = hdNet.id; hdStop(); } }
  function resumeWarm() { const id = hdLater; hdLater = null; if (id && !live) hdBlob(id).catch(() => {}); }
  // 22/12 : en sortant, on rend la mémoire graphique (vue 8K + vues voisines) avant que la tour revienne,
  // sinon les téléphones à peu de mémoire saccadent et pixellisent au retour à la tour
  function stop() {
    entree++;
    if (live) { priorite([]); wantRoom = null; for (const n of nodes) if (!n.stop) n.fic = null; }   // on sort : plus aucun téléchargement de la marche
    live = false; cv.classList.remove('on'); hover = null;
    hdJob++; if (hd && !lost) gl.deleteTexture(hd.tex); hd = null;
    if (!lost) for (const n of nodes) if (n.tex && n !== cur) { gl.deleteTexture(n.tex); gl.deleteBuffer(n.vbo); n.tex = n.vbo = null; n.dm = null; n.ready = null; }
    cv.width = cv.height = 1;   // rend aussi le tampon d'image du canevas (open() remet la bonne taille)
  }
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
  async function walkPath(path, endYaw = null) {
    if (busy || path.length < 2) return;
    busy = true; hover = null; cv.classList.add('moving'); tp = -10 * D2R;
    priorite(path);
    try { await Promise.all(path.map((n) => load(n))); } catch { return renonce(); }
    if (!live) return renonce();
    preloadAround(path[path.length - 1]);
    const segL = [], acc = [0];
    for (let i = 1; i < path.length; i++) { segL.push(Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)); acc.push(acc[i - 1] + segL[i - 1]); }
    const Ltot = acc[acc.length - 1];
    // la tête se tourne d'abord vers le premier passage ; si c'est derrière, on pivote avant d'avancer (comme un drone)
    ty = near(angTo(pos, path[1]));
    tf = walkFov(); walking = true;
    const tw = performance.now();
    while (Math.abs(ty - yaw) > 70 * D2R && performance.now() - tw < 1000) await new Promise((r) => requestAnimationFrame(r));
    const mv = fpvMove(Ltot), t0 = performance.now();
    let i = 0;
    // regard façon nacelle de drone : on vise un point un peu plus loin sur le chemin (pas le prochain point brusquement)
    const pointAt = (d) => {
      d = Math.max(0, Math.min(Ltot, d));
      let j = 0; while (j < segL.length - 1 && d > acc[j + 1]) j++;
      const u = segL[j] ? (d - acc[j]) / segL[j] : 1, A = path[j], B = path[j + 1];
      return [A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u];
    };
    await new Promise((res) => {
      const step = (now) => {
        const ms = now - t0, t = Math.min(1, ms / mv.T), sDist = mv.at(ms);
        while (i < segL.length - 1 && sDist > acc[i + 1]) { i++; cur = path[i]; }
        const a = path[i], b = path[i + 1], lt = segL[i] ? (sDist - acc[i]) / segL[i] : 1;
        nxt = b;
        pos = a.p.map((v, k) => v + (b.p[k] - v) * lt);
        setSeg(a, b, lt);
        mix = mixAt(b, lt);
        // regarder où l'on va : un point 1,6 m plus loin sur le chemin (comme le film FPV)
        const la = pointAt(sDist + 1.6);
        if (endYaw != null && Ltot - sDist < 1.3) { ty = near(endYaw * D2R); lvl(path[path.length - 1]); }   // en arrivant : on pivote vers le meilleur plan de la pièce
        else if (Math.hypot(la[0] - pos[0], la[1] - pos[1]) > 0.3) ty = near(Math.atan2(la[0] - pos[0], la[1] - pos[1]));
        if (ms > mv.T - 900) tf = baseFov();   // l'angle se rouvre pendant l'atterrissage
        dirty = true;
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    cur = path[path.length - 1]; nxt = null; mix = 0; seg = null; pos = [...cur.p]; tf = baseFov();
    // le pivot vers le meilleur plan se termine en douceur (même ressort), sauf si l'on reprend la main
    if (endYaw != null) ty = near(endYaw * D2R);
    settleUntil = performance.now() + 2600;
    walking = false;
    busy = false; cv.classList.remove('moving'); dirty = true;
    if (wantRoom) { const r = wantRoom; wantRoom = null; setTimeout(() => goRoom(r), 0); }
    if (live) onArrive?.(cur);   // sorti en plein pas : la barre des pièces ne revient pas sur la maquette
    trim(cur); preloadAround(cur); sharpen(cur);
  }
  async function jumpTo(n, endYaw) {
    if (busy || !n || n === cur || !cur) return;
    busy = true; hover = null; cv.classList.add('moving');
    priorite([n]);
    try { await load(n); } catch { return renonce(); }
    if (!live) return renonce();
    preloadAround(n);
    const a = cur;
    // on avance (zoom optique) pendant que la pièce d'arrivée apparaît en fondu, et le regard pivote déjà vers le
    // meilleur plan de cette pièce : on n'arrive jamais face à un mur (rotation = image exacte, rien ne se déforme)
    walking = true;
    // toucher au sol : le regard reste là où le visiteur regardait… sauf si, à l'arrivée, on serait collé à un mur
    // (moins de 1,2 m devant) : on se tourne alors vers le meilleur plan de la pièce
    // la caméra s'arrête toujours sur le plus beau plan de la pièce (immobilier : on présente l'appartement)
    if (endYaw == null) endYaw = bestYaw(n);
    if (endYaw != null) { ty = near(endYaw * D2R); lvl(n); }
    // durée selon la distance ; 29/12 (Ridel : « ça traîne, 2 à 3 secondes ») : 0,8 à 1,3 s au lieu de 1,5 à 2,6 s
    // (grand demi-tour : un peu plus, pour que la pièce n'apparaisse pas avant que le regard soit en place)
    const T = reduce ? 1 : Math.max(Math.min(1300, 800 + 120 * Math.hypot(n.x - a.x, n.y - a.y)), 500 + 7 * Math.abs(ty - yaw) / D2R), t0 = performance.now();
    jump = { a, b: n, e: 0 }; nxt = n;
    await new Promise((res) => {
      const step = (now) => {
        const x = Math.min(1, (now - t0) / T), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        jump.e = e; mix = smooth(0.32, 0.68, e); dirty = true;
        if (x < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    jump = null; cur = n; nxt = null; mix = 0; seg = null; pos = [...n.p]; walking = false;
    if (endYaw != null) { ty = near(endYaw * D2R); settleUntil = performance.now() + 2600; }   // fin du pivot, en douceur
    busy = false; cv.classList.remove('moving'); dirty = true;
    if (wantRoom) { const r = wantRoom; wantRoom = null; setTimeout(() => goRoom(r), 0); }
    if (live) onArrive?.(cur);   // sorti en plein pas : la barre des pièces ne revient pas sur la maquette
    trim(cur); preloadAround(cur); sharpen(cur);
  }
  async function goRoom(roomId) {
    const n = nodeForRoom(roomId);
    if (!cur) return open(roomId);
    if (busy) { wantRoom = roomId; return; }   // un passage est en cours : on ira là juste après (le dernier choix l'emporte)
    if (n === cur) { if (!busy) { ty = near(bestYaw(n) * D2R); settleUntil = performance.now() + 2600; } return; }
    // boutons de pièce : passage propre (jamais de photo déformée), même sur un long trajet entre deux pièces
    return jumpTo(n, bestYaw(n));
  }
  window.SkyWalk = {
    canvas: cv, open, stop, goRoom, has, warm, pauseWarm, resumeWarm, get tier() { return HDSUF || 'base'; },
    // photo de la vue actuelle (fondu vers une pièce 360) : rendu et copie dans la même tâche, sinon l'image est vide
    snap(ctx, w, h) { if (!live || !cur?.tex || lost) return false; dirty = true; draw(); ctx.drawImage(cv, 0, 0, w, h); return true; },
    set onArrive(f) { onArrive = f; },
    get live() { return live; }, get node() { return cur; }, get steps() { return stepsScr; }, get busy() { return busy; },
    // contrôle : figer le passage vers le point voisin « id » à la fraction t (0 → 1)
    async _peek(id, t) { const n = nodes.find((m) => m.id === id); await load(n); const a = cur; busy = true; nxt = n; pos = a.p.map((v, k) => v + (n.p[k] - v) * t); setSeg(a, n, t); mix = SEG_ON ? smooth(0.45, 0.55, t) : smooth(0.3, 0.7, t); dirty = true; },
    set _segOn(v) { SEG_ON = !!v; dirty = true; },
    _release() { busy = false; nxt = null; mix = 0; seg = null; pos = [...cur.p]; dirty = true; },
    _ders: DER,
    // contrôle : position à l'écran du dernier pas de chaque passage visible (pour cliquer comme un visiteur)
    _feet() { if (!cur) return []; const M = viewProj(), R = cv.getBoundingClientRect(), out = [];
      for (const k of cur.nb) { const n = nodes[k], t = trail(cur, n), q = t[t.length - 1], ex = q[0] - pos[0], ey = q[1] - pos[1], el = Math.hypot(ex, ey) || 1;
        for (const dd of [el, el + 0.5, el + 1, el + 1.6, el + 2.4]) {
          const w = [pos[0] + ex / el * dd, pos[1] + ey / el * dd, FLOORZ], u = [w[0] - cur.x, w[1] - cur.y, w[2] - cur.z], ul = Math.hypot(...u);
          if (depthAt(cur, u[0] / ul, u[1] / ul, u[2] / ul) < ul - 0.1) break;   // caché par un mur ou un meuble
          const v = [...w, 1], c = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let j = 0; j < 4; j++) c[r] += M[j * 4 + r] * v[j];
          if (c[3] <= 0.05) continue; const x = R.left + (c[0] / c[3] + 1) / 2 * R.width, y = R.top + (1 - c[1] / c[3]) / 2 * R.height;
          if (x > 20 && x < R.width - 20 && y > 20 && y < R.height - 20) out.push({ id: n.id, x: Math.round(x), y: Math.round(y), d: +dd.toFixed(2) }); } }
      return out; },
    // un pas dans la maison (après la porte : de l'entrée jusqu'à la salle à manger, face au séjour) ; rien si on bouge déjà
    stepTo(id) { const n = nodes.find((m) => m.id === id); if (!n || busy || !cur || cur === n || !cur.nb.has(n.i)) return false; goNode(n, { face: true }); return true; },
    _walk(id) { const n = nodes.find((m) => m.id === id); return n && goNode(n); },
    _go(id, y = null) { const n = nodes.find((m) => m.id === id); if (!n) return; if (n === cur && y != null) { ty = yaw = y * D2R; dirty = true; return; } return cur ? jumpTo(n, y) : open(n.room); },
    get view() { return { yaw: +(yaw / D2R).toFixed(1), pitch: +(pitch / D2R).toFixed(1), fov: +fov.toFixed(1), node: cur?.id }; },
  };
})();
