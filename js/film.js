/* Le film de Monsieur Hercule : s'ouvre depuis le bouton touché, avec le son. Rien ne se charge avant.
   Vertical sur un écran debout, large sinon. Sous-titres : ouverts d'office hors du français. */
(function () {
  const T = {
    fr: { titre: 'Le film de Monsieur Hercule', fermer: 'Fermer le film', lire: 'Lire', pause: 'Mettre en pause', son: 'Couper le son', muet: 'Remettre le son', st: 'Sous-titres', revoir: 'Revoir', avance: 'Avancement du film', musique: 'Musique', adapte: 'adaptée', rate: 'Le film ne se charge pas. Vérifiez la connexion, puis touchez Revoir.' },
    en: { titre: 'The film of Monsieur Hercule', fermer: 'Close the film', lire: 'Play', pause: 'Pause', son: 'Mute', muet: 'Unmute', st: 'Subtitles', revoir: 'Watch again', avance: 'Film progress', musique: 'Music', adapte: 'adapted', rate: 'The film is not loading. Check the connection, then tap Watch again.' },
    it: { titre: 'Il film di Monsieur Hercule', fermer: 'Chiudere il film', lire: 'Riprodurre', pause: 'Mettere in pausa', son: 'Disattivare l’audio', muet: 'Riattivare l’audio', st: 'Sottotitoli', revoir: 'Rivedere', avance: 'Avanzamento del film', musique: 'Musica', adapte: 'adattata', rate: 'Il film non si carica. Verifichi la connessione, poi tocchi Rivedere.' }
  };
  const V = '?v=3';
  const ic = (d, plein) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' + (plein ? 'currentColor' : 'none') + '" stroke="' + (plein ? 'none' : 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const I = {
    lire: ic('<path d="M8.2 5.3v13.4c0 .8.9 1.3 1.6.8l9.6-6.7c.6-.4.6-1.2 0-1.6L9.8 4.500c-.7-.5-1.6 0-1.6.8z"/>', true),
    pause: ic('<rect x="6.5" y="5" width="3.8" height="14" rx="1.2"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2"/>', true),
    son: ic('<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.500a7.8 7.8 0 0 1 0 11"/>'),
    muet: ic('<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z"/><path d="m16 9.7 4.6 4.6"/><path d="m20.6 9.7-4.6 4.6"/>'),
    st: ic('<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M7 14.500h5"/><path d="M15 14.500h2"/><path d="M7 11h2"/><path d="M12 11h5"/>'),
    note: ic('<path d="M9 17.5V5.500l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>'),
    fermer: ic('<path d="m6.5 6.5 11 11"/><path d="m17.5 6.5-11 11"/>'),
    revoir: ic('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.500v4h4"/>')
  };
  const html = document.documentElement;
  let f = null;
  /* Plusieurs formats par film, du plus récent au plus répandu : on prend le premier que l'appareil dit lire sans effort,
     le H.264 sinon. La question est posée d'avance et ne télécharge rien : le film doit partir dans le geste même. */
  const AV1 = 'video/mp4; codecs="av01.0.09M.10"', HEVC = 'video/mp4; codecs="hvc1.2.4.L123.90"';
  const FORMATS = {
    telephone: [{ nom: '.av1', type: AV1, l: 1080, h: 1920, debit: 1673290 }, { nom: '.hevc', type: HEVC, l: 1080, h: 1920, debit: 1678468 }],
    ordinateur: [{ nom: '.av1', type: AV1, l: 1920, h: 1080, debit: 1540389 }, { nom: '.hevc', type: HEVC, l: 1920, h: 1080, debit: 1672719 }]
  };
  const bons = { telephone: [], ordinateur: [] };
  Object.keys(FORMATS).forEach((k) => FORMATS[k].forEach((x, i) => {
    const mc = navigator.mediaCapabilities;
    if (!mc || !mc.decodingInfo) return;
    mc.decodingInfo({ type: 'file', video: { contentType: x.type, width: x.l, height: x.h, bitrate: x.debit, framerate: 60 } })
      .then((d) => { if (d.supported && d.smooth && d.powerEfficient) bons[k][i] = x.nom; }).catch(() => {});
  }));

  function ouvrir(bouton) {
    if (f) return;
    const l = T[html.lang] ? html.lang : 'fr', t = T[l];
    const debout = innerHeight > innerWidth, sorte = debout ? 'telephone' : 'ordinateur', nom = 'v/film-' + sorte;
    const inv = [...document.querySelectorAll('.ha .hst .btn.gold, .ha .hctas .btn.gold')].find((b) => b.offsetParent !== null);
    const r = document.createElement('div');
    r.className = 'flm' + (debout ? ' vt' : ' lg');
    r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', t.titre);
    r.innerHTML = '<div class="fcad" style="background-image:url(' + nom + '.webp' + V + ')"><video playsinline preload="auto" poster="' + nom + '.webp' + V + '"><track kind="captions" srclang="' + l + '" src="v/film-' + l + '.vtt' + V + '"></video>'
      + '<span class="fatt" aria-hidden="true"></span><p class="fst" aria-live="off"></p>'
      + '<button type="button" class="fgp" aria-label="' + t.lire + '">' + I.lire + '</button>'
      + '<div class="fbas"><p class="ferr" role="alert"></p><div class="ffin"><button type="button" class="finv"></button><button type="button" class="fbis" aria-label="' + t.revoir + '">' + I.revoir + '<span>' + t.revoir + '</span></button></div>'
      + '<div class="fcom"><input type="range" min="0" max="1000" value="0" step="1" aria-label="' + t.avance + '"><div class="frg"><button type="button" class="fpl"></button><span class="ftp"></span><i></i><button type="button" class="fcc" aria-label="' + t.st + '">' + I.st + '</button><button type="button" class="fsn"></button></div></div>'
      + '<p class="fcr">' + I.note + '<span class="fsr">' + t.musique + ' : </span>Naked Street, Cosmic Analog Ensemble, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" aria-label="CC BY 4.0">CC BY</a>, ' + t.adapte + '</p></div>'
      + '<button type="button" class="fx" aria-label="' + t.fermer + '">' + I.fermer + '</button></div>';
    const q = (s) => r.querySelector(s), v = q('video'), jauge = q('input');
    const b = bouton.getBoundingClientRect();
    r.style.setProperty('--ox', b.left + b.width / 2 + 'px'); r.style.setProperty('--oy', b.top + b.height / 2 + 'px');
    if (inv) { q('.finv').innerHTML = (inv.querySelector('.bkey') || { outerHTML: '' }).outerHTML + '<span class="lbl">' + inv.textContent.trim() + '</span>'; } else q('.finv').remove();
    // les autres vidéos se taisent et laissent la place
    const pauses = [...document.querySelectorAll('video')].filter((x) => !x.paused); pauses.forEach((x) => x.pause());
    document.body.appendChild(r);
    const dejaBloque = html.classList.contains('invopen'); html.classList.add('invopen', 'filmopen');
    f = { r, v, bouton, pauses, dejaBloque, t };

    const mn = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    let garde = 0, tire = false, vu = 0, suite = bons[sorte].filter(Boolean).concat('');
    const montrer = (tenir) => { r.classList.add('com'); clearTimeout(garde); if (!tenir) garde = setTimeout(() => { if (!v.paused && !tire && !r.contains(document.activeElement && document.activeElement.matches(':focus-visible') ? document.activeElement : null)) r.classList.remove('com'); }, 2600); };
    const etat = () => {
      r.classList.toggle('arret', v.paused); r.classList.toggle('fin', v.ended);
      const p = q('.fpl'); p.innerHTML = v.paused ? I.lire : I.pause; p.setAttribute('aria-label', v.paused ? t.lire : t.pause);
      const s = q('.fsn'); s.innerHTML = v.muted ? I.muet : I.son; s.setAttribute('aria-label', v.muted ? t.muet : t.son);
    };
    const jouer = () => { if (v.error && v.error.code !== 4) v.load(); r.classList.remove('rate'); const p = v.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError') r.classList.remove('attend'); etat(); montrer(true); }); };
    const basculer = () => { if (v.paused) jouer(); else v.pause(); };
    // format refusé, même en cours de route : le H.264 reprend au même instant
    const autre = () => {
      const la = v.currentTime; suite = [''];
      v.src = nom + '.mp4' + V;
      if (la > .3) v.addEventListener('loadedmetadata', () => { v.currentTime = la; }, { once: true });
      jouer();
    };
    const avance = () => {
      const d = v.duration || 69.4;
      if (!tire) jauge.value = Math.round(v.currentTime / d * 1000);
      jauge.style.setProperty('--p', jauge.value / 10 + '%'); jauge.setAttribute('aria-valuetext', mn(v.currentTime)); q('.ftp').textContent = mn(v.currentTime) + ' / ' + mn(d);
    };
    ['play', 'pause', 'ended', 'volumechange'].forEach((e) => v.addEventListener(e, etat));
    v.addEventListener('play', () => montrer()); v.addEventListener('pause', () => { if (v.readyState > 1) r.classList.remove('attend'); montrer(true); });
    v.addEventListener('timeupdate', () => { avance(); if (!v.seeking && v.currentTime > vu && v.currentTime - vu < 1) r.classList.remove('attend'); vu = v.currentTime; }); v.addEventListener('loadedmetadata', avance);
    ['waiting', 'loadstart'].forEach((e) => v.addEventListener(e, () => r.classList.add('attend')));
    ['playing', 'canplay', 'ended'].forEach((e) => v.addEventListener(e, () => r.classList.remove('attend')));
    v.addEventListener('playing', () => { if (!v.videoWidth && suite.length > 1) { autre(); return; } q('.fcad').style.backgroundImage = ''; if (v.currentTime < 1) r.classList.remove('com'); });
    v.addEventListener('error', () => {
      if (suite.length > 1) { autre(); return; } r.classList.remove('attend'); r.classList.add('rate'); q('.ferr').textContent = t.rate; montrer(true); });
    // sous-titres : le navigateur lit le fichier, la page les écrit à sa façon
    const piste = v.textTracks[0]; let st = l !== 'fr';
    const ecrire = () => { const c = st && piste.activeCues && piste.activeCues[0]; const p = q('.fst'); p.textContent = c ? c.text : ''; p.classList.toggle('la', !!c); };
    piste.mode = 'hidden'; piste.addEventListener('cuechange', ecrire);
    const cc = () => { q('.fcc').setAttribute('aria-pressed', String(st)); ecrire(); }; cc();

    q('.fcc').addEventListener('click', () => { st = !st; cc(); montrer(v.paused); });
    q('.fsn').addEventListener('click', () => { v.muted = !v.muted; montrer(v.paused); });
    q('.fpl').addEventListener('click', basculer); q('.fgp').addEventListener('click', basculer);
    q('.fbis').addEventListener('click', () => { if (!v.error) v.currentTime = 0; jouer(); });
    q('.fx').addEventListener('click', () => fermer());
    if (inv) q('.finv').addEventListener('click', () => { fermer(); inv.click(); });
    jauge.addEventListener('input', () => { tire = true; v.currentTime = jauge.value / 1000 * (v.duration || 69.4); avance(); montrer(true); });
    jauge.addEventListener('change', () => { tire = false; montrer(v.paused); });
    let doigt = false;
    r.addEventListener('pointerdown', (e) => { doigt = e.pointerType !== 'mouse'; });
    r.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') montrer(v.paused); });
    v.addEventListener('click', () => { if (!doigt) basculer(); else if (r.classList.contains('com') && !v.paused) r.classList.remove('com'); else montrer(v.paused); });
    r.addEventListener('click', (e) => { if (e.target === r) fermer(); });
    r.addEventListener('touchmove', (e) => { if (e.target !== jauge) e.preventDefault(); }, { passive: false });
    r.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    r.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); fermer(); }
      else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); basculer(); }
      else if (e.key === 'Tab') {
        const z = [...r.querySelectorAll('button,input,a')].filter((x) => x.offsetParent !== null && getComputedStyle(x).visibility !== 'hidden');
        const i = z.indexOf(document.activeElement); montrer(v.paused);
        if (e.shiftKey ? i <= 0 : i === z.length - 1) { e.preventDefault(); z[e.shiftKey ? z.length - 1 : 0].focus(); }
      }
    });
    etat(); avance(); r.classList.add('attend');
    v.src = nom + suite[0] + '.mp4' + V;
    jouer(); // dans le geste même : c'est ce qui donne droit au son
    r.getBoundingClientRect(); r.classList.add('la');
    q('.fx').focus({ preventScroll: true });
  }

  function fermer() {
    if (!f) return;
    const g = f; f = null;
    g.v.pause(); g.r.classList.remove('la'); g.r.classList.add('part');
    if (!g.dejaBloque) html.classList.remove('invopen');
    html.classList.remove('filmopen');
    g.pauses.forEach((x) => { if (x.isConnected) { const p = x.play(); if (p && p.catch) p.catch(() => {}); } });
    if (g.bouton.isConnected) g.bouton.focus({ preventScroll: true });
    setTimeout(() => { g.v.removeAttribute('src'); g.v.load(); g.r.remove(); }, 460);
  }

  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-film]'); if (b) { e.preventDefault(); ouvrir(b); } });
})();
