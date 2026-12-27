/* Les voyants du compteur. À l'arrivée, tous s'allument un instant, comme au contact d'une voiture ; puis seuls restent ceux du niveau montré par l'aiguille, et le petit écran les nomme l'un après l'autre.
   Ce que chaque niveau allume suit les textes de la page : rien n'est promis de plus. */
(function () {
  'use strict';
  var NIV = [[0, 1, 2, 3], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 6, 7]]; // SecNumCloud n'est promis qu'au niveau Souverain
  var NEUFS = [[0, 1, 2, 3], [4, 5, 0, 1], [6, 7, 4, 1]];              // les nouveaux d'abord
  var doux = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function Compteur(boite, niveau) {
    this.b = boite; this.niveau = niveau; this.k = -1; this.t = 0; this.q = 0; this.test = 0; this.vu = false;
    var moi = this;
    new IntersectionObserver(function (l) {
      var v = l[l.length - 1].isIntersecting;
      if (v && !moi.vu) { moi.k = -1; moi.test = doux ? 0 : Date.now() + 1500; moi.contact = Date.now(); }
      moi.vu = v;
    }, { threshold: .35 }).observe(boite);
  }
  Compteur.prototype.pas = function (now) {
    if (!this.vu) return;
    var L = this.b.querySelectorAll('.vy'), M = this.b.querySelectorAll('.vm'), i;
    if (L.length !== 8 || M.length !== 8) return;
    if (this.test > now) { // le contact : ils montent l'un après l'autre
      var n = Math.floor((now - this.contact) / 85);
      for (i = 0; i < 8; i++) { L[i].classList.toggle('al', i <= n); L[i].classList.remove('dit'); M[i].classList.remove('dit'); }
      return;
    }
    var k = this.niveau();
    if (k !== this.k) { this.k = k; this.q = -1; this.t = 0; }
    if (now - this.t > (doux ? 3000 : 1350)) { this.t = now; this.q = (this.q + 1) % 4; }
    var d = NEUFS[k][this.q];
    for (i = 0; i < 8; i++) {
      L[i].classList.toggle('al', NIV[k].indexOf(i) >= 0);
      L[i].classList.toggle('dit', i === d);
      M[i].classList.toggle('dit', i === d);
    }
  };
  (function attendre(n) {
    var o = document.querySelector('.ha .dial'), m = document.querySelector('.ha .mob .da');
    if (!o || !m || !window.IntersectionObserver) { if (n) setTimeout(function () { attendre(n - 1); }, 100); return; }
    var C = [
      new Compteur(o, function () { return o.classList.contains('g2') ? 2 : o.classList.contains('g1') ? 1 : 0; }),
      new Compteur(m, function () { var s = m.closest('.st'); return Math.max(0, Math.min(2, +(s && s.getAttribute('data-k')) || 0)); })
    ];
    setInterval(function () { if (document.hidden) return; var t = Date.now(); C[0].pas(t); C[1].pas(t); }, 80);
  })(80);
})();
