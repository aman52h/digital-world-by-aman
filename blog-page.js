/* ==========================================================================
   DIGITAL WORLD BY AMAN — Standalone Blog Article Page Script (ES6+, Zero Deps)
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Live Reading Progress Bar & Header Glass State */
  const scrollProgress = document.getElementById('scrollProgress');
  const siteHeader = document.getElementById('siteHeader');
  const articleEl = document.getElementById('articleContent');

  let ticking = false;
  function updateReadingState() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollTop > 24);
    }

    if (scrollProgress) {
      let ratio = 0;
      if (articleEl) {
        const rect = articleEl.getBoundingClientRect();
        const total = Math.max(1, articleEl.offsetHeight - window.innerHeight * 0.55);
        ratio = Math.min(1, Math.max(0, (window.innerHeight * 0.25 - rect.top) / total));
      } else {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      }
      scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateReadingState);
      }
    },
    { passive: true }
  );
  updateReadingState();

  /* Mobile Navigation Drawer */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerClose = document.getElementById('drawerClose');

  function setDrawerOpen(open) {
    if (!mobileDrawer || !drawerBackdrop || !menuToggle) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    if (open) {
      drawerBackdrop.hidden = false;
      requestAnimationFrame(() => {
        drawerBackdrop.classList.add('is-open');
        mobileDrawer.classList.add('is-open');
      });
      document.body.style.overflow = 'hidden';
      drawerClose?.focus();
    } else {
      drawerBackdrop.classList.remove('is-open');
      mobileDrawer.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!mobileDrawer.classList.contains('is-open')) drawerBackdrop.hidden = true;
      }, 300);
      menuToggle.focus();
    }
  }

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setDrawerOpen(!isOpen);
  });
  drawerClose?.addEventListener('click', () => setDrawerOpen(false));
  drawerBackdrop?.addEventListener('click', () => setDrawerOpen(false));
  mobileDrawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setDrawerOpen(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileDrawer?.classList.contains('is-open')) {
      setDrawerOpen(false);
    }
  });

  /* Smooth Scroll Reveals (never hide tall article content on load) */
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  const immediateEls = Array.from(
    document.querySelectorAll('.article-hero__inner, .article-hero-frame, .article-prose')
  );
  immediateEls.forEach((el) => el.classList.add('is-visible'));

  const remainingReveals = revealItems.filter((el) => !el.classList.contains('is-visible'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    remainingReveals.forEach((el) => el.classList.add('is-visible'));
  } else if (remainingReveals.length) {
    const obs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px -12px 0px' }
    );
    remainingReveals.forEach((el) => obs.observe(el));
  }

  /* Cursor-Tracking Spotlight Glow */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  /* Live IST Clock */
  const istClock = document.getElementById('istClock');
  function updateISTClock() {
    if (!istClock) return;
    try {
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
      istClock.textContent = `${formatted} IST`;
    } catch {
      istClock.textContent = 'IST (UTC+5:30)';
    }
  }
  updateISTClock();
  setInterval(updateISTClock, 1000);

  /* Smooth Back to Top */
  const backToTop = document.getElementById('backToTop');
  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
})();
