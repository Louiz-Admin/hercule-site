/* Version téléphone : un geste, une étape.
   La page ne défile pas : chaque « .track » est un écran, découpé en étapes. Un geste du doigt
   fait avancer ou reculer d'une étape exactement, quelle que soit sa force : rien ne peut être
   sauté. Ce fichier pose des classes et data-d (distance à l'étape) sur les quelques éléments
   concernés ; le CSS joue les transitions en transform et opacity, sur la puce graphique.
   Aucun rendu de l'application n'est déclenché pendant le geste.
   Les vidéos (vrais écrans de l'app, portrait) : une seule joue, celle de l'étape en cours ; la
   suivante se charge d'avance. Si le téléphone refuse la lecture (mode économie d'énergie),
   l'image fixe reste en place et la lecture reprend au premier toucher.
   data-auto : une étape qui se déroule seule (mise en route, formules, niveaux de protection).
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
    if (!on) {
      if (this.ecrans) this.ecrans.forEach((t) => { clearInterval(t.tic); t.tic = 0; t.videos.forEach((v) => { delete v.dataset.on; v.pause(); }); });
      if (this.app.reprendre) this.app.reprendre();
      return;
    }
    if (!this.ecrans) this.preparer();
    window.scrollTo(0, 0);
    this.mesurer();
    this.placer(this.e || 0, this.k || 0);
  }

  preparer() {
    this.mob = document.querySelector('.mob');
    this.ecrans = Array.from(this.mob.querySelectorAll('.track')).map((el) => {
      const st = el.querySelector('.st');
      return { nom: el.dataset.track, n: Number(el.dataset.n), k: -1, auto: Number(el.dataset.auto || 0), ms: Number(el.dataset.ms || 0), boucle: !!el.dataset.boucle, st: st, base: st.className, videos: Array.from(st.querySelectorAll('video')), items: Array.from(st.querySelectorAll('[data-i]')), fil: st.querySelector('.fil b') };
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

  // le téléphone des douze travaux tient toujours en entier au-dessus de son titre
  mesurer() {
    this.W = window.innerWidth;
    const st = this.ecrans.find((t) => t.nom === 'travaux').st;
    const haut = st.querySelector('.tel').offsetTop;
    const bas = st.querySelector('.tb').offsetTop;
    const k = Math.max(.3, Math.min(.86, (bas - haut - 12) / 906, (this.W - 72) / 434));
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
    const t = this.ecrans[this.e];
    const cote = Math.abs(dx) > Math.abs(dy) && (t.n > 1 || t.auto);
    const d = cote ? dx : dy;
    if (Math.abs(d) < 20) return;
    this.y0 = null; // le reste du geste ne compte plus : un geste, une étape
    const s = d > 0 ? 1 : -1;
    if (cote && t.auto) { this.choisir(t, t.j + s); return; }
    if (cote && (this.k + s < 0 || this.k + s >= t.n)) return;
    this.pas(s);
  }

  lacher() {
    this.y0 = null;
    if (this.muette) this.lire(); // un toucher donne le droit de lire les vidéos
  }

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
      if (t.auto) this.derouler(t, i === e);
      else if (i === e) this.etape(t, k);
      else if (i > e) this.etape(t, 0);
      else this.etape(t, t.n - 1);
    });
    this.html.classList.toggle('scrolled', e > 0);
    this.html.classList.toggle('pied', e === this.ecrans.length - 1 && k === 1);
    if (avant !== e) this.y0 = null;
    this.lire();
  }

  // une étape qui se déroule seule, jusqu'à ce qu'on y touche
  derouler(t, ici) {
    if (!ici) {
      clearInterval(t.tic);
      t.tic = 0;
      if (t.k !== 0) { t.j = 0; this.etape(t, 0); }
      return;
    }
    if (t.tic) return;
    t.j = 0;
    this.etape(t, 0);
    t.tic = setInterval(() => {
      const j = t.j + 1;
      if (j >= t.auto && !t.boucle) { clearInterval(t.tic); return; }
      t.j = j % t.auto;
      this.etape(t, t.j);
    }, t.ms);
  }

  choisir(t, j) {
    if (j < 0 || j >= t.auto) return;
    clearInterval(t.tic);
    t.j = j;
    this.etape(t, j);
  }

  // ---- vidéos
  lire() {
    const e = this.e;
    this.ecrans.forEach((t, i) => t.videos.forEach((v) => {
      const p = v.parentNode;
      const k = p.dataset.i === undefined ? 0 : Number(p.dataset.i);
      const ici = i === e && (t.nom !== 'travaux' || k === this.k);
      const proche = ici || (i === e && Math.abs(k - this.k) === 1) || (Math.abs(i - e) === 1 && k === 0);
      if (proche) this.charger(v);
      if (ici) this.jouer(v);
      else if (v.dataset.on) {
        delete v.dataset.on;
        clearTimeout(v.reprise);
        v.pause();
        setTimeout(() => { if (!v.dataset.on) p.classList.remove('joue'); }, 700);
      }
    }));
  }

  charger(v) {
    const u = 'v/' + v.dataset.v + '.mp4?v=14';
    if (v.getAttribute('src') === u) return;
    v.muted = true;
    v.preload = 'auto';
    v.loop = !!v.dataset.boucle;
    v.parentNode.classList.remove('joue');
    v.src = u;
    if (v.suivi) return;
    v.suivi = true;
    const p = v.parentNode;
    // l'image fixe ne s'efface que lorsque la vidéo avance vraiment
    v.addEventListener('timeupdate', () => { if (v.dataset.on && v.currentTime > .04) p.classList.add('joue'); });
    v.addEventListener('ended', () => {
      if (v.dataset.retour) { this.depuis(v, Number(v.dataset.retour)); return; } // la fin du plan se rejoue seule
      v.reprise = setTimeout(() => {
        p.classList.remove('joue');
        v.reprise = setTimeout(() => this.depuis(v, 0), 480);
      }, 1500);
    });
  }

  jouer(v) {
    if (v.dataset.on && !v.paused) return;
    v.dataset.on = '1';
    this.depuis(v, Number(v.dataset.debut || 0));
  }

  depuis(v, s) {
    if (!v.dataset.on) return;
    v.currentTime = s;
    const st = this.ecrans[this.e].st;
    const r = v.play();
    if (r) {
      r.then(() => { this.muette = false; st.classList.remove('fixe'); }).catch(() => {
        if (!v.dataset.on || !v.paused) return;
        this.muette = true; // lecture refusée : les images fixes prennent le relais
        st.classList.add('fixe');
        st.querySelectorAll('.fin[data-src]').forEach((x) => { x.src = x.dataset.src; });
        if (!v.dataset.mi) return;
        cancelAnimationFrame(this.raf);
        this.jauge(v, true);
      });
    }
    if (v.dataset.mi) this.suivre(v);
  }

  // la jauge des douze travaux avance avec l'écran ; le second titre s'allume à son tour
  suivre(v) {
    cancelAnimationFrame(this.raf);
    const pas = () => {
      if (!v.dataset.on || !this.on) return;
      this.jauge(v, false);
      this.raf = requestAnimationFrame(pas);
    };
    pas();
  }

  jauge(v, plein) {
    const k = Number(v.parentNode.dataset.i);
    const mi = Number(v.dataset.mi);
    const x = v.currentTime;
    const a = plein ? 1 : Math.min(1, x / mi);
    const b = plein ? 1 : Math.max(0, Math.min(1, (x - mi) / ((v.duration || mi * 2) - mi)));
    const s = this.seg || (this.seg = this.mob.querySelectorAll('.sg i'));
    s.forEach((n, i) => {
      const p = i < 2 * k ? 1 : (i === 2 * k ? a : (i === 2 * k + 1 ? b : 0));
      if (n.p !== p) { n.p = p; n.style.setProperty('--p', p.toFixed(3)); }
    });
    const h = this.tit || (this.tit = this.mob.querySelectorAll('.tw h2'));
    h[k].classList.toggle('b', plein || x >= mi);
    const joue = !plein && v.parentNode.classList.contains('joue');
    v.parentNode.classList.toggle('b', joue && x >= mi);
    // une feuille sombre passe devant une photo claire : l'heure redevient claire le temps qu'elle est là
    const o = (v.dataset.o || '').split(' ');
    v.parentNode.classList.toggle('o', joue && x >= Number(o[0] || 1e9) && x < Number(o[1]));
  }

  // après un changement de langue, les écrans suivent
  langue() { if (this.on) this.lire(); }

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
    if (t.auto) t.st.style.setProperty('--j', k);
    if (t.nom === 'travaux' && avant >= 0) this.balancer(t, k > avant ? 1 : -1);
  }

  // le téléphone pivote d'un travail à l'autre
  balancer(t, s) {
    const x = t.st.querySelector('.tq');
    if (!x.animate) return;
    if (this.bal) this.bal.cancel();
    this.bal = x.animate([
      { transform: 'perspective(1200px) rotateY(0deg) translateX(0)' },
      { transform: 'perspective(1200px) rotateY(' + (-15 * s) + 'deg) translateX(' + (-10 * s) + 'px)', offset: .3 },
      { transform: 'perspective(1200px) rotateY(' + (4 * s) + 'deg) translateX(' + (2 * s) + 'px)', offset: .68 },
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
    if (e < 0) return;
    const t = this.ecrans[e];
    if (t.auto && e === this.e) this.choisir(t, k);
    else this.placer(e, t.auto ? 0 : k);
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
    this.ecrans && this.ecrans.forEach((t) => clearInterval(t.tic));
    this.mq.removeEventListener('change', this.armer);
    window.removeEventListener('resize', this.tourner);
    document.removeEventListener('keydown', this.clavier);
  }
}
window.Defilement = Defilement;
