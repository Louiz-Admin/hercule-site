/* Défilement scénarisé, sur téléphone.
   Chaque « .track » est une piste plus haute que l'écran ; sa « .stage » reste figée pendant
   que le doigt défile. Les repères « .snaps i » arrêtent chaque geste sur l'étape suivante :
   aucune étape ne peut être sautée. Ce fichier traduit la position en variables CSS
   (--p étape, --a écart, --w balancement, --e entrée, --x sortie) et prévient l'application
   quand l'étape change. Sans prise en charge du navigateur, ou si les animations sont
   réduites, la page garde sa version mobile ordinaire. */
class Defilement {
  constructor(app) {
    this.app = app;
    this.on = false;
    this.html = document.documentElement;
    this.mq = matchMedia('(max-width: 820px) and (orientation: portrait) and (prefers-reduced-motion: no-preference)');
    this.apte = !!window.CSS && CSS.supports('overflow', 'clip') && CSS.supports('height', '100lvh');
    this.tick = this.tick.bind(this);
    this.wake = this.wake.bind(this);
    this.measure = this.measure.bind(this);
    this.arm = this.arm.bind(this);
    this.mq.addEventListener('change', this.arm);
    window.addEventListener('scroll', this.wake, { passive: true });
    window.addEventListener('resize', this.measure);
    this.arm();
  }

  arm() {
    const on = this.apte && this.mq.matches;
    if (on === this.on) return;
    this.on = on;
    this.html.classList.toggle('scene', on);
    if (on) this.measure();
    else (this.pistes || []).forEach((t) => { t.stage.removeAttribute('style'); delete t.stage.dataset.k; delete t.stage.dataset.vis; });
    this.poussiere();
  }

  measure() {
    if (!this.on) return;
    const haut = (h) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:absolute;visibility:hidden;width:0;height:' + h;
      document.body.appendChild(d);
      const r = d.offsetHeight;
      d.remove();
      return r;
    };
    this.L = haut('100lvh');
    const S = haut('100svh');
    // le téléphone des douze travaux garde ses boutons au-dessus de la légende
    const k = Math.max(.24, Math.min(.38, (S - 262) / 1130));
    const y = window.scrollY;
    const avant = this.pistes || [];
    this.pistes = Array.from(document.querySelectorAll('.ha .track0, .ha .track')).map((el, i) => {
      const stage = el.querySelector('.stage') || el;
      const pas = el.querySelector('.snaps i');
      stage.style.setProperty('--pk', k.toFixed(3));
      return {
        nom: el.dataset.track, stage: stage, n: Number(el.dataset.n) || 1,
        top: el.dataset.track === 'accueil' ? 0 : Math.round(el.getBoundingClientRect().top + y), pas: pas ? pas.offsetHeight : this.L,
        p: avant[i] ? avant[i].p : 0, k: avant[i] ? avant[i].k : -1, vis: avant[i] ? avant[i].vis : undefined, cle: ''
      };
    });
    this.wake();
  }

  wake() {
    if (this.on && !this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  tick(now) {
    this.raf = 0;
    if (!this.on) return;
    // même douceur à 60 comme à 120 images par seconde
    const suivi = 1 - Math.exp(-Math.min(50, now - (this.t0 || now - 16)) / 72);
    this.t0 = now;
    const y = window.scrollY;
    const borne = (v, a, b) => Math.max(a, Math.min(b, v));
    let encore = false;
    this.pistes.forEach((t, i) => {
      const rel = y - t.top;
      const fin = (t.n - 1) * t.pas;
      const vis = rel > -this.L && rel < fin + this.L;
      const but = borne(rel / t.pas, 0, t.n - 1);
      // une piste qu'on rejoint par le menu s'affiche tout de suite au bon endroit
      if (!vis || !t.vis) t.p = but;
      else {
        t.p += (but - t.p) * suivi;
        if (Math.abs(but - t.p) < .002) t.p = but; else encore = true;
      }
      if (vis !== t.vis) { t.vis = vis; t.stage.dataset.vis = vis ? '1' : '0'; if (vis) this.preparer(i); }
      if (!vis) return;
      const pas = Math.round(t.p);
      const v = {
        '--p': t.p, '--q': Math.min(1, t.p), '--a': Math.abs(t.p - pas), '--w': Math.sin(t.p * 2 * Math.PI),
        '--e': borne(1 + rel / this.L, 0, 1), '--x': borne((rel - fin) / this.L, 0, 1)
      };
      const cle = Object.keys(v).map((n) => v[n].toFixed(3)).join();
      if (cle !== t.cle) {
        t.cle = cle;
        Object.keys(v).forEach((n) => t.stage.style.setProperty(n, v[n].toFixed(3)));
      }
      if (pas !== t.k) { t.k = pas; t.stage.dataset.k = pas; this.etape(t.nom, pas); }
    });
    if (encore) this.wake();
    else this.t0 = 0;
  }

  // les images de la scène suivante sont décodées d'avance : jamais de cadre vide
  preparer(i) {
    [this.pistes[i], this.pistes[i + 1]].forEach((t) => {
      if (!t || t.pret) return;
      t.pret = true;
      t.stage.querySelectorAll('img').forEach((im) => { if (im.decode) im.decode().catch(() => {}); });
    });
  }

  etape(nom, k) {
    const app = this.app;
    if (nom === 'travaux') app.goWork(Math.max(0, k - 1), true);
    else if (nom === 'film') app.goCine(k, true);
    else if (nom === 'route') app.pickStep('jstep', 'jauto', '_jtouch', k);
    else if (nom === 'formules') app.pickStep('fsel', 'fauto', '_ftouch', k);
    else if (nom === 'cadran') app.setState({ lsel: k });
  }

  // angle de l'aiguille du cadran : elle suit le doigt
  angle() {
    const t = (this.pistes || []).find((x) => x.nom === 'cadran');
    return -48 + 48 * (t ? t.p : 0);
  }

  // toucher un élément mène à son étape
  go(nom, i) {
    const t = this.pistes.find((x) => x.nom === nom);
    if (t) window.scrollTo({ top: t.top + (i + (nom === 'travaux' ? 1 : 0)) * t.pas, behavior: 'smooth' });
  }

  // poussière d'or devant le portrait
  poussiere() {
    const c = document.querySelector('.ha .dust');
    if (!c || !this.on || this.grains) return;
    const g = c.getContext('2d');
    const r = Math.min(2, window.devicePixelRatio || 1);
    const halo = document.createElement('canvas');
    halo.width = halo.height = 32;
    const h = halo.getContext('2d');
    const d = h.createRadialGradient(16, 16, 0, 16, 16, 16);
    d.addColorStop(0, 'rgba(255,244,214,1)'); d.addColorStop(.25, 'rgba(242,214,150,.75)'); d.addColorStop(1, 'rgba(242,214,150,0)');
    h.fillStyle = d; h.fillRect(0, 0, 32, 32);
    this.grains = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, v: .4 + Math.random() * .8, o: Math.random() * 6.28 }));
    let y0 = window.scrollY, elan = 0;
    const peindre = (now) => {
      requestAnimationFrame(peindre);
      const y = window.scrollY;
      if (!this.on || document.hidden || y > this.L) { y0 = y; return; }
      const W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
      elan = elan * .92 + (y - y0) * .08; y0 = y;
      g.clearRect(0, 0, c.width, c.height);
      this.grains.forEach((p) => {
        p.y -= (.00035 * p.v + elan * .00035 * p.z); p.x += Math.sin(now / 2600 + p.o) * .00025;
        if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); } else if (p.y > 1.05) p.y = -.05;
        const t = 9 * p.z * r;
        g.globalAlpha = (.25 + .55 * (0.5 + .5 * Math.sin(now / 900 * p.v + p.o))) * p.z;
        g.drawImage(halo, p.x * c.width - t / 2, p.y * c.height - t / 2, t, t);
      });
    };
    requestAnimationFrame(peindre);
  }

  stop() {
    this.on = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.mq.removeEventListener('change', this.arm);
    window.removeEventListener('scroll', this.wake);
    window.removeEventListener('resize', this.measure);
  }
}
window.Defilement = Defilement;
