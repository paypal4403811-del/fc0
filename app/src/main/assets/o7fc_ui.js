/* O7FC v8.0.0 PRO — Bilingual (AR/EN) Joker + FUTGenie Native In-Page UI & Full-Screen Hub
 * Upgrades:
 * - Isolated RTL/LTR: NEVER mutates document.documentElement dir or EA's native DOM
 * - Zero orphan buttons: unified Event Delegation via data-action & data-bind on #o7fc-sheet
 * - Zero keyboard close on typing: partial DOM updates for #o7-lock-search, Tax Calc, Buy vs Craft
 * - Custom in-app input modals (replaces window.prompt which breaks in Android WebView)
 * - FUTGenie-style Gallery Hub (Overview / Earn tokens / Best buys / Cards + Goal Progress + Level Rewards)
 * - Fodder Upgrade Ladder sub-tab + Continuous Auto-Grind + Fodder Forecast + Unassigned Cleaner
 */
(function (root) {
  'use strict';

  if (root.__O7FC_UI_V6__) return;
  root.__O7FC_UI_V6__ = true;

  var S = root.O7FCSolver;
  var Store = root.O7FCStore;
  var Api = root.O7FCApi;
  var Runner = root.O7FCRunner;
  var Native = Store.Native;

  var I18N = {
    ar: {
      tab_sbc: 'SBC',
      tab_gallery: 'Gallery',
      tab_market: 'السوق',
      tab_club: 'النادي',
      tab_settings: 'الإعدادات',
      sub_run: 'تشغيل',
      sub_ladder: 'الترقية 🪜',
      sub_rules: 'القواعد',
      sub_loop: 'الدورة و Pick',
      sb_title: 'حدود الأمان التقديرية قبل تقييد EA (مستقلة لكل منصة)',
      sb_hour: 'متبقي هذه الساعة',
      sb_day: 'متبقي اليوم',
      shield_title: '🛡️ منع كروت الأحداث (Event Shield)',
      shield_on: 'محمي بالكامل ✓',
      shield_off: 'موقوف ⚠️',
      shield_desc: 'يحظر Promo وTOTW وHero وIcon وHolographic وHall of FUT وEvolution وLoan تلقائياً.',
      solve_sbc: '⚡ حل التحدي (Solve SBC)',
      grind_until_hit: '🔥 لوب جرايند (اعمل وافتح لحد حد كويس)',
      same_last: '🔁 نفس المرة اللي فاتت',
      preview_pitch: '👁️ معاينة على الملعب',
      sweep_dupes: '🧹 كنس المكررات',
      recycle_unassigned: '📦 تدوير Unassigned',
      clean_unassigned: '🧼 تنظيف Unassigned',
      queue_set: '🧩 حل المجموعة بالتتابع',
      pick_now: '🎯 فحص الأسعار واختيار Player Pick الآن',
      save_tpl: '💾 حفظ الإعداد الحالي كقالب',
      refresh_club: '🔄 تحديث النادي + Storage + Evos',
      gal_all: 'الكل',
      gal_have: 'معاك الآن',
      gal_had: 'كان معاك',
      gal_scan: 'Sync all',
      gal_note: 'ملاحظة EA: تقييم الجاليري يتم داخل اللعبة فقط (الكونسول/PC) — اضغط أي كارت لفتح سعره الحي.',
      mkt_scan: '📊 فحص أسعار الفودر الحية',
      mkt_relist: '🔄 إعادة عرض الانتقالات (Auto-Relist)',
      price_feed_title: '🌐 محرك الأسعار الهجين (Remote JSON + FUTBIN/FUT.GG)',
      tax_title: '🧮 حاسبة ضريبة EA (5%) + سلّم الأسعار القانوني',
      lock_search_ph: '🔍 ابحث بالاسم أو الريت لقفل/فك لاعب...',
      new_today: 'جديد اليوم',
      ending_soon: 'ينتهي قريباً',
      daily_sbcs: 'تحديات يومية'
    },
    en: {
      tab_sbc: 'SBC',
      tab_gallery: 'Gallery',
      tab_market: 'Prices',
      tab_club: 'Club',
      tab_settings: 'Settings',
      sub_run: 'Run',
      sub_ladder: 'Ladder 🪜',
      sub_rules: 'Rules',
      sub_loop: 'Loop & Pick',
      sb_title: 'Safe SBCs left before EA may limit you (independent per platform)',
      sb_hour: 'left this hour',
      sb_day: 'left today',
      shield_title: '🛡️ Exclude Special / Event Cards',
      shield_on: 'PROTECTED ✓',
      shield_off: 'OFF ⚠️',
      shield_desc: 'Blocks Promo, TOTW, Hero, Icon, Holographic, Hall of FUT, Evolution & Loans automatically.',
      solve_sbc: '⚡ Solve SBC',
      grind_until_hit: '🔥 Auto-Grind Until Good Pull',
      same_last: '🔁 Same as last time',
      preview_pitch: '👁️ Preview on Pitch',
      sweep_dupes: '🧹 Sweep Duplicates',
      recycle_unassigned: '📦 Recycle Unassigned',
      clean_unassigned: '🧼 Clean Unassigned',
      queue_set: '🧩 Solve Full Set Queue',
      pick_now: '🎯 Verify Prices & Pick Player Pick',
      save_tpl: '💾 Save Current as Template',
      refresh_club: '🔄 Sync Club + Storage + Evos',
      gal_all: 'All',
      gal_have: 'Have',
      gal_had: 'You had him',
      gal_scan: 'Sync all',
      gal_note: 'EA Rule: Grading is in-game only (Console/PC) — tap any card to open its live price.',
      mkt_scan: '📊 Scan Live Fodder Prices',
      mkt_relist: '🔄 Auto-Relist Expired Transfers',
      price_feed_title: '🌐 Hybrid Price Engine (Remote JSON + FUTBIN/FUT.GG)',
      tax_title: '🧮 EA 5% Tax Calculator + Legal Price Ladder',
      lock_search_ph: '🔍 Search name or rating to lock/unlock...',
      new_today: 'New today',
      ending_soon: 'Ending soon',
      daily_sbcs: 'Daily SBCs'
    }
  };

  function tr(key) {
    var lang = (Store.cfg.lang === 'en') ? 'en' : 'ar';
    return (I18N[lang] && I18N[lang][key]) || (I18N.ar[key] || key);
  }

  function trText(text) {
    return (Store && typeof Store.trText === 'function') ? Store.trText(text) : text;
  }

  /* Scoped DOM Localization — ONLY translates O7FC containers, NEVER touches EA's native DOM */
  function applyDomLocalization(rootEl) {
    if (Store.cfg.lang !== 'en' || !rootEl) return;
    var attrs = ['placeholder', 'title', 'aria-label'];
    var nodes = rootEl.querySelectorAll ? rootEl.querySelectorAll('*') : [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      for (var a = 0; a < attrs.length; a++) {
        var attr = attrs[a];
        if (el.hasAttribute(attr)) el.setAttribute(attr, trText(el.getAttribute(attr)));
      }
    }

    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    var textNode;
    while ((textNode = walker.nextNode())) {
      var next = trText(textNode.nodeValue);
      if (next !== textNode.nodeValue) textNode.nodeValue = next;
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtShortCoins(n) {
    var v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1000) return (v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(v);
  }

  function fmtTimeAgo(ts) {
    if (!ts) return Store.cfg.lang === 'en' ? 'Never' : 'لم يُفحص بعد';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return Store.cfg.lang === 'en' ? 'just now' : 'الآن';
    var mins = Math.floor(diffSec / 60);
    if (mins < 60) return Store.cfg.lang === 'en' ? (mins + ' m ago') : ('منذ ' + mins + ' د');
    var hrs = Math.floor(mins / 60);
    return Store.cfg.lang === 'en' ? (hrs + ' h ago') : ('منذ ' + hrs + ' س');
  }

  /* WebView-Safe Custom Input Modal (Replaces window.prompt) */
  function showTextInputModal(opts) {
    return new Promise(function (resolve) {
      var o = opts || {};
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
      var fieldHtml = o.multiline
        ? ('<textarea class="o7-textarea" id="o7-in-modal-val" placeholder="' + escapeHtml(o.placeholder || '') + '">' + escapeHtml(o.defaultValue || '') + '</textarea>')
        : ('<input class="o7-input" id="o7-in-modal-val" type="text" placeholder="' + escapeHtml(o.placeholder || '') + '" value="' + escapeHtml(o.defaultValue || '') + '">');

      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>' + escapeHtml(o.title || 'إدخال') + '</span></div>' +
          (o.hint ? ('<div class="o7-muted">' + escapeHtml(o.hint) + '</div>') : '') +
          fieldHtml +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-in-ok" type="button">' + escapeHtml(o.okLabel || 'حفظ ✓') + '</button>' +
            '<button class="o7-btn o7-btn-danger" id="o7-prev-cancel" type="button">إلغاء</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(ov);
      var inputEl = ov.querySelector('#o7-in-modal-val');
      if (inputEl) setTimeout(function () { try { inputEl.focus(); } catch (e) {} }, 60);
      ov.querySelector('#o7-in-ok').onclick = function () {
        var val = inputEl ? inputEl.value : '';
        ov.remove();
        resolve(val);
      };
      ov.querySelector('#o7-prev-cancel').onclick = function () {
        ov.remove();
        resolve(null);
      };
    });
  }

  function applyThemeToShell() {
    var t = Store.cfg.theme || 'emerald';
    var ids = ['o7fc-sheet', 'o7fc-inpage-sbc', 'o7fc-home-widget', 'o7fc-toast', 'o7fc-top-badge', 'o7fc-pill'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.setAttribute('data-o7-theme', t);
    }
  }

  function showOnboardingWizard() {
    if (document.getElementById('o7-wizard-ov')) return;
    var cfg = Store.cfg;
    var ov = document.createElement('div');
    ov.id = 'o7-wizard-ov';
    ov.className = 'o7-preview-overlay';
    ov.dir = cfg.lang === 'en' ? 'ltr' : 'rtl';

    function paintWizard() {
      ov.dir = cfg.lang === 'en' ? 'ltr' : 'rtl';
      ov.innerHTML =
        '<div class="o7-card o7-prev-card" data-o7-theme="' + escapeHtml(cfg.theme || 'emerald') + '">' +
          '<div class="o7-card-title">' +
            '<span>✨ مرحباً بك في O7FC v' + Store.VERSION + ' <span class="o7-pro-tag">PRO</span></span>' +
          '</div>' +
          '<div class="o7-notice ok">🛡️ <b>درع حماية كروت الأحداث والإعارات والتشكيلة النشطة مفعّل تلقائياً</b> — خصّص تجربتك في 10 ثواني:</div>' +
          '<div class="o7-label">1️⃣ اللغة (Language)</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-sm ' + (cfg.lang !== 'en' ? 'o7-btn-primary' : 'o7-btn-secondary') + '" data-wiz="lang-ar" type="button">🇪🇬 العربية</button>' +
            '<button class="o7-btn o7-btn-sm ' + (cfg.lang === 'en' ? 'o7-btn-primary' : 'o7-btn-secondary') + '" data-wiz="lang-en" type="button">🇬🇧 English</button>' +
          '</div>' +
          '<div class="o7-label">2️⃣ الثيم التفاعلي (Visual Theme)</div>' +
          '<div class="o7-theme-grid">' +
            '<button class="o7-theme-btn ' + ((cfg.theme || 'emerald') === 'emerald' ? 'active' : '') + '" data-wiz="theme-emerald" type="button"><span class="o7-theme-swatch emerald"></span><span>Emerald Pro</span></button>' +
            '<button class="o7-theme-btn ' + (cfg.theme === 'joker' ? 'active' : '') + '" data-wiz="theme-joker" type="button"><span class="o7-theme-swatch joker"></span><span>Joker Neon</span></button>' +
            '<button class="o7-theme-btn ' + (cfg.theme === 'gold' ? 'active' : '') + '" data-wiz="theme-gold" type="button"><span class="o7-theme-swatch gold"></span><span>Genie Gold</span></button>' +
          '</div>' +
          '<div class="o7-label">3️⃣ أسلوب اللعب المفضّل</div>' +
          '<div class="o7-grid-3">' +
            '<button class="o7-btn o7-btn-sm ' + (cfg.activePreset === 'grind_81_82' ? 'o7-btn-indigo' : 'o7-btn-secondary') + '" data-wiz="preset-grind" type="button">تدوير 81–82</button>' +
            '<button class="o7-btn o7-btn-sm ' + (cfg.activePreset === 'mid_83_84' ? 'o7-btn-indigo' : 'o7-btn-secondary') + '" data-wiz="preset-mid" type="button">متوازن 83–84</button>' +
            '<button class="o7-btn o7-btn-sm ' + (cfg.activePreset === 'high_85_86' ? 'o7-btn-indigo' : 'o7-btn-secondary') + '" data-wiz="preset-high" type="button">فودر 85–86</button>' +
          '</div>' +
          '<button class="o7-btn o7-btn-primary" style="width:100%;margin-top:6px;" id="o7-wiz-done" type="button">🚀 ابدأ استخدام O7FC PRO</button>' +
        '</div>';
    }

    paintWizard();
    document.body.appendChild(ov);

    ov.addEventListener('click', function (ev) {
      var done = ev.target && ev.target.closest ? ev.target.closest('#o7-wiz-done') : null;
      if (done) {
        cfg.onboardingDone = true;
        Store.saveState();
        ov.remove();
        applyThemeToShell();
        renderModal();
        refreshInPageDecorators();
        showToast('ok', '✓ تم حفظ تفضيلاتك — O7FC v' + Store.VERSION + ' PRO جاهز!');
        return;
      }
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-wiz]') : null;
      if (!b) return;
      var w = b.getAttribute('data-wiz');
      if (w === 'lang-ar') cfg.lang = 'ar';
      else if (w === 'lang-en') cfg.lang = 'en';
      else if (w === 'theme-emerald') cfg.theme = 'emerald';
      else if (w === 'theme-joker') cfg.theme = 'joker';
      else if (w === 'theme-gold') cfg.theme = 'gold';
      else if (w === 'preset-grind') { cfg.activePreset = 'grind_81_82'; cfg.maxRating = 82; cfg.maxRuns = 10; }
      else if (w === 'preset-mid')   { cfg.activePreset = 'mid_83_84';   cfg.maxRating = 84; cfg.maxRuns = 5; }
      else if (w === 'preset-high')  { cfg.activePreset = 'high_85_86';  cfg.maxRating = 86; cfg.maxRuns = 3; }
      Store.saveState();
      applyThemeToShell();
      paintWizard();
    });
  }

  function noticeHtml() {
    var n = Store.runtime.lastNotice;
    if (!n) return '';
    var diagExtra = (n.type === 'err' || n.type === 'warn')
      ? '<div style="margin-top:6px;"><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="inspect-live" type="button">📋 نسخ تقرير الخطأ والشاشة</button></div>'
      : '';
    return '<div class="o7-notice ' + n.type + '">' + escapeHtml(n.text) + diagExtra + '</div>';
  }

  /* =========================================================
   * NATIVE EA INTEGRATIONS (Bottom Nav, Top Pill, Draggable Pill)
   * ========================================================= */
  var pillIdleTimer = null;
  function wakePill() {
    var pill = document.getElementById('o7fc-pill');
    if (!pill) return;
    pill.classList.remove('idle');
    clearTimeout(pillIdleTimer);
    pillIdleTimer = setTimeout(function () {
      if (!Store.runtime.running && !Store.runtime.modalOpen) pill.classList.add('idle');
    }, 3500);
  }

  function makePillDraggable(pill) {
    var dragging = false, moved = false, startX = 0, startY = 0, origLeft = 0, origTop = 0, holdTimer = null;
    function pt(e) { return (e.touches && e.touches[0]) ? e.touches[0] : e; }

    function onStart(e) {
      if (e.target && e.target.id === 'o7fc-pill-quick') return;
      wakePill();
      var p = pt(e);
      var rect = pill.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = p.clientX;
      startY = p.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () {
        if (!moved && Store.runtime.running) {
          Runner.control('stopAll');
          moved = true;
        }
      }, 650);
    }

    function onMove(e) {
      if (!dragging) return;
      var p = pt(e);
      var dx = p.clientX - startX;
      var dy = p.clientY - startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        moved = true;
        clearTimeout(holdTimer);
        if (e.cancelable) e.preventDefault();
        var nl = Math.max(6, Math.min(window.innerWidth - pill.offsetWidth - 6, origLeft + dx));
        var nt = Math.max(38, Math.min(window.innerHeight - pill.offsetHeight - 66, origTop + dy));
        pill.style.left = nl + 'px';
        pill.style.top = nt + 'px';
        pill.style.bottom = 'auto';
        pill.style.right = 'auto';
      }
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      clearTimeout(holdTimer);
      if (moved) {
        var rect = pill.getBoundingClientRect();
        var snapLeft = (rect.left + rect.width / 2) < window.innerWidth / 2
          ? 8
          : Math.max(8, window.innerWidth - pill.offsetWidth - 8);
        pill.style.left = snapLeft + 'px';
        try { localStorage.setItem('o7fc_pill_pos_v6', JSON.stringify({ left: snapLeft, top: Math.round(rect.top) })); } catch (e) {}
      } else {
        if (Store.runtime.running) Runner.control('togglePause');
        else openModal(Store.runtime.activeTab || 'sbc');
      }
    }

    pill.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    pill.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
  }

  function findEaTabByRole(nav, role) {
    var kids = nav.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (!el || el.id === 'o7fc-nav-tab' || el.id === 'o7fc-sbc-tab') continue;
      var cls = String(el.className || '').toLowerCase();
      var txt = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (role === 'transfers' && (cls.indexOf('transfer') !== -1 || txt === 'transfers' || txt === 'الانتقالات')) return el;
      if (role === 'sbc' && (cls.indexOf('sbc') !== -1 || txt === 'sbc')) return el;
      if (role === 'squads' && (cls.indexOf('squad') !== -1 || txt === 'squads' || txt === 'التشكيلات')) return el;
    }
    return null;
  }

  function ensureEaBottomNavTab() {
    var nav = document.querySelector('.ut-tab-bar, nav.ut-tab-bar');
    if (!nav) return false;

    var transfersTab = findEaTabByRole(nav, 'transfers');
    var eaHasSbcTab = Boolean(findEaTabByRole(nav, 'sbc'));

    // Optional SBC tab directly before O7FC (matches Joker: Home | Squads | SBC | O7FC | Transfers | Store | Club)
    var sbcBtn = document.getElementById('o7fc-sbc-tab');
    if (!eaHasSbcTab) {
      if (!sbcBtn) {
        sbcBtn = document.createElement('button');
        sbcBtn.id = 'o7fc-sbc-tab';
        sbcBtn.type = 'button';
        sbcBtn.className = 'ut-tab-bar-item';
        sbcBtn.innerHTML = '<span class="o7-nav-ico-sbc">◎</span><span class="o7-nav-lbl">SBC</span>';
        sbcBtn.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (!Api.openEaSbcHubTile()) {
            Store.runtime.sbcSubTab = 'run';
            openModal('sbc');
          }
        };
      }
    } else if (sbcBtn) {
      sbcBtn.remove();
      sbcBtn = null;
    }

    var o7Btn = document.getElementById('o7fc-nav-tab');
    if (!o7Btn) {
      o7Btn = document.createElement('button');
      o7Btn.id = 'o7fc-nav-tab';
      o7Btn.type = 'button';
      o7Btn.className = 'ut-tab-bar-item';
      o7Btn.innerHTML =
        '<span class="o7-nav-dot" id="o7-nav-dot"></span>' +
        '<span class="o7-nav-ico">O7</span>' +
        '<span class="o7-nav-lbl">O7FC</span>';
      o7Btn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        openModal(Store.runtime.activeTab || 'sbc');
      };
    }

    // ALWAYS keep centered directly before Transfers (re-positions automatically if EA mounted late!)
    if (transfersTab) {
      if (o7Btn.nextElementSibling !== transfersTab) {
        nav.insertBefore(o7Btn, transfersTab);
      }
      if (sbcBtn && sbcBtn.nextElementSibling !== o7Btn) {
        nav.insertBefore(sbcBtn, o7Btn);
      }
    } else if (!o7Btn.parentNode) {
      var children = nav.children;
      var mid = Math.floor(children.length / 2);
      if (children[mid]) nav.insertBefore(o7Btn, children[mid]);
      else nav.appendChild(o7Btn);
    }

    var dot = document.getElementById('o7-nav-dot');
    if (dot) {
      dot.className = 'o7-nav-dot ' + (Store.runtime.running ? 'run' : (Api.hasEAServices() ? 'on' : ''));
    }
    return true;
  }

  /* =========================================================
   * IN-PAGE NATIVE WIDGETS (SBC CARD, SQUADS DECORATOR, HOME)
   * ========================================================= */
  var toastTimer = null;
  function showToast(type, text) {
    if (!document.body) return;
    var el = document.getElementById('o7fc-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'o7fc-toast';
      document.body.appendChild(el);
    }
    el.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
    var cls = (type === 'err' || type === 'warn') ? type : 'ok';
    el.className = 'show ' + cls;
    var btnHtml = (cls === 'err' || cls === 'warn')
      ? '<button class="o7-toast-btn" id="o7-toast-open" type="button">تفاصيل</button>'
      : '<button class="o7-toast-btn" id="o7-toast-x" type="button">✕</button>';
    el.innerHTML = '<span>' + escapeHtml(text) + '</span>' + btnHtml;

    var openBtn = el.querySelector('#o7-toast-open');
    if (openBtn) {
      openBtn.onclick = function (e) { e.stopPropagation(); el.classList.remove('show'); openModal('sbc'); };
    }
    var xBtn = el.querySelector('#o7-toast-x');
    if (xBtn) {
      xBtn.onclick = function (e) { e.stopPropagation(); el.classList.remove('show'); };
    }

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el) el.classList.remove('show');
    }, cls === 'err' ? 6500 : 3800);
  }

  var lastInPageTapTs = 0;
  function runInPageAction(act, target) {
    if (!act) return;
    var now = Date.now();
    if (now - lastInPageTapTs < 380) return;
    lastInPageTapTs = now;

    if (Native && typeof Native.vibrateAlert === 'function') {
      try { Native.vibrateAlert(30); } catch (e) {}
    }

    if (act === 'solve-now') {
      Runner.startSbcLoop({});
    } else if (act === 'grind-now') {
      Runner.startSbcLoop({ grindUntilHit: true });
    } else if (act === 'stop-now') {
      Runner.control('stopAll');
      showToast('warn', '🛑 تم إيقاف التشغيل.');
      decorateInPageSbcCard();
    } else if (act === 'toggle-sbc-expand') {
      Store.cfg.sbcCardExpanded = !Store.cfg.sbcCardExpanded;
      Store.saveState();
      decorateInPageSbcCard();
    } else if (act === 'toggle-sbc-min') {
      Store.cfg.sbcCardMinimized = !Store.cfg.sbcCardMinimized;
      Store.saveState();
      decorateInPageSbcCard();
    } else if (act === 'same-last') {
      Runner.runSameAsLastTime();
    } else if (act === 'preview-now') {
      Runner.startSbcLoop({ dryRunOnly: true });
    } else if (act === 'open-ladder') {
      Store.runtime.sbcSubTab = 'ladder';
      openModal('sbc');
    } else if (act === 'open-templates') {
      Store.runtime.sbcSubTab = 'run';
      openModal('sbc');
    } else if (act === 'open-futgg-sbc') {
      var ctx = Api.detectActiveSbcChallengeFromScreen();
      Api.openInAppPriceViewer((ctx && ctx.ch && ctx.ch.name) ? ctx.ch.name : 'SBC', 'futgg');
    } else if (act === 'price-sheet-player') {
      var pName = target ? (target.getAttribute('data-player-name') || '') : '';
      Api.openInAppPriceViewer(pName, 'futbin');
    } else if (act === 'open-hub-sbc') {
      var sid = target ? (target.getAttribute('data-set-id') || '') : '';
      if (sid) Store.runtime.selectedSetId = sid;
      Store.runtime.sbcSubTab = 'run';
      openModal('sbc');
    } else if (act === 'home-refresh') {
      Store.runtime.homeFeedLastErrTs = 0;
      Api.fetchHomeLiveFeed(true).then(function () { decorateHomeScreen(); });
      decorateHomeScreen();
    } else if (act === 'home-collapse') {
      Store.cfg.homeWidgetCollapsed = true;
      Store.saveState();
      decorateHomeScreen();
    } else if (act === 'home-expand') {
      Store.cfg.homeWidgetCollapsed = false;
      Store.saveState();
      decorateHomeScreen();
    } else if (act === 'open-hub-gallery') {
      openModal('gallery');
    } else if (act === 'open-hub-market') {
      openModal('market');
    } else if (act === 'home-clean-unassigned') {
      Runner.runCleanUnassigned();
    }
  }

  /* Direct capture-phase click + touchend tap handler so EA's gesture recognizer cannot swallow buttons */
  function bindDirectInPageEvents(container) {
    if (!container || container.__o7Bound) return;
    container.__o7Bound = true;
    var tx = 0, ty = 0, moved = false;

    container.addEventListener('touchstart', function (ev) {
      container.setAttribute('data-touching', '1');
      if (ev.touches && ev.touches[0]) {
        tx = ev.touches[0].clientX;
        ty = ev.touches[0].clientY;
        moved = false;
      }
      if (ev.target && ev.target.closest && ev.target.closest('[data-inpage]')) {
        ev.stopPropagation();
      }
    }, true);

    container.addEventListener('touchmove', function (ev) {
      if (ev.touches && ev.touches[0]) {
        if (Math.abs(ev.touches[0].clientX - tx) > 12 || Math.abs(ev.touches[0].clientY - ty) > 12) {
          moved = true;
        }
      }
    }, true);

    container.addEventListener('touchend', function (ev) {
      setTimeout(function () { container.setAttribute('data-touching', '0'); }, 180);
      if (moved) return;
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-inpage]') : null;
      if (!target) return;
      ev.stopPropagation();
      runInPageAction(target.getAttribute('data-inpage'), target);
    }, true);

    container.addEventListener('touchcancel', function () {
      container.setAttribute('data-touching', '0');
    }, true);

    container.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-inpage]') : null;
      if (!target) return;
      ev.stopPropagation();
      ev.preventDefault();
      runInPageAction(target.getAttribute('data-inpage'), target);
    }, true);
  }

  function decorateInPageSbcCard() {
    var existing = document.getElementById('o7fc-inpage-sbc');
    if (Store.cfg.inPageOverlays === false) {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.getAttribute('data-touching') === '1') return;

    var screenCtx = Api.detectActiveSbcChallengeFromScreen();
    var onNormalPitch = Api.isNormalPitchVisible();
    var onOneClick = Api.isOneClickSbcVisible();

    if (!screenCtx && !onNormalPitch && !onOneClick) {
      if (existing) existing.remove();
      return;
    }
    if (!screenCtx && (onNormalPitch || onOneClick)) {
      screenCtx = { ch: { id: 'live_dom', name: onOneClick ? 'One-Click SBC' : 'SBC Challenge', timesCompleted: 0 }, ctrl: null };
    }

    var anchor = null;
    if (onNormalPitch) {
      var btns = document.querySelectorAll('.ut-sbc-squad-overview-view button, .ut-squad-overview-view button, .ut-squad-pitch-view ~ * button, button');
      for (var i = 0; i < btns.length; i++) {
        if (/use squad builder|squad builder|منشئ التشكيلة/i.test((btns[i].textContent || '').trim()) && Api.isElementVisible(btns[i])) {
          anchor = btns[i];
          break;
        }
      }
      if (!anchor) anchor = document.querySelector('.ut-squad-slot-dock-view, .ut-squad-pitch-view');
    } else if (onOneClick) {
      anchor = document.querySelector('.ut-one-click-sbc-header-view, .ut-one-click-sbc-work-area-view--toolbar');
    }

    if (!anchor || !anchor.parentNode) return;

    var ch = screenCtx.ch;
    var chId = String(ch.id || 'live');
    var ptsInfo = Api.detectPointsChallengeInfo(ch, screenCtx.ctrl);
    var lastTpl = Api.getLastSbcTemplate(ch);
    var tplCount = (Store.cfg.userSbcTemplates || []).length;
    var poolCount = (Store.runtime.clubItems || []).length + (Store.runtime.storageItems || []).length;
    var isMin = Store.cfg.sbcCardMinimized === true;
    var isExp = Store.cfg.sbcCardExpanded === true;
    var isBusy = Boolean(Store.runtime.running || Store.runtime.busyLock);
    var stepTxt = String(Store.runtime.currentStep || '');
    var sig = [
      chId,
      ptsInfo.isPoints ? ptsInfo.remaining : 'sq',
      Store.cfg.blockEventCards ? '1' : '0',
      lastTpl ? lastTpl.ts : 0,
      tplCount,
      poolCount,
      Store.cfg.maxRating,
      Store.cfg.lang,
      isMin ? 'm' : (isExp ? 'e' : 'c'),
      isBusy ? ('b:' + stepTxt) : 'i'
    ].join('|');

    if (existing && existing.getAttribute('data-sig') === sig && existing.parentNode) return;

    var card = existing || document.createElement('div');
    var needsInsert = !existing || !existing.parentNode;
    card.id = 'o7fc-inpage-sbc';
    card.className = isMin ? 'minimized' : (isExp ? 'expanded' : 'compact');
    card.setAttribute('data-sig', sig);
    card.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
    card.setAttribute('data-o7-theme', Store.cfg.theme || 'emerald');

    var estLabel = ptsInfo.isPoints
      ? ('🎯 ' + ptsInfo.remaining.toLocaleString() + ' pts')
      : ('💰 ' + Store.cfg.minRating + '–' + Store.cfg.maxRating);

    var fcChip = '';
    if (poolCount > 0 && !isMin) {
      var fc = S.forecastSbcRuns(
        Api.buildDeduplicatedPool(false),
        ptsInfo.isPoints ? { isPoints: true, target: ptsInfo.target } : { isPoints: false, squadSize: 11 },
        {
          minRating: Store.cfg.minRating,
          maxRating: Store.cfg.maxRating,
          blockEventCards: Store.cfg.blockEventCards !== false,
          allowConmebolFodder: Store.cfg.allowConmebolFodder === true,
          allowTradeable: Store.cfg.allowTradeable === true,
          maxTradeablePrice: Store.cfg.maxTradeablePrice || 0,
          lockedIds: (Store.cfg.lockedIds || []).concat(Store.runtime.activeEvoIds || []),
          activeSquadIds: Store.cfg.protectActiveSquad ? (Store.runtime.activeSquadIds || []) : []
        }
      );
      fcChip = '<span class="o7-sbc-fc-chip">~' + fc.estimatedRuns + ' (' + fc.safeCardCount + ')</span>';
    }

    if (isMin) {
      var minActionBtn = isBusy
        ? '<button class="o7-sbc-icon-btn" style="background:#ef4444;color:#fff;border:0;" data-inpage="stop-now" type="button">🛑 إيقاف</button>'
        : '<button class="o7-sbc-icon-btn" style="background:linear-gradient(90deg,#7c8cff,#9b7dff);color:#fff;border:0;" data-inpage="solve-now" type="button">⚡ حل</button>';
      card.innerHTML =
        '<div class="o7-sbc-mini-row">' +
          '<div class="o7-sbc-info-grp"><span class="o7-sbc-cost"><bdi dir="ltr">' + escapeHtml(estLabel) + '</bdi></span>' +
          '<span class="o7-pill ' + (Store.cfg.blockEventCards ? 'good' : 'warn') + '">' + (Store.cfg.blockEventCards ? '🛡️' : '⚠️') + '</span></div>' +
          '<div style="display:flex;gap:5px;align-items:center;">' +
            minActionBtn +
            '<button class="o7-sbc-icon-btn" data-inpage="toggle-sbc-min" type="button">▾</button>' +
          '</div>' +
        '</div>';
    } else {
      var liveBar = isBusy
        ? ('<div class="o7-sbc-live-bar"><span>⏳ ' + escapeHtml(stepTxt || 'جاري التنفيذ...') + '</span><button class="o7-sbc-icon-btn" style="background:#ef4444;color:#fff;border:0;" data-inpage="stop-now" type="button">🛑 إيقاف</button></div>')
        : '';
      var sameLabel = lastTpl
        ? (tr('same_last') + ' (' + lastTpl.cardCount + ' · ' + lastTpl.minUsedRating + '–' + lastTpl.maxUsedRating + ')')
        : (tr('same_last') + ' (' + Store.cfg.minRating + '–' + Store.cfg.maxRating + ')');
      var extraHtml = isExp
        ? ('<button class="o7-sbc-sec-btn" data-inpage="same-last" type="button"' + (isBusy ? ' disabled' : '') + '>' + escapeHtml(sameLabel) + '</button>' +
           '<div class="o7-sbc-grid2">' +
             '<button class="o7-sbc-sec-btn" data-inpage="preview-now" type="button">' + tr('preview_pitch') + '</button>' +
             '<button class="o7-sbc-sec-btn" data-inpage="open-ladder" type="button">🪜 ترقية الفودر</button>' +
           '</div>' +
           '<div class="o7-sbc-grid2">' +
             '<button class="o7-sbc-sec-btn" data-inpage="open-templates" type="button">📋 Templates (' + tplCount + ')</button>' +
             '<button class="o7-sbc-sec-btn" data-inpage="open-futgg-sbc" type="button">FUT.GG ↗</button>' +
           '</div>')
        : '';

      card.innerHTML =
        '<div class="o7-sbc-mini-row">' +
          '<div class="o7-sbc-info-grp">' +
            '<span class="o7-sbc-cost"><bdi dir="ltr">' + escapeHtml(estLabel) + '</bdi></span>' +
            fcChip +
            '<span class="o7-pill ' + (Store.cfg.blockEventCards ? 'good' : 'warn') + '">' + (Store.cfg.blockEventCards ? '🛡️' : '⚠️') + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:4px;align-items:center;">' +
            '<button class="o7-sbc-icon-btn" data-inpage="toggle-sbc-expand" type="button">' + (isExp ? '▴ أقل' : '▾ المزيد') + '</button>' +
            '<button class="o7-sbc-icon-btn" data-inpage="toggle-sbc-min" type="button">−</button>' +
          '</div>' +
        '</div>' +
        liveBar +
        '<div class="o7-sbc-main-actions">' +
          '<button class="o7-solve-cta" data-inpage="solve-now" type="button"' + (isBusy ? ' disabled' : '') + '>' + (isBusy ? '⏳ شغال...' : tr('solve_sbc')) + '</button>' +
          '<button class="o7-btn o7-btn-grind" data-inpage="grind-now" type="button"' + (isBusy ? ' disabled' : '') + '>🔥 جرايند</button>' +
        '</div>' +
        extraHtml;
    }

    if (needsInsert) {
      if (onNormalPitch) {
        anchor.parentNode.insertBefore(card, anchor);
      } else {
        anchor.parentNode.insertBefore(card, anchor.nextSibling);
      }
    }
    bindDirectInPageEvents(card);
    applyDomLocalization(card);
  }

  function decorateSquadsScreen() {
    var pitch = document.querySelector('.ut-squad-pitch-view');
    var hdrOld = document.getElementById('o7fc-squad-header-pill');
    if (Store.cfg.inPageOverlays === false || !pitch || !Api.isElementVisible(pitch)) {
      if (hdrOld) hdrOld.remove();
      return;
    }

    var summary = Api.getActiveSquadSummary();
    if (!summary || !summary.filledCount) return;

    if (!hdrOld) {
      hdrOld = document.createElement('div');
      hdrOld.id = 'o7fc-squad-header-pill';
      if (pitch.parentNode) pitch.parentNode.insertBefore(hdrOld, pitch);
    }
    hdrOld.innerHTML =
      '<span class="coins">💰 ' + summary.totalCoins.toLocaleString() + '</span>' +
      '<span style="opacity:0.4;">|</span>' +
      '<span class="ovr">OVR ' + summary.decimalOvr.toFixed(2) + '</span>';

    var slotEls = pitch.querySelectorAll('.ut-squad-slot-view');
    for (var i = 0; i < Math.min(slotEls.length, summary.slots.length); i++) {
      var el = slotEls[i];
      var sl = summary.slots[i];
      var oldBar = el.querySelector('.o7-sq-meta-bar');
      var oldPos = el.querySelector('.o7-sq-altpos');
      if (!sl) {
        if (oldBar) oldBar.remove();
        if (oldPos) oldPos.remove();
        continue;
      }
      var sig = sl.price + '|' + sl.skillMoves + '|' + sl.foot + '|' + sl.weakFoot + '|' + sl.altPositions.join(',');
      if (oldBar && oldBar.getAttribute('data-sig') === sig) continue;
      if (oldBar) oldBar.remove();
      if (oldPos) oldPos.remove();

      var bar = document.createElement('div');
      bar.className = 'o7-sq-meta-bar';
      bar.setAttribute('data-sig', sig);
      bar.setAttribute('data-inpage', 'price-sheet-player');
      bar.setAttribute('data-player-name', sl.name);
      var smStr = (sl.skillMoves > 0 && sl.weakFoot > 0) ? ('<span class="s">|</span>' + sl.skillMoves + '★' + sl.foot + sl.weakFoot) : '';
      bar.innerHTML = '<span class="c">' + fmtShortCoins(sl.price) + '</span>' + smStr;
      el.appendChild(bar);

      if (sl.altPositions && sl.altPositions.length) {
        var posBox = document.createElement('div');
        posBox.className = 'o7-sq-altpos';
        posBox.innerHTML = sl.altPositions.map(function (p) { return '<span>' + escapeHtml(p) + '</span>'; }).join('');
        el.appendChild(posBox);
      }
    }
  }

  function findHomeMountTarget() {
    var route = Api.getActiveRouteInfo();
    if (!route.isHome || route.blockedByOtherView) {
      return { isHome: false, useFixed: false, host: null, route: route };
    }

    var mode = Store.cfg.homeWidgetMode || 'auto';
    if (mode === 'fixed') {
      return { isHome: true, useFixed: true, host: document.body, route: route };
    }

    // Priority 0: Exact live rootElement captured directly from UTHomeHubViewController.viewDidAppear!
    if (Store.runtime.homeRootEl && Api.isElementVisible(Store.runtime.homeRootEl)) {
      var hr = Store.runtime.homeRootEl.getBoundingClientRect ? Store.runtime.homeRootEl.getBoundingClientRect() : null;
      if (hr && hr.width >= 240 && hr.height >= 120) {
        return { isHome: true, useFixed: false, host: Store.runtime.homeRootEl, route: route, sel: 'UTHomeHubViewController.rootElement' };
      }
    }

    // Try real EA Home DOM containers in order of specificity
    var candidates = [
      '.ut-home-hub-view',
      '.ut-home-view',
      '.HomeHubView',
      '.ut-hub-view',
      '.ut-tile-hub-view'
    ];
    for (var i = 0; i < candidates.length; i++) {
      var el = document.querySelector(candidates[i]);
      if (el && Api.isElementVisible(el)) {
        // Check if container is actually usable as scrollable vertical host (not zero-height/clipped)
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (r && r.width >= 240 && r.height >= 120) {
          return { isHome: true, useFixed: false, host: el, route: route, sel: candidates[i] };
        }
      }
    }

    // Try finding parent of the "FC Hub" / "SBC" Home tiles inside navigation content
    var navContent = document.querySelector('.ut-navigation-container-view--content');
    if (navContent && Api.isElementVisible(navContent)) {
      var kids = navContent.children;
      for (var k = 0; k < kids.length; k++) {
        if (Api.isElementVisible(kids[k]) && /fc hub|team of the year|sbc/i.test((kids[k].innerText || '').slice(0, 260))) {
          // If in 'auto' mode and it's a CSS grid or overflow-hidden short shell, fixed mode guarantees Joker-exact display!
          var st = window.getComputedStyle ? window.getComputedStyle(kids[k]) : null;
          var isGridTight = st && (st.display === 'grid' && st.overflowY === 'hidden');
          return { isHome: true, useFixed: Boolean(isGridTight), host: isGridTight ? document.body : kids[k], route: route, sel: 'navContentChild:' + (kids[k].className || '') };
        }
      }
    }

    // Guaranteed Joker fallback: Home IS active (Header says Home / icon-home selected), so show fixed overlay between header & tab bar!
    return { isHome: true, useFixed: true, host: document.body, route: route, sel: 'fixed_fallback' };
  }

  function decorateHomeScreen() {
    var existing = document.getElementById('o7fc-home-widget');
    var reopenBtn = document.getElementById('o7fc-home-reopen');

    if (Store.cfg.inPageOverlays === false || Store.runtime.modalOpen) {
      if (existing) existing.remove();
      if (reopenBtn) reopenBtn.remove();
      return;
    }

    var target = findHomeMountTarget();
    Store.runtime.homeDebug = {
      isHome: target.isHome,
      useFixed: target.useFixed,
      sel: target.sel || '',
      route: target.route
    };

    if (!target.isHome || !target.host) {
      if (existing) existing.remove();
      if (reopenBtn) reopenBtn.remove();
      return;
    }

    // Collapsed mode -> show small floating reopen pill so user can flip back to EA Home anytime
    if (Store.cfg.homeWidgetCollapsed === true) {
      if (existing) existing.remove();
      if (!reopenBtn) {
        reopenBtn = document.createElement('button');
        reopenBtn.id = 'o7fc-home-reopen';
        reopenBtn.type = 'button';
        reopenBtn.setAttribute('data-inpage', 'home-expand');
        reopenBtn.textContent = '⚡ O7FC Home';
        document.body.appendChild(reopenBtn);
      }
      return;
    } else if (reopenBtn) {
      reopenBtn.remove();
    }

    // Kick off non-blocking background fetch (protected by in-flight mutex & 25s error backoff!)
    var feed = Store.runtime.homeFeed || { newToday: [], endingSoon: [], dailySbcs: [], updatedAt: 0 };
    if (!Store.runtime.homeFeedLoading && (!feed.updatedAt || (Date.now() - feed.updatedAt) > 120000)) {
      Api.fetchHomeLiveFeed(false).then(function () { decorateHomeScreen(); });
    }

    var dailyList = (feed.dailySbcs && feed.dailySbcs.length) ? feed.dailySbcs : [
      { key: 'silver', id: '', label: 'Silver Upgrade', done: false },
      { key: 'gold',   id: '', label: 'Gold Upgrade',   done: false },
      { key: 'bronze', id: '', label: 'Bronze Upgrade', done: false },
      { key: 'login',  id: '', label: 'Login Upgrade',  done: false }
    ];
    var dailyDone = dailyList.filter(function (d) { return d.done; }).length;
    var errTxt = Store.runtime.homeFeedLastErr || '';
    var loadingFlag = Store.runtime.homeFeedLoading ? '1' : '0';
    var sig = [
      target.useFixed ? 'fx' : 'in',
      feed.updatedAt || 0,
      Store.cfg.lang,
      (feed.newToday || []).length,
      (feed.endingSoon || []).length,
      dailyDone,
      loadingFlag,
      errTxt
    ].join('|');

    if (existing && existing.getAttribute('data-sig') === sig && existing.parentNode) {
      return;
    }
    if (existing) existing.remove();

    var box = document.createElement('div');
    box.id = 'o7fc-home-widget';
    if (target.useFixed) box.className = 'o7-home-fixed';
    box.setAttribute('data-sig', sig);
    box.dir = 'ltr';
    box.setAttribute('data-o7-theme', Store.cfg.theme || 'emerald');

    var statusLabel = Store.runtime.homeFeedLoading
      ? 'Syncing live SBCs...'
      : (feed.updatedAt ? ('Live · ' + (feed.setsCount || (feed.newToday || []).length) + ' sets') : (errTxt ? 'Sync retry ready' : 'Tap ↻ to sync'));

    var newCardsHtml = (feed.newToday || []).map(function (x) {
      var isEvo = x.type === 'EVO';
      var ico = isEvo ? '🛡️' : (/pick/i.test(x.name) ? '⭐' : '🎫');
      var costHtml = (!isEvo && x.estCost > 0) ? ('<div class="cost">~' + fmtShortCoins(x.estCost) + '</div>') : '';
      return '<div class="o7-home-card' + (isEvo ? ' evo' : '') + '" data-inpage="open-hub-sbc" data-set-id="' + escapeHtml(x.id || '') + '">' +
        '<span class="tag">' + escapeHtml(x.type) + '</span>' +
        '<div class="ico">' + ico + '</div>' +
        '<div class="nm"><bdi dir="ltr">' + escapeHtml(x.name) + '</bdi></div>' +
        costHtml +
        '<div class="tm">' + escapeHtml(x.remText || (x.remDays ? (x.remDays + ' days') : 'Live')) + '</div>' +
      '</div>';
    }).join('');

    var endingHtml = (feed.endingSoon || []).map(function (e) {
      var isEvo = e.type === 'EVO';
      return '<div class="o7-ending-row" data-inpage="open-hub-sbc" data-set-id="' + escapeHtml(e.id || '') + '" style="cursor:pointer;">' +
        '<span><span class="o7-pill ' + (isEvo ? 'evo-tag' : 'indigo') + '">' + escapeHtml(e.type) + '</span> <bdi dir="ltr">' + escapeHtml(e.name) + '</bdi></span>' +
        '<span class="red-pill">' + escapeHtml(e.remText) + '</span>' +
      '</div>';
    }).join('');

    var dailyHtml = dailyList.map(function (d) {
      return '<button class="o7-daily-btn ' + (d.done ? 'done' : '') + '" data-inpage="open-hub-sbc" data-set-id="' + escapeHtml(d.id || '') + '" type="button">' +
        (d.done ? '✓ ' : '') + '<bdi dir="ltr">' + escapeHtml(d.label) + '</bdi>' +
      '</button>';
    }).join('');

    var newSectionBody = newCardsHtml
      ? ('<div class="o7-home-scroll">' + newCardsHtml + '</div>')
      : ('<div class="o7-home-empty">' + (Store.runtime.homeFeedLoading ? 'جاري سحب تحديات اليوم والـ EVOs من EA...' : 'اضغط ↻ لتحديث تحديات اليوم (أو افتح SBC مرة واحدة للتزامن الفوري).') + '</div>');

    var endingSectionHtml = endingHtml
      ? ('<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('ending_soon') + '</span><span class="o7-pill bad">' + (feed.endingSoon || []).length + '</span></div>' + endingHtml + '</div>')
      : '';

    box.innerHTML =
      '<div class="o7-home-toolbar">' +
        '<span class="lbl"><span class="o7-pill ' + (feed.updatedAt ? 'good' : 'warn') + '">O7FC</span> ' + escapeHtml(statusLabel) + '</span>' +
        '<div class="o7-home-toolbar-btns">' +
          '<button class="o7-home-mini-btn" data-inpage="home-refresh" type="button">↻</button>' +
          '<button class="o7-home-mini-btn" data-inpage="home-collapse" type="button">EA Home</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-home-quickbar">' +
        '<button class="o7-home-qchip" data-inpage="open-hub-sbc" type="button">⚡ SBC</button>' +
        '<button class="o7-home-qchip" data-inpage="open-hub-gallery" type="button">🏆 Gallery</button>' +
        '<button class="o7-home-qchip" data-inpage="home-clean-unassigned" type="button">🧼 Unassigned</button>' +
        '<button class="o7-home-qchip" data-inpage="open-hub-market" type="button">📊 Prices</button>' +
      '</div>' +
      '<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('new_today') + '</span><span class="o7-pill indigo">' + (feed.newToday || []).length + '</span></div>' + newSectionBody + '</div>' +
      endingSectionHtml +
      '<div class="o7-home-box"><div class="o7-home-title"><span>' + tr('daily_sbcs') + '</span><span class="o7-pill good">' + dailyDone + '/' + dailyList.length + '</span></div><div class="o7-daily-wrap">' + dailyHtml + '</div></div>';

    if (target.useFixed) {
      target.host.appendChild(box);
    } else {
      target.host.insertBefore(box, target.host.firstChild);
    }
    applyDomLocalization(box);
  }

  function refreshInPageDecorators() {
    try {
      ensureEaBottomNavTab();
      decorateInPageSbcCard();
      decorateSquadsScreen();
      decorateHomeScreen();
    } catch (e) {}
  }

  /* Global Delegated Listener for In-Page Widgets (Capture Phase beats EA stopPropagation) */
  document.addEventListener('click', function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest('[data-inpage]') : null;
    if (!target) return;
    ev.stopPropagation();
    runInPageAction(target.getAttribute('data-inpage'), target);
  }, true);

  /* =========================================================
   * SHELL INJECTION & LIVE STATUS UPDATERS
   * ========================================================= */
  function injectShell() {
    if (!document.getElementById('o7fc-top-badge')) {
      var topBadge = document.createElement('button');
      topBadge.id = 'o7fc-top-badge';
      topBadge.type = 'button';
      topBadge.innerHTML = '<span class="dot" id="o7-top-dot"></span><span id="o7-top-txt">O7FC • ON</span>';
      topBadge.onclick = function () { openModal(Store.runtime.activeTab || 'sbc'); };
      document.body.appendChild(topBadge);
    }

    if (!document.getElementById('o7fc-pill')) {
      var pill = document.createElement('div');
      pill.id = 'o7fc-pill';
      pill.innerHTML =
        '<span class="o7-dot" id="o7fc-pill-dot"></span>' +
        '<span id="o7fc-pill-shield">🛡️</span>' +
        '<span id="o7fc-pill-text">O7FC</span>' +
        '<button id="o7fc-pill-quick" class="o7-qbtn" type="button">⚡</button>';
      document.body.appendChild(pill);

      try {
        var savedPos = JSON.parse(localStorage.getItem('o7fc_pill_pos_v6') || 'null');
        if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
          pill.style.left = Math.max(6, Math.min(window.innerWidth - 110, savedPos.left)) + 'px';
          pill.style.top = Math.max(40, Math.min(window.innerHeight - 100, savedPos.top)) + 'px';
          pill.style.bottom = 'auto';
        }
      } catch (e) {}

      makePillDraggable(pill);
      document.getElementById('o7fc-pill-quick').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (Store.runtime.running) Runner.control('togglePause');
        else Runner.startSbcLoop({});
      });
    }

    if (!document.getElementById('o7fc-backdrop')) {
      var bd = document.createElement('div');
      bd.id = 'o7fc-backdrop';
      bd.innerHTML = '<div id="o7fc-sheet"></div>';
      document.body.appendChild(bd);

      bd.addEventListener('click', function (ev) {
        if (ev.target === bd) closeModal();
      });

      var sheet = document.getElementById('o7fc-sheet');
      sheet.addEventListener('click', handleSheetClick);
      sheet.addEventListener('change', handleSheetChange);
      sheet.addEventListener('input', handleSheetInput);
    }

    updateRunnerUI();
    wakePill();
  }

  function updateRunnerUI() {
    var rt = Store.runtime;
    var eaReady = Api.hasEAServices();
    var dotCls = rt.running ? 'run' : (eaReady ? 'on' : '');

    var topDot = document.getElementById('o7-top-dot');
    var topTxt = document.getElementById('o7-top-txt');
    if (topDot) topDot.className = 'dot ' + dotCls;
    if (topTxt) {
      topTxt.textContent = rt.running
        ? ('O7FC · ' + rt.completed + '/' + rt.target + (rt.paused ? ' ⏸' : ''))
        : (eaReady ? 'O7FC • ON' : 'O7FC • ...');
    }

    var pill = document.getElementById('o7fc-pill');
    var pDot = document.getElementById('o7fc-pill-dot');
    var pShield = document.getElementById('o7fc-pill-shield');
    if (pDot) pDot.className = 'o7-dot ' + dotCls;
    if (pShield) pShield.style.display = Store.cfg.blockEventCards ? 'inline' : 'none';

    var hasBottomNav = ensureEaBottomNavTab();
    var eaDialogOpen = Boolean(document.querySelector('.ea-dialog-view, .ut-dialog-view'));
    if (pill) {
      var hidePill = rt.modalOpen || eaDialogOpen || (hasBottomNav && !rt.running && !Api.detectLivePlayerPickScreen().active);
      pill.classList.toggle('hidden', hidePill);
    }

    updateContextPill();

    if (rt.running && Native && typeof Native.updateSessionStatus === 'function') {
      try { Native.updateSessionStatus(rt.currentStep, rt.completed, rt.target); } catch (e) {}
    }

    var statusEl = document.getElementById('o7-live-status');
    if (statusEl) {
      statusEl.textContent = rt.running
        ? (rt.completed + '/' + rt.target + ' — ' + rt.currentStep)
        : rt.currentStep;
    }
  }

  function onStateChange() {
    updateRunnerUI();
    if (Store.runtime.modalOpen) {
      renderBody();
    }
  }

  function updateContextPill() {
    var pText = document.getElementById('o7fc-pill-text');
    var pQuick = document.getElementById('o7fc-pill-quick');
    var rt = Store.runtime;
    if (!pText || !pQuick) return;

    if (rt.running) {
      pText.textContent = rt.completed + '/' + rt.target + (rt.paused ? ' ⏸' : '');
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = rt.paused ? '▶' : '⏸';
      return;
    }

    var pickCtx = Api.detectLivePlayerPickScreen();
    if (pickCtx && pickCtx.active) {
      pText.textContent = '🎯 Pick';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
      return;
    }

    var screenCtx = Api.detectActiveSbcChallengeFromScreen();
    var ptsInfo = Api.detectPointsChallengeInfo(screenCtx ? screenCtx.ch : null, screenCtx ? screenCtx.ctrl : null);
    if (ptsInfo.isPoints) {
      pText.textContent = Math.round(ptsInfo.current / 1000) + 'k/' + Math.round(ptsInfo.target / 1000) + 'k';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
    } else if (Api.isNormalPitchVisible() || screenCtx) {
      pText.textContent = 'Auto-SBC';
      pQuick.style.display = 'inline-flex';
      pQuick.textContent = '⚡';
    } else {
      pText.textContent = 'O7FC';
      pQuick.style.display = 'none';
    }
  }

  /* =========================================================
   * MODAL SHELL & DUAL SOFTBAN PROGRESS BARS
   * ========================================================= */
  function openModal(tab) {
    Store.runtime.activeTab = tab || Store.runtime.activeTab || 'sbc';
    Store.runtime.modalOpen = true;
    Api.syncCoins();
    var bd = document.getElementById('o7fc-backdrop');
    if (bd) bd.classList.add('open');
    renderModal();
    updateRunnerUI();
    applyThemeToShell();
    if (!Store.cfg.onboardingDone) { showOnboardingWizard(); }
  }

  function closeModal() {
    Store.runtime.modalOpen = false;
    var bd = document.getElementById('o7fc-backdrop');
    if (bd) bd.classList.remove('open');
    updateRunnerUI();
  }

  function renderModal() {
    var sheet = document.getElementById('o7fc-sheet');
    if (!sheet) return;
    var rt = Store.runtime;
    var sb = Api.getSoftbanStats();
    var hrPct = Math.round((sb.hourLeft / Math.max(1, sb.hourLimit)) * 100);
    var dayPct = Math.round((sb.dayLeft / Math.max(1, sb.dayLimit)) * 100);
    sheet.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
    sheet.setAttribute('data-o7-theme', Store.cfg.theme || 'emerald');

    var tabs = [
      { id: 'sbc', label: tr('tab_sbc') },
      { id: 'gallery', label: tr('tab_gallery') },
      { id: 'market', label: tr('tab_market') },
      { id: 'club', label: tr('tab_club') },
      { id: 'settings', label: tr('tab_settings') }
    ];

    sheet.innerHTML =
      '<div class="o7-hub-head">' +
        '<div class="o7-hub-toprow">' +
          '<div class="o7-brand">' +
            '<span class="o7-brand-badge">O7FC</span>' +
            '<span>v' + Store.VERSION + '</span>' +
            '<span class="o7-pro-tag">PRO</span>' +
            '<span class="o7-pill ' + (Api.hasEAServices() ? 'good' : 'warn') + '">' + (Api.hasEAServices() ? 'EA LIVE' : 'WAIT') + '</span>' +
          '</div>' +
          '<div class="o7-head-actions">' +
            '<button class="o7-ico-btn" data-action="toggle-lang" type="button">' + (Store.cfg.lang === 'en' ? 'AR' : 'EN') + '</button>' +
            '<button class="o7-ico-btn" data-action="sync-all" type="button">↻</button>' +
            '<button class="o7-ico-btn danger" data-action="stop-all" type="button">🛑</button>' +
            '<button class="o7-ico-btn" data-action="close-modal" type="button">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(tr('sb_title')) + '</div>' +
        '<div class="o7-softban-bars">' +
          '<div class="o7-sb-box">' +
            '<div class="o7-sb-txt"><b>' + sb.hourLeft + '</b><span>' + escapeHtml(tr('sb_hour')) + (sb.hourResetMin ? (' (' + sb.hourResetMin + 'm)') : '') + '</span></div>' +
            '<div class="o7-sb-track"><div class="o7-sb-fill ' + (hrPct < 20 ? 'warn' : '') + '" style="width:' + hrPct + '%;"></div></div>' +
          '</div>' +
          '<div class="o7-sb-box">' +
            '<div class="o7-sb-txt"><b>' + sb.dayLeft + '</b><span>' + escapeHtml(tr('sb_day')) + '</span></div>' +
            '<div class="o7-sb-track"><div class="o7-sb-fill ' + (dayPct < 20 ? 'warn' : '') + '" style="width:' + dayPct + '%;"></div></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="o7-tabs">' +
        tabs.map(function (t) {
          return '<button class="o7-tab ' + (rt.activeTab === t.id ? 'active' : '') + '" data-action="switch-tab" data-tab="' + t.id + '" type="button">' + escapeHtml(t.label) + '</button>';
        }).join('') +
      '</div>' +
      '<div id="o7fc-body"></div>';

    renderBody();
  }

  /* =========================================================
   * TAB 1: AUTO-SBC (4 Sub-Tabs: Run | Ladder | Rules | Loop & Pick)
   * ========================================================= */
  function renderSbcTab(body) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var shieldOn = cfg.blockEventCards !== false;

    var shieldCard =
      '<div class="o7-card ' + (shieldOn ? 'shield-on' : '') + '">' +
        '<div class="o7-card-title">' +
          '<span>' + tr('shield_title') + '</span>' +
          '<span class="o7-pill ' + (shieldOn ? 'good' : 'warn') + '">' + (shieldOn ? tr('shield_on') : tr('shield_off')) + '</span>' +
        '</div>' +
        '<div class="o7-toggle"><span>' + tr('shield_desc') + '</span><input id="o7-block-events" data-bind="blockEventCards" type="checkbox"' + (shieldOn ? ' checked' : '') + '></div>' +
        (shieldOn ? (
          '<div class="o7-toggle" style="font-size:11.5px;opacity:0.9;"><span>السماح بأقل عدد TOTW فقط لو التحدي فرضه</span><input id="o7-allow-totw" data-bind="allowRequiredTotwOnly" type="checkbox"' + (cfg.allowRequiredTotwOnly ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle" style="font-size:11.5px;opacity:0.9;"><span>السماح بكروت CONMEBOL ≤ 82 كفودر</span><input id="o7-allow-conmebol" data-bind="allowConmebolFodder" type="checkbox"' + (cfg.allowConmebolFodder ? ' checked' : '') + '></div>'
        ) : '') +
      '</div>';

    var subTabsHtml =
      '<div class="o7-subtabs">' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'run' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="run" type="button">' + tr('sub_run') + '</button>' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'ladder' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="ladder" type="button">' + tr('sub_ladder') + '</button>' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'rules' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="rules" type="button">' + tr('sub_rules') + '</button>' +
        '<button class="o7-subtab ' + (rt.sbcSubTab === 'loop' ? 'active' : '') + '" data-action="sbc-subtab" data-sub="loop" type="button">' + tr('sub_loop') + '</button>' +
      '</div>';

    var contentHtml = '';
    if (rt.sbcSubTab === 'run') {
      var activeScreen = Api.detectActiveSbcChallengeFromScreen();
      var activeBanner = '';
      if (activeScreen && activeScreen.ch) {
        var ptsInfo = Api.detectPointsChallengeInfo(activeScreen.ch, activeScreen.ctrl);
        if (ptsInfo.isPoints) {
          var ptsRules = Api.extractPointsCardRules(activeScreen.ch);
          activeBanner =
            '<div class="o7-banner">' +
              '<div class="o7-row"><b>🎯 One-Click: <bdi dir="ltr">' + escapeHtml(activeScreen.ch.name || ('#' + activeScreen.ch.id)) + '</bdi></b><span class="o7-pill good">' + ptsInfo.current.toLocaleString() + '/' + ptsInfo.target.toLocaleString() + '</span></div>' +
              '<div class="o7-muted">المتبقي: <b>' + ptsInfo.remaining.toLocaleString() + ' نقطة</b> · ' + escapeHtml(ptsRules.summary) + '</div>' +
            '</div>';
        } else {
          var slotInf = Api.getFillableSlotInfo(activeScreen.ch.squad);
          var reqPreview = Api.extractRequirements(activeScreen.ch, slotInf.fillable.length || 11, slotInf);
          activeBanner =
            '<div class="o7-banner">' +
              '<div class="o7-row"><b>⚡ <bdi dir="ltr">' + escapeHtml(activeScreen.ch.name || ('#' + activeScreen.ch.id)) + '</bdi></b><span class="o7-pill good">LIVE</span></div>' +
              '<div class="o7-muted">' + escapeHtml(reqPreview.summaryText) + '</div>' +
            '</div>';
        }
      }

      var lastTpl = activeScreen ? Api.getLastSbcTemplate(activeScreen.ch) : null;
      var sameTxt = lastTpl
        ? (tr('same_last') + ' (' + lastTpl.cardCount + ' · ' + lastTpl.minUsedRating + '–' + lastTpl.maxUsedRating + ')')
        : tr('same_last');

      var setOpts = rt.sbcSets.length
        ? rt.sbcSets.map(function (s) {
            return '<option value="' + escapeHtml(s.id) + '"' + (String(s.id) === String(rt.selectedSetId) ? ' selected' : '') + '>' + escapeHtml(s.name || ('#' + s.id)) + '</option>';
          }).join('')
        : '<option value="">— اضغط تحميل التحديات —</option>';

      var selSet = rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) || rt.sbcSets[0];
      var chList = selSet ? Api.getChallengesOfSet(selSet) : [];
      var chOpts = chList.length
        ? chList.map(function (c) {
            return '<option value="' + escapeHtml(c.id) + '"' + (String(c.id) === String(rt.selectedChallengeId) ? ' selected' : '') + '>' + escapeHtml(c.name || ('#' + c.id)) + '</option>';
          }).join('')
        : '<option value="">— التحدي المفتوح على الشاشة —</option>';

      var userTpls = (cfg.userSbcTemplates || []).map(function (t) {
        return '<div class="o7-list-item">' +
          '<span style="font-size:11.5px;"><b>' + escapeHtml(t.name) + '</b> <span class="o7-muted">(' + t.minRating + '–' + t.maxRating + ')</span></span>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="run-tpl" data-tpl-id="' + escapeHtml(t.id) + '" type="button">⚡</button>' +
            '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="del-tpl" data-tpl-id="' + escapeHtml(t.id) + '" type="button">✕</button>' +
          '</div>' +
        '</div>';
      }).join('');

      contentHtml =
        activeBanner +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>⚡ تحكم التشغيل السريع</span><span class="o7-pill indigo" id="o7-live-status">' + escapeHtml(rt.currentStep) + '</span></div>' +
          '<div class="o7-grid-2">' +
            '<div><div class="o7-label">سقف الريت (Max OVR)</div><div class="o7-stepper">' +
              '<button data-action="step-cfg" data-key="maxRating" data-delta="-1" type="button">−</button>' +
              '<span class="val" id="o7-val-maxRating">' + cfg.maxRating + '</span>' +
              '<button data-action="step-cfg" data-key="maxRating" data-delta="1" type="button">+</button>' +
            '</div></div>' +
            '<div><div class="o7-label">عدد اللفات (Runs)</div><div class="o7-stepper">' +
              '<button data-action="step-cfg" data-key="maxRuns" data-delta="-1" type="button">−</button>' +
              '<span class="val" id="o7-val-maxRuns">' + cfg.maxRuns + '</span>' +
              '<button data-action="step-cfg" data-key="maxRuns" data-delta="1" type="button">+</button>' +
            '</div></div>' +
          '</div>' +
          '<div class="o7-toggle" style="padding:4px 2px;"><span>⚡ إرسال تلقائي (Auto-Submit بدون تأكيد يدوي)</span><input data-bind="autoSubmit" type="checkbox"' + (cfg.autoSubmit !== false ? ' checked' : '') + '></div>' +
          '<button class="o7-btn o7-btn-primary" style="width:100%;" data-action="start-loop" type="button"' + (rt.running ? ' disabled' : '') + '>' + tr('solve_sbc') + '</button>' +
          '<button class="o7-btn o7-btn-grind" style="width:100%;" data-action="start-grind" type="button"' + (rt.running ? ' disabled' : '') + '>' + tr('grind_until_hit') + '</button>' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" style="width:100%;" data-action="same-last" type="button"' + (rt.running ? ' disabled' : '') + '>' + escapeHtml(sameTxt) + '</button>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="dry-run" type="button">' + tr('preview_pitch') + '</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="sweep-dupes" type="button">' + tr('sweep_dupes') + '</button>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="recycle-unassigned" type="button">' + tr('recycle_unassigned') + '</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="clean-unassigned" type="button">' + tr('clean_unassigned') + '</button>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="queue-set" type="button">' + tr('queue_set') + '</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="run-pick-now" type="button">🎯 Player Pick</button>' +
          '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>📋 اختيار التحدي والقوالب (Templates)</span><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="load-sets" type="button">تحميل التحديات</button></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">المجموعة (Set)<select class="o7-select" id="o7-set-sel" data-bind="selectedSetId">' + setOpts + '</select></label>' +
            '<label class="o7-label">التحدي<select class="o7-select" id="o7-ch-sel" data-bind="selectedChallengeId">' + chOpts + '</select></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="pick-cheapest" type="button">🔎 أرخص تحدي لناديك</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="save-tpl" type="button">' + tr('save_tpl') + '</button>' +
          '</div>' +
          (userTpls ? ('<div style="display:flex;flex-direction:column;gap:6px;">' + userTpls + '</div>') : '') +
        '</div>' +
        ((cfg.pullLog && cfg.pullLog.length) ? (
          '<div class="o7-card">' +
            '<div class="o7-card-title"><span>🏆 خزانة أقوى السحبات (Pulls Trophy Shelf)</span><span class="o7-pill good">' + cfg.pullLog.length + '</span></div>' +
            '<div class="o7-trophy-strip">' +
              cfg.pullLog.slice(0, 12).map(function (pl) {
                return '<div class="o7-trophy-card" data-action="open-price-player" data-name="' + escapeHtml(pl.name || '') + '">' +
                  '<div class="top"><span>' + (pl.rating || '?') + '</span><span>🌟</span></div>' +
                  '<div class="nm"><bdi dir="ltr">' + escapeHtml(pl.name || '') + '</bdi></div>' +
                  '<div class="tp">' + escapeHtml(pl.type || '') + '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>'
        ) : '');
    } else if (rt.sbcSubTab === 'ladder') {
      var setsList = rt.sbcSets || [];
      var srcSetOpts = '<option value="">— اختار تحدي تجميع الريتات —</option>' + setsList.map(function (s) {
        return '<option value="' + escapeHtml(s.id) + '"' + (String(s.id) === String(cfg.ladderSourceSetId) ? ' selected' : '') + '>' + escapeHtml(s.name || ('#' + s.id)) + '</option>';
      }).join('');
      var tgtSetOpts = '<option value="">— اختار البكدج الأعلى (الهدف) —</option>' + setsList.map(function (s) {
        return '<option value="' + escapeHtml(s.id) + '"' + (String(s.id) === String(cfg.ladderTargetSetId) ? ' selected' : '') + '>' + escapeHtml(s.name || ('#' + s.id)) + '</option>';
      }).join('');

      var srcSetObj = setsList.find(function (s) { return String(s.id) === String(cfg.ladderSourceSetId); });
      var tgtSetObj = setsList.find(function (s) { return String(s.id) === String(cfg.ladderTargetSetId); });
      var srcChs = srcSetObj ? Api.getChallengesOfSet(srcSetObj) : [];
      var tgtChs = tgtSetObj ? Api.getChallengesOfSet(tgtSetObj) : [];

      var srcChOpts = srcChs.length
        ? srcChs.map(function (c) { return '<option value="' + escapeHtml(c.id) + '"' + (String(c.id) === String(cfg.ladderSourceChallengeId) ? ' selected' : '') + '>' + escapeHtml(c.name || ('#' + c.id)) + '</option>'; }).join('')
        : '<option value="">تلقائي (أول تحدي)</option>';
      var tgtChOpts = tgtChs.length
        ? tgtChs.map(function (c) { return '<option value="' + escapeHtml(c.id) + '"' + (String(c.id) === String(cfg.ladderTargetChallengeId) ? ' selected' : '') + '>' + escapeHtml(c.name || ('#' + c.id)) + '</option>'; }).join('')
        : '<option value="">تلقائي (أول تحدي)</option>';

      contentHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🪜 سلسلة ترقية الفودر (تجميع ← فتح بكدج أعلى)</span><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="load-sets" type="button">تحميل التحديات</button></div>' +
          '<div class="o7-notice ok">الزرار ده بيعرضلك الخطة الأول، وبعدها يبدأ يعمل <b>تحدي التجميع</b> عشان يجيب ريتات أعلى، وأول ما يجمع العدد المطلوب يدخل تلقائياً يعمل <b>التحدي الأعلى</b> ويفتحه — وبيقف فوراً أول ما يطلع حد كويس!</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">1️⃣ تحدي التجميع (المصدر)<select class="o7-select" data-bind="ladderSourceSetId">' + srcSetOpts + '</select></label>' +
            '<label class="o7-label">جزء المصدر<select class="o7-select" data-bind="ladderSourceChallengeId">' + srcChOpts + '</select></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">سقف ريت المصدر<input class="o7-input" type="number" min="50" max="90" data-bind="ladderSourceMaxRating" value="' + cfg.ladderSourceMaxRating + '"></label>' +
            '<label class="o7-label">لفات التجميع لكل جولة<input class="o7-input" type="number" min="1" max="20" data-bind="ladderSourceRunsPerCycle" value="' + cfg.ladderSourceRunsPerCycle + '"></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">2️⃣ البكدج الأعلى (الهدف)<select class="o7-select" data-bind="ladderTargetSetId">' + tgtSetOpts + '</select></label>' +
            '<label class="o7-label">جزء الهدف<select class="o7-select" data-bind="ladderTargetChallengeId">' + tgtChOpts + '</select></label>' +
          '</div>' +
          '<div class="o7-grid-3">' +
            '<label class="o7-label">سقف الهدف<input class="o7-input" type="number" min="75" max="95" data-bind="ladderTargetMaxRating" value="' + cfg.ladderTargetMaxRating + '"></label>' +
            '<label class="o7-label">ريت التجميع ≥<input class="o7-input" type="number" min="75" max="90" data-bind="ladderMinTargetOvr" value="' + cfg.ladderMinTargetOvr + '"></label>' +
            '<label class="o7-label">عدد الكروت<input class="o7-input" type="number" min="1" max="15" data-bind="ladderMinTargetCount" value="' + cfg.ladderMinTargetCount + '"></label>' +
          '</div>' +
          '<label class="o7-label">عدد الجولات الكلي<input class="o7-input" type="number" min="1" max="10" data-bind="ladderMaxRounds" value="' + cfg.ladderMaxRounds + '"></label>' +
          '<button class="o7-btn o7-btn-gold" style="width:100%;" data-action="start-ladder" type="button"' + (rt.running ? ' disabled' : '') + '>🪜 ابدأ سلسلة الترقية (تجميع ريتات ← فتح بكدج أعلى)</button>' +
        '</div>';
    } else if (rt.sbcSubTab === 'rules') {
      var presetBtns = Object.keys(Store.PRESETS).map(function (pk) {
        var pr = Store.PRESETS[pk];
        return '<button class="o7-btn o7-btn-sm ' + (cfg.activePreset === pk ? 'o7-btn-indigo' : 'o7-btn-secondary') + '" data-action="apply-preset" data-preset="' + pk + '" type="button">' + escapeHtml(pr.label) + '</button>';
      }).join('');

      contentHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🎚️ أوضاع جاهزة (Presets — لا تمس درع الأحداث)</span></div>' +
          '<div class="o7-grid-2">' + presetBtns + '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>⚙️ قواعد السحب وتحديات النقط</span></div>' +
          '<label class="o7-label">أولوية سحب الكروت' +
            '<select class="o7-select" data-bind="pullPriority">' +
              '<option value="storage_first"' + (cfg.pullPriority === 'storage_first' ? ' selected' : '') + '>SBC Storage والمكررات أولاً</option>' +
              '<option value="lowest_rating"' + (cfg.pullPriority === 'lowest_rating' ? ' selected' : '') + '>أقل ريت أولاً</option>' +
              '<option value="cheapest_cost"' + (cfg.pullPriority === 'cheapest_cost' ? ' selected' : '') + '>أرخص سعر تقديري</option>' +
            '</select>' +
          '</label>' +
          '<label class="o7-label">توزيع تحديات النقط (One-Click SBC — 3 أوضاع)' +
            '<select class="o7-select" data-bind="pointsMode">' +
              '<option value="balanced"' + (cfg.pointsMode === 'balanced' ? ' selected' : '') + '>⭐ متوازن / دفعة واحدة (Zero-Overshoot)</option>' +
              '<option value="low_to_high"' + (cfg.pointsMode === 'low_to_high' ? ' selected' : '') + '>💰 من الأقل للأعلى (أوفر كوينز)</option>' +
              '<option value="high_to_low"' + (cfg.pointsMode === 'high_to_low' ? ' selected' : '') + '>⚡ من الأعلى للأقل (أقل عدد كروت)</option>' +
            '</select>' +
          '</label>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">أقل ريت (Min OVR)<input class="o7-input" type="number" min="45" max="90" data-bind="minRating" value="' + cfg.minRating + '"></label>' +
            '<label class="o7-label">حارس الهدر المالي (كوين)<input class="o7-input" type="number" min="0" data-bind="costGuardThreshold" value="' + cfg.costGuardThreshold + '"></label>' +
          '</div>' +
          '<div class="o7-toggle"><span>معاينة التشكيلة وتأكيدك قبل الإرسال</span><input data-bind="previewBeforeSubmit" type="checkbox"' + (cfg.previewBeforeSubmit ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حماية التشكيلة النشطة والدكة والـ Evos</span><input data-bind="protectActiveSquad" type="checkbox"' + (cfg.protectActiveSquad ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>السماح بالكروت القابلة للبيع (Tradeable)</span><input data-bind="allowTradeable" type="checkbox"' + (cfg.allowTradeable ? ' checked' : '') + '></div>' +
          '<label class="o7-label">سقف سعر الكارت القابل للبيع (كوين)<input class="o7-input" type="number" min="0" data-bind="maxTradeablePrice" value="' + cfg.maxTradeablePrice + '"></label>' +
        '</div>';
    } else {
      var wlChips = (cfg.wishlistNames || []).map(function (nm, idx) {
        return '<span class="o7-wl-chip"><bdi dir="ltr">' + escapeHtml(nm) + '</bdi><button data-action="del-wishlist" data-idx="' + idx + '" type="button">✕</button></span>';
      }).join('');

      contentHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🔥 لوب الجرايند المستمر وشروط "حد كويس"</span></div>' +
          '<div class="o7-toggle"><span>استمرار اللوب تلقائياً بدون نافذة معاينة كل لفة</span><input data-bind="continuousGrind" type="checkbox"' + (cfg.continuousGrind !== false ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>نقل الكروت الجديدة للنادي تلقائياً بعد الفتح</span><input data-bind="autoSendNewToClub" type="checkbox"' + (cfg.autoSendNewToClub !== false ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>فتح باكج الجائزة الجديد تلقائياً بعد التحدي</span><input data-bind="autoOpenPacks" type="checkbox"' + (cfg.autoOpenPacks ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حارس الباكجات المتخزنة (Pack Snapshot Diff)</span><input data-bind="packSnapshotGuard" type="checkbox"' + (cfg.packSnapshotGuard ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>توجيه المكررات تلقائياً (Storage / Transfer List)</span><input data-bind="autoDupesToStorage" type="checkbox"' + (cfg.autoDupesToStorage ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>إيقاف وإشعار عند سحبة كارت حدث (Promo/Hero/Icon/Holo)</span><input data-bind="stopOnPromoPull" type="checkbox"' + (cfg.stopOnPromoPull ? ' checked' : '') + '></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">إيقاف عند سحبة ريت ≥<input class="o7-input" type="number" min="80" max="99" data-bind="stopOnPullRating" value="' + cfg.stopOnPullRating + '"></label>' +
            '<label class="o7-label">إيقاف عند سعر كارت ≥<input class="o7-input" type="number" min="0" data-bind="stopOnPullCoins" value="' + (cfg.stopOnPullCoins || 0) + '"></label>' +
          '</div>' +
          '<div class="o7-row" style="margin-top:4px;">' +
            '<span class="o7-muted">⭐ قائمة أمنيات (يوقف فوراً لو طلع لاعب منها):</span>' +
            '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="add-wishlist" type="button">+ إضافة اسم</button>' +
          '</div>' +
          '<div class="o7-chips">' + (wlChips || '<span class="o7-muted">لا توجد أسماء مضافة (مثلاً Mbappe أو Bellingham).</span>') + '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">حد الساعة الآمن (90 افتراضي)<input class="o7-input" type="number" min="10" max="120" data-bind="hourlySubmitLimit" value="' + cfg.hourlySubmitLimit + '"></label>' +
            '<label class="o7-label">حد اليوم الآمن (300 افتراضي)<input class="o7-input" type="number" min="50" max="400" data-bind="dailySubmitLimit" value="' + cfg.dailySubmitLimit + '"></label>' +
          '</div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">استراحة كل (تحدي)<input class="o7-input" type="number" min="0" data-bind="cooldownEvery" value="' + cfg.cooldownEvery + '"></label>' +
            '<label class="o7-label">مدة الاستراحة (ثانية)<input class="o7-input" type="number" min="10" data-bind="cooldownSeconds" value="' + cfg.cooldownSeconds + '"></label>' +
          '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🎯 محرك الـ Player Pick الذكي</span><span class="o7-pill good">تحقق متعدد للأسعار</span></div>' +
          '<div class="o7-toggle"><span>تفعيل Player Pick تلقائياً بعد الباكجات</span><input data-bind="autoOpenPlayerPicks" type="checkbox"' + (cfg.autoOpenPlayerPicks ? ' checked' : '') + '></div>' +
          '<label class="o7-label">طريقة اختيار اللاعب' +
            '<select class="o7-select" data-bind="playerPickMode">' +
              '<option value="highest_price"' + (cfg.playerPickMode === 'highest_price' ? ' selected' : '') + '>💰 الأعلى سعراً (تحقق دقيق بـ maskedDefId)</option>' +
              '<option value="event_priority"' + (cfg.playerPickMode === 'event_priority' ? ' selected' : '') + '>🌟 أولوية كروت الأحداث</option>' +
              '<option value="highest_rating"' + (cfg.playerPickMode === 'highest_rating' ? ' selected' : '') + '>📈 أعلى ريت (OVR)</option>' +
            '</select>' +
          '</label>' +
          '<div class="o7-toggle"><span>إيقاف لو في كارت منقرض أو سعره غير مؤكد</span><input data-bind="pickStopOnUnverifiedPrice" type="checkbox"' + (cfg.pickStopOnUnverifiedPrice ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>حارس القرار الصعب (كارتين غاليين/حدث)</span><input data-bind="pickHardDecisionGuard" type="checkbox"' + (cfg.pickHardDecisionGuard ? ' checked' : '') + '></div>' +
          '<div class="o7-toggle"><span>معاينة الأسعار المؤكدة قبل الاختيار</span><input data-bind="pickPreviewBeforeSelect" type="checkbox"' + (cfg.pickPreviewBeforeSelect ? ' checked' : '') + '></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">حد القرار الصعب (كوين)<input class="o7-input" type="number" data-bind="pickManualThresholdCoins" value="' + cfg.pickManualThresholdCoins + '"></label>' +
            '<label class="o7-label">مراحل تأكيد السعر (1–3)<input class="o7-input" type="number" min="1" max="3" data-bind="pickVerifyPasses" value="' + cfg.pickVerifyPasses + '"></label>' +
          '</div>' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" style="width:100%;" data-action="run-pick-now" type="button">' + tr('pick_now') + '</button>' +
        '</div>';
    }

    body.innerHTML = noticeHtml() + shieldCard + subTabsHtml + contentHtml;
  }

  /* =========================================================
   * TAB 2: FUTGENIE-STYLE GALLERY HUB (Overview | Earn tokens | Best buys | Cards)
   * ========================================================= */
  function renderGalleryTab(body) {
    var rt = Store.runtime;
    var cfg = Store.cfg;
    var sub = rt.gallerySubTab || 'overview';
    var ov = rt.galleryOverview || S.computeGalleryOverview(rt.gallerySets || [], rt.galleryCards || [], cfg.galleryPrevSetScores || {}, cfg.galleryGoal);

    var topNav =
      '<div class="o7-fg-nav">' +
        '<button class="o7-fg-pill ' + (sub === 'overview' ? 'active' : '') + '" data-action="gal-subtab" data-sub="overview" type="button">Overview</button>' +
        '<button class="o7-fg-pill ' + (sub === 'earn' ? 'active' : '') + '" data-action="gal-subtab" data-sub="earn" type="button">Earn tokens</button>' +
        '<button class="o7-fg-pill ' + (sub === 'bestbuys' ? 'active' : '') + '" data-action="gal-subtab" data-sub="bestbuys" type="button">Best buys</button>' +
        '<button class="o7-fg-pill ' + (sub === 'cards' ? 'active' : '') + '" data-action="gal-subtab" data-sub="cards" type="button">Cards</button>' +
        '<button class="o7-fg-sync-btn" data-action="scan-gallery" type="button">' + tr('gal_scan') + '</button>' +
      '</div>' +
      '<div class="o7-fg-meta-row">' +
        '<span class="o7-fg-meta-dot"></span>' +
        '<span>Last sync: <b>' + escapeHtml(fmtTimeAgo(cfg.galleryLastSyncTs)) + '</b></span>' +
        '<span class="o7-fg-amber-chip">' + ov.setsChanged + ' sets changed</span>' +
        ((rt.gallerySummary && rt.gallerySummary.loansExcluded > 0) ? ('<span class="o7-pill good">Loans skipped: ' + rt.gallerySummary.loansExcluded + '</span>') : '') +
      '</div>' +
      '<div class="o7-fg-action-row">' +
        '<button class="o7-fg-outline-btn" data-action="scan-gallery" type="button">Sync ' + (ov.setsChanged || ov.setsSynced) + ' sets</button>' +
        '<button class="o7-fg-outline-btn" data-action="sync-club" type="button">Check club <span class="o7-fg-fo-badge">' + ov.firstOwnerCount.toLocaleString() + ' First Owner</span></button>' +
      '</div>';

    var subHtml = '';
    if (sub === 'overview') {
      var rewardsHtml = (ov.rewards || []).map(function (rw) {
        return '<div class="o7-list-item">' +
          '<div><b>Level ' + rw.level + '</b><div class="o7-muted">' + escapeHtml(rw.reward) + '</div></div>' +
          '<span class="o7-pill ' + (rw.unlocked ? 'good' : 'indigo') + '">' + (rw.unlocked ? '✓ Reached' : (fmtShortCoins(rw.score) + ' pts')) + '</span>' +
        '</div>';
      }).join('');

      subHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>Your Gallery</span><span class="o7-muted" style="font-size:10.5px;">Estimated from last sync</span></div>' +
          '<div class="o7-fg-metric"><div class="big"><bdi dir="ltr">' + ov.totalScore.toLocaleString() + '+</bdi></div><div class="sub">Gallery Score</div></div>' +
          '<div class="o7-fg-metric"><div class="big"><bdi dir="ltr">' + ov.potentialTokens.toLocaleString() + ' ◈ of ' + ov.maxPossibleTokens.toLocaleString() + '</bdi></div><div class="sub">Potential tokens</div></div>' +
          '<div class="o7-fg-metric"><div class="big">Level ' + ov.level + '</div><div class="sub"><bdi dir="ltr">' + ov.toNextLevel.toLocaleString() + '</bdi> to level ' + ov.nextLevel + '</div></div>' +
          '<div class="o7-fg-metric"><div class="big"><bdi dir="ltr">' + ov.setsSynced + ' of ' + Math.max(ov.setsSynced, 45) + '</bdi></div><div class="sub">Sets synced · Have: ' + ov.haveCount + ' · You had: ' + ov.hadCount + '</div></div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>Goal</span><span class="o7-pill ' + (ov.goalReached ? 'good' : 'indigo') + '">' + ov.goalPct + '%</span></div>' +
          '<select class="o7-select" data-bind="galleryGoal">' +
            '<option value="level_5"' + (cfg.galleryGoal === 'level_5' ? ' selected' : '') + '>Level 5 (500K Score)</option>' +
            '<option value="level_10"' + (cfg.galleryGoal === 'level_10' ? ' selected' : '') + '>Level 10 (3M · Holographic Icon)</option>' +
            '<option value="tokens_500"' + (cfg.galleryGoal === 'tokens_500' ? ' selected' : '') + '>500 Potential Tokens</option>' +
            '<option value="tokens_1000"' + (cfg.galleryGoal === 'tokens_1000' ? ' selected' : '') + '>1,000 Potential Tokens</option>' +
            '<option value="grade_s_1"' + (cfg.galleryGoal === 'grade_s_1' ? ' selected' : '') + '>1× Grade S Set</option>' +
            '<option value="grade_a_5"' + (cfg.galleryGoal === 'grade_a_5' ? ' selected' : '') + '>5× Grade A/S Sets</option>' +
          '</select>' +
          '<div class="o7-fg-goal-track"><div class="o7-fg-goal-fill" style="width:' + ov.goalPct + '%;"></div></div>' +
          '<div class="o7-muted">' + (ov.goalReached ? 'Reached. ✓' : (ov.goalLabel + ' (' + ov.goalPct + '%)')) + '</div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>Gallery Level rewards</span></div>' +
          rewardsHtml +
        '</div>';
    } else if (sub === 'earn') {
      var setsHtml = (rt.gallerySets || []).slice(0, 25).map(function (g) {
        var grades = ['D', 'C', 'B', 'A', 'S'].map(function (gr) {
          return '<button class="o7-btn o7-btn-sm ' + (g.graded === gr ? 'o7-btn-primary' : 'o7-btn-secondary') + '" style="min-height:32px;padding:2px 8px;" data-action="grade-set" data-set-key="' + escapeHtml(g.key) + '" data-grade="' + gr + '" type="button">' + gr + '</button>';
        }).join('');
        return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:6px;">' +
          '<div class="o7-row"><b>' + escapeHtml(g.key) + '</b><span class="o7-pill good">Grade ' + g.grade + ' · ~' + g.estTokens + ' ◈</span></div>' +
          '<div class="o7-muted">' + g.count + ' لاعب · FO: ' + g.firstOwnerCount + ' · ' + g.totalScore.toLocaleString() + ' pts' + (g.tags && g.tags.length ? (' · ' + escapeHtml(g.tags.join(' | '))) : '') + '</div>' +
          '<div style="display:flex;gap:4px;">' + grades + '</div>' +
        '</div>';
      }).join('');
      subHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>◈ Earn Tokens — أفضل المجموعات الجاهزة</span><span class="o7-pill indigo">' + (rt.gallerySets || []).length + '</span></div>' +
          '<div class="o7-muted">' + escapeHtml(tr('gal_note')) + '</div>' +
          (setsHtml || '<div class="o7-muted" style="text-align:center;padding:10px 0;">اضغط "Sync all" لقراءة ناديك وحساب الـ Sets والتوكنز.</div>') +
        '</div>';
    } else if (sub === 'bestbuys') {
      subHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>⚖️ مقارن الشراء مقابل الفودر (Buy vs Craft)</span></div>' +
          '<div class="o7-grid-2">' +
            '<label class="o7-label">سعر الكارت بالسوق<input class="o7-input" id="o7-cmp-buy" data-live="buy-vs-craft" type="number" value="15000"></label>' +
            '<label class="o7-label">سعر كارت الفودر الواحد<input class="o7-input" id="o7-cmp-unit" data-live="buy-vs-craft" type="number" value="1200"></label>' +
          '</div>' +
          '<div id="o7-cmp-out" class="o7-notice ok"></div>' +
        '</div>' +
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>💎 أفضل كروت للشراء لرفع الجاليري</span></div>' +
          '<div class="o7-list-item"><div><b>Gold 84 (830 pts)</b><div class="o7-muted">أفضل كفاءة نقاط مقابل الكوينز في FC 27</div></div><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="apply-plan" data-idx="0" type="button">فلتر السوق</button></div>' +
          '<div class="o7-list-item"><div><b>Silver Common (65–74)</b><div class="o7-muted">لرفع بونص Silver +60% في مجموعات الدوريات</div></div><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="apply-plan" data-idx="1" type="button">فلتر السوق</button></div>' +
        '</div>';
    } else {
      var flt = rt.galleryFilter || 'all';
      var cards = (rt.galleryCards || []).filter(function (c) {
        if (flt === 'have') return c.status === 'have';
        if (flt === 'had') return c.status === 'had';
        return true;
      });
      var gridHtml = cards.length
        ? ('<div class="o7-gal-grid">' + cards.slice(0, 60).map(function (c) {
            var isHad = c.status === 'had';
            var imgTag = c.imgUrl
              ? ('<img class="o7-gal-img" src="' + escapeHtml(c.imgUrl) + '" alt="" onerror="this.style.display=\'none\'">')
              : '';
            return '<div class="o7-gal-card ' + (isHad ? 'had' : '') + '" data-action="open-price-player" data-name="' + escapeHtml(c.name) + '">' +
              '<span class="chk">✓</span>' +
              (c.firstOwner ? '<span class="fo">1st</span>' : '') +
              imgTag +
              '<div class="ovr" style="margin-top:' + (c.imgUrl ? '2px' : '10px') + ';">' + c.rating + '</div>' +
              '<div class="pos"><bdi dir="ltr">' + escapeHtml(c.pos) + '</bdi></div>' +
              '<div class="nm"><bdi dir="ltr">' + escapeHtml(c.name) + '</bdi></div>' +
              '<div class="st">' + (isHad ? tr('gal_had') : tr('gal_have')) + '</div>' +
              '<div class="pts">♦ ' + (c.points || 0).toLocaleString() + '</div>' +
            '</div>';
          }).join('') + '</div>')
        : '<div class="o7-muted" style="text-align:center;padding:12px 0;">اضغط "Sync all" لعرض لعيبتك فقط (بدون أطقم أو شعارات) + سجل "كان معاك".</div>';

      subHtml =
        '<div class="o7-card">' +
          '<div class="o7-card-title"><span>🃏 كروت الجاليري (لعيبة فقط ✓)</span><span class="o7-pill good">' + cards.length + '</span></div>' +
          '<div class="o7-gal-filters">' +
            '<button class="o7-gal-fbtn ' + (flt === 'all' ? 'active' : '') + '" data-action="gal-filter" data-filter="all" type="button">' + tr('gal_all') + '</button>' +
            '<button class="o7-gal-fbtn ' + (flt === 'have' ? 'active' : '') + '" data-action="gal-filter" data-filter="have" type="button">' + tr('gal_have') + '</button>' +
            '<button class="o7-gal-fbtn ' + (flt === 'had' ? 'active' : '') + '" data-action="gal-filter" data-filter="had" type="button">' + tr('gal_had') + '</button>' +
          '</div>' +
          gridHtml +
        '</div>';
    }

    body.innerHTML = noticeHtml() + topNav + subHtml;
    if (sub === 'bestbuys') updateBuyVsCraftOutput();
  }

  function updateBuyVsCraftOutput() {
    var out = document.getElementById('o7-cmp-out');
    var buyEl = document.getElementById('o7-cmp-buy');
    var unitEl = document.getElementById('o7-cmp-unit');
    if (!out || !buyEl || !unitEl) return;
    var r = S.compareBuyVsCraft(buyEl.value, unitEl.value, 11);
    out.textContent = r.recommendation + ' (سوق: ' + r.buyCost.toLocaleString() + ' مقابل فودر ×11: ' + r.craftCost.toLocaleString() + ')';
  }

  /* =========================================================
   * TAB 3: MARKET & HYBRID PRICES
   * ========================================================= */
  function renderMarketTab(body) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var remoteCount = Object.keys(rt.remotePrices || {}).length;
    var wlHtml = (Store.watchlist || []).map(function (w, idx) {
      return '<div class="o7-list-item">' +
        '<span><b>OVR ' + w.rating + '</b> · هدف ≤ <span class="o7-mono">' + Number(w.targetBin || 0).toLocaleString() + '</span>' + (w.lastBin ? (' · حي: <b class="o7-mono" style="color:' + (w.confidence === 'high' ? '#34d399' : '#fcd34d') + ';">' + Number(w.lastBin).toLocaleString() + '</b>' + (w.sampleCount ? (' (' + w.sampleCount + ' عرض)') : '')) : '') + '</span>' +
        '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="del-alert" data-idx="' + idx + '" type="button">حذف</button>' +
      '</div>';
    }).join('');

    var plansHtml = (S.READY_MARKET_PLANS || []).map(function (pl, idx) {
      return '<div class="o7-list-item">' +
        '<div><b>' + escapeHtml(pl.title) + '</b><div class="o7-muted">' + escapeHtml(pl.summary || pl.note || '') + '</div></div>' +
        '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="apply-plan" data-idx="' + idx + '" type="button">تعبئة الفلتر</button>' +
      '</div>';
    }).join('');

    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>' + tr('price_feed_title') + '</span><span class="o7-pill ' + (remoteCount > 0 ? 'good' : 'indigo') + '">' + remoteCount + ' كارت</span></div>' +
        '<div class="o7-muted">اسحب أسعار كل لاعبي التشكيلة والجاليري بطلب JSON واحد من Kotlin (صفر ضغط على EA)، أو افتح صفحة FUTBIN/FUT.GG مباشرة جوه التطبيق.</div>' +
        '<label class="o7-label">رابط ملف الأسعار الخارجي (HTTPS JSON)' +
          '<input class="o7-input" id="o7-remote-prices-url" type="url" placeholder="https://.../prices.json" value="' + escapeHtml(cfg.remotePricesUrl || '') + '">' +
        '</label>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" data-action="save-remote-prices" type="button">💾 حفظ وتحديث الأسعار</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="refresh-remote-prices" type="button">🔄 تحديث الكاش الآن</button>' +
        '</div>' +
        '<div class="o7-grid-2" style="margin-top:4px;">' +
          '<input class="o7-input" id="o7-quick-price-q" type="text" placeholder="اسم لاعب للبحث السريع...">' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="o7-btn o7-btn-indigo o7-btn-sm" style="flex:1;" data-action="search-futbin" type="button">FUTBIN</button>' +
            '<button class="o7-btn o7-btn-secondary o7-btn-sm" style="flex:1;" data-action="search-futgg" type="button">FUT.GG</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>📊 الفودر وقائمة الانتقالات</span><span class="o7-pill good">💰 ' + (rt.coins || 0).toLocaleString() + '</span></div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-primary o7-btn-sm" data-action="scan-fodder" type="button">' + tr('mkt_scan') + '</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="auto-relist" type="button">' + tr('mkt_relist') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>' + tr('tax_title') + '</span></div>' +
        '<div class="o7-grid-2">' +
          '<label class="o7-label">سعر الشراء<input class="o7-input" id="o7-tax-buy" data-live="tax-calc" type="number" value="10000"></label>' +
          '<label class="o7-label">سعر البيع<input class="o7-input" id="o7-tax-sell" data-live="tax-calc" type="number" value="11000"></label>' +
        '</div>' +
        '<div id="o7-tax-out" class="o7-notice ok"></div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🔔 تنبيهات أهداف الفودر الحية</span></div>' +
        '<div class="o7-grid-3">' +
          '<input class="o7-input" id="o7-al-r" type="number" min="75" max="95" value="84" placeholder="OVR">' +
          '<input class="o7-input" id="o7-al-p" type="number" min="200" value="1800" placeholder="سعر">' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="add-alert" type="button">+ إضافة</button>' +
        '</div>' +
        (wlHtml || '<div class="o7-muted">لا توجد تنبيهات مسجلة حالياً.</div>') +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>💡 خطط سوق آمنة (تعبئة فلاتر فقط بدون شراء تلقائي)</span></div>' +
        plansHtml +
      '</div>';

    updateTaxOutput();
  }

  function updateTaxOutput() {
    var out = document.getElementById('o7-tax-out');
    var buyEl = document.getElementById('o7-tax-buy');
    var sellEl = document.getElementById('o7-tax-sell');
    if (!out || !buyEl || !sellEl) return;
    var r = S.eaTaxNet(sellEl.value, buyEl.value);
    out.className = 'o7-notice ' + (r.netProfit >= 0 ? 'ok' : 'warn');
    out.innerHTML =
      'ضريبة EA (5%): <b>' + r.tax.toLocaleString() + '</b> · الصافي: <b>' + r.afterTax.toLocaleString() + '</b> · الربح: <b>' + (r.netProfit >= 0 ? '+' : '') + r.netProfit.toLocaleString() + '</b><br>' +
      'أقل سعر بيع قانوني رابح (سلّم EA): <b class="o7-mono">' + r.minProfitableSellPrice.toLocaleString() + '</b> (ربح +' + r.minProfitAtLegalSell.toLocaleString() + ')';
  }

  /* =========================================================
   * TAB 4: CLUB & PLAYER LOCKS (Partial DOM Update Search)
   * ========================================================= */
  function buildLockListHtml(query) {
    var q = String(query || '').trim().toLowerCase();
    var lockedMap = {};
    (Store.cfg.lockedIds || []).forEach(function (id) { lockedMap[String(id)] = true; });
    var evoMap = {};
    (Store.runtime.activeEvoIds || []).forEach(function (id) { evoMap[String(id)] = true; });

    var all = Api.buildDeduplicatedPool(false).filter(function (it) { return S.isPlayerItem(it); });
    var filtered = all.filter(function (it) {
      if (!q) return true;
      if (q === '88+') return S.getItemRating(it) >= 88;
      return S.getItemName(it).toLowerCase().indexOf(q) !== -1 || String(S.getItemRating(it)) === q;
    });
    filtered.sort(function (a, b) { return S.getItemRating(b) - S.getItemRating(a); });

    if (!filtered.length) {
      return '<div class="o7-muted" style="text-align:center;padding:10px 0;">اضغط "تحديث النادي" لعرض اللاعبين أو غيّر كلمة البحث.</div>';
    }

    return filtered.slice(0, 40).map(function (it) {
      var id = S.getItemId(it);
      var defId = S.getDefId(it);
      var isLocked = Boolean(lockedMap[id] || lockedMap[defId]);
      var isEvo = Boolean(evoMap[id] || evoMap[defId] || S.isEvolution(it));
      var hp = Api.getHybridCardPrice(it);
      var posTxt = (S.getPositions(it)[0] || '');
      return '<div class="o7-list-item">' +
        '<div>' +
          '<bdi dir="ltr"><b>' + escapeHtml(S.getItemName(it)) + '</b></bdi> <span class="o7-pill">' + S.getItemRating(it) + (posTxt ? (' ' + posTxt) : '') + '</span>' +
          (isEvo ? ' <span class="o7-pill good">EVO محمي</span>' : '') +
          '<div class="o7-muted">' + escapeHtml(S.getCardTypeLabel(it)) + ' · ' + fmtShortCoins(hp.price) + ' · ♦ ' + S.getItemSbcScore(it).toLocaleString() + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="open-price-player" data-name="' + escapeHtml(S.getItemName(it)) + '" type="button">💰</button>' +
          '<button class="o7-btn o7-btn-sm ' + (isLocked ? 'o7-btn-primary' : 'o7-btn-secondary') + '" data-action="toggle-lock" data-id="' + escapeHtml(id) + '" type="button">' + (isLocked ? '🔒' : '🔓') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderLockListOnly() {
    var box = document.getElementById('o7-lock-list-box');
    if (box) box.innerHTML = buildLockListHtml(Store.runtime.lockSearchQuery);
  }

  function renderClubTab(body) {
    var rt = Store.runtime;
    var cfg = Store.cfg;
    var clubMat = S.computeClubFodderMatrix(Api.buildDeduplicatedPool(false), { blockEventCards: cfg.blockEventCards !== false });
    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🏟️ إدارة النادي والحماية</span><button class="o7-btn o7-btn-primary o7-btn-sm" data-action="sync-club" type="button">' + tr('refresh_club') + '</button></div>' +
        '<div class="o7-stat-row">' +
          '<div class="o7-stat"><div class="val">' + (rt.clubItems || []).length + '</div><div class="lbl">النادي</div></div>' +
          '<div class="o7-stat"><div class="val">' + (rt.storageItems || []).length + '</div><div class="lbl">SBC Storage</div></div>' +
          '<div class="o7-stat"><div class="val">' + fmtShortCoins(clubMat.estClubValue) + '</div><div class="lbl">قيمة الفودر</div></div>' +
        '</div>' +
        '<div class="o7-muted" style="font-size:10.5px;">📊 مخزون الفودر الآمن (اضغط أي ريت للفلترة فوراً · مستبعد: ' + clubMat.totalEvents + ' حدث · ' + clubMat.totalLoans + ' إعارة · ' + clubMat.totalEvos + ' Evo):</div>' +
        '<div class="o7-fodder-matrix">' +
          [82, 83, 84, 85, 86, 87, 88].map(function (rv) {
            var qMatch = String(rt.lockSearchQuery || '').trim() === String(rv);
            return '<button class="o7-fodder-cell ' + (qMatch ? 'active' : '') + '" data-action="filter-fodder-ovr" data-ovr="' + rv + '" type="button">' +
              '<span class="r">' + (rv === 88 ? '88+' : rv) + '</span>' +
              '<span class="c">' + (clubMat.buckets[rv] || 0) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<button class="o7-btn o7-btn-indigo o7-btn-sm" style="width:100%;" data-action="clean-unassigned" type="button">' + tr('clean_unassigned') + ' (جديد ← النادي · مكرر ← Storage)</button>' +
        '<div class="o7-grid-3">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="lock-active-sq" type="button">🔒 التشكيلة</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="lock-86-plus" type="button">🔒 كل +86</button>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="unlock-all" type="button">🔓 فك الكل</button>' +
        '</div>' +
        '<div class="o7-toggle"><span>أسعار الكروت + قفل سريع 🔒 مباشرة جوه شاشة النادي</span><input data-bind="showClubPrices" type="checkbox"' + (cfg.showClubPrices ? ' checked' : '') + '></div>' +
        '<input class="o7-input" id="o7-lock-search" data-live="lock-search" type="text" placeholder="' + escapeHtml(tr('lock_search_ph')) + '" value="' + escapeHtml(rt.lockSearchQuery || '') + '">' +
        '<div id="o7-lock-list-box" style="display:flex;flex-direction:column;gap:6px;">' + buildLockListHtml(rt.lockSearchQuery) + '</div>' +
      '</div>';
  }

  /* =========================================================
   * TAB 5: SETTINGS, OVERLAYS, BACKUP, LOGS & INSPECTOR
   * ========================================================= */
  function renderSettingsTab(body) {
    var cfg = Store.cfg;
    var remoteSelUrl = (Native && typeof Native.getRemoteSelectorsUrl === 'function') ? (Native.getRemoteSelectorsUrl() || '') : '';
    var logsHtml = (cfg.activityLog || []).slice(0, 20).map(function (a) {
      return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:2px;">' +
        '<div class="o7-row"><b style="font-size:11.5px;">' + escapeHtml(a.title) + '</b><span class="o7-muted" style="font-size:10px;">' + escapeHtml(a.time || a.ts || '') + '</span></div>' +
        '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(a.detail || '') + '</div>' +
      '</div>';
    }).join('');

    body.innerHTML =
      noticeHtml() +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🎨 الثيم التفاعلي والمظهر (PRO Themes)</span><button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="open-wizard" type="button">🧙 معالج الإعداد</button></div>' +
        '<div class="o7-theme-grid">' +
          '<button class="o7-theme-btn ' + ((cfg.theme || 'emerald') === 'emerald' ? 'active' : '') + '" data-action="set-theme" data-theme="emerald" type="button"><span class="o7-theme-swatch emerald"></span><span>Emerald Pro</span></button>' +
          '<button class="o7-theme-btn ' + (cfg.theme === 'joker' ? 'active' : '') + '" data-action="set-theme" data-theme="joker" type="button"><span class="o7-theme-swatch joker"></span><span>Joker Neon</span></button>' +
          '<button class="o7-theme-btn ' + (cfg.theme === 'gold' ? 'active' : '') + '" data-action="set-theme" data-theme="gold" type="button"><span class="o7-theme-swatch gold"></span><span>Genie Gold</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🖥️ الواجهة والأدوات الأصلية</span></div>' +
        '<div class="o7-toggle"><span>دمج كارت SBC وتزيين التشكيلة ولوحة Home داخل EA</span><input data-bind="inPageOverlays" type="checkbox"' + (cfg.inPageOverlays !== false ? ' checked' : '') + '></div>' +
        '<label class="o7-label">وضع عرض شاشة Home (مثل Joker)<select class="o7-select" data-bind="homeWidgetMode">' +
          '<option value="auto"' + ((cfg.homeWidgetMode || 'auto') === 'auto' ? ' selected' : '') + '>تلقائي ذكي (Auto)</option>' +
          '<option value="fixed"' + (cfg.homeWidgetMode === 'fixed' ? ' selected' : '') + '>لوحة Joker كاملة فوق Home</option>' +
        '</select></label>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="enable-oled" type="button">🌙 OLED Saver</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="enter-pip" type="button">📺 نافذة PiP</button>' +
        '</div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="battery-exempt" type="button">🔋 استثناء البطارية</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="run-digest-now" type="button">📰 ملخص السوق الآن</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>🔬 التشخيص وRemote Config والنسخ الاحتياطي</span></div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-indigo o7-btn-sm" data-action="inspect-live" type="button">🔬 فحص الشاشة والشروط</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="run-diag" type="button">🩺 فحص اتصال EA</button>' +
        '</div>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="export-json" type="button">📤 نسخ احتياطي JSON</button>' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="import-json" type="button">📥 استعادة JSON</button>' +
        '</div>' +
        '<label class="o7-label">رابط تحديث selectors.json عن بُعد (اختياري HTTPS)' +
          '<input class="o7-input" id="o7-remote-sel-url" type="url" placeholder="https://.../selectors.json" value="' + escapeHtml(remoteSelUrl) + '">' +
        '</label>' +
        '<div class="o7-grid-2">' +
          '<button class="o7-btn o7-btn-secondary o7-btn-sm" data-action="save-remote-sel" type="button">حفظ رابط Selectors</button>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" data-action="hard-reset" type="button">♻️ Hard Reset WebView</button>' +
        '</div>' +
      '</div>' +
      '<div class="o7-card">' +
        '<div class="o7-card-title"><span>📜 سجل آخر 50 عملية</span><button class="o7-btn o7-btn-danger o7-btn-sm" data-action="clear-log" type="button">مسح</button></div>' +
        (logsHtml || '<div class="o7-muted">لا توجد عمليات مسجلة بعد.</div>') +
      '</div>';
  }

  function renderBody() {
    var body = document.getElementById('o7fc-body');
    if (!body) return;
    var tab = Store.runtime.activeTab;
    if (tab === 'sbc') renderSbcTab(body);
    else if (tab === 'gallery') renderGalleryTab(body);
    else if (tab === 'market') renderMarketTab(body);
    else if (tab === 'club') renderClubTab(body);
    else renderSettingsTab(body);
    applyDomLocalization(body);
  }

  /* =========================================================
   * UNIFIED EVENT DELEGATION (100% Button Coverage — 0 Orphans!)
   * ========================================================= */
  async function handleSheetClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-action');
    var cfg = Store.cfg;
    var rt = Store.runtime;

    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'stop-all') { Runner.control('stopAll'); renderBody(); return; }
    if (act === 'toggle-lang') {
      cfg.lang = (cfg.lang === 'en') ? 'ar' : 'en';
      Store.saveState();
      renderModal();
      refreshInPageDecorators();
      return;
    }
    if (act === 'switch-tab') {
      rt.activeTab = btn.getAttribute('data-tab') || 'sbc';
      renderModal();
      return;
    }
    if (act === 'sbc-subtab') {
      rt.sbcSubTab = btn.getAttribute('data-sub') || 'run';
      renderBody();
      return;
    }
    if (act === 'gal-subtab') {
      rt.gallerySubTab = btn.getAttribute('data-sub') || 'overview';
      renderBody();
      return;
    }
    if (act === 'sync-all' || act === 'sync-club') {
      btn.disabled = true;
      try {
        await Api.fetchClubAndStorageUnified(true);
        await Api.fetchActiveSquadIds();
        Store.setNotice('ok', '✓ تم تحديث النادي (' + rt.clubItems.length + ' لاعب) + Storage (' + rt.storageItems.length + ') + Evos (' + rt.activeEvoIds.length + ').');
      } catch (e) { Store.setNotice('err', e.message || 'تعذر تحديث النادي.'); }
      renderBody();
      return;
    }
    if (act === 'step-cfg') {
      var k = btn.getAttribute('data-key');
      var d = parseInt(btn.getAttribute('data-delta'), 10) || 0;
      if (k === 'maxRating') cfg.maxRating = Math.max(50, Math.min(99, (parseInt(cfg.maxRating, 10) || 84) + d));
      else if (k === 'maxRuns') cfg.maxRuns = Math.max(1, Math.min(90, (parseInt(cfg.maxRuns, 10) || 10) + d));
      Store.saveState();
      var valEl = document.getElementById('o7-val-' + k);
      if (valEl) valEl.textContent = String(cfg[k]);
      return;
    }
    if (act === 'start-loop') { closeModal(); Runner.startSbcLoop({}); return; }
    if (act === 'start-grind') { closeModal(); Runner.startSbcLoop({ grindUntilHit: true }); return; }
    if (act === 'start-ladder') { closeModal(); Runner.startFodderLadder(); return; }
    if (act === 'same-last') { closeModal(); Runner.runSameAsLastTime(); return; }
    if (act === 'dry-run') { closeModal(); Runner.startSbcLoop({ dryRunOnly: true }); return; }
    if (act === 'sweep-dupes') { closeModal(); Runner.startSbcLoop({ dupeOnly: true }); return; }
    if (act === 'recycle-unassigned') { closeModal(); Runner.startSbcLoop({ unassignedOnly: true }); return; }
    if (act === 'clean-unassigned') {
      btn.disabled = true;
      await Runner.runCleanUnassigned();
      renderBody();
      return;
    }
    if (act === 'queue-set') { closeModal(); Runner.startSbcLoop({ segmentQueue: true }); return; }
    if (act === 'run-pick-now') { closeModal(); Runner.runPlayerPickHelper({ silentIfMissing: false }); return; }
    if (act === 'load-sets') {
      btn.disabled = true;
      try {
        var sets = await Api.fetchSbcSets();
        Store.setNotice('ok', '✓ تم تحميل ' + sets.length + ' مجموعة تحديات.');
      } catch (e) { Store.setNotice('err', e.message || 'تعذر تحميل التحديات.'); }
      renderBody();
      return;
    }
    if (act === 'pick-cheapest') {
      btn.disabled = true;
      try {
        var best = await Runner.autoPickBestChallenge();
        Store.setNotice('ok', '⭐ أرخص تحدي لناديك: ' + (best.ch.name || best.set.name) + ' (~' + best.solved.totalCost.toLocaleString() + ' كوين).');
      } catch (e) { Store.setNotice('warn', e.message || 'تعذر البحث.'); }
      renderBody();
      return;
    }
    if (act === 'save-tpl') {
      var name = await showTextInputModal({
        title: '💾 حفظ قالب جديد (Template)',
        placeholder: 'اسم القالب...',
        defaultValue: 'قالب ' + cfg.minRating + '–' + cfg.maxRating,
        okLabel: 'حفظ القالب ✓'
      });
      if (name !== null && name.trim()) {
        Api.saveUserTemplate(name.trim(), {
          minRating: cfg.minRating,
          maxRating: cfg.maxRating,
          pullPriority: cfg.pullPriority,
          allowTradeable: cfg.allowTradeable,
          pointsMode: cfg.pointsMode
        });
        Store.setNotice('ok', '✓ تم حفظ القالب بنجاح.');
        renderBody();
      }
      return;
    }
    if (act === 'run-tpl') {
      var tplId = btn.getAttribute('data-tpl-id');
      closeModal();
      Runner.runUserTemplate(tplId);
      return;
    }
    if (act === 'del-tpl') {
      Api.deleteUserTemplate(btn.getAttribute('data-tpl-id'));
      renderBody();
      return;
    }
    if (act === 'add-wishlist') {
      var wName = await showTextInputModal({
        title: '⭐ إضافة لاعب لقائمة الأمنيات',
        hint: 'لو ظهر اللاعب ده في أي Pack أو Player Pick اللوب هيقف فوراً ويبعتلك إشعار.',
        placeholder: 'مثال: Mbappe أو Vinicius أو Gullit',
        okLabel: 'إضافة ✓'
      });
      if (wName && wName.trim()) {
        cfg.wishlistNames = Array.isArray(cfg.wishlistNames) ? cfg.wishlistNames : [];
        if (cfg.wishlistNames.indexOf(wName.trim()) === -1) cfg.wishlistNames.push(wName.trim());
        Store.saveState();
        renderBody();
      }
      return;
    }
    if (act === 'del-wishlist') {
      var wIdx = parseInt(btn.getAttribute('data-idx'), 10);
      if (!isNaN(wIdx) && Array.isArray(cfg.wishlistNames)) {
        cfg.wishlistNames.splice(wIdx, 1);
        Store.saveState();
      }
      renderBody();
      return;
    }
    if (act === 'apply-preset') {
      var pKey = btn.getAttribute('data-preset');
      var pr = Store.PRESETS[pKey];
      if (pr) {
        cfg.activePreset = pKey;
        cfg.maxRating = pr.maxRating;
        cfg.maxRuns = pr.maxRuns;
        cfg.pullPriority = pr.pullPriority;
        cfg.autoOpenPacks = pr.autoOpenPacks;
        Store.saveState();
        Store.setNotice('ok', '✓ تم تفعيل وضع: ' + pr.label + ' (درع الأحداث محمي).');
        renderBody();
      }
      return;
    }
    if (act === 'scan-gallery') {
      btn.disabled = true;
      await Api.scanGalleryFromClub();
      renderBody();
      return;
    }
    if (act === 'gal-filter') {
      rt.galleryFilter = btn.getAttribute('data-filter') || 'all';
      renderBody();
      return;
    }
    if (act === 'grade-set') {
      var sk = btn.getAttribute('data-set-key');
      var gr = btn.getAttribute('data-grade');
      cfg.gradedSets[sk] = (cfg.gradedSets[sk] === gr) ? null : gr;
      Store.saveState();
      if (rt.gallerySets && rt.gallerySets.length) {
        rt.gallerySets.forEach(function (s) { if (s.key === sk) s.graded = cfg.gradedSets[sk]; });
        rt.galleryOverview = S.computeGalleryOverview(rt.gallerySets, rt.galleryCards || [], cfg.galleryPrevSetScores || {}, cfg.galleryGoal);
      }
      renderBody();
      return;
    }
    if (act === 'open-price-player') {
      Api.openInAppPriceViewer(btn.getAttribute('data-name') || '', 'futbin');
      return;
    }
    if (act === 'save-remote-prices') {
      var uEl = document.getElementById('o7-remote-prices-url');
      var uVal = uEl ? uEl.value.trim() : '';
      cfg.remotePricesUrl = uVal;
      Store.saveState();
      if (Native && typeof Native.setRemotePricesUrl === 'function') {
        try { Native.setRemotePricesUrl(uVal); } catch (e) {}
      }
      Store.setNotice('ok', uVal ? '✓ تم حفظ رابط الأسعار وجاري التحديث من Kotlin...' : '✓ تم مسح رابط الأسعار الخارجي.');
      renderBody();
      return;
    }
    if (act === 'refresh-remote-prices') {
      if (Native && typeof Native.refreshRemotePrices === 'function') {
        try { Native.refreshRemotePrices(); Store.setNotice('ok', '🔄 جاري تحديث كاش الأسعار الخارجي...'); } catch (e) {}
      } else {
        Store.setNotice('warn', 'أضف رابط HTTPS JSON للأسعار أولاً.');
      }
      renderBody();
      return;
    }
    if (act === 'search-futbin' || act === 'search-futgg') {
      var qEl = document.getElementById('o7-quick-price-q');
      var qVal = qEl ? qEl.value.trim() : '';
      Api.openInAppPriceViewer(qVal || 'Mbappe', act === 'search-futgg' ? 'futgg' : 'futbin');
      return;
    }
    if (act === 'scan-fodder') {
      btn.disabled = true;
      await Api.runLiveMarketScan();
      renderBody();
      return;
    }
    if (act === 'auto-relist') {
      btn.disabled = true;
      await Api.relistExpiredTransferList();
      renderBody();
      return;
    }
    if (act === 'add-alert') {
      var rIn = document.getElementById('o7-al-r');
      var pIn = document.getElementById('o7-al-p');
      var rv = parseInt(rIn && rIn.value, 10) || 84;
      var pv = parseInt(pIn && pIn.value, 10) || 1800;
      Store.watchlist.push({
        id: 'fodder_' + rv + '_' + Date.now(),
        label: 'فودر ريت ' + rv + ' (Gold Rare)',
        rating: rv,
        lastBin: null,
        prevBin: null,
        targetBin: pv
      });
      Store.saveWatchlist();
      Store.setNotice('ok', '🔔 تم تسجيل تنبيه فودر OVR ' + rv + ' ≤ ' + pv.toLocaleString() + ' كوين.');
      renderBody();
      return;
    }
    if (act === 'del-alert') {
      var aIdx = parseInt(btn.getAttribute('data-idx'), 10);
      if (!isNaN(aIdx)) { Store.watchlist.splice(aIdx, 1); Store.saveWatchlist(); }
      renderBody();
      return;
    }
    if (act === 'apply-plan') {
      var pIdx = parseInt(btn.getAttribute('data-idx'), 10);
      var plan = S.READY_MARKET_PLANS[pIdx];
      if (plan) {
        Api.applyMarketFilterPrice(plan.buyMax || plan.maxBuy || 1500, plan.title);
        renderBody();
      }
      return;
    }
    if (act === 'toggle-lock') {
      var lid = String(btn.getAttribute('data-id') || '');
      var idx = cfg.lockedIds.indexOf(lid);
      if (idx === -1) cfg.lockedIds.push(lid);
      else cfg.lockedIds.splice(idx, 1);
      Store.saveState();
      renderLockListOnly();
      return;
    }
    if (act === 'lock-active-sq') {
      var sqIds = await Api.fetchActiveSquadIds();
      sqIds.forEach(function (id) { if (cfg.lockedIds.indexOf(String(id)) === -1) cfg.lockedIds.push(String(id)); });
      Store.saveState();
      Store.setNotice('ok', '🔒 تم قفل ' + sqIds.length + ' لاعب من التشكيلة النشطة.');
      renderBody();
      return;
    }
    if (act === 'lock-86-plus') {
      var pool = Api.buildDeduplicatedPool(false);
      var added = 0;
      pool.forEach(function (it) {
        if (S.isPlayerItem(it) && S.getItemRating(it) >= 86) {
          var id = S.getItemId(it);
          if (id && cfg.lockedIds.indexOf(id) === -1) { cfg.lockedIds.push(id); added++; }
        }
      });
      Store.saveState();
      Store.setNotice('ok', '🔒 تم قفل ' + added + ' لاعب (+86).');
      renderLockListOnly();
      return;
    }
    if (act === 'unlock-all') {
      cfg.lockedIds = [];
      Store.saveState();
      Store.setNotice('ok', '🔓 تم فك القفل عن جميع اللاعبين.');
      renderLockListOnly();
      return;
    }
    if (act === 'enable-oled') {
      closeModal();
      if (Native && typeof Native.setOledSaver === 'function') { try { Native.setOledSaver(true); } catch (e) {} }
      return;
    }
    if (act === 'enter-pip') {
      closeModal();
      if (Native && typeof Native.enterPipMode === 'function') { try { Native.enterPipMode(); } catch (e) {} }
      return;
    }
    if (act === 'battery-exempt') {
      if (Native && typeof Native.requestBatteryExemption === 'function') { try { Native.requestBatteryExemption(); } catch (e) {} }
      return;
    }
    if (act === 'run-digest-now') {
      if (Native && typeof Native.runDailyDigestNow === 'function') {
        try { Native.runDailyDigestNow(); Store.setNotice('ok', '📰 تم إرسال ملخص السوق اليومي في الإشعارات.'); } catch (e) {}
      }
      renderBody();
      return;
    }
    if (act === 'inspect-live') {
      Api.inspectLiveScreen();
      renderBody();
      return;
    }
    if (act === 'run-diag') {
      Api.runEaDiagnostics();
      renderBody();
      return;
    }
    if (act === 'export-json') {
      var dump = Store.exportConfigJson();
      var okCp = (Native && typeof Native.copyToClipboard === 'function') ? Native.copyToClipboard('O7FC Backup', dump) : false;
      Store.setNotice('ok', okCp ? '📤 تم نسخ النسخة الاحتياطية JSON للحافظة ✓' : 'تم تجهيز النسخة الاحتياطية.');
      renderBody();
      return;
    }
    if (act === 'import-json') {
      var raw = await showTextInputModal({
        title: '📥 استعادة النسخة الاحتياطية (JSON)',
        hint: 'الصق نص النسخة الاحتياطية JSON هنا لاستعادة إعداداتك وقفل اللاعبين.',
        placeholder: '{"app":"O7FC", ...}',
        multiline: true,
        okLabel: 'استعادة ✓'
      });
      if (raw && raw.trim()) {
        try {
          Store.importConfigJson(raw.trim());
          Store.setNotice('ok', '📥 تمت استعادة الإعدادات والقفل بنجاح ✓');
          renderModal();
        } catch (e) { Store.setNotice('err', 'نص JSON غير صالح.'); renderBody(); }
      }
      return;
    }
    if (act === 'save-remote-sel') {
      var sEl = document.getElementById('o7-remote-sel-url');
      var sVal = sEl ? sEl.value.trim() : '';
      if (Native && typeof Native.setRemoteSelectorsUrl === 'function') {
        try { Native.setRemoteSelectorsUrl(sVal); } catch (e) {}
      }
      Store.setNotice('ok', '✓ تم حفظ رابط Selectors (سيُفعّل عند إعادة فتح التطبيق).');
      renderBody();
      return;
    }
    if (act === 'hard-reset') {
      if (Native && typeof Native.hardResetWebView === 'function') { try { Native.hardResetWebView(); } catch (e) {} }
      return;
    }
    if (act === 'filter-fodder-ovr') {
      var ovr = String(btn.getAttribute('data-ovr') || '');
      var targetQ = (ovr === '88') ? '88+' : ovr;
      rt.lockSearchQuery = (rt.lockSearchQuery === targetQ) ? '' : targetQ;
      var sBox = document.getElementById('o7-lock-search');
      if (sBox) sBox.value = rt.lockSearchQuery;
      renderBody();
      return;
    }
    if (act === 'set-theme') {
      cfg.theme = btn.getAttribute('data-theme') || 'emerald';
      Store.saveState();
      applyThemeToShell();
      renderModal();
      refreshInPageDecorators();
      showToast('ok', '🎨 تم تفعيل ثيم ' + cfg.theme.toUpperCase() + ' ✓');
      return;
    }
    if (act === 'open-wizard') {
      showOnboardingWizard();
      return;
    }
    if (act === 'clear-log') {
      cfg.activityLog = [];
      Store.saveState();
      renderBody();
      return;
    }
  }

  function handleSheetChange(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var key = el.getAttribute('data-bind');
    if (!key) return;
    var cfg = Store.cfg;
    var rt = Store.runtime;

    if (key === 'selectedSetId') {
      rt.selectedSetId = el.value;
      var s = rt.sbcSets.find(function (x) { return String(x.id) === String(el.value); });
      if (s) Api.loadChallengesForSet(s).then(function () { renderBody(); });
      return;
    }
    if (key === 'selectedChallengeId') {
      rt.selectedChallengeId = el.value;
      return;
    }

    if (el.type === 'checkbox') {
      cfg[key] = el.checked;
    } else if (el.type === 'number') {
      cfg[key] = Math.max(0, parseInt(el.value, 10) || 0);
    } else {
      cfg[key] = el.value;
    }
    Store.saveState();

    if (key === 'ladderSourceSetId' || key === 'ladderTargetSetId') {
      var lSet = (rt.sbcSets || []).find(function (x) { return String(x.id) === String(el.value); });
      if (lSet) {
        Api.loadChallengesForSet(lSet).then(function (chs) {
          if (chs && chs.length) {
            if (key === 'ladderSourceSetId') cfg.ladderSourceChallengeId = String(chs[0].id);
            else cfg.ladderTargetChallengeId = String(chs[0].id);
            Store.saveState();
          }
          renderBody();
        });
      } else {
        renderBody();
      }
      return;
    }

    if (key === 'galleryGoal') {
      rt.galleryOverview = S.computeGalleryOverview(rt.gallerySets || [], rt.galleryCards || [], cfg.galleryPrevSetScores || {}, cfg.galleryGoal);
      renderBody();
      return;
    }

    if (key === 'blockEventCards' || key === 'autoSubmit' || key === 'hourlySubmitLimit' || key === 'dailySubmitLimit') {
      renderModal();
      refreshInPageDecorators();
    } else if (key === 'inPageOverlays' || key === 'homeWidgetMode') {
      if (key === 'homeWidgetMode') { cfg.homeWidgetCollapsed = false; Store.saveState(); }
      refreshInPageDecorators();
    }
  }

  /* Partial-Update Input Handler — NEVER calls renderBody() so mobile keyboard NEVER closes! */
  function handleSheetInput(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var live = el.getAttribute('data-live');
    if (live === 'lock-search') {
      Store.runtime.lockSearchQuery = el.value || '';
      renderLockListOnly();
    } else if (live === 'tax-calc') {
      updateTaxOutput();
    } else if (live === 'buy-vs-craft') {
      updateBuyVsCraftOutput();
    }
  }

  /* =========================================================
   * SPA-SAFE ANDROID BACK HANDLER (Zero WebView Reload!)
   * ========================================================= */
  function handleBack() {
    var prevOverlay = document.querySelector('.o7-preview-overlay');
    if (prevOverlay) {
      var cancelBtn = prevOverlay.querySelector('#o7-prev-cancel, #o7-pick-cancel, #o7-fix-cancel, #o7-recap-close');
      if (cancelBtn) cancelBtn.click();
      else prevOverlay.remove();
      return 'handled';
    }
    if (Store.runtime.modalOpen) {
      closeModal();
      return 'handled';
    }
    var eaDlgCancel = document.querySelector('.ea-dialog-view .btn-standard:not(.call-to-action), .ut-dialog-view .btn-standard:not(.call-to-action)');
    if (eaDlgCancel && Api.isButtonClickable(eaDlgCancel) && !eaDlgCancel.disabled) {
      Api.triggerEaTap(eaDlgCancel);
      return 'handled';
    }
    var backBtns = document.querySelectorAll('.ut-navigation-bar-view .ut-navigation-button-control, button.ut-navigation-button-control');
    for (var i = backBtns.length - 1; i >= 0; i--) {
      var b = backBtns[i];
      if (b && Api.isButtonClickable(b) && !b.classList.contains('hidden')) {
        Api.triggerEaTap(b);
        return 'handled';
      }
    }
    try {
      if (typeof window.getAppMain === 'function') {
        var rootVc = window.getAppMain().getRootViewController();
        var visited = new Set();
        var popped = false;
        function findAndPop(node, depth) {
          if (!node || typeof node !== 'object' || depth > 6 || visited.has(node) || popped) return;
          visited.add(node);
          var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
          if (/NavigationController/i.test(cname)) {
            var stack = node._viewControllers || node.viewControllers || [];
            if (Array.isArray(stack) && stack.length > 1 && typeof node.popViewController === 'function') {
              node.popViewController();
              popped = true;
              return;
            }
          }
          var nexts = [];
          try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
          try { if (typeof node.getCurrentController === 'function') nexts.push(node.getCurrentController()); } catch (e) {}
          nexts.push(node._navigationController, node._currentController);
          for (var j = 0; j < nexts.length; j++) findAndPop(nexts[j], depth + 1);
        }
        findAndPop(rootVc, 0);
        if (popped) return 'handled';
      }
    } catch (e) {}
    return 'root';
  }

  root.O7FCUi = {
    openModal: openModal,
    closeModal: closeModal,
    renderModal: renderModal,
    renderBody: renderBody,
    updateRunnerUI: updateRunnerUI,
    onStateChange: onStateChange,
    showToast: showToast,
    refreshInPageDecorators: refreshInPageDecorators
  };

  root.O7FC = {
    version: Store.VERSION,
    open: openModal,
    close: closeModal,
    isOpen: function () { return Store.runtime.modalOpen; },
    handleBack: handleBack,
    control: Runner.control
  };

  function boot() {
    if (!document.body) { setTimeout(boot, 250); return; }
    injectShell();
    applyThemeToShell();
    refreshInPageDecorators();

    // Scoped MutationObserver ONLY on #o7fc-sheet (NEVER mutates EA's native page!)
    var sheetEl = document.getElementById('o7fc-sheet');
    if (typeof MutationObserver !== 'undefined' && sheetEl) {
      var langObserver = new MutationObserver(function () {
        if (Store.cfg.lang === 'en') applyDomLocalization(sheetEl);
      });
      langObserver.observe(sheetEl, { childList: true, subtree: true });
    }

    setInterval(function () {
      Api.syncCoins();
      updateRunnerUI();
      refreshInPageDecorators();
      if (Store.cfg.showClubPrices && Api.hasEAServices()) {
        Api.scanClubCardsForPrices();
      }
    }, 1500);
  }
  boot();
})(typeof window !== 'undefined' ? window : globalThis);
