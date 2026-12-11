/* ==========================================================================
   Met-Al Master Engineering Ltd. — Production Frontend Script
   Zero dependencies · Progressive enhancement · Reduced-motion aware
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobileMQ = window.matchMedia('(max-width: 1023px)');

  /* ------------------------------------------------------------------------
     1. Theme Management
     ------------------------------------------------------------------------ */
  var root = document.documentElement;
  var themeToggle = document.getElementById('theme-toggle');
  var themeToggleLabel = document.getElementById('theme-toggle-label');
  var metaThemeColor = document.querySelector('meta[name="theme-color"]');
  var themeHotTimer = null;

  function getTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme, persist) {
    var isLight = theme === 'light';
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--mm-pre', isLight ? '#16191D' : '#FFFFFF');
    root.style.backgroundColor = isLight ? '#FFFFFF' : '#0B0B0C';

    if (themeToggleLabel) {
      themeToggleLabel.textContent = isLight ? 'Dark' : 'Light';
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isLight ? '#FFFFFF' : '#0B0B0C');
    }
    if (persist) {
      try {
        localStorage.setItem('mm-theme', theme);
      } catch (err) {}
    }
  }

  applyTheme(getTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = getTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      themeToggle.classList.add('is-hot');
      themeToggle.blur();
      clearTimeout(themeHotTimer);
      themeHotTimer = setTimeout(function () {
        themeToggle.classList.remove('is-hot');
      }, 1500);
    });
  }

  /* ------------------------------------------------------------------------
     2. Preloader Curtain -> Header Logo Handover
     ------------------------------------------------------------------------ */
  function initPreloader() {
    var preEl = document.getElementById('mm-preloader');
    var precover = document.getElementById('mm-precover');
    var params = new URLSearchParams(window.location.search);
    var forcePre = params.has('preloader');
    var seen = false;

    try {
      seen = !!sessionStorage.getItem('mm-pre-seen');
    } catch (err) {}

    if (!preEl || (!forcePre && seen)) {
      if (precover && precover.parentNode) precover.parentNode.removeChild(precover);
      root.classList.remove('has-preloader');
      return;
    }

    var freezeT = params.has('t') ? parseFloat(params.get('t')) : null;
    var logoLink = document.getElementById('header-logo-link');
    var navEl = document.getElementById('header-nav');
    // Below 1024px the hero photo is an absolutely positioned, full-bleed
    // background inside #hero-inner. A transform on #hero-inner would make it
    // the photo's containing block, shrinking the photo to the text box until
    // the entrance ends and then snapping it full-screen. So on those widths
    // animate only the copy, which the photo is not inside.
    var heroInner = window.matchMedia('(max-width: 1023px)').matches
      ? document.querySelector('#hero-inner .hero__copy')
      : document.getElementById('hero-inner');
    var strips = Array.prototype.slice.call(preEl.querySelectorAll('.preloader__strip'));
    var plogo = preEl.querySelector('[data-plogo]');
    var pin = preEl.querySelector('[data-pin]');
    var darkImg = preEl.querySelector('[data-pdark]');
    var lightImg = preEl.querySelector('[data-plight]');
    var spark = preEl.querySelector('[data-spark]');
    var anims = [];

    function finish() {
      preEl.hidden = true;
      anims.forEach(function (a) {
        try {
          if (a.commitStyles) a.commitStyles();
        } catch (err) {}
        a.cancel();
      });
      anims = [];
      [logoLink, navEl, heroInner].forEach(function (el) {
        if (el) {
          el.style.opacity = '';
          el.style.transform = '';
        }
      });
      root.style.overflow = '';
      root.classList.remove('has-preloader');
      try {
        sessionStorage.setItem('mm-pre-seen', '1');
      } catch (err) {}
    }

    if (freezeT !== null && freezeT >= 2.4) {
      if (precover && precover.parentNode) precover.parentNode.removeChild(precover);
      finish();
      return;
    }

    preEl.hidden = false;
    root.style.overflow = 'hidden';

    // Last-resort safety: whatever happens (a script error, a stalled image,
    // a browser quirk), the curtain must never keep the page hidden.
    setTimeout(function () {
      if (!preEl.hidden) finish();
    }, 7000);

    var decodeImg = function (img) {
      if (!img) return Promise.resolve();
      var ready = (img.complete && img.naturalWidth)
        ? Promise.resolve()
        : new Promise(function (resolve) {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
      return ready.then(function () {
        return img.decode ? img.decode().catch(function () {}) : null;
      });
    };

    Promise.race([
      Promise.all([decodeImg(darkImg), decodeImg(lightImg)]),
      new Promise(function (resolve) { setTimeout(resolve, 2500); })
    ]).then(function () {
      requestAnimationFrame(function () {
        try {
          history.scrollRestoration = 'manual';
        } catch (err) {}
        window.scrollTo(0, 0);

        var headerImgs = logoLink ? Array.prototype.slice.call(logoLink.querySelectorAll('img')) : [];
        var headerEl = document.getElementById('site-header');
        var freezeNodes = headerImgs.concat(headerEl ? [headerEl] : []);
        freezeNodes.forEach(function (node) {
          node.dataset.origTr = node.style.transition;
          node.style.transition = 'none';
        });
        void document.body.offsetHeight;

        var targetImg = headerImgs.find(function (img) {
          return img.getBoundingClientRect().width > 0;
        }) || headerImgs[0];
        var rr = targetImg.getBoundingClientRect();
        var endRect = {
          left: rr.left,
          top: rr.top,
          height: rr.height,
          width: (rr.height * 1536) / 785
        };

        freezeNodes.forEach(function (node) {
          node.style.transition = node.dataset.origTr || '';
        });

        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var startH = vw < 860 ? 120 : 160;
        var s0 = startH / endRect.height;
        var groupTop = vh / 2 - (startH + 26) / 2;
        var dx = vw / 2 - (s0 * endRect.width) / 2 - endRect.left;
        var dy = groupTop - endRect.top;

        Object.assign(plogo.style, {
          left: endRect.left + 'px',
          top: endRect.top + 'px',
          width: endRect.width + 'px',
          height: endRect.height + 'px',
          margin: '0',
          transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s0 + ')'
        });
        spark.style.top = (groupTop + startH + 24) + 'px';

        var toLight = getTheme() === 'light';
        if (toLight) {
          darkImg.style.opacity = '1';
          lightImg.style.opacity = '0';
          spark.style.background = '#F5A524';
        } else {
          darkImg.style.opacity = '0';
          lightImg.style.opacity = '1';
          spark.style.background = '#F8030C';
        }

        if (precover && precover.parentNode) precover.parentNode.removeChild(precover);

        if (prefersReducedMotion || typeof preEl.animate !== 'function') {
          pin.style.opacity = '1';
          spark.style.display = 'none';
          var faded = false;
          var fadeOut = function () {
            if (faded) return;
            faded = true;
            if (typeof preEl.animate === 'function') {
              var a = preEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
              anims = [a];
              a.finished.then(finish).catch(finish);
            } else {
              finish();
            }
          };
          // Never wait on the full page load alone: the video or the map can
          // stall on mobile data, and 'load' would then never lift the curtain.
          if (document.readyState === 'complete') fadeOut();
          else {
            window.addEventListener('load', fadeOut, { once: true });
            setTimeout(fadeOut, 1200);
          }
          return;
        }

        var E = 'cubic-bezier(0.77, 0, 0.18, 1)';
        var OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
        var anim = function (el, kf, opts) {
          return el ? el.animate(kf, Object.assign({ fill: 'both' }, opts)) : null;
        };

        var crossfade = toLight
          ? [
              anim(darkImg, [{ opacity: 1 }, { opacity: 0 }], { delay: 1650, duration: 300 }),
              anim(lightImg, [{ opacity: 0 }, { opacity: 1 }], { delay: 1650, duration: 300 })
            ]
          : [
              anim(lightImg, [{ opacity: 1 }, { opacity: 0 }], { delay: 1650, duration: 300 }),
              anim(darkImg, [{ opacity: 0 }, { opacity: 1 }], { delay: 1650, duration: 300 })
            ];

        anims = [
          anim(pin, [{ opacity: 0, transform: 'scale(.85) rotate(-25deg)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: OUT }),
          anim(spark, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { delay: 250, duration: 500, easing: OUT }),
          anim(spark, [{ opacity: 1 }, { opacity: 0 }], { delay: 1150, duration: 200, easing: 'ease-out' }),
          anim(plogo, [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s0 + ')' }, { transform: 'translate(0,0) scale(1)' }], { delay: 1150, duration: 800, easing: E }),
          anim(logoLink, [{ opacity: 0 }, { opacity: 1 }], { delay: 1949, duration: 1 }),
          anim(plogo, [{ opacity: 1 }, { opacity: 0 }], { delay: 1952, duration: 1 }),
          anim(navEl, [{ opacity: 0 }, { opacity: 1 }], { delay: 1950, duration: 450, easing: 'ease-out' }),
          anim(heroInner, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { delay: 1950, duration: 450, easing: 'cubic-bezier(.2,.7,.1,1)' })
        ]
          .concat(strips.map(function (s, i) {
            return anim(s, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { delay: 1150 + 70 * i, duration: 800, easing: E });
          }))
          .concat(crossfade)
          .filter(Boolean);

        if (freezeT !== null) {
          anims.forEach(function (a) {
            a.pause();
            a.currentTime = freezeT * 1000;
          });
          if (freezeT >= 1.15) preEl.style.pointerEvents = 'none';
          return;
        }

        var held = false;
        setTimeout(function () {
          if (document.readyState === 'complete') return;
          held = true;
          anims.forEach(function (a) { a.pause(); });
          var resume = function () {
            if (!held) return;
            held = false;
            anims.forEach(function (a) { a.play(); });
          };
          window.addEventListener('load', resume, { once: true });
          setTimeout(resume, 2500);
        }, 1100);

        setTimeout(function () {
          preEl.style.pointerEvents = 'none';
        }, 1150);

        Promise.all(anims.map(function (a) { return a.finished; }))
          .then(finish)
          .catch(finish);
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menu-toggle');
  var mobileDrawer = document.getElementById('mobile-drawer');
  var waFloat = document.getElementById('wa-float');
  var menuOpen = false;

  function setMenuOpen(open) {
    menuOpen = !!open;
    if (menuToggle) {
      menuToggle.classList.toggle('is-open', menuOpen);
      menuToggle.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
      menuToggle.setAttribute('aria-label', menuOpen ? 'Close navigation menu' : 'Open navigation menu');
    }
    if (mobileDrawer) {
      mobileDrawer.classList.toggle('is-open', menuOpen);
      mobileDrawer.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
    }
    if (waFloat) {
      waFloat.classList.toggle('is-hidden', menuOpen);
    }
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    updateHeaderOnScroll();
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      setMenuOpen(!menuOpen);
    });
  }

  if (mobileDrawer) {
    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });
  }

  var headerLogoLink = document.getElementById('header-logo-link');
  if (headerLogoLink) {
    headerLogoLink.addEventListener('click', function () {
      if (menuOpen) setMenuOpen(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) {
      setMenuOpen(false);
      if (menuToggle) menuToggle.focus();
    }
  });

  if (mobileMQ.addEventListener) {
    mobileMQ.addEventListener('change', function (e) {
      if (!e.matches && menuOpen) setMenuOpen(false);
      updateHeaderOnScroll();
    });
  }

  /* ------------------------------------------------------------------------
     4. Smart Sticky Header & Custom Scrollbar Thumb
     ------------------------------------------------------------------------ */
  var headerEl = document.getElementById('site-header');
  var heroEl = document.getElementById('top');
  var sbEl = document.getElementById('mm-scrollbar');
  var sbThumb = document.getElementById('mm-scrollbar-thumb');
  var lastScrollY = window.scrollY;
  var headerHidden = false;
  var sbInit = false;
  var sbHideTimer = null;
  var scrollTick = 0;

  function updateHeaderOnScroll() {
    var y = window.scrollY;
    var isMobile = mobileMQ.matches;

    if (sbEl && sbThumb) {
      var vh = window.innerHeight;
      var dh = document.documentElement.scrollHeight;
      var thumbH = Math.max(32, (vh * vh) / Math.max(1, dh));
      var maxScroll = Math.max(1, dh - vh);
      sbThumb.style.height = thumbH + 'px';
      sbThumb.style.transform = 'translateY(' + ((vh - thumbH) * Math.min(1, y / maxScroll)) + 'px)';
      if (sbInit) {
        sbEl.classList.add('is-visible');
        clearTimeout(sbHideTimer);
        sbHideTimer = setTimeout(function () {
          sbEl.classList.remove('is-visible');
        }, 900);
      }
      sbInit = true;
    }

    if (headerEl) {
      var scrolled = y > 40;
      headerEl.classList.toggle('is-scrolled', scrolled);
      root.style.setProperty('--mm-logo-h', isMobile ? (scrolled ? '38px' : '44px') : (scrolled ? '46px' : '64px'));
      root.style.setProperty('--mm-badge-s', isMobile ? (scrolled ? String(38 / 44) : '1') : (scrolled ? String(46 / 64) : '1'));

      var pastHero = heroEl ? heroEl.getBoundingClientRect().bottom < headerEl.offsetHeight : false;
      var dy = y - lastScrollY;
      lastScrollY = y;

      if (!pastHero || menuOpen) {
        headerHidden = false;
      } else if (dy > 4) {
        headerHidden = true;
      } else if (dy < -4) {
        headerHidden = false;
      }

      headerEl.classList.toggle('is-hidden', headerHidden);
      headerEl.classList.toggle('is-elevated', pastHero && !headerHidden);
    }
  }

  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = requestAnimationFrame(function () {
      scrollTick = 0;
      updateHeaderOnScroll();
    });
  }, { passive: true });

  updateHeaderOnScroll();

  /* ------------------------------------------------------------------------
     5. Marquee Ticker (Seamless Web Animations Loop)
     ------------------------------------------------------------------------ */
  function initMarquee() {
    var track = document.getElementById('ticker-track');
    if (!track || prefersReducedMotion || typeof track.animate !== 'function') return;

    var mqAnim = null;
    var mqHalf = 0;
    var mqDur = 1;

    function run() {
      var half = track.scrollWidth / 2;
      if (!half) return;
      if (Math.abs(half - mqHalf) < 1 && mqAnim) return;
      var progress = mqAnim ? ((mqAnim.currentTime % mqDur) / mqDur) : 0;
      if (mqAnim) mqAnim.cancel();
      mqHalf = half;
      mqDur = half * 28;
      mqAnim = track.animate(
        [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + (-half) + 'px,0,0)' }],
        { duration: mqDur, iterations: Infinity, easing: 'linear' }
      );
      mqAnim.currentTime = progress * mqDur;
    }

    run();
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(run);
      ro.observe(track);
    }
  }

  /* ------------------------------------------------------------------------
     6. Scroll Reveal & Hero Blade Entrance
     ------------------------------------------------------------------------ */
  function initReveals() {
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') return;

    // Below 1024px the hero photo is the full-screen background and the
    // page's main (LCP) image. It is already painted before this deferred
    // script runs, so fading it in would hide it again and make it blink.
    var heroBgMode = window.matchMedia('(max-width: 1023px)').matches;
    var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'))
      .filter(function (el) { return !(heroBgMode && el.classList.contains('hero__media')); });
    nodes.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(28px)';
      el.style.transition = (el.style.transition ? el.style.transition + ',' : '') +
        'opacity 0.9s cubic-bezier(0.2, 0.7, 0.1, 1), transform 0.9s cubic-bezier(0.2, 0.7, 0.1, 1)';
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = Number(el.getAttribute('data-delay') || 0);
        setTimeout(function () {
          el.style.opacity = '1';
          el.style.transform = 'none';
        }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    nodes.forEach(function (el) { io.observe(el); });

    var heroBlade = document.getElementById('hero-blade');
    if (heroBlade) {
      heroBlade.style.transform = 'scaleX(0)';
      setTimeout(function () {
        heroBlade.style.transform = 'scaleX(1)';
      }, 500);
    }
  }

  /* ------------------------------------------------------------------------
     7. Rotating Background Gear Watermarks
     ------------------------------------------------------------------------ */
  function initGearRotation() {
    if (prefersReducedMotion) return;

    var heroGear = document.getElementById('hero-gear');
    var projectsGear = document.getElementById('projects-gear');
    var gears = [heroGear, projectsGear].filter(Boolean);
    if (!gears.length) return;

    var visible = new Set();
    if (typeof IntersectionObserver !== 'undefined') {
      var gio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
      });
      gears.forEach(function (g) { gio.observe(g); });
    } else {
      gears.forEach(function (g) { visible.add(g); });
    }

    function loop(t) {
      requestAnimationFrame(loop);
      if (!visible.size || document.hidden) return;
      var angle = t * 0.004 + window.scrollY * 0.06;
      if (heroGear && visible.has(heroGear)) {
        heroGear.style.transform = 'rotate(' + angle + 'deg)';
      }
      if (projectsGear && visible.has(projectsGear)) {
        projectsGear.style.transform = 'rotate(' + (-angle) + 'deg)';
      }
    }

    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------------
     7b. Hero Blade Streaks — pause while the hero is off-screen
     ------------------------------------------------------------------------ */
  function initHeroStreaks() {
    var streaks = document.getElementById('hero-streaks');
    if (!streaks || prefersReducedMotion || typeof IntersectionObserver === 'undefined') return;

    var sio = new IntersectionObserver(function (entries) {
      streaks.classList.toggle('is-paused', !entries[0].isIntersecting);
    });
    sio.observe(streaks);
  }

  /* ------------------------------------------------------------------------
     8. Services Carousel (8 Slides, Auto-Fill Segments, Swipe & Keyboard)
     ------------------------------------------------------------------------ */
  function initServicesCarousel() {
    var carousel = document.getElementById('services-carousel');
    var viewport = document.getElementById('services-viewport');
    var track = document.getElementById('services-track');
    if (!carousel || !viewport || !track) return;

    var slides = Array.prototype.slice.call(track.querySelectorAll('.carousel__slide'));
    var segments = Array.prototype.slice.call(carousel.querySelectorAll('.carousel__seg'));
    var prevBtns = Array.prototype.slice.call(carousel.querySelectorAll('[data-svc-prev]'));
    var nextBtns = Array.prototype.slice.call(carousel.querySelectorAll('[data-svc-next]'));
    var activeIndex = 0;
    var isVisible = true;
    var manualPause = false;
    var resumeTimer = null;
    var pointerStartX = null;

    function syncPlayState() {
      carousel.classList.toggle('is-paused', manualPause || !isVisible || prefersReducedMotion);
    }

    function pauseBriefly() {
      manualPause = true;
      syncPlayState();
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(function () {
        manualPause = false;
        syncPlayState();
      }, 3000);
    }

    function goTo(index) {
      var total = slides.length;
      activeIndex = ((index % total) + total) % total;
      track.style.transform = 'translateX(-' + (activeIndex * 100) + '%)';

      slides.forEach(function (slide, i) {
        var on = i === activeIndex;
        slide.classList.toggle('is-active', on);
        slide.setAttribute('aria-hidden', on ? 'false' : 'true');
      });

      segments.forEach(function (seg, i) {
        var on = i === activeIndex;
        seg.classList.toggle('is-past', i < activeIndex);
        seg.classList.remove('is-active');
        seg.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on) {
          void seg.offsetWidth; // restart progress bar animation cleanly
          seg.classList.add('is-active');
        }
      });
    }

    prevBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        goTo(activeIndex - 1);
        pauseBriefly();
      });
    });

    nextBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        goTo(activeIndex + 1);
        pauseBriefly();
      });
    });

    segments.forEach(function (seg, i) {
      seg.addEventListener('click', function () {
        if (i !== activeIndex) goTo(i);
      });
      var fill = seg.querySelector('.carousel__seg-fill');
      if (fill) {
        fill.addEventListener('animationend', function () {
          if (i === activeIndex && !prefersReducedMotion) {
            goTo(activeIndex + 1);
          }
        });
      }
    });

    viewport.addEventListener('pointerdown', function (e) {
      pointerStartX = e.clientX;
    });

    viewport.addEventListener('pointerup', function (e) {
      if (pointerStartX === null) return;
      var dx = e.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(dx) > 50) {
        goTo(activeIndex + (dx < 0 ? 1 : -1));
      }
    });

    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(activeIndex + 1);
        pauseBriefly();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(activeIndex - 1);
        pauseBriefly();
      }
    });

    if (typeof IntersectionObserver !== 'undefined') {
      var svcIO = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
        syncPlayState();
      }, { threshold: 0.25 });
      svcIO.observe(carousel);
    }

    syncPlayState();
  }

  /* ------------------------------------------------------------------------
     9. Quote Channel Modal (WhatsApp or Email)
     ------------------------------------------------------------------------ */
  function initQuoteModal() {
    var modal = document.getElementById('quote-modal');
    var closeBtn = document.getElementById('quote-modal-close');
    var subEl = document.getElementById('quote-modal-sub');
    var waLink = document.getElementById('quote-modal-wa');
    var emailLink = document.getElementById('quote-modal-email');

    if (!modal) return;

    var defaultSub = 'Send your sizes, drawings, or job details to our Nairobi workshop.';
    var isOpen = false;
    var lastTrigger = null;
    var closeTimer = null;

    function buildLinks(service) {
      var cleanService = service ? String(service).trim() : '';
      var waText = cleanService
        ? 'Hello MET-AL MASTER, I’d like to request a quote for ' + cleanService + '.'
        : 'Hello MET-AL MASTER, I’d like to request a quote.';
      var emailSubject = cleanService
        ? 'Quote Request: ' + cleanService + ' - MET-AL MASTER Engineering'
        : 'Quote Request - MET-AL MASTER Engineering';
      var emailBody =
        'Hello MET-AL MASTER team,\n\n' +
        (cleanService
          ? 'I would like to request a quote for ' + cleanService + '.\n\n'
          : 'I would like to request a quote for my project.\n\n') +
        'Project details:\n' +
        '- Service needed: ' + (cleanService || '') + '\n' +
        '- Sizes / specifications: \n' +
        '- Location: \n' +
        '- Phone number: ';

      if (waLink) {
        waLink.href = 'https://wa.me/254735745703?text=' + encodeURIComponent(waText);
      }
      if (emailLink) {
        emailLink.href =
          'mailto:metalmaster.kundi@gmail.com?subject=' +
          encodeURIComponent(emailSubject) +
          '&body=' +
          encodeURIComponent(emailBody);
      }
      if (subEl) {
        subEl.textContent = cleanService
          ? 'For ' + cleanService + '. Send your sizes, drawings, or job details.'
          : defaultSub;
      }
    }

    function getFocusable() {
      return Array.prototype.slice.call(
        modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
    }

    function openModal(service, triggerEl) {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      var fromDrawer = triggerEl && mobileDrawer && mobileDrawer.contains(triggerEl);
      if (menuOpen) setMenuOpen(false);

      lastTrigger = fromDrawer ? menuToggle : (triggerEl || document.activeElement);
      buildLinks(service);

      modal.hidden = false;
      isOpen = true;
      document.body.style.overflow = 'hidden';
      if (waFloat) waFloat.classList.add('is-hidden');

      requestAnimationFrame(function () {
        modal.classList.add('is-open');
        if (waLink) waLink.focus();
        else if (closeBtn) closeBtn.focus();
      });
    }

    function closeModal() {
      if (!isOpen) return;
      isOpen = false;
      modal.classList.remove('is-open');

      if (!menuOpen) {
        document.body.style.overflow = '';
        if (waFloat) waFloat.classList.remove('is-hidden');
      }

      var finishClose = function () {
        if (!isOpen) modal.hidden = true;
        closeTimer = null;
      };

      if (prefersReducedMotion) {
        finishClose();
      } else {
        closeTimer = setTimeout(finishClose, 230);
      }

      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-open-quote-modal]');
      if (trigger) {
        e.preventDefault();
        openModal(trigger.getAttribute('data-pick-service'), trigger);
        return;
      }
      if (isOpen && e.target.closest('[data-close-quote-modal]')) {
        e.preventDefault();
        closeModal();
      }
    });

    [waLink, emailLink].forEach(function (opt) {
      if (opt) {
        opt.addEventListener('click', function () {
          setTimeout(closeModal, 120);
        });
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'Tab') {
        var focusable = getFocusable();
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     10. Workshop Reel Video Playback & Accessible Pause Control
     ------------------------------------------------------------------------ */
  function initWorkshopReel() {
    var video = document.getElementById('workshop-reel');
    var toggle = document.getElementById('workshop-reel-toggle');
    if (!video || !toggle) return;

    var userPaused = prefersReducedMotion;
    var inView = true;

    function syncUI(paused) {
      toggle.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      toggle.setAttribute('aria-label', paused ? 'Play workshop video' : 'Pause workshop video');
    }

    function applyPlayback() {
      if (userPaused || !inView) {
        video.pause();
        syncUI(true);
      } else {
        var p = video.play();
        syncUI(false);
        if (p && typeof p.catch === 'function') {
          p.catch(function () { syncUI(true); });
        }
      }
    }

    if (prefersReducedMotion) {
      video.pause();
      syncUI(true);
    }

    toggle.addEventListener('click', function () {
      userPaused = !video.paused;
      applyPlayback();
    });

    if (typeof IntersectionObserver !== 'undefined') {
      var vio = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        applyPlayback();
      }, { threshold: 0.2 });
      vio.observe(video);
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  initPreloader();
  initMarquee();
  initReveals();
  initGearRotation();
  initHeroStreaks();
  initServicesCarousel();
  initQuoteModal();
  initWorkshopReel();
})();
