/* ============================================================
   THORNFIELD & ASSOCIATES — MAIN SCRIPT
   Vanilla JS, no dependencies
   ============================================================ */

'use strict';

/* ── Helper: query shorthand ─────────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));


/* ============================================================
   1. NAVBAR — scroll shadow + mobile toggle
   ============================================================ */
(function initNavbar() {
  const navbar   = $('#navbar');
  const toggle   = $('#navToggle');
  const menu     = $('#navMenu');
  const spans    = $$('span', toggle);

  /* Add shadow class once user scrolls past 10 px */
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 10);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); /* run once on load in case page reloads mid-scroll */

  /* Hamburger → X animation */
  const openMenu = () => {
    menu.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true');
    spans[0].style.transform = 'rotate(45deg) translate(4.5px, 4.5px)';
    spans[1].style.opacity   = '0';
    spans[2].style.transform = 'rotate(-45deg) translate(4.5px, -4.5px)';
  };

  const closeMenu = () => {
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    spans[0].style.transform = '';
    spans[1].style.opacity   = '';
    spans[2].style.transform = '';
  };

  toggle.addEventListener('click', () => {
    menu.classList.contains('open') ? closeMenu() : openMenu();
  });

  /* Close menu when any nav link is clicked */
  $$('.nav-link').forEach(link => link.addEventListener('click', closeMenu));

  /* Close menu on outside click */
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('open') && !navbar.contains(e.target)) {
      closeMenu();
    }
  });
})();


/* ============================================================
   2. SMOOTH SCROLL — offset for fixed navbar height
   ============================================================ */
(function initSmoothScroll() {
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;

    const targetId = anchor.getAttribute('href');
    if (targetId === '#') return;

    const target = $(targetId);
    if (!target) return;

    e.preventDefault();

    const navH   = $('#navbar').offsetHeight;
    const top    = target.getBoundingClientRect().top + window.scrollY - navH;

    window.scrollTo({ top, behavior: 'smooth' });
  });
})();


/* ============================================================
   3. SCROLL REVEAL — Intersection Observer with stagger
   ============================================================ */
(function initScrollReveal() {
  const elements = $$('.reveal');
  if (!elements.length) return;

  /* Group elements by parent so siblings stagger in sequence */
  const parentMap = new Map();

  elements.forEach(el => {
    const key = el.parentElement;
    if (!parentMap.has(key)) parentMap.set(key, []);
    parentMap.get(key).push(el);
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const el       = entry.target;
      const siblings = parentMap.get(el.parentElement) || [el];
      const idx      = siblings.indexOf(el);

      /* Stagger delay: 100 ms per sibling index */
      setTimeout(() => {
        el.classList.add('visible');
      }, idx * 100);

      observer.unobserve(el);
    });
  }, {
    threshold:  0.12,
    rootMargin: '0px 0px -50px 0px'
  });

  elements.forEach(el => observer.observe(el));
})();


/* ============================================================
   4. COUNTER ANIMATION — triggered once by IntersectionObserver
   ============================================================ */
(function initCounters() {
  const counters = $$('.stat-number[data-target]');
  if (!counters.length) return;

  const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);

  const animateCounter = (el) => {
    const target   = parseInt(el.dataset.target, 10);
    const suffix   = el.dataset.suffix || '';
    const duration = 1800; /* ms */
    const start    = performance.now();

    const tick = (now) => {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const value    = Math.round(easeOutQuad(progress) * target);

      /* Format with locale separator for thousands */
      el.textContent = value.toLocaleString() + suffix;

      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.4 });

  counters.forEach(el => {
    el.textContent = '0';
    observer.observe(el);
  });
})();


/* ============================================================
   5. TESTIMONIALS SLIDER — prev / next / dots / autoplay
   ============================================================ */
(function initTestimonials() {
  const slides  = $$('.t-slide');
  const dots    = $$('.t-dot');
  const prevBtn = $('#tPrev');
  const nextBtn = $('#tNext');

  if (!slides.length) return;

  let current  = 0;
  let autoplay = null;

  const show = (idx) => {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    dots[current].setAttribute('aria-selected', 'false');

    current = (idx + slides.length) % slides.length;

    slides[current].classList.add('active');
    dots[current].classList.add('active');
    dots[current].setAttribute('aria-selected', 'true');
  };

  const startAuto = () => {
    autoplay = setInterval(() => show(current + 1), 5500);
  };

  const stopAuto = () => {
    clearInterval(autoplay);
    autoplay = null;
  };

  /* Restart timer after manual interaction */
  const manualShow = (idx) => {
    stopAuto();
    show(idx);
    startAuto();
  };

  prevBtn.addEventListener('click', () => manualShow(current - 1));
  nextBtn.addEventListener('click', () => manualShow(current + 1));

  dots.forEach(dot => {
    dot.addEventListener('click', () => manualShow(parseInt(dot.dataset.idx, 10)));
  });

  /* Pause on hover */
  const wrapper = $('.testimonial-wrapper');
  if (wrapper) {
    wrapper.addEventListener('mouseenter', stopAuto);
    wrapper.addEventListener('mouseleave', startAuto);
  }

  /* Touch / swipe support */
  let touchStartX = 0;
  const track = $('#testimonialTrack');

  if (track) {
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) < 40) return; /* ignore micro-swipes */
      manualShow(dx < 0 ? current + 1 : current - 1);
    }, { passive: true });
  }

  startAuto();
})();


/* ============================================================
   6. CONTACT FORM — validation + mock submission
   ============================================================ */
(function initContactForm() {
  const form    = $('#contactForm');
  const success = $('#formSuccess');

  if (!form || !success) return;

  /* Simple inline validation feedback */
  const showError = (input, msg) => {
    let err = input.parentElement.querySelector('.field-error');
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      err.style.cssText = 'display:block;margin-top:.3rem;font-size:.75rem;color:#DC2626;';
      input.parentElement.appendChild(err);
    }
    err.textContent = msg;
    input.style.borderColor = '#DC2626';
  };

  const clearError = (input) => {
    const err = input.parentElement.querySelector('.field-error');
    if (err) err.remove();
    input.style.borderColor = '';
  };

  const validate = () => {
    let ok = true;

    const name  = $('#fullName', form);
    const email = $('#email', form);
    const msg   = $('#message', form);

    clearError(name);
    clearError(email);
    clearError(msg);

    if (!name.value.trim()) {
      showError(name, 'Please enter your full name.');
      ok = false;
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email.value.trim())) {
      showError(email, 'Please enter a valid email address.');
      ok = false;
    }

    if (msg.value.trim().length < 10) {
      showError(msg, 'Please provide a brief description (min. 10 characters).');
      ok = false;
    }

    return ok;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!validate()) return;

    const btn  = form.querySelector('.btn-submit');
    const orig = btn.innerHTML;

    btn.disabled   = true;
    btn.innerHTML  = 'Sending&hellip;';

    /* Simulate network latency */
    setTimeout(() => {
      form.style.display    = 'none';
      success.classList.add('visible');
      btn.disabled  = false;
      btn.innerHTML = orig;
    }, 1300);
  });

  /* Live clear errors on input */
  $$('input, textarea', form).forEach(field => {
    field.addEventListener('input', () => clearError(field));
  });
})();


/* ============================================================
   7. ACTIVE NAV HIGHLIGHT — update link as sections scroll into view
   ============================================================ */
(function initActiveNav() {
  const sections = $$('section[id]');
  const links    = $$('.nav-link');

  if (!sections.length || !links.length) return;

  const setActive = () => {
    const scrollY = window.scrollY;
    const navH    = $('#navbar').offsetHeight;
    let   current = '';

    sections.forEach(sec => {
      const top    = sec.offsetTop - navH - 40;
      const bottom = top + sec.offsetHeight;
      if (scrollY >= top && scrollY < bottom) {
        current = sec.getAttribute('id');
      }
    });

    links.forEach(link => {
      const matches = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('active', matches);
    });
  };

  window.addEventListener('scroll', setActive, { passive: true });
  setActive();
})();


/* ============================================================
   8. BUTTON RIPPLE — subtle click feedback on .btn elements
   ============================================================ */
(function initRipple() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    /* Avoid ripple on disabled buttons */
    if (btn.disabled) return;

    const rect   = btn.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height) * 1.8;
    const x      = e.clientX - rect.left - size / 2;
    const y      = e.clientY - rect.top  - size / 2;

    const ripple = document.createElement('span');
    ripple.style.cssText = `
      position:absolute;
      width:${size}px;height:${size}px;
      top:${y}px;left:${x}px;
      border-radius:50%;
      background:rgba(255,255,255,0.25);
      transform:scale(0);
      animation:rippleAnim .55s linear forwards;
      pointer-events:none;
    `;

    /* Inject keyframes once */
    if (!document.querySelector('#rippleStyle')) {
      const style = document.createElement('style');
      style.id = 'rippleStyle';
      style.textContent = '@keyframes rippleAnim{to{transform:scale(1);opacity:0;}}';
      document.head.appendChild(style);
    }

    /* btn needs relative positioning (already set via .btn) */
    btn.style.position = 'relative';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 560);
  });
})();
