/* FashionMix – app.js
   Subtle, elegant animations with GSAP + ScrollTrigger.
   Works together with the existing styles.css (hero word animation, header, showcase scale). */
(() => {
  'use strict';

  /* ------------------------------------------------------------
     1. Hero title: split into words
        (the fade-in itself is handled by the CSS in styles.css)
     ------------------------------------------------------------ */
  document.querySelectorAll('[data-split]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.style.setProperty('--i', i);
      span.setAttribute('aria-hidden', 'true');
      span.textContent = word;
      el.append(span, ' ');
    });
  });

  /* ------------------------------------------------------------
     2. Header gets its blurred background after a little scrolling
        (independent of GSAP, so it always works)
     ------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const updateHeader = () =>
    header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------
     3. GSAP animations (skipped if GSAP didn't load)
     ------------------------------------------------------------ */
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  // Only animate if the visitor has NOT asked for reduced motion
  mm.add('(prefers-reduced-motion: no-preference)', () => {

    /* Header slides in softly on load */
    gsap.from('.header-inner', {
      y: -16,
      opacity: 0,
      duration: 0.9,
      delay: 0.2,
      ease: 'power3.out',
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

    /* Hero: title floats up and fades while scrolling away */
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

    /* App preview: grows from 92% to 100% as it scrolls into view
       (styles.css reads the custom property --s) */
    gsap.fromTo(
      '[data-scale-on-scroll]',
      { '--s': 0.92 },
      {
        '--s': 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '.showcase',
          start: 'top 85%',
          end: 'top 25%',
          scrub: true,
        },
      }
    );

    /* Content reveal: fade + gentle rise, grouped so elements that
       appear together animate one after another */
    const revealItems = gsap.utils.toArray(
      [
        '.section-title',
        '.lead',
        '.body',
        '.about-lead',
        '.prose p',
        '.vision',
        '.benefits-image',
        '.media',
        '.cta-title',
        '.cta-sub',
        '.cta .button',
      ].join(',')
    );

    gsap.set(revealItems, { opacity: 0, y: 32 });

    ScrollTrigger.batch(revealItems, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.12,
          overwrite: true,
          clearProps: 'transform,opacity', // hands control back to CSS (hover etc.)
        }),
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