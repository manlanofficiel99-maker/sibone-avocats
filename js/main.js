(function () {
  'use strict';
  var racine = document.documentElement;
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  racine.classList.add('js');
  if (!calme && 'IntersectionObserver' in window) racine.classList.add('anim');

  // Première arrivée sur l'accueil : deux portes de bois s'ouvrent (une seule fois par visite).
  try {
    if (racine.classList.contains('anim') && /\/(index\.html)?$/.test(location.pathname) && !location.hash && !sessionStorage.getItem('entre')) {
      racine.classList.add('portes');
      sessionStorage.setItem('entre', '1');
    }
  } catch (e) { /* stockage refusé : pas de portes */ }

  document.addEventListener('DOMContentLoaded', function () {
    if (racine.classList.contains('anim')) { justice(); recit(); }
    menu();
    etatOuverture();
    carte();
    formulaire();
    entete();
    barre();
    if (racine.classList.contains('anim')) { revelations(); plaques(); document.querySelectorAll('.balance').forEach(balance); visite(); lampes(); ouverture(); bandes(); lames(); dossiers(); projecteurs(); aimants(); }
  });

  function menu() {
    var bouton = document.querySelector('.burger');
    var panneau = document.getElementById('menu');
    if (!bouton || !panneau) return;
    function regler(ouvert, rendreFocus) {
      panneau.classList.toggle('ouvert', ouvert);
      bouton.setAttribute('aria-expanded', String(ouvert));
      bouton.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      if (ouvert) panneau.querySelector('a').focus();
      else if (rendreFocus) bouton.focus();
    }
    function estOuvert() { return panneau.classList.contains('ouvert'); }
    bouton.addEventListener('click', function () { regler(!estOuvert(), true); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && estOuvert()) regler(false, true);
    });
    document.addEventListener('click', function (e) {
      if (estOuvert() && !e.target.closest('.entete')) regler(false, false);
    });
  }

  // L'en-tête s'efface quand on descend et revient dès que l'on remonte.
  function entete() {
    var e = document.querySelector('.entete');
    var avant = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (Math.abs(y - avant) < 6) return;
      var menuOuvert = !!e.querySelector('.menu.ouvert');
      e.classList.toggle('cachee', y > avant && y > 260 && !menuOuvert && !e.contains(document.activeElement));
      racine.classList.toggle('sans-entete', e.classList.contains('cachee'));
      avant = y;
    }, { passive: true });
    e.addEventListener('focusin', function () { e.classList.remove('cachee'); racine.classList.remove('sans-entete'); });
  }

  // La barre du bas n'apparaît que si aucun bouton équivalent n'est à l'écran.
  function barre() {
    var b = document.querySelector('.barre');
    if (!b || !('IntersectionObserver' in window)) return;
    var genants = new Set();
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (x) { if (x.isIntersecting) genants.add(x.target); else genants.delete(x.target); });
      b.classList.toggle('visible', genants.size === 0);
    });
    document.querySelectorAll('.ouverture .actions, .titre-page, .etape-titre .actions, .en3d, .visite, .plaque, .formulaire, .pret, .carte, main .pile > .btn, .pied').forEach(function (x) { obs.observe(x); });
  }

  function revelations() {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.classList.add('vu');
        obs.unobserve(x.target);
        // Une fois en place, les délais d'entrée ne doivent plus ralentir les survols.
        setTimeout(function () { x.target.classList.add('pose'); }, 1500);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('[data-rv]').forEach(function (x) { obs.observe(x); });
  }

  // La plaque s'incline vers la souris ; sur écran tactile, son reflet suit le défilement.
  function plaques() {
    var souris = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    document.querySelectorAll('.scene').forEach(function (scene) {
      var p = scene.querySelector('.plaque');
      // La plaque se redresse contre le mur, puis ses quatre vis se serrent.
      for (var n = 0; n < 4; n++) { var vis = document.createElement('i'); vis.className = 'vis'; p.appendChild(vis); }
      scene.classList.add('vissee');
      suivre(scene, 1, 0.42, function (t) { p.style.setProperty('--pose', Math.min(1, t / 0.7).toFixed(3)); p.style.setProperty('--serre', Math.max(0, (t - 0.55) / 0.45).toFixed(3)); });
      if (souris) {
        scene.addEventListener('pointermove', function (e) {
          var r = scene.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          p.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
          p.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
          p.style.setProperty('--reflet', (50 - x * 90).toFixed(1) + '%');
        });
        scene.addEventListener('pointerleave', function () {
          p.style.setProperty('--ry', '0deg');
          p.style.setProperty('--rx', '0deg');
        });
      }
      function reflet() {
        var r = scene.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var t = (innerHeight - r.top) / (innerHeight + r.height);
        p.style.setProperty('--reflet', (150 - t * 200).toFixed(1) + '%');
      }
      window.addEventListener('scroll', reflet, { passive: true });
      reflet();
    });
  }

  // Grande balance : un ressort amorti. Le défilement la bouscule, elle retrouve l'équilibre.
  function balance(svg) {
    var fleau = svg.querySelector('[data-fleau]');
    var g = svg.querySelector('[data-plateau="g"]'), d = svg.querySelector('[data-plateau="d"]');
    var angle = -13, vitesse = 0, cible = 0, actif = false, visible = false, dernier = 0, y = window.scrollY;
    function dessiner() {
      var a = angle.toFixed(2), i = (-angle - vitesse * 0.06).toFixed(2);
      fleau.setAttribute('transform', 'rotate(' + a + ' 200 46)');
      g.setAttribute('transform', 'rotate(' + i + ' 50 60)');
      d.setAttribute('transform', 'rotate(' + i + ' 350 60)');
    }
    function pas(t) {
      var dt = Math.min((t - dernier) / 1000, 0.032);
      dernier = t;
      vitesse += ((cible - angle) * 26 - vitesse * 2.1) * dt;
      angle = Math.max(-16, Math.min(16, angle + vitesse * dt));
      dessiner();
      if (visible && (Math.abs(vitesse) > 0.05 || Math.abs(cible - angle) > 0.05)) requestAnimationFrame(pas);
      else actif = false;
    }
    function lancer() {
      if (actif || !visible) return;
      actif = true;
      dernier = performance.now();
      requestAnimationFrame(pas);
    }
    dessiner();
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; lancer(); }, { threshold: 0.3 }).observe(svg);
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - y;
      y = window.scrollY;
      if (!visible) return;
      vitesse += Math.max(-9, Math.min(9, dy * 0.12));
      lancer();
    }, { passive: true });
    var poids = [-9, 6, -12];
    if (svg.closest('.domaines-grille')) document.querySelectorAll('.domaine').forEach(function (ligne, n) {
      function pencher() { cible = poids[n % 3]; lancer(); }
      function lacher() { cible = 0; lancer(); }
      ligne.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pencher(); });
      ligne.addEventListener('pointerleave', lacher);
      ligne.addEventListener('focusin', pencher);
      ligne.addEventListener('focusout', lacher);
    });
  }

  // La 3D demande WebGL et une connexion qui n'est ni lente ni en économie de données.
  function peut3d() {
    var reseau = navigator.connection || {};
    if (reseau.saveData || /2g/.test(reseau.effectiveType || '')) return false;
    try {
      var essai = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
      if (!essai) return false;
      var fin = essai.getExtension('WEBGL_lose_context');
      if (fin) fin.loseContext();
      return true;
    } catch (e) { return false; }
  }

  // Récit en 3D des pages intérieures : l'objet reste en vue et se transforme à mesure que le texte défile.
  function recit() {
    var s = document.querySelector('.recit');
    if (!s || !peut3d()) return;
    var etapes = Array.prototype.slice.call(s.querySelectorAll('.etape'));
    // Livre : le texte de la page HTML est celui que la plume recopie.
    var estLivre = s.dataset.scene === 'livre';
    var pages = estLivre ? etapes.slice(1).map(function (e) {
      var sur = e.querySelector('.petit');
      return { sur: sur ? sur.textContent : '', titre: e.querySelector('[data-page]').textContent, textes: Array.prototype.map.call(e.querySelectorAll('p'), function (x) { return x.textContent; }) };
    }) : [];
    // Écran trop bas pour lire sur le livre : le texte reste à côté.
    var lecture = estLivre && window.matchMedia('(min-height: 30.0625em)').matches;
    if (lecture) s.classList.add('lecture');
    // Une dernière étape, sans texte, laisse au livre le temps de se refermer.
    var cloture = null;
    if (estLivre) {
      cloture = document.createElement('div');
      cloture.className = 'etape etape-fin';
      cloture.setAttribute('aria-hidden', 'true');
      etapes[etapes.length - 1].after(cloture);
      etapes.push(cloture);
    }
    var piste = document.createElement('div'), fond = document.createElement('div'), toile = document.createElement('canvas');
    fond.className = 'recit-fond';
    piste.className = 'recit-piste';
    piste.setAttribute('aria-hidden', 'true');
    fond.appendChild(toile);
    piste.appendChild(fond);
    s.prepend(piste);
    s.classList.add('en-scene');
    if (s.dataset.scene === 'expertises') etapes[2].classList.add('a-droite');
    var large = window.matchMedia('(min-width: 60.0625em), (min-aspect-ratio: 27/20)');
    var monde = null, visible = true;

    function lire() {
      var bande = large.matches || lecture ? 0 : fond.offsetHeight + (racine.classList.contains('sans-entete') ? 0 : 70);
      var y = bande + (innerHeight - bande) * 0.5, v = 0, ici = 0;
      var c = etapes.map(function (e) { var r = e.getBoundingClientRect(); if (r.top <= y) ici = etapes.indexOf(e); return r.top + r.height / 2; });
      for (var i = 0; i < c.length - 1; i++) {
        if (y >= c[i]) v = i + Math.max(0, Math.min(1, ((y - c[i]) / (c[i + 1] - c[i]) - (lecture ? 0.32 : 0.2)) / (lecture ? 0.36 : 0.6)));
      }
      etapes.forEach(function (e, n) { e.classList.toggle('ici', n === ici); });
      s.classList.toggle('referme', !!cloture && v > etapes.length - 2 + 0.02);
      if (monde) monde.etape(v, lecture && v > 0.35 ? 0 : etapes[Math.round(v)].classList.contains('a-droite') ? -1 : 1);
    }
    function renoncer() {
      if (monde) monde.marche(false);
      monde = null;
      piste.remove();
      if (cloture) { etapes.splice(etapes.indexOf(cloture), 1); cloture.remove(); cloture = null; }
      s.classList.remove('en-scene', 'lecture', 'referme');
    }
    Promise.all([import('./scenes3d.js?v=b7c24b8e'), document.fonts ? document.fonts.load('700 20px "Sofia Sans Condensed"') : 0, document.fonts && estLivre ? Promise.all([document.fonts.load('700 20px "Charm"', 'é'), document.fonts.load('600 20px "Sofia Sans Condensed"')]) : 0]).then(function (r) {
      monde = r[0][s.dataset.scene](toile, { mobile: innerWidth < 800, pages: pages, centrer: lecture, marges: function () { var b = document.querySelector('.barre'); return lecture ? [70, b ? b.offsetHeight : 0] : [0, 0]; }, cote: function () { return large.matches; }, perdu: renoncer });
      fond.classList.add('prete');
      lire();
      monde.marche(visible && !document.hidden);
    }).catch(renoncer);
    window.addEventListener('scroll', lire, { passive: true });
    window.addEventListener('resize', function () { if (monde) monde.taille(); lire(); });
    document.addEventListener('visibilitychange', function () { if (monde) monde.marche(visible && !document.hidden); });
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (monde) monde.marche(visible && !document.hidden);
    }).observe(s);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      s.addEventListener('pointermove', function (e) { if (monde) monde.souris(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
    }
    lire();
  }

  // Avancement 0 à 1 d'un élément entre deux hauteurs d'écran, relu au défilement.
  function suivre(e, debut, fin, action) {
    var attente = false;
    function lire() {
      attente = false;
      var t = (innerHeight * debut - e.getBoundingClientRect().top) / (innerHeight * (debut - fin));
      action(Math.max(0, Math.min(1, t)));
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(lire); } }
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    lire();
  }

  // Photo d'accueil : cinq bandes coulissent pour la composer, puis s'écartent au défilement. Aucun zoom.
  function bandes() {
    var photo = document.querySelector('.ouverture-photo');
    if (!photo) return;
    var img = photo.querySelector('img'), N = 5;
    function poser() {
      var pile = document.createElement('div'), liste = [];
      pile.className = 'bandes';
      pile.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < N; i++) {
        var b = document.createElement('span'), copie = new Image();
        copie.src = img.currentSrc || img.src;
        copie.alt = '';
        b.style.clipPath = 'inset(0 ' + (i === N - 1 ? '0' : 'calc(' + (80 - i * 20) + '% - 1px)') + ' 0 ' + i * 20 + '%)';
        b.appendChild(copie);
        pile.appendChild(b);
        liste.push(b);
      }
      img.after(pile);
      photo.classList.add('en-bandes');
      // Bandes en place et page en haut : on montre la photo d'un seul tenant, sans raccord.
      var fini = false;
      pile.addEventListener('animationend', function (e) { if (e.target === pile) { fini = true; lire(); } });
      function lire() {
        var r = photo.getBoundingClientRect();
        var depart = Math.min(r.top + window.scrollY, innerHeight * 0.25);
        var t = Math.max(0, Math.min(1, (depart - r.top) / r.height));
        photo.classList.toggle('repos', fini && !t);
        liste.forEach(function (b, i) { b.style.translate = t ? '0 ' + ((i % 2 ? 1 : -1) * t * (62 + i * 6)).toFixed(2) + '%' : ''; });
      }
      var attente = false;
      function demander() { if (!attente) { attente = true; requestAnimationFrame(function () { attente = false; lire(); }); } }
      window.addEventListener('scroll', demander, { passive: true });
      window.addEventListener('resize', demander);
      lire();
    }
    (img.decode ? img.decode() : Promise.resolve()).then(poser, function () { photo.classList.add('simple'); });
  }

  // Photos : des lames verticales pivotent, comme des livres que l'on remet en rayon.
  function lames() {
    var N = 7;
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (x) {
        if (!x.isIntersecting) return;
        obs.unobserve(x.target);
        var img = x.target.querySelector('img');
        img.loading = 'eager';
        function jouer() {
          var pile = document.createElement('div');
          pile.className = 'lames';
          pile.setAttribute('aria-hidden', 'true');
          for (var i = 0; i < N; i++) {
            var lame = document.createElement('span'), copie = new Image();
            copie.src = img.currentSrc || img.src;
            copie.alt = '';
            copie.style.left = -i * 100 + '%';
            lame.style.transitionDelay = i * 0.09 + 's';
            lame.appendChild(copie);
            pile.appendChild(lame);
          }
          img.parentNode.appendChild(pile);
          pile.offsetWidth;
          pile.classList.add('tourne');
          setTimeout(function () { x.target.classList.add('nette'); }, 1750);
          setTimeout(function () { pile.remove(); }, 1900);
        }
        (img.decode ? img.decode() : Promise.resolve()).then(jouer, function () { x.target.classList.add('nette'); });
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('.cadre[data-rv]:not(.fixe)').forEach(function (c) { c.classList.add('a-lames'); obs.observe(c); });
  }

  function dossiers() {
    document.querySelectorAll('.dossier').forEach(function (d) {
      suivre(d, 0.92, 0.34, function (t) { d.style.setProperty('--t', t.toFixed(3)); });
    });
  }

  // Un projecteur éclaire la dernière invitation ; il suit la souris, ou balaie au défilement.
  function projecteurs() {
    document.querySelectorAll('.projecteur').forEach(function (p) {
      var souris = false;
      suivre(p, 1, 0, function (t) { if (!souris) p.style.setProperty('--x', (8 + t * 62).toFixed(1) + '%'); });
      p.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        souris = true;
        p.style.setProperty('--x', ((e.clientX - p.getBoundingClientRect().left) / p.offsetWidth * 100).toFixed(1) + '%');
      });
      p.addEventListener('pointerleave', function () { souris = false; });
    });
  }

  // Balance en 3D : le défilement charge les plateaux, un domaine après l'autre.
  // Sans WebGL ou en économie de données, la section garde sa présentation simple.
  function justice() {
    var s = document.querySelector('.justice');
    if (!s || !peut3d()) return;
    var grille = s.querySelector('.domaines-grille'), liste = s.querySelector('.domaines');
    var domaines = Array.prototype.slice.call(s.querySelectorAll('.domaine'));
    var toile = document.createElement('canvas');
    toile.className = 'balance3d';
    toile.setAttribute('aria-hidden', 'true');
    grille.prepend(toile);
    var jauge = document.createElement('div');
    jauge.className = 'jauge';
    jauge.setAttribute('aria-hidden', 'true');
    domaines.forEach(function () { jauge.appendChild(document.createElement('i')); });
    liste.after(jauge);
    s.classList.add('en3d');
    var monde = null, visible = false, demande = false;

    function avance() {
      var r = s.getBoundingClientRect();
      return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * 3;
    }
    function lire() {
      if (!s.classList.contains('en3d')) return;
      var v = avance(), ici = Math.min(2, Math.floor(v));
      domaines.forEach(function (d, i) { d.classList.toggle('ici', i === ici); d.classList.toggle('passe', i < ici); });
      Array.prototype.forEach.call(jauge.children, function (j, i) { j.style.setProperty('--p', Math.max(0, Math.min(1, v - i)).toFixed(3)); });
      if (monde) monde.etape(s.getBoundingClientRect().top > innerHeight * 0.35 ? 0 : Math.max(0.12, v));
    }
    function renoncer() {
      var dedans = s.getBoundingClientRect().top < 0 && s.getBoundingClientRect().bottom > 0;
      if (monde) monde.marche(false);
      monde = null;
      s.classList.remove('en3d');
      toile.remove();
      jauge.remove();
      if (dedans) s.scrollIntoView({ behavior: 'instant' });
    }
    function charger() {
      if (demande) return;
      demande = true;
      import('./scenes3d.js').then(function (m) {
        monde = m.balance(toile, { mobile: innerWidth < 800, libre: function () {
          return (s.querySelector('.domaines-tete').getBoundingClientRect().top - grille.getBoundingClientRect().top) / grille.clientHeight;
        }, perdu: renoncer });
        toile.classList.add('prete');
        monde.marche(visible && !document.hidden);
        lire();
      }).catch(renoncer);
    }
    window.addEventListener('scroll', lire, { passive: true });
    window.addEventListener('resize', function () { if (monde) monde.taille(); lire(); });
    document.addEventListener('visibilitychange', function () { if (monde) monde.marche(visible && !document.hidden); });
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && window.scrollY > 40) charger();
      if (monde) monde.marche(visible && !document.hidden);
    }).observe(s);
    // Chargée une fois l'ouverture jouée, pour ne pas la ralentir.
    window.addEventListener('load', function () { setTimeout(charger, 2600); });
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      grille.addEventListener('pointermove', function (e) {
        if (monde) monde.souris(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
      });
    }
    // Au clavier, atteindre un domaine amène la scène à son étape.
    domaines.forEach(function (d, i) {
      d.addEventListener('focusin', function () {
        if (!s.classList.contains('en3d') || d.classList.contains('ici')) return;
        var r = s.getBoundingClientRect();
        window.scrollTo({ top: r.top + window.scrollY + (r.height - innerHeight) * (i + 0.6) / 3, behavior: 'instant' });
      });
    });
    lire();
  }

  // Visite : chaque photo grandit jusqu'à être traversée et découvre la pièce suivante.
  function visite() {
    var v = document.querySelector('.visite');
    if (!v) return;
    var photos = Array.prototype.slice.call(v.querySelectorAll('figure'));
    var etapes = Array.prototype.slice.call(v.querySelectorAll('.visite-etapes li'));
    var origines = ['56% 58%', '57% 56%', '76% 62%', '50% 50%'];
    var nom = document.createElement('p');
    nom.className = 'visite-nom';
    nom.setAttribute('aria-hidden', 'true');
    v.querySelector('.visite-texte').appendChild(nom);
    v.classList.add('epinglee');
    photos.forEach(function (p, i) { p.style.zIndex = String(photos.length - i); p.style.transformOrigin = origines[i]; });
    var attente = false, total = -1, avantT = 0;
    function dessiner(t) {
      attente = false;
      var r = v.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) { total = -1; return; }
      var but = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * photos.length;
      // Léger amorti : l'image suit le défilement en glissant au lieu de sauter d'un cran de molette.
      var dt = Math.min(0.05, Math.max(0.001, ((t || 0) - avantT) / 1000));
      avantT = t || 0;
      total = total < 0 || Math.abs(but - total) < 0.002 ? but : total + (but - total) * (1 - Math.exp(-dt * 9));
      if (total !== but) demander();
      photos.forEach(function (p, i) {
        var t = i === photos.length - 1 ? 0 : Math.max(0, Math.min(1, (total - i - 0.45) / 0.55));
        var doux = t * t * (3 - 2 * t);
        var avant = i === 0 ? 1 : Math.max(0, Math.min(1, (total - i + 0.55) / 0.55));
        p.style.transform = 'scale(' + ((1.12 - 0.12 * avant) * (1 + doux * doux * 2.2)).toFixed(4) + ')';
        p.style.opacity = String(1 - Math.max(0, (doux - 0.35) / 0.65));
        p.style.visibility = doux >= 1 || total < i - 0.55 ? 'hidden' : 'visible';
      });
      var ici = Math.min(photos.length - 1, Math.floor(total + 0.21));
      etapes.forEach(function (e, i) {
        e.classList.toggle('ici', i === ici);
        e.style.setProperty('--p', Math.max(0, Math.min(1, total - i)).toFixed(3));
      });
      nom.textContent = etapes[ici].textContent;
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(dessiner); } }
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    // Les photos doivent être prêtes avant d'être traversées.
    new IntersectionObserver(function (e, o) {
      if (!e[0].isIntersecting) return;
      v.querySelectorAll('img').forEach(function (i) { i.loading = 'eager'; });
      o.disconnect();
    }, { rootMargin: '100% 0px' }).observe(v);
    dessiner();
  }

  function lampes() {
    document.querySelectorAll('[data-lumiere]').forEach(function (bloc) {
      var mots = bloc.querySelectorAll('.lampe');
      function lire() {
        var r = bloc.getBoundingClientRect();
        var t = (innerHeight * 0.88 - r.top) / (innerHeight * 0.38);
        mots.forEach(function (m, i) { m.classList.toggle('lue', i < t * mots.length); });
      }
      window.addEventListener('scroll', lire, { passive: true });
      lire();
    });
  }

  // Ouverture : poussière dorée dans la lumière, et lueur sous la souris.
  function ouverture() {
    var zone = document.querySelector('.ouverture');
    if (!zone) return;
    var photo = zone.querySelector('.ouverture-photo');
    var toile = document.createElement('canvas');
    toile.className = 'poussiere';
    toile.setAttribute('aria-hidden', 'true');
    photo.appendChild(toile);
    var x = toile.getContext('2d'), l = 0, h = 0, grains = [], visible = false, actif = false;
    function taille() {
      var d = Math.min(window.devicePixelRatio || 1, 1.5);
      l = photo.clientWidth; h = photo.clientHeight;
      toile.width = l * d; toile.height = h * d;
      x.setTransform(d, 0, 0, d, 0, 0);
    }
    taille();
    window.addEventListener('resize', taille);
    for (var n = 0; n < 34; n++) grains.push({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.9, v: 0.1 + Math.random() * 0.25, f: Math.random() * 6.3 });
    function pas(t) {
      x.clearRect(0, 0, l, h);
      var entree = Math.min(1, Math.max(0, (t - 1400) / 1800));
      grains.forEach(function (g) {
        g.y -= g.v / h;
        if (g.y < -0.02) { g.y = 1.02; g.x = Math.random(); }
        var px = g.x * l + Math.sin(t / 2600 + g.f) * 16;
        x.globalAlpha = entree * (0.25 + 0.4 * Math.abs(Math.sin(t / 1900 + g.f)));
        x.fillStyle = '#ffe3a6';
        x.beginPath();
        x.arc(px, g.y * h, g.r, 0, 6.3);
        x.fill();
      });
      if (visible) requestAnimationFrame(pas); else actif = false;
    }
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !actif) { actif = true; requestAnimationFrame(pas); }
    }).observe(photo);
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var lueur = document.createElement('div');
      lueur.className = 'lueur';
      photo.appendChild(lueur);
      photo.addEventListener('pointermove', function (e) {
        var r = photo.getBoundingClientRect();
        lueur.style.transform = 'translate(' + Math.round(e.clientX - r.left) + 'px,' + Math.round(e.clientY - r.top) + 'px)';
        photo.classList.add('eclairee');
      });
      photo.addEventListener('pointerleave', function () { photo.classList.remove('eclairee'); });
    }
  }

  // Les boutons principaux se laissent légèrement attirer par la souris.
  function aimants() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('main .btn-plein').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  // Horaires en minutes, par jour (0 = dimanche). Ouagadougou est à l'heure UTC toute l'année.
  // Si les horaires changent, les modifier ici ET dans les pages.
  var HORAIRES = { 1: [540, 1140], 2: [540, 1140], 3: [540, 1140], 4: [540, 1140], 5: [540, 1140], 6: [600, 780] };

  function etatOuverture() {
    var zones = document.querySelectorAll('[data-etat]');
    if (!zones.length) return;
    var d = new Date();
    var plage = HORAIRES[d.getUTCDay()];
    var minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
    var ouvert = !!plage && minutes >= plage[0] && minutes < plage[1];
    zones.forEach(function (z) {
      z.textContent = ouvert ? 'Ouvert jusqu’à ' + plage[1] / 60 + ' h' : 'Fermé en ce moment';
      z.classList.toggle('ouvert', ouvert);
      z.hidden = false;
    });
  }

  // La carte n'est chargée que si le visiteur la demande.
  function carte() {
    var bouton = document.getElementById('charger-carte');
    if (!bouton) return;
    bouton.addEventListener('click', function () {
      var zone = bouton.closest('.carte');
      var cadre = document.createElement('iframe');
      cadre.src = 'https://www.openstreetmap.org/export/embed.html?bbox=-1.5253281%2C12.3225375%2C-1.5153281%2C12.3285375&layer=mapnik&marker=12.3255375%2C-1.5203281';
      cadre.title = 'Plan d’accès au cabinet, Patte d’Oie, Ouagadougou';
      cadre.referrerPolicy = 'strict-origin-when-cross-origin';
      cadre.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
      zone.replaceChildren(cadre);
      zone.classList.add('chargee');
    });
  }

  // Le formulaire compose un e-mail dans la messagerie du visiteur : rien n'est envoyé au site.
  function formulaire() {
    var f = document.getElementById('formulaire');
    if (!f) return;
    var pret = document.getElementById('pret');
    var apercu = document.getElementById('apercu');
    var ouvrir = document.getElementById('ouvrir-mail');
    var copier = document.getElementById('copier');
    var choix = new URLSearchParams(location.search).get('objet');
    Array.prototype.forEach.call(f.objet.options, function (o) {
      if (o.dataset.cle && o.dataset.cle === choix) f.objet.value = o.value;
    });

    function verifier(champ, texte) {
      var zone = document.getElementById(champ.id + '-erreur');
      zone.textContent = texte;
      zone.hidden = !texte;
      if (texte) champ.setAttribute('aria-invalid', 'true');
      else champ.removeAttribute('aria-invalid');
      return !texte;
    }
    function nomOk() { return verifier(f.nom, f.nom.value.trim() ? '' : 'Indiquez votre nom.'); }
    function telOk() {
      var chiffres = f.tel.value.replace(/\D/g, '');
      return verifier(f.tel, chiffres.length >= 8 ? '' : 'Indiquez un numéro d’au moins 8 chiffres, par exemple 70 00 00 00.');
    }
    f.nom.addEventListener('input', function () { if (f.nom.hasAttribute('aria-invalid')) nomOk(); });
    f.tel.addEventListener('input', function () { if (f.tel.hasAttribute('aria-invalid')) telOk(); });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = nomOk(), b = telOk();
      if (!a || !b) { (a ? f.tel : f.nom).focus(); return; }
      var sujet = 'Demande de rendez-vous : ' + f.objet.value;
      var corps = 'Bonjour,\n\nJe souhaite prendre rendez-vous avec le cabinet.\n\nNom : ' + f.nom.value.trim() +
        '\nTéléphone : ' + f.tel.value.trim() + '\nObjet : ' + f.objet.value +
        (f.message.value.trim() ? '\n\n' + f.message.value.trim() : '') + '\n\nCordialement';
      apercu.textContent = corps;
      ouvrir.href = 'mailto:' + f.dataset.email + '?subject=' + encodeURIComponent(sujet) +
        '&body=' + encodeURIComponent(corps.replace(/\n/g, '\r\n'));
      copier.textContent = 'Copier le message';
      pret.hidden = false;
      pret.focus();
      pret.scrollIntoView({ block: 'nearest' });
    });
    copier.addEventListener('click', function () {
      if (!navigator.clipboard) { copier.textContent = 'Sélectionnez le texte ci-dessus'; return; }
      navigator.clipboard.writeText(apercu.textContent).then(
        function () { copier.textContent = 'Message copié'; },
        function () { copier.textContent = 'Sélectionnez le texte ci-dessus'; }
      );
    });
  }
})();
