// Galerie « Photos du promoteur » : toutes les images (rendus, tour, flyer, brochure), classées par pièce.
// Légère sur téléphone : vignettes chargées au fil du défilement, grande image en version téléphone,
// pleine définition seulement quand on zoome (ou sur grand écran). Les voisines sont préparées à l'avance.
(() => {
  const DATA = window.SKY_PROMO;
  if (!DATA) return;
  const BASE = DATA.base;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = coarse || Math.min(screen.width, screen.height) < 820;
  const flat = [];
  DATA.groups.forEach((g) => g.items.forEach((it, i) => flat.push({ k: it[0], w: it[1], h: it[2], g, i })));
  const src = (k, full) => BASE + (full || !small ? '' : 'm/') + k + '.jpg';
  const thumb = (k) => BASE + 't/' + k + '.jpg';

  let root = null, top, grid, tabs, view, stage, img, cap, spin, err, closeBtn, backBtn, lastFocus = null;
  let cur = -1, opened = false, viewing = false, loading = false, failed = false;
  // historique : chaque ouverture porte la marque de CETTE page et de CETTE ouverture. Une entrée restée d'une
  // session précédente (onglet rechargé par le téléphone) ou d'une ouverture déjà fermée est ignorée.
  const SID = Math.random().toString(36).slice(2);
  let seq = 0, openSeq = 0, backPending = 0;
  const mine = () => { const st = history.state; return st && st.skyPromo && st.sid === SID && st.n === openSeq ? st.skyPromo : 0; };
  const goBack = (k) => { backPending = performance.now(); try { history.go(-k); } catch (e) { backPending = 0; } };
  try { if (history.state && history.state.skyPromo) history.replaceState(null, ''); } catch (e) {}
  let inerted = [];

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  let io = null;
  function build() {
    if ('IntersectionObserver' in window) io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; const im = e.target; io.unobserve(im); if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
    }), { root: null, rootMargin: '500px 0px 500px 0px' });
    root = el('div', 'promo'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Photos du promoteur'); root.setAttribute('aria-hidden', 'true');
    top = el('header', 'promo-top',
      '<div><small>SKY 180 · Modern Construction</small><h2>Photos du promoteur</h2></div>');
    closeBtn = el('button', 'promo-x glass', '<span aria-hidden="true">×</span>');
    closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Fermer la galerie');
    closeBtn.addEventListener('click', close);
    top.appendChild(closeBtn);
    tabs = el('nav', 'promo-tabs'); tabs.setAttribute('aria-label', 'Pièces');
    grid = el('div', 'promo-grid');
    DATA.groups.forEach((g) => {
      const t = el('button', 'glass', g.title + ' <b>' + g.items.length + '</b>'); t.type = 'button'; t.dataset.g = g.id;
      t.addEventListener('click', () => goGroup(g.id, true));
      tabs.appendChild(t);
      const sec = el('section', 'promo-sec' + (g.id === 'brochure' ? ' is-doc' : '')); sec.id = 'promo-' + g.id;
      const h = el('h3', null, g.title + ' <span>' + g.items.length + ' image' + (g.items.length > 1 ? 's' : '') + '</span>');
      sec.appendChild(h);
      if (g.id === 'brochure' && DATA.pdf) {
        const a = el('a', 'promo-pdf glass', 'Télécharger la brochure <small>PDF · 9 Mo</small>');
        a.href = DATA.pdf; a.setAttribute('download', 'SKY 180 - brochure.pdf'); sec.appendChild(a);
      }
      const ul = el('div', 'promo-tiles');
      g.items.forEach((it) => {
        const n = flat.findIndex((f) => f.k === it[0]);
        const b = el('button', 'promo-tile'); b.type = 'button';
        b.setAttribute('aria-label', g.title + ', image ' + (flat[n].i + 1) + ' sur ' + g.items.length);
        const im = el('img'); im.alt = ''; im.decoding = 'async'; im.width = it[1]; im.height = it[2];
        // vignettes chargées seulement à l'approche de l'écran (le « lazy » du navigateur anticipe trop loin en réseau lent
        // et retarderait la grande image qu'on vient de toucher)
        if (io) { im.dataset.src = thumb(it[0]); io.observe(im); } else { im.loading = 'lazy'; im.src = thumb(it[0]); }
        b.appendChild(im); b.addEventListener('click', () => show(n));
        ul.appendChild(b);
      });
      sec.appendChild(ul); grid.appendChild(sec);
    });
    root.append(top, tabs, grid);
    grid.addEventListener('scroll', () => { if (!spyT) spyT = requestAnimationFrame(() => { spyT = 0; spy(); }); }, { passive: true });

    // visionneuse
    view = el('div', 'promo-view'); view.setAttribute('aria-hidden', 'true');
    stage = el('div', 'promo-stage');
    img = el('img'); img.alt = ''; img.decoding = 'async'; img.draggable = false;
    spin = el('i', 'promo-spin');
    err = el('button', 'promo-err glass', 'Image non chargée · <b>Réessayer</b>'); err.type = 'button';
    err.addEventListener('click', (e) => { e.stopPropagation(); load(cur, 0); });
    err.addEventListener('pointerdown', (e) => e.stopPropagation());
    stage.append(img, spin, err);
    const prev = el('button', 'promo-nav prev glass', '<span aria-hidden="true">‹</span>'); prev.type = 'button'; prev.setAttribute('aria-label', 'Image précédente');
    const next = el('button', 'promo-nav next glass', '<span aria-hidden="true">›</span>'); next.type = 'button'; next.setAttribute('aria-label', 'Image suivante');
    const back = el('button', 'promo-x glass', '<span aria-hidden="true">×</span>'); back.type = 'button'; back.setAttribute('aria-label', 'Revenir aux vignettes');
    backBtn = back;
    prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1)); back.addEventListener('click', closeView);
    cap = el('div', 'promo-cap');
    const hint = el('div', 'promo-hint', coarse ? 'Glissez l’image (depuis le milieu) pour changer · touchez deux fois ou pincez pour zoomer' : 'Flèches pour changer d’image · double-clic pour zoomer');
    view.append(stage, prev, next, back, cap, hint);
    root.appendChild(view);
    gestures();
    document.body.appendChild(root);
  }

  // ---------- zoom et glisser ----------
  let s = 1, tx = 0, ty = 0;
  const apply = (anim) => {
    img.style.transition = anim ? 'transform 260ms cubic-bezier(.25,.8,.3,1)' : 'none';
    img.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    root.classList.toggle('zoomed', s > 1.01);
  };
  const clampPan = () => {
    const r = stage.getBoundingClientRect(), iw = img.offsetWidth, ih = img.offsetHeight;
    const mx = Math.max(0, (iw * s - r.width) / 2), my = Math.max(0, (ih * s - r.height) / 2);
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  };
  function zoomAt(cx, cy, ns, anim) {
    if (loading || failed) return;
    const r = stage.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    ns = Math.max(1, Math.min(4, ns));
    tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s); s = ns;
    if (s <= 1.01) { s = 1; tx = ty = 0; } else { clampPan(); full(); }
    apply(anim);
  }
  const resetZoom = () => { s = 1; tx = ty = 0; apply(false); };
  // en zoomant, on passe à la pleine définition de la même image
  let fullK = null;
  function full() {
    const f = flat[cur]; if (!f || img.dataset.full === f.k || fullK === f.k) return;
    if (!small) { img.dataset.full = f.k; return; }
    fullK = f.k; const my = token;
    const hi = new Image(); hi.decoding = 'async'; hi.fetchPriority = 'high'; hi.src = src(f.k, true);
    const slow = setTimeout(() => { if (my === token && fullK === f.k) spin.classList.add('on'); }, 220);
    const done = () => { clearTimeout(slow); if (fullK === f.k) fullK = null; if (my === token) spin.classList.remove('on'); };
    (hi.decode ? Promise.race([hi.decode(), new Promise((r) => setTimeout(r, 4000))]) : new Promise((r, j) => { hi.onload = r; hi.onerror = j; })).then(() => {
      done(); if (my === token && flat[cur] === f) { img.src = hi.src; img.dataset.full = f.k; }
    }, done);
  }

  function gestures() {
    const pts = new Map(); let pinch = null, drag = null, lastTap = 0;
    stage.addEventListener('pointerdown', (e) => {
      stage.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; drag = null;
        if (img.style.opacity !== '' && img.style.opacity !== '1') { img.style.opacity = ''; apply(false); }   // un glisser commencé : on l'annule
      } else if (pts.size === 1) {
        drag = { x: e.clientX, y: e.clientY, tx, ty, t: performance.now(), moved: false };
      }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        zoomAt(pinch.cx, pinch.cy, pinch.s * (d / pinch.d), false);
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (s > 1.01) { tx = drag.tx + dx; ty = drag.ty + dy; clampPan(); apply(false); }
      else { img.style.transition = 'none'; img.style.transform = `translate3d(${dx}px, 0, 0)`; img.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / 600)); }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pinch) {
        if (pts.size < 2) {
          pinch = null; if (s <= 1.05) { s = 1; tx = ty = 0; apply(true); }
          // le doigt resté posé continue de déplacer l'image (comme une galerie de téléphone)
          const left = [...pts.values()][0];
          if (left) drag = { x: left.x, y: left.y, tx, ty, t: performance.now(), moved: true };
        }
        return;
      }
      const d = drag; drag = null;
      if (!d) return;
      const dx = e.clientX - d.x, dt = performance.now() - d.t;
      if (s <= 1.01 && d.moved) {
        if (Math.abs(dx) > 60 || (Math.abs(dx) > 25 && dt < 250)) { step(dx < 0 ? 1 : -1, dx); return; }
        img.style.transition = 'transform 220ms ease, opacity 220ms ease'; img.style.transform = ''; img.style.opacity = '';
        return;
      }
      if (!d.moved) {
        if (s <= 1.01 && (img.style.transform || img.style.opacity)) { img.style.transition = 'transform 120ms ease, opacity 120ms ease'; img.style.transform = ''; img.style.opacity = ''; }
        const now = performance.now();
        if (now - lastTap < 320) { lastTap = 0; zoomAt(e.clientX, e.clientY, s > 1.01 ? 1 : 2.5, true); }
        else lastTap = now;
      }
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', (e) => { if (!viewing || loading) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, s * (1 - e.deltaY * 0.002), false); }, { passive: false });
  }

  // ---------- affichage ----------
  // voisines préparées UNE PAR UNE (la suivante d'abord) : en réseau lent, la prochaine image arrive plus vite
  const warm = new Map(); let preQ = [], preBusy = false;
  function pre(n) {
    const f = flat[(n + flat.length) % flat.length]; if (f && !warm.has(f.k) && !preQ.includes(f)) preQ.push(f);
    if (!preBusy) preNext();
  }
  function preNext() {
    const f = preQ.shift(); if (!f) { preBusy = false; return; }
    if (warm.has(f.k) || !viewing) { preNext(); return; }
    preBusy = true;
    const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low'; warm.set(f.k, im);
    if (warm.size > 8) warm.delete(warm.keys().next().value);
    im.onload = im.onerror = () => preNext(); im.src = src(f.k);
  }
  let token = 0;
  async function load(n, dir) {
    const f = flat[n], my = ++token;
    cap.innerHTML = `<b>${f.g.title}</b> ${f.i + 1} / ${f.g.items.length}`;
    resetZoom(); delete img.dataset.full; fullK = null;
    loading = true; failed = false; err.classList.remove('on'); preQ = [];
    const next = new Image(); next.decoding = 'async'; next.fetchPriority = 'high'; next.src = src(f.k);
    const slow = setTimeout(() => { if (my === token) spin.classList.add('on'); }, 220);
    // l'image actuelle s'efface dans le sens du geste pendant que la suivante se prépare ;
    // en ouvrant depuis les vignettes, l'ancienne image n'apparaît jamais (elle est cachée tout de suite)
    if (dir) { img.style.transition = 'transform 160ms ease-in, opacity 160ms ease-in'; img.style.transform = `translate3d(${dir < 0 ? 60 : -60}px,0,0)`; img.style.opacity = '0'; }
    else { img.style.transition = 'none'; img.style.opacity = '0'; }
    let ok = true;
    try { await (next.decode ? Promise.race([next.decode(), new Promise((r) => setTimeout(r, 2500))]) : new Promise((r, j) => { next.onload = r; next.onerror = j; })); } catch (e) { ok = next.complete && next.naturalWidth > 0; }
    clearTimeout(slow);
    if (my !== token) return;
    spin.classList.remove('on'); loading = false;
    if (!ok) { failed = true; img.style.opacity = '0'; err.classList.add('on'); return; }
    // les proportions de la NOUVELLE image ne s'appliquent qu'avec elle (l'ancienne n'est jamais déformée)
    s = 1; tx = ty = 0; root.classList.remove('zoomed');
    img.style.transition = 'none'; img.style.aspectRatio = f.w + ' / ' + f.h; img.src = next.src;
    img.style.transform = dir ? `translate3d(${dir < 0 ? -60 : 60}px,0,0)` : 'scale(0.98)'; img.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (my !== token) return;
      img.style.transition = 'transform 260ms cubic-bezier(.2,.8,.3,1), opacity 220ms ease'; img.style.transform = ''; img.style.opacity = '1';
    }));
    preQ = []; pre(n + 1); pre(n - 1); pre(n + 2);
  }
  function show(n) {
    if (!opened) return;   // toucher pendant le fondu de fermeture : ignoré
    if (!viewing) { try { history.pushState({ skyPromo: 2, sid: SID, n: openSeq }, ''); } catch (e) {} }
    cur = n; viewing = true;
    view.classList.add('on'); view.setAttribute('aria-hidden', 'false'); root.classList.add('viewing');
    top.inert = tabs.inert = grid.inert = true;   // le clavier reste dans la visionneuse
    requestAnimationFrame(() => { if (viewing) backBtn.focus({ preventScroll: true }); });
    load(n, 0);
  }
  function step(d, dx) {
    if (!viewing) return;
    cur = (cur + d + flat.length) % flat.length;
    load(cur, dx != null ? -Math.sign(dx) || d : d);
  }
  // fermer l'image = revenir en arrière (le bouton retour du téléphone revient aux vignettes, pas hors de la galerie)
  function closeView() {
    if (!viewing) return;
    const st = mine(); hideView();
    if (st === 2) goBack(1);
  }
  function hideView() {
    if (!viewing) return;
    viewing = false; token++; loading = failed = false; fullK = null; preQ = [];
    view.classList.remove('on'); view.setAttribute('aria-hidden', 'true'); root.classList.remove('viewing', 'zoomed');
    spin.classList.remove('on'); err.classList.remove('on');
    top.inert = tabs.inert = grid.inert = false;
    // libère la mémoire de la grande image (jusqu'à 40 Mo décodés) avant que la visite reprenne
    img.style.opacity = '0'; img.removeAttribute('src'); delete img.dataset.full; s = 1; tx = ty = 0; img.style.transform = '';
    const tile = grid.querySelectorAll('.promo-tile')[cur]; if (tile) { tile.scrollIntoView({ block: 'nearest' }); tile.focus({ preventScroll: true }); }
  }

  let spyT = 0;
  function spy() {
    const y = grid.scrollTop + grid.clientHeight * 0.25; let id = DATA.groups[0].id;
    for (const g of DATA.groups) { const sec = root.querySelector('#promo-' + g.id); if (sec && sec.offsetTop - grid.offsetTop <= y) id = g.id; }
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', b.dataset.g === id ? 'true' : 'false'));
    const t = tabs.querySelector(`[data-g="${id}"]`); if (t && (t.offsetLeft < tabs.scrollLeft || t.offsetLeft + t.offsetWidth > tabs.scrollLeft + tabs.clientWidth)) tabs.scrollTo({ left: t.offsetLeft - 16, behavior: 'smooth' });
  }
  function goGroup(id, smooth) {
    const sec = root.querySelector('#promo-' + id); if (!sec) return;
    grid.scrollTo({ top: sec.offsetTop - grid.offsetTop - 4, behavior: smooth ? 'smooth' : 'auto' });
    tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', b.dataset.g === id ? 'true' : 'false'));
    const t = tabs.querySelector(`[data-g="${id}"]`); if (t) t.scrollIntoView({ inline: 'center', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }

  function open(groupId) {
    if (!root) build();
    if (opened) return;
    if (backPending && performance.now() - backPending < 700) return;   // un retour en arrière est encore en cours
    opened = true; lastFocus = document.activeElement;
    root.classList.add('on'); root.setAttribute('aria-hidden', 'false');
    // le reste du site est inaccessible au clavier tant que la galerie est ouverte
    inerted = [...document.body.children].filter((c) => c !== root && !c.inert && c.tagName !== 'SCRIPT');
    inerted.forEach((c) => { c.inert = true; });
    requestAnimationFrame(() => goGroup(groupId || DATA.groups[0].id, false));
    openSeq = ++seq;
    try { history.pushState({ skyPromo: 1, sid: SID, n: openSeq }, ''); } catch (e) {}
    closeBtn.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('skypromo', { detail: { open: true } }));
  }
  function hide() {
    if (!opened) return;
    if (viewing) hideView();
    opened = false;
    root.classList.remove('on'); root.setAttribute('aria-hidden', 'true');
    inerted.forEach((c) => { c.inert = false; }); inerted = [];
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('skypromo', { detail: { open: false } }));
  }
  // fermer = revenir en arrière dans l'historique (le bouton retour du téléphone ferme aussi la galerie)
  // (on ferme tout de suite à l'écran ; un deuxième appui rapide ne recule donc jamais plus loin dans l'historique)
  function close() {
    if (!opened) return;
    // juste après avoir fermé une image : le deuxième appui d'un double toucher (le × de la galerie est sous celui de l'image) est ignoré
    if (backPending && performance.now() - backPending < 450) return;
    const st = mine(); hide();
    if (st) goBack(st);
  }
  addEventListener('popstate', () => {
    backPending = 0;
    const st = mine();
    if (viewing && st !== 2) hideView();
    if (opened && !st) hide();
  });

  addEventListener('keydown', (e) => {
    if (!opened) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); if (viewing) closeView(); else close(); }
    else if (viewing && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (viewing && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  }, true);

  window.SkyPromo = { open, close, get count() { return flat.length; }, get isOpen() { return opened; } };
})();
