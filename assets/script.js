/* ==========================================================================
   Elizabeth Sloan - Portfolio
   Plain JavaScript, no build step, no dependencies.

   Every feature checks that its elements exist before doing anything, so one
   file can safely run on every page. The site still works with JS disabled:
   content is plain HTML and the `js` class (set in <head>) is what hides or
   animates anything.

   Sections
    1. Helpers
    2. Navigation, theme, email
    3. Scroll effects (reveal, progress bar, table of contents)
    4. Home page (rotator, count-up, stepper)
    5. Portfolio (filter, tilt)
    6. Case studies (lightbox)
    7. Demos (design tokens, control states, AI findings review, aggregate
      verification heat map) and citation copy buttons
   ========================================================================== */

(function () {
  'use strict';

  // Tells the inline script in <head> that JS loaded, so content stays visible if it didn't.
  window.__siteReady = true;

  /* ------------------------------------------------------------------ 1 */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------ 2 */

  // Mobile menu
  var navToggle = qs('.nav-toggle');
  var nav = qs('.site-nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  // Dark mode (the initial theme is set by a tiny script in <head> to avoid a flash)
  var themeToggle = qs('.theme-toggle');
  if (themeToggle) {
    var root = document.documentElement;
    var syncTheme = function () {
      var dark = root.getAttribute('data-theme') === 'dark';
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    };
    syncTheme();
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
      syncTheme();
    });
  }

  // Email address is assembled here instead of written in the HTML,
  // to keep it away from basic spam scrapers.
  var emailBox = qs('.email');
  if (emailBox) {
    var address = 'elizabethsloan20' + '@' + 'augustana.edu';
    var link = document.createElement('a');
    link.href = 'mailto:' + address;
    link.innerHTML = '<i class="fa-solid fa-envelope" aria-hidden="true"></i>';
    link.appendChild(document.createTextNode(address));
    emailBox.replaceChildren(link);
  }

  /* ------------------------------------------------------------------ 3 */

  // Reveal on scroll
  var revealEls = qsa('.reveal');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduceMotion) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('in'); });
    }
  }

  // Reading progress bar (case studies)
  var progressBar = qs('.progress span');
  if (progressBar) {
    var ticking = false;
    var updateProgress = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(updateProgress); ticking = true; }
    }, { passive: true });
    updateProgress();
  }

  // Table of contents scroll-spy (case studies)
  var tocLinks = qsa('.toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var sections = tocLinks.map(function (a) { return qs(a.getAttribute('href')); }).filter(Boolean);
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        tocLinks.forEach(function (a) {
          var active = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('active', active);
          if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ------------------------------------------------------------------ 4 */

  // Rotating role line
  var rotator = qs('.rotator');
  if (rotator && !reduceMotion) {
    var words = (rotator.getAttribute('data-words') || '').split('|').filter(Boolean);
    if (words.length > 1) {
      var idx = 0;
      setInterval(function () {
        if (document.hidden) return;
        rotator.classList.add('swap');
        setTimeout(function () {
          idx = (idx + 1) % words.length;
          rotator.textContent = words[idx];
          rotator.classList.remove('swap');
        }, 300);
      }, 2800);
    }
  }

  // Count-up stats. data-count="7", or data-since-year="2021" (years since).
  var counters = qsa('[data-count], [data-since-year]');
  if (counters.length) {
    var targetFor = function (el) {
      var since = el.getAttribute('data-since-year');
      return since ? new Date().getFullYear() - parseInt(since, 10) : parseFloat(el.getAttribute('data-count'));
    };
    var render = function (el, value) {
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      el.textContent = value.toFixed(decimals) + (el.getAttribute('data-suffix') || '');
    };
    var runCounter = function (el) {
      var target = targetFor(el);
      if (reduceMotion) { render(el, target); return; }
      var start = null;
      var step = function (ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / 1200);
        render(el, target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      var countObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { runCounter(entry.target); countObserver.unobserve(entry.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach(function (el) { countObserver.observe(el); });
    } else {
      counters.forEach(function (el) { render(el, targetFor(el)); });
    }
  }

  // Process stepper (WAI-ARIA tabs pattern with arrow-key support)
  qsa('[data-stepper]').forEach(function (stepper) {
    var tabs = qsa('[role="tab"]', stepper);
    var panels = qsa('[role="tabpanel"]', stepper);
    var select = function (index, focus) {
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[index].focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });
    select(0, false);
  });

  // Magnetic buttons
  if (canHover && !reduceMotion) {
    qsa('[data-magnetic]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / r.width;
        var y = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (x * 10) + 'px,' + (y * 8) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------ 5 */

  // Portfolio filter chips
  var filterBar = qs('[data-filters]');
  if (filterBar) {
    var chips = qsa('[data-filter]', filterBar);
    var cards = qsa('.project-card[data-cats]');
    var note = qs('#filter-note');
    var applyFilter = function (value) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = value === 'all' || card.getAttribute('data-cats').split(' ').indexOf(value) !== -1;
        card.hidden = !match;
        if (match) shown++;
      });
      chips.forEach(function (chip) {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === value));
      });
      if (note) note.textContent = 'Showing ' + shown + ' of ' + cards.length + ' projects';
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () { applyFilter(chip.getAttribute('data-filter')); });
    });
    applyFilter('all');
  }

  // 3D tilt on project cards (mouse only, never for reduced motion)
  if (canHover && !reduceMotion) {
    qsa('.project-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (px * 6).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------------ 6 */

  // Image lightbox for case-study images. Uses <dialog> so Esc and focus trapping come for free.
  var csImages = qsa('.cs-body img:not(.no-zoom)');
  if (csImages.length && typeof HTMLDialogElement === 'function') {
    var dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', 'Enlarged image');
    dialog.innerHTML =
      '<button class="lightbox-close" type="button">Close</button>' +
      '<img alt=""><p></p>';
    document.body.appendChild(dialog);
    var bigImg = qs('img', dialog);
    var caption = qs('p', dialog);
    qs('.lightbox-close', dialog).addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });

    csImages.forEach(function (img) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zoomable';
      btn.setAttribute('aria-label', 'Enlarge image' + (img.alt ? ': ' + img.alt.slice(0, 80) : ''));
      img.parentNode.insertBefore(btn, img);
      btn.appendChild(img);
      btn.addEventListener('click', function () {
        bigImg.src = img.currentSrc || img.src;
        bigImg.alt = img.alt;
        caption.textContent = img.alt;
        dialog.showModal();
      });
    });
  }

  /* ------------------------------------------------------------------ 7 */

  // ---- Demo: design tokens. Only the 3 theme variables change; everything else derives from them.
  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
  }
  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  qsa('[data-demo="tokens"]').forEach(function (demo) {
    var stage = qs('[data-stage]', demo);
    var swatches = qsa('.swatch-btn', demo);
    var update = function (btn) {
      var v700 = btn.getAttribute('data-700');
      var v500 = btn.getAttribute('data-500');
      var v200 = btn.getAttribute('data-200');
      stage.style.setProperty('--theme-700', v700);
      stage.style.setProperty('--theme-500', v500);
      stage.style.setProperty('--theme-200', v200);
      swatches.forEach(function (s) { s.setAttribute('aria-pressed', String(s === btn)); });
      var values = { '--theme-700': v700, '--theme-500': v500, '--theme-200': v200 };
      qsa('[data-var]', demo).forEach(function (chip) {
        chip.style.background = values[chip.getAttribute('data-var')];
      });
      qsa('[data-contrast]', demo).forEach(function (out) {
        var fg = out.getAttribute('data-fg') === 'white' ? '#ffffff' : values[out.getAttribute('data-fg')];
        var bg = values[out.getAttribute('data-bg')];
        var ratio = contrast(fg, bg);
        var ok = ratio >= 4.5;
        out.querySelector('.ratio').textContent = ratio.toFixed(2) + ':1';
        var pill = out.querySelector('.pill');
        pill.textContent = ok ? 'Passes AA' : 'Fails AA';
        pill.className = 'pill ' + (ok ? 'pass' : 'fail');
      });
    };
    swatches.forEach(function (btn) { btn.addEventListener('click', function () { update(btn); }); });
    update(swatches.filter(function (s) { return s.getAttribute('aria-pressed') === 'true'; })[0] || swatches[0]);
  });

  // ---- Demo: control states (switches, indeterminate checkbox, tabs with tooltips, dialog)
  qsa('[data-demo="states"]').forEach(function (demo) {
    qsa('input[data-indeterminate]', demo).forEach(function (cb) { cb.indeterminate = true; });

    qsa('.sw[role="switch"]', demo).forEach(function (sw) {
      sw.addEventListener('click', function () {
        sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
      });
    });

    // Tabs: a disabled tab uses a class (not the disabled attribute) so it can still show a tooltip.
    var tabs = qsa('.demo-tab', demo);
    var tip = qs('.tip', demo);
    var tipTimer = null;
    var hideTip = function () { clearTimeout(tipTimer); if (tip) tip.hidden = true; };
    var showTip = function (el) {
      clearTimeout(tipTimer);
      tipTimer = setTimeout(function () {
        var r = el.getBoundingClientRect();
        tip.textContent = el.getAttribute('data-tip');
        tip.hidden = false;
        tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
        tip.style.top = (r.bottom + 8) + 'px';
      }, 600);
    };
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        if (tab.classList.contains('is-disabled')) return;
        tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
      });
      if (tip && tab.getAttribute('data-tip')) {
        tab.addEventListener('mouseenter', function () { showTip(tab); });
        tab.addEventListener('focus', function () { showTip(tab); });
        tab.addEventListener('mouseleave', hideTip);
        tab.addEventListener('blur', hideTip);
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

    // Dialog with frozen header/footer
    qsa('[data-open-dialog]', demo).forEach(function (btn) {
      var dlg = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (dlg && typeof dlg.showModal === 'function') {
        btn.addEventListener('click', function () { dlg.showModal(); });
      } else {
        btn.hidden = true;
      }
    });
  });

  // ---- Demo: AI findings review (all artwork and data here are made up for the demo)
  qsa('[data-demo="review"]').forEach(function (demo) {
    var W = 400, H = 300;
    var SVGNS = 'http://www.w3.org/2000/svg';
    var viewer = qs('[data-r="viewer"]', demo);
    var cardsEl = qs('[data-r="cards"]', demo);
    var enabled = qs('[data-r="enabled"]', demo);
    var tool = qs('[data-r="tool"]', demo);
    var conf = qs('[data-r="conf"]', demo);
    var confOut = qs('[data-r="confOut"]', demo);
    var rejected = qs('[data-r="rejected"]', demo);
    var reload = qs('[data-r="reload"]', demo);

    // Raw order as an imaginary AI vendor returns it. Priority type "A" must be listed first.
    var raw = [
      { id: 1, type: 'B', conf: 88, x: 250, y: 60, w: 70, h: 56, dismissed: false },
      { id: 2, type: 'A', conf: 93, x: 70, y: 150, w: 62, h: 62, dismissed: false },
      { id: 3, type: 'B', conf: 52, x: 300, y: 190, w: 60, h: 50, dismissed: false },
      { id: 4, type: 'A', conf: 61, x: 170, y: 70, w: 54, h: 54, dismissed: false },
      { id: 5, type: 'A', conf: 34, x: 190, y: 210, w: 70, h: 52, dismissed: true }
    ];
    var loading = false;

    // Shared artwork, defined once and reused by the viewer and every card crop.
    var defs = document.createElementNS(SVGNS, 'svg');
    defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
    defs.style.position = 'absolute';
    defs.innerHTML =
      '<symbol id="demo-art" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="#15111a"/>' +
      '<g fill="none" stroke="#4a3f52" stroke-width="2">' +
      '<path d="M0 120 C80 80 140 160 220 110 S350 70 400 120"/><path d="M0 220 C90 180 170 250 250 200 S360 170 400 210"/></g>' +
      '<g fill="#d8cfe0"><ellipse cx="100" cy="180" rx="34" ry="30" opacity=".85"/><ellipse cx="198" cy="96" rx="28" ry="28" opacity=".75"/>' +
      '<ellipse cx="285" cy="88" rx="38" ry="28" opacity=".8"/><ellipse cx="330" cy="215" rx="30" ry="24" opacity=".7"/>' +
      '<ellipse cx="225" cy="236" rx="36" ry="24" opacity=".6"/></g>' +
      '<g fill="#8f7da0" opacity=".6"><circle cx="60" cy="60" r="22"/><circle cx="350" cy="130" r="16"/><circle cx="130" cy="260" r="18"/></g>' +
      '</symbol>';
    demo.appendChild(defs);

    var sorted = function (list) {
      // Priority type first, everything else keeps its original relative order.
      return list.filter(function (f) { return f.type === 'A'; })
        .concat(list.filter(function (f) { return f.type !== 'A'; }));
    };

    var visibleFindings = function () {
      var min = parseInt(conf.value, 10);
      return sorted(raw).filter(function (f) {
        return f.conf >= min && (rejected.checked || !f.dismissed);
      });
    };

    var cropFor = function (f) {
      var size = Math.min(300, Math.max(160, Math.max(f.w, f.h) * 1.5));
      var x0 = Math.max(0, Math.min(W - size, f.x + f.w / 2 - size / 2));
      var y0 = Math.max(0, Math.min(H - size, f.y + f.h / 2 - size / 2));
      return [x0, y0, size, size].map(function (n) { return Math.round(n); }).join(' ');
    };

    var setHot = function (id, on) {
      qsa('[data-fid="' + id + '"]', demo).forEach(function (el) { el.classList.toggle('hot', on); });
    };

    var message = function (title, sub) {
      cardsEl.innerHTML = '<div class="review-empty">' + title + '<small>' + sub + '</small></div>';
    };

    var render = function () {
      confOut.textContent = conf.value + '%';
      var list = visibleFindings();

      // Image overlay boxes
      viewer.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sample image with detected findings outlined">' +
        '<use href="#demo-art" width="' + W + '" height="' + H + '"/>' +
        (loading ? '' : list.map(function (f) {
          return '<rect class="finding-box' + (f.dismissed ? ' dismissed' : '') + '" data-fid="' + f.id + '" x="' + f.x + '" y="' + f.y +
            '" width="' + f.w + '" height="' + f.h + '" rx="4"/>';
        }).join('')) + '</svg>';

      // Panel states, in the order a user would hit them
      if (!enabled.checked) { message('Findings review is off', 'Turn it on in Settings.'); return; }
      if (tool.value !== 'none') { message('Findings review is paused', 'It is disabled while the ' + tool.options[tool.selectedIndex].text + ' tool is in use.'); return; }
      if (loading) { message('Waiting for AI results…', 'The panel waits for the AI service to finish starting up.'); return; }
      if (!list.length) { message('No findings detected', 'Try lowering the minimum confidence.'); return; }

      cardsEl.innerHTML = '';
      list.forEach(function (f) {
        var card = document.createElement('div');
        card.className = 'f-card';
        card.tabIndex = 0;
        card.setAttribute('data-fid', f.id);
        card.innerHTML = '<svg viewBox="' + cropFor(f) + '" aria-hidden="true"><use href="#demo-art" width="' + W + '" height="' + H + '"/>' +
          '<rect x="' + f.x + '" y="' + f.y + '" width="' + f.w + '" height="' + f.h + '" fill="none" stroke="#ffd400" stroke-width="2" rx="4"/></svg>' +
          '<p>Type ' + f.type + (f.type === 'A' ? ' (priority)' : '') + (f.dismissed ? ' · dismissed' : '') + '</p>';
        card.addEventListener('mouseenter', function () { setHot(f.id, true); });
        card.addEventListener('mouseleave', function () { setHot(f.id, false); });
        card.addEventListener('focus', function () { setHot(f.id, true); });
        card.addEventListener('blur', function () { setHot(f.id, false); });
        cardsEl.appendChild(card);
      });

      // Hover sync from the image back to the panel
      qsa('.finding-box', viewer).forEach(function (box) {
        var id = box.getAttribute('data-fid');
        box.addEventListener('mouseenter', function () {
          setHot(id, true);
          var card = qs('.f-card[data-fid="' + id + '"]', cardsEl);
          if (card) card.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        });
        box.addEventListener('mouseleave', function () { setHot(id, false); });
      });
    };

    [enabled, tool, conf, rejected].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
    if (reload) {
      reload.addEventListener('click', function () {
        loading = true; render();
        setTimeout(function () { loading = false; render(); }, 1400);
      });
    }
    render();
  });

  // ---- Demo: aggregate verification heat map (all data below is invented for the demo)
  qsa('[data-demo="heatmap"]').forEach(function (demo) {
    var table = qs('[data-h="table"]', demo);
    var zoomSel = qs('[data-h="zoom"]', demo);
    var failOnly = qs('[data-h="failonly"]', demo);
    var readout = qs('[data-h="readout"]', demo);
    if (!table || !zoomSel || !failOnly || !readout) return;

    var RUNS = 200;
    var STEPS = 16;
    // "bad" is the value that counts as a failure for that variable.
    var vars = [
      { name: 'thermal_ok', bad: 'F', hot: { 5: 0.62, 6: 0.48, 7: 0.12 } },
      { name: 'power_ok', bad: 'F', hot: { 11: 0.34, 12: 0.08 } },
      { name: 'comm_window', bad: 'F', hot: { 3: 0.04, 9: 0.06, 14: 0.05 } },
      { name: 'fault_flag', bad: 'T', hot: { 6: 0.21, 13: 0.03 } },
      { name: 'attitude_ok', bad: 'F', hot: {} },
      { name: 'storage_ok', bad: 'F', hot: { 15: 0.02 } }
    ];

    // Tiny seeded generator so the demo looks the same on every visit.
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    vars.forEach(function (v) {
      v.fails = [];
      for (var t = 1; t <= STEPS; t++) {
        var p = v.hot[t] || 0;
        v.fails.push(p ? Math.round(RUNS * Math.min(1, p * (0.92 + rnd() * 0.16))) : 0);
      }
    });

    function level(count) {
      var r = count / RUNS;
      if (count === 0) return 0;
      if (r < 0.05) return 1;
      if (r < 0.15) return 2;
      if (r < 0.3) return 3;
      if (r < 0.5) return 4;
      return 5;
    }

    var selected = null; // { v: name, g: group index }

    function describe(v, g, size) {
      var from = g * size + 1;
      var to = Math.min(STEPS, from + size - 1);
      var worst = 0, worstStep = from;
      for (var t = from; t <= to; t++) {
        if (v.fails[t - 1] > worst) { worst = v.fails[t - 1]; worstStep = t; }
      }
      return { from: from, to: to, worst: worst, worstStep: worstStep };
    }

    function render() {
      var size = parseInt(zoomSel.value, 10);
      var groups = Math.ceil(STEPS / size);
      var rows = vars.filter(function (v) {
        return !failOnly.checked || v.fails.some(function (n) { return n > 0; });
      });

      var html = '<thead><tr><td></td>';
      for (var g = 0; g < groups; g++) {
        var a = g * size + 1, b = Math.min(STEPS, a + size - 1);
        html += '<th scope="col">' + (a === b ? a : a + '-' + b) + '</th>';
      }
      html += '</tr></thead><tbody>';
      rows.forEach(function (v) {
        html += '<tr><th scope="row">' + v.name + '</th>';
        for (var g2 = 0; g2 < groups; g2++) {
          var d = describe(v, g2, size);
          var label = v.name + ', time step' + (d.from === d.to ? ' ' + d.from : 's ' + d.from + ' to ' + d.to) + ': ' +
            (d.worst === 0 ? 'no failures in ' + RUNS + ' runs' : d.worst + ' of ' + RUNS + ' runs failed' + (size > 1 ? ' at the worst step' : ''));
          var isSel = selected && selected.v === v.name && selected.g === g2;
          html += '<td><button type="button" class="cell" data-level="' + level(d.worst) + '" data-v="' + v.name + '" data-g="' + g2 +
            '" aria-pressed="' + (isSel ? 'true' : 'false') + '" aria-label="' + label + '">' + (d.worst ? Math.round(d.worst / RUNS * 100) : '') + '</button></td>';
        }
        html += '</tr>';
      });
      html += '</tbody>';
      table.innerHTML = html;

      qsa('.cell', table).forEach(function (btn) {
        btn.addEventListener('click', function () {
          selected = { v: btn.getAttribute('data-v'), g: parseInt(btn.getAttribute('data-g'), 10) };
          var v = vars.filter(function (x) { return x.name === selected.v; })[0];
          var d = describe(v, selected.g, size);
          if (d.worst === 0) {
            readout.textContent = v.name + ' never failed in these steps across all ' + RUNS + ' runs. That tells the engineer this variable is not the problem here.';
          } else {
            readout.textContent = v.name + (size > 1 ? ' (worst step in the group: ' + d.worstStep + ')' : ' at step ' + d.from) + ': ' +
              d.worst + ' of ' + RUNS + ' runs failed (' + Math.round(d.worst / RUNS * 100) + '%). The most common failing value is ' + v.bad + '.';
          }
          qsa('.cell', table).forEach(function (c) { c.setAttribute('aria-pressed', String(c === btn)); });
        });
      });
    }

    zoomSel.addEventListener('change', function () { selected = null; readout.textContent = 'Select a cell to see the details.'; render(); });
    failOnly.addEventListener('change', render);
    render();
  });

  // ---- Demo: timeline display options (direction, node shape, palette, arrows). Data is invented.
  qsa('[data-demo="timeline"]').forEach(function (demo) {
    var stage = qs('[data-t="stage"]', demo);
    var dir = qs('[data-t="direction"]', demo);
    var shape = qs('[data-t="shape"]', demo);
    var palette = qs('[data-t="palette"]', demo);
    var arrows = qs('[data-t="arrows"]', demo);
    if (!stage || !dir || !shape || !palette || !arrows) return;

    var series = [
      { name: 'thermal_ok', values: [1, 1, 1, 0, 0, 1, 1, 1] },
      { name: 'power_ok', values: [1, 1, 0, 1, 1, 1, 0, 1] }
    ];
    var steps = series[0].values.length;

    function cell(v, name, step) {
      return '<td><span class="tl-cell" data-val="' + v + '" role="img" aria-label="' + name + ' is ' + (v ? 'true' : 'false') + ' at step ' + (step + 1) + '">' + (v ? 'T' : 'F') + '</span></td>';
    }

    function render() {
      var ltr = dir.value === 'ltr';
      stage.setAttribute('data-dir', dir.value);
      stage.setAttribute('data-shape', shape.value);
      stage.setAttribute('data-palette', palette.value);
      stage.setAttribute('data-arrows', arrows.checked ? 'on' : 'off');
      var html = '';
      var i, s;
      if (ltr) {
        html += '<thead><tr><td></td>';
        for (s = 0; s < steps; s++) html += '<th scope="col">' + (s + 1) + '</th>';
        html += '</tr></thead><tbody>';
        series.forEach(function (v) {
          html += '<tr><th scope="row">' + v.name + '</th>';
          for (s = 0; s < steps; s++) html += cell(v.values[s], v.name, s);
          html += '</tr>';
        });
      } else {
        html += '<thead><tr><td></td>';
        series.forEach(function (v) { html += '<th scope="col">' + v.name + '</th>'; });
        html += '</tr></thead><tbody>';
        for (s = 0; s < steps; s++) {
          html += '<tr><th scope="row">' + (s + 1) + '</th>';
          for (i = 0; i < series.length; i++) html += cell(series[i].values[s], series[i].name, s);
          html += '</tr>';
        }
      }
      html += '</tbody>';
      stage.innerHTML = html;
    }

    [dir, shape, palette, arrows].forEach(function (el) { el.addEventListener('change', render); });
    render();
  });

  // ---- Copy buttons (citations)
  qsa('[data-copy]').forEach(function (btn) {
    var label = qs('span', btn);
    var original = label ? label.textContent : '';
    btn.addEventListener('click', function () {
      var target = qs(btn.getAttribute('data-copy'));
      if (!target) return;
      var text = target.textContent;
      var done = function (msg) {
        if (label) label.textContent = msg;
        setTimeout(function () { if (label) label.textContent = original; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('Press Ctrl+C to copy'); });
      } else {
        var range = document.createRange();
        range.selectNodeContents(target);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        done('Selected, press Ctrl+C');
      }
    });
  });
})();
