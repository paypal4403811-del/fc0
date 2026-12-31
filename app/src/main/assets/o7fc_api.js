/* O7FC v8.0.0 PRO EA Runtime Bridge: Live UTHomeHubViewController Hook, Multi-Theme/Onboarding State, getSBCValidationSkip & Virtual Challenge Resolver */
(function (root) {
  'use strict';

  if (root.__O7FC_API_V5__) return;
  root.__O7FC_API_V5__ = true;

  var VERSION = '8.0.0';
  var S = root.O7FCSolver;
  var Native = root.O7FCNative || null;

  var STATE_KEY_V5 = 'o7fc_v5_state';
  var STATE_KEY_V3 = 'o7fc_v3_state';
  var PRICE_CACHE_KEY = 'o7fc_v5_price_cache';
  var WATCHLIST_KEY = 'o7fc_v5_watchlist';
  var HOME_FEED_KEY = 'o7fc_v7_home_feed';

  var defaultConfig = {
    schemaVersion: 6,
    maxRuns: 10,
    minRating: 45,
    maxRating: 84,
    blockEventCards: true,
    allowRequiredTotwOnly: false,
    allowConmebolFodder: false,
    allowTradeable: false,
    maxTradeablePrice: 1500,
    protectActiveSquad: true,
    preferDuplicates: true,
    pullPriority: 'storage_first',
    autoSubmit: true,
    previewBeforeSubmit: false,
    costGuardThreshold: 28000,
    autoOpenPacks: true,
    packSnapshotGuard: true,
    autoOpenPlayerPicks: true,
    playerPickMode: 'highest_price',
    pickPreviewBeforeSelect: true,
    pickStopOnUnverifiedPrice: true,
    pickHardDecisionGuard: true,
    pickManualThresholdCoins: 25000,
    pickVerifyPasses: 2,
    autoDupesToStorage: true,
    tradeableDupeListThreshold: 1500,
    dupeStopRating: 85,
    stopOnPullRating: 87,
    stopOnPromoPull: true,
    stopOnPullCoins: 30000,
    continuousGrind: true,
    autoSendNewToClub: true,
    wishlistNames: [],
    galleryGoal: 'level_5',
    galleryLastSyncTs: 0,
    galleryPrevSetScores: {},
    ladderSourceSetId: '',
    ladderSourceChallengeId: '',
    ladderSourceMaxRating: 82,
    ladderSourceRunsPerCycle: 3,
    ladderTargetSetId: '',
    ladderTargetChallengeId: '',
    ladderTargetMaxRating: 85,
    ladderMinTargetOvr: 84,
    ladderMinTargetCount: 5,
    ladderMaxRounds: 3,
    showClubPrices: true,
    safePriceMode: 'tap',
    activePreset: 'grind_81_82',
    cooldownEvery: 8,
    cooldownSeconds: 75,
    lang: 'ar',
    pointsMode: 'balanced',
    inPageOverlays: true,
    homeWidgetMode: 'auto',
    homeWidgetCollapsed: false,
    sbcCardExpanded: false,
    sbcCardMinimized: false,
    theme: 'emerald',
    onboardingDone: false,
    delayMinMs: 1600,
    delayMaxMs: 3100,
    hourlySubmitLimit: 90,
    dailySubmitLimit: 300,
    submitTimestamps: [],
    lastSbcTemplates: {},
    userSbcTemplates: [],
    gallerySeenHistory: {},
    remotePricesUrl: '',
    lockedIds: [],
    gradedSets: {},
    pullLog: [],
    activityLog: []
  };

  var PRESETS = {
    grind_81_82: { label: 'تدوير 81–82', maxRating: 82, maxRuns: 10, pullPriority: 'storage_first', autoOpenPacks: true },
    mid_83_84:   { label: 'تحديات 83–84', maxRating: 84, maxRuns: 5,  pullPriority: 'storage_first', autoOpenPacks: true },
    high_85_86:  { label: 'فودر 85–86',   maxRating: 86, maxRuns: 3,  pullPriority: 'lowest_rating', autoOpenPacks: false },
    custom:      { label: 'مخصص',         maxRating: 83, maxRuns: 3,  pullPriority: 'storage_first', autoOpenPacks: false }
  };

  function readStorageRaw(key) {
    try {
      if (Native && typeof Native.loadConfig === 'function') {
        var n = Native.loadConfig(key);
        if (n) return n;
      }
      return localStorage.getItem(key) || '';
    } catch (e) {
      return '';
    }
  }

  function writeStorageRaw(key, val) {
    try {
      if (Native && typeof Native.saveConfig === 'function') {
        Native.saveConfig(key, val);
      }
      localStorage.setItem(key, val);
    } catch (e) {}
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function loadAndMigrateState() {
    var rawV5 = readStorageRaw(STATE_KEY_V5);
    if (rawV5) {
      try {
        var parsedV5 = JSON.parse(rawV5);
        var merged = Object.assign({}, defaultConfig, parsedV5);
        if ((parseInt(parsedV5.schemaVersion, 10) || 0) < 6) {
          merged.autoSubmit = true;
          merged.previewBeforeSubmit = false;
          merged.schemaVersion = 6;
          writeStorageRaw(STATE_KEY_V5, JSON.stringify(merged));
        } else {
          merged.schemaVersion = 6;
        }
        return merged;
      } catch (e) {}
    }

    var migrated = Object.assign({}, defaultConfig);
    var rawV3 = readStorageRaw(STATE_KEY_V3);
    if (rawV3) {
      try {
        var old = JSON.parse(rawV3);
        if (Array.isArray(old.lockedIds)) migrated.lockedIds = old.lockedIds.slice();
        if (old.gradedSets && typeof old.gradedSets === 'object') migrated.gradedSets = Object.assign({}, old.gradedSets);
        if (Array.isArray(old.pullLog)) migrated.pullLog = old.pullLog.slice(0, 40);
        if (typeof old.maxRating === 'number') migrated.maxRating = old.maxRating;
        if (typeof old.maxRuns === 'number') migrated.maxRuns = old.maxRuns;
        if (typeof old.allowTradeable === 'boolean') migrated.allowTradeable = old.allowTradeable;
        if (typeof old.allowSpecialCards === 'boolean') migrated.blockEventCards = !old.allowSpecialCards;
        if (typeof old.previewBeforeSubmit === 'boolean') migrated.previewBeforeSubmit = old.previewBeforeSubmit;
        if (typeof old.autoOpenPacks === 'boolean') migrated.autoOpenPacks = old.autoOpenPacks;
        if (typeof old.autoDupesToStorage === 'boolean') migrated.autoDupesToStorage = old.autoDupesToStorage;
        writeStorageRaw(STATE_KEY_V5, JSON.stringify(migrated));
      } catch (e) {}
    }
    return migrated;
  }

  var cfg = loadAndMigrateState();
  var priceCache = loadJson(PRICE_CACHE_KEY, {});
  var defaultWatchlist = [
    { id: 'fodder_83', label: 'فودر ريت 83 (Gold Rare)', rating: 83, lastBin: null, prevBin: null, targetBin: 1000 },
    { id: 'fodder_84', label: 'فودر ريت 84 (Gold Rare)', rating: 84, lastBin: null, prevBin: null, targetBin: 1600 },
    { id: 'fodder_85', label: 'فودر ريت 85 (Gold Rare)', rating: 85, lastBin: null, prevBin: null, targetBin: 3500 },
    { id: 'fodder_86', label: 'فودر ريت 86 (Gold Rare)', rating: 86, lastBin: null, prevBin: null, targetBin: 6200 },
    { id: 'fodder_87', label: 'فودر ريت 87 (Gold Rare)', rating: 87, lastBin: null, prevBin: null, targetBin: 9500 }
  ];
  var watchlist = loadJson(WATCHLIST_KEY, defaultWatchlist);

  function saveState() {
    writeStorageRaw(STATE_KEY_V5, JSON.stringify(cfg));
  }

  function saveWatchlist() {
    saveJson(WATCHLIST_KEY, watchlist);
    if (Native && typeof Native.savePriceAlerts === 'function') {
      try {
        var compact = watchlist.map(function (w) {
          return { id: w.id, rating: w.rating, targetBin: parseInt(w.targetBin, 10) || 0 };
        });
        Native.savePriceAlerts(JSON.stringify(compact));
      } catch (e) {}
    }
  }

  var runtime = {
    activeTab: 'sbc',
    sbcSubTab: 'run',
    modalOpen: false,
    running: false,
    paused: false,
    stopRequested: false,
    completed: 0,
    target: cfg.maxRuns,
    currentStep: cfg.lang === 'en' ? 'Ready' : 'جاهز',
    lastNotice: null,
    softbanUntil: 0,
    consecutiveErrors: 0,
    submitTimestamps: [],
    sbcSets: [],
    selectedSetId: '',
    selectedChallengeId: '',
    hookedController: null,
    hookedChallenge: null,
    hookedSet: null,
    homeController: null,
    homeRootEl: null,
    clubItems: [],
    unassignedItems: [],
    storageItems: [],
    activeSquadIds: [],
    cacheLastFetchTs: 0,
    runsSinceCacheSync: 0,
    gallerySets: [],
    gallerySummary: { setsCount: 0, readyCount: 0, estTokens: 0, firstOwnerCount: 0, haveCount: 0, hadCount: 0 },
    galleryOverview: null,
    gallerySubTab: 'overview',
    activeEvoIds: [],
    galleryCards: [],
    galleryFilter: 'all',
    lastSessionRecap: null,
    remotePrices: {},
    remotePricesUpdatedAt: 0,
    homeFeed: loadJson(HOME_FEED_KEY, { newToday: [], endingSoon: [], dailySbcs: [], updatedAt: 0 }),
    homeFeedLoading: false,
    homeFeedLastErrTs: 0,
    homeFeedLastErr: '',
    homeDebug: null,
    lockSearchQuery: '',
    coins: 0,
    busyLock: false,
    busySince: 0,
    diagLog: []
  };

  function logDiag(msg) {
    runtime.diagLog.unshift('[' + new Date().toLocaleTimeString(cfg.lang === 'en' ? 'en-US' : 'ar-EG') + '] ' + trText(msg));
    if (runtime.diagLog.length > 35) runtime.diagLog.pop();
  }

  function addActivity(entry) {
    cfg.activityLog = Array.isArray(cfg.activityLog) ? cfg.activityLog : [];
    var nowTime = new Date().toLocaleTimeString(cfg.lang === 'en' ? 'en-US' : 'ar-EG');
    cfg.activityLog.unshift(Object.assign({
      ts: nowTime,
      time: nowTime,
      date: new Date().toLocaleDateString(cfg.lang === 'en' ? 'en-US' : 'ar-EG')
    }, entry));
    if (cfg.activityLog.length > 50) cfg.activityLog.length = 50;
    saveState();
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function randBetween(min, max) {
    return Math.floor(min + Math.random() * Math.max(0, max - min));
  }

  /* Walk own properties + prototype chain (fixes ES6 class methods returning [] with Object.keys) */
  function getAllMethods(obj) {
    var out = [];
    var seen = {};
    var cur = obj;
    var depth = 0;
    while (cur && cur !== Object.prototype && depth < 5) {
      depth++;
      var names = [];
      try { names = Object.getOwnPropertyNames(cur); } catch (e) {}
      for (var i = 0; i < names.length; i++) {
        var k = names[i];
        if (k === 'constructor' || seen[k]) continue;
        seen[k] = true;
        try {
          if (typeof obj[k] === 'function') out.push(k);
        } catch (e) {}
      }
      try { cur = Object.getPrototypeOf(cur); } catch (e) { break; }
    }
    return out;
  }

  /* Proper Visibility Check (Works for position: fixed dialogs & sticky bars where offsetParent is null!) */
  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    try {
      var st = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') === 0)) {
        return false;
      }
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (rect && (rect.width <= 1 || rect.height <= 1)) return false;
      return true;
    } catch (e) {
      return Boolean(el.offsetParent !== null);
    }
  }

  function isButtonClickable(el) {
    if (!el || !isElementVisible(el)) return false;
    if (el.disabled === true) return false;
    if (el.classList && (el.classList.contains('disabled') || el.classList.contains('hidden'))) return false;
    var ariaDis = el.getAttribute ? el.getAttribute('aria-disabled') : null;
    if (ariaDis === 'true') return false;
    return true;
  }

  /* Real Mobile Touch + Pointer + Click Tap (Triggers EA UTTapRecognizer on Android WebView!) */
  function triggerEaTap(el) {
    if (!el) return false;
    try {
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 10, top: 10, width: 20, height: 20 };
      var cx = Math.round(rect.left + rect.width / 2);
      var cy = Math.round(rect.top + rect.height / 2);

      try {
        if (typeof window.PointerEvent === 'function') {
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, pointerType: 'touch', isPrimary: true }));
        }
      } catch (e) {}

      try {
        if (typeof window.Touch === 'function' && typeof window.TouchEvent === 'function') {
          var t = new Touch({ identifier: Date.now() % 10000, target: el, clientX: cx, clientY: cy, pageX: cx, pageY: cy, screenX: cx, screenY: cy, radiusX: 5, radiusY: 5, force: 1 });
          el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
          el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] }));
        }
      } catch (e) {}

      try {
        if (typeof window.PointerEvent === 'function') {
          el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, pointerType: 'touch', isPrimary: true }));
        }
      } catch (e) {}

      try {
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
      } catch (e) {
        if (typeof el.click === 'function') el.click();
      }
      return true;
    } catch (e) {
      try { if (typeof el.click === 'function') el.click(); return true; } catch (e2) { return false; }
    }
  }

  function trText(text) {
    var value = String(text == null ? '' : text);
    if (cfg.lang !== 'en') return value;

    var map = [
      ['جاهز', 'Ready'],
      ['تم تحديث النادي', 'Club updated'],
      ['النادي', 'Club'],
      ['التشكيلة النشطة', 'Active squad'],
      ['المخزن', 'Storage'],
      ['مخزن', 'Storage'],
      ['تم الإيقاف الفوري', 'Stopped immediately'],
      ['تم الإيقاف', 'Stopped'],
      ['جاري التحديد', 'Selecting'],
      ['جاري التشغيل', 'Running'],
      ['قراءة شروط التحدي', 'Reading SBC requirements'],
      ['قراءة النادي', 'Reading club'],
      ['حفظ التشكيلة', 'Saving squad'],
      ['إرسال التحدي', 'Submitting challenge'],
      ['استراحة أمان', 'Safety cooldown'],
      ['استراحة تلقائية', 'Automatic cooldown'],
      ['درع الأمان', 'Safety shield'],
      ['تم إرسال', 'Submitted'],
      ['بننجاح', 'successfully'],
      ['نجاح', 'Success'],
      ['تمت تعبئة', 'Filled'],
      ['للمعاينة', 'for preview'],
      ['بدون إرسال', 'without submitting'],
      ['تم حفظ', 'Saved'],
      ['تم تحديد', 'Selected'],
      ['لاعب', 'player'],
      ['لاعبين', 'players'],
      ['نقطة', 'points'],
      ['كوين', 'coins'],
      ['الأسعار المؤكدة', 'Verified prices'],
      ['منقرض', 'Extinct'],
      ['غير مؤكد', 'Unverified'],
      ['مطلوب', 'Required'],
      ['المتاحة', 'available'],
      ['تعذر', 'Unable'],
      ['تعذر تقييم', 'Unable to evaluate'],
      ['تقييم الفريق', 'Squad rating'],
      ['كروت نادرة', 'Rare cards'],
      ['ذهبي', 'Gold'],
      ['فضي', 'Silver'],
      ['برونزي', 'Bronze'],
      ['نفس الدوري', 'Same league'],
      ['نفس الجنسية', 'Same nation'],
      ['نفس النادي', 'Same club'],
      ['دوريات مختلفة', 'Distinct leagues'],
      ['جنسيات مختلفة', 'Distinct nations'],
      ['أندية مختلفة', 'Distinct clubs'],
      ['التناغم', 'Chemistry'],
      ['المالك الأول', 'First owner'],
      ['فريق الأسبوع', 'Team of the Week'],
      ['حارس الهدر', 'Cost guard'],
      ['لا توجد خيارات', 'No options available'],
      ['لازم', 'Required'],
      ['معلّق', 'pending'],
      ['مفتوح', 'open'],
      ['افتح', 'Open'],
      ['دوس', 'tap'],
      ['الحد الساعي', 'Hourly limit'],
      ['الحد الآمن', 'Safety limit'],
      ['تحدي', 'challenge'],
      ['تحديات', 'challenges'],
      ['المجموعة', 'Set'],
      ['القالب', 'Template'],
      ['غير موجود', 'not found'],
      ['تم مسح', 'Cleared'],
      ['تم حفظ القالب', 'Template saved'],
      ['تم نسخ', 'Copied'],
      ['الحافظة', 'clipboard'],
      ['نسخة احتياطية', 'backup'],
      ['استعادة الإعدادات', 'Settings restored'],
      ['نص JSON غير صالح', 'Invalid JSON text'],
      ['رابط', 'URL'],
      ['ملخص السوق', 'Market digest'],
      ['الإشعارات', 'notifications'],
      ['تنبيه', 'Alert'],
      ['تم تسجيل', 'Registered'],
      ['تم قفل', 'Locked'],
      ['تم فك القفل', 'Unlocked'],
      ['جميع اللاعبين', 'all players'],
      ['كارت', 'card'],
      ['التجاربة', ''],
      ['مفيش', 'No'],
      ['لسه', 'EA is not ready'],
      ['خدمات EA مش متحملة', 'EA services are not loaded'],
      ['لسه خدمات EA مش متحملة', 'EA services are not loaded'],
      ['ادخل على أي تحدي', 'Open any SBC challenge'],
      ['أو دوس', 'or tap'],
      ['الكل', 'All'],
      ['معاك الآن', 'Have'],
      ['كان معاك', 'You had him'],
      ['السوق', 'Prices'],
      ['النادي', 'Club'],
      ['الإعدادات', 'Settings'],
      ['تشغيل', 'Run'],
      ['القواعد', 'Rules'],
      ['الدورة و Pick', 'Loop & Pick'],
      ['جديد اليوم', 'New today'],
      ['ينتهي قريباً', 'Ending soon'],
      ['تحديات يومية', 'Daily SBCs'],
      ['مقروءة', 'read'],
      ['من النادي', 'from the club'],
      ['تحديث النادي', 'Refresh club'],
      ['تعذر تحديث النادي', 'Unable to refresh the club'],
      ['أضف رابط', 'Add a URL'],
      ['للأسعار', 'for prices'],
      ['أولاً', 'first'],
      ['جاري تحديث', 'Refreshing'],
      ['كاش الأسعار', 'price cache'],
      ['الخارجي', 'external'],
      ['وصلت', 'Reached'],
      ['الحد الآمن', 'Safety limit'],
      ['استنى', 'Wait'],
      ['شوية', 'a moment'],
      ['التطبيق', 'the app'],
      ['واضغ', '']
    ];

    for (var i = 0; i < map.length; i++) {
      value = value.split(map[i][0]).join(map[i][1]);
    }

    value = value
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06f0-\u06f9]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); });

    if (/[\u0600-\u06ff]/.test(value)) {
      value = value.replace(/[\u0600-\u06ff]+(?:\s[\u0600-\u06ff]+)*[\u0600-\u06ff]*\s*/g, '');
      value = value.replace(/\s{2,}/g, ' ').trim();
    }
    return value;
  }

  function setNotice(type, text) {
    var localized = trText(text);
    runtime.lastNotice = { type: type, text: localized, ts: Date.now() };
    logDiag(localized);
    if (root.O7FCUi && typeof root.O7FCUi.showToast === 'function' && !runtime.modalOpen) {
      root.O7FCUi.showToast(type, localized);
    }
    if (root.O7FCUi && typeof root.O7FCUi.onStateChange === 'function') {
      root.O7FCUi.onStateChange();
    }
  }

  function openExternalUrl(url) {
    if (Native && typeof Native.openExternalUrl === 'function') {
      try { Native.openExternalUrl(url); return; } catch (e) {}
    }
    try { window.open(url, '_blank'); } catch (e) {}
  }

  function getSelectors() {
    return root.__O7FC_DEFAULT_SELECTORS__ || {};
  }

  function hasEAServices() {
    return typeof window.services === 'object' && window.services !== null &&
      Boolean(window.services.SBC) && Boolean(window.services.Club);
  }

  function observeToPromise(obs, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          reject(new Error('انتهت مهلة الرد من سيرفر EA'));
        }
      }, timeoutMs || 15000);

      if (!obs) {
        clearTimeout(timer);
        reject(new Error('خدمة EA غير متاحة حالياً'));
        return;
      }
      if (typeof obs.then === 'function') {
        obs.then(function (res) {
          if (!done) { done = true; clearTimeout(timer); resolve(res); }
        }, function (err) {
          if (!done) { done = true; clearTimeout(timer); reject(err); }
        });
        return;
      }
      if (typeof obs.observe === 'function') {
        try {
          obs.observe(window, function (sender, data) {
            if (!done) {
              done = true;
              clearTimeout(timer);
              try { if (obs.unobserve) obs.unobserve(window); } catch (e) {}
              if (data && data.success === false) reject(data);
              else resolve(data);
            }
          });
        } catch (e) {
          if (!done) { done = true; clearTimeout(timer); reject(e); }
        }
        return;
      }
      clearTimeout(timer);
      resolve(obs);
    });
  }

  function extractItemsArray(resp) {
    if (!resp) return [];
    if (Array.isArray(resp)) return resp;
    if (resp.response && Array.isArray(resp.response.items)) return resp.response.items;
    if (resp.response && resp.response.data && Array.isArray(resp.response.data.items)) return resp.response.data.items;
    if (resp.data && Array.isArray(resp.data.items)) return resp.data.items;
    if (Array.isArray(resp.items)) return resp.items;
    if (resp.data && resp.data.itemData && Array.isArray(resp.data.itemData)) return resp.data.itemData;
    return [];
  }

  function getSafetyErrorCode(err) {
    if (!err) return 0;
    var code = Number(err.status || err.errorCode || err.code || 0);
    if (code === 429 || code === 458 || code === 512 || code === 521 || code === 461 || code === 401) return code;
    var msg = String(err.message || '');
    if (/\b429\b/.test(msg)) return 429;
    if (/\b458\b|captcha/i.test(msg)) return 458;
    if (/\b512\b/.test(msg)) return 512;
    if (/\b521\b/.test(msg)) return 521;
    if (/\b461\b|permission/i.test(msg)) return 461;
    if (/\b401\b/.test(msg)) return 401;
    return 0;
  }

  function triggerSafetyShield(code, reason) {
    if (code === 461) {
      invalidateClubCache();
      logDiag('HTTP 461 (تعارض عنصر): ' + reason + ' — تم تحديث الكاش بدون تفعيل Softban.');
      setNotice('warn', '⚠️ تعارض عنصر (HTTP 461) — تم تحديث كاش النادي تلقائياً وتخطي العنصر.');
      return;
    }

    var pauseSeconds = (code === 458 || code === 401) ? 0 : (code === 429 ? 720 : 300);
    if (code === 458 || code === 401) {
      runtime.stopRequested = true;
      runtime.running = false;
      runtime.paused = false;
      runtime.currentStep = code === 458 ? 'توقف فوري — Captcha (458)' : 'توقف فوري — انتهت جلسة EA (401)';
      if (Native && typeof Native.setOledSaver === 'function') {
        try { Native.setOledSaver(false); } catch (e) {}
      }
    } else {
      runtime.softbanUntil = Date.now() + pauseSeconds * 1000;
      runtime.paused = true;
      runtime.currentStep = 'درع الأمان (HTTP ' + code + ') · استراحة تلقائية';
    }
    var fullReason = 'HTTP ' + code + ': ' + reason;
    var extraHint = (code === 512 || code === 521) ? ' · نصيحة: حدود Softban مستقلة بين Web App وCompanion وConsole.' : '';
    setNotice('err', '🛡️ درع الأمان (' + fullReason + ') — تم إيقاف التشغيل لحماية الحساب.' + extraHint);
    addActivity({ type: 'safety', title: 'درع الأمان (' + code + ')', detail: reason });
    if (Native && typeof Native.notifySafetyShield === 'function') {
      try { Native.notifySafetyShield(String(code), reason); } catch (e) {}
    }
    if (root.O7FCUi && typeof root.O7FCUi.updateRunnerUI === 'function') {
      root.O7FCUi.updateRunnerUI();
    }
  }

  function pruneSubmitTimestamps() {
    var now = Date.now();
    var dayAgo = now - 86400000;
    var list = Array.isArray(cfg.submitTimestamps) ? cfg.submitTimestamps : [];
    var pruned = list.filter(function (t) { return typeof t === 'number' && t >= dayAgo; });
    cfg.submitTimestamps = pruned;
    runtime.submitTimestamps = pruned;
    return pruned;
  }

  function getSoftbanStats() {
    var now = Date.now();
    var hourAgo = now - 3600000;
    var list = pruneSubmitTimestamps();
    var hourUsed = 0;
    var oldestHourTs = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i] >= hourAgo) {
        hourUsed++;
        if (!oldestHourTs || list[i] < oldestHourTs) oldestHourTs = list[i];
      }
    }
    var dayUsed = list.length;
    var hourLimit = Math.max(10, parseInt(cfg.hourlySubmitLimit, 10) || 90);
    var dayLimit = Math.max(50, parseInt(cfg.dailySubmitLimit, 10) || 300);
    var hourResetMin = oldestHourTs ? Math.max(1, Math.ceil((oldestHourTs + 3600000 - now) / 60000)) : 0;
    return {
      hourUsed: hourUsed,
      hourLimit: hourLimit,
      hourLeft: Math.max(0, hourLimit - hourUsed),
      dayUsed: dayUsed,
      dayLimit: dayLimit,
      dayLeft: Math.max(0, dayLimit - dayUsed),
      hourResetMin: hourResetMin
    };
  }

  function recordSubmitAndCheckHourlyCap() {
    var list = pruneSubmitTimestamps();
    list.push(Date.now());
    cfg.submitTimestamps = list;
    runtime.submitTimestamps = list;
    saveState();
    var st = getSoftbanStats();
    return st.hourLeft <= 0 || st.dayLeft <= 0;
  }

  function isHourlyCapReached() {
    var st = getSoftbanStats();
    return st.hourLeft <= 0 || st.dayLeft <= 0;
  }

  function syncCoins() {
    try {
      if (window.services && window.services.User && typeof window.services.User.getUser === 'function') {
        var u = window.services.User.getUser();
        if (u && u.coins && typeof u.coins.amount === 'number') {
          runtime.coins = u.coins.amount;
          if (Native && typeof Native.updateCoinBalance === 'function') {
            Native.updateCoinBalance(String(runtime.coins), 'balanced');
          }
          return;
        }
      }
      var sels = (getSelectors().hud && getSelectors().hud.coins_selectors) || ['.view-navbar-currency-coins'];
      for (var i = 0; i < sels.length; i++) {
        var el = document.querySelector(sels[i]);
        if (el && el.textContent) {
          var digits = el.textContent.replace(/[^\d]/g, '');
          if (digits) {
            runtime.coins = parseInt(digits, 10) || 0;
            if (Native && typeof Native.updateCoinBalance === 'function') {
              Native.updateCoinBalance(String(runtime.coins), 'balanced');
            }
            return;
          }
        }
      }
    } catch (e) {}
  }

  function captureChallengeFromCtrl(ctrl, clsName) {
    try {
      var vm = ctrl._viewModel || ctrl.viewModel || ctrl._model || ctrl.model || null;
      var ch = ctrl._challenge || ctrl.challenge || ctrl._sbcChallenge || ctrl.sbcChallenge ||
               (vm && (vm.challenge || vm._challenge || vm.sbcChallenge)) || null;
      var setObj = ctrl._set || ctrl.set || ctrl._sbcSet || ctrl.sbcSet ||
                   (vm && (vm.set || vm._set || vm.sbcSet)) || null;
      if (ch && ch.id) {
        runtime.hookedController = ctrl;
        runtime.hookedChallenge = ch;
        runtime.hookedSet = setObj;
        logDiag('التقاط التحدي (' + clsName + '): ' + (ch.name || ('#' + ch.id)));
      }
    } catch (e) {}
  }

  var hookedClassesMap = {};
  function hookControllerClass(clsName) {
    if (hookedClassesMap[clsName]) return true;
    var ctor = window[clsName];
    var proto = ctor && ctor.prototype;
    if (!proto) return false;
    hookedClassesMap[clsName] = true;
    if (proto.__o7fcHookedV71) return true;
    proto.__o7fcHookedV71 = true;

    ['viewWillAppear', 'viewDidAppear'].forEach(function (hookName) {
      var orig = proto[hookName];
      proto[hookName] = function () {
        captureChallengeFromCtrl(this, clsName);
        return orig ? orig.apply(this, arguments) : undefined;
      };
    });

    var origDisappear = proto.viewWillDisappear;
    proto.viewWillDisappear = function () {
      if (runtime.hookedController === this && !runtime.running) {
        runtime.hookedController = null;
        runtime.hookedChallenge = null;
        runtime.hookedSet = null;
      }
      return origDisappear ? origDisappear.apply(this, arguments) : undefined;
    };
    return true;
  }

  function hookHomeHubController() {
    if (hookedClassesMap.UTHomeHubViewController) return true;
    var ctor = window.UTHomeHubViewController;
    var proto = ctor && ctor.prototype;
    if (!proto) return false;
    hookedClassesMap.UTHomeHubViewController = true;
    if (proto.__o7fcHomeHookedV8) return true;
    proto.__o7fcHomeHookedV8 = true;

    ['viewWillAppear', 'viewDidAppear'].forEach(function (m) {
      var orig = proto[m];
      proto[m] = function () {
        try {
          runtime.homeController = this;
          var v = (typeof this.getView === 'function' ? this.getView() : null) || this.view || this._view;
          if (v && typeof v.getRootElement === 'function') {
            runtime.homeRootEl = v.getRootElement();
          }
          if (root.O7FCUi && typeof root.O7FCUi.refreshInPageDecorators === 'function') {
            setTimeout(function () { root.O7FCUi.refreshInPageDecorators(); }, 120);
          }
        } catch (e) {}
        return orig ? orig.apply(this, arguments) : undefined;
      };
    });
    return true;
  }

  function installSbcControllerHook() {
    var names = [
      'UTSBCSquadOverviewViewController',
      'UTOneClickSBCWorkAreaViewController',
      'UTSBCChallengeViewController',
      'UTSBCStreamlinedChallengeViewController',
      'UTSBCSquadSplitViewController',
      'UTSBCChallengeDetailViewController',
      'UTSBCSetViewController',
      'UTSBCChallengesViewController',
      'UTSBCWorkAreaViewController',
      'UTSBCSquadViewController'
    ];
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var hookedCount = 0;
      for (var i = 0; i < names.length; i++) {
        if (hookControllerClass(names[i])) hookedCount++;
      }
      var homeOk = hookHomeHubController();
      if (hookedCount === names.length && homeOk) {
        logDiag('تم ربط جميع شاشات EA + HomeHub (v8.0)');
        clearInterval(timer);
      } else if (tries > 120) {
        if (hookedCount > 0 || homeOk) logDiag('تم ربط ' + hookedCount + ' شاشات EA + Home=' + homeOk);
        clearInterval(timer);
      }
    }, 1000);
  }
  installSbcControllerHook();

  async function fetchActiveSquadIds() {
    var ids = {};
    function collectFromSquad(sq) {
      if (!sq) return;
      var arrays = [];
      if (typeof sq.getFieldPlayers === 'function') arrays.push(sq.getFieldPlayers());
      if (typeof sq.getBenchPlayers === 'function') arrays.push(sq.getBenchPlayers());
      if (typeof sq.getReservePlayers === 'function') arrays.push(sq.getReservePlayers());
      if (Array.isArray(sq._players)) arrays.push(sq._players);
      if (Array.isArray(sq.players)) arrays.push(sq.players);
      for (var a = 0; a < arrays.length; a++) {
        var list = arrays[a] || [];
        for (var i = 0; i < list.length; i++) {
          var slot = list[i];
          var item = (slot && slot.item) ? slot.item : slot;
          if (!item) continue;
          var id = S.getItemId(item);
          var def = S.getDefId(item);
          if (id && id !== '-1' && id !== '0') ids[id] = true;
          if (def && def !== '-1' && def !== '0') ids[def] = true;
        }
      }
    }

    try {
      if (window.repositories && window.repositories.Squad) {
        var rSq = window.repositories.Squad;
        if (typeof rSq.getActiveSquad === 'function') collectFromSquad(rSq.getActiveSquad());
        if (rSq.activeSquad) collectFromSquad(rSq.activeSquad);
      }
      if (window.services && window.services.Squad && typeof window.services.Squad.getActiveSquad === 'function') {
        var res = await observeToPromise(window.services.Squad.getActiveSquad(), 8000);
        collectFromSquad(res && (res.response || res.data || res));
      }
    } catch (e) {}

    runtime.activeSquadIds = Object.keys(ids);
    if (runtime.activeSquadIds.length) {
      logDiag('تمت حماية التشكيلة النشطة والدكة (' + Math.floor(runtime.activeSquadIds.length / 2) + ' لاعب)');
    }
    return runtime.activeSquadIds;
  }

  function isItemInAnySbcOrActiveSquad(item) {
    try {
      if (window.services && window.services.SBC && typeof window.services.SBC.isItemInSquad === 'function') {
        return window.services.SBC.isItemInSquad(item) === true;
      }
    } catch (e) {}
    return false;
  }

  /* Live FC 27 Evolutions Protection via services.Academy / repositories.Academy */
  async function fetchActiveEvolutionIds() {
    var ids = {};
    try {
      if (window.repositories && window.repositories.Academy && typeof window.repositories.Academy.getSlots === 'function') {
        var repoSlots = window.repositories.Academy.getSlots() || [];
        for (var i = 0; i < repoSlots.length; i++) {
          var sl = repoSlots[i];
          var it = sl && (sl.playerItem || sl.item || sl._item);
          if (it) {
            if (S.getItemId(it)) ids[S.getItemId(it)] = true;
            if (S.getDefId(it)) ids[S.getDefId(it)] = true;
          }
        }
      }
    } catch (e) {}
    try {
      if (window.services && window.services.Academy && typeof window.services.Academy.requestSlotsByCategory === 'function' && typeof window.UTAcademySlotSearchCriteriaDTO === 'function') {
        var dto = new window.UTAcademySlotSearchCriteriaDTO();
        var res = await observeToPromise(window.services.Academy.requestSlotsByCategory(dto), 8000);
        var arr = (res && res.response && (res.response.slots || res.response.academySlots)) || [];
        for (var j = 0; j < arr.length; j++) {
          var sl2 = arr[j];
          var it2 = sl2 && (sl2.playerItem || sl2.item || sl2._item);
          if (it2) {
            if (S.getItemId(it2)) ids[S.getItemId(it2)] = true;
            if (S.getDefId(it2)) ids[S.getDefId(it2)] = true;
          }
        }
      }
    } catch (e) {}
    runtime.activeEvoIds = Object.keys(ids);
    return runtime.activeEvoIds;
  }

  /* Normalize Affiliated Men/Women Club IDs using EA's UTSquadChemCalculatorUtils when available */
  function attachNormalizedClubIds(items) {
    try {
      if (typeof window.UTSquadChemCalculatorUtils !== 'function') return;
      var util = new window.UTSquadChemCalculatorUtils();
      if (window.services && window.services.Chemistry) util.chemService = window.services.Chemistry;
      if (window.repositories && window.repositories.TeamConfig) util.teamConfigRepo = window.repositories.TeamConfig;
      if (typeof util.normalizeClubId !== 'function') return;
      for (var i = 0; i < (items || []).length; i++) {
        var it = items[i];
        if (!it) continue;
        var cid = S.getClubId(it);
        if (cid) {
          try { it.__normalizedClubId = util.normalizeClubId(cid) || cid; } catch (e2) {}
        }
      }
    } catch (e) {}
  }

  /* Hybrid Price Engine: Remote JSON Feed (via Kotlin) + EA Live Market Cache + In-App FUTBIN/FUT.GG Sheet */
  function hydrateRemotePricesFromNative() {
    if (!Native || typeof Native.getCachedRemotePrices !== 'function') return;
    try {
      var raw = Native.getCachedRemotePrices();
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.prices && typeof parsed.prices === 'object') {
        runtime.remotePrices = parsed.prices;
        runtime.remotePricesUpdatedAt = parsed.updatedAt || 0;
      }
      if (typeof Native.getRemotePricesUrl === 'function') {
        cfg.remotePricesUrl = Native.getRemotePricesUrl() || cfg.remotePricesUrl || '';
      }
    } catch (e) {}
  }
  hydrateRemotePricesFromNative();

  function onRemotePricesLoaded(jsonStr, ts) {
    try {
      var parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
      if (parsed && typeof parsed === 'object') {
        runtime.remotePrices = parsed;
        runtime.remotePricesUpdatedAt = Number(ts) || Date.now();
        var count = Object.keys(parsed).length;
        logDiag('تم تحديث أسعار Feed الخارجي: ' + count + ' لاعب');
        setNotice('ok', '💰 تم تحديث أسعار ' + count.toLocaleString() + ' كارت من المصدر الخارجي ✓');
        if (root.O7FCUi && typeof root.O7FCUi.refreshInPageDecorators === 'function') {
          root.O7FCUi.refreshInPageDecorators();
        }
      }
    } catch (e) {}
  }

  function getHybridCardPrice(item) {
    if (!item) return { price: 0, source: 'none', updatedAt: 0 };
    var defId = S.getDefId(item);
    var assetId = String(item.assetId || item._assetId || '').trim();
    var now = Date.now();

    var eaHit = defId ? priceCache['def_' + defId] : null;
    if (eaHit && eaHit.bin > 0 && (now - eaHit.ts) < 900000) {
      return { price: eaHit.bin, source: 'ea_live', updatedAt: eaHit.ts };
    }

    var rp = runtime.remotePrices || {};
    var remoteVal = (defId && rp[defId]) || (assetId && rp[assetId]) || 0;
    if (remoteVal > 0) {
      return { price: Number(remoteVal), source: 'remote', updatedAt: runtime.remotePricesUpdatedAt };
    }

    return { price: S.estimateItemCost(item), source: 'estimate', updatedAt: 0 };
  }

  function openInAppPriceViewer(itemOrName, provider) {
    var name = typeof itemOrName === 'string' ? itemOrName : S.getItemName(itemOrName);
    var defId = (typeof itemOrName === 'object' && itemOrName) ? S.getDefId(itemOrName) : '';
    var q = encodeURIComponent(name || '');
    var prov = (provider || 'futbin').toLowerCase();
    var url = prov === 'futgg'
      ? ('https://www.fut.gg/players/?search=' + q)
      : ('https://www.futbin.com/27/players?search=' + q);
    var title = (prov === 'futgg' ? 'FUT.GG · ' : 'FUTBIN · ') + (name || ('#' + defId));
    if (Native && typeof Native.openPriceSheet === 'function') {
      try { Native.openPriceSheet(url, title); return; } catch (e) {}
    }
    openExternalUrl(url);
  }

  /* "Same as last time" & User SBC Templates */
  function recordLastSbcTemplate(chObj, meta) {
    if (!chObj || !chObj.id) return;
    cfg.lastSbcTemplates = cfg.lastSbcTemplates || {};
    cfg.lastSbcTemplates[String(chObj.id)] = {
      challengeId: String(chObj.id),
      challengeName: chObj.name || ('#' + chObj.id),
      cardCount: meta.cardCount || 11,
      minUsedRating: meta.minUsedRating || cfg.minRating,
      maxUsedRating: meta.maxUsedRating || cfg.maxRating,
      pullPriority: meta.pullPriority || cfg.pullPriority,
      allowTradeable: Boolean(meta.allowTradeable),
      pointsMode: meta.pointsMode || cfg.pointsMode,
      ts: Date.now()
    };
    saveState();
  }

  function getLastSbcTemplate(chObj) {
    if (!chObj || !chObj.id || !cfg.lastSbcTemplates) return null;
    return cfg.lastSbcTemplates[String(chObj.id)] || null;
  }

  function saveUserTemplate(name, meta) {
    cfg.userSbcTemplates = Array.isArray(cfg.userSbcTemplates) ? cfg.userSbcTemplates : [];
    cfg.userSbcTemplates.unshift({
      id: 'tpl_' + Date.now(),
      name: String(name || ('قالب ' + (meta.minRating || 75) + '–' + (meta.maxRating || 84))).slice(0, 40),
      minRating: meta.minRating || cfg.minRating,
      maxRating: meta.maxRating || cfg.maxRating,
      pullPriority: meta.pullPriority || cfg.pullPriority,
      allowTradeable: Boolean(meta.allowTradeable),
      pointsMode: meta.pointsMode || cfg.pointsMode
    });
    if (cfg.userSbcTemplates.length > 15) cfg.userSbcTemplates.length = 15;
    saveState();
  }

  function deleteUserTemplate(tplId) {
    cfg.userSbcTemplates = (cfg.userSbcTemplates || []).filter(function (t) { return t.id !== tplId; });
    saveState();
  }

  function getCardImageUrl(item) {
    if (!item) return '';
    var aid = String(item.assetId || item._assetId || '').replace(/[^\d]/g, '');
    if (!aid || aid === '0') return '';
    return 'https://ratings-images-prod.ea.com/fc27/players/' + aid + '.png';
  }

  /* Record Club History for FUT Gallery "You had him" Tracking (Strictly Players Only!) */
  function recordSeenClubItems(items) {
    cfg.gallerySeenHistory = cfg.gallerySeenHistory || {};
    var changed = false;

    Object.keys(cfg.gallerySeenHistory).forEach(function (hk) {
      var h = cfg.gallerySeenHistory[hk];
      if (!h) { delete cfg.gallerySeenHistory[hk]; changed = true; return; }
      var badNm = /^(kit|kits|badge|badges|ball|balls|stadium|tifo|manager)\b/i.test(String(h.name || ''));
      var badPos = String(h.pos || '') === '-1' || String(h.pos || '') === '1-';
      var isOldLoan = Boolean(h.isLoan || h.loans > 0 || /\bloan\b|إعارة|اعاره/i.test(String(h.cardType || '') + ' ' + String(h.name || '')));
      if (badNm || badPos || isOldLoan) {
        delete cfg.gallerySeenHistory[hk];
        changed = true;
      }
    });

    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !S.isPlayerItem(it) || S.isLoan(it)) continue;
      var defId = S.getDefId(it);
      if (!defId) continue;
      var cleanPos = (S.getPositions(it)[0] || 'CM');
      if (!cfg.gallerySeenHistory[defId]) {
        cfg.gallerySeenHistory[defId] = {
          defId: defId,
          assetId: String(it.assetId || it._assetId || ''),
          name: S.getItemName(it),
          rating: S.getItemRating(it),
          pos: cleanPos,
          cardType: S.getCardTypeLabel(it),
          firstOwner: S.isFirstOwner(it),
          points: S.scoreItemForGallery(it),
          clubId: S.getClubId(it),
          leagueId: S.getLeagueId(it)
        };
        changed = true;
      } else {
        if (S.isFirstOwner(it) && !cfg.gallerySeenHistory[defId].firstOwner) {
          cfg.gallerySeenHistory[defId].firstOwner = true;
          changed = true;
        }
        if (/^-?\d+$/.test(String(cfg.gallerySeenHistory[defId].pos || ''))) {
          cfg.gallerySeenHistory[defId].pos = cleanPos;
          changed = true;
        }
      }
    }
    var keys = Object.keys(cfg.gallerySeenHistory);
    if (keys.length > 2500) {
      keys.slice(0, keys.length - 2500).forEach(function (k) { delete cfg.gallerySeenHistory[k]; });
      changed = true;
    }
    if (changed) saveState();
  }

  /* Live Home Screen Feed: New Today + Ending Soon (<24h) + Daily SBCs */
  function normalizeEpochSec(v) {
    var n = Number(v || 0);
    if (!isFinite(n) || n <= 0) return 0;
    return n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
  }

  function formatRemainingShort(remSec) {
    if (!remSec || remSec <= 0) return '';
    if (remSec >= 86400) {
      var d = Math.ceil(remSec / 86400);
      return d + (d === 1 ? ' day' : ' days');
    }
    var h = Math.floor(remSec / 3600);
    var m = Math.floor((remSec % 3600) / 60);
    return h + ' h ' + m + ' min';
  }

  function getSetsFromCacheOnly() {
    var out = [];
    if (Array.isArray(runtime.sbcSets) && runtime.sbcSets.length) return runtime.sbcSets;
    function toArr(src) {
      if (!src) return [];
      if (Array.isArray(src)) return src;
      if (typeof src.values === 'function') {
        try { return Array.from(src.values()); } catch (e) { return []; }
      }
      if (typeof src === 'object') return Object.keys(src).map(function (k) { return src[k]; });
      return [];
    }
    try {
      if (window.services && window.services.SBC) {
        if (typeof window.services.SBC.currentSetsData === 'function') {
          var cd = window.services.SBC.currentSetsData();
          out = toArr(cd && (cd.sets || cd));
        } else if (window.services.SBC.currentSetsData) {
          out = toArr(window.services.SBC.currentSetsData.sets || window.services.SBC.currentSetsData);
        }
        if (!out.length && window.services.SBC.repository && window.services.SBC.repository.sets) {
          out = toArr(window.services.SBC.repository.sets);
        }
      }
      if (!out.length && window.repositories && window.repositories.SBC && window.repositories.SBC.sets) {
        out = toArr(window.repositories.SBC.sets);
      }
    } catch (e) {}
    return out.filter(function (s) { return s && (s.name || s.id); });
  }

  function getActiveRouteInfo() {
    var info = {
      isHome: false,
      activeTabText: '',
      headerTitle: '',
      topController: '',
      blockedByOtherView: false
    };

    try {
      var titleEl = document.querySelector('.ut-navigation-bar-view .title');
      if (titleEl) info.headerTitle = (titleEl.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) {}

    try {
      var selTab = document.querySelector('.ut-tab-bar-item.selected, .ut-tab-bar button.selected');
      if (selTab) {
        info.activeTabText = (selTab.textContent || '').replace(/\s+/g, ' ').trim();
        if (selTab.classList.contains('icon-home') || /^(home|الرئيسية)$/i.test(info.activeTabText)) {
          info.isHome = true;
        }
      }
    } catch (e) {}

    // Inspect controller tree for active top controller
    try {
      if (typeof window.getAppMain === 'function') {
        var rootVc = window.getAppMain().getRootViewController();
        var visited = new Set();
        var topFound = '';
        function walkRoute(node, depth) {
          if (!node || typeof node !== 'object' || depth > 10 || visited.has(node)) return;
          visited.add(node);
          var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
          if (/HomeHub|SBCHub|SquadsHub|TransfersHub|StoreHub|ClubHub|SquadOverview|OneClickSBC|ClubSearch|TransferMarket|PlayerPick/i.test(cname)) {
            topFound = cname;
          }
          var nexts = [];
          try { if (typeof node.getPresentedViewController === 'function') nexts.push(node.getPresentedViewController()); } catch (e) {}
          try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
          nexts.push(node.selectedViewController, node._selectedViewController, node._navigationController, node._currentController);
          if (Array.isArray(node._viewControllers) && node._viewControllers.length) {
            nexts.push(node._viewControllers[node._viewControllers.length - 1]);
          } else if (Array.isArray(node.viewControllers) && node.viewControllers.length) {
            nexts.push(node.viewControllers[node.viewControllers.length - 1]);
          }
          for (var i = 0; i < nexts.length; i++) walkRoute(nexts[i], depth + 1);
        }
        walkRoute(rootVc, 0);
        info.topController = topFound;
        if (/HomeHub/i.test(topFound)) info.isHome = true;
        else if (topFound && !/HomeHub/i.test(topFound)) info.blockedByOtherView = true;
      }
    } catch (e) {}

    if (/^(home|الرئيسية)$/i.test(info.headerTitle)) {
      info.isHome = true;
      info.blockedByOtherView = false;
    }

    // Hard DOM exclusion: never show Home dashboard over SBC/Squads/Transfers/Store/Club/Dialogs
    var otherSels = [
      '.ut-sbc-hub-view',
      '.ut-sbc-set-tile-view',
      '.ut-squad-pitch-view',
      '.ut-one-click-sbc-work-area-view',
      '.ut-sbc-squad-overview-view',
      '.ut-transfer-hub-view',
      '.ut-market-search-filters-view',
      '.ut-store-hub-view',
      '.ut-club-hub-view',
      '.ut-club-search-results-view',
      '.ut-player-pick-view'
    ];
    for (var o = 0; o < otherSels.length; o++) {
      var otherEl = document.querySelector(otherSels[o]);
      if (otherEl && isElementVisible(otherEl)) {
        info.blockedByOtherView = true;
        info.isHome = false;
        break;
      }
    }

    // Check explicit Home header/tiles signature if tab/controller was ambiguous
    if (!info.blockedByOtherView && !info.isHome) {
      if (document.querySelector('.ut-home-hub-view')) {
        info.isHome = true;
      }
    }

    return info;
  }

  /* Live Home Screen Feed (Joker-Grade): In-Flight Lock + Cache First + Backoff + SBCs + Live EVOs */
  async function fetchHomeLiveFeed(force) {
    if (!hasEAServices()) return runtime.homeFeed;
    if (runtime.homeFeedLoading) return runtime.homeFeed;
    var nowMs = Date.now();
    if (!force && runtime.homeFeed && runtime.homeFeed.updatedAt && (nowMs - runtime.homeFeed.updatedAt) < 120000) {
      return runtime.homeFeed;
    }
    if (!force && runtime.homeFeedLastErrTs && (nowMs - runtime.homeFeedLastErrTs) < 25000) {
      return runtime.homeFeed;
    }

    runtime.homeFeedLoading = true;
    try {
      // 1) Read instant in-memory EA cache first (0 network latency!)
      var sets = getSetsFromCacheOnly();
      // 2) Only hit network requestSets() if forced or cache empty
      if ((!sets.length || force) && window.services.SBC && typeof window.services.SBC.requestSets === 'function') {
        try {
          sets = await fetchSbcSets();
          runtime.homeFeedLastErr = '';
        } catch (e) {
          runtime.homeFeedLastErr = (e && e.message) ? e.message : 'requestSets_failed';
          runtime.homeFeedLastErrTs = Date.now();
          sets = getSetsFromCacheOnly();
        }
      }

      var nowSec = Math.floor(Date.now() / 1000);
      var newToday = [];
      var endingSoon = [];
      var dailyNames = [
        { key: 'silver', label: 'Silver Upgrade', pat: /silver upgrade|ترقية الفض/i },
        { key: 'gold',   label: 'Gold Upgrade',   pat: /gold upgrade|ترقية الذهب/i },
        { key: 'bronze', label: 'Bronze Upgrade', pat: /bronze upgrade|ترقية البرونز/i },
        { key: 'login',  label: 'Login Upgrade',  pat: /daily login|login upgrade|تسجيل الدخول اليومي/i }
      ];
      var dailyFound = [];

      for (var i = 0; i < sets.length; i++) {
        var s = sets[i];
        if (!s) continue;
        var name = String(s.name || '');
        var endT = normalizeEpochSec(s.endTime || s.expiryTime || s.endTimestamp);
        var releaseT = normalizeEpochSec(s.releaseTime || s.startTime || s.activationTime);
        var remSec = endT > 0 ? (endT - nowSec) : 0;
        var timesDone = Number(s.timesCompleted || 0);
        var completed = Boolean(s.status === 'COMPLETED' || (timesDone > 0 && s.repeatabilityMode !== 'UNLIMITED' && timesDone >= (s.repeats || 1)));
        var estCost = 0;
        var chs = getChallengesOfSet(s);
        if (s.estimatedCost) estCost = Number(s.estimatedCost) || 0;
        else if (chs.length && chs[0] && chs[0].scoreRequirement > 0) estCost = Math.round(chs[0].scoreRequirement * 0.85);
        else if (/player pick|80\+|upgrade/i.test(name)) estCost = 4200;

        if (releaseT > 0 && (nowSec - releaseT) <= 345600 && newToday.length < 8) {
          newToday.push({
            id: String(s.id || ''),
            name: name,
            type: 'SBC',
            remText: remSec > 0 ? formatRemainingShort(remSec) : 'Live',
            remDays: remSec > 0 ? Math.max(1, Math.ceil(remSec / 86400)) : 0,
            estCost: estCost,
            timesCompleted: timesDone
          });
        }
        if (remSec > 0 && remSec <= 86400 && !completed && endingSoon.length < 6) {
          endingSoon.push({
            id: String(s.id || ''),
            name: name,
            type: 'SBC',
            remText: formatRemainingShort(remSec)
          });
        }
        for (var d = 0; d < dailyNames.length; d++) {
          if (dailyNames[d].pat.test(name) && !dailyFound.some(function (x) { return x.key === dailyNames[d].key; })) {
            dailyFound.push({
              key: dailyNames[d].key,
              id: String(s.id || ''),
              label: dailyNames[d].label,
              name: name,
              done: completed || timesDone > 0
            });
          }
        }
      }

      // Live EVOs from EA Academy
      try {
        var evoSlots = [];
        if (window.repositories && window.repositories.Academy && typeof window.repositories.Academy.getSlots === 'function') {
          evoSlots = window.repositories.Academy.getSlots() || [];
        }
        for (var e = 0; e < evoSlots.length; e++) {
          var ev = evoSlots[e];
          if (!ev) continue;
          var evName = String(ev.name || ev.title || (ev._meta && ev._meta.name) || 'Evolution');
          var evEnd = normalizeEpochSec(ev.endTime || ev.expiryTime || ev.expirationTimestamp);
          var evRem = evEnd > 0 ? (evEnd - nowSec) : 0;
          if (newToday.length < 10 && !newToday.some(function (x) { return x.type === 'EVO' && x.name === evName; })) {
            newToday.push({
              id: '',
              name: evName,
              type: 'EVO',
              remText: evRem > 0 ? formatRemainingShort(evRem) : 'Active',
              remDays: evRem > 0 ? Math.max(1, Math.ceil(evRem / 86400)) : 0,
              estCost: 0
            });
          }
          if (evRem > 0 && evRem <= 86400 && endingSoon.length < 6) {
            endingSoon.push({ id: '', name: evName, type: 'EVO', remText: formatRemainingShort(evRem) });
          }
        }
      } catch (eEvo) {}

      if (!newToday.length && sets.length) {
        for (var k = 0; k < Math.min(6, sets.length); k++) {
          var sk = sets[k];
          if (!sk) continue;
          var rSec = normalizeEpochSec(sk.endTime || sk.expiryTime) - nowSec;
          newToday.push({
            id: String(sk.id || ''),
            name: sk.name || ('SBC #' + sk.id),
            type: 'SBC',
            remText: rSec > 0 ? formatRemainingShort(rSec) : 'Live',
            remDays: rSec > 0 ? Math.max(1, Math.ceil(rSec / 86400)) : 0,
            estCost: 0,
            timesCompleted: Number(sk.timesCompleted || 0)
          });
        }
      }

      dailyNames.forEach(function (dm) {
        if (!dailyFound.some(function (x) { return x.key === dm.key; })) {
          dailyFound.push({ key: dm.key, id: '', label: dm.label, name: dm.label, done: false });
        }
      });

      runtime.homeFeed = {
        newToday: newToday,
        endingSoon: endingSoon,
        dailySbcs: dailyFound,
        setsCount: sets.length,
        updatedAt: sets.length ? Date.now() : (runtime.homeFeed.updatedAt || 0),
        lastAttemptAt: Date.now()
      };
      if (sets.length) {
        saveJson(HOME_FEED_KEY, runtime.homeFeed);
        runtime.homeFeedLastErrTs = 0;
      }
      return runtime.homeFeed;
    } finally {
      runtime.homeFeedLoading = false;
    }
  }

  function openEaSbcHubTile() {
    try {
      if (runtime.homeController && typeof runtime.homeController.eSBCTileSelected === 'function') {
        runtime.homeController.eSBCTileSelected();
        return true;
      }
    } catch (e) {}
    try {
      var tiles = document.querySelectorAll('.ut-tile-hub-view, .tile, button, [role="button"], .ut-home-hub-view > *, .ut-hub-view > *');
      for (var i = 0; i < tiles.length; i++) {
        var el = tiles[i];
        if (!isElementVisible(el)) continue;
        if (el.closest && el.closest('#o7fc-home-widget, #o7fc-backdrop')) continue;
        var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^sbc$/i.test(txt)) {
          triggerEaTap(el);
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  /* Active Squad Live Decorator Data (Decimal OVR, Total Value, 5★ L5, Alt Positions) */
  function getActiveSquadSummary() {
    var sq = null;
    try {
      var visited = new Set();
      function walkSq(node, depth) {
        if (!node || typeof node !== 'object' || depth > 10 || visited.has(node) || sq) return;
        visited.add(node);
        var cand = node._squad || node.squad || (node._challenge && node._challenge.squad) || null;
        if (cand && (typeof cand.getFieldPlayers === 'function' || Array.isArray(cand._players))) {
          sq = cand;
          return;
        }
        var nexts = [];
        try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
        try { if (typeof node.getCurrentController === 'function') nexts.push(node.getCurrentController()); } catch (e) {}
        nexts.push(node._navigationController, node._currentController);
        if (Array.isArray(node.childViewControllers)) nexts = nexts.concat(node.childViewControllers);
        for (var i = 0; i < nexts.length; i++) walkSq(nexts[i], depth + 1);
      }
      if (typeof window.getAppMain === 'function') walkSq(window.getAppMain().getRootViewController(), 0);
    } catch (e) {}

    if (!sq) {
      try {
        var persona = window.services && window.services.User && window.services.User.getUser && window.services.User.getUser().selectedPersona;
        var activeSqId = window.services && window.services.Squad && window.services.Squad.activeSquad;
        if (persona && activeSqId && window.repositories && window.repositories.Squad && window.repositories.Squad.squads) {
          sq = window.repositories.Squad.squads.get(persona).get(activeSqId);
        }
      } catch (e) {}
    }

    if (!sq) return null;
    var raw = (typeof sq.getFieldPlayers === 'function') ? sq.getFieldPlayers() : (sq._players || sq.players || []);
    var ratings = [];
    var totalCoins = 0;
    var slots = [];

    for (var idx = 0; idx < Math.min(11, raw.length); idx++) {
      var sl = raw[idx];
      var it = (sl && sl.item) ? sl.item : sl;
      if (!it || S.getItemRating(it) <= 0) {
        slots.push(null);
        continue;
      }
      var r = S.getItemRating(it);
      ratings.push(r);
      var hp = getHybridCardPrice(it);
      totalCoins += hp.price;
      var sm = parseInt(it.skillMoves || it.skillmoves || 0, 10) || 0;
      var wf = parseInt(it.weakFootAbilityTypeCode || it.weakFoot || it.weakfoot || 0, 10) || 0;
      var pfCode = it.preferredfoot !== undefined ? it.preferredfoot : it.preferredFoot;
      var pf = (pfCode === 2 || String(pfCode).toLowerCase() === 'left' || String(pfCode).toUpperCase() === 'L') ? 'L' : 'R';
      var allPos = S.getPositions(it);
      var altPos = allPos.slice(1, 4);
      slots.push({
        index: idx,
        item: it,
        name: S.getItemName(it),
        rating: r,
        price: hp.price,
        priceSource: hp.source,
        points: S.getItemSbcScore(it),
        skillMoves: sm,
        weakFoot: wf,
        foot: pf,
        altPositions: altPos
      });
    }

    return {
      totalCoins: totalCoins,
      decimalOvr: ratings.length ? S.calculateDecimalSquadRating(ratings, 0) : 0,
      squadRating: ratings.length ? S.calculateSquadRating(ratings, 0) : 0,
      filledCount: ratings.length,
      slots: slots
    };
  }

  async function fetchClubAndStorageUnified(forceRefresh) {
    if (!hasEAServices()) {
      throw new Error('لسه خدمات EA مش متحملة — استنى النقطة تبقى خضرا أو اعمل Reload.');
    }

    var cacheAgeMs = Date.now() - runtime.cacheLastFetchTs;
    if (!forceRefresh && runtime.clubItems.length > 0 && cacheAgeMs < 180000 && runtime.runsSinceCacheSync < 5) {
      logDiag('استخدام كاش النادي المحلي (' + runtime.clubItems.length + ' نادي + ' + runtime.storageItems.length + ' Storage)');
      return {
        club: runtime.clubItems,
        storage: runtime.storageItems,
        unassigned: runtime.unassignedItems,
        combined: buildDeduplicatedPool(false)
      };
    }

    var clubList = [];
    var storageList = [];
    var unassignedList = [];
    var seenClub = {};
    var seenStorage = {};

    function addClub(arr) {
      for (var i = 0; i < (arr || []).length; i++) {
        var it = arr[i];
        if (!it || !S.isPlayerItem(it)) continue;
        var k = S.getItemId(it);
        if (k && seenClub[k]) continue;
        if (k) seenClub[k] = true;
        clubList.push(it);
      }
    }

    function addStorage(arr) {
      for (var i = 0; i < (arr || []).length; i++) {
        var it = arr[i];
        if (!it || !S.isPlayerItem(it)) continue;
        it.__o7Storage = true;
        it.inSbcStorage = true;
        var k = S.getItemId(it);
        if (k && seenStorage[k]) continue;
        if (k) seenStorage[k] = true;
        storageList.push(it);
      }
    }

    var lastErr = '';
    if (window.services.Club && typeof window.services.Club.search === 'function' && typeof window.UTSearchCriteriaDTO === 'function') {
      var pageSize = 91;
      for (var page = 0; page < 15; page++) {
        try {
          var criteria = new window.UTSearchCriteriaDTO();
          criteria.type = (window.SearchType && window.SearchType.PLAYER) ? window.SearchType.PLAYER : 'player';
          criteria.count = pageSize;
          criteria.offset = page * pageSize;
          var res = await observeToPromise(window.services.Club.search(criteria), 15000);
          var batch = extractItemsArray(res);
          addClub(batch);
          if (!batch.length || batch.length < pageSize || (res && res.response && res.response.retrievedAll === true)) break;
          await sleep(220);
        } catch (e) {
          var code = getSafetyErrorCode(e);
          if (code) { triggerSafetyShield(code, 'أثناء قراءة النادي'); throw e; }
          lastErr = (e && (e.message || e.errorCode || e.status)) ? String(e.message || e.errorCode || e.status) : 'search_err';
          break;
        }
      }
    }

    // Real EA FC 27 SBC Storage API: window.services.Item.searchStorageItems(criteria) (paginated!)
    try {
      var storageSvc = (window.services.Item && typeof window.services.Item.searchStorageItems === 'function')
        ? window.services.Item
        : ((window.services.Club && typeof window.services.Club.searchStorageItems === 'function') ? window.services.Club : null);

      if (storageSvc && typeof window.UTSearchCriteriaDTO === 'function') {
        var sPageSize = 91;
        for (var sp = 0; sp < 10; sp++) {
          var sCrit = new window.UTSearchCriteriaDTO();
          sCrit.type = (window.SearchType && window.SearchType.PLAYER) ? window.SearchType.PLAYER : 'player';
          sCrit.count = sPageSize;
          sCrit.offset = sp * sPageSize;
          var sRes = await observeToPromise(storageSvc.searchStorageItems(sCrit), 12000);
          var sBatch = extractItemsArray(sRes);
          addStorage(sBatch);
          if (!sBatch.length || sBatch.length < sPageSize || (sRes && sRes.response && sRes.response.retrievedAll === true)) break;
          await sleep(200);
        }
      }
    } catch (e) {
      logDiag('SBC Storage fetch note: ' + (e && e.message ? e.message : String(e)));
    }

    try {
      if (window.repositories && window.repositories.Item) {
        var rItem = window.repositories.Item;
        if (rItem.club && rItem.club.items && typeof rItem.club.items.values === 'function') {
          addClub(rItem.club.items.values());
        }
        if (typeof rItem.getStorageItems === 'function') {
          addStorage(rItem.getStorageItems());
        }
      }
    } catch (e) {}

    try {
      if (window.services.Item && typeof window.services.Item.requestUnassignedItems === 'function') {
        var uRes = await observeToPromise(window.services.Item.requestUnassignedItems(), 12000);
        unassignedList = extractItemsArray(uRes).filter(function (x) { return x && S.isPlayerItem(x); });
      }
    } catch (e) {}

    clubList = clubList.filter(function (x) {
      var id = S.getItemId(x);
      return !(id && seenStorage[id]);
    });

    runtime.clubItems = clubList;
    runtime.storageItems = storageList;
    runtime.unassignedItems = unassignedList;
    attachNormalizedClubIds(clubList);
    attachNormalizedClubIds(storageList);
    recordSeenClubItems(clubList.concat(storageList));
    try { await fetchActiveEvolutionIds(); } catch (eEvo) {}
    runtime.cacheLastFetchTs = Date.now();
    runtime.runsSinceCacheSync = 0;

    if (!clubList.length && !storageList.length && lastErr) {
      throw new Error('services.Club.search رجّع خطأ: ' + lastErr);
    }
    if (!clubList.length && !storageList.length) {
      throw new Error('ما رجعتش كروت من النادي — افتح صفحة Club/Players مرة واحدة وبعدين أعد الفحص.');
    }

    if (cfg.protectActiveSquad) {
      await fetchActiveSquadIds();
    }

    logDiag('تحديث النادي: ' + clubList.length + ' نادي · ' + storageList.length + ' Storage · ' + unassignedList.length + ' غير معيّن');
    return {
      club: clubList,
      storage: storageList,
      unassigned: unassignedList,
      combined: buildDeduplicatedPool(false)
    };
  }

  function buildDeduplicatedPool(dupeOnly) {
    var raw = dupeOnly
      ? runtime.storageItems.concat(runtime.unassignedItems).concat(runtime.clubItems.filter(function (x) { return S.isDuplicate(x); }))
      : runtime.storageItems.concat(runtime.unassignedItems).concat(runtime.clubItems);
    var out = [];
    var seen = {};
    for (var i = 0; i < raw.length; i++) {
      var it = raw[i];
      if (!it) continue;
      var id = S.getItemId(it);
      if (id && seen[id]) continue;
      if (id) seen[id] = true;
      out.push(it);
    }
    return out;
  }

  function consumeItemsFromCache(itemIds) {
    if (!Array.isArray(itemIds) || !itemIds.length) return;
    var drop = {};
    for (var i = 0; i < itemIds.length; i++) drop[String(itemIds[i])] = true;
    runtime.storageItems = runtime.storageItems.filter(function (x) { return !drop[S.getItemId(x)]; });
    runtime.unassignedItems = runtime.unassignedItems.filter(function (x) { return !drop[S.getItemId(x)]; });
    runtime.clubItems = runtime.clubItems.filter(function (x) { return !drop[S.getItemId(x)]; });
    runtime.runsSinceCacheSync++;
  }

  function invalidateClubCache() {
    runtime.cacheLastFetchTs = 0;
    runtime.runsSinceCacheSync = 99;
  }

  function getChallengesOfSet(setObj) {
    if (!setObj) return [];
    if (Array.isArray(setObj.challenges)) return setObj.challenges;
    if (setObj.challenges && typeof setObj.challenges.values === 'function') return setObj.challenges.values();
    if (setObj._challenges && typeof setObj._challenges.values === 'function') return setObj._challenges.values();
    return [];
  }

  async function loadChallengesForSet(setObj) {
    if (!setObj) return [];
    var existing = getChallengesOfSet(setObj);
    if (existing.length) return existing;
    if (window.services.SBC && typeof window.services.SBC.requestChallengesForSet === 'function') {
      try {
        var r = await observeToPromise(window.services.SBC.requestChallengesForSet(setObj), 15000);
        if (r && r.response && Array.isArray(r.response.challenges)) setObj.challenges = r.response.challenges;
        else if (r && Array.isArray(r.challenges)) setObj.challenges = r.challenges;
      } catch (e) {}
    }
    return getChallengesOfSet(setObj);
  }

  async function ensureChallengeLoaded(chObj) {
    if (!chObj) throw new Error('التحدي غير موجود.');
    if (!chObj.squad && window.services.SBC && typeof window.services.SBC.loadChallenge === 'function') {
      await observeToPromise(window.services.SBC.loadChallenge(chObj), 15000);
    }
    return chObj;
  }

  async function fetchSbcSets() {
    if (!hasEAServices() || !window.services.SBC || typeof window.services.SBC.requestSets !== 'function') {
      throw new Error('خدمة SBC مش متاحة حالياً — اتأكد إنك مسجل دخول.');
    }
    var res = await observeToPromise(window.services.SBC.requestSets(), 15000);
    var sets = [];
    function toSetsArray(src) {
      if (!src) return [];
      if (Array.isArray(src)) return src;
      if (typeof src.values === 'function') {
        try { return Array.from(src.values()); } catch (e) { return []; }
      }
      if (typeof src === 'object') return Object.keys(src).map(function (k) { return src[k]; });
      return [];
    }
    if (res && res.response && Array.isArray(res.response.sets)) sets = res.response.sets;
    else if (res && res.data && Array.isArray(res.data.sets)) sets = res.data.sets;
    else if (res && Array.isArray(res.sets)) sets = res.sets;
    if (!sets.length && typeof window.services.SBC.currentSetsData === 'function') {
      try {
        var curData = window.services.SBC.currentSetsData();
        sets = toSetsArray(curData && (curData.sets || curData));
      } catch (e) {}
    } else if (!sets.length && window.services.SBC.currentSetsData) {
      sets = toSetsArray(window.services.SBC.currentSetsData.sets || window.services.SBC.currentSetsData);
    }
    if (!sets.length && window.services.SBC.repository && window.services.SBC.repository.sets) {
      sets = toSetsArray(window.services.SBC.repository.sets);
    }
    runtime.sbcSets = sets.filter(function (s) {
      if (!s || (!s.name && !s.id)) return false;
      if (s.status === 'COMPLETED' && !s.repeatable) return false;
      return true;
    });
    if (runtime.sbcSets.length && !runtime.selectedSetId) {
      runtime.selectedSetId = String(runtime.sbcSets[0].id);
      var chs = await loadChallengesForSet(runtime.sbcSets[0]);
      if (chs.length) runtime.selectedChallengeId = String(chs[0].id);
    }
    return runtime.sbcSets;
  }

  function resolveChallengeAndSetByTitle(titleText) {
    var q = String(titleText || '').trim().toLowerCase();
    if (!q) return null;
    var sets = getSetsFromCacheOnly();
    for (var i = 0; i < sets.length; i++) {
      var s = sets[i];
      if (!s) continue;
      var sName = String(s.name || '').trim().toLowerCase();
      var chs = getChallengesOfSet(s);
      for (var j = 0; j < chs.length; j++) {
        var c = chs[j];
        if (!c) continue;
        var cName = String(c.name || '').trim().toLowerCase();
        if (cName === q || sName === q || (q.length >= 4 && (cName.indexOf(q) !== -1 || sName.indexOf(q) !== -1))) {
          return { ch: c, set: s };
        }
      }
      if (sName === q && chs.length) {
        return { ch: chs[0], set: s };
      }
    }
    return null;
  }

  function resolveSetForChallenge(chObj, hintSet) {
    if (hintSet && hintSet.id) return hintSet;
    if (!chObj || !chObj.id) return hintSet || null;
    var targetId = String(chObj.id);
    var sources = [];
    if (Array.isArray(runtime.sbcSets) && runtime.sbcSets.length) sources = sources.concat(runtime.sbcSets);
    try {
      var repoSets = (window.repositories && window.repositories.SBC && window.repositories.SBC.sets) ||
                     (window.services && window.services.SBC && window.services.SBC.repository && window.services.SBC.repository.sets);
      if (repoSets) {
        var arr = typeof repoSets.values === 'function' ? repoSets.values() : (Array.isArray(repoSets) ? repoSets : []);
        sources = sources.concat(arr);
      }
    } catch (e) {}

    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      if (!s) continue;
      if (chObj.setId && String(s.id) === String(chObj.setId)) return s;
      var chs = getChallengesOfSet(s);
      for (var j = 0; j < chs.length; j++) {
        if (chs[j] && String(chs[j].id) === targetId) return s;
      }
    }
    return hintSet || null;
  }

  function looksLikeChallenge(obj) {
    if (!obj || typeof obj !== 'object') return false;
    return Boolean(
      (obj.id && (obj.squad || obj.eligibilityRequirements !== undefined || obj.scoreRequirement !== undefined || obj.submittedScore !== undefined))
    );
  }

  function looksLikeSbcSet(obj) {
    if (!obj || typeof obj !== 'object') return false;
    return Boolean(obj.id && (obj.challenges || obj._challenges));
  }

  function extractChallengeAndSetFromNode(node) {
    if (!node || typeof node !== 'object') return null;

    var containers = [node];
    var subProps = ['viewModel', '_viewModel', 'workAreaDelegate', 'currentController', 'parentViewController'];
    for (var s = 0; s < subProps.length; s++) {
      try {
        var sub = node[subProps[s]];
        if (sub && typeof sub === 'object' && containers.indexOf(sub) === -1) {
          containers.push(sub);
          if (sub.viewModel && typeof sub.viewModel === 'object' && containers.indexOf(sub.viewModel) === -1) {
            containers.push(sub.viewModel);
          }
        }
      } catch (e) {}
    }

    var ch = null;
    var setObj = null;

    for (var c = 0; c < containers.length; c++) {
      var box = containers[c];
      if (!looksLikeChallenge(ch)) {
        ch = box._challenge || box.challenge || box._sbcChallenge || box.sbcChallenge ||
             box._activeChallenge || box.activeChallenge || box._currentChallenge || ch;
      }
      if (!looksLikeSbcSet(setObj)) {
        setObj = box._sbcSet || box.sbcSet || box._set || box.set || setObj;
      }
      if (!looksLikeChallenge(ch) || !looksLikeSbcSet(setObj)) {
        var keys = [];
        try { keys = Object.keys(box); } catch (e) {}
        for (var i = 0; i < keys.length; i++) {
          var val = null;
          try { val = box[keys[i]]; } catch (e) { continue; }
          if (!val || typeof val !== 'object') continue;
          if (!looksLikeChallenge(ch) && looksLikeChallenge(val)) ch = val;
          if (!looksLikeSbcSet(setObj) && looksLikeSbcSet(val)) setObj = val;
        }
      }
    }

    if (!looksLikeChallenge(ch) && looksLikeSbcSet(setObj)) {
      var chList = getChallengesOfSet(setObj);
      if (chList && chList.length) {
        ch = chList.find(function (x) { return x && x.status !== 'COMPLETED'; }) || chList[0];
      }
    }

    var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
    var isOneClickCtrl = /OneClickSBC/i.test(cname);
    if (looksLikeChallenge(ch)) {
      return {
        ch: ch,
        set: resolveSetForChallenge(ch, setObj),
        ctrl: node,
        viewModel: node.viewModel || node._viewModel || null,
        isOneClick: isOneClickCtrl
      };
    }
    if (isOneClickCtrl) {
      return {
        ch: { id: 'one_click_live', name: readOneClickTitle() || 'One-Click Points SBC', scoreRequirement: 0, submittedScore: 0, __oneClickVirtual: true },
        set: setObj || null,
        ctrl: node,
        viewModel: node.viewModel || node._viewModel || null,
        isOneClick: true
      };
    }
    return null;
  }

  function readOneClickTitle() {
    try {
      var el = document.querySelector('.ut-one-click-sbc-work-area-view--toolbar-title, .ut-navigation-bar-view .title');
      return el ? el.textContent.trim() : '';
    } catch (e) { return ''; }
  }

  function isOneClickSbcVisible() {
    return Boolean(document.querySelector('.ut-one-click-sbc-work-area-view'));
  }

  /* Live-First Active SBC Detector (Supports UTSBCSquadOverviewViewController + UTOneClickSBCWorkAreaViewController!) */
  function detectActiveSbcChallengeFromScreen() {
    var visited = new Set();
    var oneClickMatch = null;
    var normalMatch = null;

    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 16 || visited.has(node)) return;
      visited.add(node);

      var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
      var extracted = extractChallengeAndSetFromNode(node);
      if (extracted) {
        if (extracted.isOneClick || /OneClickSBC/i.test(cname)) oneClickMatch = extracted;
        else if (/SBC|SquadOverview/i.test(cname) || !normalMatch) normalMatch = extracted;
      }

      var nexts = [];
      try { if (typeof node.getPresentedViewController === 'function') nexts.push(node.getPresentedViewController()); } catch (e) {}
      try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
      try { if (typeof node.getCurrentController === 'function') nexts.push(node.getCurrentController()); } catch (e) {}
      try { if (typeof node.getNavigationController === 'function') nexts.push(node.getNavigationController()); } catch (e) {}
      nexts.push(node.selectedViewController, node._selectedViewController, node._navigationController, node.navigationController, node._currentController, node._rootController, node._activeController);
      if (Array.isArray(node.viewControllers) && node.viewControllers.length) {
        for (var vc1 = node.viewControllers.length - 1; vc1 >= 0; vc1--) nexts.push(node.viewControllers[vc1]);
      }
      if (Array.isArray(node._viewControllers) && node._viewControllers.length) {
        for (var vc2 = node._viewControllers.length - 1; vc2 >= 0; vc2--) nexts.push(node._viewControllers[vc2]);
      }
      if (Array.isArray(node.childViewControllers)) nexts = nexts.concat(node.childViewControllers);
      if (Array.isArray(node._childViewControllers)) nexts = nexts.concat(node._childViewControllers);

      for (var i = 0; i < nexts.length; i++) walk(nexts[i], depth + 1);
    }

    try {
      if (typeof window.getAppMain === 'function') {
        walk(window.getAppMain().getRootViewController(), 0);
      }
    } catch (e) {}

    if (isOneClickSbcVisible()) {
      if (oneClickMatch && oneClickMatch.ch && !oneClickMatch.ch.__oneClickVirtual) return oneClickMatch;
      var liveTitle = readOneClickTitle();
      var matchedByTitle = resolveChallengeAndSetByTitle(liveTitle);
      if (matchedByTitle) {
        return {
          ch: matchedByTitle.ch,
          set: matchedByTitle.set,
          ctrl: oneClickMatch ? oneClickMatch.ctrl : null,
          viewModel: oneClickMatch ? oneClickMatch.viewModel : null,
          isOneClick: true
        };
      }
      if (oneClickMatch) return oneClickMatch;
      return {
        ch: { id: 'one_click_live', name: liveTitle || 'One-Click Points SBC', scoreRequirement: 0, submittedScore: 0, __oneClickVirtual: true },
        set: null,
        ctrl: null,
        isOneClick: true
      };
    }

    if (normalMatch) return normalMatch;
    if (oneClickMatch) return oneClickMatch;

    var onAnySbcDom = isNormalPitchVisible() || Boolean(document.querySelector('.ut-sbc-challenge-details-view, [class*="sbc-challenge"]'));
    if (onAnySbcDom && runtime.hookedChallenge && runtime.hookedChallenge.id) {
      return {
        ch: runtime.hookedChallenge,
        set: resolveSetForChallenge(runtime.hookedChallenge, runtime.hookedSet),
        ctrl: runtime.hookedController,
        isOneClick: false
      };
    }
    return null;
  }

  function getFillableSlotInfo(squad) {
    var rawSlots = [];
    if (squad) {
      if (typeof squad.getFieldPlayers === 'function') rawSlots = squad.getFieldPlayers();
      else if (Array.isArray(squad._players)) rawSlots = squad._players.slice(0, 11);
      else if (Array.isArray(squad.players)) rawSlots = squad.players.slice(0, 11);
    }
    var fillable = [];
    var lockedCount = 0;

    for (var i = 0; i < Math.min(rawSlots.length, 11); i++) {
      var slot = rawSlots[i];
      var item = (slot && slot.item) ? slot.item : slot;
      var isBrick = Boolean(
        (slot && typeof slot.isBrick === 'function' && slot.isBrick()) ||
        (slot && slot.isBrick === true) ||
        (slot && typeof slot.isLocked === 'function' && slot.isLocked()) ||
        (slot && slot.isLocked === true) ||
        (item && typeof item.isBrick === 'function' && item.isBrick()) ||
        (item && item.isBrick === true) ||
        (item && item.state === 'brick') ||
        (item && item.id === -1)
      );
      if (isBrick) lockedCount++;
      else fillable.push(i);
    }

    // Always cross-check visible pitch .ut-squad-slot-view.locked (real FC 27 brick class)
    var pitchSel = (getSelectors().sbc && getSelectors().sbc.pitch_slots) || '.ut-squad-pitch-view .ut-squad-slot-view';
    var domSlots = document.querySelectorAll(pitchSel);
    if (domSlots && domSlots.length === 11) {
      var mergedFillable = [];
      for (var d = 0; d < 11; d++) {
        var el = domSlots[d];
        var isDomLocked = el.classList.contains('locked') || Boolean(el.querySelector('.locked, .icon-lock, [class*="brick"]'));
        if (!isDomLocked && fillable.indexOf(d) !== -1) mergedFillable.push(d);
      }
      if (mergedFillable.length > 0) {
        fillable = mergedFillable;
        lockedCount = 11 - fillable.length;
      }
    }

    return { rawSlots: rawSlots, fillable: fillable, lockedCount: lockedCount };
  }

  function readOpenSlotPositions(slotInfo) {
    var positions = [];
    try {
      var pitchSel = (getSelectors().sbc && getSelectors().sbc.pitch_slots) || '.ut-squad-pitch-view .ut-squad-slot-view';
      var domSlots = document.querySelectorAll(pitchSel);
      for (var i = 0; i < slotInfo.fillable.length; i++) {
        var idx = slotInfo.fillable[i];
        var pos = '';
        var slotObj = slotInfo.rawSlots[idx];
        if (slotObj && slotObj.position) pos = String(slotObj.position);
        else if (domSlots && domSlots[idx]) {
          var lbl = domSlots[idx].querySelector('.label, .position');
          if (lbl) pos = lbl.textContent.trim();
        }
        positions.push(pos.toUpperCase());
      }
    } catch (e) {}
    return positions;
  }

  function readDomRequirementLines() {
    var lines = [];
    var sels = (getSelectors().sbc && getSelectors().sbc.requirement_items) || [];
    var extraSels = [
      '.ut-sbc-challenge-requirements-view li',
      '.ut-sbc-challenge-requirements-view .requirement-text',
      '.ut-sbc-challenge-requirements-view .sbc-requirement-item',
      '.sbc-requirements-checklist li',
      '.ut-sbc-requirements-view li',
      '.ut-sbc-challenge-requirements-view span',
      '.ut-one-click-sbc-header-view--requirements li',
      '.ut-one-click-sbc-header-view--requirements span',
      '.ea-dialog-view .ut-sbc-challenge-requirements-view li',
      '.ut-popover-view li'
    ];
    var allSels = sels.concat(extraSels);
    try {
      var els = document.querySelectorAll(allSels.join(', '));
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el || el.children && el.children.length > 2) continue;
        var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (t && t.length > 2 && t.length < 140 && lines.indexOf(t) === -1) lines.push(t);
      }
    } catch (e) {}
    return lines;
  }

  /* Auto-Peek EA's Collapsed Requirements Panel on Mobile (~260ms) so we ALWAYS read EA's exact rendered lines! */
  async function readRequirementsWithAutoPeek(chObj, ctrlObj) {
    var lines = readDomRequirementLines();
    if (lines.length >= 2) return lines;

    var openedByUs = false;
    try {
      if (ctrlObj && typeof ctrlObj._eRequirementsSelected === 'function') {
        ctrlObj._eRequirementsSelected();
        openedByUs = true;
      } else {
        var reqBtn = document.querySelector('.ut-sbc-requirements-button, .ut-one-click-sbc-header-view--requirements, [class*="requirements-btn"]');
        if (reqBtn && isElementVisible(reqBtn)) {
          triggerEaTap(reqBtn);
          openedByUs = true;
        }
      }
      if (openedByUs) {
        await sleep(280);
        lines = readDomRequirementLines();
        if (!lines.length) {
          var modalEl = document.querySelector('.ut-sbc-challenge-requirements-view, .ea-dialog-view, .ut-dialog-view, .ut-popover-view');
          if (modalEl && modalEl.innerText) {
            modalEl.innerText.split('\n').forEach(function (ln) {
              var tr = ln.trim();
              if (tr.length > 2 && tr.length < 130 && lines.indexOf(tr) === -1) lines.push(tr);
            });
          }
        }
        // Close the requirements panel cleanly
        var closeBtn = document.querySelector('.ut-sbc-challenge-requirements-view .btn-close, .ea-dialog-view .btn-standard, .ut-dialog-view .btn-standard, .ut-modal-close-button');
        if (closeBtn && isElementVisible(closeBtn)) {
          triggerEaTap(closeBtn);
          await sleep(160);
        } else if (ctrlObj && typeof ctrlObj._eRequirementsSelected === 'function') {
          try { ctrlObj._eRequirementsSelected(); } catch (e2) {}
          await sleep(140);
        }
      }
    } catch (e) {}
    return lines;
  }

  function isNormalPitchVisible() {
    var pitchSel = (getSelectors().sbc && getSelectors().sbc.pitch_slots) || '.ut-squad-pitch-view .ut-squad-slot-view';
    var slots = document.querySelectorAll(pitchSel);
    return Boolean(slots && slots.length >= 4);
  }

  /* Exact FC 27 One-Click / Points SBC Detector (uses scoreRequirement, submittedScore & .ut-one-click-sbc-header-view--score-value) */
  function detectPointsChallengeInfo(challenge, ctrlObj) {
    var hasOneClickDom = isOneClickSbcVisible();
    var hasNormalPitch = isNormalPitchVisible();
    var isOneClickCtrl = Boolean(ctrlObj && ctrlObj.constructor && /OneClickSBC/i.test(String(ctrlObj.constructor.name || '')));

    var target = 0;
    var current = 0;

    if (challenge) {
      target = parseInt(
        challenge.scoreRequirement || challenge.targetScore || challenge.requiredScore ||
        challenge.itemScoreTarget || challenge.scoreTarget || 0,
        10
      ) || 0;
      current = parseInt(
        challenge.submittedScore || challenge.currentScore || challenge.itemScoreProgress ||
        challenge.scoreProgress || 0,
        10
      ) || 0;
    }

    // Normal 11-slot pitch with no One-Click view and no scoreRequirement -> 100% Normal Squad SBC!
    if (hasNormalPitch && !hasOneClickDom && !isOneClickCtrl && target <= 0) {
      return { isPoints: false, target: 0, current: 0, remaining: 0 };
    }

    // Read EXACT FC 27 One-Click score element (.ut-one-click-sbc-header-view--score-value)
    if (hasOneClickDom || isOneClickCtrl || !hasNormalPitch) {
      try {
        var scoreSels = [
          '.ut-one-click-sbc-header-view--score-value',
          '.ut-one-click-sbc-header-view--progress',
          '.ut-one-click-sbc-header-view',
          '.ut-sbc-challenge-details-view'
        ];
        for (var i = 0; i < scoreSels.length; i++) {
          var el = document.querySelector(scoreSels[i]);
          if (!el) continue;
          var txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          var m = txt.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]{2,})/);
          if (m) {
            var cVal = parseInt(m[1].replace(/,/g, ''), 10) || 0;
            var tVal = parseInt(m[2].replace(/,/g, ''), 10) || 0;
            if (tVal >= 100) {
              current = cVal;
              target = tVal;
              break;
            }
          }
        }
      } catch (e) {}
    }

    if (target > 0 || hasOneClickDom || isOneClickCtrl) {
      return {
        isPoints: true,
        target: target,
        current: current,
        remaining: Math.max(0, target - current)
      };
    }
    return { isPoints: false, target: 0, current: 0, remaining: 0 };
  }

  /* Reads Card Eligibility Rules on One-Click Points SBC (.ut-one-click-sbc-header-view--requirements + model) */
  function extractPointsCardRules(challenge) {
    var rules = {
      minCardRating: 0,
      exactQuality: null,
      minQuality: null,
      rareOnly: false,
      summary: 'أي لاعب مسموح داخل سقف الريت'
    };

    try {
      var list = (challenge && (challenge.eligibilityRequirements || challenge.requirements)) || [];
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (!r) continue;
        var t = String(r.type || r.requirementType || '').toUpperCase();
        var val = parseInt(r.eligibilityValue || r.value || r.minRating || 0, 10) || 0;
        if (t.indexOf('MIN_OVR') !== -1 || t.indexOf('PLAYER_RATING') !== -1 || t.indexOf('ITEM_RATING') !== -1) {
          rules.minCardRating = Math.max(rules.minCardRating, val);
        } else if (t.indexOf('RARE') !== -1) {
          rules.rareOnly = true;
        } else if (t.indexOf('GOLD') !== -1) {
          rules.minQuality = 'gold';
        }
      }

      var domLines = readDomRequirementLines();
      var reqEls = document.querySelectorAll('.ut-one-click-sbc-header-view--requirements, .ut-one-click-sbc-header-view, .ut-sbc-challenge-details-view');
      for (var h = 0; h < reqEls.length; h++) {
        var ht = (reqEls[h].innerText || '').split('\n');
        for (var j = 0; j < ht.length; j++) {
          var lineTrim = ht[j].trim();
          if (lineTrim && lineTrim.length < 120 && domLines.indexOf(lineTrim) === -1) domLines.push(lineTrim);
        }
      }

      for (var d = 0; d < domLines.length; d++) {
        var line = domLines[d];
        var ovrM = line.match(/(?:min\.?\s*ovr|ovr\s*(?:of|>=|≥)|الحد الأدنى للتقييم|تقييم\s*(?:>=|≥))\s*(\d{2})/i) ||
                   line.match(/(\d{2})\+\s*(?:ovr|players|لاعبين)/i);
        if (ovrM) {
          var v = parseInt(ovrM[1], 10) || 0;
          if (v >= 50 && v <= 95) rules.minCardRating = Math.max(rules.minCardRating, v);
        }
        if (/exactly gold|ذهبي فقط/i.test(line)) rules.exactQuality = 'gold';
        else if (/exactly silver|فضي فقط/i.test(line)) rules.exactQuality = 'silver';
        else if (/min\.?.*gold|جودة.*ذهبي/i.test(line)) rules.minQuality = 'gold';
        if (/rare only|rare players|نادر فقط|لاعبين نادرين/i.test(line)) rules.rareOnly = true;
      }
    } catch (e) {}

    var parts = [];
    if (rules.minCardRating > 0) parts.push('أقل ريت للكارت ≥ ' + rules.minCardRating);
    if (rules.exactQuality) parts.push('جودة: ' + rules.exactQuality.toUpperCase());
    else if (rules.minQuality) parts.push('أقل جودة: ' + rules.minQuality.toUpperCase());
    if (rules.rareOnly) parts.push('Rare فقط');
    if (parts.length) rules.summary = parts.join(' · ');
    return rules;
  }

  function parseFnParamNames(fn) {
    try {
      var src = Function.prototype.toString.call(fn);
      var m = src.match(/^[^(]*\(([^)]*)\)/);
      if (!m || !m[1]) return [];
      return m[1].split(',').map(function (p) {
        return p.replace(/\/\*[\s\S]*?\*\//g, '').replace(/=.*$/, '').trim();
      }).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function findStreamlinedSubmitMethod(ctrlObj) {
    // REAL FC 27 method verified from live dump: window.services.SBC.submitOneClickChallenge!
    var preferred = [
      'submitOneClickChallenge',
      'submitStreamlinedChallenge',
      'submitStreamlinedSBC',
      'submitStreamlined',
      'exchangePlayers',
      'submitExchange'
    ];
    var hosts = [];
    if (window.services && window.services.SBC) hosts.push(window.services.SBC);
    if (ctrlObj && ctrlObj.viewModel) hosts.push(ctrlObj.viewModel);
    if (ctrlObj) hosts.push(ctrlObj);

    for (var h = 0; h < hosts.length; h++) {
      var host = hosts[h];
      for (var i = 0; i < preferred.length; i++) {
        if (typeof host[preferred[i]] === 'function') {
          return { host: host, fn: host[preferred[i]], name: preferred[i] };
        }
      }
      var keys = getAllMethods(host);
      for (var k = 0; k < keys.length; k++) {
        var name = keys[k];
        if (name === 'submitChallenge' || name === 'saveChallenge' || name === 'loadChallenge') continue;
        if (typeof host[name] === 'function' && /(oneclick|stream|exchange|point|score)/i.test(name) && /(submit|send|exchange|confirm|commit)/i.test(name)) {
          return { host: host, fn: host[name], name: name };
        }
      }
    }
    return null;
  }

  /* Select items directly inside UTOneClickSBCWorkAreaViewController.viewModel so EA's UI updates live! */
  function selectItemsViaOneClickViewModel(ctrlObj, items) {
    if (!ctrlObj || !items || !items.length) return { selected: 0, method: '' };
    var vm = ctrlObj.viewModel || ctrlObj._viewModel || null;
    var selected = 0;
    var usedMethod = '';

    // Try viewModel batch/single selection methods
    if (vm) {
      var vmMethods = getAllMethods(vm);
      var batchFn = vmMethods.find(function (m) { return /^(selectItems|setSelectedItems|addSelectedItems|addItems)$/i.test(m); });
      var singleFn = vmMethods.find(function (m) { return /^(selectItem|toggleItem|toggleItemSelection|addSelectedItem|addItem)$/i.test(m); });
      if (batchFn) {
        try {
          vm[batchFn](items);
          selected = items.length;
          usedMethod = 'viewModel.' + batchFn;
        } catch (e) {}
      } else if (singleFn) {
        for (var i = 0; i < items.length; i++) {
          try {
            vm[singleFn](items[i]);
            selected++;
          } catch (e) {}
        }
        usedMethod = 'viewModel.' + singleFn;
      }
    }

    // Fallback: call ctrl._eItemSelected directly if viewModel didn't expose selection
    if (selected === 0 && typeof ctrlObj._eItemSelected === 'function') {
      for (var j = 0; j < items.length; j++) {
        try {
          ctrlObj._eItemSelected(null, items[j]);
          selected++;
        } catch (e) {}
      }
      if (selected > 0) usedMethod = 'ctrl._eItemSelected';
    }

    try {
      if (typeof ctrlObj._refreshSelectionControls === 'function') ctrlObj._refreshSelectionControls();
      var v = (typeof ctrlObj.getView === 'function' ? ctrlObj.getView() : null) || ctrlObj.view;
      if (v && typeof v.render === 'function') v.render();
    } catch (e) {}

    if (selected > 0) logDiag('تحديد عبر ' + usedMethod + ': ' + selected + ' لاعب');
    return { selected: selected, method: usedMethod };
  }

  /* Smart Signature-Adaptive Invoker for REAL window.services.SBC.submitOneClickChallenge! */
  async function invokeOneClickSubmit(chObj, setObj, items, ctrlObj) {
    var hook = findStreamlinedSubmitMethod(ctrlObj);
    if (!hook) throw new Error('دالة submitOneClickChallenge غير متاحة حالياً.');

    var resolvedSet = resolveSetForChallenge(chObj, setObj);
    var params = parseFnParamNames(hook.fn);
    var itemIds = items.map(function (it) {
      var n = Number(S.getItemId(it));
      return isNaN(n) ? S.getItemId(it) : n;
    });

    logDiag('استدعاء ' + hook.name + '(' + params.join(', ') + ') بـ ' + items.length + ' لاعب');

    // Build argument list matching EA's exact parameter names/count
    var args = [];
    if (params.length > 0) {
      for (var i = 0; i < params.length; i++) {
        var pn = params[i].toLowerCase();
        if (pn.indexOf('set') !== -1) {
          args.push(pn.indexOf('id') !== -1 && resolvedSet ? resolvedSet.id : resolvedSet);
        } else if (pn.indexOf('challenge') !== -1 || pn === 'ch' || pn === 'sbc') {
          args.push(pn.indexOf('id') !== -1 && chObj ? chObj.id : chObj);
        } else if (pn.indexOf('item') !== -1 || pn.indexOf('player') !== -1 || pn.indexOf('card') !== -1 || pn.indexOf('squad') !== -1) {
          args.push(pn.indexOf('id') !== -1 ? itemIds : items);
        } else if (pn.indexOf('chem') !== -1 || pn.indexOf('confirm') !== -1 || pn.indexOf('force') !== -1 || pn.indexOf('skip') !== -1) {
          args.push(true);
        } else if (i === 0) {
          args.push(chObj);
        } else if (i === 1) {
          args.push(params.length >= 3 && resolvedSet ? resolvedSet : items);
        } else if (i === 2) {
          args.push(items);
        }
      }
    } else {
      // If minified/zero-parsed params, use fn.length
      if (hook.fn.length === 2) args = [chObj, items];
      else if (hook.fn.length >= 3) args = [chObj, resolvedSet, items];
      else args = [chObj, items];
    }

    var obs = hook.fn.apply(hook.host, args);
    return await observeToPromise(obs, 18000);
  }

  /* Adaptive Invoker for Normal SBC services.SBC.submitChallenge (handles 3/4-arg signatures cleanly) */
  async function invokeNormalSubmitAdaptive(chObj, setObj) {
    if (!window.services || !window.services.SBC || typeof window.services.SBC.submitChallenge !== 'function') {
      throw new Error('دالة submitChallenge غير متاحة حالياً.');
    }
    var resolvedSet = resolveSetForChallenge(chObj, setObj);
    var chemEnabled = (window.services.Chemistry && typeof window.services.Chemistry.isFeatureEnabled === 'function')
      ? Boolean(window.services.Chemistry.isFeatureEnabled())
      : true;
    var skipVal = true;
    try {
      if (window.services.UserSettings && typeof window.services.UserSettings.getSBCValidationSkip === 'function') {
        skipVal = Boolean(window.services.UserSettings.getSBCValidationSkip());
      }
    } catch (e) {}
    var attempts = [
      function () { return window.services.SBC.submitChallenge(chObj, resolvedSet, skipVal, chemEnabled); },
      function () { return window.services.SBC.submitChallenge(chObj, resolvedSet, true, chemEnabled); },
      function () { return window.services.SBC.submitChallenge(chObj, resolvedSet, true); },
      function () { return window.services.SBC.submitChallenge(chObj, resolvedSet); }
    ];
    var lastErr = null;
    for (var i = 0; i < attempts.length; i++) {
      try {
        var obs = attempts[i]();
        return await observeToPromise(obs, 16000);
      } catch (e) {
        var code = getSafetyErrorCode(e);
        if (code) throw e;
        lastErr = e;
        var eMsg = String((e && (e.message || e.status || e.errorCode)) || '');
        // Only retry alternate signatures if missing/rejected locally or bad arg shape; break on explicit server refusal codes like 400/460/461
        if (/\b(400|403|409|460|461|470|480)\b/.test(eMsg)) break;
      }
    }
    throw lastErr || new Error('رفض سيرفر EA الإرسال');
  }

  function formatRequirementsSummary(req) {
    return S.formatRequirementsSummary(req);
  }

  async function ensureOneClickInitiated(chObj) {
    if (!chObj || chObj.__oneClickVirtual) return;
    if (isOneClickSbcVisible()) {
      logDiag('One-Click مفتوح بالفعل — تخطي initiateOneClickChallenge');
      return;
    }
    try {
      if (window.services && window.services.SBC && typeof window.services.SBC.initiateOneClickChallenge === 'function') {
        await observeToPromise(window.services.SBC.initiateOneClickChallenge(chObj), 3500);
        logDiag('تم تهيئة initiateOneClickChallenge بنجاح');
      }
    } catch (e) {
      logDiag('initiateOneClickChallenge note: ' + (e && e.message ? e.message : String(e)));
    }
  }

  function extractRequirements(challenge, fillableCount, slotInfo, extraTextLines) {
    var rawReqs = (challenge && (challenge.eligibilityRequirements || challenge._eligibilityRequirements || challenge.requirements || challenge.challengeRequirements)) || [];
    var domLines = Array.isArray(extraTextLines) && extraTextLines.length ? extraTextLines : readDomRequirementLines();
    var slotPos = slotInfo ? readOpenSlotPositions(slotInfo) : null;
    var sqCount = fillableCount || (challenge && challenge.squadSize ? parseInt(challenge.squadSize, 10) : 0);
    var brickCnt = slotInfo ? (slotInfo.lockedCount || 0) : 0;
    return S.parseChallengeRequirements(rawReqs, domLines, sqCount, slotPos, brickCnt);
  }

  function verifyChallengeWithEA(chObj) {
    var issues = [];
    try {
      if (chObj && typeof chObj.checkEligibility === 'function') {
        try { chObj.checkEligibility(); } catch (e) {}
      }
      var sq = chObj && chObj.squad;
      var list = (chObj && (chObj.eligibilityRequirements || chObj.requirements)) || [];
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (!r) continue;
        var met = true;
        if (typeof r.isMet === 'function') {
          try { met = r.isMet.length > 0 ? r.isMet(sq) : r.isMet(); } catch (e) { met = true; }
        } else if (typeof r.isMet === 'boolean') {
          met = r.isMet;
        }
        if (met === false) {
          issues.push(r.description || r.type || ('شرط #' + (i + 1)));
        }
      }
    } catch (e) {}
    // Non-blocking diagnostic warning: EA server submitChallenge is the authoritative check
    return { ok: true, warningIssues: issues };
  }

  async function snapshotCurrentPacks() {
    var snap = {};
    if (!hasEAServices() || !window.services.Store || typeof window.services.Store.getPacks !== 'function') {
      return snap;
    }
    try {
      var pr = await observeToPromise(window.services.Store.getPacks('ALL', true, true), 12000);
      var packs = (pr && pr.response && Array.isArray(pr.response.packs)) ? pr.response.packs : ((pr && Array.isArray(pr.packs)) ? pr.packs : []);
      for (var i = 0; i < packs.length; i++) {
        var p = packs[i];
        if (!p) continue;
        var key = String(p.id || p.packId || i);
        var qty = parseInt(p.quantity || p.unopened || 1, 10) || 1;
        snap[key] = (snap[key] || 0) + qty;
      }
    } catch (e) {}
    return snap;
  }

  async function routePulledCardSafely(card, stopOnHighDupe) {
    if (!card || !S.isPlayerItem(card)) return { action: 'skip' };
    var name = S.getItemName(card);
    var rating = S.getItemRating(card);
    var tr = S.isTradeable(card);
    var isDupe = S.isDuplicate(card);

    if (isDupe) {
      var hp = getHybridCardPrice(card);
      var estCost = hp.price || S.estimateItemCost(card);
      if (tr && estCost >= (parseInt(cfg.tradeableDupeListThreshold, 10) || 1500)) {
        try {
          if (window.services.Item && typeof window.services.Item.move === 'function') {
            await observeToPromise(window.services.Item.move([card], 'transfer'), 8000);
            logDiag('نقل مكرر قابل للبيع إلى Transfer List: ' + name + ' (' + rating + ')');
            return { action: 'transfer' };
          }
        } catch (e) {}
        return { action: 'kept' };
      }
      if (cfg.autoDupesToStorage && !tr) {
        if (stopOnHighDupe && rating >= (parseInt(cfg.dupeStopRating, 10) || 85)) {
          return { action: 'high_dupe_stop', name: name, rating: rating };
        }
        try {
          if (window.services.Item && typeof window.services.Item.move === 'function') {
            await observeToPromise(window.services.Item.move([card], 'sbc_storage'), 8000);
            return { action: 'storage' };
          }
        } catch (e) {}
      }
      return { action: 'kept' };
    }

    if (cfg.autoSendNewToClub !== false) {
      try {
        if (window.services.Item && typeof window.services.Item.move === 'function') {
          await observeToPromise(window.services.Item.move([card], 'club'), 8000);
          return { action: 'club' };
        }
      } catch (e) {}
    }
    return { action: 'kept' };
  }

  /* 1-Tap Safe Unassigned Pile Cleaner */
  async function cleanUnassignedPile(options) {
    var opt = options || {};
    var summary = { total: 0, movedToClub: 0, movedToStorage: 0, movedToTransfer: 0, kept: 0, hit: null };
    if (!hasEAServices() || !window.services.Item || typeof window.services.Item.requestUnassignedItems !== 'function') {
      return summary;
    }

    var res = await observeToPromise(window.services.Item.requestUnassignedItems(), 12000);
    var items = extractItemsArray(res).filter(function (x) { return x && S.isPlayerItem(x); });
    summary.total = items.length;
    if (!items.length) return summary;

    for (var i = 0; i < items.length; i++) {
      var card = items[i];
      if (opt.stopOnHit) {
        var hp = getHybridCardPrice(card);
        var evalHit = S.evaluateGoodPull(card, {
          stopOnPullRating: cfg.stopOnPullRating,
          stopOnPromoPull: cfg.stopOnPromoPull,
          stopOnPullCoins: cfg.stopOnPullCoins,
          verifiedPrice: hp.price,
          wishlistNames: cfg.wishlistNames
        });
        if (evalHit.isHit) {
          summary.hit = {
            name: evalHit.name,
            rating: evalHit.rating,
            type: evalHit.cardType,
            reason: evalHit.reason,
            source: opt.sourceName || 'Unassigned',
            ts: new Date().toLocaleTimeString(cfg.lang === 'en' ? 'en-US' : 'ar-EG')
          };
          return summary;
        }
      }

      var r = await routePulledCardSafely(card, Boolean(opt.stopOnHighDupe));
      if (r.action === 'club') summary.movedToClub++;
      else if (r.action === 'storage') summary.movedToStorage++;
      else if (r.action === 'transfer') summary.movedToTransfer++;
      else summary.kept++;
      await sleep(180);
    }

    invalidateClubCache();
    return summary;
  }

  async function openOnlyNewRewardPacksNoAnimation(beforeSnapshot, sourceName) {
    var emptyOut = { opened: 0, hit: null, pulls: [], movedToClub: 0, movedToStorage: 0, movedToTransfer: 0 };
    if (!cfg.autoOpenPacks || !hasEAServices() || !window.services.Store) return emptyOut;
    var eaStore = window.services.Store;
    var packs = [];
    try {
      if (typeof eaStore.getPacks === 'function') {
        var pr = await observeToPromise(eaStore.getPacks('ALL', true, true), 12000);
        if (pr && pr.response && Array.isArray(pr.response.packs)) packs = pr.response.packs;
        else if (pr && Array.isArray(pr.packs)) packs = pr.packs;
      }
    } catch (e) {
      return emptyOut;
    }

    var toOpen = [];
    var seenAfter = {};
    for (var i = 0; i < packs.length; i++) {
      var p = packs[i];
      if (!p || (!p.unopened && p.quantity === 0)) continue;
      var key = String(p.id || p.packId || i);
      var curQty = parseInt(p.quantity || p.unopened || 1, 10) || 1;
      seenAfter[key] = (seenAfter[key] || 0) + curQty;
      var beforeQty = (beforeSnapshot && beforeSnapshot[key]) ? beforeSnapshot[key] : 0;

      if (!cfg.packSnapshotGuard || seenAfter[key] > beforeQty) {
        toOpen.push(p);
        if (toOpen.length >= 2) break;
      }
    }

    if (!toOpen.length) {
      logDiag('حارس الباكجات: لم يتم فتح أي باكج متخزّن (لا يوجد باكج جائزة جديد).');
      return emptyOut;
    }

    var out = { opened: 0, hit: null, pulls: [], movedToClub: 0, movedToStorage: 0, movedToTransfer: 0 };
    for (var k = 0; k < toOpen.length; k++) {
      var pack = toOpen[k];
      if (typeof pack.open !== 'function' && typeof eaStore.openPack !== 'function') break;
      try {
        var openObs = typeof pack.open === 'function' ? pack.open() : eaStore.openPack(pack);
        var res = await observeToPromise(openObs, 15000);
        out.opened++;
        invalidateClubCache();

        var pulled = extractItemsArray(res).filter(function (x) { return x && S.isPlayerItem(x); });
        for (var j = 0; j < pulled.length; j++) {
          var card = pulled[j];
          var hp = getHybridCardPrice(card);
          var ev = S.evaluateGoodPull(card, {
            stopOnPullRating: cfg.stopOnPullRating,
            stopOnPromoPull: cfg.stopOnPromoPull,
            stopOnPullCoins: cfg.stopOnPullCoins,
            verifiedPrice: hp.price,
            wishlistNames: cfg.wishlistNames
          });

          out.pulls.push({ name: ev.name, rating: ev.rating, type: ev.cardType, isHit: ev.isHit });

          if (ev.isHit) {
            out.hit = {
              name: ev.name,
              rating: ev.rating,
              type: ev.cardType,
              reason: ev.reason,
              source: sourceName || 'Reward Pack',
              ts: new Date().toLocaleTimeString(cfg.lang === 'en' ? 'en-US' : 'ar-EG')
            };
            cfg.pullLog.unshift(out.hit);
            if (cfg.pullLog.length > 40) cfg.pullLog.pop();
            saveState();
            addActivity({ type: 'pull', title: 'سحبة قوية: ' + ev.name + ' (' + ev.rating + ')', detail: ev.reason + ' · ' + (sourceName || '') });
            if (Native && typeof Native.notifySpecialPull === 'function') {
              try { Native.notifySpecialPull(ev.name, ev.rating, ev.cardType); } catch (e) {}
            }
            return out;
          }

          var routeRes = await routePulledCardSafely(card, true);
          if (routeRes.action === 'high_dupe_stop') {
            setNotice('warn', 'مكرر غير قابل للبيع ريت عالي (' + routeRes.name + ' ' + routeRes.rating + ') — تم الإيقاف للتعامل اليدوي.');
            runtime.stopRequested = true;
            return out;
          } else if (routeRes.action === 'club') {
            out.movedToClub++;
          } else if (routeRes.action === 'storage') {
            out.movedToStorage++;
          } else if (routeRes.action === 'transfer') {
            out.movedToTransfer++;
          }
        }
      } catch (e) {
        var code = getSafetyErrorCode(e);
        if (code) {
          triggerSafetyShield(code, 'أثناء فتح باكج الجائزة');
          break;
        }
      }
    }
    return out;
  }

  function clearEaMarketCache() {
    try {
      if (window.services && window.services.Item && typeof window.services.Item.clearTransferMarketCache === 'function') {
        window.services.Item.clearTransferMarketCache();
      }
    } catch (e) {}
  }

  function extractValidBins(res, excludeSpecials) {
    var items = extractItemsArray(res);
    var bins = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || S.isLoan(it)) continue;
      if (excludeSpecials && S.isPromoOrEventCard(it)) continue;
      var bin = S.readAuctionBuyNow(it);
      if (bin >= 150) bins.push(bin);
    }
    bins.sort(function (a, b) { return a - b; });
    return { bins: bins, rawCount: items.length };
  }

  function getStartingCapForRating(rating) {
    if (rating <= 74) return 1500;
    if (rating <= 81) return 1200;
    if (rating === 82) return 1600;
    if (rating === 83) return 2600;
    if (rating === 84) return 4500;
    if (rating === 85) return 8500;
    if (rating === 86) return 14000;
    if (rating === 87) return 22000;
    if (rating === 88) return 32000;
    return 60000;
  }

  /* Accurate Multi-Pass Transfer Market Fodder Lowest BIN Scanner (Defeats EA ending-soonest sort!) */
  async function searchMarketLowestBinDetailed(rating) {
    if (!hasEAServices() || !window.services.Item || typeof window.services.Item.searchTransferMarket !== 'function') {
      throw new Error('خدمة Transfer Market غير جاهزة');
    }

    async function queryCap(maxBuyCap) {
      clearEaMarketCache();
      var criteria = new window.UTSearchCriteriaDTO();
      criteria.type = (window.SearchType && window.SearchType.PLAYER) ? window.SearchType.PLAYER : 'player';
      criteria.count = 21;
      criteria.offset = 0;
      criteria.minRating = rating;
      criteria.maxRating = rating;
      criteria.level = rating >= 75 ? 'gold' : (rating >= 65 ? 'silver' : 'bronze');
      if (maxBuyCap && maxBuyCap >= 200) criteria.maxBuy = maxBuyCap;
      var res = await observeToPromise(window.services.Item.searchTransferMarket(criteria, 1), 15000);
      return extractValidBins(res, true);
    }

    var cap = getStartingCapForRating(rating);
    var p = await queryCap(cap);
    var passes = 1;
    var bestBins = p.bins.slice();
    var lastRaw = p.rawCount;

    // If starting cap returned zero listings (market spiked!), widen once cleanly
    if (!bestBins.length && cap > 0) {
      await sleep(randBetween(750, 1100));
      p = await queryCap(0);
      passes++;
      bestBins = p.bins.slice();
      lastRaw = p.rawCount;
    }

    // Step maxBuy DOWN while page is saturated (20+ cards means cheaper cards are hidden behind expiring-soon ones!)
    var bestKnown = bestBins.length ? bestBins[0] : 0;
    for (var step = 0; step < 3 && bestKnown > 200 && lastRaw >= 19; step++) {
      await sleep(randBetween(800, 1200));
      var nextCap = S.snapEaPriceDown(bestKnown);
      if (!nextCap || nextCap >= cap) nextCap = S.snapEaPriceDown(bestKnown * 0.9);
      if (nextCap < 200 || nextCap === cap) break;
      cap = nextCap;
      passes++;
      var px = await queryCap(cap);
      lastRaw = px.rawCount;
      if (px.bins.length) {
        bestBins = px.bins.slice();
        bestKnown = Math.min(bestKnown, px.bins[0]);
      } else {
        // Nothing cheaper exists below cap -> previous bestBins confirmed!
        lastRaw = 0;
        break;
      }
    }

    return S.computeVerifiedPriceFromBins(bestBins, lastRaw, passes);
  }

  async function searchMarketLowestBin(rating) {
    var d = await searchMarketLowestBinDetailed(rating);
    return d.verifiedPrice || 0;
  }

  async function runLiveMarketScan() {
    if (runtime.softbanUntil > Date.now()) {
      setNotice('warn', 'فحص السوق متوقف مؤقتاً لأن درع الأمان مفعّل.');
      return;
    }
    setNotice('ok', 'جاري فحص أقل سعر حقيقي للفودر (تضييق متعدد المراحل)...');
    var alertsHit = [];
    for (var i = 0; i < watchlist.length; i++) {
      try {
        var detail = await searchMarketLowestBinDetailed(watchlist[i].rating);
        if (detail.verifiedPrice > 0) {
          watchlist[i].prevBin = watchlist[i].lastBin;
          watchlist[i].lastBin = detail.verifiedPrice;
          watchlist[i].sampleCount = detail.sampleCount;
          watchlist[i].confidence = detail.confidence;
          watchlist[i].updatedAt = Date.now();
          var target = parseInt(watchlist[i].targetBin, 10) || 0;
          if (target > 0 && detail.verifiedPrice <= target) {
            alertsHit.push(watchlist[i].label + ' (' + detail.verifiedPrice.toLocaleString() + ' ≤ ' + target.toLocaleString() + ')');
            if (Native && typeof Native.notifyPriceAlert === 'function') {
              try { Native.notifyPriceAlert(watchlist[i].label, detail.verifiedPrice, target); } catch (e) {}
            }
          }
        }
      } catch (e) {
        var code = getSafetyErrorCode(e);
        if (code) { triggerSafetyShield(code, 'أثناء فحص أسعار الفودر'); break; }
      }
      await sleep(randBetween(1000, 1550));
    }
    saveWatchlist();
    if (alertsHit.length) {
      setNotice('ok', '🔔 تنبيه سعر فودر! ' + alertsHit.join(' · '));
    } else {
      setNotice('ok', 'تم تحديث أقل أسعار الفودر الحية مع فلترة العروض الشاذة والبرومو ✓');
    }
  }

  async function searchMarketLowestBinByDefId(definitionId) {
    if (!definitionId || !hasEAServices() || !window.services.Item || typeof window.services.Item.searchTransferMarket !== 'function') {
      return 0;
    }
    var detail = await verifyCardMarketPrice({ definitionId: definitionId }, 2);
    return detail.verifiedPrice || 0;
  }

  /* Multi-Pass Verified Market Price Engine (Exact maskedDefId + Narrow-Down maxBuy Verification + Snipe/Extinct Guard) */
  async function verifyCardMarketPrice(item, maxExtraPasses) {
    var defId = S.getDefId(item);
    var extraPasses = Math.max(0, Math.min(3, parseInt(maxExtraPasses !== undefined ? maxExtraPasses : cfg.pickVerifyPasses, 10) || 2));

    if (!defId || !hasEAServices() || !window.services.Item || typeof window.services.Item.searchTransferMarket !== 'function') {
      return {
        verifiedPrice: 0,
        lowestBin: 0,
        secondBin: 0,
        medianTop3: 0,
        sampleCount: 0,
        confidence: 'error',
        isSnipeOutlier: false,
        note: 'خدمة السوق غير متاحة للتحقق من السعر'
      };
    }

    function queryDefIdWithCap(maxBuyCap) {
      clearEaMarketCache();
      var criteria = new window.UTSearchCriteriaDTO();
      criteria.type = (window.SearchType && window.SearchType.PLAYER) ? window.SearchType.PLAYER : 'player';
      criteria.count = 21;
      criteria.offset = 0;
      var mDef = (item && typeof item.getMaskedDefId === 'function') ? item.getMaskedDefId() : (item && item.maskedDefId ? item.maskedDefId : defId);
      criteria.maskedDefId = parseInt(mDef, 10) || parseInt(defId, 10) || defId;
      if (maxBuyCap && maxBuyCap > 0) criteria.maxBuy = maxBuyCap;
      return observeToPromise(window.services.Item.searchTransferMarket(criteria, 1), 15000);
    }

    function extractBins(res) {
      return extractValidBins(res, false);
    }

    var allBins = [];
    var lastRawCount = 0;
    var passesDone = 0;
    var currentCap = 0;

    try {
      // Pass 1: Open market snapshot for exact card version (maskedDefId)
      passesDone = 1;
      var p1 = extractBins(await queryDefIdWithCap(0));
      allBins = p1.bins.slice();
      lastRawCount = p1.rawCount;

      // Narrow-down verification passes when page 1 is full (20+ results means cheaper cards may exist!)
      var bestKnown = p1.bins.length ? p1.bins[0] : 0;
      for (var step = 0; step < extraPasses && lastRawCount >= 20 && bestKnown > 200; step++) {
        await sleep(randBetween(750, 1200));
        // Step down slightly below bestKnown if page was saturated, else cap at bestKnown
        var nextCap = (step === 0) ? bestKnown : Math.max(200, Math.floor((bestKnown * 0.92) / 50) * 50);
        if (nextCap === currentCap) break;
        currentCap = nextCap;
        passesDone++;
        var px = extractBins(await queryDefIdWithCap(nextCap));
        lastRawCount = px.rawCount;
        if (px.bins.length) {
          allBins = px.bins.slice();
          if (px.bins[0] >= bestKnown && px.rawCount < 20) break;
          bestKnown = Math.min(bestKnown, px.bins[0]);
        } else {
          // No cheaper cards below nextCap -> previous bestKnown is confirmed lowest!
          lastRawCount = 0;
          break;
        }
      }
    } catch (e) {
      var code = getSafetyErrorCode(e);
      if (code) triggerSafetyShield(code, 'أثناء التحقق من سعر لاعب في Player Pick');
      return {
        verifiedPrice: 0,
        lowestBin: 0,
        secondBin: 0,
        medianTop3: 0,
        sampleCount: 0,
        confidence: 'error',
        isSnipeOutlier: false,
        note: 'تعذر التحقق من السعر (' + (code || 'خطأ شبكة') + ')'
      };
    }

    var result = S.computeVerifiedPriceFromBins(allBins, lastRawCount, passesDone);
    if (result.verifiedPrice > 0) {
      priceCache['def_' + defId] = { bin: result.verifiedPrice, ts: Date.now() };
      saveJson(PRICE_CACHE_KEY, priceCache);
    }
    return result;
  }

  /* Live Player Pick Screen & Controller Detector */
  function detectLivePlayerPickScreen() {
    var foundCtrl = null;
    var foundItems = [];
    var visited = new Set();

    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 8 || visited.has(node)) return;
      visited.add(node);
      var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : '';
      var maybeItems = node._pickItems || node.pickItems || node._items || node.options ||
                       (node._playerPick && (node._playerPick.items || node._playerPick.options));
      if ((/PlayerPick|ItemPick/i.test(cname) || node._playerPick || node.playerPick) && Array.isArray(maybeItems) && maybeItems.length >= 2) {
        foundCtrl = node;
        foundItems = maybeItems;
        return;
      }
      var nexts = [
        node.getCurrentViewController && node.getCurrentViewController(),
        node.getPresentedViewController && node.getPresentedViewController(),
        node.getCurrentController && node.getCurrentController(),
        node._navigationController,
        node.navigationController,
        node._currentController
      ];
      if (Array.isArray(node.childViewControllers)) nexts = nexts.concat(node.childViewControllers);
      for (var i = 0; i < nexts.length; i++) {
        if (!foundCtrl) walk(nexts[i], depth + 1);
      }
    }

    try {
      if (typeof window.getAppMain === 'function') {
        walk(window.getAppMain().getRootViewController(), 0);
      }
    } catch (e) {}

    var domNodes = document.querySelectorAll(
      '.ut-player-pick-view .listFUTItem, .ut-player-pick-view .player-pick-item, ' +
      '.ut-item-pick-view .listFUTItem, [class*="player-pick"] .listFUTItem, [class*="item-pick"] .entityContainer'
    );

    if (foundItems.length >= 2) {
      return {
        active: true,
        source: 'controller',
        ctrl: foundCtrl,
        items: foundItems,
        domNodes: Array.prototype.slice.call(domNodes || [])
      };
    }

    if (domNodes && domNodes.length >= 2) {
      var domItems = [];
      for (var d = 0; d < domNodes.length; d++) {
        var el = domNodes[d];
        var nm = (el.querySelector('.name') && el.querySelector('.name').textContent.trim()) || ('خيار #' + (d + 1));
        var rt = parseInt((el.querySelector('.rating') && el.querySelector('.rating').textContent.trim()) || '0', 10) || 0;
        var matched = findClubItemByNameAndRating(nm, rt);
        domItems.push(matched ? Object.assign({}, matched, { __domOnly: false }) : {
          id: 'dom_pick_' + d,
          name: nm,
          rating: rt,
          rareflag: el.className.indexOf('special') !== -1 ? 3 : 1,
          __domOnly: true
        });
      }
      return {
        active: true,
        source: 'dom',
        ctrl: null,
        items: domItems,
        domNodes: Array.prototype.slice.call(domNodes)
      };
    }

    return { active: false, source: 'none', ctrl: null, items: [], domNodes: [] };
  }

  /* Fetch Pending Player Pick directly from REAL EA API (requestPendingPlayerPickItemSelection) */
  async function fetchPendingPlayerPicksFromEA() {
    try {
      if (window.services && window.services.Item && typeof window.services.Item.requestPendingPlayerPickItemSelection === 'function') {
        var res = await observeToPromise(window.services.Item.requestPendingPlayerPickItemSelection(), 12000);
        var items = extractItemsArray(res);
        if (items.length >= 2) {
          return { active: true, source: 'api', ctrl: null, items: items, domNodes: [] };
        }
      }
    } catch (e) {}
    return null;
  }

  /* Select Winning Player Pick Option using REAL EA API (confirmPlayerPickItemSelection) + Visual Tap Fallback */
  async function selectPlayerPickOption(pickCtx, chosenIndex, chosenItem) {
    if (!pickCtx || chosenIndex < 0) return false;
    var ctrl = pickCtx.ctrl;

    // 1) Try REAL FC 27 EA API: window.services.Item.confirmPlayerPickItemSelection
    try {
      var pickSvc = (window.services && window.services.Item) ? window.services.Item : null;
      if (pickSvc && typeof pickSvc.confirmPlayerPickItemSelection === 'function' && chosenItem) {
        var params = parseFnParamNames(pickSvc.confirmPlayerPickItemSelection);
        var pArgs = [];
        if (params.length === 1) {
          var p0 = params[0].toLowerCase();
          pArgs = [p0.indexOf('id') !== -1 ? (Number(S.getItemId(chosenItem)) || S.getItemId(chosenItem)) : chosenItem];
        } else if (params.length >= 2) {
          pArgs = [chosenItem, chosenIndex];
        } else {
          pArgs = [chosenItem];
        }
        await observeToPromise(pickSvc.confirmPlayerPickItemSelection.apply(pickSvc, pArgs), 14000);
        logDiag('تم تأكيد اختيار Player Pick عبر confirmPlayerPickItemSelection ✓');
        return true;
      }
    } catch (e) {
      logDiag('confirmPlayerPickItemSelection fallback: ' + (e && e.message ? e.message : String(e)));
    }

    // 2) Try controller direct select method
    try {
      if (ctrl && typeof ctrl.selectItem === 'function') {
        ctrl.selectItem(chosenItem, chosenIndex);
        await sleep(500);
      }
    } catch (e) {}

    // 3) Visual DOM touch tap + confirm button
    try {
      var nodes = pickCtx.domNodes || [];
      if (nodes[chosenIndex]) {
        nodes[chosenIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
        triggerEaTap(nodes[chosenIndex]);
        await sleep(550);
        var confirmBtns = document.querySelectorAll('.ut-player-pick-view .btn-standard.call-to-action, [class*="player-pick"] button.call-to-action, .ut-item-pick-view button.call-to-action');
        for (var b = 0; b < confirmBtns.length; b++) {
          if (isButtonClickable(confirmBtns[b])) {
            triggerEaTap(confirmBtns[b]);
            await sleep(600);
            return true;
          }
        }
        return true;
      }
    } catch (e) {}

    return false;
  }

  /* Live EA Controller & DOM Inspector (1-Click Diagnostic Dump) */
  function inspectLiveScreen() {
    var report = {
      version: VERSION,
      ts: new Date().toISOString(),
      hasServices: hasEAServices(),
      sbcMethods: (window.services && window.services.SBC) ? getAllMethods(window.services.SBC) : [],
      itemMethods: (window.services && window.services.Item) ? getAllMethods(window.services.Item) : [],
      storeMethods: (window.services && window.services.Store) ? getAllMethods(window.services.Store) : [],
      controllers: [],
      activeChallengeKeys: [],
      visibleViews: []
    };

    try {
      var visited = new Set();
      function walkInspect(node, depth) {
        if (!node || typeof node !== 'object' || depth > 16 || visited.has(node)) return;
        visited.add(node);
        var cname = (node.constructor && node.constructor.name) ? String(node.constructor.name) : 'Object';
        var fnKeys = Object.keys(Object.getPrototypeOf(node) || {}).filter(function (k) {
          return /sbc|submit|exchange|pick|select|save|stream|score/i.test(k);
        }).slice(0, 15);
        if (/Controller|View/i.test(cname)) {
          report.controllers.push({ name: cname, methods: fnKeys });
        }
        var ext = extractChallengeAndSetFromNode(node);
        if (ext && ext.ch && !report.activeChallengeKeys.length) {
          report.activeChallengeKeys = Object.keys(ext.ch).slice(0, 30);
          try {
            var rList = ext.ch.eligibilityRequirements || ext.ch.requirements || [];
            report.rawRequirements = rList.map(function (r) {
              var col = null;
              try {
                if (r.kvPairs && r.kvPairs._collection) col = r.kvPairs._collection;
                else if (r._kvPairs && r._kvPairs._collection) col = r._kvPairs._collection;
                else if (r.kvPairs) col = r.kvPairs;
              } catch (e) {}
              return {
                type: r.type || r.requirementType || r.eligibilityKey || '',
                scope: r.scope !== undefined ? r.scope : (r.operator || r.eligibilityScope || ''),
                count: r.count !== undefined ? r.count : (r.eligibilityValue !== undefined ? r.eligibilityValue : r.value),
                kv: col,
                desc: (typeof r.getDescription === 'function' ? r.getDescription() : '') || r.description || ''
              };
            });
          } catch (e) {}
        }
        if (/OneClickSBC|SquadOverview/i.test(cname)) {
          report.activeCtrlProps = Object.keys(node).slice(0, 35);
          var vm = node.viewModel || node._viewModel;
          if (vm && typeof vm === 'object') {
            report.viewModelProps = Object.keys(vm).slice(0, 35);
            report.viewModelMethods = getAllMethods(vm).slice(0, 35);
          }
          report.signatures = {
            submitOneClickChallenge: (window.services && window.services.SBC && window.services.SBC.submitOneClickChallenge) ? Function.prototype.toString.call(window.services.SBC.submitOneClickChallenge).slice(0, 260) : '',
            submitChallenge: (window.services && window.services.SBC && window.services.SBC.submitChallenge) ? Function.prototype.toString.call(window.services.SBC.submitChallenge).slice(0, 260) : '',
            confirmPlayerPick: (window.services && window.services.Item && window.services.Item.confirmPlayerPickItemSelection) ? Function.prototype.toString.call(window.services.Item.confirmPlayerPickItemSelection).slice(0, 220) : ''
          };
        }
        var nexts = [];
        try { if (typeof node.getPresentedViewController === 'function') nexts.push(node.getPresentedViewController()); } catch (e) {}
        try { if (typeof node.getCurrentViewController === 'function') nexts.push(node.getCurrentViewController()); } catch (e) {}
        try { if (typeof node.getCurrentController === 'function') nexts.push(node.getCurrentController()); } catch (e) {}
        nexts.push(node.selectedViewController, node._selectedViewController, node._navigationController, node.navigationController, node._currentController);
        if (Array.isArray(node.viewControllers) && node.viewControllers.length) {
          for (var vi1 = node.viewControllers.length - 1; vi1 >= 0; vi1--) nexts.push(node.viewControllers[vi1]);
        }
        if (Array.isArray(node._viewControllers) && node._viewControllers.length) {
          for (var vi2 = node._viewControllers.length - 1; vi2 >= 0; vi2--) nexts.push(node._viewControllers[vi2]);
        }
        if (Array.isArray(node.childViewControllers)) nexts = nexts.concat(node.childViewControllers);
        if (Array.isArray(node._childViewControllers)) nexts = nexts.concat(node._childViewControllers);
        for (var i = 0; i < nexts.length; i++) walkInspect(nexts[i], depth + 1);
      }
      if (typeof window.getAppMain === 'function') walkInspect(window.getAppMain().getRootViewController(), 0);
    } catch (e) {}

    try {
      var views = document.querySelectorAll('[class*="ut-"][class*="-view"]');
      var seenCls = {};
      for (var v = 0; v < views.length && report.visibleViews.length < 18; v++) {
        if (!isElementVisible(views[v])) continue;
        var cls = String(views[v].className || '').trim();
        if (cls && !seenCls[cls]) { seenCls[cls] = true; report.visibleViews.push(cls); }
      }
    } catch (e) {}

    report.signatures = report.signatures || {
      initiateOneClickChallenge: (window.services && window.services.SBC && window.services.SBC.initiateOneClickChallenge) ? Function.prototype.toString.call(window.services.SBC.initiateOneClickChallenge).slice(0, 260) : '',
      submitOneClickChallenge: (window.services && window.services.SBC && window.services.SBC.submitOneClickChallenge) ? Function.prototype.toString.call(window.services.SBC.submitOneClickChallenge).slice(0, 260) : '',
      saveChallenge: (window.services && window.services.SBC && window.services.SBC.saveChallenge) ? Function.prototype.toString.call(window.services.SBC.saveChallenge).slice(0, 220) : '',
      submitChallenge: (window.services && window.services.SBC && window.services.SBC.submitChallenge) ? Function.prototype.toString.call(window.services.SBC.submitChallenge).slice(0, 260) : '',
      confirmPlayerPick: (window.services && window.services.Item && window.services.Item.confirmPlayerPickItemSelection) ? Function.prototype.toString.call(window.services.Item.confirmPlayerPickItemSelection).slice(0, 220) : ''
    };
    report.homeStatus = {
      route: getActiveRouteInfo(),
      debug: runtime.homeDebug,
      widgetMounted: Boolean(document.getElementById('o7fc-home-widget')),
      feedUpdatedAt: (runtime.homeFeed && runtime.homeFeed.updatedAt) || 0,
      feedSetsCount: (runtime.homeFeed && runtime.homeFeed.setsCount) || 0,
      feedLoading: Boolean(runtime.homeFeedLoading),
      feedError: runtime.homeFeedLastErr || '',
      inPageOverlays: Store.cfg.inPageOverlays !== false,
      navTabs: Array.prototype.slice.call(document.querySelectorAll('.ut-tab-bar-item, .ut-tab-bar button')).map(function (b) {
        return { id: b.id || '', cls: String(b.className || ''), text: (b.textContent || '').replace(/\s+/g, ' ').trim() };
      })
    };
    try {
      var loanSample = (runtime.clubItems || []).find(function (x) { return x && (x.loans >= 0 || x.loansInfo || S.isLoan(x)); });
      if (loanSample) {
        report.sampleLoanCheck = {
          name: S.getItemName(loanSample),
          loans: loanSample.loans,
          discardValue: loanSample.discardValue,
          hasLoansInfo: Boolean(loanSample.loansInfo),
          detectedAsLoan: S.isLoan(loanSample)
        };
      }
    } catch (e) {}
    var textOut = JSON.stringify(report, null, 2);
    logDiag('Controller Inspector: ' + report.controllers.map(function (c) { return c.name; }).join(' → '));
    var copied = false;
    if (Native && typeof Native.copyToClipboard === 'function') {
      try { copied = Native.copyToClipboard('O7FC Live Screen Inspector', textOut); } catch (e) {}
    }
    setNotice('ok', '🔬 تم فحص الشاشة (' + report.controllers.length + ' Controllers · ' + report.sbcMethods.length + ' دالة SBC)' + (copied ? ' وتم نسخ التقرير للحافظة ✓' : ''));
    return report;
  }

  function findClubItemByNameAndRating(name, rating) {
    var lower = String(name || '').toLowerCase();
    var sources = runtime.clubItems || [];
    if (!sources.length && window.repositories && window.repositories.Item && window.repositories.Item.club && window.repositories.Item.club.items) {
      try { sources = window.repositories.Item.club.items.values() || []; } catch (e) {}
    }
    for (var i = 0; i < sources.length; i++) {
      var it = sources[i];
      if (!it || S.getItemRating(it) !== rating) continue;
      var n = S.getItemName(it).toLowerCase();
      if (n === lower || n.indexOf(lower) !== -1 || lower.indexOf(n) !== -1) {
        return it;
      }
    }
    return null;
  }

  var priceQueue = [];
  var priceQueueBusy = false;

  function scanClubCardsForPrices() {
    if (!cfg.showClubPrices || cfg.safePriceMode === 'off') return;
    if (runtime.running || runtime.softbanUntil > Date.now()) return;
    if (isOneClickSbcVisible() || isNormalPitchVisible()) return;

    var rows = document.querySelectorAll('.listFUTItem:not([data-o7fc-priced="1"])');
    for (var ri = 0; ri < rows.length; ri++) {
      if (rows[ri].closest && rows[ri].closest('.ut-one-click-sbc-work-area-view, .ut-squad-slot-dock-view, .ut-sbc-challenge-details-view')) {
        rows[ri].setAttribute('data-o7fc-priced', '1');
      }
    }
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      row.setAttribute('data-o7fc-priced', '1');
      var nameEl = row.querySelector('.name');
      var ratingEl = row.querySelector('.rating');
      if (!nameEl || !ratingEl) continue;

      var name = nameEl.textContent.trim();
      var rating = parseInt(ratingEl.textContent.trim(), 10) || 0;
      var matchedItem = findClubItemByNameAndRating(name, rating);
      var defId = matchedItem ? S.getDefId(matchedItem) : '';
      var key = defId ? ('def_' + defId) : (name + '_' + rating);

      var badge = document.createElement('span');
      badge.className = 'o7-price-badge';

      var isUntradeableCard = matchedItem ? !S.isTradeable(matchedItem) : false;
      if (isUntradeableCard) {
        var itemPts = S.getItemSbcScore(matchedItem);
        badge.textContent = 'غير قابل للبيع · ' + itemPts.toLocaleString() + ' نقطة';
        badge.style.opacity = '0.9';
        badge.onclick = (function (pName) {
          return function (e) {
            e.stopPropagation();
            openExternalUrl('https://www.fut.gg/players/?search=' + encodeURIComponent(pName));
          };
        })(name);
      } else {
        var cached = priceCache[key];
        if (cached && (Date.now() - cached.ts) < 1800000) {
          badge.textContent = cached.bin > 0 ? (cached.bin.toLocaleString() + ' كوين') : 'FUT.GG ↗';
          badge.onclick = (function (pName) {
            return function (e) {
              e.stopPropagation();
              openExternalUrl('https://www.fut.gg/players/?search=' + encodeURIComponent(pName));
            };
          })(name);
        } else if (cfg.safePriceMode === 'tap') {
          badge.textContent = defId ? '🔍 فحص السعر' : 'FUT.GG ↗';
          badge.onclick = (function (pDefId, pKey, pName, bEl) {
            return async function (e) {
              e.stopPropagation();
              if (!pDefId) {
                openExternalUrl('https://www.fut.gg/players/?search=' + encodeURIComponent(pName));
                return;
              }
              bEl.textContent = 'جاري الفحص...';
              try {
                var bin = await searchMarketLowestBinByDefId(pDefId);
                priceCache[pKey] = { bin: bin, ts: Date.now() };
                saveJson(PRICE_CACHE_KEY, priceCache);
                bEl.textContent = bin > 0 ? (bin.toLocaleString() + ' كوين') : 'FUT.GG ↗';
                bEl.onclick = function (ev) {
                  ev.stopPropagation();
                  openExternalUrl('https://www.fut.gg/players/?search=' + encodeURIComponent(pName));
                };
              } catch (err) {
                var code = getSafetyErrorCode(err);
                if (code) triggerSafetyShield(code, 'أثناء فحص سعر لاعب');
                bEl.textContent = 'FUT.GG ↗';
              }
            };
          })(defId, key, name, badge);
        } else {
          if (defId && priceQueue.length < 12) {
            badge.textContent = 'جاري الفحص...';
            priceQueue.push({ key: key, defId: defId, badge: badge });
          } else {
            badge.textContent = 'FUT.GG ↗';
          }
          badge.onclick = (function (pName) {
            return function (e) {
              e.stopPropagation();
              openExternalUrl('https://www.fut.gg/players/?search=' + encodeURIComponent(pName));
            };
          })(name);
        }
      }

      var host = row.querySelector('.entityContainer') || row;
      host.appendChild(badge);

      if (matchedItem) {
        var mId = S.getItemId(matchedItem);
        var mDef = S.getDefId(matchedItem);
        if (mId && !host.querySelector('.o7-quick-lock-btn')) {
          var isLk = (cfg.lockedIds || []).indexOf(mId) !== -1 || (cfg.lockedIds || []).indexOf(mDef) !== -1;
          var lkBtn = document.createElement('button');
          lkBtn.type = 'button';
          lkBtn.className = 'o7-quick-lock-btn' + (isLk ? ' locked' : '');
          lkBtn.textContent = isLk ? '🔒' : '🔓';
          lkBtn.title = isLk ? 'Unlock player' : 'Lock player from SBCs';
          lkBtn.onclick = (function (pid, pnm, bLock) {
            return function (ev) {
              ev.stopPropagation();
              var iPos = (cfg.lockedIds || []).indexOf(pid);
              if (iPos === -1) {
                cfg.lockedIds.push(pid);
                bLock.classList.add('locked');
                bLock.textContent = '🔒';
                setNotice('ok', '🔒 تم قفل ' + pnm + ' لحمايته من كل التحديات.');
              } else {
                cfg.lockedIds.splice(iPos, 1);
                bLock.classList.remove('locked');
                bLock.textContent = '🔓';
                setNotice('ok', '🔓 تم فك قفل ' + pnm + '.');
              }
              saveState();
            };
          })(mId, name, lkBtn);
          host.appendChild(lkBtn);
        }
      }
    }
    processPriceQueue();
  }

  async function processPriceQueue() {
    if (priceQueueBusy || !priceQueue.length || runtime.running || runtime.softbanUntil > Date.now()) return;
    priceQueueBusy = true;
    try {
      while (priceQueue.length && !runtime.running && runtime.softbanUntil <= Date.now()) {
        var task = priceQueue.shift();
        try {
          var bin = await searchMarketLowestBinByDefId(task.defId);
          priceCache[task.key] = { bin: bin, ts: Date.now() };
          saveJson(PRICE_CACHE_KEY, priceCache);
          task.badge.textContent = bin > 0 ? (bin.toLocaleString() + ' كوين') : 'FUT.GG ↗';
        } catch (e) {
          var code = getSafetyErrorCode(e);
          if (code) { triggerSafetyShield(code, 'أثناء فحص أسعار النادي'); priceQueue.length = 0; break; }
          task.badge.textContent = 'FUT.GG ↗';
        }
        await sleep(randBetween(1200, 1750));
      }
    } finally {
      priceQueueBusy = false;
    }
  }

  async function relistExpiredTransferList() {
    try {
      if (!window.services || !window.services.Item || typeof window.services.Item.relistExpiredAuctions !== 'function') {
        setNotice('warn', 'خدمة إعادة العرض غير متاحة حالياً — افتح Transfer List الأول.');
        return;
      }
      await observeToPromise(window.services.Item.relistExpiredAuctions(), 12000);
      addActivity({ type: 'market', title: 'إعادة عرض Transfer List', detail: 'تمت بنجاح' });
      setNotice('ok', 'تم إعادة عرض كل الكروت المنتهية في Transfer List بنجاح ✓');
    } catch (e) {
      setNotice('err', 'تعذر إعادة العرض: ' + (e && e.message ? e.message : 'حاول مرة تانية'));
    }
  }

  async function scanGalleryFromClub() {
    try {
      setNotice('ok', 'جاري فحص كروت ناديك لحساب الـ Gallery Sets والـ First Owner...');
      var data = await fetchClubAndStorageUnified(true);
      var allPlayers = (data.club || []).filter(function (x) { return x && S.isPlayerItem(x); });
      var loansExcluded = allPlayers.filter(function (x) { return S.isLoan(x); }).length;
      var items = allPlayers.filter(function (x) { return !S.isLoan(x); });
      var groups = {};
      var totalFO = 0;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (S.isFirstOwner(it)) totalFO++;
        var lId = S.getLeagueId(it);
        var cId = S.getClubId(it);
        var leagueKey = lId ? ('دوري #' + lId) : 'دوريات متنوعة';
        var clubKey = cId ? ('نادي #' + cId) : 'أندية متنوعة';
        var rarityKey = S.isPromoOrEventCard(it) ? ('حدث: ' + S.getCardTypeLabel(it)) : ('أساسي: ' + S.getCardTypeLabel(it));
        [leagueKey, clubKey, rarityKey].forEach(function (k) {
          if (!groups[k]) groups[k] = [];
          groups[k].push(it);
        });
      }

      var sets = Object.keys(groups).map(function (key) {
        var sc = S.scoreGallerySet(groups[key]);
        var graded = cfg.gradedSets[key] || null;
        return Object.assign({ key: key, graded: graded }, sc);
      });

      sets.sort(function (a, b) { return b.estTokens - a.estTokens || b.totalScore - a.totalScore; });
      runtime.gallerySets = sets.slice(0, 45);
      var ready = runtime.gallerySets.filter(function (s) { return !s.graded || s.grade !== s.graded; });
      var estTok = ready.reduce(function (sum, s) { return sum + s.estTokens; }, 0);

      var ownedDefIds = {};
      var cardGrid = [];
      for (var ci = 0; ci < items.length; ci++) {
        var cIt = items[ci];
        var dId = S.getDefId(cIt);
        if (!dId || ownedDefIds[dId]) continue;
        ownedDefIds[dId] = true;
        var hp = getHybridCardPrice(cIt);
        cardGrid.push({
          defId: dId,
          assetId: String(cIt.assetId || cIt._assetId || ''),
          imgUrl: getCardImageUrl(cIt),
          name: S.getItemName(cIt),
          rating: S.getItemRating(cIt),
          pos: (S.getPositions(cIt)[0] || 'CM'),
          cardType: S.getCardTypeLabel(cIt),
          firstOwner: S.isFirstOwner(cIt),
          points: S.scoreItemForGallery(cIt),
          price: hp.price,
          status: 'have'
        });
      }

      var hist = cfg.gallerySeenHistory || {};
      Object.keys(hist).forEach(function (hKey) {
        if (ownedDefIds[hKey]) return;
        var h = hist[hKey];
        if (!h) return;
        if (/^(kit|kits|badge|badges|ball|balls|stadium|manager)\b/i.test(String(h.name || ''))) return;
        var cleanPos = S.normalizePosition(h.pos) || 'CM';
        cardGrid.push({
          defId: h.defId || hKey,
          assetId: h.assetId || '',
          imgUrl: h.assetId ? ('https://ratings-images-prod.ea.com/fc27/players/' + String(h.assetId).replace(/[^\d]/g, '') + '.png') : '',
          name: h.name || ('#' + hKey),
          rating: h.rating || 75,
          pos: cleanPos,
          cardType: h.cardType || 'Gold',
          firstOwner: Boolean(h.firstOwner),
          points: h.points || 90,
          price: (runtime.remotePrices && runtime.remotePrices[hKey]) || 0,
          status: 'had'
        });
      });

      cardGrid.sort(function (a, b) { return b.points - a.points || b.rating - a.rating; });
      runtime.galleryCards = cardGrid.slice(0, 120);

      var prevScores = cfg.galleryPrevSetScores || {};
      var overview = S.computeGalleryOverview(runtime.gallerySets, cardGrid, prevScores, cfg.galleryGoal);
      runtime.galleryOverview = overview;

      var nextScores = {};
      runtime.gallerySets.forEach(function (s) { nextScores[s.key] = s.totalScore; });
      cfg.galleryPrevSetScores = nextScores;
      cfg.galleryLastSyncTs = Date.now();
      saveState();

      runtime.gallerySummary = {
        setsCount: runtime.gallerySets.length,
        readyCount: ready.length,
        estTokens: estTok,
        firstOwnerCount: totalFO,
        haveCount: Object.keys(ownedDefIds).length,
        hadCount: cardGrid.length - Object.keys(ownedDefIds).length,
        loansExcluded: loansExcluded
      };
      setNotice('ok', 'تم فحص ' + items.length + ' لاعب (استُبعد ' + loansExcluded + ' إعارة) · Level ' + overview.level + ' · جاهز للتقييم: ' + ready.length + ' Set (~' + estTok + ' توكن).');
    } catch (e) {
      setNotice('err', e.message || 'تعذر قراءة كروت النادي.');
    }
  }

  function applyMarketFilterPrice(maxBuyNow, note) {
    var filled = false;
    try {
      var inputs = document.querySelectorAll('input.ut-number-input-control, .ut-market-search-filters-view input.numericInput');
      if (inputs && inputs.length >= 2) {
        var maxBuyEl = inputs[inputs.length - 1];
        maxBuyEl.focus();
        maxBuyEl.value = String(maxBuyNow);
        maxBuyEl.dispatchEvent(new Event('input', { bubbles: true }));
        maxBuyEl.dispatchEvent(new Event('change', { bubbles: true }));
        filled = true;
      }
    } catch (e) {}
    setNotice(filled ? 'ok' : 'warn', filled
      ? 'تم تعبئة أقصى سعر شراء (' + maxBuyNow.toLocaleString() + ' كوين). ' + (note || '')
      : 'افتح شاشة Transfer Market → Search Players الأول ودوس تطبيق الفلتر.');
  }

  function runEaDiagnostics() {
    var s = window.services || {};
    var sbcKeys = s.SBC ? Object.keys(s.SBC).filter(function (k) { return typeof s.SBC[k] === 'function'; }) : [];
    var summary = [
      'O7FC v' + VERSION,
      'EA Services: ' + (hasEAServices() ? 'متصل ✓' : 'غير متصل'),
      'SBC: ' + (s.SBC ? ('متاح (' + sbcKeys.length + ' دالة)') : 'غير متاح'),
      'النادي: ' + runtime.clubItems.length + ' | Storage: ' + runtime.storageItems.length,
      'التشكيلة النشطة المحمية: ' + Math.floor(runtime.activeSquadIds.length / 2),
      'درع الأحداث: ' + (cfg.blockEventCards ? 'مفعّل 🛡️' : 'مفتوح ⚠️')
    ];
    logDiag(summary.join(' | '));
    setNotice('ok', summary.join(' · '));
  }

  function exportConfigJson() {
    return JSON.stringify({
      app: 'O7FC',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      cfg: cfg,
      watchlist: watchlist
    }, null, 2);
  }

  function importConfigJson(rawText) {
    var parsed = JSON.parse(rawText);
    var incomingCfg = parsed.cfg || parsed;
    if (!incomingCfg || typeof incomingCfg !== 'object') throw new Error('صيغة JSON غير صحيحة');
    Object.assign(cfg, defaultConfig, incomingCfg, { schemaVersion: 6 });
    saveState();
    if (Array.isArray(parsed.watchlist) && parsed.watchlist.length) {
      watchlist.length = 0;
      parsed.watchlist.forEach(function (w) { watchlist.push(w); });
      saveWatchlist();
    }
    return true;
  }

  root.O7FCStore = {
    VERSION: VERSION,
    Native: Native,
    cfg: cfg,
    PRESETS: PRESETS,
    watchlist: watchlist,
    runtime: runtime,
    saveState: saveState,
    saveWatchlist: saveWatchlist,
    logDiag: logDiag,
    addActivity: addActivity,
    setNotice: setNotice,
    trText: trText,
    exportConfigJson: exportConfigJson,
    importConfigJson: importConfigJson
  };

  root.O7FCApi = {
    sleep: sleep,
    randBetween: randBetween,
    openExternalUrl: openExternalUrl,
    getSelectors: getSelectors,
    hasEAServices: hasEAServices,
    observeToPromise: observeToPromise,
    extractItemsArray: extractItemsArray,
    getSafetyErrorCode: getSafetyErrorCode,
    triggerSafetyShield: triggerSafetyShield,
    getSoftbanStats: getSoftbanStats,
    recordSubmitAndCheckHourlyCap: recordSubmitAndCheckHourlyCap,
    fetchActiveEvolutionIds: fetchActiveEvolutionIds,
    onRemotePricesLoaded: onRemotePricesLoaded,
    getHybridCardPrice: getHybridCardPrice,
    openInAppPriceViewer: openInAppPriceViewer,
    recordLastSbcTemplate: recordLastSbcTemplate,
    getLastSbcTemplate: getLastSbcTemplate,
    saveUserTemplate: saveUserTemplate,
    deleteUserTemplate: deleteUserTemplate,
    getActiveRouteInfo: getActiveRouteInfo,
    fetchHomeLiveFeed: fetchHomeLiveFeed,
    openEaSbcHubTile: openEaSbcHubTile,
    getActiveSquadSummary: getActiveSquadSummary,
    isHourlyCapReached: isHourlyCapReached,
    syncCoins: syncCoins,
    fetchActiveSquadIds: fetchActiveSquadIds,
    fetchClubAndStorageUnified: fetchClubAndStorageUnified,
    buildDeduplicatedPool: buildDeduplicatedPool,
    consumeItemsFromCache: consumeItemsFromCache,
    invalidateClubCache: invalidateClubCache,
    getChallengesOfSet: getChallengesOfSet,
    loadChallengesForSet: loadChallengesForSet,
    ensureChallengeLoaded: ensureChallengeLoaded,
    fetchSbcSets: fetchSbcSets,
    resolveSetForChallenge: resolveSetForChallenge,
    detectActiveSbcChallengeFromScreen: detectActiveSbcChallengeFromScreen,
    getFillableSlotInfo: getFillableSlotInfo,
    readOpenSlotPositions: readOpenSlotPositions,
    readDomRequirementLines: readDomRequirementLines,
    readRequirementsWithAutoPeek: readRequirementsWithAutoPeek,
    getAllMethods: getAllMethods,
    isElementVisible: isElementVisible,
    isButtonClickable: isButtonClickable,
    triggerEaTap: triggerEaTap,
    isOneClickSbcVisible: isOneClickSbcVisible,
    isNormalPitchVisible: isNormalPitchVisible,
    detectPointsChallengeInfo: detectPointsChallengeInfo,
    extractPointsCardRules: extractPointsCardRules,
    findStreamlinedSubmitMethod: findStreamlinedSubmitMethod,
    searchMarketLowestBinByDefId: searchMarketLowestBinByDefId,
    verifyCardMarketPrice: verifyCardMarketPrice,
    detectLivePlayerPickScreen: detectLivePlayerPickScreen,
    isItemInAnySbcOrActiveSquad: isItemInAnySbcOrActiveSquad,
    selectItemsViaOneClickViewModel: selectItemsViaOneClickViewModel,
    ensureOneClickInitiated: ensureOneClickInitiated,
    invokeNormalSubmitAdaptive: invokeNormalSubmitAdaptive,
    invokeOneClickSubmit: invokeOneClickSubmit,
    fetchPendingPlayerPicksFromEA: fetchPendingPlayerPicksFromEA,
    selectPlayerPickOption: selectPlayerPickOption,
    inspectLiveScreen: inspectLiveScreen,
    formatRequirementsSummary: formatRequirementsSummary,
    extractRequirements: extractRequirements,
    verifyChallengeWithEA: verifyChallengeWithEA,
    snapshotCurrentPacks: snapshotCurrentPacks,
    openOnlyNewRewardPacksNoAnimation: openOnlyNewRewardPacksNoAnimation,
    runLiveMarketScan: runLiveMarketScan,
    scanClubCardsForPrices: scanClubCardsForPrices,
    relistExpiredTransferList: relistExpiredTransferList,
    scanGalleryFromClub: scanGalleryFromClub,
    getCardImageUrl: getCardImageUrl,
    cleanUnassignedPile: cleanUnassignedPile,
    applyMarketFilterPrice: applyMarketFilterPrice,
    runEaDiagnostics: runEaDiagnostics
  };
})(typeof window !== 'undefined' ? window : globalThis);
