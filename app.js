/* FashionMix – app.js
   Subtle, elegant animations with GSAP + ScrollTrigger.
   Works together with styles.css (hero intro, header, showcase scale, hover effects). */
(() => {
  'use strict';

  /* ------------------------------------------------------------
     1. Hero title: split into words
        (the fade-in itself is handled by the CSS in styles.css)
        Keeps inner tags such as <em> intact.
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
     2. Header: stronger background after a little scrolling
        (independent of GSAP, so it always works)
     ------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const updateHeader = () =>
    header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------
     3. Hover spotlight: a soft light follows the cursor on cards
        (CSS reads --mx / --my)
     ------------------------------------------------------------ */
  document.querySelectorAll('.vision, .steps li').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });

  /* ------------------------------------------------------------
     4. GSAP animations (skipped if GSAP didn't load)
     ------------------------------------------------------------ */
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  /* Cards with a hover effect get a neutral wrapper. The wrapper does the
     scroll fly-in, so GSAP never touches the card's own transform and the
     CSS hover effects keep working. */
  const wrap = (el) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'fly';
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
    return wrapper;
  };
  const mediaItems = gsap.utils.toArray('.media').map((el) => ({
    target: wrap(el),
    reverse: Boolean(el.closest('.split-reverse')),
  }));
  const visionTargets = gsap.utils.toArray('.vision').map(wrap);

  /* Highlight the nav link of the section currently in view */
  ['funktionen', 'ueber-uns'].forEach((id) => {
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

  // Only animate if the visitor has NOT asked for reduced motion
  mm.add('(prefers-reduced-motion: no-preference)', () => {

    /* Reading progress bar at the very top */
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

    /* Hero: background glows drift very slowly */
    gsap.to('.hero-glow-green', {
      x: '6vw', y: '5vh', duration: 16,
      ease: 'sine.inOut', repeat: -1, yoyo: true,
    });
    gsap.to('.hero-glow-blue', {
      x: '-6vw', y: '-4vh', duration: 19,
      ease: 'sine.inOut', repeat: -1, yoyo: true,
    });

    /* Hero: content floats up and fades while scrolling away */
    gsap.to('.hero-content', {
      yPercent: -10,
      opacity: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: '65% top',
        scrub: true,
      },
    });

    /* Hero: scroll cue fades out as soon as the visitor scrolls */
    gsap.to('.scroll-cue', {
      opacity: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: '+=180',
        scrub: true,
      },
    });

    /* ----------------------------------------------------------
       SECTION TRANSITIONS
       Every new section "opens up": it starts a little narrower with
       rounder corners and widens while it slides in. At the same time the
       previous section is dimmed slightly, so the sections feel like
       stacked cards.
       ---------------------------------------------------------- */
    const stack = ['.showcase', '.benefits', '.how', '.outfits', '.about', '.cta']
      .map((selector) => document.querySelector(selector))
      .filter(Boolean);

    stack.forEach((section, i) => {
      if (section.matches('.section, .cta')) {
        gsap.fromTo(
          section,
          { clipPath: 'inset(0px 4% 0px 4% round 72px 72px 0px 0px)' },
          {
            clipPath: 'inset(0px 0% 0px 0% round 40px 40px 0px 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 98%',
              end: 'top 50%',
              scrub: true,
            },
          }
        );

        /* Light glint runs once along the top edge when the section arrives */
        gsap.fromTo(
          section,
          { '--sweep': '-25%' },
          {
            '--sweep': '125%',
            duration: 1.8,
            ease: 'power2.inOut',
            scrollTrigger: { trigger: section, start: 'top 75%', once: true },
          }
        );
      }

      const previous = stack[i - 1];
      if (previous) {
        gsap.fromTo(
          previous,
          { '--dim': 0 },
          {
            '--dim': 0.25,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 95%',
              end: 'top 25%',
              scrub: true,
            },
          }
        );
      }
    });

    /* ----------------------------------------------------------
       APP PREVIEW
       ---------------------------------------------------------- */

    /* Grows from 94% to 100% while scrolling into view
       (styles.css reads the custom property --s) */
    gsap.fromTo(
      '[data-scale-on-scroll]',
      { '--s': 0.94 },
      {
        '--s': 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '.showcase-stage',
          start: 'top 90%',
          end: 'top 35%',
          scrub: true,
        },
      }
    );

    /* Info chips pop in, then float gently */
    const chips = gsap.utils.toArray('.chip');
    if (chips.length) {
      gsap.set(chips, { opacity: 0, y: 24, scale: 0.92 });
      gsap.to(chips, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.9,
        delay: 0.3,
        ease: 'power3.out',
        stagger: 0.18,
        scrollTrigger: { trigger: '.showcase-stage', start: 'top 65%', once: true },
      });
      // yPercent is independent of y, so both tweens can run together
      chips.forEach((chip, i) => {
        gsap.to(chip, {
          yPercent: -10,
          duration: 3 + i * 0.8,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        });
      });
    }

    /* "42 Teile" counts up */
    const counter = document.querySelector('[data-count]');
    if (counter) {
      const target = Number(counter.dataset.count) || 0;
      const state = { value: 0 };
      counter.textContent = '0';
      gsap.to(state, {
        value: target,
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => { counter.textContent = Math.round(state.value); },
        scrollTrigger: { trigger: '.showcase-stage', start: 'top 70%', once: true },
      });
    }

    /* ----------------------------------------------------------
       FLY-IN WHILE SCROLLING
       Text and images are tied to the scroll position: they glide in
       while the visitor scrolls and glide back out when scrolling up.
       Texts come from below or from the side, images from the side.
       ---------------------------------------------------------- */
    const wide = window.innerWidth > 820; // sideways movement only on wide screens

    const flyWithScroll = (targets, from, options = {}) => {
      const { start = 'top 98%', end = 'top 62%', scrub = 0.7 } = options;
      gsap.utils.toArray(targets).forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, ...from },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              // clamp() keeps the range reachable for elements near the end of the page
              start: `clamp(${start})`,
              end: `clamp(${end})`,
              scrub,
            },
          }
        );
      });
    };

    // Headings and texts that stand alone: rise from below
    flyWithScroll(
      '.showcase-head .eyebrow, .showcase-title, .benefits .eyebrow, .benefits .section-title, ' +
      '.benefits .lead, .about .eyebrow, .about .section-title, .about-lead, .prose p, ' +
      '.cta-title, .cta-sub, .cta .button',
      { y: 70 }
    );

    // Two-column sections: text and picture glide in from opposite sides
    flyWithScroll('.split:not(.split-reverse) .split-text > :not(.steps)', { x: wide ? 90 : 0, y: wide ? 20 : 60 });
    flyWithScroll('.split-reverse .split-text > *', { x: wide ? -90 : 0, y: wide ? 20 : 60 });
    flyWithScroll('.steps li', { x: wide ? 70 : 0, y: wide ? 0 : 40 });

    mediaItems.forEach(({ target, reverse }) => {
      flyWithScroll(
        target,
        { x: wide ? (reverse ? 160 : -160) : 0, y: wide ? 20 : 70, scale: 0.95 },
        { end: 'top 55%' }
      );
    });

    // Large cards: rise with a soft zoom
    flyWithScroll('.benefits-image', { y: 90, scale: 0.92 }, { end: 'top 55%' });
    visionTargets.forEach((target) => {
      flyWithScroll(target, { y: 80, scale: 0.96 }, { end: 'top 55%' });
    });

    /* Images inside the rounded frames: slow, subtle zoom-out while scrolling */
    gsap.utils.toArray('.media img').forEach((img) => {
      gsap.fromTo(
        img,
        { scale: 1.1 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: img,
            start: 'top bottom',
            end: 'bottom 40%',
            scrub: true,
          },
        }
      );
    });

    /* Closing section: fabric background drifts slowly */
    gsap.fromTo(
      '.cta-fabric',
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: '.cta',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );

    /* Button arrow nudges forward on hover / keyboard focus */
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

  /* Lazy-loaded images change the page height, so recalculate once everything is loaded */
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();