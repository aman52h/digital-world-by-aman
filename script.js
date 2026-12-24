/* ==========================================================================
   DIGITAL WORLD BY AMAN — Interactive Frontend Logic (ES6+, Zero Deps)
   ========================================================================== */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CONTACT_EMAIL = 'pixelcraftbyaman@outlook.com';

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  const formatINR = (value) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(value));

  const formatCompactINR = (value) => {
    if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(2)}Cr`;
    if (value >= 100_000) return `₹${(value / 100_000).toFixed(2)}L`;
    return formatINR(value);
  };

  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toastText');
    if (!toast || !toastText) return;
    toastText.textContent = msg;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => {
        if (!toast.classList.contains('is-visible')) toast.hidden = true;
      }, 260);
    }, 2600);
  }

  function animateValue(el, from, to, duration, formatter) {
    if (!el) return;
    if (prefersReducedMotion || Math.abs(to - from) < 0.001) {
      el.textContent = formatter(to);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatter(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Scroll Progress Hairline, Header State & Playbook Rail
     ------------------------------------------------------------------------ */
  const scrollProgress = document.getElementById('scrollProgress');
  const siteHeader = document.getElementById('siteHeader');
  const playbookTimeline = document.getElementById('playbookTimeline');
  const playbookProgress = document.getElementById('playbookProgress');
  const playbookSteps = playbookTimeline
    ? Array.from(playbookTimeline.querySelectorAll('.playbook-step'))
    : [];
  const navLinks = Array.from(document.querySelectorAll('.header-nav .nav-link'));
  const observedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? { link, el: document.getElementById(id) } : null;
    })
    .filter(Boolean);

  let ticking = false;
  function updateOnScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

    if (scrollProgress) {
      scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', scrollTop > 24);
    }

    // Playbook scroll-linked progress rail
    if (playbookTimeline && playbookProgress) {
      const rect = playbookTimeline.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.68;
      const progress = Math.min(1, Math.max(0, (triggerY - rect.top) / rect.height));
      playbookProgress.style.transform = `scaleY(${progress.toFixed(4)})`;

      playbookSteps.forEach((step) => {
        const sRect = step.getBoundingClientRect();
        step.classList.toggle('is-reached', sRect.top + 36 <= triggerY);
      });
    }

    // Active header link highlight
    const probeY = scrollTop + 180;
    let activeLink = null;
    for (const item of observedSections) {
      if (item.el && item.el.offsetTop <= probeY) {
        activeLink = item.link;
      }
    }
    navLinks.forEach((l) => l.classList.toggle('is-active', l === activeLink));

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateOnScroll);
      }
    },
    { passive: true }
  );
  updateOnScroll();

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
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

  /* ------------------------------------------------------------------------
     Staggered Scroll Reveals & Animated Metric Counters
     ------------------------------------------------------------------------ */
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const parent = el.parentElement;
          if (parent) {
            const siblings = Array.from(parent.children).filter((c) =>
              c.classList.contains('reveal')
            );
            const idx = siblings.indexOf(el);
            if (idx > 0 && idx < 6) {
              el.style.transitionDelay = `${idx * 65}ms`;
            }
          }
          el.classList.add('is-visible');
          obs.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  }

  // Counters
  const counters = Array.from(document.querySelectorAll('.counter'));
  if (counters.length && !prefersReducedMotion && 'IntersectionObserver' in window) {
    const counterObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseFloat(el.dataset.target || '0');
          const decimals = parseInt(el.dataset.decimals || '0', 10);
          animateValue(el, 0, target, 1250, (v) => v.toFixed(decimals));
          obs.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((c) => counterObs.observe(c));
  }

  /* ------------------------------------------------------------------------
     Cursor-Tracking Radial Spotlight Hover Glow
     ------------------------------------------------------------------------ */
  const spotlightCards = Array.from(document.querySelectorAll('.spotlight-card'));
  if (!prefersReducedMotion) {
    spotlightCards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Interactive ROI / Growth Calculator (#roi-lab)
     ------------------------------------------------------------------------ */
  const spendSlider = document.getElementById('spendSlider');
  const spendDisplay = document.getElementById('spendDisplay');
  const upliftToggle = document.getElementById('upliftToggle');
  const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
  const channelBtns = Array.from(document.querySelectorAll('.segment-btn'));

  const roiMonthlyRev = document.getElementById('roiMonthlyRev');
  const roiDeltaLine = document.getElementById('roiDeltaLine');
  const roiRoas = document.getElementById('roiRoas');
  const roiLift = document.getElementById('roiLift');
  const roiAnnual = document.getElementById('roiAnnual');
  const roiBaseLabel = document.getElementById('roiBaseLabel');
  const roiTargetLabel = document.getElementById('roiTargetLabel');
  const roiBaseBar = document.getElementById('roiBaseBar');
  const roiTargetBar = document.getElementById('roiTargetBar');

  const CHANNEL_MODELS = {
    'full-funnel': { label: 'Full-Funnel Mix', baseRoas: 4.6, unmanagedRoas: 3.5 },
    dtc: { label: 'DTC Meta + Google', baseRoas: 4.9, unmanagedRoas: 3.4 },
    b2b: { label: 'B2B LinkedIn + Search', baseRoas: 3.8, unmanagedRoas: 2.6 },
  };

  let roiState = {
    spend: 300000,
    channel: 'full-funnel',
    upliftOn: true,
    prevMonthly: 0,
    prevRoas: 0,
    prevAnnual: 0,
  };

  function updateROI(animate = true) {
    if (!spendSlider) return;
    const min = Number(spendSlider.min);
    const max = Number(spendSlider.max);
    const pct = ((roiState.spend - min) / (max - min)) * 100;
    spendSlider.style.setProperty('--fill', `${pct.toFixed(1)}%`);

    if (spendDisplay) spendDisplay.textContent = formatINR(roiState.spend);

    presetBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.spend) === roiState.spend);
    });

    const model = CHANNEL_MODELS[roiState.channel] || CHANNEL_MODELS['full-funnel'];
    const upliftFactor = roiState.upliftOn ? 1.28 : 1.0;
    const projectedRoas = model.baseRoas * upliftFactor;
    const baselineRev = roiState.spend * model.unmanagedRoas;
    const projectedRev = roiState.spend * projectedRoas;
    const annualImpact = projectedRev * 12;
    const deltaMonthly = projectedRev - baselineRev;
    const liftPct = ((projectedRev - baselineRev) / baselineRev) * 100;

    if (animate) {
      animateValue(roiMonthlyRev, roiState.prevMonthly || projectedRev * 0.85, projectedRev, 420, formatINR);
      animateValue(roiRoas, roiState.prevRoas || projectedRoas * 0.9, projectedRoas, 420, (v) => `${v.toFixed(1)}×`);
      animateValue(roiAnnual, roiState.prevAnnual || annualImpact * 0.85, annualImpact, 460, formatCompactINR);
    } else {
      if (roiMonthlyRev) roiMonthlyRev.textContent = formatINR(projectedRev);
      if (roiRoas) roiRoas.textContent = `${projectedRoas.toFixed(1)}×`;
      if (roiAnnual) roiAnnual.textContent = formatCompactINR(annualImpact);
    }

    if (roiLift) roiLift.textContent = `+${Math.round(liftPct)}%`;
    if (roiDeltaLine) {
      roiDeltaLine.textContent = `+${formatINR(deltaMonthly)}/mo vs. typical ${model.unmanagedRoas.toFixed(1)}× unmanaged baseline`;
    }
    if (roiBaseLabel) roiBaseLabel.textContent = `${formatINR(baselineRev)}/mo`;
    if (roiTargetLabel) roiTargetLabel.textContent = `${formatINR(projectedRev)}/mo`;

    const baseWidth = Math.max(12, Math.min(100, (baselineRev / projectedRev) * 100));
    if (roiBaseBar) roiBaseBar.style.width = `${baseWidth.toFixed(1)}%`;
    if (roiTargetBar) roiTargetBar.style.width = '100%';

    roiState.prevMonthly = projectedRev;
    roiState.prevRoas = projectedRoas;
    roiState.prevAnnual = annualImpact;
  }

  spendSlider?.addEventListener('input', () => {
    roiState.spend = Number(spendSlider.value);
    updateROI(false);
  });
  spendSlider?.addEventListener('change', () => updateROI(true));

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.spend);
      roiState.spend = val;
      if (spendSlider) spendSlider.value = String(val);
      updateROI(true);
    });
  });

  channelBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      channelBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', String(active));
      });
      roiState.channel = btn.dataset.channel || 'full-funnel';
      updateROI(true);
    });
  });

  upliftToggle?.addEventListener('click', () => {
    roiState.upliftOn = !roiState.upliftOn;
    upliftToggle.classList.toggle('is-on', roiState.upliftOn);
    upliftToggle.setAttribute('aria-checked', String(roiState.upliftOn));
    updateROI(true);
  });

  updateROI(false);

  /* ------------------------------------------------------------------------
     Case Studies Data, Filtering & Modal
     ------------------------------------------------------------------------ */
  const CASE_STUDIES = {
    aura: {
      id: 'aura',
      title: 'Aura Botanics',
      category: 'DTC & E-COM · CREATIVE',
      timeframe: '90-Day Engagement · Paid Social, Creative & CRO',
      image: 'assets/case-aura.jpg',
      alt: 'Aura Botanics botanical skincare campaign creative',
      goalTag: 'Creative Studio',
      metrics: [
        { val: '+284%', lbl: 'Revenue Growth' },
        { val: '5.4×', lbl: 'Blended ROAS' },
        { val: '+37%', lbl: 'Checkout CVR' },
      ],
      challenge:
        'Aura Botanics plateaued at ₹12L/month in ad spend as rising Meta CPMs and generic studio photography pushed customer acquisition cost past first-order profitability.',
      strategy:
        'We replaced fragmented ad sets with a consolidated Advantage+ structure fueled by 18 creator-led hook variants per month, introduced a 45-second skin routine quiz lander, and synced server-side CAPI events to optimize for high-margin bundles.',
      channels: [
        { name: 'Meta Reels & Advantage+', share: 58, note: '58% Spend · 5.8× ROAS' },
        { name: 'Google Shopping & PMax', share: 26, note: '26% Spend · 5.2× ROAS' },
        { name: 'Creator Whitelisting & Lifecycle', share: 16, note: '16% Spend · +41% LTV' },
      ],
    },
    nexus: {
      id: 'nexus',
      title: 'Nexus Cloud',
      category: 'B2B SAAS · PERFORMANCE',
      timeframe: '120-Day Sprint · LinkedIn ABM, Search & Attribution',
      image: 'assets/case-nexus.jpg',
      alt: 'Nexus Cloud B2B SaaS growth telemetry visual',
      goalTag: 'Paid Acquisition',
      metrics: [
        { val: '3.6×', lbl: 'Qualified Pipeline' },
        { val: '−41%', lbl: 'Blended CAC' },
        { val: '96%', lbl: 'CRM Match Rate' },
      ],
      challenge:
        'Nexus Cloud was spending heavily on gated PDF downloads that inflated MQL volume while starving sales reps of qualified enterprise demo requests.',
      strategy:
        'We wired offline CRM opportunity stages directly into Google Ads and LinkedIn Campaign Manager, shifted spend toward high-intent comparison search terms and founder thought-leadership ads, and rebuilt interactive product demo landing pages.',
      channels: [
        { name: 'High-Intent Google Search', share: 48, note: '48% Spend · 4.1× Pipe/Cost' },
        { name: 'LinkedIn ABM & Thought Leadership', share: 38, note: '38% Spend · Enterprise SQLs' },
        { name: 'CRO Demo Pages & Retargeting', share: 14, note: '14% Spend · +52% Show Rate' },
      ],
    },
    kinetics: {
      id: 'kinetics',
      title: 'Kinetics Mobility',
      category: 'PERFORMANCE · CREATIVE',
      timeframe: '60-Day Product Launch · Full-Funnel Demand',
      image: 'assets/case-kinetics.jpg',
      alt: 'Kinetics Mobility electric vehicle launch visual',
      goalTag: 'Full-Funnel Scale',
      metrics: [
        { val: '18.4K', lbl: 'Leads in 60 Days' },
        { val: '4.9×', lbl: 'Launch ROAS' },
        { val: '19 Days', lbl: 'Ahead of Sellout' },
      ],
      challenge:
        'Launching a new electric urban commuter required turning cold awareness into deposit-backed pre-orders inside a tight 60-day pre-launch window.',
      strategy:
        'We architected a two-phase waitlist funnel—pairing high-energy motion teasers on YouTube and Reels with city-targeted reservation search ads, urgency-driven email drops, and real-time cohort pacing across metro launch hubs.',
      channels: [
        { name: 'Meta Reels & Teaser Sprints', share: 44, note: '44% Spend · ₹180 CPL' },
        { name: 'YouTube In-Stream & Shorts', share: 32, note: '32% Spend · 3.1M Views' },
        { name: 'Metro Search & Email Launch', share: 24, note: '24% Spend · 4.9× ROAS' },
      ],
    },
  };
  const CASE_ORDER = ['aura', 'nexus', 'kinetics'];

  const casesGrid = document.getElementById('casesGrid');
  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.filter || 'all';
      filterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });

      let visibleCount = 0;
      caseCards.forEach((card) => {
        const cats = (card.dataset.categories || '').split(' ');
        const match = filter === 'all' || cats.includes(filter);
        card.hidden = !match;
        if (match) {
          visibleCount += 1;
          card.classList.add('is-visible');
        }
      });

      if (casesGrid) {
        casesGrid.classList.toggle('is-filtered', filter !== 'all' && visibleCount < caseCards.length);
      }
    });
  });

  // Case Study Modal
  const caseModal = document.getElementById('caseModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalCategory = document.getElementById('modalCategory');
  const modalImg = document.getElementById('modalImg');
  const modalTitle = document.getElementById('modalTitle');
  const modalTimeframe = document.getElementById('modalTimeframe');
  const modalMetrics = document.getElementById('modalMetrics');
  const modalChallenge = document.getElementById('modalChallenge');
  const modalStrategy = document.getElementById('modalStrategy');
  const modalChannels = document.getElementById('modalChannels');
  const modalAuditCta = document.getElementById('modalAuditCta');
  const modalPrev = document.getElementById('modalPrev');
  const modalNext = document.getElementById('modalNext');

  let activeCaseId = null;
  let lastFocusedCard = null;

  function renderCaseModal(caseId) {
    const data = CASE_STUDIES[caseId];
    if (!data) return;
    activeCaseId = caseId;

    if (modalCategory) modalCategory.textContent = data.category;
    if (modalImg) {
      modalImg.src = data.image;
      modalImg.alt = data.alt;
    }
    if (modalTitle) modalTitle.textContent = data.title;
    if (modalTimeframe) modalTimeframe.textContent = data.timeframe;
    if (modalChallenge) modalChallenge.textContent = data.challenge;
    if (modalStrategy) modalStrategy.textContent = data.strategy;

    if (modalMetrics) {
      modalMetrics.innerHTML = data.metrics
        .map(
          (m) => `
          <div class="modal-metric-box">
            <div class="modal-metric-box__val">${m.val}</div>
            <div class="modal-metric-box__lbl">${m.lbl}</div>
          </div>`
        )
        .join('');
    }

    if (modalChannels) {
      modalChannels.innerHTML = data.channels
        .map(
          (ch) => `
          <div class="ch-row">
            <div class="ch-row__meta">
              <span>${ch.name}</span>
              <span>${ch.note}</span>
            </div>
            <div class="ch-row__track">
              <div class="ch-row__fill" style="width:${ch.share}%;"></div>
            </div>
          </div>`
        )
        .join('');
    }

    if (modalAuditCta) {
      modalAuditCta.dataset.goal = data.goalTag;
    }
  }

  function openCaseModal(caseId, triggerEl) {
    if (!caseModal) return;
    lastFocusedCard = triggerEl || document.activeElement;
    renderCaseModal(caseId);
    caseModal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose?.focus();
  }

  function closeCaseModal() {
    if (!caseModal || caseModal.hidden) return;
    caseModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedCard && typeof lastFocusedCard.focus === 'function') {
      lastFocusedCard.focus();
    }
    activeCaseId = null;
  }

  function stepCaseModal(dir) {
    if (!activeCaseId) return;
    const idx = CASE_ORDER.indexOf(activeCaseId);
    const nextIdx = (idx + dir + CASE_ORDER.length) % CASE_ORDER.length;
    renderCaseModal(CASE_ORDER[nextIdx]);
  }

  caseCards.forEach((card) => {
    const id = card.dataset.caseId;
    card.addEventListener('click', () => openCaseModal(id, card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCaseModal(id, card);
      }
    });
  });

  modalClose?.addEventListener('click', closeCaseModal);
  modalBackdrop?.addEventListener('click', closeCaseModal);
  modalPrev?.addEventListener('click', () => stepCaseModal(-1));
  modalNext?.addEventListener('click', () => stepCaseModal(1));
  modalAuditCta?.addEventListener('click', () => {
    const targetGoal = modalAuditCta.dataset.goal;
    closeCaseModal();
    if (targetGoal) {
      document.querySelectorAll('.goal-pill').forEach((pill) => {
        if (pill.dataset.goal === targetGoal) {
          pill.classList.add('is-selected');
          pill.setAttribute('aria-pressed', 'true');
        }
      });
    }
  });

  // Global keyboard shortcuts (Escape + Case Modal arrows)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (caseModal && !caseModal.hidden) {
        closeCaseModal();
      } else if (mobileDrawer?.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    } else if (caseModal && !caseModal.hidden) {
      if (e.key === 'ArrowRight') stepCaseModal(1);
      if (e.key === 'ArrowLeft') stepCaseModal(-1);
    }
  });

  /* ------------------------------------------------------------------------
     Testimonials Carousel
     ------------------------------------------------------------------------ */
  const carouselEl = document.getElementById('testimonialCarousel');
  const testSlides = Array.from(document.querySelectorAll('.testimonial-slide'));
  const testDotsWrap = document.getElementById('testimonialDots');
  const testPrev = document.getElementById('testPrev');
  const testNext = document.getElementById('testNext');
  let activeSlide = 0;
  let touchStartX = 0;

  if (testDotsWrap && testSlides.length) {
    testDotsWrap.innerHTML = testSlides
      .map(
        (_, i) =>
          `<button type="button" class="carousel-dot${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" aria-label="Go to testimonial ${i + 1}"></button>`
      )
      .join('');
  }
  const testDots = Array.from(document.querySelectorAll('.carousel-dot'));

  function goToSlide(index) {
    if (!testSlides.length) return;
    activeSlide = (index + testSlides.length) % testSlides.length;
    testSlides.forEach((s, i) => s.classList.toggle('is-active', i === activeSlide));
    testDots.forEach((d, i) => {
      d.classList.toggle('is-active', i === activeSlide);
      d.setAttribute('aria-selected', String(i === activeSlide));
    });
  }

  testPrev?.addEventListener('click', () => goToSlide(activeSlide - 1));
  testNext?.addEventListener('click', () => goToSlide(activeSlide + 1));
  testDots.forEach((dot, i) => dot.addEventListener('click', () => goToSlide(i)));

  carouselEl?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goToSlide(activeSlide + 1);
    if (e.key === 'ArrowLeft') goToSlide(activeSlide - 1);
  });

  carouselEl?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );
  carouselEl?.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 48) {
        goToSlide(dx < 0 ? activeSlide + 1 : activeSlide - 1);
      }
    },
    { passive: true }
  );

  // Subtle auto-advance with pause on hover / focus
  let carouselPaused = false;
  carouselEl?.addEventListener('mouseenter', () => (carouselPaused = true));
  carouselEl?.addEventListener('mouseleave', () => (carouselPaused = false));
  carouselEl?.addEventListener('focusin', () => (carouselPaused = true));
  carouselEl?.addEventListener('focusout', () => (carouselPaused = false));
  if (!prefersReducedMotion && testSlides.length > 1) {
    setInterval(() => {
      if (!carouselPaused) goToSlide(activeSlide + 1);
    }, 6800);
  }

  /* ------------------------------------------------------------------------
     FAQ Accordion
     ------------------------------------------------------------------------ */
  const faqList = document.getElementById('faqList');
  if (faqList) {
    const triggers = Array.from(faqList.querySelectorAll('.faq-trigger'));
    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const panelId = btn.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        const expanded = btn.getAttribute('aria-expanded') === 'true';

        // Close others for crisp editorial cadence
        triggers.forEach((other) => {
          if (other === btn) return;
          other.setAttribute('aria-expanded', 'false');
          const oid = other.getAttribute('aria-controls');
          const op = oid ? document.getElementById(oid) : null;
          op?.classList.remove('is-open');
        });

        btn.setAttribute('aria-expanded', String(!expanded));
        panel?.classList.toggle('is-open', !expanded);
      });
    });
  }

  /* ------------------------------------------------------------------------
     One-Click Copy Email + Toast
     ------------------------------------------------------------------------ */
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyBtnLabel = document.getElementById('copyBtnLabel');

  copyEmailBtn?.addEventListener('click', async () => {
    const email = copyEmailBtn.dataset.email || CONTACT_EMAIL;
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
    }

    if (copied) {
      if (copyBtnLabel) copyBtnLabel.textContent = 'Copied!';
      showToast(`Copied ${email}`);
      setTimeout(() => {
        if (copyBtnLabel) copyBtnLabel.textContent = 'Copy';
      }, 2000);
    } else {
      showToast(`Email: ${email}`);
    }
  });

  /* ------------------------------------------------------------------------
     Growth Audit Inquiry Form Validation & Confirmation
     ------------------------------------------------------------------------ */
  const auditForm = document.getElementById('auditForm');
  const fullName = document.getElementById('fullName');
  const workEmail = document.getElementById('workEmail');
  const websiteUrl = document.getElementById('websiteUrl');
  const monthlyBudget = document.getElementById('monthlyBudget');
  const message = document.getElementById('message');
  const goalPills = Array.from(document.querySelectorAll('.goal-pill'));
  const formSuccess = document.getElementById('formSuccess');
  const formSuccessMsg = document.getElementById('formSuccessMsg');
  const mailtoDraftLink = document.getElementById('mailtoDraftLink');
  const resetFormBtn = document.getElementById('resetFormBtn');

  const errors = {
    fullName: document.getElementById('errFullName'),
    workEmail: document.getElementById('errWorkEmail'),
    websiteUrl: document.getElementById('errWebsiteUrl'),
    monthlyBudget: document.getElementById('errMonthlyBudget'),
    goals: document.getElementById('errGoals'),
    message: document.getElementById('errMessage'),
  };

  goalPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const selected = pill.classList.toggle('is-selected');
      pill.setAttribute('aria-pressed', String(selected));
      if (errors.goals) errors.goals.textContent = '';
    });
  });

  function setFieldError(inputEl, errEl, msg) {
    if (errEl) errEl.textContent = msg;
    if (inputEl) inputEl.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function validateForm() {
    let valid = true;
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const nameVal = fullName?.value.trim() || '';
    if (nameVal.length < 2) {
      setFieldError(fullName, errors.fullName, 'Please enter your name.');
      valid = false;
    } else {
      setFieldError(fullName, errors.fullName, '');
    }

    const emailVal = workEmail?.value.trim() || '';
    if (!emailRe.test(emailVal)) {
      setFieldError(workEmail, errors.workEmail, 'Please enter a valid work email.');
      valid = false;
    } else {
      setFieldError(workEmail, errors.workEmail, '');
    }

    const urlVal = websiteUrl?.value.trim() || '';
    if (urlVal) {
      try {
        const normalized = /^https?:\/\//i.test(urlVal) ? urlVal : `https://${urlVal}`;
        new URL(normalized);
        setFieldError(websiteUrl, errors.websiteUrl, '');
      } catch {
        setFieldError(websiteUrl, errors.websiteUrl, 'Enter a valid URL (e.g., https://brand.com).');
        valid = false;
      }
    } else {
      setFieldError(websiteUrl, errors.websiteUrl, '');
    }

    const budgetVal = monthlyBudget?.value || '';
    if (!budgetVal) {
      setFieldError(monthlyBudget, errors.monthlyBudget, 'Select your monthly ad budget range.');
      valid = false;
    } else {
      setFieldError(monthlyBudget, errors.monthlyBudget, '');
    }

    const chosenGoals = goalPills
      .filter((p) => p.classList.contains('is-selected'))
      .map((p) => p.dataset.goal);
    if (chosenGoals.length === 0) {
      if (errors.goals) errors.goals.textContent = 'Select at least one growth goal.';
      valid = false;
    } else if (errors.goals) {
      errors.goals.textContent = '';
    }

    const msgVal = message?.value.trim() || '';
    if (msgVal.length < 12) {
      setFieldError(message, errors.message, 'Share at least a brief sentence (12+ characters).');
      valid = false;
    } else {
      setFieldError(message, errors.message, '');
    }

    return { valid, nameVal, emailVal, urlVal, budgetVal, chosenGoals, msgVal };
  }

  auditForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = validateForm();
    if (!res.valid) {
      const firstInvalid = auditForm.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      showToast('Please check the highlighted fields.');
      return;
    }

    const subject = encodeURIComponent(`Growth Audit Request — ${res.nameVal} (${res.budgetVal})`);
    const body = encodeURIComponent(
      [
        `Name: ${res.nameVal}`,
        `Work Email: ${res.emailVal}`,
        `Website: ${res.urlVal || 'Not provided'}`,
        `Monthly Ad Budget: ${res.budgetVal}`,
        `Goals: ${res.chosenGoals.join(', ')}`,
        '',
        'Biggest Growth Bottleneck:',
        res.msgVal,
      ].join('\n')
    );

    if (mailtoDraftLink) {
      mailtoDraftLink.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    }
    if (formSuccessMsg) {
      formSuccessMsg.textContent = `Thanks, ${res.nameVal}! Your ${res.budgetVal} growth audit brief (${res.chosenGoals.join(', ')}) is ready. Click below to open your pre-filled email draft to Aman.`;
    }

    auditForm.hidden = true;
    if (formSuccess) formSuccess.hidden = false;
    showToast('Growth audit brief ready!');
  });

  // Clear inline errors live
  [fullName, workEmail, websiteUrl, monthlyBudget, message].forEach((input) => {
    input?.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validateForm();
    });
  });

  resetFormBtn?.addEventListener('click', () => {
    auditForm?.reset();
    if (monthlyBudget) monthlyBudget.value = '₹75,000 – ₹1,50,000 / mo';
    goalPills.forEach((p, idx) => {
      const sel = idx === 0;
      p.classList.toggle('is-selected', sel);
      p.setAttribute('aria-pressed', String(sel));
    });
    Object.values(errors).forEach((el) => {
      if (el) el.textContent = '';
    });
    [fullName, workEmail, websiteUrl, monthlyBudget, message].forEach((el) =>
      el?.removeAttribute('aria-invalid')
    );
    if (formSuccess) formSuccess.hidden = true;
    if (auditForm) auditForm.hidden = false;
    fullName?.focus();
  });

  /* ------------------------------------------------------------------------
     Pricing Plan CTAs → Pre-select Matching Budget Option in Contact Form
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.pricing-cta[data-budget-select]').forEach((cta) => {
    cta.addEventListener('click', () => {
      const targetBudget = cta.dataset.budgetSelect;
      if (monthlyBudget && targetBudget) {
        monthlyBudget.value = targetBudget;
        monthlyBudget.setAttribute('aria-invalid', 'false');
        if (errors.monthlyBudget) errors.monthlyBudget.textContent = '';
        showToast(`Selected retainer tier: ${targetBudget}`);
      }
    });
  });

  /* ------------------------------------------------------------------------
     Editorial Blog Category Filtering (Cards link to standalone blog/*.html)
     ------------------------------------------------------------------------ */
  const blogGrid = document.getElementById('blogGrid');
  const blogFilterPills = Array.from(document.querySelectorAll('.blog-filter-pill'));
  const blogCards = Array.from(document.querySelectorAll('.blog-card'));

  blogFilterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const filter = pill.dataset.blogFilter || 'all';
      blogFilterPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-pressed', String(active));
      });

      let visibleCount = 0;
      blogCards.forEach((card) => {
        const cat = card.dataset.blogCategory || '';
        const match = filter === 'all' || cat === filter;
        card.hidden = !match;
        if (match) {
          visibleCount += 1;
          card.classList.add('is-visible');
        }
      });

      if (blogGrid) {
        blogGrid.classList.toggle('is-filtered', filter !== 'all' && visibleCount < blogCards.length);
      }
    });
  });

  /* ------------------------------------------------------------------------
     Live IST Clock & Back to Top
     ------------------------------------------------------------------------ */
  const istClock = document.getElementById('istClock');
  function updateISTClock() {
    if (!istClock) return;
    try {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(now);
      istClock.textContent = `${formatted} IST`;
    } catch {
      istClock.textContent = 'IST (UTC+5:30)';
    }
  }
  updateISTClock();
  setInterval(updateISTClock, 1000);

  const backToTop = document.getElementById('backToTop');
  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
})();
