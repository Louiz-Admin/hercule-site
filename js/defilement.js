/* Version téléphone : un geste, une étape.
   La page ne défile pas : chaque « .track » est un écran, découpé en étapes. Un geste du doigt
   fait avancer ou reculer d'une étape exactement, quelle que soit sa force : rien ne peut être
   sauté. Ce fichier pose des classes et data-d (distance à l'étape) sur les quelques éléments
   concernés ; le CSS joue les transitions en transform et opacity, sur la puce graphique.
   Aucun rendu de l'application n'est déclenché pendant le geste.
   En paysage, ou si les animations sont réduites, la page garde sa version mobile ordinaire. */
class Defilement {
  constructor(app) {
    this.app = app;
    this.on = false;
    this.html = document.documentElement;
    this.mq = matchMedia('(max-width: 820px) and (orientation: portrait) and (prefers-reduced-motion: no-preference)');
    this.apte = !!window.CSS && CSS.supports('height', '100svh');
    this.armer = this.armer.bind(this);
    this.toucher = this.toucher.bind(this);
    this.glisser = this.glisser.bind(this);
    this.lacher = this.lacher.bind(this);
    this.rouler = this.rouler.bind(this);
    this.clavier = this.clavier.bind(this);
    this.tourner = () => { if (this.on && window.innerWidth !== this.W) this.mesurer(); };
    this.mq.addEventListener('change', this.armer);
    window.addEventListener('resize', this.tourner);
    document.addEventListener('keydown', this.clavier);
    this.armer();
  }

  armer() {
    const on = this.apte && this.mq.matches;
    if (on === this.on) return;
    this.on = on;
    this.html.classList.toggle('scene', on);
    if (!on) { if (this.app.reprendre) this.app.reprendre(); return; }
    if (!this.ecrans) this.preparer();
    window.scrollTo(0, 0);
    this.mesurer();
    this.placer(this.e || 0, this.k || 0);
  }

  preparer() {
    this.mob = document.querySelector('.mob');
    this.ecrans = Array.from(this.mob.querySelectorAll('.track')).map((el) => {
      const st = el.querySelector('.st');
      return { nom: el.dataset.track, n: Number(el.dataset.n), k: -1, st: st, base: st.className, items: Array.from(st.querySelectorAll('[data-i]')), fil: st.querySelector('.fil b') };
    });
    this.mob.addEventListener('touchstart', this.toucher, { passive: true });
    this.mob.addEventListener('touchmove', this.glisser, { passive: false });
    this.mob.addEventListener('touchend', this.lacher, { passive: true });
    this.mob.addEventListener('touchcancel', this.lacher, { passive: true });
    this.mob.addEventListener('wheel', this.rouler, { passive: false });
    // menu ouvert : glisser à côté le referme, sans faire bouger la page
    const voile = document.querySelector('.mmveil');
    voile.addEventListener('touchmove', (ev) => {
      if (!this.on) return;
      if (ev.cancelable) ev.preventDefault();
      if (this.html.classList.contains('mpopen')) this.app.setMenu(false);
    }, { passive: false });
  }

  // le téléphone des douze travaux tient toujours en entier sous son titre
  mesurer() {
    this.W = window.innerWidth;
    const k = Math.max(.22, Math.min(.52, (this.mob.clientHeight - 138) / 1601, (this.W - 84) / 758));
    this.ecrans.find((t) => t.nom === 'travaux').st.style.setProperty('--k', k.toFixed(4));
  }

  toucher(ev) {
    this.y0 = ev.touches.length === 1 ? ev.touches[0].clientY : null;
    this.x0 = ev.touches[0].clientX;
  }

  glisser(ev) {
    if (ev.touches.length > 1) return;
    if (ev.cancelable) ev.preventDefault();
    if (this.y0 === null) return;
    const dy = this.y0 - ev.touches[0].clientY;
    const dx = this.x0 - ev.touches[0].clientX;
    // sur les formules et le cadran, un geste de côté est aussi naturel
    const cote = Math.abs(dx) > Math.abs(dy) && this.ecrans[this.e].n > 1;
    const d = cote ? dx : dy;
    if (Math.abs(d) < 20) return;
    this.y0 = null; // le reste du geste ne compte plus : un geste, une étape
    const t = this.ecrans[this.e];
    const s = d > 0 ? 1 : -1;
    if (cote && (this.k + s < 0 || this.k + s >= t.n)) return;
    this.pas(s);
  }

  lacher() { this.y0 = null; }

  // souris et pavé tactile : l'élan d'un même geste ne compte qu'une fois
  rouler(ev) {
    ev.preventDefault();
    const now = Date.now();
    const suite = now - (this.r0 || 0) < 140;
    this.r0 = now;
    if (suite && this.roule) return;
    this.roule = Math.abs(ev.deltaY) > 6;
    if (this.roule) this.pas(ev.deltaY > 0 ? 1 : -1);
  }

  clavier(ev) {
    if (!this.on || this.html.classList.contains('invopen') || /INPUT|TEXTAREA|SELECT|BUTTON/.test(ev.target.tagName)) return;
    const s = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[ev.key];
    if (s) { ev.preventDefault(); this.pas(s); }
  }

  pas(s) {
    const t = this.ecrans[this.e];
    if (this.k + s >= 0 && this.k + s < t.n) { this.placer(this.e, this.k + s); return; }
    const v = this.ecrans[this.e + s];
    if (v) this.placer(this.e + s, s > 0 ? 0 : v.n - 1);
  }

  placer(e, k) {
    const avant = this.e;
    this.e = e;
    this.k = k;
    this.ecrans.forEach((t, i) => {
      const c = t.base + (i === e ? ' ici vu' : (i < e ? ' avant vu' : ' apres')) + (Math.abs(i - e) === 1 ? ' pret' : '');
      if (t.st.className !== c) t.st.className = c;
      if (i === e || i === e + 1) this.decoder(t);
      if (i === e) this.etape(t, k);
      else if (i > e) this.etape(t, 0);
      else this.etape(t, t.n - 1);
    });
    this.html.classList.toggle('scrolled', e > 0);
    this.html.classList.toggle('pied', e === this.ecrans.length - 1 && k === 1);
    if (avant !== e) this.y0 = null;
  }

  etape(t, k) {
    if (t.k === k) return;
    const avant = t.k;
    t.k = k;
    t.st.dataset.k = k;
    t.items.forEach((x) => {
      const d = String(Math.max(-1, Math.min(3, Number(x.dataset.i) - k)));
      if (x.dataset.d !== d) x.dataset.d = d;
    });
    if (t.fil) t.fil.style.transform = 'translateY(' + (k / (t.n - 1) * 100).toFixed(2) + 'px) rotate(45deg)';
    if (t.nom === 'travaux' && avant > 0 && k > 0) this.balancer(t, k > avant ? 1 : -1);
  }

  // le téléphone pivote d'un travail à l'autre
  balancer(t, s) {
    const x = t.st.querySelector('.tq');
    if (!x.animate) return;
    if (this.bal) this.bal.cancel();
    this.bal = x.animate([
      { transform: 'perspective(1200px) rotateY(0deg) translateX(0)' },
      { transform: 'perspective(1200px) rotateY(' + (-22 * s) + 'deg) translateX(' + (-10 * s) + 'px)', offset: .3 },
      { transform: 'perspective(1200px) rotateY(' + (6 * s) + 'deg) translateX(' + (2 * s) + 'px)', offset: .68 },
      { transform: 'perspective(1200px) rotateY(0deg) translateX(0)' }
    ], { duration: 950, easing: 'cubic-bezier(.35,0,.25,1)' });
  }

  // images décodées avant que l'écran n'arrive : jamais de cadre vide
  decoder(t) {
    if (t.pret) return;
    t.pret = true;
    t.st.querySelectorAll('img').forEach((im) => { if (im.decode) im.decode().catch(() => {}); });
  }

  // toucher un élément mène à son étape
  go(nom, k) {
    const e = this.ecrans.findIndex((t) => t.nom === nom);
    if (e >= 0) this.placer(e, k);
  }

  // le menu mène à une section : un voile, un saut
  aller(nom) {
    const v = document.querySelector('.voile');
    v.classList.add('on');
    setTimeout(() => {
      this.html.classList.add('saut');
      this.go(nom, 0);
      setTimeout(() => { this.html.classList.remove('saut'); v.classList.remove('on'); }, 60);
    }, 200);
  }

  stop() {
    this.on = false;
    this.mq.removeEventListener('change', this.armer);
    window.removeEventListener('resize', this.tourner);
    document.removeEventListener('keydown', this.clavier);
  }
}
window.Defilement = Defilement;
