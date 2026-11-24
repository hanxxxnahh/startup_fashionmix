/* FashionMix – app.js
   Scroll-Szenen mit GSAP + ScrollTrigger.
   Zusammenspiel mit styles.css: Die Abschnitte kleben oben und die nächste Szene fährt darüber
   (gestapelte Karten). Beim Scrollen fliegen Texte und Bilder sichtbar herein.
   Dazu: Mini-Demo, Wartelisten-Formular, Rechtliches-Dialoge, Laufband. */
(() => {
  'use strict';

  /* ------------------------------------------------------------
     1. Hero-Titel in Wörter aufteilen (<em> bleibt erhalten)
     ------------------------------------------------------------ */
  document.querySelectorAll('[data-split]').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    let index = 0;

    const wrapWords = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              fragment.append(' ');
            } else {
              const span = document.createElement('span');
              span.className = 'word';
              span.style.setProperty('--i', index++);
              span.setAttribute('aria-hidden', 'true');
              span.textContent = part;
              fragment.append(span);
            }
          });
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          wrapWords(child);
        }
      });
    };

    wrapWords(el);
  });

  /* ------------------------------------------------------------
     2. Kopfzeile: kräftigerer Hintergrund nach etwas Scrollen
     ------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const updateHeader = () =>
    header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------
     3. Hover: Lichtkegel folgt dem Cursor, Team-Karten neigen sich leicht
     ------------------------------------------------------------ */
  document
    .querySelectorAll('.vision, .steps li, .stat-card, .benefit-card, .team-card')
    .forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    });

  if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    document.querySelectorAll('.team-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty('--ry', `${px * 8}deg`);
        card.style.setProperty('--rx', `${-py * 8}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    });
  }

  /* ------------------------------------------------------------
     4. Laufband: Inhalt verdoppeln, damit die Schleife nahtlos läuft
     ------------------------------------------------------------ */
  document.querySelectorAll('.marquee-track').forEach((track) => {
    [...track.children].forEach((child) => track.appendChild(child.cloneNode(true)));
  });

  /* ------------------------------------------------------------
     5. Szenen-Stapel: Abschnitte, die höher als der Bildschirm sind,
        müssen weiter oben kleben, damit man ihr Ende noch sieht.
     ------------------------------------------------------------ */
  const scenes = [
    '.hero', '.problem', '.showcase', '.benefits', '.how', '.outfits',
    '.demo', '.about', '.team', '.roadmap', '.faq', '.cta',
  ]
    .map((selector) => document.querySelector(selector))
    .filter(Boolean);

  const updateStickyTops = () => {
    const vh = window.innerHeight;
    scenes.forEach((scene) => {
      scene.style.top = `${Math.min(0, vh - scene.offsetHeight)}px`;
    });
  };
  updateStickyTops();
  window.addEventListener('resize', updateStickyTops);
  if ('ResizeObserver' in window) {
    let timer;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        updateStickyTops();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      }, 150);
    });
    scenes.forEach((scene) => observer.observe(scene));
  }

  /* ------------------------------------------------------------
     6. Anker-Links: Angeheftete Abschnitte kennen ihre "normale"
        Position nicht, deshalb berechnen wir sie selbst.
     ------------------------------------------------------------ */
  const naturalTop = (scene) => {
    let y = 0;
    for (const s of scenes) {
      if (s === scene) break;
      y += s.offsetHeight;
    }
    return y;
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href').slice(1);

    if (id === '' || id === 'top') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;
    const scene = scenes.includes(target) ? target : scenes.find((s) => s.contains(target));
    if (!scene) return;

    event.preventDefault();
    window.scrollTo({ top: naturalTop(scene), behavior: 'smooth' });
  });

  /* ------------------------------------------------------------
     7. Mini-Demo: Outfit zusammenstellen
     ------------------------------------------------------------ */
  const demo = document.querySelector('[data-demo]');
  if (demo) {
    const slots = {
      top: demo.querySelector('.look-top'),
      bottom: demo.querySelector('.look-bottom'),
      shoes: demo.querySelector('.look-shoes'),
    };
    const nameEl = demo.querySelector('.demo-look-name');
    const heart = demo.querySelector('.demo-heart');
    const heartLabel = demo.querySelector('.demo-heart-label');
    const vibeNames = {
      casual: 'Casual Look',
      cozy: 'Gemütlicher Look',
      street: 'Street Look',
      sommer: 'Sommer Look',
      chic: 'Chic Look',
      smart: 'Smart Look',
    };
    const chosen = {};

    const setHeart = (saved) => {
      heart.setAttribute('aria-pressed', String(saved));
      heartLabel.textContent = saved ? 'Gespeichert' : 'Speichern';
    };

    const updateName = () => {
      const counts = {};
      Object.values(chosen).forEach((vibe) => { counts[vibe] = (counts[vibe] || 0) + 1; });
      const [vibe, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
      nameEl.textContent = count >= 2 ? vibeNames[vibe] : 'Mix & Match';
    };

    const select = (button, animate = true) => {
      const slot = button.dataset.slot;
      demo.querySelectorAll(`.demo-option[data-slot="${slot}"]`).forEach((option) => {
        option.setAttribute('aria-pressed', String(option === button));
      });

      const target = slots[slot];
      target.innerHTML = button.querySelector('svg').outerHTML;
      target.style.setProperty('--c', button.style.getPropertyValue('--c'));
      target.classList.remove('is-swap');
      if (animate) {
        void target.offsetWidth; // Animation neu starten
        target.classList.add('is-swap');
      }

      chosen[slot] = button.dataset.vibe;
      updateName();
      setHeart(false);
    };

    demo.querySelectorAll('.demo-option').forEach((button) => {
      button.addEventListener('click', () => select(button));
    });

    demo.querySelector('.demo-shuffle').addEventListener('click', () => {
      Object.keys(slots).forEach((slot) => {
        const options = [...demo.querySelectorAll(`.demo-option[data-slot="${slot}"]`)];
        select(options[Math.floor(Math.random() * options.length)]);
      });
    });

    heart.addEventListener('click', () => setHeart(heart.getAttribute('aria-pressed') !== 'true'));

    Object.keys(slots).forEach((slot) => {
      select(demo.querySelector(`.demo-option[data-slot="${slot}"]`), false);
    });
  }

  /* ------------------------------------------------------------
     8. Warteliste
     ------------------------------------------------------------ */
  const form = document.getElementById('waitlist-form');
  if (form) {
    const status = form.querySelector('.waitlist-status');
    const email = form.querySelector('input[type="email"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = email.value.trim();

      if (!value || !email.checkValidity()) {
        status.textContent = 'Bitte gib eine gültige E-Mail-Adresse ein.';
        email.focus();
        return;
      }

      // Solange in der action-URL noch das Platzhalter-"x" steht, läuft es über das Mailprogramm
      if (/\/x\/?$/.test(form.action)) {
        const subject = encodeURIComponent('Early Access FashionMix');
        const body = encodeURIComponent(`Bitte nehmt mich auf die Warteliste auf: ${value}`);
        window.location.href = `mailto:fashionmixxxx@gmail.com?subject=${subject}&body=${body}`;
        status.textContent = 'Dein Mailprogramm öffnet sich. Sende die Nachricht ab, dann bist du dabei.';
        return;
      }

      status.textContent = 'Einen Moment …';
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error(String(response.status));
        form.reset();
        status.textContent = 'Danke! Du bist auf der Warteliste.';
      } catch (error) {
        status.textContent = 'Das hat leider nicht geklappt. Bitte versuche es später noch einmal.';
      }
    });
  }

  /* ------------------------------------------------------------
     9. Impressum und Datenschutz (Dialoge)
     ------------------------------------------------------------ */
  document.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const dialog = document.getElementById(button.dataset.open);
      if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    });
  });
  document.querySelectorAll('dialog.legal').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close(); // Klick auf den Hintergrund
    });
    const close = dialog.querySelector('[data-close]');
    if (close) close.addEventListener('click', () => dialog.close());
  });

  /* ------------------------------------------------------------
     10. GSAP (wird übersprungen, falls GSAP nicht geladen wurde)
     ------------------------------------------------------------ */
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  /* Karten mit Hover-Effekt bekommen eine unsichtbare Hülle.
     Die Hülle übernimmt den Einflug, so bleibt der Hover-Effekt der Karte unberührt. */
  const wrap = (el) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'fly';
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
    return wrapper;
  };
  gsap.utils.toArray('.media, .vision, .stat-card, .team-card, .benefit-card').forEach(wrap);

  /* Navigation: aktuellen Abschnitt hervorheben */
  ['funktionen', 'demo', 'ueber-uns', 'faq'].forEach((id) => {
    const section = document.getElementById(id);
    const link = document.querySelector(`.header-nav a[href="#${id}"]`);
    if (!section || !link) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => link.classList.toggle('is-active', self.isActive),
    });
  });

  const mm = gsap.matchMedia();

  // Nur animieren, wenn der Besucher NICHT "Bewegung reduzieren" eingestellt hat
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const wide = window.matchMedia('(min-width: 821px)').matches;
    const dx = wide ? 1 : 0; // seitlicher Einflug nur auf breiten Bildschirmen

    /* Lesefortschritt ganz oben */
    gsap.to('.progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.3,
      },
    });

    /* Hero: Hintergrund-Glows driften langsam */
    gsap.to('.hero-glow-green', { x: '6vw', y: '5vh', duration: 16, ease: 'sine.inOut', repeat: -1, yoyo: true });
    gsap.to('.hero-glow-blue', { x: '-6vw', y: '-4vh', duration: 19, ease: 'sine.inOut', repeat: -1, yoyo: true });

    /* Hero: Inhalt schwebt nach oben und verblasst, während die nächste Szene darüber fährt */
    gsap.to('.hero-content', {
      yPercent: -14,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.problem', start: 'top 95%', end: 'top 25%', scrub: true },
    });
    gsap.to('.scroll-cue', {
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=180', scrub: true },
    });

    /* ----------------------------------------------------------
       SZENEN-ÜBERGANG
       Die nächste Szene fährt über die aktuelle. Die aktuelle weicht dabei
       zurück: sie wird kleiner und dunkler.
       ---------------------------------------------------------- */
    scenes.forEach((scene, i) => {
      const next = scenes[i + 1];
      if (!next) return;
      gsap.set(scene, { transformOrigin: '50% 0%' });
      gsap.to(scene, {
        scale: 0.92,
        '--dim': 0.6,
        ease: 'none',
        scrollTrigger: {
          trigger: next,
          start: 'top bottom',
          end: 'top top',
          scrub: true,
        },
      });
    });

    /* ----------------------------------------------------------
       EINFLUG DER KOMPONENTEN
       Jedes Element ist an die Scroll-Position gekoppelt: Es startet weit
       entfernt, unscharf und unsichtbar und gleitet beim Scrollen an seinen
       Platz (und beim Hochscrollen wieder zurück). Spätere Elemente einer
       Gruppe legen einen weiteren Weg zurück, deshalb kommen sie nacheinander.
       ---------------------------------------------------------- */
    const flyIn = (targets, from, options = {}) => {
      const { start = 104, end = 58, spread = 0.35, blur = 10, scrub = 0.8 } = options;
      gsap.utils.toArray(targets).forEach((el, i) => {
        const k = 1 + i * spread;
        gsap.fromTo(
          el,
          {
            opacity: 0,
            x: (from.x || 0) * k,
            y: (from.y || 0) * k,
            scale: from.scale ?? 1,
            filter: `blur(${blur}px)`,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: `top ${start}%`,
              end: `top ${end}%`,
              scrub,
            },
          }
        );
      });
    };

    // Problem
    flyIn('.problem .eyebrow, .problem .section-title, .problem .lead', { y: 130 }, { spread: 0.45 });
    flyIn('.problem .fly', { y: 220, scale: 0.92 }, { spread: 0.3, end: 52 });

    // Vorschau-Szene
    flyIn('.showcase-head .eyebrow, .showcase-title', { y: 110 }, { spread: 0.5 });
    flyIn('.marquee', { y: 90 }, { start: 112, end: 80 });

    // Vorteile
    flyIn('.benefits .eyebrow, .benefits .section-title, .benefits .lead', { y: 130 }, { spread: 0.45 });
    flyIn('.benefits .fly', { y: 200, scale: 0.92 }, { spread: 0.25, end: 52 });

    // So funktioniert's: Bild von links, Text von rechts
    flyIn('.how .fly', { x: -260 * dx, y: wide ? 40 : 160, scale: 0.9 }, { end: 50, blur: 14 });
    flyIn('.how .split-text > :not(.steps)', { x: 180 * dx, y: wide ? 30 : 120 }, { spread: 0.3 });
    flyIn('.how .steps li', { x: 140 * dx, y: wide ? 0 : 70 }, { spread: 0.25, start: 108, end: 70 });

    // Outfits: Text von links, Bild von rechts
    flyIn('.outfits .split-text > *', { x: -180 * dx, y: wide ? 30 : 120 }, { spread: 0.3 });
    flyIn('.outfits .fly', { x: 260 * dx, y: wide ? 40 : 160, scale: 0.9 }, { end: 50, blur: 14 });

    // Demo: Text von links, Karte von rechts
    flyIn('.demo-text > *', { x: -180 * dx, y: wide ? 30 : 100 }, { spread: 0.3 });
    flyIn('.demo-card', { x: 240 * dx, y: wide ? 40 : 140, scale: 0.92 }, { end: 52, blur: 14 });

    // Über uns: Kopf von links, Absätze steigen nacheinander auf, Vision-Karte mit Zoom
    flyIn('.about .eyebrow, .about .section-title, .about-lead', { x: -120 * dx, y: wide ? 40 : 90 }, { spread: 0.35 });
    flyIn('.about .prose p', { y: 110 }, { spread: 0.12, start: 108, end: 72 });
    flyIn('.about .fly', { y: 200, scale: 0.9 }, { end: 62 });

    // Team
    flyIn('.team .eyebrow, .team .section-title, .team .lead', { y: 130 }, { spread: 0.45 });
    flyIn('.team .fly', { y: 220, scale: 0.92 }, { spread: 0.3, end: 52 });

    // Roadmap
    flyIn('.roadmap .eyebrow, .roadmap .section-title, .roadmap .lead', { y: 130 }, { spread: 0.45 });
    flyIn('.roadmap-step', { y: 130 }, { spread: 0.3 });

    // FAQ
    flyIn('.faq-head > *', { x: -140 * dx, y: wide ? 30 : 90 }, { spread: 0.3 });
    flyIn('.faq-item', { y: 100 }, { spread: 0.18, start: 108, end: 66 });

    // Abschluss
    flyIn('.cta-title, .cta-sub, .waitlist', { y: 120 }, { spread: 0.5, end: 52 });

    /* Vorschau-Bild wächst von 94 % auf 100 % (styles.css liest --s) */
    gsap.fromTo(
      '[data-scale-on-scroll]',
      { '--s': 0.94 },
      {
        '--s': 1,
        ease: 'none',
        scrollTrigger: { trigger: '.showcase-stage', start: 'top 100%', end: 'top 40%', scrub: true },
      }
    );

    /* Info-Karten poppen auf und schweben danach leicht */
    const chips = gsap.utils.toArray('.chip');
    if (chips.length) {
      gsap.set(chips, { opacity: 0, y: 24, scale: 0.92 });
      gsap.to(chips, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.9,
        delay: 0.2,
        ease: 'power3.out',
        stagger: 0.18,
        scrollTrigger: { trigger: '.showcase-stage', start: 'top 70%', once: true },
      });
      chips.forEach((chip, i) => {
        gsap.to(chip, { yPercent: -10, duration: 3 + i * 0.8, ease: 'sine.inOut', repeat: -1, yoyo: true });
      });
    }

    /* Zahlen zählen hoch: alles mit data-count="…" (z. B. "42 Teile" und später die Zahlen im Problem-Abschnitt) */
    gsap.utils.toArray('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count);
      if (Number.isNaN(target)) return;
      const decimals = (String(el.dataset.count).split('.')[1] || '').length;
      const state = { value: 0 };
      el.textContent = (0).toFixed(decimals);
      gsap.to(state, {
        value: target,
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => { el.textContent = state.value.toFixed(decimals); },
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      });
    });

    /* Bilder in den Rahmen zoomen beim Scrollen langsam heraus */
    gsap.utils.toArray('.media img').forEach((img) => {
      gsap.fromTo(
        img,
        { scale: 1.12 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom 40%', scrub: true },
        }
      );
    });

    /* Abschluss: Stoff-Hintergrund driftet langsam */
    gsap.fromTo(
      '.cta-fabric',
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true },
      }
    );

    /* Button-Pfeil rutscht beim Hover nach vorne */
    document.querySelectorAll('.button').forEach((btn) => {
      const arrow = btn.querySelector('svg');
      if (!arrow) return;
      const move = (x) => gsap.to(arrow, { x, duration: 0.3, ease: 'power2.out' });
      btn.addEventListener('mouseenter', () => move(4));
      btn.addEventListener('mouseleave', () => move(0));
      btn.addEventListener('focus', () => move(4));
      btn.addEventListener('blur', () => move(0));
    });
  });

  /* Nach dem Laden aller Bilder die Positionen neu berechnen */
  window.addEventListener('load', () => {
    updateStickyTops();
    ScrollTrigger.refresh();
  });
})();