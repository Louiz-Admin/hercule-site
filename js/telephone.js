/* Le téléphone des douze travaux sur ordinateur : chaque travail joue son passage des écrans filmés dans l'app. */
(() => {
  'use strict';
  // clip, début, fin (secondes), dans l'ordre des douze travaux
  const PASSAGES = [
    ['jour', 0, 4.86], ['syndic', 3.3, 9.3], ['voyage', 0, 4.5], ['syndic', 0, 3.4],
    ['jour', 4.9, 8.3], ['revue', 0, 4.4], ['coffre', 7.8, 10.9], ['voyage', 4.65, 8.5],
    ['revue', 7.7, 9.5], ['pense', 0, 4.88], ['coffre', 0, 6.2], ['pense', 5.04, 9.5]
  ];
  // sans vidéo (mouvement réduit, lecture refusée ou impossible) : une image du clip par travail
  const FIXES = ['jour', 'syndic-fin', 'voyage', 'syndic', 'jour-fin', 'revue', 'coffre-fin', 'voyage-fin', 'revue-fin', 'pense', 'coffre', 'pense-fin'];
  const CLAIRS = [0, 1, 3, 5, 6, 7, 8, 9, 10, 11]; // photo claire derrière l'heure
  const OMBRE = { 0: [2.04, 99], 5: [1.54, 9] }; // la photo claire s'en va, ou une feuille sombre passe devant : l'heure redevient claire
  // version claire du site : l'app est filmée dans son mode Clair, seul le vol de nuit garde l'heure claire
  const clair = () => document.documentElement.classList.contains('clair');
  const adresse = (nom, lg, suite) => 'v/' + (clair() ? 'c-' : '') + nom + '-' + lg + suite + '?v=13';
  const encre = (i) => (clair() ? i !== 2 : CLAIRS.includes(i));
  const ombre = (i) => (clair() && i === 0 ? undefined : OMBRE[i]);
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  class Telephone {
    constructor(boite) {
      this.boite = boite;
      this.videos = [...boite.querySelectorAll('video')];
      this.image = boite.querySelector('.ipe img');
      this.barre = boite.querySelector('.ipk');
      this.sans = calme.matches;
      this.devant = 0;
      this.tour = 0;
      this.vu = false;
      this.cle = '';
      new IntersectionObserver((e) => this.voir(e[e.length - 1].isIntersecting), { rootMargin: '120px' }).observe(boite);
      new MutationObserver(() => this.suivre()).observe(boite, { attributes: true, attributeFilter: ['data-w', 'data-lg'] });
      document.addEventListener('lumiere', () => this.suivre());
    }

    voir(oui) {
      this.vu = oui;
      const v = this.videos[this.devant];
      if (!oui) { v.pause(); return; }
      this.suivre();
      if (v.fin && v.currentTime < v.fin && !this.sans) v.play().catch(() => {});
    }

    suivre() {
      const { w, lg } = this.boite.dataset;
      const cle = w + lg + clair();
      if (!this.vu || cle === this.cle) return;
      this.cle = cle;
      this.montrer(Number(w), lg);
    }

    charger(v, i, lg) {
      const u = adresse(PASSAGES[i][0], lg, '.mp4');
      if (v.getAttribute('src') !== u) { v.muted = true; v.preload = 'auto'; v.src = u; }
    }

    // l'heure et l'encre de la barre d'état changent en même temps que l'écran
    etat(i) {
      this.barre.style.setProperty('--h', '"' + this.boite.dataset.h + '"');
      this.barre.classList.toggle('n', encre(i));
    }

    figer(i, lg) {
      const [nom, bout] = FIXES[i].split('-');
      this.videos.forEach((v) => { v.pause(); v.classList.remove('on'); });
      this.image.src = adresse(nom, lg, (bout ? '-fin' : '') + '.webp');
      this.etat(i);
    }

    // la vidéo de derrière se cale sur le nouveau passage, puis passe devant : jamais d'écran vide
    async montrer(i, lg) {
      const tour = ++this.tour;
      if (this.sans) { this.figer(i, lg); return; }
      const [, debut, fin] = PASSAGES[i];
      const b = 1 - this.devant;
      const v = this.videos[b];
      const avant = this.videos[this.devant];
      v.pause();
      v.fin = fin;
      this.charger(v, i, lg);
      const pret = await this.caler(v, debut);
      if (tour !== this.tour) return;
      if (!pret) { this.sans = true; this.figer(i, lg); return; }
      this.devant = b;
      v.classList.add('on');
      avant.classList.remove('on');
      this.etat(i);
      if (this.vu) {
        try { await v.play(); } catch (e) {
          if (tour === this.tour && this.vu && e.name === 'NotAllowedError') { this.sans = true; this.figer(i, lg); return; }
        }
        this.arreter(v, tour, ombre(i));
      }
      setTimeout(() => {
        if (tour !== this.tour) return;
        avant.pause();
        this.charger(avant, (i + 1) % PASSAGES.length, lg);
      }, 700);
    }

    caler(v, t) {
      return new Promise((fini) => {
        const oui = () => fini(true);
        if (v.error) { fini(false); return; }
        v.addEventListener('error', () => fini(false), { once: true });
        const pret = () => {
          if (Math.abs(v.currentTime - t) < .02 && v.readyState > 1) { oui(); return; }
          v.addEventListener('seeked', oui, { once: true });
          v.currentTime = t;
        };
        if (v.readyState > 1) pret(); else v.addEventListener('loadeddata', pret, { once: true });
      });
    }

    // le passage s'arrête sur sa dernière image et la laisse lire
    arreter(v, tour, o) {
      const pas = () => {
        if (tour !== this.tour) return;
        if (o) this.barre.classList.toggle('n', v.currentTime < o[0] || v.currentTime >= o[1]);
        if (v.currentTime >= v.fin) { v.pause(); return; }
        requestAnimationFrame(pas);
      };
      pas();
    }
  }

  window.Telephone = Telephone;
})();
