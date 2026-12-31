/* O7FC v8.0.0 PRO Auto-SBC, Continuous Grind Loop, Fodder Upgrade Ladder, Session Recap & Smart Player Pick Engine */
(function (root) {
  'use strict';

  if (root.__O7FC_RUNNER_V5__) return;
  root.__O7FC_RUNNER_V5__ = true;

  var S = root.O7FCSolver;
  var Store = root.O7FCStore;
  var Api = root.O7FCApi;

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function trText(text) {
    return (Store && typeof Store.trText === 'function') ? Store.trText(text) : text;
  }

  function syncUI() {
    if (root.O7FCUi && typeof root.O7FCUi.updateRunnerUI === 'function') {
      root.O7FCUi.updateRunnerUI();
    }
  }

  function openUiModal(tab) {
    if (root.O7FCUi && typeof root.O7FCUi.openModal === 'function') {
      root.O7FCUi.openModal(tab || 'sbc');
    }
  }

  function makeSessionStats(mode, title) {
    return {
      mode: mode || 'sbc',
      title: title || 'O7FC Session',
      startedAt: Date.now(),
      loopsDone: 0,
      packsOpened: 0,
      picksOpened: 0,
      movedToClub: 0,
      dupesToStorage: 0,
      movedToTransfer: 0,
      topPulls: [],
      hit: null,
      stopReason: ''
    };
  }

  function recordPullsToSession(stats, pulls) {
    if (!stats || !Array.isArray(pulls)) return;
    for (var i = 0; i < pulls.length; i++) {
      stats.topPulls.push(pulls[i]);
    }
    stats.topPulls.sort(function (a, b) {
      if (Boolean(a.isHit) !== Boolean(b.isHit)) return a.isHit ? -1 : 1;
      return (b.rating || 0) - (a.rating || 0);
    });
    if (stats.topPulls.length > 6) stats.topPulls.length = 6;
  }

  function showSessionRecapModal(stats) {
    if (!stats) return;
    Store.runtime.lastSessionRecap = stats;
    var ov = document.createElement('div');
    ov.className = 'o7-preview-overlay';
    ov.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

    var hitBanner = stats.hit
      ? '<div class="o7-notice ok">🌟 <b>سحبة قوية!</b> <bdi dir="ltr">' + escapeHtml(stats.hit.name) + ' (' + stats.hit.rating + ')</bdi> · ' + escapeHtml(stats.hit.reason || stats.hit.type || '') + '</div>'
      : '<div class="o7-notice warn">ℹ️ سبب التوقف: ' + escapeHtml(stats.stopReason || 'اكتملت الجلسة') + '</div>';

    var pullsHtml = (stats.topPulls || []).slice(0, 4).map(function (p) {
      return '<div class="o7-row o7-prev-row">' +
        '<span>' + (p.isHit ? '🌟 ' : '') + '<bdi dir="ltr"><b>' + escapeHtml(p.name) + '</b></bdi> <span class="o7-muted">(' + escapeHtml(p.type || '') + ')</span></span>' +
        '<span class="o7-mono o7-pill ' + (p.isHit ? 'good' : '') + '">' + p.rating + '</span>' +
      '</div>';
    }).join('');

    ov.innerHTML =
      '<div class="o7-card o7-prev-card">' +
        '<div class="o7-card-title"><span>📊 ملخص الجلسة (Session Recap)</span><span class="o7-pill indigo">' + escapeHtml(stats.mode.toUpperCase()) + '</span></div>' +
        hitBanner +
        '<div class="o7-stat-row">' +
          '<div class="o7-stat"><div class="val">' + stats.loopsDone + '</div><div class="lbl">تحديات نُفذت</div></div>' +
          '<div class="o7-stat"><div class="val">' + (stats.packsOpened + stats.picksOpened) + '</div><div class="lbl">باكات / Picks</div></div>' +
          '<div class="o7-stat"><div class="val">' + stats.dupesToStorage + '</div><div class="lbl">مكرر لـ Storage</div></div>' +
        '</div>' +
        '<div class="o7-muted">نُقل للنادي: <b>' + stats.movedToClub + '</b> · نُقل للانتقالات: <b>' + stats.movedToTransfer + '</b></div>' +
        (pullsHtml ? ('<div class="o7-card-title" style="font-size:12px;"><span>🏆 أعلى السحبات</span></div><div class="o7-prev-list">' + pullsHtml + '</div>') : '') +
        '<button class="o7-btn o7-btn-primary" style="width:100%;" id="o7-recap-close" type="button">تمام ✓</button>' +
      '</div>';

    document.body.appendChild(ov);
    ov.querySelector('#o7-recap-close').onclick = function () { ov.remove(); };
  }

  function renderEaPitchLive(chObj, ctrlObj) {
    try {
      if (chObj && chObj.squad) {
        if (typeof chObj.squad.calculateRating === 'function') chObj.squad.calculateRating();
        if (typeof chObj.squad.calculateChemistry === 'function') chObj.squad.calculateChemistry();
        if (chObj.squad.onChange && typeof chObj.squad.onChange.notify === 'function') chObj.squad.onChange.notify(chObj.squad);
      }
      if (chObj && chObj.onDataChange && typeof chObj.onDataChange.notify === 'function') {
        chObj.onDataChange.notify(chObj);
      }
      if (ctrlObj) {
        if (typeof ctrlObj._renderSquad === 'function') ctrlObj._renderSquad();
        if (typeof ctrlObj.updateSquad === 'function') ctrlObj.updateSquad();
        if (typeof ctrlObj.refresh === 'function') ctrlObj.refresh();
        var view = (typeof ctrlObj.getView === 'function' ? ctrlObj.getView() : null) || ctrlObj.view;
        if (view && typeof view.render === 'function') view.render();
        if (ctrlObj._squadView && typeof ctrlObj._squadView.render === 'function') ctrlObj._squadView.render();
        if (ctrlObj._pitchView && typeof ctrlObj._pitchView.render === 'function') ctrlObj._pitchView.render();
      }
    } catch (e) {}
  }

  function updatePointsVisualHud(visible, selectedCount, batchMax, ptsAdded, targetPts, note) {
    var hud = document.getElementById('o7fc-points-hud');
    if (!visible) {
      if (hud) hud.remove();
      return;
    }
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'o7fc-points-hud';
      document.body.appendChild(hud);
    }
    hud.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
    hud.innerHTML = trText(
      '<div class="o7-row"><b>🎯 تحديد لاعبي تحدي النقط</b><span class="o7-pill good">' + selectedCount + ' / ' + batchMax + ' لاعب</span></div>' +
      '<div class="o7-muted">النقط المحددة: <b class="o7-mono" style="color:var(--o7-accent-bright);">' + ptsAdded.toLocaleString() + '</b> / ' + targetPts.toLocaleString() + (note ? (' · <bdi dir="ltr">' + escapeHtml(note) + '</bdi>') : '') + '</div>'
    );
  }

  function clearPointsVisualHighlights() {
    var prev = document.querySelectorAll('.o7-points-selected');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('o7-points-selected');
    var tags = document.querySelectorAll('.o7-points-tag');
    for (var j = 0; j < tags.length; j++) tags[j].remove();
  }

  function isInsideO7UI(el) {
    return Boolean(el && el.closest && el.closest('#o7fc-backdrop, #o7fc-inpage-sbc, #o7fc-pill, #o7fc-top-badge, #o7fc-home-widget, #o7fc-points-hud, .o7-preview-overlay'));
  }

  function getButtonLabel(b) {
    if (!b) return '';
    var txt = (b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt && b.getAttribute) txt = (b.getAttribute('aria-label') || b.getAttribute('title') || '').trim();
    return txt;
  }

  function findDomButtonByText(patterns, scopeEl) {
    var rootNode = scopeEl || document;
    var btns = rootNode.querySelectorAll('button, .btn-standard, .ut-button-group button, [role="button"]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (isInsideO7UI(b)) continue;
      if (!Api.isButtonClickable(b)) continue;
      var txt = getButtonLabel(b);
      if (!txt) continue;
      for (var p = 0; p < patterns.length; p++) {
        if (patterns[p].test(txt)) return b;
      }
    }
    return null;
  }

  function findPrimaryActionButtonInScope(selectors, textPatterns) {
    var hit = findDomButtonByText(textPatterns);
    if (hit) return hit;
    for (var s = 0; s < selectors.length; s++) {
      var list = document.querySelectorAll(selectors[s]);
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        if (isInsideO7UI(b)) continue;
        if (Api.isButtonClickable(b)) return b;
      }
    }
    return null;
  }

  /* Poll & auto-tap EA confirmation/warning/reward dialogs (handles fixed-position modals & multi-step dialogs!) */
  async function waitAndClickConfirmDialogs(maxWaitMs, allowDismissOk) {
    var deadline = Date.now() + (maxWaitMs || 3200);
    var clicks = 0;
    var errorText = '';
    var positiveRe = /^(ok|yes|confirm|submit|exchange|claim|continue|send|got it|موافق|نعم|تأكيد|إرسال|تقديم|تبديل|استبدال|استلام|متابعة|حسناً|حسنا)$/i;
    var positiveLooseRe = /(confirm|submit|exchange|claim reward|send to club|تأكيد|تقديم|إرسال|تبديل|استلام)/i;
    var cancelRe = /^(cancel|no|back|close|إلغاء|الغاء|لا|رجوع|إغلاق|اغلاق)$/i;
    var errorRe = /(not eligible|cannot submit|failed|error occurred|something went wrong|captcha|too many|temporarily disabled|غير مؤهل|تعذر|حدث خطأ|فشل|كابتشا|تجاوزت)/i;

    while (Date.now() < deadline && clicks < 4) {
      var dlgs = document.querySelectorAll('.ea-dialog-view, .ut-dialog-view, .ut-modal-view, .dialog-body');
      var activeDlg = null;
      for (var d = dlgs.length - 1; d >= 0; d--) {
        if (!isInsideO7UI(dlgs[d]) && Api.isElementVisible(dlgs[d])) {
          activeDlg = dlgs[d];
          break;
        }
      }

      if (activeDlg) {
        var dlgTxt = (activeDlg.innerText || activeDlg.textContent || '').replace(/\s+/g, ' ').trim();
        if (errorRe.test(dlgTxt) && !/are you sure|هل أنت متأكد|warning|تحذير|untradeable|غير قابل للبيع/i.test(dlgTxt)) {
          errorText = dlgTxt.slice(0, 140);
          var errOk = findDomButtonByText([positiveRe], activeDlg);
          if (errOk) { Api.triggerEaTap(errOk); clicks++; }
          break;
        }

        var posBtn = null;
        var btns = activeDlg.querySelectorAll('button, .btn-standard');
        // 1) Prefer call-to-action button that isn't cancel
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          if (!Api.isButtonClickable(b)) continue;
          var lbl = getButtonLabel(b);
          if (cancelRe.test(lbl)) continue;
          if (b.classList.contains('call-to-action') && (positiveRe.test(lbl) || positiveLooseRe.test(lbl) || allowDismissOk)) {
            posBtn = b;
            break;
          }
        }
        // 2) Fallback: match positive text directly even without .call-to-action
        if (!posBtn) {
          posBtn = findDomButtonByText([positiveRe, positiveLooseRe], activeDlg);
        }
        if (posBtn) {
          Api.triggerEaTap(posBtn);
          clicks++;
          await Api.sleep(750);
          deadline = Math.max(deadline, Date.now() + 1400);
          continue;
        }
      } else if (clicks > 0) {
        break;
      }

      await Api.sleep(250);
    }

    return { clicks: clicks, errorText: errorText };
  }

  /* Full Auto-Submit via EA's Visible Submit/Exchange Button + Multi-Stage Confirm Polling */
  async function submitViaDomAndConfirm(selectors, textPatterns, maxWaitBtnMs) {
    var deadline = Date.now() + (maxWaitBtnMs || 2800);
    var targetBtn = null;
    while (Date.now() < deadline && !targetBtn) {
      targetBtn = findPrimaryActionButtonInScope(selectors, textPatterns);
      if (!targetBtn) await Api.sleep(250);
    }
    if (!targetBtn) {
      return { ok: false, reason: 'button_not_found' };
    }
    try { targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    await Api.sleep(150);
    Api.triggerEaTap(targetBtn);
    await Api.sleep(550);

    var dlgRes = await waitAndClickConfirmDialogs(3800, true);
    if (dlgRes.errorText) {
      return { ok: false, reason: dlgRes.errorText };
    }
    return { ok: true, clicks: dlgRes.clicks };
  }

  function readLiveOneClickScoreText() {
    var el = document.querySelector('.ut-one-click-sbc-header-view--score-value');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  async function visuallySelectPointsBatchOnScreen(batch, targetPoints, ctrlObj) {
    var rt = Store.runtime;
    clearPointsVisualHighlights();

    var workArea = document.querySelector('.ut-one-click-sbc-work-area-view') || document;
    var listItems = workArea.querySelectorAll('.listFUTItem');
    if (!listItems || listItems.length === 0) {
      var openBtn = findDomButtonByText([/exchange players|select players|add players|تبديل اللاعبين|اختر اللاعبين|إضافة لاعبين/i]);
      if (openBtn) {
        rt.currentStep = 'فتح قائمة اختيار اللاعبين...';
        syncUI();
        Api.triggerEaTap(openBtn);
        await Api.sleep(1300);
        workArea = document.querySelector('.ut-one-click-sbc-work-area-view') || document;
        listItems = workArea.querySelectorAll('.listFUTItem');
      }
    }

    if (!listItems || listItems.length === 0) {
      return { selectedCount: 0, selectedPoints: 0, domAvailable: false };
    }

    function normName(str) {
      return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    var targets = batch.items.map(function (it) {
      return {
        raw: it,
        id: S.getItemId(it),
        name: normName(S.getItemName(it)),
        rating: S.getItemRating(it),
        points: S.getItemSbcScore(it),
        picked: false
      };
    });

    var pickedCount = 0;
    var pickedPoints = 0;
    updatePointsVisualHud(true, 0, batch.count, 0, targetPoints, 'جاري التحديد داخل One-Click Work Area...');

    async function scanVisiblePages() {
      for (var page = 0; page < 8 && pickedCount < targets.length && !rt.stopRequested; page++) {
        var rows = (document.querySelector('.ut-one-click-sbc-work-area-view') || document).querySelectorAll('.listFUTItem');

        for (var r = 0; r < rows.length && pickedCount < targets.length && !rt.stopRequested; r++) {
          while (rt.paused && !rt.stopRequested) await Api.sleep(400);
          var row = rows[r];
          if (row.classList.contains('o7-points-selected') || row.classList.contains('selected') || !Api.isElementVisible(row)) continue;

          var nameEl = row.querySelector('.name');
          var ratingEl = row.querySelector('.rating');
          if (!nameEl || !ratingEl) continue;

          var rowName = normName(nameEl.textContent);
          var rowParts = rowName.split(' ');
          var rowLast = rowParts[rowParts.length - 1] || rowName;
          var rowRating = parseInt(ratingEl.textContent.trim(), 10) || 0;

          var matchIdx = -1;
          for (var t = 0; t < targets.length; t++) {
            if (targets[t].picked) continue;
            if (targets[t].rating !== rowRating) continue;
            var tn = targets[t].name;
            var tParts = tn.split(' ');
            var tLast = tParts[tParts.length - 1] || tn;
            if (tn === rowName || tn.indexOf(rowName) !== -1 || rowName.indexOf(tn) !== -1 || (rowLast.length >= 3 && rowLast === tLast)) {
              matchIdx = t;
              break;
            }
          }
          if (matchIdx === -1) continue;

          var targetItem = targets[matchIdx];
          var scoreBefore = readLiveOneClickScoreText();

          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          await Api.sleep(90);

          var tapTarget = row.querySelector('.entityContainer') || row;
          Api.triggerEaTap(tapTarget);
          await Api.sleep(160);

          var scoreAfter = readLiveOneClickScoreText();
          var eaSelected = row.classList.contains('selected') ||
                           Boolean(row.querySelector('.selected, input:checked')) ||
                           (scoreAfter && scoreAfter !== scoreBefore);
          if (!eaSelected) {
            Api.triggerEaTap(row);
            await Api.sleep(140);
          }

          targetItem.picked = true;
          pickedCount++;
          pickedPoints += targetItem.points;

          row.classList.add('o7-points-selected');
          var tag = document.createElement('span');
          tag.className = 'o7-points-tag';
          tag.textContent = '✓ +' + targetItem.points.toLocaleString();
          (row.querySelector('.entityContainer') || row).appendChild(tag);

          rt.currentStep = 'تحديد ' + S.getItemName(targetItem.raw) + ' (' + pickedCount + '/' + batch.count + ')';
          syncUI();
          updatePointsVisualHud(true, pickedCount, batch.count, pickedPoints, targetPoints, S.getItemName(targetItem.raw));
          await Api.sleep(Api.randBetween(160, 290));
        }

        if (pickedCount >= targets.length) break;

        var nextBtn = document.querySelector('.ut-one-click-sbc-work-area-view .flat.pagination.next:not(.disabled), .flat.pagination.next:not(.disabled), button.next:not(:disabled)');
        if (nextBtn && Api.isButtonClickable(nextBtn)) {
          Api.triggerEaTap(nextBtn);
          await Api.sleep(1100);
        } else {
          break;
        }
      }
    }

    await scanVisiblePages();

    if (pickedCount < targets.length && !rt.stopRequested) {
      var tabs = document.querySelectorAll('.ut-one-click-sbc-work-area-view .ut-tab-bar-item, .ut-one-click-sbc-work-area-view button[class*="tab"]');
      for (var tb = 0; tb < tabs.length && pickedCount < targets.length; tb++) {
        if (tabs[tb].classList.contains('selected') || !Api.isElementVisible(tabs[tb])) continue;
        Api.triggerEaTap(tabs[tb]);
        await Api.sleep(1100);
        await scanVisiblePages();
      }
    }

    try {
      if (ctrlObj && typeof ctrlObj._refreshSelectionControls === 'function') ctrlObj._refreshSelectionControls();
    } catch (e) {}

    return { selectedCount: pickedCount, selectedPoints: pickedPoints, domAvailable: true };
  }

  function showPreSubmitCard(params) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

      var bd = params.sourceBreakdown || { storage: 0, club: params.players.length, tradeable: 0, events: 0 };
      var checklistHtml = (params.checklist || []).map(function (c) {
        return '<span class="o7-chip ' + (c.met ? 'ok' : 'bad') + '">' +
          (c.met ? '✓ ' : '✕ ') + escapeHtml(c.label) + ': ' + escapeHtml(String(c.actual)) + ' (' + escapeHtml(String(c.required)) + ')' +
        '</span>';
      }).join('');

      var warningsHtml = '';
      if (params.hasUnknownReq) {
        warningsHtml += '<div class="o7-notice warn">⚠️ يوجد شرط جديد/غير متعرف عليه على الشاشة — راجع الشروط كويس قبل التأكيد.</div>';
      }
      if (params.costGuardTriggered) {
        warningsHtml += '<div class="o7-notice warn">💰 حارس الهدر: التكلفة التقديرية (' + params.totalCost.toLocaleString() + ' كوين) أعلى من حدك المحدد (' + Store.cfg.costGuardThreshold.toLocaleString() + ').</div>';
      }
      if (params.partialWarning) {
        warningsHtml += '<div class="o7-notice warn">⚠️ تحذير إرسال جزئي: الكروت المتاحة أقل من إجمالي النقط المطلوبة.</div>';
      }

      var rows = (params.players || []).slice(0, 35).map(function (p) {
        var tags = [];
        if (p.__o7Storage || p.inSbcStorage) tags.push('مخزن');
        if (S.isTradeable(p)) tags.push('قابل للبيع');
        if (S.isPromoOrEventCard(p)) tags.push(S.getCardTypeLabel(p));
        return '<div class="o7-row o7-prev-row">' +
          '<span><bdi dir="ltr"><b>' + escapeHtml(S.getItemName(p)) + '</b></bdi>' + (tags.length ? ' <span class="o7-muted">(' + escapeHtml(tags.join(' · ')) + ')</span>' : '') + '</span>' +
          '<span class="o7-mono o7-pill good">' + S.getItemRating(p) + '</span>' +
        '</div>';
      }).join('');
      if (params.players.length > 35) {
        rows += '<div class="o7-muted" style="text-align:center;padding:4px 0;">+ ' + (params.players.length - 35) + ' لاعب آخر...</div>';
      }

      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title">' +
            '<span>معاينة: <bdi dir="ltr">' + escapeHtml(params.title) + '</bdi></span>' +
            '<span class="o7-pill good">' + escapeHtml(params.badgeText) + '</span>' +
          '</div>' +
          warningsHtml +
          '<div class="o7-stat-row">' +
            '<div class="o7-stat"><div class="val">' + bd.storage + '</div><div class="lbl">من Storage</div></div>' +
            '<div class="o7-stat"><div class="val">' + bd.club + '</div><div class="lbl">من النادي</div></div>' +
            '<div class="o7-stat"><div class="val">' + bd.events + '</div><div class="lbl">كروت أحداث</div></div>' +
          '</div>' +
          (params.subtitle ? '<div class="o7-muted">' + escapeHtml(params.subtitle) + '</div>' : '') +
          (checklistHtml ? '<div class="o7-chips">' + checklistHtml + '</div>' : '') +
          '<div class="o7-prev-list">' + rows + '</div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-prev-ok" type="button">تأكيد وإرسال ✓</button>' +
            (params.allowReroll
              ? '<button class="o7-btn o7-btn-secondary" id="o7-prev-reroll" type="button">🔄 تبديل الكروت</button>'
              : '<button class="o7-btn o7-btn-danger" id="o7-prev-cancel" type="button">إلغاء</button>') +
          '</div>' +
          (params.allowReroll ? '<button class="o7-btn o7-btn-danger o7-btn-sm" style="width:100%;" id="o7-prev-cancel" type="button">إلغاء</button>' : '') +
        '</div>';

      document.body.appendChild(ov);
      ov.querySelector('#o7-prev-ok').onclick = function () { ov.remove(); resolve('confirm'); };
      ov.querySelector('#o7-prev-cancel').onclick = function () { ov.remove(); resolve('cancel'); };
      var rr = ov.querySelector('#o7-prev-reroll');
      if (rr) rr.onclick = function () { ov.remove(); resolve('reroll'); };
    });
  }

  function showGrindStartCard(chName, runs, maxRating, forecastRuns) {
    return new Promise(function (resolve) {
      var cfg = Store.cfg;
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = cfg.lang === 'en' ? 'ltr' : 'rtl';
      var wlTxt = (cfg.wishlistNames && cfg.wishlistNames.length) ? cfg.wishlistNames.join('، ') : 'لا يوجد';
      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>🔥 بدء لوب الجرايند المستمر</span><span class="o7-pill good">' + runs + ' لفات</span></div>' +
          '<div class="o7-notice ok">التطبيق هيبدأ يعمل <bdi dir="ltr"><b>' + escapeHtml(chName) + '</b></bdi> ويفتح الباكج/الـ Pick تلقائياً، ينقل الجداد للنادي والمكررات لـ Storage، ويكمل لحد ما يطلعلك <b>حد كويس</b>!</div>' +
          '<div class="o7-stat-row">' +
            '<div class="o7-stat"><div class="val">' + maxRating + '</div><div class="lbl">سقف الريت</div></div>' +
            '<div class="o7-stat"><div class="val">~' + forecastRuns + '</div><div class="lbl">لفات متاحة</div></div>' +
            '<div class="o7-stat"><div class="val">' + (cfg.blockEventCards ? '🛡️' : '⚠️') + '</div><div class="lbl">درع الأحداث</div></div>' +
          '</div>' +
          '<div class="o7-muted">شروط التوقف الفوري (حد كويس): ريت ≥ <b>' + cfg.stopOnPullRating + '</b>' +
            (cfg.stopOnPromoPull ? ' · <b>أي كارت حدث/Hero/Icon/Holo</b>' : '') +
            (cfg.stopOnPullCoins > 0 ? (' · سعر ≥ <b>' + cfg.stopOnPullCoins.toLocaleString() + '</b>') : '') +
            ' · قائمة الأمنيات: <b>' + escapeHtml(wlTxt) + '</b></div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-prev-ok" type="button">ابدأ اللوب الآن 🔥</button>' +
            '<button class="o7-btn o7-btn-danger" id="o7-prev-cancel" type="button">إلغاء</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#o7-prev-ok').onclick = function () { ov.remove(); resolve(true); };
      ov.querySelector('#o7-prev-cancel').onclick = function () { ov.remove(); resolve(false); };
    });
  }

  function showLadderPlanModal(plan) {
    return new Promise(function (resolve) {
      var cfg = Store.cfg;
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = cfg.lang === 'en' ? 'ltr' : 'rtl';
      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>🪜 خطة سلسلة ترقية الفودر</span><span class="o7-pill indigo">' + plan.maxRounds + ' جولات</span></div>' +
          '<div class="o7-notice ok">' +
            '<b>1️⃣ المرحلة الأولى (تجميع الريتات):</b> التطبيق هيبدأ يعمل تحدي <bdi dir="ltr"><b>' + escapeHtml(plan.sourceName) + '</b></bdi> (بحد أقصى ريت <b>' + plan.sourceMaxRating + '</b>) لمدة حتى <b>' + plan.sourceRunsPerCycle + '</b> لفات ويفتح الجوايز لحد ما يجمّع <b>' + plan.minTargetCount + ' كروت ريت ≥ ' + plan.minTargetOvr + '</b>.<br><br>' +
            '<b>2️⃣ المرحلة الثانية (فتح البكدج الأعلى):</b> أول ما الريتات تجهز، هيدخل تلقائياً يعمل تحدي <bdi dir="ltr"><b>' + escapeHtml(plan.targetName) + '</b></bdi> (بحد أقصى ريت <b>' + plan.targetMaxRating + '</b>) ويفتحه فوراً!' +
          '</div>' +
          '<div class="o7-muted">🛡️ درع الأحداث: <b>' + (cfg.blockEventCards ? 'مفعّل (لن يلمس كروت الأحداث)' : 'موقوف') + '</b> · توقف فوري وإشعار لو طلع كارت حدث أو ريت ≥ <b>' + cfg.stopOnPullRating + '</b>.</div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-prev-ok" type="button">ابدأ خطة الترقية 🚀</button>' +
            '<button class="o7-btn o7-btn-danger" id="o7-prev-cancel" type="button">إلغاء</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#o7-prev-ok').onclick = function () { ov.remove(); resolve(true); };
      ov.querySelector('#o7-prev-cancel').onclick = function () { ov.remove(); resolve(false); };
    });
  }

  function showPlayerPickModal(evalRes) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';

      var warnHtml = evalRes.needsManualDecision
        ? '<div class="o7-notice warn">🛡️ <b>توقف لحماية قرارك:</b> ' + escapeHtml(evalRes.manualReason) + '</div>'
        : '<div class="o7-notice ok">✓ تم التأكد من أسعار كل الخيارات في السوق الحقيقي بدقة.</div>';

      var rowsHtml = evalRes.ranked.map(function (opt, rankIdx) {
        var isBest = rankIdx === 0;
        var priceTxt = opt.verifiedPrice > 0
          ? (opt.verifiedPrice.toLocaleString() + ' كوين' + (opt.confidence === 'high' ? ' ✓' : ' ~'))
          : 'غير مؤكد / منقرض ⚠️';
        var pillCls = opt.verifiedPrice > 0 ? (isBest ? 'good' : '') : 'warn';
        var tags = [opt.cardType];
        if (opt.isDuplicate) tags.push('مكرر');
        return '<div class="o7-list-item" style="flex-direction:column;align-items:stretch;gap:5px;' + (isBest ? 'border-color:var(--o7-accent);' : '') + '">' +
          '<div class="o7-row">' +
            '<span>' + (isBest ? '⭐ ' : '') + '<bdi dir="ltr"><b>' + escapeHtml(opt.name) + '</b></bdi> <span class="o7-pill">' + opt.rating + '</span></span>' +
            '<span class="o7-mono o7-pill ' + pillCls + '">' + escapeHtml(priceTxt) + '</span>' +
          '</div>' +
          '<div class="o7-muted" style="font-size:10.5px;">' + escapeHtml(tags.join(' · ')) + (opt.priceNote ? (' · ' + escapeHtml(opt.priceNote)) : '') + '</div>' +
          '<button class="o7-btn o7-btn-sm ' + (isBest ? 'o7-btn-primary' : 'o7-btn-secondary') + '" style="width:100%;" data-pick-idx="' + opt.index + '" type="button">' +
            (isBest ? 'اختيار الأفضل الآن ✓' : 'اختر هذا اللاعب') +
          '</button>' +
        '</div>';
      }).join('');

      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>🎯 Player Pick · ' + escapeHtml(evalRes.modeLabel) + '</span><span class="o7-pill good">' + evalRes.ranked.length + ' خيارات</span></div>' +
          warnHtml +
          '<div style="display:flex;flex-direction:column;gap:7px;">' + rowsHtml + '</div>' +
          '<button class="o7-btn o7-btn-danger o7-btn-sm" style="width:100%;margin-top:4px;" id="o7-pick-cancel" type="button">إغلاق (هختار بنفسي)</button>' +
        '</div>';

      document.body.appendChild(ov);
      var btns = ov.querySelectorAll('[data-pick-idx]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].onclick = function () {
          var idx = parseInt(this.getAttribute('data-pick-idx'), 10);
          ov.remove();
          resolve(idx);
        };
      }
      ov.querySelector('#o7-pick-cancel').onclick = function () { ov.remove(); resolve(-1); };
    });
  }

  function badgePlayerPickCardsOnScreen(domNodes, evalRes) {
    if (!Array.isArray(domNodes) || !domNodes.length || !evalRes || !evalRes.ranked) return;
    var byIdx = {};
    evalRes.ranked.forEach(function (r) { byIdx[r.index] = r; });

    for (var i = 0; i < domNodes.length; i++) {
      var node = domNodes[i];
      if (!node) continue;
      node.classList.remove('o7-pick-winner', 'o7-pick-warn');
      var old = node.querySelector('.o7-pick-badge');
      if (old) old.remove();

      var info = byIdx[i];
      if (!info) continue;
      var isWinner = i === evalRes.chosenIndex;
      if (isWinner) node.classList.add('o7-pick-winner');
      else if (info.confidence === 'extinct' || info.confidence === 'error') node.classList.add('o7-pick-warn');

      var b = document.createElement('div');
      b.className = 'o7-pick-badge' + (isWinner ? ' winner' : (info.verifiedPrice === 0 ? ' warn' : ''));
      b.textContent = (isWinner ? '⭐ ' : '') + (info.verifiedPrice > 0 ? (info.verifiedPrice.toLocaleString() + ' كوين') : 'منقرض/غير مؤكد ⚠️');
      (node.querySelector('.entityContainer') || node).appendChild(b);
    }
  }

  async function runPlayerPickHelper(options) {
    var opt = options || {};
    var cfg = Store.cfg;
    var rt = Store.runtime;

    var pickCtx = Api.detectLivePlayerPickScreen();
    if (!pickCtx.active) {
      var apiPick = await Api.fetchPendingPlayerPicksFromEA();
      if (apiPick && apiPick.active) pickCtx = apiPick;
    }
    if (!pickCtx.active) {
      if (!opt.silentIfMissing) {
        Store.setNotice('warn', 'مفيش Player Pick مفتوح أو معلق حالياً — افتح البيلير بيك ودوس فحص.');
        openUiModal('sbc');
      }
      return { handled: false, reason: 'no_pick_screen', hit: null, pulls: [] };
    }

    var needPriceCheck = cfg.playerPickMode === 'highest_price' || cfg.pickHardDecisionGuard;
    var entries = [];
    var goodPullHit = null;
    var pullsList = [];

    for (var i = 0; i < pickCtx.items.length; i++) {
      var item = pickCtx.items[i];
      var priceInfo = { verifiedPrice: 0, confidence: 'unverified', note: '' };

      if (needPriceCheck) {
        rt.currentStep = 'التأكد من سعر ' + (i + 1) + '/' + pickCtx.items.length + ': ' + S.getItemName(item) + '...';
        syncUI();
        priceInfo = await Api.verifyCardMarketPrice(item, cfg.pickVerifyPasses);
        if (i < pickCtx.items.length - 1) {
          await Api.sleep(Api.randBetween(750, 1200));
        }
      }

      var hp = Api.getHybridCardPrice(item);
      var checkPrice = priceInfo.verifiedPrice > 0 ? priceInfo.verifiedPrice : hp.price;
      var gp = S.evaluateGoodPull(item, {
        stopOnPullRating: cfg.stopOnPullRating,
        stopOnPromoPull: cfg.stopOnPromoPull,
        stopOnPullCoins: cfg.stopOnPullCoins,
        verifiedPrice: checkPrice,
        wishlistNames: cfg.wishlistNames
      });

      pullsList.push({ name: gp.name, rating: gp.rating, type: gp.cardType, isHit: gp.isHit });

      if (gp.isHit && (!goodPullHit || gp.rating > goodPullHit.rating)) {
        goodPullHit = {
          name: gp.name,
          rating: gp.rating,
          type: gp.cardType,
          reason: gp.reason,
          source: opt.sourceName || 'Player Pick',
          ts: new Date().toLocaleTimeString(cfg.lang === 'en' ? 'en-US' : 'ar-EG')
        };
      }

      entries.push({
        index: i,
        item: item,
        isDuplicate: S.isDuplicate(item),
        priceInfo: priceInfo
      });
    }

    var evalRes = S.evaluatePlayerPickOptions(entries, {
      mode: cfg.playerPickMode,
      stopOnUnverifiedPrice: cfg.pickStopOnUnverifiedPrice,
      hardDecisionGuard: cfg.pickHardDecisionGuard,
      manualThresholdCoins: cfg.pickManualThresholdCoins
    });

    if (!evalRes.ok) {
      Store.setNotice('warn', evalRes.manualReason || 'تعذر تقييم خيارات الـ Player Pick.');
      return { handled: false, hit: null, pulls: pullsList };
    }

    badgePlayerPickCardsOnScreen(pickCtx.domNodes, evalRes);

    if (goodPullHit && opt.stopOnHit) {
      cfg.pullLog.unshift(goodPullHit);
      if (cfg.pullLog.length > 40) cfg.pullLog.pop();
      Store.saveState();
      Store.addActivity({ type: 'pull', title: '🌟 سحبة Pick قوية: ' + goodPullHit.name + ' (' + goodPullHit.rating + ')', detail: goodPullHit.reason });
      if (Store.Native && typeof Store.Native.notifySpecialPull === 'function') {
        try { Store.Native.notifySpecialPull(goodPullHit.name, goodPullHit.rating, goodPullHit.type); } catch (e) {}
      }
      evalRes.needsManualDecision = true;
      evalRes.manualReason = '🌟 طلعلك كارت قوي (' + goodPullHit.name + ' ' + goodPullHit.rating + ' · ' + goodPullHit.reason + ') — اختاره بنفسك!';
      var userIdx = await showPlayerPickModal(evalRes);
      if (userIdx >= 0) {
        var uEntry = entries[userIdx];
        await Api.selectPlayerPickOption(pickCtx, userIdx, uEntry ? uEntry.item : null);
        Api.invalidateClubCache();
      }
      return { handled: true, hit: goodPullHit, pulls: pullsList };
    }

    var finalIdx = evalRes.chosenIndex;
    var showModal = evalRes.needsManualDecision || opt.forcePreview || (!opt.autoSelectInGrind && cfg.pickPreviewBeforeSelect);
    if (showModal) {
      if (evalRes.needsManualDecision && Store.Native && typeof Store.Native.vibrateAlert === 'function') {
        try { Store.Native.vibrateAlert(300); } catch (e) {}
      }
      finalIdx = await showPlayerPickModal(evalRes);
      if (finalIdx < 0) {
        Store.setNotice('ok', 'الأسعار المؤكدة ظاهرة على الكروت — اختار اللاعب اللي تحبه بنفسك.');
        return { handled: false, manual: true, hit: goodPullHit, pulls: pullsList };
      }
    }

    var chosenEntry = entries[finalIdx];
    var okSelect = await Api.selectPlayerPickOption(pickCtx, finalIdx, chosenEntry ? chosenEntry.item : null);
    if (okSelect && chosenEntry) {
      Api.invalidateClubCache();
      var chosenName = S.getItemName(chosenEntry.item);
      var chosenR = S.getItemRating(chosenEntry.item);
      var chosenPrice = chosenEntry.priceInfo ? chosenEntry.priceInfo.verifiedPrice : 0;
      Store.addActivity({
        type: 'pick',
        title: 'Player Pick: ' + chosenName + ' (' + chosenR + ')',
        detail: (chosenPrice > 0 ? ('سعر مؤكد: ' + chosenPrice.toLocaleString() + ' كوين · ') : '') + evalRes.modeLabel
      });
      Store.setNotice('ok', '🎯 تم اختيار ' + chosenName + ' (' + chosenR + ')' + (chosenPrice > 0 ? (' · السعر المؤكد ' + chosenPrice.toLocaleString() + ' كوين') : '') + ' ✓');
      return { handled: true, chosen: chosenEntry, hit: goodPullHit, pulls: pullsList };
    }

    Store.setNotice('warn', 'تم تحديد الفائز على الشاشة (' + evalRes.chosen.name + ') — اضغط عليه للتأكيد.');
    return { handled: false, hit: goodPullHit, pulls: pullsList };
  }

  function showOneTapFixModal(reason, currentCap, suggestedCap) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div');
      ov.className = 'o7-preview-overlay';
      ov.dir = Store.cfg.lang === 'en' ? 'ltr' : 'rtl';
      ov.innerHTML =
        '<div class="o7-card o7-prev-card">' +
          '<div class="o7-card-title"><span>⚡ اقتراح حل فوري (1-Tap Fix)</span><span class="o7-pill warn">' + currentCap + ' → ' + suggestedCap + '</span></div>' +
          '<div class="o7-notice warn">' + escapeHtml(reason) + '</div>' +
          '<div class="o7-muted">المحرك فحص ناديك ولقى إنك لو رفعت السقف إلى <b>' + suggestedCap + '</b> لهذه اللفة فقط، التحدي هيتحل فوراً مع استمرار حماية كروت الأحداث والتشكيلة النشطة.</div>' +
          '<div class="o7-grid-2" style="margin-top:6px;">' +
            '<button class="o7-btn o7-btn-primary" id="o7-fix-once" type="button">ارفع إلى ' + suggestedCap + ' لهذه اللفة</button>' +
            '<button class="o7-btn o7-btn-secondary" id="o7-fix-cancel" type="button">إيقاف بأمان</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
      ov.querySelector('#o7-fix-once').onclick = function () { ov.remove(); resolve(suggestedCap); };
      ov.querySelector('#o7-fix-cancel').onclick = function () { ov.remove(); resolve(null); };
    });
  }

  function buildSolverOptions(overrideMaxRating, excludeIds, tplOverride) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var tpl = tplOverride || null;
    var protectedIds = (cfg.lockedIds || []).concat(rt.activeEvoIds || []);
    return {
      minRating: (tpl && tpl.minRating) ? tpl.minRating : cfg.minRating,
      maxRating: overrideMaxRating || ((tpl && tpl.maxRating) ? tpl.maxRating : cfg.maxRating),
      blockEventCards: cfg.blockEventCards !== false,
      allowRequiredTotwOnly: cfg.allowRequiredTotwOnly === true,
      allowConmebolFodder: cfg.allowConmebolFodder === true,
      allowTradeable: (tpl && tpl.allowTradeable !== undefined) ? Boolean(tpl.allowTradeable) : (cfg.allowTradeable === true),
      maxTradeablePrice: cfg.maxTradeablePrice || 0,
      preferDuplicates: cfg.preferDuplicates !== false,
      pullPriority: (tpl && tpl.pullPriority) ? tpl.pullPriority : (cfg.pullPriority || 'storage_first'),
      pointsMode: (tpl && tpl.pointsMode) ? tpl.pointsMode : (cfg.pointsMode || 'balanced'),
      lockedIds: protectedIds,
      activeSquadIds: cfg.protectActiveSquad ? (rt.activeSquadIds || []) : [],
      excludeIds: excludeIds || []
    };
  }

  async function handlePostSubmitRewards(packSnapshotBefore, sourceName, grindMode, sessionStats) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var shouldOpen = Boolean(cfg.autoOpenPacks || grindMode);
    if (!shouldOpen) return { hit: null };

    rt.currentStep = 'فحص باكج/بيك الجائزة الجديد...';
    syncUI();
    await Api.sleep(Api.randBetween(950, 1450));

    var pk = await Api.openOnlyNewRewardPacksNoAnimation(packSnapshotBefore, sourceName);
    if (sessionStats) {
      sessionStats.packsOpened += pk.opened;
      sessionStats.movedToClub += (pk.movedToClub || 0);
      sessionStats.dupesToStorage += (pk.movedToStorage || 0);
      sessionStats.movedToTransfer += (pk.movedToTransfer || 0);
      recordPullsToSession(sessionStats, pk.pulls);
    }
    if (pk.hit) {
      if (sessionStats) {
        sessionStats.hit = pk.hit;
        sessionStats.stopReason = 'سحبة قوية: ' + pk.hit.name + ' (' + pk.hit.rating + ')';
      }
      Store.setNotice('ok', '🌟 سحبة قوية! ' + pk.hit.name + ' (' + pk.hit.rating + ' · ' + pk.hit.type + ') — تم إيقاف اللوب فوراً.');
      return { hit: pk.hit };
    }

    if (cfg.autoOpenPlayerPicks || grindMode) {
      await Api.sleep(Api.randBetween(600, 950));
      var pickRes = await runPlayerPickHelper({
        silentIfMissing: true,
        stopOnHit: true,
        autoSelectInGrind: Boolean(grindMode && cfg.continuousGrind),
        sourceName: sourceName
      });
      if (sessionStats) {
        if (pickRes.handled || pickRes.hit) sessionStats.picksOpened++;
        recordPullsToSession(sessionStats, pickRes.pulls);
      }
      if (pickRes.hit) {
        if (sessionStats) {
          sessionStats.hit = pickRes.hit;
          sessionStats.stopReason = 'سحبة Pick قوية: ' + pickRes.hit.name + ' (' + pickRes.hit.rating + ')';
        }
        return { hit: pickRes.hit };
      }
      if (pickRes.manual) {
        return { manualStop: true };
      }
    }

    if (grindMode && cfg.autoSendNewToClub !== false && !rt.stopRequested) {
      var cleanRes = await Api.cleanUnassignedPile({ stopOnHit: true, stopOnHighDupe: true, sourceName: sourceName });
      if (sessionStats) {
        sessionStats.movedToClub += cleanRes.movedToClub;
        sessionStats.dupesToStorage += cleanRes.movedToStorage;
        sessionStats.movedToTransfer += cleanRes.movedToTransfer;
      }
      if (cleanRes.hit) {
        if (sessionStats) {
          sessionStats.hit = cleanRes.hit;
          sessionStats.stopReason = 'سحبة قوية في Unassigned: ' + cleanRes.hit.name + ' (' + cleanRes.hit.rating + ')';
        }
        return { hit: cleanRes.hit };
      }
    }

    return { hit: null };
  }

  async function executeSingleNormalChallenge(chObj, setObj, ctrlObj, dupeOnly, dryRunOnly, tplOverride, grindMode, sessionStats) {
    var cfg = Store.cfg;
    var rt = Store.runtime;

    await Api.ensureChallengeLoaded(chObj);
    if (chObj && chObj.__o7NeedsReload && window.services && window.services.SBC && typeof window.services.SBC.loadChallenge === 'function') {
      try { await Api.observeToPromise(window.services.SBC.loadChallenge(chObj), 12000); } catch (eReload) {}
      chObj.__o7NeedsReload = false;
    }
    var slotInfo = Api.getFillableSlotInfo(chObj.squad);
    var fillableIndexes = slotInfo.fillable.length ? slotInfo.fillable : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    rt.currentStep = 'قراءة شروط التحدي من EA...';
    syncUI();
    var peekLines = await Api.readRequirementsWithAutoPeek(chObj, ctrlObj);
    var req = Api.extractRequirements(chObj, fillableIndexes.length, slotInfo, peekLines);
    Store.logDiag('شروط التحدي: ' + req.summaryText);

    var pool = Api.buildDeduplicatedPool(dupeOnly);
    if (cfg.protectActiveSquad) {
      pool = pool.filter(function (it) { return !Api.isItemInAnySbcOrActiveSquad(it); });
    }
    var excludeIds = [];
    var tempMaxRating = null;
    var solved = null;

    while (!rt.stopRequested) {
      solved = S.solveCheapest(pool, req, buildSolverOptions(tempMaxRating, excludeIds, tplOverride));

      if (!solved.ok) {
        if (solved.suggestedMaxRating && !tempMaxRating && !grindMode) {
          var acceptedCap = await showOneTapFixModal(solved.reason, (tplOverride && tplOverride.maxRating) || cfg.maxRating, solved.suggestedMaxRating);
          if (acceptedCap) {
            tempMaxRating = acceptedCap;
            continue;
          }
        }
        Store.setNotice('warn', 'تم الإيقاف بأمان: ' + solved.reason);
        return { status: 'stopped', reason: solved.reason };
      }

      var costGuardTriggered = !dryRunOnly && cfg.costGuardThreshold > 0 && solved.totalCost > cfg.costGuardThreshold;
      var autoSubmitOn = cfg.autoSubmit !== false;
      var unattended = Boolean(!dryRunOnly && autoSubmitOn && (grindMode || cfg.continuousGrind || !cfg.previewBeforeSubmit));
      var blockingReqWarning = Boolean(unattended ? req.unparsedModelWarning : req.hasUnknownRequirement);
      var mustPreview = !dryRunOnly && ((!unattended && cfg.previewBeforeSubmit) || !autoSubmitOn || blockingReqWarning || costGuardTriggered);

      if (mustPreview) {
        rt.currentStep = 'انتظار تأكيد المعاينة...';
        syncUI();
        var action = await showPreSubmitCard({
          title: chObj.name || 'SBC',
          badgeText: 'ريت ' + solved.squadRating + (req.minChemistry > 0 ? (' · تناغم ' + solved.squadChemistry) : ''),
          subtitle: 'التكلفة التقديرية: ~' + solved.totalCost.toLocaleString() + ' كوين · ' + req.summaryText,
          players: solved.squad,
          checklist: solved.checklist,
          sourceBreakdown: solved.sourceBreakdown,
          hasUnknownReq: req.hasUnknownRequirement,
          costGuardTriggered: costGuardTriggered,
          totalCost: solved.totalCost,
          allowReroll: true
        });
        if (action === 'cancel') {
          rt.stopRequested = true;
          return { status: 'cancelled' };
        }
        if (action === 'reroll') {
          for (var ex = 0; ex < Math.min(3, solved.squadIds.length); ex++) {
            excludeIds.push(solved.squadIds[ex]);
          }
          continue;
        }
      }
      break;
    }

    if (rt.stopRequested || !solved || !solved.ok) return { status: 'cancelled' };

    var allRawSlots = (chObj.squad && typeof chObj.squad.getPlayers === 'function')
      ? chObj.squad.getPlayers().slice()
      : slotInfo.rawSlots.slice();
    var allItems = [];
    for (var sIdx = 0; sIdx < Math.max(11, allRawSlots.length); sIdx++) {
      var existingSlot = allRawSlots[sIdx];
      var existingItem = (existingSlot && existingSlot.item) ? existingSlot.item : existingSlot;
      // Verified FC 27 rule: EA squad.setPlayers expects UTItemEntity() for empty slots, NOT raw null
      if (!existingItem && typeof window.UTItemEntity === 'function') {
        existingItem = new window.UTItemEntity();
      }
      allItems[sIdx] = existingItem || null;
    }

    for (var pIdx = 0; pIdx < fillableIndexes.length && pIdx < solved.squad.length; pIdx++) {
      if (rt.stopRequested) return { status: 'cancelled' };
      var targetSlot = fillableIndexes[pIdx];
      var chosenPlayer = solved.squad[pIdx];
      allItems[targetSlot] = chosenPlayer;
      try {
        if (allRawSlots[targetSlot] && typeof allRawSlots[targetSlot].setItem === 'function') {
          allRawSlots[targetSlot].setItem(chosenPlayer);
        }
      } catch (e) {}
    }
    try {
      if (chObj.squad && typeof chObj.squad.setPlayers === 'function') {
        chObj.squad.setPlayers(allItems, true);
      }
    } catch (e) {}
    rt.currentStep = 'تم وضع ' + solved.squad.length + ' لاعب على الملعب — جاري التحديث...';
    syncUI();
    renderEaPitchLive(chObj, ctrlObj);
    await Api.sleep(Api.randBetween(350, 550));

    try {
      if (chObj.squad && typeof chObj.squad.update === 'function') chObj.squad.update(true);
      if (ctrlObj && typeof ctrlObj.onSquadChanged === 'function') ctrlObj.onSquadChanged();
    } catch (e) {}
    renderEaPitchLive(chObj, ctrlObj);

    if (typeof window.services.SBC.saveChallenge === 'function') {
      rt.currentStep = 'حفظ التشكيلة على الملعب...';
      syncUI();
      try {
        var svRes = await Api.observeToPromise(window.services.SBC.saveChallenge(chObj), 15000);
        if (svRes && svRes.success === false) {
          var svCode = svRes.status || svRes.errorCode || '';
          Store.logDiag('saveChallenge returned success=false (' + svCode + ')');
        }
        renderEaPitchLive(chObj, ctrlObj);
      } catch (saveErr) {
        var sCode = saveErr && (saveErr.status || saveErr.errorCode || saveErr.code || '');
        var sSafety = Api.getSafetyErrorCode(saveErr);
        if (sSafety) throw saveErr;
        Store.logDiag('saveChallenge warning (' + sCode + '): ' + (saveErr && saveErr.message ? saveErr.message : JSON.stringify(saveErr || {})));
      }
    }

    if (dryRunOnly) {
      Store.setNotice('ok', 'تمت تعبئة ' + solved.squad.length + ' خانات للمعاينة (بدون إرسال). ريت ' + solved.squadRating + '.');
      return { status: 'dryrun' };
    }

    var eaCheck = Api.verifyChallengeWithEA(chObj);
    if (eaCheck.warningIssues && eaCheck.warningIssues.length) {
      Store.logDiag('ملاحظة EA قبل الإرسال: ' + eaCheck.warningIssues.join(' · '));
    }

    var resolvedSet = Api.resolveSetForChallenge(chObj, setObj);
    var packSnapshotBefore = ((cfg.autoOpenPacks || grindMode) && cfg.packSnapshotGuard)
      ? await Api.snapshotCurrentPacks()
      : null;

    var normalSubmitted = false;
    var lastSubDetail = '';
    var beforeTimes = parseInt((chObj && chObj.timesCompleted) || 0, 10) || 0;

    if (typeof window.services.SBC.submitChallenge === 'function') {
      rt.currentStep = 'إرسال التحدي تلقائياً لسيرفر EA...';
      syncUI();
      try {
        await Api.invokeNormalSubmitAdaptive(chObj, resolvedSet);
        normalSubmitted = true;
        await waitAndClickConfirmDialogs(1800, true);
      } catch (subErr) {
        var code = Api.getSafetyErrorCode(subErr);
        if (code) throw subErr;
        lastSubDetail = (subErr && (subErr.message || subErr.status || subErr.errorCode)) ? String(subErr.message || ('HTTP ' + (subErr.status || subErr.errorCode))) : 'رفض سيرفر EA الإرسال';
        Store.logDiag('submitChallenge error: ' + lastSubDetail + ' | setFound=' + Boolean(resolvedSet));
      }
    }

    // Fallback 1: EA Controller native _submitChallenge() + auto confirm dialogs
    if (!normalSubmitted && ctrlObj && typeof ctrlObj._submitChallenge === 'function') {
      try {
        rt.currentStep = 'تأكيد الإرسال عبر Controller EA...';
        syncUI();
        var resCtrl = ctrlObj._submitChallenge();
        if (resCtrl && (typeof resCtrl.observe === 'function' || typeof resCtrl.then === 'function')) {
          await Api.observeToPromise(resCtrl, 16000);
        }
        var dCtrl = await waitAndClickConfirmDialogs(3200, true);
        if (!dCtrl.errorText) {
          normalSubmitted = true;
        } else {
          lastSubDetail = dCtrl.errorText;
        }
      } catch (eCtrl) {
        lastSubDetail = (eCtrl && eCtrl.message) ? eCtrl.message : lastSubDetail;
        Store.logDiag('_submitChallenge fallback err: ' + lastSubDetail);
      }
    }

    // Fallback 2: Real tap on visible EA Submit/Exchange button + multi-stage Confirm/OK polling
    if (!normalSubmitted) {
      rt.currentStep = 'الضغط التلقائي على زر Submit داخل EA...';
      syncUI();
      var domRes = await submitViaDomAndConfirm(
        ['.ut-sbc-squad-overview-view button.call-to-action', '.ut-squad-overview-view button.call-to-action'],
        [/^submit$|submit squad|submit challenge|exchange|تقديم|إرسال التشكيلة|إرسال التحدي|تبديل/i],
        3000
      );
      if (domRes.ok) {
        var afterTimes = parseInt((chObj && chObj.timesCompleted) || 0, 10) || 0;
        normalSubmitted = true;
        Store.logDiag('تم الضغط التلقائي على Submit (dialogs=' + domRes.clicks + ', times ' + beforeTimes + '→' + afterTimes + ')');
      } else {
        lastSubDetail = domRes.reason || lastSubDetail || 'لم يُعثر على زر Submit متاح';
      }
    }

    if (!normalSubmitted) {
      Store.setNotice('err', 'تم وضع اللعيبة وحفظهم، لكن تعذر الإرسال التلقائي (' + lastSubDetail + '). راجع الشروط على الملعب أو ابعت تقرير الشاشة.');
      return { status: 'stopped', reason: lastSubDetail };
    }

    Api.consumeItemsFromCache(solved.squadIds);
    if (chObj) chObj.__o7NeedsReload = true;
    var usedRatings = solved.squad.map(function (p) { return S.getItemRating(p); });
    Api.recordLastSbcTemplate(chObj, {
      cardCount: solved.squad.length,
      minUsedRating: Math.min.apply(null, usedRatings),
      maxUsedRating: Math.max.apply(null, usedRatings),
      pullPriority: (tplOverride && tplOverride.pullPriority) || cfg.pullPriority,
      allowTradeable: (tplOverride && tplOverride.allowTradeable !== undefined) ? tplOverride.allowTradeable : cfg.allowTradeable
    });
    Store.addActivity({
      type: 'sbc',
      title: (chObj.name || 'SBC') + ' (ريت ' + solved.squadRating + ')',
      detail: solved.squad.length + ' لاعب · Storage: ' + solved.sourceBreakdown.storage + ' · ~' + solved.totalCost.toLocaleString() + ' كوين'
    });

    var hitCap = Api.recordSubmitAndCheckHourlyCap();
    var rewardRes = await handlePostSubmitRewards(packSnapshotBefore, chObj.name || 'SBC', grindMode, sessionStats);
    if (rewardRes.hit) return { status: 'pull_hit', hit: rewardRes.hit };
    if (rewardRes.manualStop) return { status: 'stopped', reason: 'توقف لاختيارك اليدوي في Player Pick' };

    if (hitCap) {
      Store.setNotice('warn', '🛡️ وصلت للحد الساعي الآمن (' + cfg.hourlySubmitLimit + ' تحدي/ساعة) — تم التوقف التلقائي لحماية الحساب.');
      return { status: 'hourly_cap', reason: 'الحد الساعي الآمن' };
    }

    return { status: 'submitted', solved: solved };
  }

  async function executePointsChallenge(chObj, ctrlObj, ptsInfo, dupeOnly, dryRunOnly, unassignedOnly, tplOverride, grindMode, sessionStats) {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var pool = Api.buildDeduplicatedPool(dupeOnly);
    if (cfg.protectActiveSquad) {
      pool = pool.filter(function (it) { return !Api.isItemInAnySbcOrActiveSquad(it); });
    }
    await Api.ensureOneClickInitiated(chObj);
    var cardRules = Api.extractPointsCardRules(chObj);
    Store.logDiag('شروط كروت تحدي النقط: ' + cardRules.summary);

    var dynBatch = 30;
    try {
      if (ctrlObj && ctrlObj.viewModel && ctrlObj.viewModel.maxSelectionCount > 0) {
        dynBatch = Math.min(30, parseInt(ctrlObj.viewModel.maxSelectionCount, 10) || 30);
      }
    } catch (e) {}
    var ptsOpts = Object.assign({
      maxBatchSize: dynBatch,
      unassignedOnly: Boolean(unassignedOnly),
      minCardRating: cardRules.minCardRating,
      exactQuality: cardRules.exactQuality,
      minQuality: cardRules.minQuality,
      rareOnly: cardRules.rareOnly
    }, buildSolverOptions(null, [], tplOverride));

    var ptsSol = S.solvePointsChallenge(pool, ptsInfo.target, ptsInfo.current, ptsOpts);
    if (!ptsSol.ok) {
      Store.setNotice('warn', ptsSol.reason + ' (شروط الكارت: ' + cardRules.summary + ')');
      return { status: 'stopped', reason: ptsSol.reason };
    }

    var batchInfoTxt = ptsSol.totalBatches > 1
      ? ('على ' + ptsSol.totalBatches + ' دفعات (حد أقصى 30 لاعب/دفعة)')
      : ('دفعة واحدة (' + ptsSol.selected.length + ' لاعب)');

    var autoSubmitPts = cfg.autoSubmit !== false;
    var skipPtsPreview = Boolean(!dryRunOnly && autoSubmitPts && !ptsSol.partial && (grindMode || cfg.continuousGrind || !cfg.previewBeforeSubmit));
    if (!skipPtsPreview) {
      var action = await showPreSubmitCard({
        title: chObj.name || 'تحدي نقط',
        badgeText: ptsSol.totalPoints.toLocaleString() + ' نقطة',
        subtitle: 'الحالي: ' + ptsInfo.current.toLocaleString() + ' / ' + ptsInfo.target.toLocaleString() + ' · ' + batchInfoTxt + ' · هدر: ' + ptsSol.overshoot.toLocaleString() + ' · ' + cardRules.summary,
        players: ptsSol.selected,
        checklist: [
          { label: 'النقط المجمّعة', met: ptsSol.complete, actual: ptsSol.totalPoints.toLocaleString(), required: ptsInfo.remaining.toLocaleString() },
          { label: 'شروط الكارت', met: true, actual: cardRules.minCardRating ? ('≥ ' + cardRules.minCardRating) : 'متطابق', required: cardRules.summary },
          { label: 'كروت الأحداث', met: ptsSol.sourceBreakdown.events === 0 || !cfg.blockEventCards, actual: ptsSol.sourceBreakdown.events, required: cfg.blockEventCards ? '0 (محمي)' : 'مسموح' }
        ],
        sourceBreakdown: ptsSol.sourceBreakdown,
        partialWarning: ptsSol.partial,
        allowReroll: false
      });

      if (action !== 'confirm') {
        rt.stopRequested = true;
        return { status: 'cancelled' };
      }
    }

    var resolvedSet = Api.resolveSetForChallenge(chObj, null);
    var packSnapshotBefore = (!dryRunOnly && (cfg.autoOpenPacks || grindMode) && cfg.packSnapshotGuard)
      ? await Api.snapshotCurrentPacks()
      : null;

    var totalSentCards = 0;
    var totalSentPts = 0;

    try {
      for (var bIdx = 0; bIdx < ptsSol.batches.length && !rt.stopRequested; bIdx++) {
        while (rt.paused && !rt.stopRequested) await Api.sleep(500);
        var batch = ptsSol.batches[bIdx];

        var vmSel = Api.selectItemsViaOneClickViewModel(ctrlObj, batch.items);
        var visRes = (vmSel.selected > 0)
          ? { selectedCount: vmSel.selected, selectedPoints: batch.points, domAvailable: true }
          : await visuallySelectPointsBatchOnScreen(batch, ptsInfo.remaining, ctrlObj);

        if (dryRunOnly) {
          Store.setNotice('ok', visRes.selectedCount > 0
            ? ('تم تحديد ' + visRes.selectedCount + ' لاعب (' + visRes.selectedPoints.toLocaleString() + ' نقطة) قدام عينك للمعاينة (بدون إرسال).')
            : (ptsSol.reason + ' (معاينة بدون إرسال)'));
          updatePointsVisualHud(false);
          return { status: 'dryrun' };
        }

        var batchSubmitted = false;
        if (!chObj.__oneClickVirtual && Api.findStreamlinedSubmitMethod(ctrlObj)) {
          try {
            rt.currentStep = 'إرسال دفعة ' + batch.batchIndex + '/' + ptsSol.totalBatches + ' عبر submitOneClickChallenge (' + batch.count + ' لاعب)...';
            syncUI();
            await Api.invokeOneClickSubmit(chObj, resolvedSet, batch.items, ctrlObj);
            batchSubmitted = true;
            await waitAndClickConfirmDialogs(1600, true);
          } catch (apiErr) {
            var code = Api.getSafetyErrorCode(apiErr);
            if (code) throw apiErr;
            Store.logDiag('submitOneClickChallenge fallback: ' + (apiErr && apiErr.message ? apiErr.message : JSON.stringify(apiErr || {})));
          }
        }

        if (!batchSubmitted && visRes.domAvailable && visRes.selectedCount > 0) {
          await Api.sleep(450);
          rt.currentStep = 'الضغط التلقائي على Submit/Exchange دفعة ' + batch.batchIndex + '/' + ptsSol.totalBatches + ' (' + visRes.selectedCount + ' لاعب)...';
          syncUI();
          var ptsDomRes = await submitViaDomAndConfirm(
            ['.ut-one-click-sbc-work-area-view button.call-to-action', '.ut-sbc-challenge-details-view button.call-to-action'],
            [/exchange|submit|confirm|تبديل|استبدال|إرسال|تقديم|تأكيد/i],
            3600
          );
          if (ptsDomRes.ok) {
            batchSubmitted = true;
            await waitAndClickConfirmDialogs(1600, true);
          } else {
            Store.setNotice('warn', 'تم تحديد ' + visRes.selectedCount + ' لاعب (' + visRes.selectedPoints.toLocaleString() + ' نقطة) — تعذر الضغط التلقائي (' + ptsDomRes.reason + ').');
            updatePointsVisualHud(false);
            return { status: 'stopped', reason: ptsDomRes.reason || 'انتظار ضغط زر Exchange' };
          }
        }

        if (!batchSubmitted) {
          Store.setNotice('warn', 'لم يكتمل الإرسال التلقائي — دوس "📋 نسخ تقرير الخطأ والشاشة" وابعته عشان نطابق بارامترات submitOneClickChallenge بدقة.');
          updatePointsVisualHud(false);
          return { status: 'stopped', reason: 'تعذر الإرسال التلقائي' };
        }

        Api.consumeItemsFromCache(batch.itemIds);
        totalSentCards += batch.count;
        totalSentPts += batch.points;
        if (bIdx < ptsSol.batches.length - 1) await Api.sleep(Api.randBetween(1500, 2300));
      }
    } finally {
      updatePointsVisualHud(false);
    }

    if (ptsSol.selected.length) {
      var ptsR = ptsSol.selected.map(function (p) { return S.getItemRating(p); });
      Api.recordLastSbcTemplate(chObj, {
        cardCount: ptsSol.selected.length,
        minUsedRating: Math.min.apply(null, ptsR),
        maxUsedRating: Math.max.apply(null, ptsR),
        pointsMode: ptsOpts.pointsMode,
        allowTradeable: ptsOpts.allowTradeable
      });
    }

    var hitCap = Api.recordSubmitAndCheckHourlyCap();
    Store.addActivity({
      type: 'points',
      title: (chObj.name || 'Points SBC') + ' (' + totalSentPts.toLocaleString() + ' نقطة)',
      detail: totalSentCards + ' لاعب على ' + ptsSol.totalBatches + ' دفعة'
    });

    var rewardRes = await handlePostSubmitRewards(packSnapshotBefore, chObj.name || 'Points SBC', grindMode, sessionStats);
    if (rewardRes.hit) return { status: 'pull_hit', hit: rewardRes.hit };
    if (rewardRes.manualStop) return { status: 'stopped', reason: 'توقف لاختيارك اليدوي في Player Pick' };

    if (hitCap) {
      Store.setNotice('warn', '🛡️ وصلت للحد الساعي الآمن (' + cfg.hourlySubmitLimit + ' تحدي/ساعة) — تم التوقف التلقائي لحماية الحساب.');
      return { status: 'hourly_cap', reason: 'الحد الساعي الآمن' };
    }

    Store.setNotice('ok', 'تم إرسال ' + totalSentCards + ' لاعب (' + totalSentPts.toLocaleString() + ' نقطة) بنجاح ✓');
    return { status: 'submitted' };
  }

  async function startSbcLoop(opts) {
    var o = opts || {};
    var dupeOnly = Boolean(o.dupeOnly);
    var dryRunOnly = Boolean(o.dryRunOnly);
    var segmentQueue = Boolean(o.segmentQueue);
    var unassignedOnly = Boolean(o.unassignedOnly);
    var grindUntilHit = Boolean(o.grindUntilHit);
    var tplOverride = o.templateOverride || null;

    var cfg = Store.cfg;
    var rt = Store.runtime;
    var Native = Store.Native;

    if (rt.busyLock && !rt.running && rt.busySince && (Date.now() - rt.busySince) > 45000) {
      Store.logDiag('تحرير busyLock قديم تلقائياً (>45s)');
      rt.busyLock = false;
      rt.busySince = 0;
    }
    if (rt.running || rt.busyLock) {
      Store.setNotice('warn', '⏳ فيه عملية شغالة حالياً (' + (rt.currentStep || 'جاري التحضير') + ') — دوس إيقاف 🛑 لو حابب تبدأ من جديد.');
      return;
    }
    rt.busyLock = true;
    rt.busySince = Date.now();
    rt.currentStep = 'جاري تجهيز التحدي وقراءة النادي...';
    syncUI();
    Store.setNotice('ok', grindUntilHit ? '🔥 جاري تجهيز لوب الجرايند...' : '⚡ جاري قراءة التحدي والنادي...');
    try {
    if (!Api.hasEAServices()) {
      Store.setNotice('err', 'لسه خدمات EA مش متحملة — افتح الحساب واستنى النقطة تبقى خضرا.');
      openUiModal('sbc');
      return;
    }

    if (!segmentQueue && !dupeOnly && !grindUntilHit && Api.detectLivePlayerPickScreen().active) {
      try { await runPlayerPickHelper({ silentIfMissing: false }); } finally { rt.busyLock = false; }
      return;
    }

    if (Api.isHourlyCapReached() && !dryRunOnly) {
      Store.setNotice('warn', '🛡️ وصلت للحد الآمن (' + cfg.hourlySubmitLimit + '/ساعة أو ' + cfg.dailySubmitLimit + '/يوم) — استنى شوية أو كمّل على الـ Companion/Console.');
      rt.busyLock = false;
      rt.busySince = 0;
      openUiModal('sbc');
      return;
    }

    var queue = [];
    var screenCtx = Api.detectActiveSbcChallengeFromScreen();

    if (segmentQueue) {
      if (!rt.sbcSets.length) {
        try { await Api.fetchSbcSets(); } catch (e) { rt.busyLock = false; Store.setNotice('err', e.message); openUiModal('sbc'); return; }
      }
      var targetSet = (screenCtx && screenCtx.set) ||
        rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) ||
        rt.sbcSets[0];
      var setChs = await Api.loadChallengesForSet(targetSet);
      for (var q = 0; q < setChs.length; q++) {
        if (setChs[q] && setChs[q].status !== 'COMPLETED') {
          queue.push({ ch: setChs[q], set: targetSet, ctrl: screenCtx ? screenCtx.ctrl : null });
        }
      }
      if (!queue.length) {
        Store.setNotice('warn', 'كل تشكيلات المجموعة المختارة مكتملة بالفعل أو غير محمّلة.');
        rt.busyLock = false;
        openUiModal('sbc');
        return;
      }
    } else {
      var chObj = screenCtx ? screenCtx.ch : null;
      var setObj = screenCtx ? screenCtx.set : null;
      var ctrlObj = screenCtx ? screenCtx.ctrl : null;

      if (!chObj) {
        if (!rt.sbcSets.length) {
          try { await Api.fetchSbcSets(); } catch (e) { rt.busyLock = false; Store.setNotice('err', e.message); openUiModal('sbc'); return; }
        }
        setObj = rt.sbcSets.find(function (s) { return String(s.id) === String(rt.selectedSetId); }) || rt.sbcSets[0];
        var chList = [];
        try { chList = await Api.loadChallengesForSet(setObj); } catch (e) {}
        chObj = chList.find(function (c) { return String(c.id) === String(rt.selectedChallengeId); }) || chList[0];
      }
      if (!chObj) {
        Store.setNotice('err', 'ادخل على أي تحدي SBC الأول أو دوس "تحميل التحديات" من القائمة.');
        rt.busyLock = false;
        openUiModal('sbc');
        return;
      }
      var runs = dryRunOnly ? 1 : Math.max(1, parseInt(cfg.maxRuns, 10) || 1);
      for (var r = 0; r < runs; r++) queue.push({ ch: chObj, set: setObj, ctrl: ctrlObj });
    }

    if (grindUntilHit && !dryRunOnly) {
      try { await Api.fetchClubAndStorageUnified(false); } catch (e) {}
      var firstTask = queue[0];
      var ptsInf0 = Api.detectPointsChallengeInfo(firstTask.ch, firstTask.ctrl);
      var fc = S.forecastSbcRuns(
        Api.buildDeduplicatedPool(dupeOnly),
        ptsInf0.isPoints ? { isPoints: true, target: ptsInf0.target } : { isPoints: false, squadSize: 11 },
        buildSolverOptions(null, [], tplOverride)
      );
      var confirmed = await showGrindStartCard(firstTask.ch.name || 'SBC', queue.length, (tplOverride && tplOverride.maxRating) || cfg.maxRating, fc.estimatedRuns);
      if (!confirmed) {
        rt.busyLock = false;
        return;
      }
    }

    var stats = makeSessionStats(grindUntilHit ? 'grind' : 'sbc', queue[0].ch.name || 'SBC');
    rt.running = true;
    rt.paused = false;
    rt.stopRequested = false;
    rt.completed = 0;
    rt.target = queue.length;
    rt.consecutiveErrors = 0;
    rt.currentStep = 'قراءة النادي والـ SBC Storage...';
    syncUI();

    if (Native && typeof Native.startForegroundSession === 'function') {
      try {
        var sessionTitle = 'O7FC v' + Store.VERSION + ' · ' + (queue[0].ch.name || 'Auto-SBC');
        Native.startForegroundSession(sessionTitle, '0 / ' + rt.target);
      } catch (e) {}
    }

    for (var stepIdx = 0; stepIdx < queue.length && !rt.stopRequested; stepIdx++) {
      while ((rt.paused || rt.softbanUntil > Date.now()) && !rt.stopRequested) {
        if (rt.softbanUntil > Date.now()) {
          var leftSec = Math.ceil((rt.softbanUntil - Date.now()) / 1000);
          rt.currentStep = 'درع الأمان (' + leftSec + 'ث)';
          syncUI();
          await Api.sleep(2000);
        } else {
          await Api.sleep(500);
        }
      }
      if (rt.stopRequested) { stats.stopReason = 'تم الإيقاف يدوياً'; break; }

      var task = queue[stepIdx];
      try {
        rt.currentStep = 'تحضير النادي (سقف ' + ((tplOverride && tplOverride.maxRating) || cfg.maxRating) + ')...';
        syncUI();
        await Api.fetchClubAndStorageUnified(stepIdx === 0 || grindUntilHit);

        var ptsInfo = Api.detectPointsChallengeInfo(task.ch, task.ctrl);
        var outcome = ptsInfo.isPoints
          ? await executePointsChallenge(task.ch, task.ctrl, ptsInfo, dupeOnly, dryRunOnly, unassignedOnly, tplOverride, grindUntilHit, stats)
          : await executeSingleNormalChallenge(task.ch, task.set, task.ctrl, dupeOnly, dryRunOnly, tplOverride, grindUntilHit, stats);

        if (outcome.status === 'submitted') {
          rt.completed++;
          stats.loopsDone++;
          rt.consecutiveErrors = 0;
          rt.currentStep = 'تم إرسال #' + rt.completed + ' بنجاح ✓';
          syncUI();

          if (stepIdx < queue.length - 1 && !rt.stopRequested) {
            if (cfg.cooldownEvery > 0 && rt.completed % cfg.cooldownEvery === 0) {
              rt.currentStep = 'استراحة أمان (' + cfg.cooldownSeconds + 'ث)';
              syncUI();
              await Api.sleep(cfg.cooldownSeconds * 1000);
            } else {
              var minD = grindUntilHit ? Math.max(3200, cfg.delayMinMs) : cfg.delayMinMs;
              var maxD = grindUntilHit ? Math.max(6800, cfg.delayMaxMs) : cfg.delayMaxMs;
              await Api.sleep(Api.randBetween(minD, maxD));
            }
          }
        } else if (outcome.status === 'pull_hit') {
          rt.completed++;
          stats.loopsDone++;
          stats.hit = outcome.hit;
          stats.stopReason = 'سحبة قوية!';
          break;
        } else if (outcome.status === 'dryrun' || outcome.status === 'cancelled') {
          stats.stopReason = outcome.status === 'dryrun' ? 'معاينة فقط' : 'إلغاء يدوي';
          break;
        } else {
          stats.stopReason = outcome.reason || 'توقف بأمان';
          if (!grindUntilHit) openUiModal('sbc');
          break;
        }
      } catch (err) {
        rt.consecutiveErrors++;
        var code = Api.getSafetyErrorCode(err);
        if (code) {
          Api.triggerSafetyShield(code, 'أثناء تنفيذ التحدي');
          if (code === 461) { await Api.sleep(1000); continue; }
          if (code === 458 || code === 401) { stats.stopReason = 'درع الأمان HTTP ' + code; openUiModal('sbc'); break; }
          stepIdx--;
          continue;
        }
        var errMsg = (err && err.message) ? err.message : ('خطأ من سيرفر EA (' + (err && (err.status || err.errorCode) ? (err.status || err.errorCode) : 'غير معروف') + ')');
        Store.setNotice('err', 'وقف بأمان (العداد ما زادش): ' + errMsg);
        stats.stopReason = errMsg;
        if (rt.consecutiveErrors >= 2) {
          openUiModal('sbc');
          break;
        }
        await Api.sleep(2500);
      }
    }

    if (!stats.stopReason) stats.stopReason = 'اكتملت كل اللفات (' + stats.loopsDone + '/' + queue.length + ')';
    rt.running = false;
    rt.busyLock = false;
    rt.paused = false;
    rt.stopRequested = false;
    rt.currentStep = 'انتهت الجلسة (' + rt.completed + '/' + rt.target + ')';
    updatePointsVisualHud(false);
    syncUI();
    if (Native && typeof Native.stopForegroundSession === 'function') {
      try { Native.stopForegroundSession(); } catch (e) {}
    }
    if (!dryRunOnly && (grindUntilHit || stats.hit || stats.loopsDone >= 2)) {
      showSessionRecapModal(stats);
    }
    if (rt.modalOpen && root.O7FCUi && typeof root.O7FCUi.renderBody === 'function') {
      root.O7FCUi.renderBody();
    }
    } catch (outerErr) {
      Store.setNotice('err', 'خطأ غير متوقع أثناء التشغيل: ' + (outerErr && outerErr.message ? outerErr.message : String(outerErr)));
      rt.running = false;
      rt.paused = false;
      rt.stopRequested = false;
      rt.currentStep = 'توقف بسبب خطأ';
      updatePointsVisualHud(false);
      syncUI();
      if (Native && typeof Native.stopForegroundSession === 'function') {
        try { Native.stopForegroundSession(); } catch (e) {}
      }
    } finally {
      rt.busyLock = false;
      rt.busySince = 0;
      syncUI();
    }
  }

  /* Fodder Upgrade Ladder ("اعمل التحدي ده عشان يجيب ريتات ويفتح بيها بكدجات أعلى") */
  async function startFodderLadder() {
    var cfg = Store.cfg;
    var rt = Store.runtime;
    var Native = Store.Native;

    if (rt.busyLock && !rt.running && rt.busySince && (Date.now() - rt.busySince) > 45000) {
      rt.busyLock = false;
      rt.busySince = 0;
    }
    if (rt.running || rt.busyLock) {
      Store.setNotice('warn', '⏳ فيه عملية شغالة حالياً — دوس إيقاف 🛑 أولاً.');
      return;
    }
    rt.busyLock = true;
    rt.busySince = Date.now();
    if (!Api.hasEAServices()) {
      Store.setNotice('err', 'لسه خدمات EA مش متحملة — افتح الحساب واستنى النقطة تبقى خضرا.');
      rt.busyLock = false;
      rt.busySince = 0;
      openUiModal('sbc');
      return;
    }

    try {
      if (!rt.sbcSets.length) await Api.fetchSbcSets();
    } catch (e) {
      Store.setNotice('err', e.message || 'تعذر تحميل قائمة التحديات.');
      rt.busyLock = false;
      rt.busySince = 0;
      openUiModal('sbc');
      return;
    }

    var srcSet = rt.sbcSets.find(function (s) { return String(s.id) === String(cfg.ladderSourceSetId); });
    var tgtSet = rt.sbcSets.find(function (s) { return String(s.id) === String(cfg.ladderTargetSetId); });
    if (!srcSet || !tgtSet) {
      Store.setNotice('warn', 'اختار أولاً "تحدي التجميع (المصدر)" و"التحدي الأعلى (الهدف)" من تبويب سلسلة الترقية 🪜.');
      rt.busyLock = false;
      rt.sbcSubTab = 'ladder';
      openUiModal('sbc');
      return;
    }

    var srcChs = await Api.loadChallengesForSet(srcSet);
    var tgtChs = await Api.loadChallengesForSet(tgtSet);
    var srcCh = srcChs.find(function (c) { return String(c.id) === String(cfg.ladderSourceChallengeId); }) || srcChs[0];
    var tgtCh = tgtChs.find(function (c) { return String(c.id) === String(cfg.ladderTargetChallengeId); }) || tgtChs[0];

    if (!srcCh || !tgtCh) {
      Store.setNotice('warn', 'تعذر تحميل تحدي المصدر أو الهدف — دوس "تحميل التحديات" وحاول تاني.');
      rt.busyLock = false;
      rt.busySince = 0;
      openUiModal('sbc');
      return;
    }

    var plan = {
      sourceName: (srcSet.name || '') + (srcCh.name && srcCh.name !== srcSet.name ? (' · ' + srcCh.name) : ''),
      targetName: (tgtSet.name || '') + (tgtCh.name && tgtCh.name !== tgtSet.name ? (' · ' + tgtCh.name) : ''),
      sourceMaxRating: parseInt(cfg.ladderSourceMaxRating, 10) || 82,
      sourceRunsPerCycle: Math.max(1, parseInt(cfg.ladderSourceRunsPerCycle, 10) || 3),
      targetMaxRating: parseInt(cfg.ladderTargetMaxRating, 10) || 85,
      minTargetOvr: Math.max(75, parseInt(cfg.ladderMinTargetOvr, 10) || 84),
      minTargetCount: Math.max(1, parseInt(cfg.ladderMinTargetCount, 10) || 5),
      maxRounds: Math.max(1, parseInt(cfg.ladderMaxRounds, 10) || 3)
    };

    var okStart = await showLadderPlanModal(plan);
    if (!okStart) {
      rt.busyLock = false;
      rt.busySince = 0;
      return;
    }

    var stats = makeSessionStats('ladder', plan.sourceName + ' → ' + plan.targetName);
    rt.running = true;
    rt.paused = false;
    rt.stopRequested = false;
    rt.completed = 0;
    rt.target = plan.maxRounds * (plan.sourceRunsPerCycle + 1);
    rt.currentStep = 'بدء سلسلة الترقية...';
    syncUI();

    if (Native && typeof Native.startForegroundSession === 'function') {
      try { Native.startForegroundSession('O7FC Ladder · ' + plan.targetName, '0 / ' + rt.target); } catch (e) {}
    }

    function countHighFodderReady() {
      var pool = Api.buildDeduplicatedPool(false);
      var cnt = 0;
      for (var i = 0; i < pool.length; i++) {
        var it = pool[i];
        if (!it || !S.isPlayerItem(it) || S.isLoan(it) || S.isEvolution(it)) continue;
        if (cfg.blockEventCards && S.isPromoOrEventCard(it)) continue;
        if (!cfg.allowTradeable && S.isTradeable(it)) continue;
        var r = S.getItemRating(it);
        if (r >= plan.minTargetOvr && r <= plan.targetMaxRating) cnt++;
      }
      return cnt;
    }

    try {
      for (var round = 1; round <= plan.maxRounds && !rt.stopRequested; round++) {
        for (var sRun = 1; sRun <= plan.sourceRunsPerCycle && !rt.stopRequested; sRun++) {
          if (Api.isHourlyCapReached()) { stats.stopReason = 'الحد الساعي الآمن'; rt.stopRequested = true; break; }
          await Api.fetchClubAndStorageUnified(true);
          if (countHighFodderReady() >= plan.minTargetCount) {
            Store.logDiag('جولة ' + round + ': توفّر ' + plan.minTargetCount + '+ كارت ريت ≥ ' + plan.minTargetOvr + ' — انتقال مباشر للتحدي الأعلى!');
            break;
          }

          rt.currentStep = 'جولة ' + round + ' · تجميع (' + sRun + '/' + plan.sourceRunsPerCycle + '): ' + plan.sourceName;
          syncUI();

          var srcPts = Api.detectPointsChallengeInfo(srcCh, null);
          var srcTpl = { maxRating: plan.sourceMaxRating };
          var srcRes = srcPts.isPoints
            ? await executePointsChallenge(srcCh, null, srcPts, false, false, false, srcTpl, true, stats)
            : await executeSingleNormalChallenge(srcCh, srcSet, null, false, false, srcTpl, true, stats);

          if (srcRes.status === 'pull_hit') {
            rt.completed++; stats.loopsDone++; stats.hit = srcRes.hit; rt.stopRequested = true; break;
          }
          if (srcRes.status !== 'submitted') {
            stats.stopReason = 'توقف في مرحلة التجميع: ' + (srcRes.reason || srcRes.status);
            rt.stopRequested = true;
            break;
          }
          rt.completed++;
          stats.loopsDone++;
          syncUI();
          await Api.sleep(Api.randBetween(3500, 6200));
        }

        if (rt.stopRequested) break;

        await Api.fetchClubAndStorageUnified(true);
        rt.currentStep = 'جولة ' + round + ' · فتح البكدج الأعلى: ' + plan.targetName;
        syncUI();

        var tgtPts = Api.detectPointsChallengeInfo(tgtCh, null);
        var tgtTpl = { maxRating: plan.targetMaxRating };
        var tgtRes = tgtPts.isPoints
          ? await executePointsChallenge(tgtCh, null, tgtPts, false, false, false, tgtTpl, true, stats)
          : await executeSingleNormalChallenge(tgtCh, tgtSet, null, false, false, tgtTpl, true, stats);

        if (tgtRes.status === 'pull_hit') {
          rt.completed++; stats.loopsDone++; stats.hit = tgtRes.hit; break;
        }
        if (tgtRes.status !== 'submitted') {
          stats.stopReason = 'توقف في التحدي الأعلى: ' + (tgtRes.reason || tgtRes.status);
          break;
        }
        rt.completed++;
        stats.loopsDone++;
        syncUI();
        if (round < plan.maxRounds && !rt.stopRequested) {
          await Api.sleep(Api.randBetween(4500, 7500));
        }
      }
    } catch (err) {
      var code = Api.getSafetyErrorCode(err);
      if (code) Api.triggerSafetyShield(code, 'أثناء سلسلة الترقية');
      stats.stopReason = (err && err.message) ? err.message : 'خطأ أثناء سلسلة الترقية';
    }

    if (!stats.stopReason) stats.stopReason = 'اكتملت جولات سلسلة الترقية (' + stats.loopsDone + ' تحدي)';
    rt.running = false;
    rt.busyLock = false;
    rt.paused = false;
    rt.stopRequested = false;
    rt.currentStep = 'انتهت سلسلة الترقية ✓';
    syncUI();
    if (Native && typeof Native.stopForegroundSession === 'function') {
      try { Native.stopForegroundSession(); } catch (e) {}
    }
    showSessionRecapModal(stats);
    if (rt.modalOpen && root.O7FCUi && typeof root.O7FCUi.renderBody === 'function') {
      root.O7FCUi.renderBody();
    }
  }

  async function runCleanUnassigned() {
    var rt = Store.runtime;
    if (rt.running || rt.busyLock) return;
    rt.busyLock = true;
    try {
      Store.setNotice('ok', '🧹 جاري تنظيف الـ Unassigned بأمان (نقل الجداد للنادي والمكررات لـ Storage)...');
      var res = await Api.cleanUnassignedPile({ stopOnHit: false, stopOnHighDupe: false });
      if (!res.total) {
        Store.setNotice('ok', '✓ قائمة الـ Unassigned فاضية بالفعل.');
      } else {
        Store.addActivity({
          type: 'club',
          title: 'تنظيف Unassigned (' + res.total + ' لاعب)',
          detail: 'النادي: ' + res.movedToClub + ' · Storage: ' + res.movedToStorage + ' · Transfer: ' + res.movedToTransfer
        });
        Store.setNotice('ok', '✓ تم التنظيف: ' + res.movedToClub + ' للنادي · ' + res.movedToStorage + ' لـ Storage · ' + res.movedToTransfer + ' للانتقالات (متروك: ' + res.kept + ').');
      }
    } catch (e) {
      Store.setNotice('err', 'تعذر تنظيف Unassigned: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      rt.busyLock = false;
    }
  }

  async function autoPickBestChallenge() {
    var rt = Store.runtime;
    if (!rt.sbcSets.length) await Api.fetchSbcSets();
    await Api.fetchClubAndStorageUnified(true);
    var pool = Api.buildDeduplicatedPool(false);
    if (!pool.length) throw new Error('مفيش كروت مقروءة من النادي — اعمل تحديث النادي الأول.');

    var best = null;
    var maxSets = Math.min(rt.sbcSets.length, 10);
    for (var i = 0; i < maxSets; i++) {
      var s = rt.sbcSets[i];
      if (!s) continue;
      var chs = await Api.loadChallengesForSet(s);
      for (var j = 0; j < chs.length && j < 3; j++) {
        var ch = chs[j];
        if (!ch || ch.status === 'COMPLETED') continue;
        try {
          await Api.ensureChallengeLoaded(ch);
          var slotInfo = Api.getFillableSlotInfo(ch.squad);
          var req = Api.extractRequirements(ch, slotInfo.fillable.length || 11, slotInfo);
          var solved = S.solveCheapest(pool, req, buildSolverOptions(null, []));
          if (solved.ok) {
            var score = solved.totalCost - (s.repeatable ? 200 : 0);
            if (!best || score < best.score) best = { set: s, ch: ch, solved: solved, score: score };
          }
        } catch (e) {}
      }
    }
    if (!best) throw new Error('ما لقيناش تحدي مناسب جوه الشروط الحالية (سقف الريت ' + Store.cfg.maxRating + ').');
    rt.selectedSetId = String(best.set.id);
    rt.selectedChallengeId = String(best.ch.id);
    return best;
  }

  function control(cmd) {
    var rt = Store.runtime;
    if (cmd === 'stopAll') {
      rt.stopRequested = true;
      rt.paused = false;
      rt.running = false;
      rt.busyLock = false;
      rt.busySince = 0;
      rt.currentStep = 'تم الإيقاف الفوري';
      updatePointsVisualHud(false);
      syncUI();
    } else if (cmd === 'pause') {
      if (rt.running) { rt.paused = true; syncUI(); }
    } else if (cmd === 'resume') {
      if (rt.running) { rt.paused = false; syncUI(); }
    } else if (cmd === 'togglePause') {
      if (rt.running) { rt.paused = !rt.paused; syncUI(); }
    }
  }

  function runSameAsLastTime() {
    var ctx = Api.detectActiveSbcChallengeFromScreen();
    var tpl = ctx ? Api.getLastSbcTemplate(ctx.ch) : null;
    if (!tpl) {
      Store.setNotice('ok', 'ℹ️ لا يوجد قالب سابق لهذا التحدي — بدء الحل العادي الآن...');
      return startSbcLoop({});
    }
    return startSbcLoop({
      templateOverride: {
        minRating: tpl.minUsedRating,
        maxRating: tpl.maxUsedRating,
        pullPriority: tpl.pullPriority,
        allowTradeable: tpl.allowTradeable,
        pointsMode: tpl.pointsMode
      }
    });
  }

  function runUserTemplate(tplId) {
    var tpl = (Store.cfg.userSbcTemplates || []).find(function (t) { return t.id === tplId; });
    if (!tpl) {
      Store.setNotice('warn', 'القالب غير موجود.');
      return;
    }
    return startSbcLoop({ templateOverride: tpl });
  }

  root.O7FCRunner = {
    startSbcLoop: startSbcLoop,
    startFodderLadder: startFodderLadder,
    runCleanUnassigned: runCleanUnassigned,
    runSameAsLastTime: runSameAsLastTime,
    runUserTemplate: runUserTemplate,
    runPlayerPickHelper: runPlayerPickHelper,
    autoPickBestChallenge: autoPickBestChallenge,
    control: control
  };
})(typeof window !== 'undefined' ? window : globalThis);
