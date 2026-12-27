/* L'invitation, sur ordinateur : Hercule debout s'incline une fois quand on arrive devant lui, puis reste là, vivant. La fin du plan se rejoue seule à partir de RETOUR. */
(function () {
  'use strict';
  var RETOUR = 3.5;
  function preparer(b) {
    var v = b.querySelector('video'), devant = false;
    if (!v || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    v.muted = true;
    v.addEventListener('timeupdate', function () { if (v.currentTime > .04) v.classList.add('vit'); });
    v.addEventListener('ended', function () { v.currentTime = RETOUR; jouer(); });
    function jouer() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    new IntersectionObserver(function (l) {
      var x = l[l.length - 1];
      devant = x.isIntersecting && x.intersectionRatio > .4;
      if (!devant) { v.pause(); return; }
      if (!v.getAttribute('src')) v.src = 'v/hercule-salut.mp4';
      jouer();
    }, { threshold: [0, .4, .7] }).observe(b);
  }
  (function attendre(n) {
    var b = document.querySelector('.ha .invimg');
    if (b) preparer(b); else if (n) setTimeout(function () { attendre(n - 1); }, 100);
  })(80);
})();
