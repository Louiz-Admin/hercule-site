/* Le choix Clair / Tamisé, gardé sur l'appareil du visiteur. La classe est posée avant le premier affichage par le petit script de l'en-tête. */
(function () {
  'use strict';
  var R = document.documentElement, CLE = 'hercule-lumiere';
  var estClair = function () { return R.classList.contains('clair'); };
  function teinte() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', estClair() ? '#F7F1E5' : '#0E172B');
  }
  // l'accueil clair sur ordinateur : rien n'est chargé tant que la version claire n'est pas affichée
  var guet = null, vu = true;
  function accueil() {
    var h = document.querySelector('.hjour');
    if (!h) return;
    var i = h.querySelector('img'), v = h.querySelector('video');
    if (!estClair() || !matchMedia('(min-width: 821px)').matches) { v.pause(); return; }
    if (!i.getAttribute('src')) i.src = 'i/hercule-jour.webp';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!v.getAttribute('src')) {
      v.muted = true;
      v.addEventListener('playing', function () { v.classList.add('vit'); });
      v.src = 'v/hercule-jour.mp4?v=1';
      if (window.IntersectionObserver && !guet) {
        guet = new IntersectionObserver(function (l) { vu = l[l.length - 1].isIntersecting; if (vu && estClair()) jouer(v); else v.pause(); });
        guet.observe(h);
      }
    }
    if (vu) jouer(v);
  }
  function jouer(v) { if (!v.getAttribute('src')) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function poser(clair) {
    R.classList.toggle('clair', clair);
    try { localStorage.setItem(CLE, clair ? 'clair' : 'tamise'); } catch (e) {}
    teinte(); accueil();
    document.dispatchEvent(new CustomEvent('lumiere', { detail: clair }));
  }
  function basculer(clair) {
    if (clair === estClair()) return;
    var doux = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || doux) { poser(clair); return; }
    R.classList.add('lumiere-change');
    var t = document.startViewTransition(function () { poser(clair); return new Promise(function (r) { setTimeout(r, 50); }); }); // le temps que la page change ses images
    t.finished.then(function () { R.classList.remove('lumiere-change'); }, function () { R.classList.remove('lumiere-change'); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lumiere]');
    if (!b) return;
    var v = b.getAttribute('data-lumiere');
    basculer(v === 'autre' ? !estClair() : v === 'clair');
  });
  teinte();
  // la page est construite par le programme : l'accueil peut arriver un peu après
  (function attendre(n) { if (document.querySelector('.hjour')) accueil(); else if (n) requestAnimationFrame(function () { attendre(n - 1); }); })(600);
  addEventListener('resize', accueil);
  window.Lumiere = { estClair: estClair, basculer: basculer };
})();
