(function () {
  'use strict';

  var WA_NUMBER = '972506523222';
  var LANG_KEY = 'ibnbari_lang';
  var A11Y_KEY = 'ibnbari_a11y';
  var WIZ_SEEN_KEY = 'ibnbari_wiz_seen';

  var currentLang = 'he';
  var wizState = {
    step: 1,
    pa: null,
    sub: null,
    lastFocus: null
  };

  function dict(lang) {
    var all = window.I18N || {};
    return all[lang] || all.he || {};
  }

  function t(key) {
    var d = dict(currentLang);
    return d[key] !== undefined ? d[key] : key;
  }

  function safeGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSet(storage, key, val) {
    try {
      storage.setItem(key, val);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------
   * 1. Language Switcher (he / ar / ru)
   * ------------------------------------------------------------------ */
  function applyLang(lang) {
    if (!window.I18N || !window.I18N[lang]) {
      lang = 'he';
    }
    currentLang = lang;
    safeSet(localStorage, LANG_KEY, lang);

    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ru' ? 'ltr' : 'rtl';

    var pageKey = document.body.getAttribute('data-page') || 'index';
    var pageTitle = t('title.' + pageKey);
    if (pageTitle && pageTitle !== 'title.' + pageKey) {
      document.title = pageTitle;
    }
    var metaDesc = document.querySelector('meta[name="description"]');
    var pageDesc = t('desc.' + pageKey);
    if (metaDesc && pageDesc && pageDesc !== 'desc.' + pageKey) {
      metaDesc.setAttribute('content', pageDesc);
    }

    var textNodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < textNodes.length; i++) {
      var el = textNodes[i];
      var k = el.getAttribute('data-i18n');
      var val = t(k);
      if (val !== undefined) {
        el.textContent = val;
      }
    }

    var phNodes = document.querySelectorAll('[data-i18n-ph]');
    for (var j = 0; j < phNodes.length; j++) {
      var phEl = phNodes[j];
      phEl.setAttribute('placeholder', t(phEl.getAttribute('data-i18n-ph')));
    }

    var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
    for (var m = 0; m < ariaNodes.length; m++) {
      var arEl = ariaNodes[m];
      arEl.setAttribute('aria-label', t(arEl.getAttribute('data-i18n-aria')));
    }

    var titleNodes = document.querySelectorAll('[data-i18n-title]');
    for (var n = 0; n < titleNodes.length; n++) {
      var tiEl = titleNodes[n];
      tiEl.setAttribute('title', t(tiEl.getAttribute('data-i18n-title')));
    }

    var langBtns = document.querySelectorAll('[data-lang]');
    for (var b = 0; b < langBtns.length; b++) {
      var btn = langBtns[b];
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    }

    updateWizardPicked();
    if (window.updateClosingRotator) window.updateClosingRotator();
  }

  function initLang() {
    var saved = safeGet(localStorage, LANG_KEY);
    if (saved && window.I18N && window.I18N[saved]) {
      applyLang(saved);
    } else {
      applyLang('he');
    }

    var langBtns = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < langBtns.length; i++) {
      langBtns[i].addEventListener('click', function () {
        applyLang(this.getAttribute('data-lang'));
      });
    }
  }

  /* ------------------------------------------------------------------
   * 2. Mobile Navigation & Header Scroll
   * ------------------------------------------------------------------ */
  function initNav() {
    var menuBtn = document.getElementById('menuBtn');
    var nav = document.getElementById('nav');
    if (!menuBtn || !nav) return;

    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ------------------------------------------------------------------
   * 3. Scroll-Reveal & Subtle Scroll-Linked Parallax (MOTION 2)
   * ------------------------------------------------------------------ */
  function initScrollEffects() {
    var staggerGroups = document.querySelectorAll('[data-stagger]');
    for (var g = 0; g < staggerGroups.length; g++) {
      var children = staggerGroups[g].children;
      for (var c = 0; c < children.length; c++) {
        if (!children[c].style.getPropertyValue('--d')) {
          children[c].style.setProperty('--d', (c * 0.05).toFixed(2) + 's');
        }
      }
    }

    var revealEls = document.querySelectorAll('.rv, .rv-img');
    function revealVisibleNow() {
      var vhNow = window.innerHeight || 800;
      for (var i = 0; i < revealEls.length; i++) {
        var el = revealEls[i];
        if (!el.classList.contains('in')) {
          var r = el.getBoundingClientRect();
          if (r.top < vhNow - 12 && r.bottom > 0) {
            el.classList.add('in');
          }
        }
      }
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('in');
            io.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.01, rootMargin: '0px 0px -10px 0px' });

      for (var r = 0; r < revealEls.length; r++) {
        io.observe(revealEls[r]);
      }
    } else {
      for (var k = 0; k < revealEls.length; k++) {
        revealEls[k].classList.add('in');
      }
    }
    revealVisibleNow();

    var siteHead = document.getElementById('siteHead');
    var progress = document.getElementById('progress');
    var bgEls = document.querySelectorAll('[data-bg]');
    var parEls = document.querySelectorAll('[data-par]');
    var parImgs = document.querySelectorAll('[data-par-img]');
    var ticking = false;

    function updateOnScroll() {
      ticking = false;
      revealVisibleNow();
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var vh = window.innerHeight || 800;

      if (siteHead) {
        siteHead.classList.toggle('compact', y > 32);
      }

      if (progress) {
        var docH = Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight
        ) - vh;
        var ratio = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        progress.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      var noMotion =
        document.documentElement.classList.contains('a11y-motion') ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (noMotion) return;

      for (var i = 0; i < bgEls.length; i++) {
        var bg = bgEls[i];
        var rect = bg.parentElement.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < vh) {
          var offset = (vh * 0.5 - (rect.top + rect.height * 0.5)) * -0.08;
          bg.style.setProperty('--bgy', offset.toFixed(1) + 'px');
        }
      }

      if (window.innerWidth > 720) {
        for (var j = 0; j < parEls.length; j++) {
          var pel = parEls[j];
          var speed = parseFloat(pel.getAttribute('data-par') || '0');
          var prect = pel.getBoundingClientRect();
          if (prect.bottom > 0 && prect.top < vh) {
            var dy = (vh * 0.5 - (prect.top + prect.height * 0.5)) * speed;
            pel.style.setProperty('--py', dy.toFixed(1) + 'px');
          }
        }
      }

      for (var m = 0; m < parImgs.length; m++) {
        var img = parImgs[m];
        var irect = img.parentElement.getBoundingClientRect();
        if (irect.bottom > 0 && irect.top < vh) {
          var idy = (vh * 0.5 - (irect.top + irect.height * 0.5)) * -0.06;
          img.style.setProperty('--py', idy.toFixed(1) + 'px');
        }
      }
    }

    function requestTick() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
    updateOnScroll();
  }

  /* ------------------------------------------------------------------
   * 4. 4-Window Sequential Consultation Wizard (#wizard)
   * ------------------------------------------------------------------ */
  function updateWizardPicked() {
    var box = document.getElementById('wPicked');
    if (!box) return;
    if (!wizState.pa) {
      box.textContent = '';
      return;
    }
    var label = t('w.picked') + ': ' + t('pa.' + wizState.pa + '.t');
    if (wizState.pa === 'bl' && wizState.sub) {
      label += ' / ' + t('bl.' + wizState.sub);
    }
    box.textContent = label;
  }

  function setWizardStep(step) {
    wizState.step = step;
    var panes = document.querySelectorAll('#wizard .pane');
    for (var i = 0; i < panes.length; i++) {
      var p = parseInt(panes[i].getAttribute('data-pane'), 10);
      panes[i].classList.toggle('on', p === step);
    }

    var steps = document.querySelectorAll('#wizard .stepper [data-st]');
    for (var j = 0; j < steps.length; j++) {
      var st = parseInt(steps[j].getAttribute('data-st'), 10);
      var activeStep = step === 5 ? 4 : step;
      steps[j].classList.toggle('on', st === activeStep);
      steps[j].classList.toggle('done', st < activeStep);
    }

    var err = document.getElementById('wErr');
    if (err) err.textContent = '';

    if (step === 4) {
      updateWizardPicked();
      var nameInput = document.getElementById('wName');
      if (nameInput) {
        setTimeout(function () { nameInput.focus(); }, 40);
      }
    }
  }

  function openWizard(preselectedPa, triggerEl) {
    var dlg = document.getElementById('wizard');
    if (!dlg) return;

    wizState.lastFocus = triggerEl || document.activeElement;
    safeSet(sessionStorage, WIZ_SEEN_KEY, '1');

    if (preselectedPa) {
      wizState.pa = preselectedPa;
      wizState.sub = null;
      if (preselectedPa === 'bl') {
        setWizardStep(2);
      } else {
        setWizardStep(3);
      }
    } else {
      wizState.pa = null;
      wizState.sub = null;
      setWizardStep(1);
    }

    dlg.classList.add('open');
    document.body.style.overflow = 'hidden';

    var closeBtn = document.getElementById('wClose');
    if (closeBtn && wizState.step !== 4) {
      setTimeout(function () { closeBtn.focus(); }, 40);
    }
  }

  function closeWizard() {
    var dlg = document.getElementById('wizard');
    if (!dlg || !dlg.classList.contains('open')) return;
    dlg.classList.remove('open');
    document.body.style.overflow = '';
    if (wizState.lastFocus && typeof wizState.lastFocus.focus === 'function') {
      wizState.lastFocus.focus();
    }
  }

  function validPhone(val) {
    var digits = (val || '').replace(/\D/g, '');
    return digits.length >= 9 && digits.length <= 15;
  }

  function buildWhatsAppUrl(name, phone, topic) {
    var lines = [
      t('w.title'),
      t('bar.name').replace('* ', '') + ': ' + name,
      t('bar.phone').replace('* ', '') + ': ' + phone,
      t('w.picked') + ': ' + topic
    ];
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function initWizard() {
    var dlg = document.getElementById('wizard');
    if (!dlg) return;

    var triggers = document.querySelectorAll('[data-open-wizard]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function () {
        var pa = this.getAttribute('data-pa') || null;
        openWizard(pa, this);
      });
    }

    var closeBtn = document.getElementById('wClose');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeWizard);
    }

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) {
        closeWizard();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (dlg.classList.contains('open')) {
          closeWizard();
        }
        var a11yPanel = document.getElementById('a11yPanel');
        var a11yFab = document.getElementById('a11yFab');
        if (a11yPanel && !a11yPanel.hidden) {
          a11yPanel.hidden = true;
          if (a11yFab) a11yFab.setAttribute('aria-expanded', 'false');
        }
      }
    });

    var opts1 = document.getElementById('wOpts1');
    if (opts1) {
      opts1.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-w1]');
        if (!btn) return;
        var paId = btn.getAttribute('data-w1');
        wizState.pa = paId;
        wizState.sub = null;
        if (paId === 'bl') {
          setWizardStep(2);
        } else {
          setWizardStep(3);
        }
      });
    }

    var opts2 = document.getElementById('wOpts2');
    if (opts2) {
      opts2.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-w2]');
        if (!btn) return;
        wizState.sub = btn.getAttribute('data-w2');
        setWizardStep(3);
      });
    }

    var yesBtn = document.getElementById('wYes');
    if (yesBtn) {
      yesBtn.addEventListener('click', function () {
        setWizardStep(4);
      });
    }

    var noBtn = document.getElementById('wNo');
    if (noBtn) {
      noBtn.addEventListener('click', closeWizard);
    }

    var backBtns = dlg.querySelectorAll('[data-back]');
    for (var b = 0; b < backBtns.length; b++) {
      backBtns[b].addEventListener('click', function () {
        if (wizState.step === 2) {
          setWizardStep(1);
        } else if (wizState.step === 3) {
          setWizardStep(wizState.pa === 'bl' ? 2 : 1);
        } else if (wizState.step === 4) {
          setWizardStep(3);
        }
      });
    }

    var form = document.getElementById('wForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameEl = document.getElementById('wName');
        var phoneEl = document.getElementById('wPhone');
        var errEl = document.getElementById('wErr');
        var name = (nameEl.value || '').trim();
        var phone = (phoneEl.value || '').trim();

        nameEl.setAttribute('aria-invalid', !name ? 'true' : 'false');
        phoneEl.setAttribute('aria-invalid', !validPhone(phone) ? 'true' : 'false');

        if (!name || !phone) {
          if (errEl) errEl.textContent = t('err.req');
          (!name ? nameEl : phoneEl).focus();
          return;
        }
        if (!validPhone(phone)) {
          if (errEl) errEl.textContent = t('err.phone');
          phoneEl.focus();
          return;
        }

        var topic = t('pa.' + (wizState.pa || 'other') + '.t');
        if (wizState.pa === 'bl' && wizState.sub) {
          topic += ' - ' + t('bl.' + wizState.sub);
        }
        var url = buildWhatsAppUrl(name, phone, topic);
        var waLink = document.getElementById('wWaLink');
        if (waLink) waLink.setAttribute('href', url);

        setWizardStep(5);
        window.open(url, '_blank', 'noopener');
      });
    }

    // Auto-open once per session on the home page after 9s if the user hasn't interacted with it
    if (document.body.getAttribute('data-page') === 'index' && !safeGet(sessionStorage, WIZ_SEEN_KEY)) {
      setTimeout(function () {
        if (!safeGet(sessionStorage, WIZ_SEEN_KEY) && !dlg.classList.contains('open')) {
          openWizard(null, null);
        }
      }, 9000);
    }
  }

  /* ------------------------------------------------------------------
   * 5. Persistent Sticky Bottom Bar (#barForm)
   * ------------------------------------------------------------------ */
  function initBottomBar() {
    var bar = document.getElementById('bar');
    var toggle = document.getElementById('barToggle');
    var form = document.getElementById('barForm');
    var msg = document.getElementById('barMsg');
    if (!bar || !form) return;

    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = bar.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    function showBarMessage(text, isError) {
      if (!msg) return;
      msg.textContent = text;
      msg.classList.toggle('err', !!isError);
      msg.hidden = false;
      clearTimeout(showBarMessage._t);
      showBarMessage._t = setTimeout(function () {
        msg.hidden = true;
      }, 5000);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = document.getElementById('barName');
      var phoneEl = document.getElementById('barPhone');
      var helpEl = document.getElementById('barHelp');

      var name = (nameEl.value || '').trim();
      var phone = (phoneEl.value || '').trim();
      var help = (helpEl.value || '').trim();

      nameEl.setAttribute('aria-invalid', !name ? 'true' : 'false');
      phoneEl.setAttribute('aria-invalid', !phone ? 'true' : 'false');
      helpEl.setAttribute('aria-invalid', !help ? 'true' : 'false');

      if (!name || !phone || !help) {
        showBarMessage(t('err.req'), true);
        (!name ? nameEl : !phone ? phoneEl : helpEl).focus();
        return;
      }
      if (!validPhone(phone)) {
        phoneEl.setAttribute('aria-invalid', 'true');
        showBarMessage(t('err.phone'), true);
        phoneEl.focus();
        return;
      }

      showBarMessage(t('bar.ok'), false);
      var url = buildWhatsAppUrl(name, phone, help);
      window.open(url, '_blank', 'noopener');
      form.reset();
    });
  }

  /* ------------------------------------------------------------------
   * 6. Accessibility Toolbar (#a11yFab / #a11yPanel)
   * ------------------------------------------------------------------ */
  function initA11y() {
    var fab = document.getElementById('a11yFab');
    var panel = document.getElementById('a11yPanel');
    var pageOpenBtn = document.getElementById('a11yOpenBtn');
    if (!fab || !panel) return;

    var state = { text: false, contrast: false, links: false, motion: false };
    try {
      var saved = JSON.parse(safeGet(localStorage, A11Y_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        state.text = !!saved.text;
        state.contrast = !!saved.contrast;
        state.links = !!saved.links;
        state.motion = !!saved.motion;
      }
    } catch (e) {}

    function syncA11y() {
      var html = document.documentElement;
      html.classList.toggle('a11y-text', state.text);
      html.classList.toggle('a11y-contrast', state.contrast);
      html.classList.toggle('a11y-links', state.links);
      html.classList.toggle('a11y-motion', state.motion);

      var btns = panel.querySelectorAll('[data-a11y]');
      for (var i = 0; i < btns.length; i++) {
        var k = btns[i].getAttribute('data-a11y');
        if (k !== 'reset') {
          btns[i].setAttribute('aria-pressed', state[k] ? 'true' : 'false');
        }
      }
      safeSet(localStorage, A11Y_KEY, JSON.stringify(state));
    }

    function togglePanel(forceOpen) {
      var next = forceOpen !== undefined ? !forceOpen : !panel.hidden;
      panel.hidden = next;
      fab.setAttribute('aria-expanded', !next ? 'true' : 'false');
    }

    fab.addEventListener('click', function () {
      togglePanel();
    });

    if (pageOpenBtn) {
      pageOpenBtn.addEventListener('click', function () {
        togglePanel(true);
        var firstBtn = panel.querySelector('button');
        if (firstBtn) firstBtn.focus();
      });
    }

    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-a11y]');
      if (!btn) return;
      var k = btn.getAttribute('data-a11y');
      if (k === 'reset') {
        state = { text: false, contrast: false, links: false, motion: false };
      } else if (k in state) {
        state[k] = !state[k];
      }
      syncA11y();
    });

    syncA11y();
  }

  /* ------------------------------------------------------------------
   * 7. Hero Shahda Photo Rotator, Closing Taglines Rotator, Practice Modal
   * ------------------------------------------------------------------ */
  function initHeroRotator() {
    var boxes = document.querySelectorAll('[data-rotator]');
    for (var b = 0; b < boxes.length; b++) {
      (function (box) {
        var imgs = box.querySelectorAll('img');
        if (imgs.length < 2) return;
        var idx = 0;
        var ms = parseInt(box.getAttribute('data-rotator'), 10) || 4000;
        setInterval(function () {
          if (document.documentElement.classList.contains('a11y-motion')) return;
          imgs[idx].classList.remove('active');
          idx = (idx + 1) % imgs.length;
          imgs[idx].classList.add('active');
        }, ms);
      })(boxes[b]);
    }
  }

  function initClosingRotator() {
    var el = document.getElementById('closingRotator');
    if (!el) return;
    var idx = 0;

    function getList() {
      var d = dict(currentLang);
      return Array.isArray(d['close.list']) ? d['close.list'] : [t('close.t')];
    }

    window.updateClosingRotator = function () {
      var list = getList();
      el.textContent = list[idx % list.length];
    };

    window.updateClosingRotator();

    setInterval(function () {
      if (document.documentElement.classList.contains('a11y-motion')) return;
      var list = getList();
      if (list.length < 2) return;
      el.classList.add('fading');
      setTimeout(function () {
        idx = (idx + 1) % list.length;
        el.textContent = list[idx];
        el.classList.remove('fading');
      }, 480);
    }, 5200);
  }

  function initPracticeModal() {
    var modal = document.getElementById('paModal');
    var titleEl = document.getElementById('paModalTitle');
    var bodyEl = document.getElementById('paModalBody');
    var closeBtn = document.getElementById('paModalClose');
    if (!modal || !titleEl || !bodyEl) return;
    var lastFocus = null;

    function close() {
      modal.classList.remove('open');
      if (lastFocus) lastFocus.focus();
    }

    function open(key) {
      var all = window.PA_ARTICLES || {};
      var langMap = all[currentLang] || all.he || {};
      var art = langMap[key] || (all.he && all.he[key]);
      if (!art) return;

      lastFocus = document.activeElement;
      titleEl.textContent = art.title || '';
      bodyEl.innerHTML = '';

      if (Array.isArray(art.sections)) {
        for (var i = 0; i < art.sections.length; i++) {
          var sec = art.sections[i];
          if (sec.h) {
            var h = document.createElement('h4');
            h.textContent = sec.h;
            bodyEl.appendChild(h);
          }
          if (Array.isArray(sec.p)) {
            for (var j = 0; j < sec.p.length; j++) {
              var p = document.createElement('p');
              p.textContent = sec.p[j];
              bodyEl.appendChild(p);
            }
          }
          if (Array.isArray(sec.ul) && sec.ul.length) {
            var ul = document.createElement('ul');
            for (var k = 0; k < sec.ul.length; k++) {
              var li = document.createElement('li');
              li.textContent = sec.ul[k];
              ul.appendChild(li);
            }
            bodyEl.appendChild(ul);
          }
        }
      }

      var ctaWrap = document.createElement('div');
      ctaWrap.className = 'pa-article-cta';
      var wizBtn = document.createElement('button');
      wizBtn.type = 'button';
      wizBtn.className = 'btn btn-wine';
      wizBtn.textContent = t('hero.cta');
      wizBtn.addEventListener('click', function () {
        close();
        var wizTrigger = document.querySelector('[data-open-wizard]');
        if (wizTrigger) wizTrigger.click();
      });
      ctaWrap.appendChild(wizBtn);
      bodyEl.appendChild(ctaWrap);

      modal.classList.add('open');
      if (closeBtn) closeBtn.focus();
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-read-pa]');
      if (btn) {
        e.preventDefault();
        open(btn.getAttribute('data-read-pa'));
      }
    });

    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('open')) close();
    });
  }

  /* ------------------------------------------------------------------
   * Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initLang();
    initNav();
    initScrollEffects();
    initHeroRotator();
    initClosingRotator();
    initPracticeModal();
    initWizard();
    initBottomBar();
    initA11y();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
