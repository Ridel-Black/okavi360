(() => {
  // ---------- données ----------
  // Repère de la tour : 1607 x 2296 (même rapport que assets/tower.jpg).
  const TW = 1607, TH = 2296;
  // Arêtes de la façade : [x, y du haut, y du bas]. Ajouter ?calage à l'adresse pour voir les bandes.
  const EDGE_A = { lo: [462, 622, 1600], li: [716, 402, 1722], ri: [932, 378, 1752], ro: [1252, 640, 1592] };
  const mirror = (E) => ({ lo: [TW - E.ro[0], E.ro[1], E.ro[2]], li: [TW - E.ri[0], E.ri[1], E.ri[2]], ri: [TW - E.li[0], E.li[1], E.li[2]], ro: [TW - E.lo[0], E.lo[1], E.lo[2]] });
  // Deux côtés de la tour. Le second est la même image retournée (simulation, une seule vue existe dans la brochure).
  const SIDES = {
    a: { name: 'Façade principale', day: 'assets/tower.jpg', night: 'assets/tower_dusk.jpg', off: 'assets/tower_dusk_off_md.jpg', edge: EDGE_A, cx: 845, faces: [['lo', 'li', ['08', '07']], ['ri', 'ro', ['03', '04']]] },
    b: { name: 'Façade opposée', day: 'assets/tower_b.jpg', night: 'assets/tower_b_dusk.jpg', off: 'assets/tower_b_dusk_off_md.jpg', edge: mirror(EDGE_A), cx: TW - 845, faces: [['lo', 'li', ['02', '01']], ['ri', 'ro', ['05', '06']]] },
  };
  // Petits écrans : images de 1600 px (plus légères, plus fluides). Grands écrans : 2400 px une fois la page prête.
  const SMALL = Math.min(screen.width, screen.height) < 820;
  const md = (p) => p.replace('.jpg', '_md.jpg');
  const pick = (p) => (SMALL || !hiRes ? md(p) : p);
  let hiRes = false;
  let EDGE = EDGE_A, TCX = 845;
  const FLOORS = 19;
  // Repère des maquettes 3D et des vidéos : 2560 x 1440 (16:9).
  const IW = 2560, IH = 1440;
  const DOTS = window.DOTS || { floor: {}, apt: {} };
  const CLIPS = window.SKY_CLIPS || {};
  // Téléphone : pas de film « les étages s'envolent » (plateaux marron qui couvraient la maquette sur petit écran,
  // et 3 Mo de vidéo qui retardaient l'image de l'étage sur un réseau lent) : la tour plonge puis se fond dans la maquette.
  if (SMALL) delete CLIPS.floor;
  const WA_NUMBER = ''; // numéro WhatsApp du promoteur, ex. 243XXXXXXXXX
  const waLink = (t) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(window.traduire ? window.traduire(t) : t)}`;

  const TYPES = {
    1: { name: '1 chambre', beds: 1, baths: '1', sf: '89,03' },
    2: { name: '2 chambres', beds: 2, baths: '2 + WC', sf: '151,78' },
    3: { name: '3 chambres', beds: 3, baths: '3 + WC', sf: '193,90' },
    P: { name: 'Penthouse duplex', beds: 3, baths: '3 + WC', sf: 'Sur demande' },
  };
  // Dernier étage : le penthouse en duplex (double hauteur, escalier, mezzanine), un seul logement.
  const PH_FLOOR = FLOORS;
  const typeOf = (n, k) => (n === PH_FLOOR ? 'P' : APTS[k]);
  const APT_IMG = { P: 'assets/apt_ph.jpg', std: 'assets/apt.jpg' };
  const aptImgOf = (n) => (n === PH_FLOOR ? APT_IMG.P : APT_IMG.std);
  const aptTitle = (n, k) => (n === PH_FLOOR ? `Penthouse ${n}01` : `Appartement ${n}${k}`);
  const APTS = { '01': 2, '02': 3, '03': 2, '04': 2, '05': 1, '06': 1, '07': 2, '08': 2 };
  const COPY_PH = 'Le dernier étage en duplex : séjour en double hauteur baigné de lumière, escalier sculptural en bois, mezzanine qui domine le salon, suite parentale, chambre à l’étage et salle de bain en pierre.';
  const COPY = 'Un séjour de 8,63 m ouvert sur un balcon de plus de 10 m, une cuisine fermée avec buanderie, une chambre principale avec dressing et salle de bain, une seconde chambre avec sa salle d’eau.';
  // Disponibilités FICTIVES pour la démonstration : environ un appartement sur quatre reste libre.
  const isAvail = (n, k) => {
    if (n === 12 && k === '04') return true;
    const h = Math.imul((n * 97 + (+k) * 31 + 11) ^ 0x5bd1e995, 2654435761) >>> 0;
    return ((h >>> 7) % 100) < 26;
  };
  // Filtre par nombre de chambres : 0 = tous les types.
  let beds = 0;
  const matches = (k, n) => !beds || (n === PH_FLOOR ? beds === 3 : APTS[k] === beds);
  const isLit = (n, k) => isAvail(n, k) && matches(k, n);
  const availCount = (n) => Object.keys(APTS).filter((k) => isLit(n, k)).length;

  // Pièces : img = vues disponibles ; go = passages [pièce, x %] posés au sol dans la photo.
  // pano = visite 360° (scène 3D de démonstration) ; links = flèches au sol, yaw (°) dans l'image 360.
  // Démo : les deux chambres montrent la même chambre témoin.
  const P360 = 'assets/pano/';
  const CH_LINKS = [{ to: 'salon', yaw: 45 }, { to: 'sdb', yaw: 72 }];
  const ROOMS = [
    { id: 'salon', name: 'Salon', sub: 'Séjour · 8,63 × 4,27 m', img: ['r15', 'r14'], go: [['repas', 16], ['ch2', 84]], pano: P360 + 'salon.jpg',
      links: [{ to: 'repas', yaw: 11 }, { to: 'ch1', yaw: 112 }, { to: 'sdb', yaw: 137 }] },
    { id: 'repas', name: 'Salle à manger', sub: 'Ouverte sur le séjour', img: ['r12', 'r13'], go: [['salon', 84], ['cuisine', 16]], pano: P360 + 'repas.jpg',
      links: [{ to: 'salon', yaw: -56 }, { to: 'cuisine', yaw: 30 }, { to: 'entree', yaw: 126 }] },
    { id: 'cuisine', name: 'Cuisine', sub: '3,05 × 3,05 m', img: ['r05'], go: [['repas', 60], ['salon', 22]], pano: P360 + 'cuisine.jpg',
      links: [{ to: 'repas', yaw: 112 }, { to: 'salon', yaw: 165 }] },
    { id: 'entree', name: 'Entrée', sub: 'Hall de l’appartement', img: ['r15'], go: [['salon', 50]], pano: P360 + 'entree.jpg',
      links: [{ to: 'ch1', yaw: 6 }, { to: 'salon', yaw: 35 }, { to: 'repas', yaw: 62 }] },
    { id: 'ch1', name: 'Chambre principale', sub: '5,47 × 3,58 m · dressing', img: ['r07', 'r09'], go: [['sdb', 82], ['salon', 18]], pano: P360 + 'chambre.jpg', links: CH_LINKS },
    { id: 'ch2', name: 'Chambre 2', sub: '3,96 × 3,65 m', img: ['r20', 'r16'], go: [['ch1', 82], ['salon', 18]], pano: P360 + 'chambre.jpg', links: CH_LINKS },
    { id: 'ch3', name: 'Chambre 3', sub: 'À l’étage', img: ['r20'], go: [['salon', 50]], pano: P360 + 'chambre3.jpg', links: [] },
    { id: 'mezz', name: 'Mezzanine', sub: 'Vue sur le double volume', img: ['r15'], go: [['salon', 50]], pano: P360 + 'mezz.jpg', links: [] },
    { id: 'sdb', name: 'Salle de bain', sub: '3,08 × 1,83 m', img: ['r34', 'r37'], go: [['ch1', 50]], pano: P360 + 'sdb.jpg',
      links: [{ to: 'ch1', yaw: -150 }, { to: 'salon', yaw: -174 }] },
  ];
  // Appartement 104 (modèle de tous les « 04 ») : 14 pièces rendues d'après le plan, passages = angles dans l'image 360.
  const P104 = 'assets/pano104/';
  const ROOMS104 = [
    { id: 'a_salon', name: 'Salon', sub: 'Séjour · 8,62 × 4,24 m', img: ['r15', 'r14'], go: [], pano: P104 + 'salon.jpg', yaw0: 55, links: [{ to: 'a_repas', yaw: 170 }, { to: 'a_entree', yaw: -151 }, { to: 'a_cuisine', yaw: 136 }, { to: 'a_couloir', yaw: 84 }, { to: 'a_balcon', yaw: -1 }] },
    { id: 'a_repas', name: 'Salle à manger', sub: 'Ouverte sur le séjour', img: ['r12', 'r13'], go: [], pano: P104 + 'repas.jpg', yaw0: 180, links: [{ to: 'a_salon', yaw: -10 }, { to: 'a_cuisine', yaw: 82 }, { to: 'a_entree', yaw: -102 }] },
    { id: 'a_entree', name: 'Entrée', sub: 'Hall de l’appartement', img: [], go: [], pano: P104 + 'entree.jpg', yaw0: 12, doorYaw: 12, links: [{ to: 'a_salon', yaw: 29 }, { to: 'a_repas', yaw: 78 }, { to: 'a_couloir', yaw: 50 }] },
    { id: 'a_cuisine', name: 'Cuisine', sub: '3,04 × 3,04 m', img: ['r05'], go: [], pano: P104 + 'cuisine.jpg', yaw0: 90, links: [{ to: 'a_repas', yaw: -90 }, { to: 'a_bua', yaw: 98 }] },
    { id: 'a_bua', name: 'Buanderie', sub: '1,63 × 2,36 m', img: [], go: [], pano: P104 + 'bua.jpg', yaw0: 90, links: [{ to: 'a_cuisine', yaw: -74 }, { to: 'a_rng', yaw: -30 }] },
    { id: 'a_couloir', name: 'Couloir', sub: 'Distribution des chambres', img: [], go: [], pano: P104 + 'couloir.jpg', yaw0: -95, links: [{ to: 'a_salon', yaw: -90 }, { to: 'a_ch2', yaw: -17 }, { to: 'a_pwd', yaw: -74 }, { to: 'a_ch1', yaw: 90 }] },
    { id: 'a_pwd', name: 'Toilettes invités', sub: '1,39 × 1,68 m', img: [], go: [], pano: P104 + 'pwd.jpg', yaw0: 35, links: [{ to: 'a_couloir', yaw: -156 }] },
    { id: 'a_rng', name: 'Rangement', sub: '1,20 × 1,72 m', img: [], go: [], pano: P104 + 'rng.jpg', yaw0: 40, links: [{ to: 'a_bua', yaw: -154 }] },
    { id: 'a_tj', name: 'Salle d’eau', sub: 'Attenante à la chambre 2', img: [], go: [], pano: P104 + 'tj.jpg', yaw0: -65, links: [{ to: 'a_ch2', yaw: 51 }] },
    { id: 'a_ch2', name: 'Chambre 2', sub: '3,97 × 3,80 m', img: ['r20', 'r16'], go: [], pano: P104 + 'ch2.jpg', yaw0: 90, links: [{ to: 'a_couloir', yaw: -175 }, { to: 'a_tj', yaw: -24 }, { to: 'a_balcon', yaw: 21 }] },
    { id: 'a_ch1', name: 'Chambre principale', sub: '5,41 × 3,34 m · dressing', img: ['r02', 'r08'], go: [], pano: P104 + 'ch1.jpg', yaw0: 90, links: [{ to: 'a_couloir', yaw: -142 }, { to: 'a_dress', yaw: -160 }] },
    { id: 'a_dress', name: 'Dressing', sub: '2,48 × 1,49 m', img: [], go: [], pano: P104 + 'dress.jpg', yaw0: 15, links: [{ to: 'a_ch1', yaw: 3 }, { to: 'a_sdbp', yaw: 88 }] },
    { id: 'a_sdbp', name: 'Salle de bain parents', sub: '3,04 × 1,85 m', img: [], go: [], pano: P104 + 'sdbp.jpg', yaw0: 120, links: [{ to: 'a_dress', yaw: -65 }] },
    { id: 'a_balcon', name: 'Balcon', sub: '2,83 × 10,22 m', img: [], go: [], pano: P104 + 'balcon.jpg', yaw0: -60, links: [{ to: 'a_salon', yaw: -110 }, { to: 'a_ch2', yaw: 126 }] },
  ];
  // Pièces selon le type : 1 chambre sans chambre 2 ; 3 chambres avec la chambre de l'étage ; penthouse avec la mezzanine.
  const roomsFor = (t) => t !== 'P' ? ROOMS104 : ROOMS.filter((r) => (r.id === 'ch2' ? t !== 1 : r.id === 'ch3' ? (t === 3 || t === 'P') : r.id === 'mezz' ? t === 'P' : true));
  let RLIST = roomsFor(2);
  const COMMONS = [
    { id: 'hall', name: 'Hall d’entrée', sub: 'Rez-de-chaussée', img: ['r17'], go: [['accueil', 62]] },
    { id: 'accueil', name: 'Salon d’accueil', sub: 'Rez-de-chaussée', img: ['r18', 'r19'], go: [['asc', 82], ['hall', 18]] },
    { id: 'asc', name: 'Ascenseurs', sub: 'Paliers', img: ['r26'], go: [['sport', 78], ['accueil', 22]] },
    { id: 'sport', name: 'Salle de sport', sub: 'Club-house', img: ['r22', 'r23'], go: [['sauna', 82], ['asc', 18]] },
    { id: 'sauna', name: 'Sauna et vestiaires', sub: 'Club-house', img: ['r36', 'r35'], go: [['sport', 50]] },
  ];

  const floors = [];
  for (let n = 1; n <= FLOORS; n++) floors.push({ n });
  const aptNo = (n, k) => `${n}${k}`;

  // ---------- dom ----------
  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const towerLayer = $('#towerLayer'), towerPlane = $('#towerPlane'), spin = $('#towerSpin'), bands = $('#bands');
  const FL = { layer: $('#floorLayer'), plane: $('#floorPlane'), img: $('#floorImg'), dots: $('#floorDots') };
  const AP = { layer: $('#aptLayer'), plane: $('#aptPlane'), img: $('#aptImg'), dots: $('#aptDots') };
  const roomLayer = $('#roomLayer');
  const clip = $('#clip'), flash = $('#flash'), door = $('#door');
  const tag = $('#floorTag'), cursor = $('#cursor');
  const panel = $('#panel'), roomBar = $('#roomBar');

  const state = { view: 'tower', hover: null, hoverK: null, floor: null, apt: '04', tour: 'apt', room: null, angle: 0, busy: false, side: 'a', mode: 'night' };
  const isPortrait = () => innerWidth / innerHeight < 1;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // galerie « Photos du promoteur » ouverte : la photo 360 derrière ne tourne plus et ne se redessine plus
  let promoOpen = false;
  document.addEventListener('skypromo', (e) => { promoOpen = !!(e.detail && e.detail.open); });
  const setView = (v) => { state.view = v; app.dataset.view = v; syncHash(); syncCaps(); reseauVisite(v); };
  // Capsule active du menu : Résidences, Club-house ou Espaces communs
  function syncCaps() {
    const r = state.tour === 'com' && (state.view === 'room' || state.view === 'enter-room') ? (['sport', 'sauna'].includes(state.room?.id) ? 'club' : 'commons') : 'home';
    document.querySelectorAll('.caps a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.action === r)));
  }
  // Adresse directe de chaque vue : #etage-12, #appart-1204, #lieu-hall (pour partager un lien).
  function routeOf() {
    const v = state.view;
    if (v === 'floor') return `#etage-${state.floor}`;
    if (state.tour === 'com' && (v === 'room' || v === 'enter-room')) return `#lieu-${state.room?.id}`;
    if (v === 'apt' || v === 'door' || v === 'room' || v === 'enter-room') return `#appart-${state.floor}${state.apt}`;
    return '';
  }
  function syncHash() {
    if (v0 === null) return;
    const h = routeOf();
    if (h !== location.hash) history.replaceState(null, '', h || location.pathname + location.search);
  }
  let v0 = null;

  // ---------- sons : activés par défaut ; la porte est un vrai enregistrement, le reste est synthétisé ----------
  const DOOR_SND = 'assets/sons/porte.m4a';
  const CLICK_SND = 'assets/sons/clic.wav'; // un vrai petit clic à chaque clic ; le whoosh reste pour les zooms
  const SFX = (() => {
    let ctx = null, out = null, on = true;
    try { on = sessionStorage.getItem('sky-mute') !== '1'; } catch (e) {} // stockage bloqué (cookies refusés, navigateur intégré) : son activé
    const subs = [], bufs = {};
    function init() {
      if (ctx) return ctx;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        out = ctx.createGain(); out.gain.value = on ? 1 : 0;
        const comp = ctx.createDynamicsCompressor();
        out.connect(comp).connect(ctx.destination);
      } catch { ctx = null; }
      return ctx;
    }
    // les navigateurs n'autorisent le son qu'après un premier geste : on le débloque au premier toucher
    const unlock = () => { if (init() && ctx.state !== 'running') ctx.resume(); };
    addEventListener('pointerdown', unlock, { capture: true });
    addEventListener('keydown', unlock, { capture: true });
    const live = () => init() && ctx.state === 'running' && on;
    const noise = (dur) => {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = b; return n;
    };
    function click(t, f, v, d = 0.045) {
      const n = noise(d + 0.02), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      n.connect(bp).connect(g).connect(out); n.start(t); n.stop(t + d + 0.02);
    }
    function tone(t, f, v, att, hold, rel, type = 'sine', cut = 2000) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = type; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 7;
      lp.type = 'lowpass'; lp.frequency.value = cut;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + att + hold); g.gain.exponentialRampToValueAtTime(0.0005, t + att + hold + rel);
      o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + att + hold + rel + 0.05);
    }
    function air(t, dur, v, f0, f1) {
      const n = noise(dur), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(f0, t); lp.frequency.linearRampToValueAtTime(f1, t + dur * 0.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur);
      n.connect(lp).connect(g).connect(out); n.start(t); n.stop(t + dur);
    }
    return {
      get on() { return on; },
      set(v) {
        on = v; try { sessionStorage.setItem('sky-mute', v ? '0' : '1'); } catch (e) {}
        if (init()) { ctx.resume(); out.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.06); }
        subs.forEach((f) => f(on));
      },
      onChange(f) { subs.push(f); f(on); },
      // l'interrupteur, puis la lumière chaude qui monte et scintille
      lightOn() {
        if (!live()) return; const t = ctx.currentTime;
        click(t, 3400, 0.32, 0.03); click(t + 0.04, 1900, 0.2, 0.04);
        tone(t + 0.05, 110, 0.03, 0.25, 0.35, 0.9, 'sine', 500);
        tone(t + 0.05, 220, 0.022, 0.3, 0.3, 0.9, 'triangle', 900);
        [1318.5, 1760, 2637].forEach((f, i) => tone(t + 0.1 + i * 0.07, f, 0.014, 0.01, 0.05, 1.3, 'sine', 5000));
      },
      // une lumière qui s'éteint au loin
      lightOff() {
        if (!live()) return; const t = ctx.currentTime;
        click(t, 2300 + Math.random() * 900, 0.1, 0.03);
        tone(t, 150, 0.01, 0.01, 0.03, 0.3, 'sine', 500);
      },
      // la nuit tombe : nappe douce et grave
      dusk() {
        if (!live()) return; const t = ctx.currentTime;
        [[110, 0.03], [164.8, 0.022], [220, 0.018], [277.2, 0.012]].forEach(([f, v]) => tone(t, f, v, 1.1, 0.6, 1.8, 'triangle', 700));
        air(t, 2.4, 0.03, 300, 900);
      },
      // le jour se lève : accord clair et léger
      dawn() {
        if (!live()) return; const t = ctx.currentTime;
        [[523.3, 0.018], [659.3, 0.014], [784, 0.012], [1046.5, 0.008]].forEach(([f, v], i) => tone(t + i * 0.08, f, v, 0.4, 0.3, 1.6, 'sine', 3000));
        air(t, 1.8, 0.02, 1200, 3000);
      },
      // vrais sons enregistrés (fichiers), joués à travers le même volume que le reste
      load(url) { if (!init()) return Promise.resolve(null); return (bufs[url] || (bufs[url] = fetch(url).then((r) => r.arrayBuffer()).then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))).catch(() => null))); },
      async play(url, v = 1) {
        if (!init()) return; ctx.resume(); if (!on) return;
        const b = await this.load(url); if (!b) return;
        const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = v; src.buffer = b; src.connect(g).connect(out); src.start();
      },
      // passage de caméra (films 3D)
      whoosh(d = 1.6) { if (!live()) return; air(ctx.currentTime, d, 0.035, 200, 1400); },
      // la porte : vrai enregistrement (poignée, pêne, la porte qui pivote), licence CC0, voir assets/sons/CREDITS.txt
      door() { return this.play(DOOR_SND, 0.95); },
      tap() { return this.play(CLICK_SND, 0.5); },
    };
  })();
  // chaque clic sur un bouton, un étage, un appartement ou une flèche : « clic »
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (e.target.closest?.('button, a, .dot, .floor-list li, #bands > *, .mini-dots > *, .rb-chips > *, .floor-arrow')) SFX.tap();
  }, true);
  app.addEventListener('scroll', () => { if (app.scrollLeft || app.scrollTop) app.scrollTo(0, 0); });

  // ---------- géométrie ----------
  const Y = (e, f) => EDGE[e][2] - f * (EDGE[e][2] - EDGE[e][1]);
  const P = (a, b, u, f) => [EDGE[a][0] + (EDGE[b][0] - EDGE[a][0]) * u, Y(a, f) + (Y(b, f) - Y(a, f)) * u];
  function frameRect() {
    const vw = innerWidth, vh = innerHeight;
    if (isPortrait()) {
      let w = vw * 1.42, h = w * IH / IW, y = Math.max(70, vh * 0.28 - h / 2);
      // 21/12 (audit Safari iPhone) : écran court (barres de Safari) → la fiche du bas (54 % de l'écran) cachait les points
      // Entrée, Salon, Cuisine… Les points occupent 18 %–83 % de la hauteur de l'image : on remonte l'image, puis on la
      // réduit si besoin, pour que tous restent entre l'en-tête (64 px) et le haut de la fiche.
      const pTop = vh * 0.46 - 12, bas = pTop - 20;
      if (y + 0.83 * h > bas) {
        y = bas - 0.83 * h;
        if (y + 0.18 * h < 64) { h = (bas - 64) / 0.65; w = h * IW / IH; y = 64 - 0.18 * h; }
      }
      return { x: (vw - w) / 2, y, w, h };
    }
    const s = Math.max(vw / IW, vh / IH);
    return { x: (vw - IW * s) / 2, y: (vh - IH * s) / 2, w: IW * s, h: IH * s };
  }
  // La tour entière (du toit au bas du socle) tient entre l'en-tête et les informations du bas : rien ne la couvre.
  const TB = { x0: 380, x1: 1310, y0: 95, y1: 2110 };
  const reserve = () => (isPortrait() ? { top: 116, bot: 158 } : { top: 86, bot: 108 });
  function towerRest() {
    const vw = innerWidth, vh = innerHeight, r = reserve();
    const s = Math.min((vh - r.top - r.bot) / (TB.y1 - TB.y0), (vw - 28) / (TB.x1 - TB.x0));
    const room = vh - r.top - r.bot - (TB.y1 - TB.y0) * s; // s'il reste de la place, la tour est centrée dans l'espace libre
    return { s, tx: vw / 2 - TCX * s, ty: r.top + room / 2 - TB.y0 * s };
  }
  function floorCrop(n, w = 760) {
    const h = w * IH / IW, f = (n - 0.5) / FLOORS;
    const cy = (Y('li', f) + Y('ri', f)) / 2;
    return { x: TCX - w / 2, y: cy - h / 2, w, h };
  }
  function fitRect(r, fr) {
    const s = fr.w / r.w;
    return { s, tx: fr.x - r.x * s, ty: fr.y - r.y * s };
  }
  const setT = (el, t, ms = 0, ease = 'var(--ease)') => {
    el.style.transition = ms ? `transform ${ms}ms ${ease}` : 'none';
    el.style.transform = `translate3d(${t.tx}px, ${t.ty}px, 0) scale(${t.s})`;
  };
  const FULL = { x: 0, y: 0, w: IW, h: IH };
  function dollRest() {
    if (isPortrait()) return fitRect(FULL, frameRect());
    const vw = innerWidth, vh = innerHeight, panelW = 420;
    const aw = vw - panelW - 24, ah = vh - 96;
    const s = Math.min(aw / (IW * 0.84), ah / (IH * 0.8));
    return { s, tx: 12 + aw / 2 - (IW / 2) * s, ty: 60 + ah / 2 - (IH / 2) * s };
  }
  // cadrage de la maquette d'étage : selon l'angle, le plateau prend plus ou moins de place dans l'image ;
  // on le recadre pour qu'il reste entier et centré (la caméra recule un peu dans les angles)
  // (déclaré ici : utilisé par le cadrage avant la partie « maquette qui tourne »)
  const SPIN = window.SKY_SPIN && window.SKY_SPIN.n ? window.SKY_SPIN : null;
  let spinI = 0, spinBusy = null;
  function floorRest() {
    const b = window.SKY_SPIN?.box?.[spinI];
    if (!b || isPortrait()) return dollRest();
    const vw = innerWidth, vh = innerHeight, panelW = 420, aw = vw - panelW - 24, ah = vh - 96;
    const bw = ((b[2] - b[0]) / 100) * IW, bh = ((b[3] - b[1]) / 100) * IH;
    const s = Math.min((aw * 0.94) / bw, (ah * 0.97) / bh, dollRest().s * 1.25);
    const cx = ((b[0] + b[2]) / 200) * IW, cy = ((b[1] + b[3]) / 200) * IH;
    return { s, tx: 12 + aw / 2 - cx * s, ty: 60 + ah / 2 - cy * s };
  }
  const atFrame = (d, ms = 0) => setT(d.plane, fitRect(FULL, frameRect()), ms);
  const syncDots = (d, t) => d.dots.style.setProperty('--inv', 1 / t.s);
  const sizePlanes = () => {
    towerPlane.style.width = TW + 'px'; towerPlane.style.height = TH + 'px';
    for (const d of [FL, AP]) { d.plane.style.width = IW + 'px'; d.plane.style.height = IH + 'px'; }
  };

  // Maquettes (étage, appartement) affichées dans un canvas : une seule image en mémoire graphique, remplacée d'un coup.
  // Une <img> de 2560 px agrandie et masquée oblige Chrome Android à la redessiner en carreaux ; quand l'image change
  // (rotation de la maquette) il n'y arrive pas à temps et laisse des carrés noirs qui clignotent. L'image reste nette :
  // le canvas garde la pleine définition (2560 × 1440) ; le fondu des bords est fait une fois pour toutes.
  const dollMask = (() => {
    const m = document.createElement('canvas'); m.width = 640; m.height = 360;
    const c = m.getContext('2d'); c.setTransform(1, 0, 0, 360 / 640, 0, 0);
    const g = c.createRadialGradient(320, 320, 0, 320, 320, 0.74 * 640);
    g.addColorStop(0, '#000'); g.addColorStop(0.72, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 640, 640); return m;
  })();
  for (const d of [FL, AP]) {
    const cv = document.createElement('canvas'); cv.className = 'doll-cv'; cv.width = IW; cv.height = IH;
    cv.setAttribute('aria-hidden', 'true'); d.img.before(cv); d.img.classList.add('doll-src');
    const ctx = cv.getContext('2d');
    let job = 0, painted = '', busy = null;
    const paint = () => {
      const im = d.img, src = im.currentSrc || im.src;
      if (!im.complete || !im.naturalWidth) return Promise.resolve();
      if (src === painted) return busy || Promise.resolve();
      const my = ++job;
      busy = (async () => {
        let bmp = null;
        try { if (window.createImageBitmap) bmp = await createImageBitmap(im); } catch {}
        if (my !== job) { bmp?.close?.(); return; }
        ctx.globalCompositeOperation = 'copy'; ctx.drawImage(bmp || im, 0, 0, IW, IH); bmp?.close?.();
        ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(dollMask, 0, 0, IW, IH);
        ctx.globalCompositeOperation = 'source-over'; painted = src;
      })();
      return busy;
    };
    d.img._paint = paint;
    d.img.addEventListener('load', paint);
    if (d.img.complete) paint();
  }

  // ---------- bandes d'étage, balcons et lumières ----------
  const NS = 'http://www.w3.org/2000/svg';
  const poly = (pts) => {
    const p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' '));
    return p;
  };
  const face = (a, b, u0, u1, f, g) => poly([P(a, b, u0, f), P(a, b, u1, f), P(a, b, u1, g), P(a, b, u0, g)]);
  const list = $('#floorList');
  for (const f of [...floors].reverse()) {
    const li = document.createElement('li'), b = document.createElement('button');
    const av = availCount(f.n);
    b.type = 'button'; b.dataset.n = f.n;
    b.innerHTML = `<b>${String(f.n).padStart(2, '0')}</b><em class="${av ? 'av' : ''}" title="${av} disponible(s)"></em>`;
    li.appendChild(b); list.appendChild(li); f.item = b;
  }
  // Lumières : la version « éteinte » de la façade est peinte sur un canvas, seulement sur les appartements réservés.
  const lc = $('#lights'), lctx = lc.getContext('2d');
  const LW = 1600, LH = 2285, LK = LW / TW;
  lc.width = LW; lc.height = LH;
  const mk = document.createElement('canvas'); mk.width = LW / 4; mk.height = LH / 4;
  const mctx = mk.getContext('2d');
  let offImg = null, shapes = [], lightsAreOff = false, raf = 0;
  function setOffImage(src) {
    return new Promise((res) => { const i = new Image(); i.onload = () => { offImg = i; drawLights(); res(); }; i.onerror = res; i.src = src; });
  }
  function drawLights() {
    lctx.clearRect(0, 0, LW, LH);
    if (!offImg) return;
    mctx.clearRect(0, 0, mk.width, mk.height);
    mctx.filter = 'blur(1.2px)';
    mctx.fillStyle = '#fff';
    for (const sh of shapes) {
      if (sh.a <= 0) continue;
      mctx.globalAlpha = sh.a;
      mctx.beginPath();
      sh.pts.forEach(([x, y], i) => (i ? mctx.lineTo : mctx.moveTo).call(mctx, x * LK / 4, y * LK / 4));
      mctx.closePath(); mctx.fill();
    }
    mctx.globalAlpha = 1;
    lctx.globalCompositeOperation = 'source-over';
    lctx.drawImage(offImg, 0, 0, LW, LH);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(mk, 0, 0, LW, LH);
    lctx.globalCompositeOperation = 'source-over';
  }
  function animateLights() {
    cancelAnimationFrame(raf);
    const loop = (now) => {
      let busy = false;
      for (const sh of shapes) {
        const target = lightsAreOff && sh.dark ? 1 : 0;
        if (sh.t0 == null) { sh.a = target; continue; }
        const k = Math.min(1, Math.max(0, (now - sh.t0) / 1100));
        sh.a = sh.from + (target - sh.from) * (k * k * (3 - 2 * k));
        if (k < 1) busy = true; else sh.t0 = null;
      }
      drawLights();
      if (busy) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }
  function buildBands() {
    const side = SIDES[state.side];
    bands.innerHTML = ''; shapes = [];
    for (const f of [...floors].reverse()) {
      const g = document.createElementNS(NS, 'g');
      const lo = (f.n - 1) / FLOORS + 0.003, hi = f.n / FLOORS - 0.003;
      g.setAttribute('class', 'band'); g.dataset.n = f.n;
      g.append(face('li', 'ri', 0, 1, lo, hi));
      for (const [a, b, ks] of side.faces) {
        ks.forEach((k, i) => {
          const p = face(a, b, i / 2, (i + 1) / 2, lo, hi);
          p.classList.add('seg'); p.dataset.k = k; g.append(p);
          const u0 = i / 2 - (i === 0 ? 0.04 : 0), u1 = (i + 1) / 2 + (i === 1 ? 0.04 : 0);
          const f0 = (f.n - 1) / FLOORS - 0.003, f1 = f.n / FLOORS + 0.003, dark = !isLit(f.n, k);
          shapes.push({ n: f.n, k, dark, pts: [P(a, b, u0, f0), P(a, b, u1, f0), P(a, b, u1, f1), P(a, b, u0, f1)], a: lightsAreOff && dark ? 1 : 0, t0: null });
        });
      }
      bands.appendChild(g); f.el = g;
    }
    drawLights();
    if (location.search.includes('calage')) bands.querySelectorAll('polygon').forEach((p) => { p.style.strokeOpacity = 1; p.style.stroke = '#0ff'; });
  }
  function lightsOff(animate) {
    lightsAreOff = true;
    if (!animate || reduce) { shapes.forEach((s) => { s.a = s.dark ? 1 : 0; s.t0 = null; }); drawLights(); return; }
    const now = performance.now();
    const dk = shapes.filter((s) => s.dark);
    dk.forEach((s) => { s.from = s.a; s.t0 = now + 150 + Math.random() * 2400; });
    dk.filter((_, i) => i % 4 === 0).forEach((s) => setTimeout(() => SFX.lightOff(), s.t0 - now));
    animateLights();
  }
  // Changer le filtre : les fenêtres concernées s'allument ou s'éteignent en cascade.
  function setBeds(v) {
    beds = v;
    document.querySelectorAll('#filter button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.beds === v)));
    for (const f of floors) {
      const c = availCount(f.n);
      f.item.classList.toggle('dim', !c);
      const em = f.item.querySelector('em'); em.className = c ? 'av' : ''; em.title = `${c} disponible(s)`;
    }
    if (state.mode !== 'night') { // de jour : on passe à la nuit pour montrer les fenêtres
      shapes.forEach((s) => { s.dark = !isLit(s.n, s.k); });
      setMode('night'); if (state.hover) showTag(state.hover, state.hoverK); faceFilter(); return;
    }
    const now = performance.now();
    let up = 0, down = 0;
    for (const s of shapes) {
      const d = !isLit(s.n, s.k);
      if (d === s.dark) continue;
      s.dark = d; s.from = s.a; s.t0 = now + Math.random() * (reduce ? 0 : 700);
      d ? down++ : up++;
    }
    if (up) SFX.lightOn(); else if (down) SFX.lightOff();
    animateLights();
    if (state.hover) showTag(state.hover, state.hoverK);
    faceFilter();
  }
  // Si aucun appartement de ce type ne donne sur la façade visible, on tourne la tour.
  const onSide = (sd) => SIDES[sd].faces.some((f) => f[2].some((k) => matches(k)));
  function faceFilter() {
    if (!beds || onSide(state.side)) return;
    toast(`Les appartements ${TYPES[beds].name} donnent sur l’autre façade : choisissez un étage, puis l’appartement sur le plan.`);
  }
  document.querySelectorAll('#filter button').forEach((b) => b.addEventListener('click', () => setBeds(+b.dataset.beds)));
  function lightsOn() { lightsAreOff = false; shapes.forEach((s) => { s.a = 0; s.t0 = null; }); drawLights(); }

  function showTag(f, k) {
    const n = f.n;
    const st = $('#ftStatus');
    if (n === PH_FLOOR) {
      $('#ftLabel').textContent = 'Penthouse';
      $('#ftNum').textContent = n;
      $('#ftType').textContent = 'Penthouse duplex';
      $('#ftSpec').textContent = 'Dernier étage · double hauteur · mezzanine';
      st.textContent = 'Visite exclusive'; st.className = 'pill av';
      $('#ftEnter').textContent = 'Découvrir le penthouse';
    } else if (k) {
      const T = TYPES[APTS[k]], av = isAvail(n, k);
      $('#ftLabel').textContent = 'Appartement';
      $('#ftNum').textContent = aptNo(n, k);
      $('#ftType').textContent = `${T.name} · ${T.sf} m²`;
      $('#ftSpec').textContent = `Étage ${n} · depuis le balcon`;
      st.textContent = av ? 'Disponible' : 'Déjà réservé'; st.className = 'pill ' + (av ? 'av' : 'taken');
      $('#ftEnter').textContent = 'Visiter cet appartement';
    } else {
      const c = availCount(n);
      $('#ftLabel').textContent = 'Étage';
      $('#ftNum').textContent = n;
      $('#ftType').textContent = '8 appartements';
      $('#ftSpec').textContent = beds ? `Filtre : ${TYPES[beds].name} · ${TYPES[beds].sf} m²` : '1 à 3 chambres · 89 à 194 m²';
      st.textContent = c ? `${c} disponible${c > 1 ? 's' : ''}` : 'Complet'; st.className = 'pill ' + (c ? 'av' : 'taken');
      $('#ftEnter').textContent = `Entrer à l’étage ${n}`;
    }
    if (!coarse && !tagFollow.on) {   // première apparition : posée à droite du curseur (souris)
      tagFollow.x = tagFollow.tx; tagFollow.y = tagFollow.ty; tagFollow.on = true; placeTag();
    }
    tag.classList.add('on');
  }
  // L'étiquette suit le curseur, à droite et centrée sur lui, avec un léger retard (fluide).
  const tagFollow = { x: 0, y: 0, tx: 0, ty: 0, on: false, raf: 0 };
  function placeTag() {
    const w = tag.offsetWidth || 380, h = tag.offsetHeight || 90;
    let x = tagFollow.x + 26, flip = false;
    if (x + w > innerWidth - 16) { x = tagFollow.x - 26 - w; flip = true; }
    const y = Math.max(h / 2 + 70, Math.min(innerHeight - h / 2 - 20, tagFollow.y));
    tag.classList.toggle('flip', flip);
    tag.style.left = x + 'px'; tag.style.top = y + 'px';
  }
  function followTag() {
    cancelAnimationFrame(tagFollow.raf);
    const step = () => {
      tagFollow.x += (tagFollow.tx - tagFollow.x) * 0.22; tagFollow.y += (tagFollow.ty - tagFollow.y) * 0.22;
      placeTag();
      if (Math.abs(tagFollow.tx - tagFollow.x) + Math.abs(tagFollow.ty - tagFollow.y) > 0.5) tagFollow.raf = requestAnimationFrame(step);
    };
    tagFollow.raf = requestAnimationFrame(step);
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || coarse) return;
    tagFollow.tx = e.clientX; tagFollow.ty = e.clientY;
    if (tag.classList.contains('on')) followTag();
  }, true);
  function setHover(f, k = null) {
    if (state.hover === f && state.hoverK === k) return;
    if (state.hover) { state.hover.el.classList.remove('on'); state.hover.item.classList.remove('on'); state.hover.el.querySelectorAll('.hot').forEach((p) => p.classList.remove('hot')); }
    state.hover = f; state.hoverK = k;
    if (f) {
      f.el.classList.add('on'); f.item.classList.add('on');
      if (k) f.el.querySelector(`[data-k="${k}"]`)?.classList.add('hot');
      showTag(f, k); cursor.classList.add('big');
    } else { tag.classList.remove('on'); tagFollow.on = false; cursor.classList.remove('big'); }
  }
  const floorOf = (e) => { const n = +e.target.closest('[data-n]')?.dataset.n; return n ? floors[n - 1] : null; };
  const kOf = (e) => e.target.dataset?.k || null;
  let dragTurn = null, suppressClick = false;
  for (const el of [bands, list]) {
    el.addEventListener('pointermove', (e) => {
      if (state.view !== 'tower' || state.busy || e.pointerType === 'touch' || dragTurn?.moved) return;
      setHover(floorOf(e), el === bands ? kOf(e) : null);
    });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && state.view === 'tower') setHover(null); });
    el.addEventListener('click', (e) => {
      if (state.view !== 'tower' || state.busy) return;
      if (suppressClick) { suppressClick = false; return; }
      const f = floorOf(e), k = el === bands ? kOf(e) : null;
      if (!f) { setHover(null); return; }
      if (coarse && (state.hover !== f || state.hoverK !== k)) { setHover(f, k); return; }
      enterFloor(f);   // on arrive sur le plan : c'est le visiteur qui choisit son appartement
    });
  }
  $('#ftEnter').addEventListener('click', () => state.hover && enterFloor(state.hover));

  // ---------- rotation de la tour ----------
  // décodage d'image plafonné : certaines versions de Chrome ne terminent jamais img.decode() (image cachée, déjà en cache)
  // (createImageBitmap, lui, répond dès que l'image est décodée : on prend le premier des deux)
  // Mode léger : appareil faible (peu de mémoire ou de cœurs), ou qui saccade vraiment pendant une animation.
  // On garde tout (images, mouvements), on retire seulement les flous d'arrière-plan, très coûteux pour la carte graphique.
  (() => {
    const root = document.documentElement, lite = () => root.classList.add('lite');
    if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) return lite();
    if (!matchMedia('(pointer: coarse)').matches) return;   // ordinateur : on ne touche à rien
    let last = 0, n = 0, slow = 0;
    const tick = (t) => {
      if (root.classList.contains('lite') || t > 120000) return;   // on observe les 2 premières minutes
      const d = last ? t - last : 0; last = t;
      if (d > 0 && d < 250 && !document.hidden) { n++; if (d > 40) slow++; }   // les pauses (onglet caché) ne comptent pas
      if (n >= 90) { if (slow / n > 0.12) return lite(); n = 0; slow = 0; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })();
  // Compteur de fluidité pour les vrais téléphones : ajouter ?diag à l'adresse (invisible sinon)
  if (/[?&]diag\b/.test(location.search)) (() => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99999;font:11px/1.35 monospace;color:#fff;background:rgba(0,0,0,.72);padding:6px 8px;border-radius:8px;pointer-events:none;white-space:pre';
    document.body.appendChild(box);
    let gpu = '?'; try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); } catch {}
    let last = 0, fr = 0, worst = 0, t0 = 0, jank = 0, total = 0;
    const tick = (t) => {
      if (last) { const d = t - last; fr++; total++; if (d > worst) worst = d; if (d > 50) jank++; }
      last = t; if (!t0) t0 = t;
      if (t - t0 >= 1000) {
        box.textContent = `${Math.round(fr * 1000 / (t - t0))} img/s  pire ${Math.round(worst)} ms\nsaccades ${jank}/${total}  vue ${document.querySelector('#app')?.dataset.view}\n${document.documentElement.classList.contains('lite') ? 'mode léger' : 'mode normal'}  mém ${navigator.deviceMemory ?? '?'} Go  cœurs ${navigator.hardwareConcurrency ?? '?'}  écran x${devicePixelRatio}\n${String(gpu).slice(0, 48)}`;
        fr = 0; worst = 0; t0 = t;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })();
  const decodeSafe = (im, ms = 1500) => {
    if (!im || !im.decode) return Promise.resolve();
    const cib = window.createImageBitmap && im.complete && im.naturalWidth ? createImageBitmap(im).then((b) => b.close?.(), () => {}) : null;
    return Promise.race([im.decode().catch(() => {}), cib, new Promise((r) => setTimeout(r, ms))].filter(Boolean));
  };
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => decodeSafe(i).then(() => res(i)); i.onerror = () => res(i); i.src = src; });
  function applySide(s) {
    state.side = s; app.dataset.side = s;
    const side = SIDES[s];
    EDGE = side.edge; TCX = side.cx;
    $('#towerDay').src = $('#towerNight').src = pick(side.night);
    buildBands(); setOffImage(side.off);
    currentTower = towerRest(); setT(towerPlane, currentTower);
  }
  async function turn(dir) {
    if (state.view !== 'tower' || state.busy) return;
    state.busy = true; setHover(null);
    const next = state.side === 'a' ? 'b' : 'a', side = SIDES[next];
    const ready = Promise.all([loadImg(pick(side.night)), loadImg(side.off)]);
    spin.style.setProperty('--tcx', (TCX / TW) * 100 + '%');
    spin.className = dir > 0 ? 'out-l' : 'out-r';
    await Promise.all([wait(reduce ? 0 : 600), ready]);
    applySide(next);
    spin.style.setProperty('--tcx', (TCX / TW) * 100 + '%');
    spin.className = dir > 0 ? 'in-l' : 'in-r';
    await wait(reduce ? 0 : 950);
    spin.className = '';
    state.busy = false;
  }
  // Rotation retirée (une seule vraie vue de la tour) : plus de boutons, de glisser ni de flèches pour tourner.

  // ---------- jour / nuit ----------
  function setMode(m) {
    if (state.mode === m) return;
    state.mode = m; app.dataset.mode = m;
    document.querySelectorAll('.mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    if (m === 'night') { SFX.dusk(); lightsOn(); setTimeout(() => lightsOff(true), reduce ? 0 : 900); } else SFX.dawn();
  }
  document.querySelectorAll('.mode button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // ---------- médias ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const show = (el) => el.classList.remove('hidden');
  const hide = (el) => el.classList.add('hidden');
  const loaded = (img, src) => new Promise((res) => {
    if (img.getAttribute('src') === src && img.complete) return res();
    img.onload = () => res(); img.onerror = () => res(); img.src = src;
  }).then(() => img._paint?.());   // maquette : prête seulement une fois dessinée dans son canvas
  const preload = (src) => { const i = new Image(); i.src = src; };
  function placeClip() {
    const fr = frameRect();
    Object.assign(clip.style, { inset: 'auto', left: fr.x + 'px', top: fr.y + 'px', width: fr.w + 'px', height: fr.h + 'px', objectFit: 'fill' });
  }
  // Connexion lente : signalée par le téléphone (économie de données, débit < 1,5 Mbit/s) ou mesurée sur l'image de l'étage
  // (moins de 300 Ko/s). On garde alors le réseau pour les images (étage, porte, vues 360) et on saute les vidéos de la porte.
  const NC = navigator.connection;
  let slowNet = !!(NC && (NC.saveData || (NC.downlink && NC.downlink < 1.5)));
  Object.defineProperty(window, 'SKY_SLOW', { get: () => slowNet });   // lu par walk3d.js (pas de préchargement HD)
  // (iPhone : pas de navigator.connection, et avant iOS 16.4 la taille reçue n'est pas donnée : on prend alors la taille connue)
  function measureNet(url, bytes = 0) {
    try {
      const e = performance.getEntriesByName(new URL(url, location.href).href).pop();
      const size = (e && e.encodedBodySize) || bytes, t0 = e && (e.responseStart || e.requestStart || e.startTime);
      if (e && size > 150000 && e.responseEnd > t0 && size / (e.responseEnd - t0) < 300) slowNet = true;
    } catch (e) {}
  }
  const blobs = new Map();
  const warmDone = new Set(), warmRun = new Map();                        // warmRun : en route (src → { stop, go })
  const warmLater = new Map(), warmHold = new Set(), warmWait = [];       // suspendus (src → relance), raisons de la pause, suites en attente
  const warm = (src) => {
    if (!src || reduce) return null;
    // une vidéo suspendue reste simplement « en attente » : la même promesse se termine après la reprise (elle ne rend plus
    // l'adresse du fichier, que le lecteur vidéo se remettait à télécharger aussitôt)
    if (!blobs.has(src)) blobs.set(src, new Promise((res) => {
      const go = () => {
        warmLater.delete(src);
        if (warmDone.has(src) || warmRun.has(src)) return;
        const stop = window.AbortController ? new AbortController() : null, run = { stop, go }; warmRun.set(src, run);
        fetch(src, stop ? { signal: stop.signal } : {}).then((r) => r.blob()).then((b) => { warmDone.add(src); return URL.createObjectURL(b); }, () => src)
          .then((u) => { if (warmRun.get(src) === run) warmRun.delete(src); if (warmDone.has(src) || !stop?.signal.aborted) res(u); });
      };
      if (warmHold.size) warmLater.set(src, go); else go();
    }));
    return blobs.get(src);
  };
  // 28/12 : pendant le film, tout le débit est pour lui : les téléchargements d'avance s'arrêtent et reprennent à la fermeture
  // (« qui » : le film ou la visite ; on ne reprend que lorsque plus personne n'a besoin du réseau)
  const pauseWarm = (qui) => {
    warmHold.add(qui);
    for (const [src, run] of [...warmRun]) if (run.stop) { warmRun.delete(src); warmLater.set(src, run.go); run.stop.abort(); }
    if (qui === 'film') window.SkyWalk?.pauseWarm?.();
  };
  const resumeWarm = (qui) => {
    warmHold.delete(qui);
    if (qui === 'film') window.SkyWalk?.resumeWarm?.();
    if (warmHold.size) return;
    [...warmLater.values()].forEach((go) => go()); warmWait.splice(0).forEach((f) => f());
  };
  const horsVisite = () => new Promise((r) => (warmHold.size ? warmWait.push(r) : r()));
  // 28/12 : dans l'appartement, le réseau est aux vues 360 : les vidéos (porte, seuil, étage) et la tour encore en route
  // s'arrêtent en entrant et reprennent en sortant (sinon le premier pas attendait jusqu'à 18 s derrière elles)
  let enVisite = false;
  function reseauVisite(v) {
    const on = v === 'enter-room' || v === 'room';
    if (on) { pauseWarm('visite'); pauseTower(); } else if (enVisite) { resumeWarm('visite'); resumeTower(); }
    enVisite = on;
  }
  // vidéo de passage pas encore téléchargée : on l'attend un court instant, sinon on passe par un fondu (jamais
  // d'écran figé pendant qu'une vidéo se télécharge sur un réseau lent)
  const clipUrl = async (src, ms = 1500) => (warm(src), warmLater.get(src)?.(), warmDone.has(src) ? warm(src) : Promise.race([warm(src), wait(ms).then(() => null)]));
  // iPhone : Safari peut ne jamais dire qu'une vidéo est prête, ou la mettre en pause (appli changée, mode économie
  // d'énergie). On n'attend donc jamais une vidéo indéfiniment : la visite continue sans elle.
  const canPlay = (v, ms = 6000) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vidéo lente')), ms);
    v.oncanplay = () => { clearTimeout(t); res(); }; v.onerror = () => { clearTimeout(t); rej(new Error('vidéo')); }; v.load();
  });
  const played = (v, rate = 1) => new Promise((res) => {
    const d = Number.isFinite(v.duration) ? v.duration : 6, t = setTimeout(done, (d / (rate || 1) + 2) * 1000);
    function done() { clearTimeout(t); v.onended = v.onpause = null; res(); }
    v.onended = v.onpause = done;
  });
  async function playClip(src, rate = 1, onPlay) {
    if (!src || reduce) return false;
    placeClip();
    const ready = armed?.src === src ? await armed.p : false;
    armed = null;
    if (!ready) { const u = await clipUrl(src); if (!u) return false; clip.src = u; }
    clip.playbackRate = rate; clip.defaultPlaybackRate = rate;
    try {
      if (!ready) await canPlay(clip);
      clip.currentTime = 0;
      await clip.play();
    } catch { return false; }
    show(clip); SFX.whoosh(clip.duration / (rate || 1) || 1.6);
    onPlay?.();
    await played(clip, rate);
    return true;
  }
  const endClip = () => { hide(clip); clip.pause(); };
  const flashOn = async (ms = 320) => { flash.classList.add('on'); await wait(ms); };
  const flashOff = () => flash.classList.remove('on');

  // ---------- panneau ----------
  function fillPanel({ eyebrow, title, status, specs, price, copy, items, actions }) {
    $('#pEyebrow').textContent = eyebrow; $('#pTitle').textContent = title;
    const ps = $('#pStatus'); ps.textContent = status?.text || ''; ps.className = 'p-status' + (status?.av ? ' av' : '');
    $('#pSpecs').innerHTML = specs.map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('');
    $('#pPrice').textContent = price; $('#pCopy').textContent = copy;
    const rooms = $('#pRooms'); rooms.innerHTML = '';
    for (const it of items) {
      const b = document.createElement('button');
      b.type = 'button'; b.innerHTML = it.label; if (it.cls) b.className = it.cls;
      b.addEventListener('click', it.go);
      if (it.dot) { b.addEventListener('pointerenter', () => it.dot.classList.add('hot')); b.addEventListener('pointerleave', () => it.dot.classList.remove('hot')); }
      rooms.appendChild(b);
    }
    const act = $('#pActions'); act.innerHTML = ''; const top = $('#pTop'); top.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement(a.href ? 'a' : 'button');
      b.className = 'btn ' + a.kind + (a.cls ? ' ' + a.cls : '');
      if (a.icon) b.innerHTML = a.icon + '<span></span>', b.lastChild.textContent = a.text; else b.textContent = a.text;
      if (a.href) { b.href = a.href; b.target = '_blank'; b.rel = 'noopener'; } else { b.type = 'button'; b.addEventListener('click', a.go); }
      (a.top ? top : act).appendChild(b);
    }
  }
  async function share() {
    const url = location.href, title = (state.view === 'door' ? $('#diTitle') : $('#pTitle')).textContent;
    const text = `SKY 180 · ${title}, Kinshasa`;
    if (navigator.share && coarse) { try { await navigator.share({ title: text, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      const t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch {} t.remove();
    }
    toast(ok ? 'Lien copié : collez-le dans WhatsApp ou un e-mail.' : `Lien à copier : ${url}`);
  }
  $('#pShare').addEventListener('click', share);
  const panelOn = () => { panel.classList.add('on'); panel.setAttribute('aria-hidden', 'false'); panel.scrollTop = 0; };
  const panelOff = () => { panel.classList.remove('on'); panel.setAttribute('aria-hidden', 'true'); };
  const dotsOn = (d) => [...d.dots.children].forEach((x, i) => setTimeout(() => x.classList.add('on'), 110 * i));
  const dotsOff = (d) => [...d.dots.children].forEach((x) => x.classList.remove('on'));
  // ---------- maquette d'étage qui tourne (24 vues rendues, une tous les 15°) ----------
  const floorDot = (k) => (SPIN ? SPIN.dots[spinI]?.[k] : null) || DOTS.floor[k];
  const spinSrc = (i) => (i === 0 ? 'assets/floor.jpg' : `assets/spin/${String(i).padStart(2, '0')}.jpg`);
  const spinImgs = [];
  // Images de la maquette qui tourne : les plus proches de la vue de départ d'abord, deux à la fois,
  // et seulement tant qu'on regarde l'étage : dès qu'on va vers une porte, la connexion est laissée à la porte et à l'appartement.
  let spinQ = null;
  function spinPreload() {
    if (!SPIN || spinQ) return;
    const q = [];
    for (let d = 1; d <= SPIN.n / 2; d++) { q.push(d); if (SPIN.n - d !== d) q.push(SPIN.n - d); }
    spinQ = q.filter((i) => !spinImgs[i]);
    const queue = spinQ;
    const next = () => {
      if (spinQ !== queue) return;
      if (state.view !== 'floor' && state.view !== 'zoom') { spinQ = null; return; }
      const i = queue.shift();
      if (i == null) { spinQ = null; return; }
      const im = new Image(); im.decoding = 'async'; spinImgs[i] = im;
      im.onload = im.onerror = next; im.src = spinSrc(i);
    };
    next(); next();
  }
  function spinShow(i) {
    if (!SPIN) return;
    spinI = ((i % SPIN.n) + SPIN.n) % SPIN.n;
    FL.img.src = spinSrc(spinI);
    for (const [k, el] of Object.entries(FL.dotEls || {})) {
      const p = floorDot(k); if (!p || !el) continue;
      el.style.left = (p[0] / 100) * IW + 'px'; el.style.top = (p[1] / 100) * IH + 'px';
    }
    if (state.view === 'floor') { const r = floorRest(); setT(FL.plane, r, reduce ? 0 : 420, 'cubic-bezier(.25,.8,.3,1)'); syncDots(FL, r); }
  }
  // tourne de n crans (15° chacun), image par image, sans à-coup
  function spinBy(n, ms = 55) {
    if (!SPIN || !n) return Promise.resolve();
    const dir = Math.sign(n); let left = Math.abs(n);
    clearInterval(spinBusy?.t);
    return new Promise((res) => {
      const t = setInterval(() => { spinShow(spinI + dir); if (--left <= 0) { clearInterval(t); spinBusy = null; res(); } }, ms);
      spinBusy = { t };
    });
  }
  // revient à la vue de départ (nécessaire avant les films qui partent de cette vue)
  function spinHome() {
    if (!SPIN || spinI === 0) return Promise.resolve();
    const n = spinI <= SPIN.n / 2 ? -spinI : SPIN.n - spinI;
    return spinBy(n, 40);
  }
  function makeDot(d, pos, label, go, cls) {
    const el = document.createElement('div');
    el.className = 'dot' + (cls ? ' ' + cls : '');
    el.style.left = (pos[0] / 100) * IW + 'px'; el.style.top = (pos[1] / 100) * IH + 'px';
    el.innerHTML = `<button type="button" aria-label="${label}"><i></i></button><span class="dl">${label}</span>`;
    el.querySelector('button').addEventListener('click', go);
    d.dots.appendChild(el);
    return el;
  }

  // ---------- étage ----------
  function buildFloorUI(n) {
    FL.dots.innerHTML = '';
    const items = Object.entries(APTS).map(([k, ch]) => {
      const T = TYPES[ch], off = false, av = isAvail(n, k);
      const label = `${aptNo(n, k)} · ${T.name} · ${av ? 'disponible' : 'réservé'}`;
      const dot = DOTS.floor[k] ? makeDot(FL, floorDot(k), label, () => { if (!spinDragged) atDoor(k); }, off ? 'off' : av ? '' : 'taken') : null;
      (FL.dotEls || (FL.dotEls = {}))[k] = dot;
      return { label: `Appartement ${aptNo(n, k)} <small>${T.name} · ${T.sf} m² · ${av ? 'disponible' : 'réservé'}</small>`, cls: off ? 'off' : av ? '' : 'taken', dot, go: () => atDoor(k) };
    });
    FL.dots.classList.remove('labels');
    const c = availCount(n);
    fillPanel({
      eyebrow: `Étage ${n} · SKY 180`, title: `Étage ${n}`,
      status: { text: c ? `${c} appartement${c > 1 ? 's' : ''} disponible${c > 1 ? 's' : ''}` : 'Étage complet', av: c > 0 },
      specs: [['8', 'Appartements'], ['1 – 3', 'Chambres'], ['89 – 194', 'm²']],
      price: 'Sur demande',
      copy: 'Huit appartements autour d’un hall central desservi par quatre ascenseurs. Choisissez un appartement pour l’ouvrir.',
      items,
      actions: [{ kind: 'ghost', text: 'Retour à la tour', go: back }, { kind: 'solid', text: 'Visite privée', href: waLink(`Bonjour, je souhaite visiter un appartement au ${n}e étage de SKY 180.`) }],
    });
    $('#cta').href = waLink(`Bonjour, je souhaite une visite privée de SKY 180 (étage ${n}).`);
    // images pour tourner la maquette : en avance seulement si le réseau est bon (sinon, au premier glissé du doigt)
    setTimeout(() => { if (!slowNet && (state.view === 'floor' || state.view === 'zoom')) spinPreload(); }, 1200);
  }

  // Ouverture façon rideau (effet Okavi 360) : la tour s'écarte au niveau de l'étage choisi,
  // la moitié haute monte, la moitié basse descend, et le rendu apparaît entre les deux.
  const EASE_OPEN = 'cubic-bezier(0.7, 0, 0.2, 1)';
  function towerHalves(f) {
    const r = f.el.getBoundingClientRect(), y = Math.round(r.top + r.height / 2);
    const lower = towerLayer.cloneNode(true);
    // le clone perd ses id : on recopie d'abord les styles calculés (fond large, position de la tour…)
    const so = [towerLayer, ...towerLayer.querySelectorAll('[id]')], sl = [lower, ...lower.querySelectorAll('[id]')];
    const PROPS = ['position', 'inset', 'left', 'top', 'width', 'height', 'transform', 'transform-origin', 'opacity', 'display',
      'object-fit', 'object-position', 'filter', 'z-index', 'visibility', 'mix-blend-mode', 'background', 'pointer-events'];
    so.forEach((o, i) => { const cs = getComputedStyle(o); PROPS.forEach((q) => sl[i].style.setProperty(q, cs.getPropertyValue(q))); });
    sl.forEach((e) => e.removeAttribute('id'));
    const src = $('#lights'), dst = lower.querySelector('canvas');
    if (src && dst) { dst.width = src.width; dst.height = src.height; dst.getContext('2d').drawImage(src, 0, 0); }
    lower.style.pointerEvents = 'none'; lower.setAttribute('aria-hidden', 'true');
    towerLayer.style.clipPath = `inset(0 0 ${innerHeight - y}px 0)`;
    lower.style.clipPath = `inset(${y}px 0 0 0)`;
    towerLayer.style.zIndex = lower.style.zIndex = 3;
    towerLayer.after(lower);
    return lower;
  }
  const resetTowerStyle = () => Object.assign(towerLayer.style, { transition: '', transform: '', opacity: '', clipPath: '', zIndex: '' });
  const shrunk = (t, k = 0.9) => ({ s: t.s * k, tx: t.tx + (IW * t.s * (1 - k)) / 2, ty: t.ty + (IH * t.s * (1 - k)) / 2 });
  async function openTower(f, L) {
    const D = reduce ? 0 : 1400, rest = dollRest();
    setT(L.plane, shrunk(rest, 0.86));
    L.layer.style.transition = 'none'; L.layer.style.opacity = 0; show(L.layer);
    const lower = towerHalves(f);
    lower.getBoundingClientRect();
    const gap = innerHeight * 0.62;
    for (const [el, dy] of [[towerLayer, -1], [lower, 1]]) {
      el.style.transition = `transform ${D}ms ${EASE_OPEN}, opacity ${D * 0.75}ms ease ${D * 0.25}ms`;
      el.style.transform = `translate3d(0, ${dy * gap}px, 0) scale(1.04)`; el.style.opacity = 0;
    }
    L.layer.style.transition = `opacity ${D * 0.7}ms ease ${D * 0.18}ms`; L.layer.style.opacity = 1;
    setT(L.plane, rest, D * 1.15, 'var(--ease-out)');
    SFX.whoosh?.();
    await wait(D + 60);
    lower.remove(); hide(towerLayer); resetTowerStyle(); L.layer.style.transition = '';
  }
  async function closeTower(f, L) {
    const D = reduce ? 0 : 1250;
    currentTower = towerRest(); setT(towerPlane, currentTower);
    show(towerLayer);
    const lower = towerHalves(f), gap = innerHeight * 0.62;
    for (const [el, dy] of [[towerLayer, -1], [lower, 1]]) {
      el.style.transition = 'none'; el.style.transform = `translate3d(0, ${dy * gap}px, 0) scale(1.04)`; el.style.opacity = 0;
    }
    lower.getBoundingClientRect();
    for (const el of [towerLayer, lower]) {
      el.style.transition = `transform ${D}ms ${EASE_OPEN}, opacity ${D * 0.7}ms ease`;
      el.style.transform = 'translate3d(0, 0, 0) scale(1)'; el.style.opacity = 1;
    }
    L.layer.style.transition = `opacity ${D * 0.6}ms ease`; L.layer.style.opacity = 0;
    setT(L.plane, shrunk(dollRest(), 0.86), D, 'var(--ease)');
    await wait(D + 60);
    lower.remove(); resetTowerStyle();
    hide(L.layer); L.layer.style.opacity = ''; L.layer.style.transition = '';
  }

  // Film qui apparaît en fondu par-dessus l'image (pas de flash blanc) : plus doux.
  // Prépare un film à l'avance (chargé, décodé, arrêté sur la 1re image) : il démarre ensuite sans à-coup.
  let armed = null;
  function armClip(src) {
    if (!src || reduce) return Promise.resolve(false);
    if (armed?.src === src) return armed.p;
    const p = (async () => {
      const url = await warm(src);
      if (armed?.src !== src) return false;   // arrivée après coup (suspendue entre-temps) : ne pas remplacer la vidéo en cours
      clip.src = url;
      await new Promise((res, rej) => { clip.oncanplaythrough = res; clip.onerror = rej; clip.preload = 'auto'; clip.load(); });
      clip.currentTime = 0;
      return true;
    })().catch(() => false);
    armed = { src, p: Promise.race([p, wait(2500).then(() => false)]) };
    return p;
  }
  async function playClipFade(src, rate = 1, fade = 450, onShown) {
    if (!src || reduce) return false;
    placeClip();
    const ready = armed?.src === src ? await armed.p : false;
    armed = null;
    if (!ready) { const u = await clipUrl(src); if (!u) return false; clip.src = u; }
    clip.playbackRate = rate; clip.defaultPlaybackRate = rate;
    try {
      if (!ready) await canPlay(clip);
      clip.currentTime = 0;
      clip.style.transition = 'none'; clip.style.opacity = 0; show(clip);
      await clip.play();
    } catch { clip.style.opacity = ''; return false; }
    clip.getBoundingClientRect();
    clip.style.transition = `opacity ${fade}ms ease`; clip.style.opacity = 1;
    SFX.whoosh(clip.duration / (rate || 1) || 1.6);
    wait(fade).then(() => onShown?.());
    await played(clip, rate);
    clip.style.transition = ''; clip.style.opacity = '';
    return true;
  }
  // De l'étage (rendu à l'écran) à la maquette d'un appartement : plongée douce vers son point.
  async function diveFloorToApt(k) {
    const base = floorRest(), p = floorDot(k) || [50, 50], kz = 2.4;
    const px = (p[0] / 100) * IW, py = (p[1] / 100) * IH;
    setT(FL.plane, { s: base.s * kz, tx: innerWidth / 2 - px * base.s * kz, ty: innerHeight / 2 - py * base.s * kz }, reduce ? 0 : 1000);
    const fr = fitRect(FULL, frameRect());
    setT(AP.plane, { s: fr.s * 0.82, tx: fr.tx + IW * fr.s * 0.09, ty: fr.ty + IH * fr.s * 0.09 });
    await wait(reduce ? 0 : 450);
    AP.layer.style.transition = 'opacity .6s ease'; AP.layer.style.opacity = 0; show(AP.layer);
    AP.layer.getBoundingClientRect(); AP.layer.style.opacity = 1;
    setT(AP.plane, fr, reduce ? 0 : 1100, 'var(--ease-out)');
    await wait(reduce ? 0 : 700);
    hide(FL.layer); AP.layer.style.transition = '';
  }

  // Clic sur un étage (effet Okavi 360) : l'étage s'allume, la caméra plonge dessus,
  // puis le film 3D fait s'envoler les étages du dessus et laisse le plateau de l'étage.
  const deepLoad = document.createElement('div'); deepLoad.className = 'deep-load'; deepLoad.setAttribute('aria-hidden', 'true');
  deepLoad.innerHTML = '<i></i>'; $('#app').appendChild(deepLoad);
  // 18/12 (Ridel : « tu traces un trait à la limite de l'étage choisi, c'est cet étage seul qui se zoome ») : voile sombre autour de l'étage + deux traits cuivre à ses limites
  let focusEl = null;
  const polysOf = (f) => [...f.el.querySelectorAll('polygon')].map((pl) => (pl.getAttribute('points') || '').trim().split(/\s+/).map((q) => q.split(',').map(Number)).filter((q) => q.length === 2 && !q.some(isNaN))).filter((P) => P.length >= 3);
  const bandPts = (f) => polysOf(f).flat();
  function floorFocusRect(f) {
    const P = bandPts(f); if (P.length < 3) return floorCrop(f.n, 430);
    const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const fr = frameRect(), w = (x1 - x0) * 1.9, h = w * fr.h / fr.w, cy = (y0 + y1) / 2;
    return { x: (x0 + x1) / 2 - w / 2, y: cy - h / 2, w, h };
  }
  function focusFloor(f) {
    clearFocus(); const P = bandPts(f); if (P.length < 3) return;
    const svg = bands.ownerSVGElement || bands.parentNode, ys = P.map((q) => q[1]), xs = P.map((q) => q[0]);
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'floor-focus'); g.style.pointerEvents = 'none';
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys), hole = `M${bx0} ${by0} H${bx1} V${by1} H${bx0} Z`;
    const sc = document.createElementNS(NS, 'path'); sc.setAttribute('d', 'M-6000 -6000 H6000 V6000 H-6000 Z ' + hole); sc.setAttribute('fill-rule', 'evenodd'); sc.setAttribute('fill', 'rgba(6,4,8,.86)'); g.append(sc);
    for (const y of [Math.min(...ys), Math.max(...ys)]) { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', -6000); l.setAttribute('x2', 6000); l.setAttribute('y1', y); l.setAttribute('y2', y); l.setAttribute('stroke', '#ffd8a8'); l.setAttribute('stroke-width', 2); l.setAttribute('vector-effect', 'non-scaling-stroke'); l.setAttribute('opacity', .9); g.append(l); }
    g.style.opacity = 0; g.style.transition = 'opacity .45s ease'; bands.appendChild(g); focusEl = g; requestAnimationFrame(() => { g.style.opacity = 1; });
  }
  function clearFocus() { if (focusEl) { focusEl.remove(); focusEl = null; } }
  async function enterFloor(f, k = null, direct = false) {
    if (state.busy) return;
    state.busy = true; state.floor = f.n;
    const ph = f.n === PH_FLOOR;
    setHover(null); setView('zoom');
    spinI = 0;
    const imgReady = loaded(FL.img, 'assets/floor.jpg');
    const aptReady = ph ? loaded(AP.img, aptImgOf(f.n)) : Promise.resolve();
    if (!direct) warm(CLIPS.floor?.rev);   // lien direct : pas de vidéo de l'étage à télécharger maintenant
    const clipReady = direct ? Promise.resolve(false) : armClip(CLIPS.floor?.src);
    const flDecoded = imgReady.then(() => decodeSafe(FL.img)).catch(() => {});
    if (direct && !ph) flDecoded.then(() => preload(aptImgOf(f.n))); else preload(aptImgOf(f.n)); // lien direct : l'étage passe d'abord
    if (direct) {
      // ouvert par un lien : l'étage apparaît directement en fondu (rond de chargement si le réseau traîne)
      hide(towerLayer); deepLoad.classList.add('on');
      await Promise.race([flDecoded, wait(20000)]);
      deepLoad.classList.remove('on'); measureNet('assets/floor.jpg', 340000);
    } else {
      // 1) les lumières de l'étage s'allument, et la caméra commence déjà à s'approcher
      f.el.classList.add('lit'); SFX.lightOn();
      if (k) f.el.querySelector(`[data-k="${k}"]`)?.classList.add('hot');
      // 18/12 (Ridel) : la tour reste telle quelle (pas de voile) ; seul le petit bandeau de l'étage s'allume et on zoome dessus
      await wait(reduce ? 0 : 420);
      // la caméra plonge sur l'étage choisi (pas sur l'immeuble entier) : l'étage allumé remplit l'écran
      // un seul mouvement continu (plongée + léger élan final) : pas de reprise ni d'arrêt au milieu
      const t = fitRect(floorFocusRect(f), frameRect());   // 18/12 : le cadre = l'étage cliqué seulement (largeur de l'étage), plus tout l'immeuble
      const zx = innerWidth / 2, zy = innerHeight / 2;
      const t2 = { s: t.s * 1.08, tx: zx - (zx - t.tx) * 1.08, ty: zy - (zy - t.ty) * 1.08 };
      setT(towerPlane, t2, reduce ? 0 : 2300, EASE_OPEN); currentTower = t;
      await wait(reduce ? 0 : 1000);   // 18/12 (Ridel) : petit zoom net sur le bandeau (pas plein écran, sinon pixélisé), puis on entre directement
      await flDecoded;
    }
    // la vidéo est préchargée dès l'ouverture du site ; si le réseau est lent, on ne l'attend pas (fondu direct)
    const clipOk = direct ? false : await Promise.race([clipReady, wait(150).then(() => false)]);
    if (ph) { state.apt = '01'; RLIST = roomsFor('P'); buildAptUI(); } else buildFloorUI(f.n);
    // 2) le film démarre en fondu pendant que la caméra finit sa course : les étages du dessus s'envolent
    const c = CLIPS.floor;
    let played = false;
    if (c && !reduce && clipOk) {
      played = await playClipFade(c.src, c.rate, 420, () => hide(towerLayer));
    }
    f.el.classList.remove('lit'); clearFocus();
    f.el.querySelectorAll('.hot').forEach((p) => p.classList.remove('hot'));
    if (played) {
      atFrame(FL); FL.layer.style.opacity = 1; show(FL.layer); endClip();
    } else {
      const base = fitRect(FULL, frameRect());
      setT(FL.plane, { s: base.s * 1.18, tx: base.tx - IW * base.s * 0.09, ty: base.ty - IH * base.s * 0.09 });
      FL.layer.style.transition = 'none'; FL.layer.style.opacity = 0; show(FL.layer);
      FL.layer.getBoundingClientRect();
      FL.layer.style.transition = 'opacity .7s ease'; FL.layer.style.opacity = 1;
      setT(FL.plane, base, reduce ? 0 : 1300, 'var(--ease-out)');
      await wait(reduce ? 0 : 900);
    }
    hide(towerLayer); towerLayer.style.opacity = '';
    if (ph) {
      // penthouse : on plonge directement du plateau vers la maquette du duplex
      await aptReady; await diveFloorToApt('01');
      const rest = dollRest(); setT(AP.plane, rest, reduce ? 0 : 900); syncDots(AP, rest); setT(FL.plane, floorRest());
      setView('apt'); panelOn(); dotsOn(AP);
      state.busy = false; return;
    }
    const rest = floorRest();
    setT(FL.plane, rest, reduce ? 0 : 900); syncDots(FL, rest);
    setView('floor'); if (!k) { panelOn(); dotsOn(FL); } // appartement déjà choisi : pas de fiche d'étage qui clignote
    state.busy = false;
    // choisi depuis le balcon : on continue directement vers l'appartement
    if (k) { await wait(reduce ? 0 : 650); atDoor(k); }
  }

  // ---------- appartement ----------
  function buildAptUI() {
    const n = state.floor, k = state.apt, T = TYPES[typeOf(n, k)], av = isAvail(n, k) || n === PH_FLOOR;
    AP.dots.innerHTML = '';
    const items = RLIST.map((r) => {
      const dot = aptDots()[r.id] ? makeDot(AP, aptDots()[r.id], r.name, () => enterRoom(r), (DOTS.pt || []).includes(r.id) ? 'pt' : '') : null;
      return { label: r.name, dot, go: () => enterRoom(r) };
    });
    AP.dots.classList.toggle('labels', !isPortrait());   // 18/12 (Ridel) : noms des pièces toujours affichés sur la maquette 3D (PC/tablette) ; sur téléphone ils se chevauchent, la liste des pièces sous la maquette les donne
    fillPanel({
      eyebrow: `Étage ${n} · SKY 180`, title: aptTitle(n, k),
      status: { text: av ? 'Disponible' : 'Déjà réservé · visite du modèle', av },
      specs: [[T.beds, 'Chambres'], [T.baths, 'Salles d’eau'], [T.sf, T.sf === 'Sur demande' ? 'Surface' : 'm²']],
      price: 'Sur demande', copy: n === PH_FLOOR ? COPY_PH : COPY, items,
      actions: [
        // le film drone en premier, sur chaque appartement (aussi en arrivant par la maquette ou par un lien direct)
        ...(filmClip()?.src ? [{ kind: 'ghost', cls: 'di-film', top: true, text: 'Mode vidéo · vol en drone', icon: FILM_ICON, go: openFilm }] : []),
        { kind: 'ghost', text: 'Retour à l’étage', go: back }, { kind: 'solid', text: 'Ouvrir la porte', go: openDoor }],
    });
    $('#cta').href = waLink(`Bonjour, je suis intéressé par : ${aptTitle(n, k)} (${T.name}) à SKY 180.`);
  }

  async function enterApt(k) {
    if (state.busy) return;
    const ch = APTS[k];
    state.busy = true; state.apt = k; RLIST = roomsFor(typeOf(state.floor, k)); try { filmBtn(); } catch {}
    const imgReady = loaded(AP.img, aptImgOf(state.floor));
    // pièces parcourues en marche 3D : leurs vues arrivent par la marche ; on ne précharge l'ancienne image que pour les autres
    RLIST.forEach((r) => { if (!slowNet) warm(CLIPS['r_' + r.id]?.src); if (!(window.SkyWalk && window.SkyWalk.has(r.id))) preload(imgFor(r, 0)); });
    if (!slowNet) { warm(CLIPS.apt?.rev); warm(CLIPS.door?.src); } loadPlate();
    panelOff(); dotsOff(FL);
    buildAptUI();
    const c = CLIPS.apt;
    let played = false;
    if (c && k === '04' && !reduce) {
      await spinHome();
      atFrame(FL, 600); await wait(600); await imgReady;
      // l'étage se désintègre morceau par morceau, l'appartement reste
      played = await playClip(c.src, c.rate);
    }
    if (played) {
      atFrame(AP); AP.layer.style.opacity = 1; show(AP.layer); hide(FL.layer); endClip();
    } else {
      await imgReady;
      const base = floorRest(), p = floorDot(k) || [50, 50], kz = 2.4;
      const px = (p[0] / 100) * IW, py = (p[1] / 100) * IH;
      setT(FL.plane, { s: base.s * kz, tx: innerWidth / 2 - px * base.s * kz, ty: innerHeight / 2 - py * base.s * kz }, reduce ? 0 : 1000);
      const fr = fitRect(FULL, frameRect());
      setT(AP.plane, { s: fr.s * 0.82, tx: fr.tx + IW * fr.s * 0.09, ty: fr.ty + IH * fr.s * 0.09 });
      await wait(reduce ? 0 : 500);
      AP.layer.style.transition = 'opacity .6s ease'; AP.layer.style.opacity = 0; show(AP.layer);
      AP.layer.getBoundingClientRect(); AP.layer.style.opacity = 1;
      setT(AP.plane, fr, reduce ? 0 : 1100, 'var(--ease-out)');
      await wait(reduce ? 0 : 700);
      hide(FL.layer);
    }
    const rest = dollRest();
    setT(AP.plane, rest, reduce ? 0 : 900); syncDots(AP, rest);
    setT(FL.plane, floorRest());
    setView('apt'); panelOn(); dotsOn(AP);
    state.busy = false;
  }

  // ---------- vue panoramique (360° simulé) ----------
  // La photo est enroulée sur un cylindre de ~150° : en glissant, l'image suit la courbe sous la souris.
  const pano = (() => {
    const el = $('#pano'), rig = $('#panoRig');
    const ARC = 2.25, N = SMALL ? 36 : 60;
    let src = '', ar = 1.2, R = 900, Hc = 700, yaw = 0, pitch = 0, z = 1, ty = 0, tp = 0, tz = 1;
    let drag = null, vel = 0, idle = 0, spots = [], onSpot = null, walking = false;
    const limits = () => {
      const vw = innerWidth, vh = innerHeight, d = R * z;
      return { y: Math.max(0, ARC / 2 - Math.atan(vw / 2 / d) - 0.015), p: Math.max(0, Math.atan(Hc / 2 / R) - Math.atan(vh / 2 / d) - 0.01) };
    };
        function build() {
      const vw = innerWidth, vh = innerHeight;
      R = Math.max(vw / 2 / Math.tan(0.62), vh * 1.04 * ar / ARC);
      Hc = R * ARC / ar;
      rig.innerHTML = '';
      const d = ARC / N, sw = 2 * R * Math.tan(d / 2) + 1.2;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < N; i++) {
        const s = document.createElement('div'); s.className = 'strip';
        const a = -ARC / 2 + d * (i + 0.5);
        s.style.cssText = `width:${sw}px;height:${Hc}px;margin:${-Hc / 2}px 0 0 ${-sw / 2}px;background-image:url("${src}");background-size:${R * ARC}px ${Hc}px;background-position:${-(i * d * R) + (sw - d * R) / 2}px 0;transform:rotateY(${-a}rad) translateZ(${-R}px)`;
        frag.appendChild(s);
      }
      // flèches au sol : posées à plat, devant soi, dans la direction de la pièce voisine
      const D = R * 0.62, fy = vh * (isPortrait() ? 0.075 : 0.135);
      const amax = Math.min(0.46, Math.atan(vw / 2 / R) * (isPortrait() ? 0.5 : 0.72), ARC / 2 - 0.42);
      for (const [id, x, label] of spots) {
        const h = document.createElement('div'); h.className = 'hs';
        const a = Math.max(-amax, Math.min(amax, (x / 100 - 0.5) * ARC));
        h.style.transform = `rotateY(${-a}rad) translateZ(${-D}px) translateY(${fy}px)`;
        h.innerHTML = `<button type="button" class="spot" aria-label="Aller vers : ${label}"><span class="steps" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="pt"><b></b></span><span class="lab">${label}</span></button>`;
        h.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); walk(a, id); });
        frag.appendChild(h);
      }
      rig.appendChild(frag);
      apply();
    }
    function apply() {
      const d = R * z;
      el.style.perspective = d + 'px';
      rig.style.transform = `translateZ(${d}px) rotateX(${pitch}rad) rotateY(${yaw}rad)`;
    }
    // on marche vers la flèche : la vue se tourne vers elle et avance, puis la pièce suivante s'ouvre
    async function walk(a, id) {
      if (walking) return;
      walking = true; idle = performance.now() + 4000;
      const L = limits();
      ty = Math.max(-L.y, Math.min(L.y, a)); tp = 0.06; tz = 1.75;
      await wait(reduce ? 0 : 620);
      walking = false;
      onSpot?.(id);
    }
    function open(url, hotspots, cb, img, opts = {}) {
      src = url; spots = hotspots; onSpot = cb; ar = img.naturalWidth / img.naturalHeight || 1.2;
      z = opts.z ?? (reduce ? 1 : 1.16); tz = 1; tp = 0; pitch = 0; idle = performance.now();
      build();
      const L = limits(); yaw = opts.yaw ?? (reduce ? 0 : -L.y * 0.5); ty = opts.yaw ?? L.y * 0.12; apply();
    }
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    function tick(now) {
      if (promoOpen) idle = now;
      else if (state.view === 'room' || state.view === 'enter-room') {
        const L = limits();
        if (!drag && !walking) {
          ty += vel; vel *= 0.92;
          if (now - idle > 4000) ty = L.y * 0.7 * Math.sin((now - idle - 4000) / 6000);
        }
        ty = clamp(ty, L.y); tp = clamp(tp, L.p);
        const k = walking ? 0.09 : drag ? 0.5 : 0.08;
        yaw += (ty - yaw) * k; pitch += (tp - pitch) * k; z += (tz - z) * (walking ? 0.07 : 0.06);
        apply();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hs')) return;
      drag = { x: e.clientX, y: e.clientY }; vel = 0; el.classList.add('drag'); el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      idle = performance.now();
      if (!drag) return;
      // 1 pour 1 : le point saisi reste sous le doigt, l'image glisse sur sa courbe
      const k = 1 / (R * z), dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
      ty -= dx; tp += dy; vel = -dx * 0.4;
      drag = { x: e.clientX, y: e.clientY };
    });
    const up = () => { drag = null; el.classList.remove('drag'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); idle = performance.now(); tz = Math.max(1, Math.min(1.8, tz * (1 - e.deltaY * 0.0012))); }, { passive: false });
    return { open, build: () => src && build(), nudge: () => { idle = performance.now(); } };
  })();

  // ---------- visionneuse 360° : vraie image équirectangulaire, on regarde partout (WebGL) ----------
  const sphere = (() => {
    const cv = $('#sphere');
    const gl = cv.getContext('webgl', { antialias: false, alpha: false }) || cv.getContext('experimental-webgl');
    if (!gl) return null;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    // iPhone : en revenant d'une autre appli, Safari peut effacer la 3D : gpu() recrée tout (sinon écran noir)
    let uAng, uFov, tex, lastImg = null;
    function gpu() {
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D tex;uniform vec2 ang;uniform vec2 fov;
      void main(){
        vec3 d=normalize(vec3(v.x*fov.x,v.y*fov.y,-1.));
        float cp=cos(ang.y),sp=sin(ang.y),cy=cos(ang.x),sy=sin(ang.x);
        d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
        d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
        float u=fract(atan(d.x,-d.z)/6.2831853+.5), w=.5-asin(clamp(d.y,-1.,1.))/3.1415927;
        gl_FragColor=texture2D(tex,vec2(u,w));
      }`));
    gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uAng = gl.getUniformLocation(pr, 'ang'); uFov = gl.getUniformLocation(pr, 'fov');
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    }
    gpu();
    const MAXT = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), SMALL ? 4096 : 8192);
    const D = Math.PI / 180;
    let yaw = 0, pitch = 0, fov = 72, ty = 0, tp = 0, tf = 72, vy = 0, vp = 0, drag = null, pinch = null, idle = 0, live = false;
    const pts = new Map();
    // Flèches posées au sol (sur le carrelage) : elles montrent le couloir, la chambre, la salle de bain…
    const lay = document.createElement('div'); lay.id = 'arrows'; cv.after(lay);
    let links = [], onGo = null, front = null;
    const PITCH_FLOOR = -21 * D;
    function proj(lon, lat) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const w = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)];
      const c = [w[0] * cy + w[2] * sy, w[1], -w[0] * sy + w[2] * cy];
      const e = [c[0], c[1] * cp + c[2] * sp, -c[1] * sp + c[2] * cp];
      if (e[2] > -0.08) return null;
      const t = Math.tan(fov * D / 2), W = cv.clientWidth, H = cv.clientHeight, a = W / H;
      return { x: (e[0] / -e[2] / (t * a) + 1) / 2 * W, y: (1 - e[1] / -e[2] / t) / 2 * H, z: -e[2] };
    }
    function setLinks(list, go) {
      links = list || []; onGo = go; lay.innerHTML = ''; front = null;
      for (const l of links) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'floor-arrow'; b.setAttribute('aria-label', 'Aller : ' + l.label);
        b.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 60 60"><path class="a1" d="M12 40 L30 22 L48 40"/><path class="a2" d="M12 54 L30 36 L48 54"/></svg></i><span>' + l.label + '</span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); onGo?.(l); });
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        l.el = b; lay.appendChild(b);
      }
      placeArrows();
    }
    function placeArrows() {
      let best = null, bestD = 40 * D;
      for (const l of links) {
        const lon = l.yaw * D, p = proj(lon, PITCH_FLOOR), q = proj(lon, PITCH_FLOOR + 5 * D);
        if (!p || !q) { l.el.style.visibility = 'hidden'; continue; }
        const k = 0.42, dx = q.x - p.x, dy = q.y - p.y;
        const th = Math.atan2(dx, -dy / k);
        const sc = Math.max(0.45, Math.min(1.5, (72 / fov) * 0.9 / p.z));
        l.el.style.visibility = '';
        l.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        l.el.firstChild.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)}) scaleY(${k}) rotate(${th.toFixed(4)}rad)`;
        let d = Math.abs(((lon - yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
        if (d < bestD) { bestD = d; best = l; }
      }
      if (best !== front) { front?.el.classList.remove('front'); front = best; front?.el.classList.add('front'); }
    }
    function upload(img) {
      lastImg = img;
      let src = img;
      if (img.naturalWidth > MAXT) { const c = document.createElement('canvas'); c.width = MAXT; c.height = MAXT / 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c; }
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    }
    function size() {
      const r = Math.min(devicePixelRatio || 1, SMALL ? 1.75 : 2), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
    }
    const baseFov = () => (isPortrait() ? 92 : 72);
    function draw() {
      const t = Math.tan(fov * D / 2), a = cv.width / cv.height;
      gl.uniform2f(uAng, yaw, pitch); gl.uniform2f(uFov, t * a, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (links.length) placeArrows();
    }
    function tick(now) {
      if (promoOpen) idle = now;
      else if (live && (state.view === 'room' || state.view === 'enter-room')) {
        if (!drag && !pinch) {
          ty += vy; tp += vp; vy *= 0.93; vp *= 0.9;
          if (now - idle > 3500) ty += 0.0009; // tourne doucement tout seul quand on ne touche plus
        }
        const lim = Math.max(0, (90 - fov / 2 - 2) * D); tp = Math.max(-lim, Math.min(lim, tp));
        const k = drag || pinch ? 0.45 : 0.1;
        yaw += (ty - yaw) * k; pitch += (tp - pitch) * k; fov += (tf - fov) * 0.08;
        draw();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
    cv.addEventListener('webglcontextrestored', () => { gpu(); if (lastImg) upload(lastImg); size(); if (live) draw(); });
    function open(img, opts = {}) {
      upload(img); size();
      const f0 = baseFov();
      yaw = ty = (opts.yaw ?? 0) * D; pitch = tp = 0; vy = vp = 0;
      fov = reduce ? f0 : f0 * 0.7; tf = f0; // petite entrée dans la pièce
      idle = performance.now(); live = true; draw();
    }
    const stop = () => { live = false; setLinks([]); };
    const perPx = () => (fov * D) / cv.clientHeight;
    cv.addEventListener('pointerdown', (e) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch {} idle = performance.now();
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), f: tf }; drag = null; }
      else { drag = { x: e.clientX, y: e.clientY }; vy = vp = 0; cv.classList.add('drag'); }
    });
    cv.addEventListener('pointermove', (e) => {
      idle = performance.now();
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; tf = Math.max(35, Math.min(100, pinch.f * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); return; }
      if (!drag) return;
      const k = perPx(), dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
      ty -= dx; tp += dy; vy = -dx * 0.35; vp = dy * 0.35;
      const lim = Math.max(0, (90 - fov / 2 - 2) * D); tp = Math.max(-lim, Math.min(lim, tp));
      yaw = ty; pitch = tp; draw(); // l'image suit le doigt tout de suite
      drag = { x: e.clientX, y: e.clientY };
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; cv.classList.remove('drag'); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); idle = performance.now(); tf = Math.max(35, Math.min(100, tf * (1 + e.deltaY * 0.001))); }, { passive: false });
    addEventListener('keydown', (e) => {
      if (!live) return;
      const s = 6 * D;
      if ((e.key === 'ArrowUp' || e.key === 'Enter') && front && !e.target.closest?.('button, a, input')) { e.preventDefault(); onGo?.(front); return; }
      if (e.key === 'ArrowLeft' || e.key === 'q' || e.key === 'a') ty -= s; else if (e.key === 'ArrowRight' || e.key === 'd') ty += s; else if (e.key === 'ArrowUp' || e.key === 'z' || e.key === 'w') tp += s; else if (e.key === 'ArrowDown' || e.key === 's') tp -= s; else return;
      idle = performance.now();
    });
    addEventListener('resize', () => { if (live) { size(); tf = baseFov(); } });
    // photo de l'image affichée (pour un fondu propre vers la pièce suivante) ; même tâche que le rendu, sinon vide
    const snap = (ctx, w, h) => { if (!live) return false; draw(); ctx.drawImage(cv, 0, 0, w, h); return true; };
    return { open, stop, setLinks, snap, get view() { return { yaw: +(yaw / D).toFixed(1), pitch: +(pitch / D).toFixed(1), fov: +fov.toFixed(1) }; } };
  })();
  window.__sky360 = sphere;

  // Marche façon Matterport (walk3d.js) : points de vue posés sur leur profondeur réelle.
  const walk = window.SkyWalk || null;
  if (walk) {
    $('#sphere').after(walk.canvas);
    walk.onArrive = (n) => {
      if (state.tour !== 'apt') return;
      const id = n.room === 'ch1' && state.room?.id === 'ch2' ? 'ch2' : n.room;
      const r = RLIST.find((x) => x.id === id);
      if (r && r !== state.room) { state.room = r; state.angle = 0; buildBar(r); }
      $('#rbRoom').textContent = r ? r.name : n.room === 'couloir' ? 'Couloir' : state.room?.name || '';
    };
  }
  const walkable = (r) => walk && state.tour === 'apt' && walk.has(r.id) && (state.angle || 0) % viewsOf(r).length === 0;

  // Images 360° des pièces (équirectangulaires 2:1). Une pièce sans image 360 garde sa photo.
  // r.pano : vue 360 rendue depuis la scène 3D (source/scene_demo/sky180_final.blend).
  const pano360Of = (r) => r.pano || null;

  const aptDots = () => (state.floor === PH_FLOOR ? DOTS.ph || DOTS.apt : DOTS.apt);
  const roomsOf = () => (state.tour === 'apt' ? RLIST : COMMONS);
  // vues d'une pièce : la 360 d'abord (si elle existe), puis les rendus du promoteur
  const viewsOf = (r) => [...(pano360Of(r) ? [pano360Of(r)] : []), ...r.img.map((k) => `assets/rooms/${k}.jpg`)];
  const imgFor = (r, a) => { const v = viewsOf(r); return v[a % v.length]; };

  // r.links = [{ to: 'ch1', yaw: 120 }] : yaw = angle (°) où se trouve le passage dans l'image 360 (lu avec __sky360.view)
  const linksOf = (r) => (r.links || r.go.map(([to, x]) => ({ to, yaw: (x - 50) * 3.6 })))
    .map((l) => { const x = roomsOf().find((y) => y.id === l.to); return x && { ...l, room: x, label: l.label || x.name }; }).filter(Boolean);
  function openPano(r, img, opts) {
    if (walkable(r)) {
      roomLayer.classList.add('is3d'); roomLayer.classList.remove('is360'); sphere?.stop(); pano.close?.();
      $('#rbHint').textContent = coarse ? 'Touchez le sol pour avancer · glissez pour regarder autour' : 'Cliquez au sol pour avancer · glissez pour regarder autour';
      return walk.open(r.id, opts?.walk || {});
    }
    roomLayer.classList.remove('is3d'); walk?.stop();
    $('#rbHint').textContent = 'Glissez pour regarder tout autour · le plan vous mène aux autres pièces';
    const is360 = sphere && img.naturalWidth >= img.naturalHeight * 1.9;
    roomLayer.classList.toggle('is360', !!is360);
    if (is360) { sphere.open(img, r.yaw0 !== undefined ? { ...opts, yaw: r.yaw0 } : opts); sphere.setLinks(linksOf(r), (l) => l.room !== state.room && switchRoom(l.room)); return; }
    sphere?.stop();
    // photo classique : plus de petits pas au sol, on change de pièce par le plan
    pano.open(img.src, [], null, img, opts);
  }
  const PROMO_GROUP = { a_salon: 'salon', a_repas: 'repas', a_cuisine: 'cuisine', a_entree: 'hall', a_ch1: 'chambres', a_ch2: 'chambres', a_sdbp: 'sdb', salon: 'salon', repas: 'repas', cuisine: 'cuisine', entree: 'hall', ch1: 'chambres', ch2: 'chambres', ch3: 'chambres', mezz: 'salon', sdb: 'sdb', hall: 'hall', accueil: 'hall', asc: 'hall', sport: 'sport', sauna: 'sdb' };
  // fin d'une entrée dans l'appartement : si le visiteur a déjà avancé pendant l'animation, on affiche la pièce
  // où il se trouve vraiment (jamais un nom de pièce qui ne correspond pas à l'image)
  function liveRoom(r) {
    if (!(walk?.live && state.tour === 'apt' && walk.node && walkable(r))) return r;
    const id = walk.node.room === 'ch1' && r.id === 'ch2' ? 'ch2' : walk.node.room;
    const x = RLIST.find((y) => y.id === id);
    if (x && x !== r) { state.room = x; state.angle = 0; return x; }
    return r;
  }
  function buildBar(r) {
    const n = state.floor;
    $('#rbFloor').textContent = state.tour === 'apt' ? `Étage ${n} · ${aptTitle(n, state.apt)}` : `SKY 180 · ${r.sub}`;
    $('#rbRoom').textContent = r.name;
    $('#rbBack').textContent = state.tour === 'apt' ? 'Retour à la maquette' : 'Retour à la tour';
    const chips = $('#rbChips'); chips.innerHTML = '';
    const nv = viewsOf(r).length;
    if (window.SkyPromo) {
      // toutes les photos du promoteur (rendus, tour, flyer, brochure), ouvertes sur celles de cette pièce
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'alt glass'; b.textContent = `Photos du promoteur (${window.SkyPromo.count})`;
      b.addEventListener('click', () => window.SkyPromo.open(PROMO_GROUP[r.id] || 'salon'));
      chips.appendChild(b);
    } else if (nv > 1) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'alt glass'; b.textContent = (state.angle % nv) === 0 && pano360Of(r) ? `Photos du promoteur (${nv - 1})` : `Autre vue ${(state.angle % nv) + 1}/${nv}`;
      b.addEventListener('click', () => switchRoom(r, state.angle + 1));
      chips.appendChild(b);
    }
    for (const x of roomsOf()) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'glass'; b.textContent = x.name;
      if (x === r) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => x !== state.room && switchRoom(x));
      chips.appendChild(b);
    }
    roomBar.classList.add('on'); roomBar.setAttribute('aria-hidden', 'false');
    buildMini(r);
  }
  // Mini-plan : la maquette en petit, la pièce actuelle pulse, les autres points mènent aux pièces.
  const mini = $('#miniPlan'), miniDots = $('#miniDots');
  function buildMini(r) {
    if (state.tour !== 'apt') { mini.classList.remove('on'); return; }
    miniDots.innerHTML = '';
    mini.querySelector('img').src = state.floor === PH_FLOOR ? 'assets/apt_ph_mini.jpg' : 'assets/apt_mini.jpg';
    for (const x of RLIST) {
      const p = aptDots()[x.id]; if (!p) continue;
      const b = document.createElement('button');
      b.type = 'button'; b.title = x.name; b.setAttribute('aria-label', x === r ? `${x.name} (vous êtes ici)` : `Aller : ${x.name}`);
      b.style.left = p[0] + '%'; b.style.top = p[1] + '%';
      b.innerHTML = '<i></i>';
      if (x === r) b.className = 'here'; else b.addEventListener('click', () => switchRoom(x));
      miniDots.appendChild(b);
    }
    mini.classList.add('on');
  }

  // Depuis la maquette : plongée 3D dans la pièce, puis la photo s'ouvre en vue panoramique.
  async function enterRoom(r) {
    if (state.busy) return;
    state.busy = true; state.room = r; state.angle = 0;
    const imgP = loadImg(imgFor(r, 0));
    warm(CLIPS['r_' + r.id]?.rev);
    panelOff(); dotsOff(AP);
    const c = CLIPS['r_' + r.id];
    let played = false;
    if (c && !reduce) { atFrame(AP, 600); await wait(600); played = await playClip(c.src, c.rate); }
    if (played) {
      await flashOn(260);
      openPano(r, await imgP); show(roomLayer); hide(AP.layer); endClip();
      setView('enter-room'); flashOff();
    } else {
      const base = dollRest(), p = DOTS.apt[r.id] || [50, 50], kz = 2.6;
      const px = (p[0] / 100) * IW, py = (p[1] / 100) * IH;
      setT(AP.plane, { s: base.s * kz, tx: innerWidth / 2 - px * base.s * kz, ty: innerHeight / 2 - py * base.s * kz }, reduce ? 0 : 1000);
      const img = await imgP;
      await wait(reduce ? 0 : 550);
      roomLayer.style.transition = 'opacity .6s ease'; roomLayer.style.opacity = 0;
      openPano(r, img); show(roomLayer); setView('enter-room');
      roomLayer.getBoundingClientRect(); roomLayer.style.opacity = 1;
      await wait(reduce ? 0 : 650);
      hide(AP.layer);
    }
    setT(AP.plane, dollRest());
    buildBar(r = liveRoom(r)); setView('room');
    state.busy = false;
  }

  // D'une pièce à l'autre (ou autre vue de la même pièce) : fondu au noir.
  async function switchRoom(r, angle = 0) {
    if (state.busy || !r) return;
    if (walk?.live && angle === 0 && state.tour === 'apt' && walk.has(r.id)) {
      state.room = r; state.angle = 0; syncCaps(); buildBar(r);
      walk.goRoom(r.id);
      return;
    }
    state.busy = true;
    const imgP = loadImg(imgFor(r, angle));
    // fondu naturel : on garde une photo de la vue actuelle, elle s'avance un peu en s'effaçant pendant que la
    // nouvelle pièce apparaît dessous (pas de voile sombre). Si la photo est impossible : ancien fondu.
    const cover = reduce ? null : snapRoom();
    roomBar.classList.remove('on');
    if (!cover) await flashOn(340);
    const img = await imgP;
    state.room = r; state.angle = angle; syncCaps();
    try { await Promise.race([Promise.resolve(openPano(r, img)), wait(6000)]); } catch {}
    if (cover) {
      cover.getBoundingClientRect();
      cover.style.transition = 'opacity .6s ease .05s, transform 1s cubic-bezier(.2,.7,.2,1)';
      cover.style.opacity = '0'; cover.style.transform = 'scale(1.12)';
      setTimeout(() => cover.remove(), 1100);
    } else flashOff();
    buildBar(r);
    state.busy = false;
  }
  function snapRoom() {
    const W = roomLayer.clientWidth, H = roomLayer.clientHeight;
    if (!W || !H) return null;
    if (roomLayer.classList.contains('is3d') || roomLayer.classList.contains('is360')) {
      const d = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas');
      c.width = Math.round(W * d); c.height = Math.round(H * d); c.className = 'room-snap';
      let ok = false;
      try { ok = roomLayer.classList.contains('is3d') ? !!walk?.snap?.(c.getContext('2d'), c.width, c.height) : !!sphere?.snap(c.getContext('2d'), c.width, c.height); } catch { ok = false; }
      if (!ok) return null;
      roomLayer.appendChild(c); return c;
    }
    const p = $('#pano'); if (!p) return null;
    const k = p.cloneNode(true); k.removeAttribute('id'); k.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    k.className = 'room-snap'; roomLayer.appendChild(k); return k;
  }

  // ---------- la porte : film 3D, numéro sur la plaque, son, puis le salon ----------
  const doorFilm = $('#doorFilm'), doorStage = $('#doorStage'), doorNum = $('#doorNum');
  let plateP = null;
  const loadPlate = () => plateP || (plateP = CLIPS.door?.plate ? fetch(CLIPS.door.plate).then((r) => r.json()).catch(() => null) : Promise.resolve(null));
  const soundBtn = $('#doorSound');
  SFX.onChange((on) => { soundBtn.textContent = on ? 'Son activé' : 'Son coupé'; soundBtn.setAttribute('aria-pressed', String(on)); });
  soundBtn.addEventListener('click', () => SFX.set(!SFX.on));
  const sndBtn = $('#sndBtn');
  SFX.onChange((on) => { sndBtn.setAttribute('aria-pressed', String(on)); sndBtn.setAttribute('aria-label', on ? 'Couper le son' : 'Activer le son'); });
  sndBtn.addEventListener('click', () => { SFX.set(!SFX.on); if (SFX.on) SFX.lightOn(); });
  function layoutDoor() {
    const vw = innerWidth, vh = innerHeight, s = isPortrait() ? Math.max(vw / 1280, vh * 0.74 / 720) : Math.max(vw / 1280, vh / 720);
    Object.assign(doorStage.style, { width: 1280 * s + 'px', height: 720 * s + 'px', left: (vw - 1280 * s) / 2 + 'px', top: (vh - 720 * s) / (isPortrait() ? 2.4 : 2) + 'px' });
  }
  // On arrive devant la porte (le film s'arrête face à elle) avec toutes les informations de l'appartement.
  // « Ouvrir la porte » : le vrai son de la porte, le film reprend, puis le salon en 360°.
  const DOOR_CUT = 1.98;           // juste avant que l'intérieur (ancien salon) apparaisse
  const DOOR_STOP = 1.33;          // le film est immobile devant la porte fermée
  const doorInfo = $('#doorInfo');
  let doorBusy = false, plateTrack = [], doorLoop = 0;
  function plateTick() {
    cancelAnimationFrame(doorLoop);
    const step = () => {
      if (!door.classList.contains('on')) return;
      const t = doorFilm.readyState >= 1 ? doorFilm.currentTime : DOOR_STOP, p = plateTrack[Math.min(plateTrack.length - 1, Math.round(t * 24))];
      if (p) {
        const w = doorStage.clientWidth;
        Object.assign(doorNum.style, { left: p[0] + '%', top: p[1] + '%', fontSize: (p[2] / 100) * w * 0.3 + 'px' });
        doorNum.classList.add('on');
      } else doorNum.classList.remove('on');
      doorLoop = requestAnimationFrame(step);
    };
    step();
  }
  async function loadDoorFilm() {
    const c = CLIPS.door; if (!c) throw new Error('pas de film');
    const [src, plate] = await Promise.all([warm(c.src), loadPlate()]);
    plateTrack = plate?.plate || [];
    if (doorFilm.dataset.src !== src) {
      doorFilm.src = src; doorFilm.dataset.src = src;
      try { await canPlay(doorFilm, 8000); } catch (e) { delete doorFilm.dataset.src; throw e; }
    }
  }
  function fillDoorInfo() {
    const n = state.floor, k = state.apt, T = TYPES[typeOf(n, k)], av = isAvail(n, k) || n === PH_FLOOR;
    $('#diEyebrow').textContent = `Étage ${n} · SKY 180`;
    $('#diTitle').textContent = aptTitle(n, k);
    const st = $('#diStatus'); st.textContent = av ? 'Disponible' : 'Déjà réservé · visite du modèle'; st.className = 'p-status' + (av ? ' av' : '');
    $('#diSpecs').innerHTML = [[T.beds, 'Chambres'], [T.baths, 'Salles d’eau'], [T.sf, 'm²']].map(([x, y]) => `<div><strong>${x}</strong><span>${y}</span></div>`).join('');
    $('#diRooms').textContent = RLIST.map((r) => r.name).join(' · ');
    $('#cta').href = waLink(`Bonjour, je suis intéressé par : ${aptTitle(n, k)} (${T.name}) à SKY 180.`);
  }
  const infoOn = () => { doorInfo.classList.add('on'); doorInfo.setAttribute('aria-hidden', 'false'); };
  const infoOff = () => { doorInfo.classList.remove('on'); doorInfo.setAttribute('aria-hidden', 'true'); };

  // ---------- mode vidéo : le film drone FPV, plein cadre, avec le son ----------
  const film = $('#film'), filmVid = $('#filmVid');
  let filmIdle = 0;
  // le film drone est propre à chaque appartement : le 104 a le sien (même scène 3D que la visite), le penthouse garde l'ancien
  const FILM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const filmClip = () => (RLIST.some((x) => x.id === 'a_entree') ? CLIPS.film104 : CLIPS.film);
  const filmBtn = () => { $('#diFilm').hidden = !filmClip()?.src; };
  filmBtn();
  const filmWake = () => { film.classList.remove('idle'); clearTimeout(filmIdle); filmIdle = setTimeout(() => film.classList.add('idle'), 2200); };
  // Comme sur les réseaux sociaux : on démarre tout de suite dans la qualité adaptée à la connexion, un rond de
  // chargement s'affiche si la vidéo attend le réseau, et si elle s'arrête plus d'un instant on passe tout seul à la
  // version plus légère, au même endroit du film (1080p → 720p → 480p). 23/12 (Ridel) : musique douce ; le film part avec
  // le son (on vient de toucher le bouton), et si le téléphone le refuse il démarre quand même, muet.
  const filmLoad = document.createElement('div'); filmLoad.className = 'film-load'; filmLoad.setAttribute('aria-hidden', 'true');
  filmLoad.innerHTML = '<i></i><span>Chargement du film…</span>'; film.appendChild(filmLoad);
  const filmSrcs = () => { const c = filmClip(); return [c.src, c.small || c.src, c.low || c.small || c.src, c.tiny || c.low || c.small || c.src]; };
  let filmTier = 0, filmFloor = 0, filmPlayed = false, filmStall = 0;
  function setFilmSrc(tier, at = 0) {
    const s = filmSrcs()[tier]; filmTier = tier;
    if (filmVid.dataset.src !== s) { filmVid.src = s; filmVid.dataset.src = s; }
    if (at > 0) { const go = () => { try { filmVid.currentTime = at; } catch {} }; filmVid.readyState >= 1 ? go() : filmVid.addEventListener('loadedmetadata', go, { once: true }); }
  }
  const filmSound = $('#filmSound'); let filmMute = false;
  const filmSon = () => { const on = !filmVid.muted; filmSound.textContent = on ? 'Son activé' : 'Son coupé'; filmSound.setAttribute('aria-pressed', on); };
  const filmPlay = () => filmVid.play().catch((e) => {
    if (e?.name !== 'NotAllowedError' || filmVid.muted) return;
    filmVid.muted = true; filmSon(); filmVid.play().catch(() => {});
  });
  filmSound.addEventListener('click', () => { filmMute = !filmVid.muted; filmVid.muted = filmMute; filmSon(); filmWake(); if (filmVid.paused) filmPlay(); });
  function openFilm() {
    const c = filmClip(); if (!c) return;
    // qualité de départ selon le débit connu (Chrome) ou l'écran (Safari/iPhone : débit inconnu) ; un téléphone n'a pas
    // besoin de plus que 480p, et si le film cale il descend encore d'un cran tout seul
    const dl = navigator.connection?.downlink, phone = Math.min(screen.width, screen.height) < 700;
    const want = slowNet || navigator.connection?.saveData ? 3 : dl ? (phone ? (dl >= 1.4 ? 2 : 3) : dl >= 10 ? 0 : dl >= 2.5 ? 1 : 2) : (phone ? 2 : 1);
    filmPlayed = false; clearTimeout(filmStall);
    const son = c === CLIPS.film104; filmVid.muted = !son || filmMute; filmVid.preload = 'auto';
    filmSound.hidden = $('#filmCredit').hidden = !son; filmSon();
    const tier = Math.max(want, filmFloor);
    if (c.poster) filmVid.poster = tier >= 3 ? c.poster.replace('.jpg', '_360.jpg') : c.poster;   // image d'attente au poids du film
    // réseau lent : le film prend tout le débit, la tour (pas encore utile) reprendra son téléchargement à la fermeture
    if (tier >= 2) pauseTower();
    pauseWarm('film');
    setFilmSrc(tier);
    try { filmVid.currentTime = 0; } catch {}
    film.classList.add('on', 'loading'); film.setAttribute('aria-hidden', 'false'); filmWake();
    filmPlay();
  }
  function closeFilm() {
    if (!film.classList.contains('on')) return false;
    filmVid.pause(); clearTimeout(filmIdle); clearTimeout(filmStall); film.classList.remove('on', 'idle', 'loading'); film.setAttribute('aria-hidden', 'true');
    // on arrête le téléchargement : le réseau reste libre pour la visite
    filmVid.removeAttribute('src'); filmVid.dataset.src = ''; filmVid.load();
    resumeTower(); resumeWarm('film');
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    return true;
  }
  filmVid.addEventListener('waiting', () => {
    if (!film.classList.contains('on')) return;
    film.classList.add('loading'); clearTimeout(filmStall);
    // au démarrage on laisse 3,5 s au réseau, ensuite 1,5 s d'arrêt suffisent pour passer à la version plus légère
    filmStall = setTimeout(() => {
      if (!film.classList.contains('loading') || filmTier >= 3 || !film.classList.contains('on')) return;
      filmFloor = filmTier + 1; setFilmSrc(filmFloor, filmVid.currentTime); filmPlay();
    }, filmPlayed ? 1500 : 3500);
  });
  filmVid.addEventListener('playing', () => { filmPlayed = true; clearTimeout(filmStall); film.classList.remove('loading'); });
  $('#diFilm').addEventListener('click', openFilm);
  $('#filmClose').addEventListener('click', closeFilm);
  filmVid.addEventListener('ended', closeFilm);
  filmVid.addEventListener('click', () => { filmWake(); filmVid.paused ? filmPlay() : filmVid.pause(); });
  film.addEventListener('pointermove', filmWake);
  // casque VR (Quest, Pico…) ou téléphone : plein écran, en paysage si possible
  $('#filmVR').addEventListener('click', async () => {
    try { await (film.requestFullscreen?.() || filmVid.webkitEnterFullscreen?.()); } catch {}
    try { await screen.orientation?.lock?.('landscape'); } catch {}
  });

  // Le vrai passage de la porte : un clip rendu dans la scène 3D qui s'arrête EXACTEMENT sur la vue de départ
  // de la marche (même point, même regard, même cadre) : la marche prend le relais sans saut.
  const doorIn = $('#doorIn');
  let doorInP = null, doorInSrc = null;
  // le 104 (presque tous les étages) a son propre clip de seuil ; l'ancien clip ne sert plus qu'au penthouse (démo)
  const doorInClip = () => (RLIST.some((x) => x.id === 'a_entree') ? CLIPS.doorin104 : CLIPS.doorin);
  function armDoorIn() {
    const src = doorInClip()?.src;
    if (!src || reduce || !walk) return Promise.resolve(false);
    if (doorInSrc !== src) { doorInP = null; doorInSrc = src; doorIn.dataset.src = ''; }
    walk.warm?.(RLIST.some((x) => x.id === 'a_entree') ? 'a_entree' : 'entree');   // la vue d'arrivée (et sa version fine) se télécharge pendant qu'on est devant la porte
    if (slowNet && !doorInP) return Promise.resolve(false); // connexion lente : pas de vidéo de seuil, on entre en fondu
    return doorInP || (doorInP = (async () => {
      const url = await warm(src);
      if (doorInSrc !== src) return false;   // on est passé entre-temps devant une porte qui a un autre clip
      if (doorIn.dataset.src !== url) {
        doorIn.src = url; doorIn.dataset.src = url;
        await new Promise((res, rej) => { doorIn.oncanplaythrough = res; doorIn.onerror = rej; doorIn.load(); });
      }
      return true;
    })().catch(() => { doorInP = null; return false; }));
  }
  // le clip est en 1920×1080, champ vertical 75°, affiché « cover » : champ réellement visible à l'écran
  const clipFov = () => { const vw = innerWidth, vh = innerHeight, s = Math.max(vw / 1920, vh / 1080); return (2 * Math.atan(Math.tan((37.5 * Math.PI) / 180) * (vh / (1080 * s))) * 180) / Math.PI; };

  async function atDoor(k) {
    if (state.busy) return;
    const ch = APTS[k];
    state.busy = true; state.apt = k; RLIST = roomsFor(typeOf(state.floor, k)); try { filmBtn(); } catch {}
    const num = aptNo(state.floor, k);
    if (!walk?.has(RLIST[0].id)) preload(imgFor(RLIST[0], 0));   // pièce en marche 3D : cette ancienne image ne sert pas
    SFX.load(DOOR_SND); SFX.load(CLICK_SND); armDoorIn();
    loaded(AP.img, aptImgOf(state.floor)).catch?.(() => {}); // la maquette doit être prête pour « Retour à la maquette »
    const fromFloor = state.view === 'floor' && floorDot(k) && !reduce;
    panelOff(); dotsOff(FL); fillDoorInfo();
    let zoomed = Promise.resolve();
    if (fromFloor) {
      // la caméra plonge sur l'appartement choisi dans le plateau, puis on arrive devant sa porte
      setView('zoom');
      const base = floorRest(), p = floorDot(k), kz = 3.2;
      const px = (p[0] / 100) * IW, py = (p[1] / 100) * IH;
      setT(FL.plane, { s: base.s * kz, tx: innerWidth / 2 - px * base.s * kz, ty: innerHeight / 2 - py * base.s * kz }, 1300, EASE_OPEN);
      zoomed = wait(1000);
    }
    doorNum.textContent = num; $('#doorCapNum').textContent = num;
    // connexion lente : on n'attend pas la vidéo de la porte plus d'un instant ; la porte s'affiche avec l'image fixe
    // (exactement l'image où la vidéo s'arrête), et la vidéo prend le relais sans bruit quand elle est arrivée
    let filmOk = false;
    loadPlate().then((p) => { if (p?.plate) plateTrack = p.plate; }); // le numéro sur la porte, sans attendre la vidéo
    const filmP = slowNet && doorFilm.dataset.src == null ? new Promise(() => {}) : loadDoorFilm().then(() => { filmOk = true; }, () => {});
    await Promise.race([filmP, wait(1200)]);
    await zoomed;
    layoutDoor();
    if (fromFloor) setTimeout(() => setT(FL.plane, floorRest()), 700);
    door.classList.add('on'); door.setAttribute('aria-hidden', 'false'); setView('door');
    plateTick();
    if (!reduce && filmOk && doorFilm.readyState >= 2) {
      doorFilm.currentTime = 0; $('#doorCaption').classList.add('on');
      try { await doorFilm.play(); } catch {}
      const tEnd = performance.now() + (DOOR_STOP + 3) * 1000;
      while (!doorFilm.paused && doorFilm.currentTime < DOOR_STOP - 0.02 && performance.now() < tEnd) await wait(16);
      doorFilm.pause();
      $('#doorCaption').classList.remove('on');
    } else {
      try { if (doorFilm.readyState >= 1) doorFilm.currentTime = DOOR_STOP; } catch {}
      filmP.then(() => { if (door.classList.contains('on') && doorFilm.paused) try { doorFilm.currentTime = DOOR_STOP; } catch {} });
    }
    infoOn();
    state.busy = false;
  }

  // Juste après la porte : l'entrée du 104 donne sur la salle à manger, la vue y bute sur les chaises. On fait donc
  // tout de suite quelques pas, comme un vrai visiteur, jusqu'à la salle à manger, face au séjour et à la baie
  // (le plan de la maison) — si le visiteur n'a pas déjà bougé.
  function stepInside() {
    return;   // 16/12 (Ridel) : on reste à la vraie entrée, regard sur le salon (plus de pas automatiques)
    if (reduce || !window.SkyWalk?.stepTo) return;
    setTimeout(() => { if (state.view === 'room' && SkyWalk.node?.id === 'a_entree') SkyWalk.stepTo('a_repas'); }, 450);
  }

  // Ouvre la porte : depuis la carte devant la porte, ou depuis la maquette (le film part alors du début).
  async function openDoor() {
    if (state.busy || doorBusy) return;
    state.busy = true; doorBusy = true;
    let r = (RLIST.find((x) => x.id === 'a_entree') || (walk && RLIST.find((x) => x.id === 'entree'))) || RLIST[0];
    const imgP = walk && walk.has(r.id) && state.tour === 'apt' ? Promise.resolve(null) : loadImg(imgFor(r, 0)); // la marche 3D charge sa propre vue
    infoOff(); panelOff(); dotsOff(AP);
    const inReady = armDoorIn();
    let finished = false, pushing = false, entering = false;
    const pushThrough = async () => {
      if (pushing || reduce) return; pushing = true;
      doorFilm.pause(); doorNum.classList.remove('on'); $('#doorCaption').classList.remove('on');
      Object.assign(doorFilm.style, { transformOrigin: '57% 48%', transition: 'transform 900ms cubic-bezier(0.55, 0, 0.25, 1), filter 900ms ease', transform: 'scale(2.4)', filter: 'brightness(2.6) saturate(0.8) blur(2px)' });
      await wait(520);
    };
    const finish = async () => {
      if (finished) return; finished = true;
      const img = await imgP;
      state.room = r; state.angle = 0;
      openPano(r, img, { yaw: 0, z: 1.0, walk: { yaw: r.doorYaw ?? 90 } }); show(roomLayer); hide(AP.layer); hide(FL.layer); setView('enter-room');
      door.classList.add('out');
      await wait(reduce ? 0 : 900);
      doorFilm.pause(); door.className = ''; door.setAttribute('aria-hidden', 'true');
      Object.assign(doorFilm.style, { transition: '', transform: '', filter: '', transformOrigin: '' });
      $('#doorCaption').classList.remove('on'); doorNum.classList.remove('on');
      buildBar(r = liveRoom(r)); setView('room');
      state.busy = false; doorBusy = false;
      stepInside();
    };
    // la porte s'ouvre : fondu vers le clip rendu (on franchit le seuil), qui se pose sur la vue de la marche
    const goIn = async () => {
      if (entering || pushing || finished) return;
      const ready = await Promise.race([inReady, wait(40).then(() => false)]);
      if (!ready) { pushThrough().then(finish); return; }
      entering = true;
      doorNum.classList.remove('on'); $('#doorCaption').classList.remove('on');
      doorIn.currentTime = 0; doorIn.style.transition = 'none'; doorIn.style.opacity = 0;
      try { await doorIn.play(); } catch { entering = false; pushThrough().then(finish); return; }
      Object.assign(doorFilm.style, { transformOrigin: '57% 48%', transition: 'transform 700ms cubic-bezier(0.45, 0, 0.55, 1)', transform: 'scale(1.18)' });
      requestAnimationFrame(() => { doorIn.style.transition = 'opacity 420ms ease'; doorIn.style.opacity = 1; });
      // la marche se prépare sous la porte, déjà au bon endroit et au bon cadre
      const img = await imgP;
      state.room = r; state.angle = 0;
      const walkP = Promise.resolve(openPano(r, img, { yaw: 0, z: 1.0, walk: { yaw: r.doorYaw ?? 90, fov: clipFov() } }));
      show(roomLayer); hide(AP.layer); hide(FL.layer); setView('enter-room');
      setTimeout(() => doorFilm.pause(), 450);
      const t1 = performance.now(), lim = ((doorIn.duration || 9) + 4) * 1000;
      await Promise.all([walkP.catch(() => {}), new Promise((res) => {
        const chk = () => {
          if (doorIn.ended || doorIn.currentTime >= (doorIn.duration || 9) - 0.04 || performance.now() - t1 > lim) return res();
          if (doorIn.paused) doorIn.play().catch(() => {});   // iPhone : relance au retour d'une autre appli
          requestAnimationFrame(chk);
        };
        chk();
      })]);
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      finished = true;
      door.style.transition = 'opacity 260ms linear'; door.classList.add('out');
      await wait(280);
      doorFilm.pause(); doorIn.pause(); door.className = ''; door.style.transition = ''; door.setAttribute('aria-hidden', 'true');
      doorIn.style.transition = 'none'; doorIn.style.opacity = 0;
      Object.assign(doorFilm.style, { transition: '', transform: '', filter: '', transformOrigin: '' });
      buildBar(r = liveRoom(r)); setView('room');
      state.busy = false; doorBusy = false;
      stepInside();
    };
    let ok = false;
    if (CLIPS.door && !reduce && !(slowNet && doorFilm.dataset.src == null)) {
      try {
        await Promise.race([loadDoorFilm(), wait(3000).then(() => { throw new Error('réseau lent'); })]);
        if (!door.classList.contains('on')) {
          doorNum.textContent = $('#doorCapNum').textContent = aptNo(state.floor, state.apt);
          layoutDoor(); door.classList.add('on'); door.setAttribute('aria-hidden', 'false');
          doorFilm.currentTime = 0; plateTick();
        }
        let rang = false;
        if (doorFilm.currentTime >= DOOR_STOP - 0.05) { SFX.door(); rang = true; }
        await doorFilm.play();
        ok = true;
        const t0w = performance.now();
        const watch = () => {
          if (finished || pushing || entering) return;
          const t = doorFilm.currentTime;
          if (!rang && t >= DOOR_STOP - 0.02) { rang = true; SFX.door(); }
          // la porte s'entrouvre : on coupe AVANT de voir l'intérieur du vieux film (ancien salon)
          // et on avance dans la lumière de l'entrebâillement jusqu'à la vraie scène.
          if (t >= DOOR_CUT - 0.22 || performance.now() - t0w > (DOOR_CUT + 6) * 1000) { goIn(); return; }
          if (doorFilm.paused && !doorFilm.ended) doorFilm.play().catch(() => {});   // iPhone : relance au retour d'une autre appli
          requestAnimationFrame(watch);
        };
        watch();
        doorFilm.onended = () => { if (!entering) finish(); };
        $('#doorSkip').onclick = () => { if (entering) { try { doorIn.currentTime = Math.max(0, (doorIn.duration || 0) - 0.05); } catch {} } else pushThrough().then(finish); };
      } catch { ok = false; }
    }
    if (!ok) { SFX.door(); await flashOn(400); flashOff(); finish(); }
  }

  // Devant la porte : revenir à l'étage, ou voir la maquette 3D de l'appartement.
  async function leaveDoor(to) {
    if (state.busy) return;
    infoOff(); door.classList.add('out');
    await wait(reduce ? 0 : 600);
    doorFilm.pause(); door.className = ''; door.setAttribute('aria-hidden', 'true'); doorNum.classList.remove('on');
    if (to === 'plan') { setView('floor'); return enterApt(state.apt); }
    setView('floor'); buildFloorUI(state.floor); panelOn(); dotsOn(FL);
  }
  $('#diOpen').addEventListener('click', () => openDoor());
  $('#diPlan').addEventListener('click', () => leaveDoor('plan'));
  $('#diBack').addEventListener('click', () => leaveDoor('floor'));
  $('#diShare').addEventListener('click', () => share());

  // Espaces communs : depuis la tour.
  async function openCommons(id) {
    if (state.busy) return;
    if (state.view !== 'tower' && state.view !== 'room') { await home(); return openCommons(id); }
    state.busy = true; setHover(null);
    const r = COMMONS.find((x) => x.id === id), imgP = loadImg(imgFor(r, 0));
    await flashOn(380);
    state.tour = 'com'; state.room = r; state.angle = 0;
    openPano(r, await imgP); show(roomLayer); hide(towerLayer); hide(FL.layer); hide(AP.layer);
    setView('room'); flashOff(); buildBar(r);
    state.busy = false;
  }

  // ---------- retour ----------
  async function back() {
    if (state.busy) return;
    if (state.view === 'door') return leaveDoor('floor');
    state.busy = true;
    if (state.view === 'room' && state.tour === 'com') {
      roomBar.classList.remove('on');
      await towerReady();
      await flashOn(380);
      hide(roomLayer); walk?.stop(); state.tour = 'apt';
      currentTower = towerRest(); setT(towerPlane, currentTower); show(towerLayer);
      setView('tower'); flashOff();
    } else if (state.view === 'room') {
      const r = state.room, c = CLIPS['r_' + r.id];
      roomBar.classList.remove('on');
      atFrame(AP); AP.layer.style.opacity = 1;
      let played = false;
      if (c?.rev && !reduce) {
        await flashOn(300);
        played = await playClip(c.rev, 1.3, () => { flashOff(); hide(roomLayer); walk?.stop(); });
        if (played) { show(AP.layer); endClip(); }
      }
      if (!played) {
        show(AP.layer); flashOff();
        roomLayer.style.transition = 'opacity .6s ease'; roomLayer.style.opacity = 0;
        await wait(600); hide(roomLayer); walk?.stop(); roomLayer.style.opacity = '';
      }
      const rest = dollRest(); setT(AP.plane, rest, reduce ? 0 : 900); syncDots(AP, rest);
      buildAptUI(); setView('apt'); panelOn(); dotsOn(AP);
    } else if (state.view === 'apt' && state.floor !== PH_FLOOR) {
      panelOff(); dotsOff(AP);
      const c = CLIPS.apt;
      let played = false;
      if (c?.rev && state.apt === '04' && !reduce) {
        atFrame(AP, 700); await wait(700);
        played = await playClip(c.rev, 1.4);
        if (played) { atFrame(FL); show(FL.layer); hide(AP.layer); endClip(); }
      }
      if (!played) {
        show(FL.layer); setT(FL.plane, floorRest());
        AP.layer.style.transition = 'opacity .6s ease'; AP.layer.style.opacity = 0;
        await wait(600); hide(AP.layer); AP.layer.style.opacity = '';
      }
      const rest = floorRest(); setT(FL.plane, rest, reduce ? 0 : 900); syncDots(FL, rest);
      buildFloorUI(state.floor); setView('floor'); panelOn(); dotsOn(FL);
    } else if (state.view === 'floor' || (state.view === 'apt' && state.floor === PH_FLOOR)) {
      const fromPH = state.view === 'apt';
      panelOff(); dotsOff(fromPH ? AP : FL);
      await towerReady();
      if (fromPH) {
        // penthouse : la maquette s'efface sur le plateau de l'étage
        show(FL.layer); atFrame(FL);
        AP.layer.style.transition = 'opacity .5s ease'; AP.layer.style.opacity = 0;
        await wait(reduce ? 0 : 500); hide(AP.layer); AP.layer.style.opacity = ''; AP.layer.style.transition = '';
      }
      const c = CLIPS.floor;
      currentTower = fitRect(floorCrop(state.floor), frameRect());
      setT(towerPlane, currentTower);
      let played = false;
      if (c?.rev && !reduce) {
        await spinHome();
        if (!fromPH) { atFrame(FL, 700); await wait(700); }
        played = await playClip(c.rev, 1.25, () => hide(FL.layer));
        if (played) {
          // le film se fond dans la tour (pas de flash)
          show(towerLayer); clip.style.transition = 'opacity .45s ease'; clip.style.opacity = 0;
          await wait(450); endClip(); clip.style.transition = ''; clip.style.opacity = '';
        }
      }
      if (!played) {
        show(towerLayer);
        FL.layer.style.transition = 'opacity .6s ease'; FL.layer.style.opacity = 0;
        await wait(600); hide(FL.layer); FL.layer.style.opacity = '';
      }
      currentTower = towerRest();
      setT(towerPlane, currentTower, reduce ? 0 : 1400, EASE_OPEN);
      await wait(reduce ? 0 : 1400);
      setView('tower');
      $('#cta').href = waLink('Bonjour, je souhaite une visite privée de SKY 180.');
    }
    state.busy = false;
  }

  // arrivé par un lien : la tour peut ne pas être encore téléchargée ; on l'attend (rond de chargement) avant de
  // l'afficher, pour ne jamais montrer un ciel vide
  async function towerReady() {
    const tw = $('#towerNight');
    if (tw.complete && tw.naturalWidth) return;
    loadTower(); resumeTower(); deepLoad.classList.add('on');
    if (!(tw.complete && tw.naturalWidth)) await Promise.race([new Promise((r) => { tw.addEventListener('load', r, { once: true }); tw.addEventListener('error', r, { once: true }); }), wait(25000)]);
    await decodeSafe(tw, 1200);   // décodage plafonné : ne jamais rester bloqué
    deepLoad.classList.remove('on');
  }
  async function home() {
    while (state.view !== 'tower') {
      if (state.busy) { await wait(120); continue; }
      await back();
    }
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    e.preventDefault();
    const k = a.dataset.action;
    if (!revealed) reveal(k === 'home');
    if (k === 'back') back();
    if (k === 'home') home();
    if (k === 'club') openCommons('sport');
    if (k === 'commons') openCommons('hall');
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !closeFilm()) back(); });

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast glass'; t.textContent = msg;
    app.appendChild(t); setTimeout(() => t.remove(), 3500);
  }

  // ---------- curseur ----------
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    const hot = e.target.closest('.dot button, .hs button, button, a, .band');
    cursor.classList.toggle('big', !!hot);
  });

  // ---------- mise en page et intro ----------
  let currentTower = towerRest();
  function relayout() {
    sizePlanes();
    if (state.view === 'tower') { currentTower = towerRest(); setT(towerPlane, currentTower); }
    else if (state.floor) { currentTower = fitRect(floorCrop(state.floor), frameRect()); setT(towerPlane, currentTower); }
    const rest = dollRest(), frest = floorRest();
    setT(FL.plane, frest); setT(AP.plane, rest); syncDots(FL, frest); syncDots(AP, rest);
    if (state.view === 'room' || state.view === 'enter-room') pano.build();
    if (door.classList.contains('on')) layoutDoor();
    if (state.hover) showTag(state.hover, state.hoverK);
  }
  addEventListener('resize', relayout);
  // Lien partagé (étage, appartement, lieu) : on va tout de suite à destination, sans attendre les grandes photos
  // de la tour ; elles se chargent juste après l'arrivée, pendant que le client regarde (voir index.html).
  const DEEP = !!window.SKY_DEEP;
  let towerAsked = !DEEP, arrive = null;
  const arrived = DEEP ? new Promise((r) => { arrive = r; }) : Promise.resolve();
  function loadTower() {
    if (towerAsked) return; towerAsked = true;
    // d'abord la tour seule (le réseau lui est réservé), puis le paysage et la tour « éteinte »
    const tw = $('#towerNight'), rest = () => {
      if (!tw.getAttribute('src')) { tw.addEventListener('load', rest, { once: true }); return; }   // suspendue pendant le film
      const w = $('#wideNight'); if (!w.getAttribute('src')) { w.fetchPriority = 'low'; w.src = w.dataset.src; }
      setOffImage(SIDES.a.off); arrive?.();
    };
    ['#towerNight', '#towerDay'].forEach((q) => { const i = $(q); if (!i.getAttribute('src')) { i.fetchPriority = 'high'; i.src = i.dataset.src; } });
    if (tw.complete && tw.naturalWidth) rest(); else { tw.addEventListener('load', rest, { once: true }); tw.addEventListener('error', rest, { once: true }); }
  }
  // images de la tour encore en route : on peut les suspendre (film en réseau lent) puis les reprendre
  let towerPaused = false;
  function pauseTower() {
    if (!towerAsked || state.view === 'tower') return;
    document.querySelectorAll('#towerLayer img[data-src]').forEach((i) => { if (i.getAttribute('src') && !i.complete) { i.removeAttribute('src'); towerPaused = true; } });
  }
  function resumeTower() {
    if (!towerPaused) return; towerPaused = false;
    document.querySelectorAll('#towerLayer img[data-src]').forEach((i) => { if (!i.getAttribute('src')) { i.fetchPriority = i.id === 'wideNight' ? 'low' : 'high'; i.src = i.dataset.src; } });
  }
  // 28/12 (retour à la tour, téléphone à peu de mémoire) : pendant le dézoom, la carte graphique tient en même temps
  // l'ancienne et la nouvelle taille de la tour ; si la place manque, Chrome Android laisse des carreaux vides et on voyait
  // le fond uni à travers. Même remède que pour les maquettes : la même vue est gardée dessous dans un canvas (jamais
  // découpé en carreaux). Il ne couvre que la zone où le paysage est opaque : invisible dès que les carreaux sont là.
  // Chrome sur téléphone seulement (deviceMemory n'existe pas dans Safari : rien ne change sur iPhone ni sur ordinateur).
  if (SMALL && navigator.deviceMemory) (() => {
    const cv = document.createElement('canvas'), W = 1200, H = 1714, imgs = [$('#towerNight'), $('#wideNight')];
    let fait = false;
    const peindre = async () => {
      if (fait || !imgs.every((i) => i.complete && i.naturalWidth)) return;
      fait = true;
      const [t, p] = await Promise.all(imgs.map((i) => (window.createImageBitmap ? createImageBitmap(i).catch(() => i) : i)));
      cv.width = W; cv.height = H; cv.className = 'tour-fond'; cv.setAttribute('aria-hidden', 'true');
      const c = cv.getContext('2d');
      const masque = (x, y, pts) => {
        const g = c.createLinearGradient(0, 0, x, y); pts.forEach(([k, a]) => g.addColorStop(k, `rgba(0,0,0,${a})`));
        c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, W, H);
      };
      // mêmes fondus et même calage que #towerSpin et #wideNight dans style.css
      c.drawImage(t, 0, 0, W, H);
      masque(W, 0, [[0.037, 0], [0.125, 0.5], [0.214, 1], [0.825, 1], [0.897, 0.5], [0.969, 0]]);
      masque(0, H, [[0, 0], [0.02, 1], [0.96, 1], [1, 0]]);
      c.globalCompositeOperation = 'destination-over';
      c.drawImage(p, -0.75502 * W, -0.00587 * H, 2.5354 * W, 1.0021 * H);
      masque(0, H, [[0.035, 0], [0.04, 1], [0.94, 1], [0.945, 0]]);
      t.close?.(); p.close?.();
      towerPlane.append(cv);
    };
    const plusTard = () => (window.requestIdleCallback ? requestIdleCallback(peindre, { timeout: 2000 }) : peindre());
    imgs.forEach((i) => i.addEventListener('load', plusTard)); plusTard();
  })();
  buildBands(); if (!DEEP) setOffImage(SIDES.a.off);
  relayout();
  $('#cta').href = waLink('Bonjour, je souhaite une visite privée de SKY 180.');

  // Accueil : la tour reste immobile comme une photo, avec seulement son nom et ses informations.
  // Au premier clic (ou toucher, ou touche du clavier), l'interface apparaît et la tour réagit :
  // les étages défilent, puis les appartements réservés s'éteignent un par un, avec le son.
  let revealed = false;
  function reveal(animate = true) {
    if (revealed) return;
    revealed = true; app.dataset.clean = '0';
    if (animate) intro(); else lightsOff(false);
  }
  async function intro() {
    if (reduce) { lightsOff(false); return; }
    SFX.dusk();
    await wait(500);
    floors.forEach((f, i) => setTimeout(() => {
      if (state.hover || state.view !== 'tower') return;
      f.el.classList.add('scan');
      setTimeout(() => f.el.classList.remove('scan'), 260);
    }, i * 60));
    await wait(FLOORS * 60 + 400);
    if (state.mode === 'night' && state.view === 'tower') lightsOff(true);
  }
  $('#cover').addEventListener('click', () => reveal());
  addEventListener('keydown', (e) => { if (!revealed && !e.metaKey && !e.ctrlKey) { e.stopImmediatePropagation(); reveal(); } }, true);
  addEventListener('wheel', () => reveal(), { passive: true, once: true });
  if (coarse) $('#cvGo').textContent = 'Touchez la tour pour choisir votre étage';
  // Ouverture directe par un lien partagé
  async function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    let m;
    if ((m = h.match(/^appart-(\d{1,2})(0[1-8])$/)) && +m[1] >= 1 && +m[1] <= FLOORS) { lightsOff(false); await enterFloor(floors[+m[1] - 1], m[2], true); return true; }
    if ((m = h.match(/^etage-(\d{1,2})$/)) && +m[1] >= 1 && +m[1] <= FLOORS) { lightsOff(false); await enterFloor(floors[+m[1] - 1], null, true); return true; }
    if ((m = h.match(/^lieu-(\w+)$/)) && COMMONS.some((r) => r.id === m[1])) { lightsOff(false); await openCommons(m[1]); return true; }
    return false;
  }
  const start = async () => {
    v0 = 'tower';
    if (location.hash.length > 1) {
      reveal(false);
      let ok = false;
      try { ok = await route(); } catch {}
      loadTower();
      if (ok) return;
    }
    loadTower(); syncHash();
  };
  const tw0 = $('#towerNight');
  if (DEEP) start(); else decodeSafe(tw0, 4000).then(start, start);
  addEventListener('load', () => setTimeout(() => {
    preload('assets/floor.jpg');
    // façade opposée : plus de bouton pour tourner la tour (à remettre avec les vraies photos) -> on ne la télécharge plus
    if (!SMALL) arrived.then(horsVisite).then(() => { // grand écran : on passe en pleine définition sans à-coup, pour des zooms nets
      const a = SIDES[state.side];
      loadImg(a.night).then(() => {
        hiRes = true;
        $('#towerDay').src = $('#towerNight').src = SIDES[state.side].night;
        // puis la même tour en 8K (5376 x 7680), même image, même cadrage : bascule invisible
        const T8 = 'assets/tower_dusk_8k.jpg';
        return horsVisite().then(() => loadImg(T8)).then((i) => {
          if (!i.naturalWidth) return;
          SIDES.a.night = T8;
          if (state.side === 'a') $('#towerDay').src = $('#towerNight').src = T8;
        });
      }).then(() => {
        // paysage autour de la tour en 8K (7680 px), même cadrage que l'image de base
        const W8 = 'assets/wide_dusk_8k.jpg';
        return horsVisite().then(() => loadImg(W8)).then((i) => { if (i.naturalWidth) $('#wideNight').src = W8; });
      });
    });
  }, 1500));
  if (coarse) $('#hintText').textContent = 'Touchez un étage ou un balcon';

  // ---------- verre liquide : une loupe glisse sur le choix actif ----------
  function lensify(group, sel) {
    if (!group) return;
    const lens = document.createElement('i');
    lens.className = 'lens'; lens.setAttribute('aria-hidden', 'true');
    group.prepend(lens);
    const place = (instant) => {
      const a = group.querySelector(sel);
      if (!a || !group.offsetWidth) { lens.style.opacity = 0; return; }
      if (instant) lens.style.transition = 'none';
      lens.style.opacity = 1;
      lens.style.width = a.offsetWidth + 12 + 'px';
      lens.style.transform = `translateX(${a.offsetLeft - 6}px)`;
      if (instant) { void lens.offsetWidth; lens.style.transition = ''; }
    };
    new MutationObserver(() => place(false)).observe(group, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed'] });
    addEventListener('resize', () => place(true));
    document.fonts?.ready.then(() => place(true));
    place(true);
  }
  lensify($('.caps'), '[aria-current="true"]');
  lensify($('.mode'), '[aria-pressed="true"]');
  lensify($('#filter'), '[aria-pressed="true"]');

  // Tourner la maquette de l'étage : glisser (souris ou doigt), flèches du clavier.
  let spinDragged = false;
  if (SPIN) {
    let drag = null;
    FL.layer.addEventListener('pointerdown', (e) => {
      if (state.view !== 'floor' || state.busy || e.button > 0) return;
      drag = { x: e.clientX, i: spinI, id: e.pointerId }; spinDragged = false; spinPreload();
    });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const step = Math.max(12, Math.min(26, innerWidth / 55)), dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) { spinDragged = true; FL.layer.classList.add('spinning'); }
      const i = drag.i - Math.round(dx / step);
      if (i !== spinI) spinShow(i);
    });
    const endDrag = () => { if (!drag) return; drag = null; FL.layer.classList.remove('spinning'); setTimeout(() => { spinDragged = false; }, 0); };
    addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
    addEventListener('keydown', (e) => {
      if (state.view !== 'floor' || state.busy) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); spinBy(1); } else if (e.key === 'ArrowRight') { e.preventDefault(); spinBy(-1); }
    });
  }

  // Préchargement discret dès que la tour est affichée : le premier clic sur un étage ou une porte
  // ne doit jamais attendre le réseau (sinon le zoom « cale »).
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  idle(() => {
    // d'abord l'image de l'étage (légère, indispensable) ; les vidéos ensuite, pour ne pas lui prendre le réseau
    const flReady = loadImg('assets/floor.jpg');
    if (!DEEP) armClip(CLIPS.floor?.src);
    Promise.race([flReady, wait(8000)]).then(() => {
      measureNet('assets/floor.jpg', 340000);
      // dans l'ordre de la visite : la porte (image fixe), puis l'entrée de l'appartement en 360, puis les vidéos
      loadImg('assets/door_stop.jpg').then(() => {
        // on ne télécharge que l'entrée de l'appartement réellement visé (le 104 sur presque tous les étages ; la démo seulement au penthouse)
        const m = location.hash.match(/^#appart-(\d{1,2})(0[1-8])$/);
        const list = m ? roomsFor(typeOf(+m[1], m[2])) : RLIST;
        walk?.warm?.(list.some((x) => x.id === 'a_entree') ? 'a_entree' : 'entree');
      });
      setTimeout(() => { if (!slowNet) { warm(CLIPS.floor?.rev); warm(CLIPS.door?.src); } loadPlate(); }, 1500);
      setTimeout(() => { if (!slowNet) warm(doorInClip()?.src); preload('assets/apt.jpg'); }, 4500);
    });
  }, { timeout: 2500 });
})();
