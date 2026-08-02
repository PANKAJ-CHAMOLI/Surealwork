'use strict';

/* ================================================================
   REALIZM STUDIO — MAIN PUBLIC SITE JS
   GSAP ScrollTrigger animations + dynamic content rendering
   ================================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const data = getData();

  initCustomCursor();
  initNavbar();
  initMobileMenu();
  renderHeroImages(data.heroImages);
  renderWork(data.channels);
  renderUGC(data.ugcVideos);
  renderPricing(data.pricing);
  renderContact(data.contact);
  initLightbox();
  initCounters();
  initContactForm();

  // Init GSAP after a tiny delay to ensure layout is stable
  requestAnimationFrame(() => {
    requestAnimationFrame(initGSAP);
  });
});

/* ── Custom Cursor ─────────────────────────────────────────────── */
function initCustomCursor() {
  // Skip on touch devices
  if (window.matchMedia('(pointer: coarse)').matches) return;

  document.body.classList.add('has-custom-cursor');
  const cursor = document.querySelector('.cursor');
  const ring   = document.querySelector('.cursor-ring');
  if (!cursor || !ring) return;

  let mouseX = 0, mouseY = 0;
  let ringX  = 0, ringY  = 0;
  let frame;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.classList.add('visible');
    ring.classList.add('visible');
    cursor.style.left = mouseX + 'px';
    cursor.style.top  = mouseY + 'px';
  });

  (function animateRing() {
    ringX += (mouseX - ringX) * 0.11;
    ringY += (mouseY - ringY) * 0.11;
    ring.style.left = ringX + 'px';
    ring.style.top  = ringY + 'px';
    frame = requestAnimationFrame(animateRing);
  })();

  document.querySelectorAll('a, button, .video-card, .channel-tab, .social-pill')
    .forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('enlarged');
        ring.classList.add('enlarged');
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('enlarged');
        ring.classList.remove('enlarged');
      });
    });

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('visible');
    ring.classList.remove('visible');
  });
}

/* ── Navbar ────────────────────────────────────────────────────── */
function initNavbar() {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 60);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ── Mobile Menu ───────────────────────────────────────────────── */
function initMobileMenu() {
  const hamburger = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');
  if (!hamburger || !mobileNav) return;

  hamburger.addEventListener('click', () => {
    const isOpen = hamburger.classList.toggle('open');
    mobileNav.classList.toggle('open', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  mobileNav.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileNav.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

/* ── Render Hero Images ────────────────────────────────────────── */
function renderHeroImages(images) {
  const track = document.getElementById('hero-carousel-track');
  if (!track || !images || images.length === 0) return;

  // We duplicate the images to create a seamless infinite scroll loop
  const duplicated = [...images, ...images, ...images];
  track.innerHTML = duplicated.map(img => `
    <img src="${img.url}" class="hero-carousel-img" alt="Hero featured image" loading="lazy">
  `).join('');
}

/* ── Render Work (Video Channels) ──────────────────────────────── */
function renderWork(channels) {
  if (!channels || channels.length === 0) return;

  const gridEl  = document.getElementById('videos-grid');
  if (!gridEl) return;

  // Flatten all videos from all channels into a single array
  const allVideos = [];
  channels.forEach(ch => {
    ch.videos.forEach(v => {
      allVideos.push({
        ...v,
        channelName: ch.name
      });
    });
  });

  if (allVideos.length === 0) {
    gridEl.innerHTML = `<div class="videos-empty">No videos available.</div>`;
    return;
  }

  gridEl.innerHTML = allVideos.map((v, i) => `
    <div class="video-card"
      data-vid="${v.youtubeId}"
      data-title="${v.title.replace(/"/g, '&quot;')}"
      role="button" tabindex="0"
      aria-label="Play ${v.title}"
    >
      <div class="video-thumb-wrap">
        <img
          src="https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg"
          alt="${v.title}"
          class="video-thumb"
          loading="lazy"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        >
        <div class="video-thumb-fallback">▶</div>
        <div class="video-overlay">
          <div class="play-circle">
            <svg width="22" height="22" viewBox="0 0 22 22">
              <path d="M7 5l12 6-12 6V5z"/>
            </svg>
          </div>
        </div>
      </div>
      <div class="video-info">
        <div class="video-title">${v.title}</div>
        <div class="video-subtext">${v.subtext || v.channelName}</div>
      </div>
    </div>
  `).join('');

  // Bind click + keyboard
  gridEl.querySelectorAll('.video-card').forEach(card => {
    const open = () => openLightbox(card.dataset.vid, card.dataset.title);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(); });
  });
}

/* ── Render UGC Videos ─────────────────────────────────────────── */
function renderUGC(ugcVideos) {
  const gridEl = document.getElementById('ugc-grid');
  if (!gridEl) return;

  if (!ugcVideos || ugcVideos.length === 0) {
    gridEl.innerHTML = `<div class="ugc-empty">No UGC videos yet.</div>`;
    return;
  }

  gridEl.innerHTML = ugcVideos.map(v => `
    <div class="ugc-card"
      data-vid="${v.youtubeId}"
      data-title="${(v.title || '').replace(/"/g, '&quot;')}"
      role="button" tabindex="0"
      aria-label="Play ${v.title}"
    >
      <div class="ugc-thumb-wrap">
        <img
          src="https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg"
          alt="${v.title}"
          class="ugc-thumb"
          loading="lazy"
          onerror="this.style.display='none'"
        >
        <div class="ugc-overlay">
          <div class="play-circle">
            <svg width="22" height="22" viewBox="0 0 22 22">
              <path d="M7 5l12 6-12 6V5z" fill="#000"/>
            </svg>
          </div>
        </div>
      </div>
      <div class="ugc-info">
        <div class="ugc-title">${v.title}</div>
        ${v.subtext ? `<div class="ugc-subtext">${v.subtext}</div>` : ''}
      </div>
    </div>
  `).join('');

  gridEl.querySelectorAll('.ugc-card').forEach(card => {
    const open = () => openLightbox(card.dataset.vid, card.dataset.title);
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') open(); });
  });
}

/* ── Render Pricing ─────────────────────────────────────────────── */
function renderPricing(pricing) {
  const section = document.getElementById('pricing');
  const grid    = document.getElementById('pricing-grid');
  if (!section || !grid) return;

  if (!pricing || !pricing.visible) {
    section.classList.add('pricing-hidden');
    return;
  }
  section.classList.remove('pricing-hidden');

  const checkSVG = `<svg width="10" height="10" viewBox="0 0 10 10" fill="none">
    <path d="M1.5 5l2.5 2.5 5-5" stroke="currentColor" stroke-width="1.5"
      stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  grid.innerHTML = pricing.plans.map(plan => `
    <div class="pricing-card ${plan.popular ? 'popular' : ''}">
      <div class="plan-tag-row">
        <div class="plan-name">${plan.name}</div>
        ${plan.tag ? `<div class="plan-tag">${plan.tag}</div>` : ''}
      </div>
      <div class="plan-price">
        ${plan.price}
      </div>
      <a href="#contact" class="btn-plan ${plan.popular ? 'btn-plan-filled' : 'btn-plan-outline'}">
        ${plan.cta}
      </a>
      <div class="plan-divider"></div>
      <p class="plan-features-label">What's included:</p>
      <ul class="plan-features">
        ${plan.features.map(f => `
          <li>
            <span class="feature-check">${checkSVG}</span>
            ${f}
          </li>
        `).join('')}
      </ul>
    </div>
  `).join('');
}

/* ── Render Contact ─────────────────────────────────────────────── */
function renderContact(contact) {
  if (!contact) return;

  // Email
  const emailLink = document.getElementById('contact-email-link');
  const emailVal = document.getElementById('contact-email-val');
  if (emailLink && emailVal) {
    emailVal.textContent = contact.email;
    emailLink.href = `mailto:${contact.email}`;
  }

  // WhatsApp
  const waLink = document.getElementById('contact-whatsapp-link');
  const waVal = document.getElementById('contact-whatsapp-val');
  if (waLink && waVal) {
    waVal.textContent = contact.whatsapp;
    waLink.href = `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`;
  }

  // Social pills
  const socialsEl = document.getElementById('social-links');
  if (socialsEl && contact.socials) {
    const icons = {
      instagram: '📸', youtube: '▶️', linkedin: '💼',
      twitter: '🐦', facebook: '📘', tiktok: '🎵',
      pinterest: '📌', discord: '💬'
    };
    socialsEl.innerHTML = contact.socials.map(s => `
      <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="social-pill"
        aria-label="${s.platform}">
        <span>${icons[s.icon] || '🔗'}</span>
        ${s.platform}
      </a>
    `).join('');
  }
}

/* ── Lightbox ───────────────────────────────────────────────────── */
function initLightbox() {
  const lb     = document.getElementById('lightbox');
  const lbVid  = lb?.querySelector('.lightbox-video');
  const lbClose = lb?.querySelector('.lightbox-close');
  const lbTitle = lb?.querySelector('.lightbox-title');
  if (!lb) return;

  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    // Remove iframe after animation to stop audio
    setTimeout(() => {
      if (lbVid) lbVid.innerHTML = '';
    }, 450);
  }

  lbClose?.addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });

  window.openLightbox = function(videoId, title) {
    if (!lb || !videoId) return;
    if (lbVid) {
      lbVid.innerHTML = `
        <iframe
          src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1"
          title="${title}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>`;
    }
    if (lbTitle) lbTitle.textContent = title;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
}

/* ── Counter Animation ──────────────────────────────────────────── */
function initCounters() {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (!counters.length) return;

  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    const dur = 2200;
    const start = performance.now();
    function update(now) {
      const t = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(ease * target);
      if (t < 1) requestAnimationFrame(update);
      else el.textContent = target;
    }
    requestAnimationFrame(update);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(c => io.observe(c));
  } else {
    counters.forEach(animateCounter);
  }
}

/* ── Contact Form ───────────────────────────────────────────────── */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const orig = btn.textContent;
    btn.textContent = '✅ Message Sent!';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = orig;
      btn.disabled = false;
      form.reset();
    }, 3000);
  });
}

/* ── GSAP ScrollTrigger Animations ─────────────────────────────── */
function initGSAP() {
  if (typeof gsap === 'undefined') return;
  if (typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  // ── Hero Entrance ──
  const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  gsap.set('.hero-title',        { y: 50,  opacity: 0 });
  gsap.set('.hero-bottom-left',  { x: -40, opacity: 0 });
  gsap.set('.hero-bottom-right', { x: 40,  opacity: 0 });
  gsap.set('.hero-scroll-cue',   { opacity: 0 });

  heroTl
    .to('.hero-title',        { y: 0, opacity: 1, duration: 1.1, delay: 0.15 })
    .to('.hero-bottom-left',  { x: 0, opacity: 1, duration: 0.9 }, '-=0.6')
    .to('.hero-bottom-right', { x: 0, opacity: 1, duration: 0.9 }, '-=0.7')
    .to('.hero-scroll-cue',   { opacity: 1, duration: 0.6 }, '-=0.3');

  if (typeof ScrollTrigger === 'undefined') return;

  // ── Hero Image Carousel Infinite Scroll ──
  const track = document.getElementById('hero-carousel-track');
  if (track) {
    // Animate the track moving to the left continuously.
    // The total width is effectively 1/3rd since we triplicated it.
    gsap.to(track, {
      x: "-33.3333%", // move by one set of images
      ease: "none",
      duration: track.children.length * 1.5, // speed based on image count
      repeat: -1
    });
  }

  if (typeof ScrollTrigger === 'undefined') return;

  // ── Hero parallax ──
  gsap.to('.hero-gradient', {
    yPercent: 40,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5
    }
  });

  // ── Marquee reveal ──
  gsap.fromTo('.marquee-wrap',
    { opacity: 0 },
    { opacity: 1, duration: 0.8, ease: 'power2.out',
      scrollTrigger: { trigger: '.marquee-wrap', start: 'top 92%' }
    }
  );

  // ── Services ──
  gsap.fromTo('.section-head',
    { opacity: 0, y: 36 },
    { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: '.section-head', start: 'top 85%', toggleActions: 'play none none none' }
    }
  );

  gsap.fromTo('.service-card',
    { opacity: 0, y: 50 },
    { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out',
      stagger: 0.14,
      scrollTrigger: { trigger: '.services-grid', start: 'top 80%' }
    }
  );

  // ── Work section header ──
  ScrollTrigger.batch('#work .section-head', {
    onEnter: batch => gsap.from(batch, { opacity: 0, y: 30, duration: 0.9, stagger: 0.1 }),
    start: 'top 85%'
  });

  // ── Pricing ──
  gsap.fromTo('.pricing-card',
    { opacity: 0, y: 56, scale: 0.94 },
    { opacity: 1, y: 0, scale: 1, duration: 0.95, ease: 'power3.out',
      stagger: 0.13,
      scrollTrigger: { trigger: '.pricing-grid', start: 'top 82%' }
    }
  );

  // ── Contact ──
  gsap.fromTo('.contact-headline, .contact-sub',
    { opacity: 0, x: -40 },
    { opacity: 1, x: 0, duration: 0.95, ease: 'power3.out', stagger: 0.12,
      scrollTrigger: { trigger: '.contact-headline', start: 'top 82%' }
    }
  );
  gsap.fromTo('.contact-item',
    { opacity: 0, x: -24 },
    { opacity: 1, x: 0, duration: 0.7, ease: 'power2.out', stagger: 0.1,
      scrollTrigger: { trigger: '.contact-item', start: 'top 85%' }
    }
  );
  gsap.fromTo('.contact-form-card',
    { opacity: 0, x: 40, scale: 0.97 },
    { opacity: 1, x: 0, scale: 1, duration: 0.95, ease: 'power3.out',
      scrollTrigger: { trigger: '.contact-form-card', start: 'top 82%' }
    }
  );

  // ── Floating line animation on scroll progress ──
  gsap.to('.scroll-cue-line', {
    scaleY: 0,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: '15% top',
      scrub: true
    }
  });

  // ── Stat numbers — pin animation ──
  ScrollTrigger.create({
    trigger: '.hero-stats',
    start: 'bottom 90%',
    onEnter: () => initCounters()
  });
}
