/* O7FC v8.0.0 PRO Exact FC 27 Math: Verified loans===-1/endTime/isEnrolledInAcademy Guards, Event Shield v3, Fodder Matrix & FUTGenie Gallery Engine
 * Features:
 * - Strict Event Shield (blockEventCards default ON + optional surgical TOTW / CONMEBOL exceptions)
 * - Active Squad & Bench Protection + Max Tradeable Price Cap
 * - Specific League/Nation/Club ID constraints, Min/Max Distinct & Same Leagues/Nations/Clubs
 * - Real FC Chemistry Engine (0-33) + Exact Position Matching when Chemistry > 0, Any-Position when 0
 * - Constraint-Locked Rating Upgrade Swaps (never breaks satisfied requirements)
 * - Re-roll support + 1-Tap Rating Cap Fix suggestion + Live Checklist (met/unmet)
 * - Streamlined Points SBC Solver (unique item.id deduplication, 30-player batching, Zero-Overshoot)
 */
(function (root) {
  'use strict';

  var STANDARD_RARE_FLAGS = { 0: true, 1: true };

  function toInt(v, fallback) {
    var n = parseInt(v, 10);
    return isNaN(n) ? (fallback || 0) : n;
  }

  function readBool(item, prop) {
    if (!item || item[prop] === undefined || item[prop] === null) return false;
    var v = item[prop];
    if (typeof v === 'function') {
      try { return v.call(item) === true; } catch (e) { return false; }
    }
    return v === true;
  }

  var EA_POSITION_MAP = {
    0: 'GK', 1: 'SW', 2: 'RWB', 3: 'RB', 4: 'RCB', 5: 'CB', 6: 'LCB',
    7: 'LB', 8: 'LWB', 9: 'RDM', 10: 'CDM', 11: 'LDM', 12: 'RM', 13: 'RCM',
    14: 'CM', 15: 'LCM', 16: 'LM', 17: 'RAM', 18: 'CAM', 19: 'LAM',
    20: 'RF', 21: 'CF', 22: 'LF', 23: 'RW', 24: 'RS', 25: 'ST', 26: 'LS', 27: 'LW'
  };

  function normalizePosition(pos) {
    if (pos === undefined || pos === null || pos === '') return '';
    if (typeof pos === 'number') {
      if (pos < 0) return '';
      return EA_POSITION_MAP[pos] || '';
    }
    var s = String(pos).trim();
    if (!s || s === '-1' || s === 'NONE' || s === 'UNKNOWN') return '';
    if (/^-?\d+$/.test(s)) {
      var n = parseInt(s, 10);
      if (n < 0) return '';
      return EA_POSITION_MAP[n] || '';
    }
    var up = s.toUpperCase();
    if (/^[A-Z]{2,3}$/.test(up)) return up;
    return '';
  }

  function isPlayerItem(item) {
    if (!item || typeof item !== 'object') return false;
    try {
      if (typeof item.isPlayer === 'function') {
        if (item.isPlayer() === false) return false;
      } else if (item.isPlayer === false) {
        return false;
      }
    } catch (e) {}

    var rawType = String(item.type || item.itemType || item.resourceType || '').trim().toLowerCase();
    if (rawType) {
      if (rawType !== 'player' && rawType !== 'item_player') {
        if (/(kit|badge|ball|manager|staff|stadium|vanity|consumable|contract|training|development|tifo|theme|chant|celebration|misc|coach|heal|fitness|chem)/i.test(rawType)) {
          return false;
        }
      }
    }

    var subType = String(item.itemSubType || item.subType || '').trim().toLowerCase();
    if (subType && /(kit|badge|ball|manager|staff|stadium|vanity|consumable|contract|training|tifo|theme|chant)/i.test(subType)) {
      return false;
    }

    var prefPos = item.preferredPosition !== undefined ? item.preferredPosition : item.position;
    if (prefPos === -1 || String(prefPos) === '-1') {
      return false;
    }

    var r = getItemRating(item);
    if (r < 45 || r > 99) return false;

    var nm = getItemName(item).trim().toLowerCase();
    if (/^(kit|kits|badge|badges|ball|balls|stadium|tifo|theme|chant|celebration|manager|home kit|away kit|third kit|club badge)\b/.test(nm)) {
      return false;
    }

    return true;
  }

  function getRarityId(item) {
    if (!item) return null;
    var rid = item.rarityId;
    if (rid === undefined || rid === null) rid = item.rarityID;
    if ((rid === undefined || rid === null) && item.itemState) rid = item.itemState.rarityId;
    if (rid !== undefined && rid !== null && rid !== '') {
      var n = parseInt(rid, 10);
      if (!isNaN(n)) return n;
    }
    return null;
  }

  function getRareFlag(item) {
    if (!item) return 0;
    var rf = item.rareflag;
    if (rf === undefined || rf === null) rf = item.rareFlag;
    if ((rf === undefined || rf === null) && item.itemState) rf = item.itemState.rareflag;
    if ((rf === undefined || rf === null) && typeof item.getRareFlag === 'function') {
      try { rf = item.getRareFlag(); } catch (e) {}
    }
    if (rf !== undefined && rf !== null && rf !== '') {
      var n = parseInt(rf, 10);
      if (!isNaN(n)) return n;
    }
    var rid = getRarityId(item);
    if (rid !== null) return rid;
    if (readBool(item, 'isIcon')) return 12;
    if (readBool(item, 'isHero')) return 72;
    if (readBool(item, 'isSpecial') || readBool(item, 'isPromo')) return 3;
    return 0;
  }

  function getItemRating(item) {
    if (!item) return 0;
    return toInt(item.rating !== undefined ? item.rating : item.ovr, 0);
  }

  function getItemId(item) {
    if (!item) return '';
    return String(item.id !== undefined ? item.id : (item.assetId !== undefined ? item.assetId : ''));
  }

  function getDefId(item) {
    if (!item) return '';
    return String(item.definitionId !== undefined ? item.definitionId : (item.assetId !== undefined ? item.assetId : getItemId(item)));
  }

  function getItemName(item) {
    if (!item) return 'Unknown';
    if (item.name) return String(item.name);
    if (item._staticData) {
      if (item._staticData.name) return String(item._staticData.name);
      var fn = item._staticData.firstName || '';
      var ln = item._staticData.lastName || '';
      if (fn || ln) return (fn + ' ' + ln).trim();
    }
    return 'Player #' + (item.assetId || getItemId(item) || '?');
  }

  function getQuality(item) {
    var r = getItemRating(item);
    if (r >= 75) return 'gold';
    if (r >= 65) return 'silver';
    return 'bronze';
  }

  function getLeagueId(item) {
    return toInt(item && (item.leagueId || (item._staticData && item._staticData.leagueId)), 0);
  }

  function getNationId(item) {
    return toInt(item && (item.nationId || (item._staticData && item._staticData.nationId)), 0);
  }

  function getClubId(item) {
    return toInt(item && (item.teamid || item.clubId || (item._staticData && item._staticData.teamid)), 0);
  }

  function getPositions(item) {
    var pos = [];
    if (!item) return pos;
    var prefRaw = item.preferredPosition !== undefined ? item.preferredPosition : item.position;
    var pref = normalizePosition(prefRaw);
    if (pref) pos.push(pref);
    if (Array.isArray(item.possiblePositions)) {
      for (var i = 0; i < item.possiblePositions.length; i++) {
        var p = normalizePosition(item.possiblePositions[i]);
        if (p && pos.indexOf(p) === -1) pos.push(p);
      }
    }
    return pos;
  }

  function isIconCard(item) {
    if (!item) return false;
    return readBool(item, 'isIcon') || getRareFlag(item) === 12;
  }

  function isHeroCard(item) {
    if (!item) return false;
    var rf = getRareFlag(item);
    if (readBool(item, 'isHero') || rf === 72) return true;
    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('hero') !== -1;
  }

  function isHallOfFutCard(item) {
    if (!item) return false;
    if (readBool(item, 'isHallOfFut')) return true;
    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('hall of fut') !== -1 || rName.indexOf('halloffut') !== -1;
  }

  function isPromoHeroCard(item) {
    if (!item || !isHeroCard(item)) return false;
    if (readBool(item, 'isPromoHero')) return true;
    var rf = getRareFlag(item);
    if (readBool(item, 'isPromo') && rf !== 72) return true;
    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('hero') !== -1 && (
      rName.indexOf('promo') !== -1 || rName.indexOf('winter') !== -1 || rName.indexOf('thunder') !== -1 ||
      rName.indexOf('barclays') !== -1 || rName.indexOf('ucl') !== -1 || rName.indexOf('campaign') !== -1 ||
      rName.indexOf('wildcard') !== -1 || rName.indexOf('prime') !== -1
    );
  }

  function isTotwCard(item) {
    if (!item) return false;
    var rf = getRareFlag(item);
    if (rf === 3) return true;
    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('totw') !== -1 || rName.indexOf('team of the week') !== -1 || rName === 'if';
  }

  function isConmebolLibertadores(item) {
    if (!item) return false;
    if (getLeagueId(item) === 1003) return true;
    var rName = String(item.rarityName || item.cardType || '').toLowerCase();
    return rName.indexOf('libertadores') !== -1;
  }

  function isConmebolSudamericana(item) {
    if (!item) return false;
    if (getLeagueId(item) === 1014) return true;
    var rName = String(item.rarityName || item.cardType || '').toLowerCase();
    return rName.indexOf('sudamericana') !== -1;
  }

  function isConmebolCard(item) {
    return isConmebolLibertadores(item) || isConmebolSudamericana(item);
  }

  function isHolographic(item) {
    if (!item) return false;
    if (readBool(item, 'isHolographic') || readBool(item, 'holographic')) return true;
    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('holographic') !== -1 || rName.indexOf('holo') !== -1 || rName.indexOf('pristine') !== -1;
  }

  function isRareForSbc(item) {
    if (!item) return false;
    try {
      if (typeof item.belongsToGroup === 'function') {
        if (item.belongsToGroup(4) === true) return true;
      }
    } catch (e) {}
    if (isConmebolSudamericana(item)) return false;
    if (isConmebolLibertadores(item)) return true;
    return getRareFlag(item) >= 1;
  }

  function isStandardCard(item) {
    if (!item) return false;
    if (isIconCard(item) || isHeroCard(item) || isHallOfFutCard(item) || isTotwCard(item) ||
        isHolographic(item) || readBool(item, 'isPromo') || readBool(item, 'isSpecial')) {
      return false;
    }
    var rid = getRarityId(item);
    if (rid !== null && rid >= 0 && STANDARD_RARE_FLAGS[rid] !== true) {
      return false;
    }
    var rf = getRareFlag(item);
    return STANDARD_RARE_FLAGS[rf] === true;
  }

  function isPromoOrEventCard(item) {
    return !isStandardCard(item);
  }

  function getCardTypeLabel(item) {
    if (!item) return 'Unknown';
    var rf = getRareFlag(item);
    var holoSuffix = isHolographic(item) ? (getItemRating(item) >= 88 ? ' (Pristine Holo)' : ' (Holo)') : '';
    if (isIconCard(item)) return 'Icon' + holoSuffix;
    if (isPromoHeroCard(item)) return 'Promo Hero' + holoSuffix;
    if (isHeroCard(item)) return 'Hero' + holoSuffix;
    if (isHallOfFutCard(item)) return 'Hall of FUT' + holoSuffix;
    if (isTotwCard(item)) return 'TOTW' + holoSuffix;
    if (isConmebolCard(item)) return (isConmebolLibertadores(item) ? 'CONMEBOL LIB' : 'CONMEBOL SUD') + holoSuffix;
    if (isHolographic(item)) return getItemRating(item) >= 88 ? 'Pristine Holographic' : 'Regular Holographic';
    var r = getItemRating(item);
    if (rf === 0) return r < 65 ? 'Bronze Common' : (r < 75 ? 'Silver Common' : 'Gold Common');
    if (rf === 1) return r < 65 ? 'Bronze Rare' : (r < 75 ? 'Silver Rare' : 'Gold Rare');
    return (item.cardType || item.rarityName || ('Event/Promo (rf:' + rf + ')')) + holoSuffix;
  }

  function isTradeable(item) {
    if (!item) return false;
    if (typeof item.untradeable === 'boolean') return !item.untradeable;
    if (typeof item.isTradeable === 'boolean') return item.isTradeable;
    return false;
  }

  function isFirstOwner(item) {
    if (!item) return false;
    if (typeof item.firstOwner === 'function') return readBool(item, 'firstOwner');
    if (typeof item.firstOwner === 'boolean') return item.firstOwner;
    if (typeof item.owners === 'number') return item.owners <= 1;
    if (item.marketDataMin === undefined && item.lastSalePrice === 0) return true;
    return false;
  }

  function isLoan(item) {
    if (!item || typeof item !== 'object') return false;
    // Direct EA UTItemEntity loan flags & prototype methods
    if (readBool(item, 'isLoan') || readBool(item, 'isLoaned') || readBool(item, 'loaned') ||
        readBool(item, 'isLimitedUse') || readBool(item, 'isTimeLimited') ||
        readBool(item, 'isTimedItem') || readBool(item, 'isTimedLoan') ||
        readBool(item, 'loanItem') || readBool(item, 'is_loan')) {
      return true;
    }
    if (item._staticData && (readBool(item._staticData, 'isLoan') || readBool(item._staticData, 'isLimitedUse'))) {
      return true;
    }
    // Verified EA FC 27 UTItemEntity rule: permanent cards ALWAYS have loans === -1 (and endTime === -1)
    if (typeof item.loans === 'number' && item.loans !== -1) {
      return true;
    }
    if (typeof item.endTime === 'number' && item.endTime > 0) {
      return true;
    }
    if (typeof item.loanMatches === 'number' && item.loanMatches > 0) return true;
    if (typeof item.loanDuration === 'number' && item.loanDuration > 0) return true;
    if (typeof item.loanRemaining === 'number' && item.loanRemaining > 0) return true;
    if (typeof item.expirationTime === 'number' && item.expirationTime > 0) return true;

    if (item.loansInfo && typeof item.loansInfo === 'object') {
      var lt = item.loansInfo.loanType;
      var ltStr = lt !== undefined && lt !== null ? String(lt).trim().toUpperCase() : '';
      if ((ltStr && ltStr !== '0' && ltStr !== 'NONE' && ltStr !== 'FALSE') ||
          Number(item.loansInfo.loanDuration || 0) > 0 ||
          Number(item.loansInfo.timeRemaining || 0) > 0 ||
          Number(item.loansInfo.matchesRemaining || 0) > 0) {
        return true;
      }
    }

    var stateStr = String(item.itemState || item.pile || item.type || '').trim().toLowerCase();
    if (stateStr === 'loan' || stateStr === 'loaned') return true;

    var rName = String(item.rarityName || item.cardType || (item._metaData && item._metaData.name) || '').toLowerCase();
    if (/\bloan\b|إعارة|اعاره/.test(rName)) return true;

    if (item._itemState && (readBool(item._itemState, 'isLoan') || readBool(item._itemState, 'isLoaned'))) return true;

    return false;
  }

  function snapEaPriceDown(rawPrice) {
    var p = Math.floor(Number(rawPrice) || 0);
    if (p <= 200) return 200;
    var step = 50;
    if (p > 100000) step = 1000;
    else if (p > 50000) step = 500;
    else if (p > 10000) step = 250;
    else if (p > 1000) step = 100;
    var snapped = Math.floor(p / step) * step;
    if (snapped >= p) snapped = Math.max(200, snapped - step);
    return snapped;
  }

  function readAuctionBuyNow(item) {
    if (!item || typeof item !== 'object') return 0;
    var auc = item._auction || item.auctionData || null;
    if (!auc && typeof item.getAuctionData === 'function') {
      try { auc = item.getAuctionData(); } catch (e) {}
    }
    if (!auc || typeof auc !== 'object') return 0;
    var st = String(auc.tradeState || auc.state || '').toLowerCase();
    if (st === 'closed' || st === 'expired' || st === 'sold') return 0;
    if (typeof auc.expires === 'number' && auc.expires < 0) return 0;
    var bin = Number(auc.buyNowPrice || auc.buynowprice || 0);
    if (!isFinite(bin) || bin < 150) return 0;
    return Math.round(bin);
  }

  function isEvolution(item) {
    if (!item) return false;
    if (readBool(item, 'isEnrolledInAcademy') || readBool(item, 'isEvolution') || readBool(item, 'inEvolution')) return true;
    if (item.evolutionId || item.academyId || item.academySlotId) return true;
    var rName = String(item.rarityName || (item._metaData && item._metaData.name) || '').toLowerCase();
    return rName.indexOf('evolution') !== -1 || rName.indexOf('evo') !== -1;
  }

  /* Exact FC 27 Launch Item Score Fallback Table (13 ratings verified & corrected) */
  var FC27_SCORE_TABLE = {
    75: 90, 76: 100, 77: 120, 78: 140, 79: 160,
    80: 180, 81: 280, 82: 340, 83: 410, 84: 830,
    85: 2100, 86: 4100, 87: 5500, 88: 8300, 89: 11000,
    90: 14000, 91: 19000, 92: 20000, 93: 25000, 94: 30000,
    95: 40000, 96: 55000, 97: 85000, 98: 90000, 99: 100000
  };

  /* Live EA item score FIRST; fallback uses exact FC 27 rarity × Holographic (1.50x) multiplicative stack */
  function getItemSbcScore(item) {
    if (!item) return 0;
    var direct = toInt(item.sbcScore || item.itemScore || item.score || 0, 0);
    if (direct > 0) return direct;
    var r = getItemRating(item);
    var base = 20;
    if (r >= 75) base = FC27_SCORE_TABLE[Math.min(99, r)] || 90;
    else if (r >= 65) base = 35;
    else base = 20;

    var rarityMult = 1.0;
    if (isPromoHeroCard(item)) rarityMult = 1.75;
    else if (isIconCard(item) || isHallOfFutCard(item)) rarityMult = 1.50;
    else if (isHeroCard(item) || isTotwCard(item)) rarityMult = 1.25;
    else if (isPromoOrEventCard(item) && !isConmebolCard(item) && !isHolographic(item)) rarityMult = 1.50;
    else if (readBool(item, 'isPromo')) rarityMult = 1.50;

    var holoMult = isHolographic(item) ? 1.50 : 1.0;
    return Math.round(base * rarityMult * holoMult);
  }

  function isDuplicate(item) {
    if (!item) return false;
    return Boolean(item.isDuplicate === true || item.duplicateId > 0 || item.inUnassigned === true || item.inSbcStorage === true || item.__o7Storage === true || item.pile === 'sbcStorage');
  }

  function estimateItemCost(item) {
    if (!item) return 999999;
    if (typeof item.estimatedCost === 'number' && item.estimatedCost > 0) return item.estimatedCost;
    if (typeof item.lastSalePrice === 'number' && item.lastSalePrice > 0) return item.lastSalePrice;
    var r = getItemRating(item);
    var rf = getRareFlag(item);
    if (isPromoOrEventCard(item) && !isConmebolCard(item)) return Math.max(12000, r * 220);
    if (r < 65) return rf === 1 ? 250 : 200;
    if (r < 75) return rf === 1 ? 450 : 300;
    if (r <= 81) return rf === 1 ? 650 : 400;
    if (r === 82) return 700;
    if (r === 83) return 1100;
    if (r === 84) return 2200;
    if (r === 85) return 4500;
    if (r === 86) return 7500;
    if (r === 87) return 11500;
    if (r === 88) return 16500;
    if (r === 89) return 23000;
    if (r >= 90) return 35000 + (r - 90) * 15000;
    return 1000;
  }

  /* Official EA FC 27 Squad Rating Formula (Brick Slots count as OVR 50 inside the 11-slot denominator!) */
  function calculateSquadRating(ratings, brickCount) {
    var list = (ratings || []).map(function (v) { return toInt(v, 0); });
    var bricks = Math.max(0, toInt(brickCount, 0));
    for (var b = 0; b < bricks; b++) list.push(50);
    if (!list.length) return 0;
    var n = list.length;
    var sum = 0;
    for (var i = 0; i < n; i++) sum += list[i];
    var avg = sum / n;
    var excess = 0;
    for (var j = 0; j < n; j++) {
      if (list[j] > avg) excess += (list[j] - avg);
    }
    return Math.floor(Math.round(sum + excess) / n);
  }

  /* Exact Decimal OVR for Squads Header Bar (e.g. 89.72) */
  function calculateDecimalSquadRating(ratings, brickCount) {
    var list = (ratings || []).map(function (v) { return toInt(v, 0); });
    var bricks = Math.max(0, toInt(brickCount, 0));
    for (var b = 0; b < bricks; b++) list.push(50);
    if (!list.length) return 0;
    var n = list.length;
    var sum = 0;
    for (var i = 0; i < n; i++) sum += list[i];
    var avg = sum / n;
    var excess = 0;
    for (var j = 0; j < n; j++) {
      if (list[j] > avg) excess += (list[j] - avg);
    }
    return Math.round(((sum + excess) / n) * 100) / 100;
  }

  function countDistinct(list, key) {
    var map = {};
    var cnt = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i][key];
      if (v && !map[v]) { map[v] = true; cnt++; }
    }
    return cnt;
  }

  function maxSameCount(list, key) {
    var map = {};
    var best = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i][key];
      if (!v) continue;
      map[v] = (map[v] || 0) + 1;
      if (map[v] > best) best = map[v];
    }
    return best;
  }

  function countWithValue(list, key, targetVal) {
    var c = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i][key] === targetVal) c++;
    }
    return c;
  }

  function buildFrequencyMap(list, key) {
    var map = {};
    for (var i = 0; i < list.length; i++) {
      var v = list[i][key];
      if (v) map[v] = (map[v] || 0) + 1;
    }
    return map;
  }

  function buildTopKSet(freqMap, k, requiredArr) {
    var chosen = {};
    var count = 0;
    if (Array.isArray(requiredArr)) {
      for (var r = 0; r < requiredArr.length; r++) {
        var rid = toInt(requiredArr[r] && requiredArr[r].id, 0);
        if (rid && !chosen[rid]) {
          chosen[rid] = true;
          count++;
        }
      }
    }
    var entries = Object.keys(freqMap).map(function (id) {
      return { id: toInt(id, 0), cnt: freqMap[id] };
    });
    entries.sort(function (a, b) {
      if (b.cnt !== a.cnt) return b.cnt - a.cnt;
      return a.id - b.id;
    });
    for (var i = 0; i < entries.length && count < k; i++) {
      if (entries[i].id && !chosen[entries[i].id]) {
        chosen[entries[i].id] = true;
        count++;
      }
    }
    return chosen;
  }

  function sumSquaresByKey(list, key) {
    var m = buildFrequencyMap(list, key);
    var total = 0;
    var keys = Object.keys(m);
    for (var i = 0; i < keys.length; i++) {
      var c = m[keys[i]];
      total += c * c;
    }
    return total;
  }

  function sumPoolAffinity(list, key, poolFreqMap) {
    if (!poolFreqMap) return 0;
    var total = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i][key];
      if (v && poolFreqMap[v]) total += poolFreqMap[v];
    }
    return total;
  }

  function findDominantValue(pool, key) {
    var map = {};
    var bestVal = 0;
    var bestCount = 0;
    for (var i = 0; i < pool.length; i++) {
      var v = pool[i][key];
      if (!v) continue;
      map[v] = (map[v] || 0) + 1;
      if (map[v] > bestCount) { bestCount = map[v]; bestVal = v; }
    }
    return bestVal;
  }

  function assignPlayersToSlotPositions(selected, slotPositions) {
    if (!Array.isArray(slotPositions) || slotPositions.length !== selected.length) {
      return selected.slice();
    }
    var assigned = new Array(selected.length);
    var used = {};
    var order = selected.map(function (p, idx) { return { p: p, idx: idx, flex: (p.positions && p.positions.length) || 99 }; });
    order.sort(function (a, b) { return a.flex - b.flex; });

    for (var s = 0; s < slotPositions.length; s++) {
      var want = String(slotPositions[s] || '').toUpperCase();
      if (!want) continue;
      for (var k = 0; k < order.length; k++) {
        var o = order[k];
        if (used[o.idx]) continue;
        if (o.p.positions && o.p.positions.indexOf(want) !== -1) {
          assigned[s] = o.p;
          used[o.idx] = true;
          break;
        }
      }
    }
    var remIdx = 0;
    for (var s2 = 0; s2 < slotPositions.length; s2++) {
      if (assigned[s2]) continue;
      while (remIdx < selected.length && used[remIdx]) remIdx++;
      if (remIdx < selected.length) {
        assigned[s2] = selected[remIdx];
        used[remIdx] = true;
      }
    }
    return assigned;
  }

  /* Official EA FC 27 Chemistry (0-33): ICONs +1 Nation & +1 to every league; Heroes & Hall of FUT +1 League & +1 Nation */
  function calculateSquadChemistry(selected, slotPositions) {
    if (!selected || !selected.length) return 0;
    var arranged = (Array.isArray(slotPositions) && slotPositions.length === selected.length)
      ? assignPlayersToSlotPositions(selected, slotPositions)
      : selected;

    var inPos = [];
    var clubCounts = {};
    var nationCounts = {};
    var leagueCounts = {};
    var activeIcons = 0;

    for (var i = 0; i < arranged.length; i++) {
      var p = arranged[i];
      if (!p) { inPos.push(false); continue; }
      var slotPos = (Array.isArray(slotPositions) && slotPositions[i]) ? String(slotPositions[i]).toUpperCase() : '';
      var matchesPos = !slotPos || !p.positions || !p.positions.length || p.positions.indexOf(slotPos) !== -1;
      inPos.push(matchesPos);
      if (!matchesPos) continue;

      var effClub = p.normalizedClubId || p.clubId;
      if (effClub && !p.isIcon && !p.isHero && !p.isHallOfFut) {
        clubCounts[effClub] = (clubCounts[effClub] || 0) + 1;
      }
      if (p.nationId) {
        nationCounts[p.nationId] = (nationCounts[p.nationId] || 0) + 1;
      }
      if (p.isIcon) {
        activeIcons++;
      } else if (p.leagueId) {
        leagueCounts[p.leagueId] = (leagueCounts[p.leagueId] || 0) + 1;
      }
    }

    var totalChem = 0;
    for (var j = 0; j < arranged.length; j++) {
      var pl = arranged[j];
      if (!pl || !inPos[j]) continue;
      if (pl.isIcon || pl.isHero || pl.isHallOfFut) {
        totalChem += 3;
        continue;
      }
      var pts = 0;
      var effC = pl.normalizedClubId || pl.clubId;
      var cc = effC ? (clubCounts[effC] || 0) : 0;
      if (cc >= 7) pts += 3; else if (cc >= 4) pts += 2; else if (cc >= 2) pts += 1;

      var nc = pl.nationId ? (nationCounts[pl.nationId] || 0) : 0;
      if (nc >= 8) pts += 3; else if (nc >= 5) pts += 2; else if (nc >= 2) pts += 1;

      var lc = (pl.leagueId ? (leagueCounts[pl.leagueId] || 0) : 0) + (pl.leagueId ? activeIcons : 0);
      if (lc >= 8) pts += 3; else if (lc >= 5) pts += 2; else if (lc >= 3) pts += 1;

      totalChem += Math.min(3, pts);
    }
    return totalChem;
  }

  function evaluateConstraints(selected, req, slotPositions, poolFreqs) {
    var rating = calculateSquadRating(selected.map(function (x) { return x.rating; }), req.brickCount || 0);
    var rare = 0, gold = 0, silver = 0, bronze = 0, goldRare = 0, silverRare = 0, bronzeRare = 0, fo = 0, totw = 0, ovrCnt = 0, eventCnt = 0;
    for (var i = 0; i < selected.length; i++) {
      var x = selected[i];
      if (x.isRare) rare++;
      if (x.quality === 'gold') { gold++; if (x.isRare) goldRare++; }
      else if (x.quality === 'silver') { silver++; if (x.isRare) silverRare++; }
      else { bronze++; if (x.isRare) bronzeRare++; }
      if (x.firstOwner) fo++;
      if (x.isTotw) totw++;
      if (req.minOvrValue > 0 && x.rating >= req.minOvrValue) ovrCnt++;
      if (x.isEvent) eventCnt++;
    }

    var distinctLeagues = countDistinct(selected, 'leagueId');
    var distinctNations = countDistinct(selected, 'nationId');
    var distinctClubs = countDistinct(selected, 'clubId');
    var sameLeague = maxSameCount(selected, 'leagueId');
    var sameNation = maxSameCount(selected, 'nationId');
    var sameClub = maxSameCount(selected, 'clubId');
    var chem = req.minChemistry > 0 ? calculateSquadChemistry(selected, slotPositions) : 0;

    var hardViolations = 0;
    var checklist = [];
    var unmet = [];

    function check(label, met, actual, requiredText, weight) {
      checklist.push({ label: label, met: met, actual: actual, required: requiredText });
      if (!met) {
        hardViolations += (weight || 1);
        unmet.push(label + ' (' + actual + '/' + requiredText + ')');
      }
    }

    if (req.minSquadRating > 0) {
      var rMet = rating >= req.minSquadRating;
      checklist.push({ label: 'تقييم الفريق', met: rMet, actual: rating, required: '≥ ' + req.minSquadRating });
      if (!rMet) unmet.push('تقييم الفريق ' + rating + '/' + req.minSquadRating);
    }
    if (req.minRare > 0) check('كروت نادرة (Rare)', rare >= req.minRare, rare, '≥ ' + req.minRare, Math.max(1, req.minRare - rare));
    if (req.minGold > 0) check('ذهبي (Gold)', gold >= req.minGold, gold, '≥ ' + req.minGold, Math.max(1, req.minGold - gold) * 2);
    if (req.minSilver > 0) check('فضي (Silver)', silver >= req.minSilver, silver, '≥ ' + req.minSilver, Math.max(1, req.minSilver - silver) * 2);
    if (req.minBronze > 0) check('برونزي (Bronze)', bronze >= req.minBronze, bronze, '≥ ' + req.minBronze, Math.max(1, req.minBronze - bronze) * 2);
    if (req.minGoldRare > 0) check('ذهبي نادر', goldRare >= req.minGoldRare, goldRare, '≥ ' + req.minGoldRare, Math.max(1, req.minGoldRare - goldRare) * 3);
    if (req.minSilverRare > 0) check('فضي نادر', silverRare >= req.minSilverRare, silverRare, '≥ ' + req.minSilverRare, Math.max(1, req.minSilverRare - silverRare) * 3);
    if (req.minBronzeRare > 0) check('برونزي نادر', bronzeRare >= req.minBronzeRare, bronzeRare, '≥ ' + req.minBronzeRare, Math.max(1, req.minBronzeRare - bronzeRare) * 3);
    if (req.minFirstOwner > 0) check('المالك الأول', fo >= req.minFirstOwner, fo, '≥ ' + req.minFirstOwner, Math.max(1, req.minFirstOwner - fo));
    if (req.minTotw > 0) check('TOTW', totw >= req.minTotw, totw, '≥ ' + req.minTotw, (req.minTotw - totw) * 3);
    if (req.minOvrValue > 0 && req.minOvrCount > 0) {
      check('لاعبين OVR ≥ ' + req.minOvrValue, ovrCnt >= req.minOvrCount, ovrCnt, '≥ ' + req.minOvrCount, Math.max(1, req.minOvrCount - ovrCnt));
    }

    var specL = req.requiredLeagues || [];
    for (var sl = 0; sl < specL.length; sl++) {
      var cntL = countWithValue(selected, 'leagueId', toInt(specL[sl].id, 0));
      var needL = toInt(specL[sl].min, 1);
      check('دوري #' + specL[sl].id, cntL >= needL, cntL, '≥ ' + needL, Math.max(1, needL - cntL) * 2);
    }
    var specN = req.requiredNations || [];
    for (var sn = 0; sn < specN.length; sn++) {
      var cntN = countWithValue(selected, 'nationId', toInt(specN[sn].id, 0));
      var needN = toInt(specN[sn].min, 1);
      check('جنسية #' + specN[sn].id, cntN >= needN, cntN, '≥ ' + needN, Math.max(1, needN - cntN) * 2);
    }
    var specC = req.requiredClubs || [];
    for (var sc = 0; sc < specC.length; sc++) {
      var cntC = countWithValue(selected, 'clubId', toInt(specC[sc].id, 0));
      var needC = toInt(specC[sc].min, 1);
      check('نادي #' + specC[sc].id, cntC >= needC, cntC, '≥ ' + needC, Math.max(1, needC - cntC) * 2);
    }

    if (req.minSameLeague > 0) check('نفس الدوري', sameLeague >= req.minSameLeague, sameLeague, '≥ ' + req.minSameLeague, Math.max(1, req.minSameLeague - sameLeague));
    if (req.maxSameLeague > 0) check('أقصى نفس الدوري', sameLeague <= req.maxSameLeague, sameLeague, '≤ ' + req.maxSameLeague, Math.max(1, sameLeague - req.maxSameLeague));
    if (req.minSameNation > 0) check('نفس الجنسية', sameNation >= req.minSameNation, sameNation, '≥ ' + req.minSameNation, Math.max(1, req.minSameNation - sameNation));
    if (req.maxSameNation > 0) check('أقصى نفس الجنسية', sameNation <= req.maxSameNation, sameNation, '≤ ' + req.maxSameNation, Math.max(1, sameNation - req.maxSameNation));
    if (req.minSameClub > 0) check('نفس النادي', sameClub >= req.minSameClub, sameClub, '≥ ' + req.minSameClub, Math.max(1, req.minSameClub - sameClub));
    if (req.maxSameClub > 0) check('أقصى نفس النادي', sameClub <= req.maxSameClub, sameClub, '≤ ' + req.maxSameClub, Math.max(1, sameClub - req.maxSameClub));

    if (req.minLeagues > 0) check('دوريات مختلفة', distinctLeagues >= req.minLeagues, distinctLeagues, '≥ ' + req.minLeagues, Math.max(1, req.minLeagues - distinctLeagues));
    if (req.maxLeagues > 0) check('أقصى عدد دوريات', distinctLeagues <= req.maxLeagues, distinctLeagues, '≤ ' + req.maxLeagues, Math.max(1, distinctLeagues - req.maxLeagues));
    if (req.minNations > 0) check('جنسيات مختلفة', distinctNations >= req.minNations, distinctNations, '≥ ' + req.minNations, Math.max(1, req.minNations - distinctNations));
    if (req.maxNations > 0) check('أقصى عدد جنسيات', distinctNations <= req.maxNations, distinctNations, '≤ ' + req.maxNations, Math.max(1, distinctNations - req.maxNations));
    if (req.minClubs > 0) check('أندية مختلفة', distinctClubs >= req.minClubs, distinctClubs, '≥ ' + req.minClubs, Math.max(1, req.minClubs - distinctClubs));
    if (req.maxClubs > 0) check('أقصى عدد أندية', distinctClubs <= req.maxClubs, distinctClubs, '≤ ' + req.maxClubs, Math.max(1, distinctClubs - req.maxClubs));

    if (req.minChemistry > 0) check('التناغم (Chemistry)', chem >= req.minChemistry, chem, '≥ ' + req.minChemistry, Math.max(1, req.minChemistry - chem));

    // Smooth secondary concentration score to escape 1-step plateaus (maxLeagues/maxNations/maxClubs/minSame/Chemistry)
    var softScore = 0;
    if (req.maxLeagues > 0 || req.minSameLeague > 0 || req.minChemistry > 0) {
      softScore += sumSquaresByKey(selected, 'leagueId') * 10 + sumPoolAffinity(selected, 'leagueId', poolFreqs && poolFreqs.leagueId);
    }
    if (req.maxNations > 0 || req.minSameNation > 0 || req.minChemistry > 0) {
      softScore += sumSquaresByKey(selected, 'nationId') * 10 + sumPoolAffinity(selected, 'nationId', poolFreqs && poolFreqs.nationId);
    }
    if (req.maxClubs > 0 || req.minSameClub > 0 || req.minChemistry > 0) {
      softScore += sumSquaresByKey(selected, 'clubId') * 10 + sumPoolAffinity(selected, 'clubId', poolFreqs && poolFreqs.clubId);
    }
    if (req.minChemistry > 0) softScore += chem * 12;

    return {
      rating: rating,
      chemistry: chem,
      eventCount: eventCnt,
      hardViolations: hardViolations,
      softScore: softScore,
      ratingGap: req.minSquadRating > 0 ? Math.max(0, req.minSquadRating - rating) : 0,
      checklist: checklist,
      unmet: unmet
    };
  }

  function sortPoolByPriority(pool, priority, preferDupes) {
    pool.sort(function (a, b) {
      if (priority === 'lowest_rating') {
        if (a.rating !== b.rating) return a.rating - b.rating;
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        return a.cost - b.cost;
      }
      if (priority === 'cheapest_cost') {
        if (a.cost !== b.cost) return a.cost - b.cost;
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        return a.rating - b.rating;
      }
      if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
      if (a.rating !== b.rating) return a.rating - b.rating;
      return a.cost - b.cost;
    });
  }

  function solveCheapest(candidates, requirements, options) {
    var req = Object.assign({
      squadSize: 11,
      minPlayers: 11,
      minSquadRating: 0,
      minRare: 0,
      minGold: 0,
      minSilver: 0,
      minBronze: 0,
      minGoldRare: 0,
      minSilverRare: 0,
      minBronzeRare: 0,
      exactQuality: null,
      minQuality: null,
      maxQuality: null,
      minFirstOwner: 0,
      minTotw: 0,
      minOvrValue: 0,
      minOvrCount: 0,
      minSameLeague: 0,
      maxSameLeague: 0,
      minSameNation: 0,
      maxSameNation: 0,
      minSameClub: 0,
      maxSameClub: 0,
      minLeagues: 0,
      maxLeagues: 0,
      minNations: 0,
      maxNations: 0,
      minClubs: 0,
      maxClubs: 0,
      requiredLeagues: [],
      requiredNations: [],
      requiredClubs: [],
      minChemistry: 0,
      minPlayerChemistry: 0,
      brickCount: 0,
      slotPositions: null
    }, requirements || {});

    var opt = options || {};
    var neededCount = toInt(req.squadSize || req.count, 11);
    var minPlayers = toInt(req.minPlayers, neededCount);
    var targetRating = toInt(req.minSquadRating || req.targetRating, 0);
    req.minSquadRating = targetRating;
    var slotPositions = req.slotPositions || null;

    var blockEventCards = (opt.blockEventCards !== undefined)
      ? Boolean(opt.blockEventCards)
      : (opt.allowSpecialCards !== true);
    var allowRequiredTotwOnly = opt.allowRequiredTotwOnly === true;
    var allowConmebolFodder = opt.allowConmebolFodder === true;

    if (blockEventCards && req.minTotw > 0 && !allowRequiredTotwOnly) {
      return {
        ok: false,
        blockedByEventShield: true,
        squad: [],
        squadRating: 0,
        squadChemistry: 0,
        totalCost: 0,
        eligibleCount: 0,
        checklist: [{ label: 'TOTW مطلوب', met: false, actual: 0, required: '≥ ' + req.minTotw }],
        reason: 'التحدي يطلب ' + req.minTotw + ' كارت TOTW وأنت مفعّل درع منع كروت الأحداث 🛡️ (تقدر تفعّل استثناء TOTW المطلوب من القواعد لو حابب).'
      };
    }

    var allowTradeable = opt.allowTradeable === true;
    var maxTradeablePrice = toInt(opt.maxTradeablePrice, 0);
    var minRating = toInt(opt.minRating, 45);
    var maxRating = toInt(opt.maxRating, 84);
    var preferDupes = opt.preferDuplicates !== false;
    var pullPriority = opt.pullPriority || 'storage_first';

    var lockedSet = {};
    var lockedList = opt.lockedIds || [];
    for (var L = 0; L < lockedList.length; L++) lockedSet[String(lockedList[L])] = true;

    var activeSquadSet = {};
    var activeList = opt.activeSquadIds || [];
    for (var A = 0; A < activeList.length; A++) activeSquadSet[String(activeList[A])] = true;

    var excludeSet = {};
    var excludeList = opt.excludeIds || [];
    for (var E = 0; E < excludeList.length; E++) excludeSet[String(excludeList[E])] = true;

    var skipped = { locked: 0, activeSquad: 0, loan: 0, promo: 0, tradeable: 0, priceCap: 0, ratingCap: 0, ratingFloor: 0, quality: 0, excluded: 0 };
    var eligible = [];
    var totwReserve = [];

    for (var i = 0; i < (candidates || []).length; i++) {
      var c = candidates[i];
      if (!c || !isPlayerItem(c)) continue;
      var id = getItemId(c);
      var defId = getDefId(c);
      var r = getItemRating(c);
      var q = getQuality(c);
      var tr = isTradeable(c);
      var cost = estimateItemCost(c);

      if (excludeSet[id]) { skipped.excluded++; continue; }
      if (lockedSet[id] || lockedSet[defId]) { skipped.locked++; continue; }
      if (activeSquadSet[id] || activeSquadSet[defId]) { skipped.activeSquad++; continue; }
      if (isLoan(c) || isEvolution(c)) { skipped.loan++; continue; }
      if (!allowTradeable && tr) { skipped.tradeable++; continue; }
      if (allowTradeable && tr && maxTradeablePrice > 0 && cost > maxTradeablePrice) { skipped.priceCap++; continue; }
      if (r > maxRating) { skipped.ratingCap++; continue; }
      if (r < minRating) { skipped.ratingFloor++; continue; }
      // Auto-tighten pool quality when ALL slots require a specific quality (e.g. 5 Gold on a 5-slot SBC -> 0 Bronze ever!)
      var effExactQ = req.exactQuality;
      var effMinQ = req.minQuality;
      var effMaxQ = req.maxQuality;
      if (!effExactQ && (req.minGold >= neededCount || req.minGoldRare >= neededCount)) effMinQ = 'gold';
      if (!effExactQ && !effMinQ && (req.minSilver >= neededCount || req.minSilverRare >= neededCount)) effExactQ = 'silver';
      if (!effExactQ && !effMinQ && (req.minBronze >= neededCount || req.minBronzeRare >= neededCount)) effExactQ = 'bronze';

      if (effExactQ && q !== effExactQ) { skipped.quality++; continue; }
      if (effMinQ === 'gold' && r < 75) { skipped.quality++; continue; }
      if (effMinQ === 'silver' && r < 65) { skipped.quality++; continue; }
      if (effMaxQ === 'silver' && r >= 75) { skipped.quality++; continue; }
      if (effMaxQ === 'bronze' && r >= 65) { skipped.quality++; continue; }

      var isEvent = isPromoOrEventCard(c);
      var isTotw = isTotwCard(c);
      var isConmebol = isConmebolCard(c);
      if (allowConmebolFodder && isConmebol && r <= 82) {
        isEvent = false;
      }

      var entry = {
        raw: c,
        id: id,
        defId: defId,
        rating: r,
        quality: q,
        rareflag: getRareFlag(c),
        isRare: isRareForSbc(c),
        isTotw: isTotw,
        isEvent: isEvent,
        isIcon: isIconCard(c),
        isHero: isHeroCard(c),
        isHallOfFut: isHallOfFutCard(c),
        firstOwner: isFirstOwner(c),
        tradeable: tr,
        leagueId: getLeagueId(c),
        nationId: getNationId(c),
        clubId: getClubId(c),
        normalizedClubId: toInt(c.__normalizedClubId || getClubId(c), 0),
        positions: getPositions(c),
        cost: cost,
        dupe: isDuplicate(c),
        fromStorage: Boolean(c.__o7Storage || c.inSbcStorage || c.pile === 'sbcStorage')
      };

      if (blockEventCards && isEvent) {
        if (allowRequiredTotwOnly && req.minTotw > 0 && isTotw) {
          totwReserve.push(entry);
        } else {
          skipped.promo++;
        }
        continue;
      }

      eligible.push(entry);
    }

    sortPoolByPriority(eligible, pullPriority, preferDupes);
    sortPoolByPriority(totwReserve, 'cheapest_cost', preferDupes);

    var uniquePool = [];
    var seenDef = {};
    for (var u = 0; u < eligible.length; u++) {
      if (!seenDef[eligible[u].defId]) {
        seenDef[eligible[u].defId] = true;
        uniquePool.push(eligible[u]);
      }
    }

    var injectedTotw = [];
    if (blockEventCards && allowRequiredTotwOnly && req.minTotw > 0) {
      for (var tw = 0; tw < totwReserve.length && injectedTotw.length < req.minTotw; tw++) {
        if (!seenDef[totwReserve[tw].defId]) {
          seenDef[totwReserve[tw].defId] = true;
          injectedTotw.push(totwReserve[tw]);
        }
      }
      if (injectedTotw.length < req.minTotw) {
        return {
          ok: false,
          squad: [],
          squadRating: 0,
          squadChemistry: 0,
          totalCost: 0,
          eligibleCount: uniquePool.length,
          skippedReasons: skipped,
          checklist: [{ label: 'TOTW', met: false, actual: injectedTotw.length, required: '≥ ' + req.minTotw }],
          reason: 'مفيش كروت TOTW كفاية جوه سقف الريت (' + maxRating + '): متاح ' + injectedTotw.length + '/' + req.minTotw
        };
      }
    }

    var totalAvailable = uniquePool.length + injectedTotw.length;
    if (totalAvailable < minPlayers) {
      var rp = [];
      if (skipped.quality > 0) rp.push('فلتر الجودة استبعد ' + skipped.quality);
      if (skipped.promo > 0 && blockEventCards) rp.push('درع الأحداث حمى ' + skipped.promo);
      if (skipped.activeSquad > 0) rp.push('التشكيلة النشطة ' + skipped.activeSquad);
      if (skipped.ratingCap > 0) rp.push('أعلى من السقف (' + maxRating + '): ' + skipped.ratingCap);
      if (skipped.tradeable > 0 && !allowTradeable) rp.push('قابل للبيع: ' + skipped.tradeable);
      if (skipped.priceCap > 0) rp.push('أغلى من حد السعر: ' + skipped.priceCap);
      var failObj = {
        ok: false,
        squad: [],
        squadRating: 0,
        squadChemistry: 0,
        totalCost: 0,
        eligibleCount: totalAvailable,
        skippedReasons: skipped,
        checklist: [],
        reason: 'الكروت المتاحة (' + totalAvailable + '/' + minPlayers + ') مش كفاية لشروط التحدي. ' + rp.join(' · ')
      };
      if (!opt._noSuggest && skipped.ratingCap > 0) {
        failObj.suggestedMaxRating = findSuggestedMaxRating(candidates, req, opt, maxRating);
      }
      return failObj;
    }

    var leagueFreq = buildFrequencyMap(uniquePool, 'leagueId');
    var nationFreq = buildFrequencyMap(uniquePool, 'nationId');
    var clubFreq = buildFrequencyMap(uniquePool, 'clubId');
    var poolFreqs = { leagueId: leagueFreq, nationId: nationFreq, clubId: clubFreq };

    var topLeagues = req.maxLeagues > 0 ? buildTopKSet(leagueFreq, req.maxLeagues, req.requiredLeagues) : null;
    var topNations = req.maxNations > 0 ? buildTopKSet(nationFreq, req.maxNations, req.requiredNations) : null;
    var topClubs = req.maxClubs > 0 ? buildTopKSet(clubFreq, req.maxClubs, req.requiredClubs) : null;

    var domLeague = (req.minSameLeague > 0 || req.minChemistry > 0) ? findDominantValue(uniquePool, 'leagueId') : 0;
    var domNation = (req.minSameNation > 0 || req.minChemistry > 0) ? findDominantValue(uniquePool, 'nationId') : 0;
    var domClub = (req.minSameClub > 0) ? findDominantValue(uniquePool, 'clubId') : 0;

    var needsClustering = Boolean(
      topLeagues || topNations || topClubs || domLeague || domNation || domClub ||
      (req.requiredLeagues && req.requiredLeagues.length) ||
      (req.requiredNations && req.requiredNations.length) ||
      (req.requiredClubs && req.requiredClubs.length)
    );

    if (needsClustering) {
      var reqLeagueIds = {};
      (req.requiredLeagues || []).forEach(function (x) { reqLeagueIds[toInt(x.id, 0)] = true; });
      var reqNationIds = {};
      (req.requiredNations || []).forEach(function (x) { reqNationIds[toInt(x.id, 0)] = true; });
      var reqClubIds = {};
      (req.requiredClubs || []).forEach(function (x) { reqClubIds[toInt(x.id, 0)] = true; });

      uniquePool.sort(function (a, b) {
        var scoreA = (reqLeagueIds[a.leagueId] ? 12 : 0) + (reqNationIds[a.nationId] ? 12 : 0) + (reqClubIds[a.clubId] ? 13 : 0) +
                     (topLeagues && topLeagues[a.leagueId] ? 10 : 0) + (topNations && topNations[a.nationId] ? 10 : 0) + (topClubs && topClubs[a.clubId] ? 10 : 0) +
                     (domLeague && a.leagueId === domLeague ? 4 : 0) + (domNation && a.nationId === domNation ? 3 : 0) + (domClub && a.clubId === domClub ? 5 : 0) +
                     (req.maxLeagues > 0 ? Math.min(5, (leagueFreq[a.leagueId] || 0) * 0.5) : 0) +
                     (req.maxNations > 0 ? Math.min(5, (nationFreq[a.nationId] || 0) * 0.5) : 0) +
                     (req.maxClubs > 0 ? Math.min(5, (clubFreq[a.clubId] || 0) * 0.5) : 0);
        var scoreB = (reqLeagueIds[b.leagueId] ? 12 : 0) + (reqNationIds[b.nationId] ? 12 : 0) + (reqClubIds[b.clubId] ? 13 : 0) +
                     (topLeagues && topLeagues[b.leagueId] ? 10 : 0) + (topNations && topNations[b.nationId] ? 10 : 0) + (topClubs && topClubs[b.clubId] ? 10 : 0) +
                     (domLeague && b.leagueId === domLeague ? 4 : 0) + (domNation && b.nationId === domNation ? 3 : 0) + (domClub && b.clubId === domClub ? 5 : 0) +
                     (req.maxLeagues > 0 ? Math.min(5, (leagueFreq[b.leagueId] || 0) * 0.5) : 0) +
                     (req.maxNations > 0 ? Math.min(5, (nationFreq[b.nationId] || 0) * 0.5) : 0) +
                     (req.maxClubs > 0 ? Math.min(5, (clubFreq[b.clubId] || 0) * 0.5) : 0);
        if (Math.abs(scoreA - scoreB) > 0.001) return scoreB - scoreA;
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        if (a.rating !== b.rating) return a.rating - b.rating;
        return a.cost - b.cost;
      });
    }

    var pickStandard = Math.max(0, Math.min(neededCount - injectedTotw.length, uniquePool.length));
    var selected = injectedTotw.concat(uniquePool.slice(0, pickStandard));
    var remaining = uniquePool.slice(pickStandard);

    function squadStateKey(list) {
      return list.map(function (x) { return x.id; }).sort().join(',');
    }

    // Phase 1: Constraint-Guided Hill Climbing with Plateau-Breaker (escapes maxLeagues/maxNations/maxClubs local minima)
    var curEval = evaluateConstraints(selected, req, slotPositions, poolFreqs);
    var visitedStates = {};
    visitedStates[squadStateKey(selected)] = true;
    var repairPasses = 0;

    while (curEval.hardViolations > 0 && repairPasses < 80) {
      repairPasses++;
      var bestSwap = null;
      var bestViol = curEval.hardViolations;
      var bestSoft = curEval.softScore;
      var bestCostDelta = Infinity;
      var bestKey = '';

      for (var si = 0; si < selected.length; si++) {
        if (blockEventCards && allowRequiredTotwOnly && selected[si].isTotw) continue;
        var oldP = selected[si];
        for (var ri = 0; ri < remaining.length; ri++) {
          var cand = remaining[ri];
          selected[si] = cand;
          var sKey = squadStateKey(selected);
          if (visitedStates[sKey]) {
            selected[si] = oldP;
            continue;
          }
          var ev = evaluateConstraints(selected, req, slotPositions, poolFreqs);
          selected[si] = oldP;
          var costDelta = cand.cost - oldP.cost;

          var strictlyBetter = (ev.hardViolations < curEval.hardViolations) ||
                               (ev.hardViolations === curEval.hardViolations && ev.softScore > curEval.softScore);
          if (!strictlyBetter) continue;

          var beatsBest = false;
          if (!bestSwap) {
            beatsBest = true;
          } else if (ev.hardViolations < bestViol) {
            beatsBest = true;
          } else if (ev.hardViolations === bestViol) {
            if (ev.softScore > bestSoft) beatsBest = true;
            else if (ev.softScore === bestSoft && costDelta < bestCostDelta) beatsBest = true;
          }

          if (beatsBest) {
            bestViol = ev.hardViolations;
            bestSoft = ev.softScore;
            bestCostDelta = costDelta;
            bestKey = sKey;
            bestSwap = { si: si, ri: ri, ev: ev };
          }
        }
      }

      if (!bestSwap) break;
      visitedStates[bestKey] = true;
      var swappedOut = selected[bestSwap.si];
      selected[bestSwap.si] = remaining[bestSwap.ri];
      remaining[bestSwap.ri] = swappedOut;
      curEval = bestSwap.ev;
    }

    // Phase 2: Constraint-Locked Rating Upgrade (NEVER increases hardViolations!)
    if (targetRating > 0) {
      var upGuard = 0;
      while (curEval.rating < targetRating && upGuard < 100) {
        upGuard++;
        var bestUp = null;
        var bestMetric = Infinity;

        for (var ui = 0; ui < selected.length; ui++) {
          if (blockEventCards && allowRequiredTotwOnly && selected[ui].isTotw) continue;
          var curP = selected[ui];
          for (var ur = 0; ur < remaining.length; ur++) {
            var upCand = remaining[ur];
            if (upCand.rating <= curP.rating) continue;
            selected[ui] = upCand;
            var upEv = evaluateConstraints(selected, req, slotPositions);
            selected[ui] = curP;

            if (upEv.hardViolations > curEval.hardViolations) continue;

            var ratingJump = upCand.rating - curP.rating;
            var metric = ratingJump * 10000 + (upCand.dupe ? 0 : 1500) + upCand.cost;
            if (metric < bestMetric) {
              bestMetric = metric;
              bestUp = { si: ui, ri: ur, ev: upEv };
            }
          }
        }

        if (!bestUp) break;
        var oldLow = selected[bestUp.si];
        selected[bestUp.si] = remaining[bestUp.ri];
        remaining[bestUp.ri] = oldLow;
        curEval = bestUp.ev;
      }
    }

    // Phase 3: Any-Position Mode vs Position-Matched Chemistry Mode
    if (req.minChemistry > 0) {
      selected = assignPlayersToSlotPositions(selected, slotPositions);
    }

    var finalEval = evaluateConstraints(selected, req, slotPositions);
    var finalCost = 0;
    var storageCount = 0;
    var tradeableCount = 0;
    for (var fc = 0; fc < selected.length; fc++) {
      finalCost += selected[fc].cost;
      if (selected[fc].fromStorage || selected[fc].dupe) storageCount++;
      if (selected[fc].tradeable) tradeableCount++;
    }

    if (finalEval.unmet.length) {
      var resFail = {
        ok: false,
        squad: selected.map(function (x) { return x.raw; }),
        squadIds: selected.map(function (x) { return x.id; }),
        squadRating: finalEval.rating,
        squadChemistry: finalEval.chemistry,
        totalCost: finalCost,
        sourceBreakdown: { storage: storageCount, club: selected.length - storageCount, tradeable: tradeableCount, events: finalEval.eventCount },
        eligibleCount: totalAvailable,
        skippedReasons: skipped,
        checklist: finalEval.checklist,
        reason: 'شروط التحدي ناقصة: ' + finalEval.unmet.join(' · ')
      };
      if (!opt._noSuggest && (finalEval.ratingGap > 0 || skipped.ratingCap > 0)) {
        resFail.suggestedMaxRating = findSuggestedMaxRating(candidates, req, opt, maxRating);
      }
      return resFail;
    }

    return {
      ok: true,
      squad: selected.map(function (x) { return x.raw; }),
      squadIds: selected.map(function (x) { return x.id; }),
      squadRating: finalEval.rating,
      squadChemistry: finalEval.chemistry,
      totalCost: finalCost,
      sourceBreakdown: { storage: storageCount, club: selected.length - storageCount, tradeable: tradeableCount, events: finalEval.eventCount },
      eligibleCount: totalAvailable,
      skippedReasons: skipped,
      checklist: finalEval.checklist,
      reason: 'تم تحقيق كل الشروط (' + selected.length + ' لاعب · ريت ' + finalEval.rating + (req.minChemistry > 0 ? (' · تناغم ' + finalEval.chemistry) : '') + ')'
    };
  }

  function findSuggestedMaxRating(candidates, req, opt, currentCap) {
    var limit = Math.min(92, currentCap + 5);
    for (var tryCap = currentCap + 1; tryCap <= limit; tryCap++) {
      var trialOpt = Object.assign({}, opt, { maxRating: tryCap, _noSuggest: true });
      var trial = solveCheapest(candidates, req, trialOpt);
      if (trial && trial.ok) return tryCap;
    }
    return null;
  }

  function analyzeClubFodder(clubItems, storageItems, stopRating) {
    var map = {};
    var storageMap = {};

    (Array.isArray(storageItems) ? storageItems : []).forEach(function (item) {
      var id = getItemId(item);
      if (id) storageMap[id] = item;
    });

    (Array.isArray(clubItems) ? clubItems : []).forEach(function (item) {
      var id = getItemId(item);
      if (id && !map[id]) map[id] = item;
    });
    Object.keys(storageMap).forEach(function (id) {
      if (!map[id]) map[id] = storageMap[id];
    });

    var items = Object.keys(map).map(function (id) { return map[id]; });
    var ratingCutoff = Math.max(0, toInt(stopRating, 88));
    var counts = { total: items.length, storageCount: 0, r83: 0, r84: 0, r85: 0, r86: 0, r87: 0, stopCount: 0 };
    items.forEach(function (item) {
      var id = getItemId(item);
      var rating = getItemRating(item);
      if (storageMap[id] || isDuplicate(item)) counts.storageCount++;
      if (rating === 83) counts.r83++;
      if (rating === 84) counts.r84++;
      if (rating === 85) counts.r85++;
      if (rating === 86) counts.r86++;
      if (rating === 87) counts.r87++;
      if (rating >= ratingCutoff) counts.stopCount++;
    });
    counts.total = counts.storageCount;
    counts.ratedPool = items.filter(function (item) {
      var rating = getItemRating(item);
      return rating >= 75 && rating < ratingCutoff;
    });
    return counts;
  }

  /* Interactive Club Fodder Matrix (82, 83, 84, 85, 86, 87, 88+ safe fodder counts & estimated value) */
  function computeClubFodderMatrix(items, options) {
    var opt = options || {};
    var blockEvents = opt.blockEventCards !== false;
    var buckets = { 82: 0, 83: 0, 84: 0, 85: 0, 86: 0, 87: 0, 88: 0 };
    var totalSafe = 0;
    var totalEvents = 0;
    var totalLoans = 0;
    var totalEvos = 0;
    var estClubValue = 0;
    var seen = {};

    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !isPlayerItem(it)) continue;
      var id = getItemId(it);
      if (id && seen[id]) continue;
      if (id) seen[id] = true;

      if (isLoan(it)) { totalLoans++; continue; }
      if (isEvolution(it)) { totalEvos++; continue; }

      var ev = isPromoOrEventCard(it);
      if (ev) totalEvents++;
      var r = getItemRating(it);
      estClubValue += estimateItemCost(it);
      if (blockEvents && ev) continue;

      totalSafe++;
      if (r === 82) buckets[82]++;
      else if (r === 83) buckets[83]++;
      else if (r === 84) buckets[84]++;
      else if (r === 85) buckets[85]++;
      else if (r === 86) buckets[86]++;
      else if (r === 87) buckets[87]++;
      else if (r >= 88) buckets[88]++;
    }

    return {
      buckets: buckets,
      totalSafe: totalSafe,
      totalEvents: totalEvents,
      totalLoans: totalLoans,
      totalEvos: totalEvos,
      estClubValue: estClubValue
    };
  }

  /* Exact FC 27 Streamlined / One-Click Points Solver (3 Modes: balanced 1-batch zero-overshoot | low_to_high | high_to_low + Unassigned Recycle) */
  function solvePointsChallenge(candidates, targetPoints, currentPoints, options) {
    var opt = options || {};
    var target = toInt(targetPoints, 0);
    var current = toInt(currentPoints, 0);
    var remainingNeeded = Math.max(0, target - current);
    var maxBatchSize = Math.max(1, Math.min(30, toInt(opt.maxBatchSize, 30)));
    var pointsMode = opt.pointsMode || 'balanced';
    var unassignedOnly = opt.unassignedOnly === true;

    if (remainingNeeded <= 0) {
      return {
        ok: true, complete: true, partial: false, pointsMode: pointsMode,
        selected: [], batches: [], totalBatches: 0, maxBatchSize: maxBatchSize,
        totalPoints: 0, neededPoints: 0, overshoot: 0, totalCost: 0,
        sourceBreakdown: { storage: 0, club: 0, tradeable: 0, events: 0 },
        reason: 'التحدي مكتمل بالفعل.'
      };
    }

    var blockEventCards = (opt.blockEventCards !== undefined)
      ? Boolean(opt.blockEventCards)
      : (opt.allowSpecialCards !== true);
    var allowConmebolFodder = opt.allowConmebolFodder === true;
    var allowTradeable = opt.allowTradeable === true;
    var maxTradeablePrice = toInt(opt.maxTradeablePrice, 0);
    var minCardRating = toInt(opt.minCardRating, 0);
    var minRating = Math.max(toInt(opt.minRating, 45), minCardRating);
    var maxRating = toInt(opt.maxRating, 88);
    var preferDupes = opt.preferDuplicates !== false;
    var minQuality = opt.minQuality || null;
    var exactQuality = opt.exactQuality || null;
    var rareOnly = opt.rareOnly === true;

    var lockedSet = {};
    (opt.lockedIds || []).forEach(function (x) { lockedSet[String(x)] = true; });
    var activeSquadSet = {};
    (opt.activeSquadIds || []).forEach(function (x) { activeSquadSet[String(x)] = true; });

    var pool = [];
    var seenItemIds = {};

    for (var i = 0; i < (candidates || []).length; i++) {
      var c = candidates[i];
      if (!c || !isPlayerItem(c)) continue;
      if (unassignedOnly && !c.inUnassigned && !c.__o7Unassigned && c.pile !== 'purchased') continue;
      var id = getItemId(c);
      var defId = getDefId(c);
      if (id && seenItemIds[id]) continue;
      if (id) seenItemIds[id] = true;

      var r = getItemRating(c);
      var tr = isTradeable(c);
      var cost = estimateItemCost(c);

      if (lockedSet[id] || lockedSet[defId]) continue;
      if (activeSquadSet[id] || activeSquadSet[defId]) continue;
      if (isLoan(c) || isEvolution(c)) continue;

      var isEvent = isPromoOrEventCard(c);
      if (allowConmebolFodder && isConmebolCard(c) && r <= 82) isEvent = false;
      if (blockEventCards && isEvent) continue;

      if (!allowTradeable && tr) continue;
      if (allowTradeable && tr && maxTradeablePrice > 0 && cost > maxTradeablePrice) continue;
      if (r > maxRating || r < minRating) continue;
      var qCard = getQuality(c);
      if (exactQuality && qCard !== exactQuality) continue;
      if (minQuality === 'gold' && r < 75) continue;
      if (minQuality === 'silver' && r < 65) continue;
      if (rareOnly && !isRareForSbc(c)) continue;

      var pts = getItemSbcScore(c);
      var fromStorage = Boolean(c.__o7Storage || c.inSbcStorage || c.pile === 'sbcStorage' || isDuplicate(c));
      pool.push({
        raw: c,
        id: id,
        rating: r,
        points: pts,
        cost: cost,
        tradeable: tr,
        isEvent: isEvent,
        coinsPerPt: pts > 0 ? (cost / pts) : 9999,
        dupe: fromStorage
      });
    }

    if (!pool.length) {
      return {
        ok: false, complete: false, partial: false, pointsMode: pointsMode,
        selected: [], batches: [], totalBatches: 0, maxBatchSize: maxBatchSize,
        totalPoints: 0, neededPoints: remainingNeeded, overshoot: 0, totalCost: 0,
        sourceBreakdown: { storage: 0, club: 0, tradeable: 0, events: 0 },
        reason: unassignedOnly
          ? 'مفيش كروت مؤهلة في Unassigned جوه سقف الريت (' + maxRating + ').'
          : 'مفيش كروت مسموحة جوه سقف الريت (' + maxRating + ') لتحدي النقط.'
      };
    }

    function runGreedyOrder(sortedPool, maxCardsCap) {
      var sel = [];
      var sum = 0;
      var used = {};
      var limit = maxCardsCap || sortedPool.length;
      for (var k = 0; k < sortedPool.length && sel.length < limit; k++) {
        if (sum + sortedPool[k].points <= remainingNeeded) {
          sel.push(sortedPool[k]);
          used[k] = true;
          sum += sortedPool[k].points;
          if (sum >= remainingNeeded) break;
        }
      }
      if (sum < remainingNeeded && sel.length < limit) {
        var gap = remainingNeeded - sum;
        var bestIdx = -1;
        for (var t = 0; t < sortedPool.length; t++) {
          if (used[t]) continue;
          if (sortedPool[t].points >= gap) {
            if (bestIdx === -1 || sortedPool[t].points < sortedPool[bestIdx].points ||
                (sortedPool[t].points === sortedPool[bestIdx].points && sortedPool[t].cost < sortedPool[bestIdx].cost)) {
              bestIdx = t;
            }
          }
        }
        if (bestIdx >= 0) {
          sel.push(sortedPool[bestIdx]);
          used[bestIdx] = true;
          sum += sortedPool[bestIdx].points;
        } else {
          for (var r2 = 0; r2 < sortedPool.length && sel.length < limit; r2++) {
            if (!used[r2]) {
              sel.push(sortedPool[r2]);
              used[r2] = true;
              sum += sortedPool[r2].points;
              if (sum >= remainingNeeded) break;
            }
          }
        }
      }
      if (sum > remainingNeeded && sel.length > 0) {
        for (var pass = 0; pass < 3; pass++) {
          var improved = false;
          for (var si = sel.length - 1; si >= 0; si--) {
            var cur = sel[si];
            var neededFromSlot = remainingNeeded - (sum - cur.points);
            if (neededFromSlot <= 0) {
              sum -= cur.points;
              sel.splice(si, 1);
              improved = true;
              continue;
            }
            var bestRep = -1;
            for (var ui = 0; ui < sortedPool.length; ui++) {
              if (used[ui]) continue;
              var cand = sortedPool[ui];
              if (cand.points >= neededFromSlot && cand.points < cur.points) {
                if (bestRep === -1 || cand.points < sortedPool[bestRep].points) bestRep = ui;
              }
            }
            if (bestRep >= 0) {
              sum = sum - cur.points + sortedPool[bestRep].points;
              sel[si] = sortedPool[bestRep];
              used[bestRep] = true;
              improved = true;
            }
          }
          if (!improved) break;
        }
      }
      var costSum = 0;
      for (var c2 = 0; c2 < sel.length; c2++) costSum += sel[c2].cost;
      return { selected: sel, sumPts: sum, totalCost: costSum, overshoot: Math.max(0, sum - remainingNeeded) };
    }

    var selected = [];
    var sumPts = 0;

    if (pointsMode === 'high_to_low') {
      var hiPool = pool.slice().sort(function (a, b) {
        if (b.points !== a.points) return b.points - a.points;
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        return a.cost - b.cost;
      });
      var hiRes = runGreedyOrder(hiPool, pool.length);
      selected = hiRes.selected;
      sumPts = hiRes.sumPts;
    } else if (pointsMode === 'low_to_high') {
      var loPool = pool.slice().sort(function (a, b) {
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        if (Math.abs(a.coinsPerPt - b.coinsPerPt) > 0.04) return a.coinsPerPt - b.coinsPerPt;
        if (a.rating !== b.rating) return a.rating - b.rating;
        return b.points - a.points;
      });
      var loRes = runGreedyOrder(loPool, pool.length);
      selected = loRes.selected;
      sumPts = loRes.sumPts;
    } else {
      var orderA = pool.slice().sort(function (a, b) {
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        if (Math.abs(a.coinsPerPt - b.coinsPerPt) > 0.05) return a.coinsPerPt - b.coinsPerPt;
        return b.points - a.points;
      });
      var orderB = pool.slice().sort(function (a, b) {
        if (b.points !== a.points) return b.points - a.points;
        if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
        return a.coinsPerPt - b.coinsPerPt;
      });
      var avgPerSlot = remainingNeeded / maxBatchSize;
      var orderC = pool.slice().sort(function (a, b) {
        var aFits = a.points >= avgPerSlot ? 0 : 1;
        var bFits = b.points >= avgPerSlot ? 0 : 1;
        if (aFits !== bFits) return aFits - bFits;
        if (aFits === 0) {
          if (Math.abs(a.coinsPerPt - b.coinsPerPt) > 0.06) return a.coinsPerPt - b.coinsPerPt;
          if (preferDupes && a.dupe !== b.dupe) return a.dupe ? -1 : 1;
          return a.points - b.points;
        }
        return b.points - a.points;
      });

      var candPlans = [
        runGreedyOrder(orderC, maxBatchSize),
        runGreedyOrder(orderB, maxBatchSize),
        runGreedyOrder(orderA, pool.length)
      ];
      var bestPlan = null;
      for (var cp = 0; cp < candPlans.length; cp++) {
        var pl = candPlans[cp];
        if (!bestPlan) { bestPlan = pl; continue; }
        var plDone = pl.sumPts >= remainingNeeded;
        var bestDone = bestPlan.sumPts >= remainingNeeded;
        if (plDone && !bestDone) { bestPlan = pl; continue; }
        if (!plDone && bestDone) continue;
        var plBatches = Math.ceil(pl.selected.length / maxBatchSize);
        var bestBatches = Math.ceil(bestPlan.selected.length / maxBatchSize);
        if (plBatches !== bestBatches) {
          if (plBatches < bestBatches) bestPlan = pl;
          continue;
        }
        var plScore = pl.overshoot * 3 + pl.totalCost * 0.05;
        var bestScore = bestPlan.overshoot * 3 + bestPlan.totalCost * 0.05;
        if (plScore < bestScore) bestPlan = pl;
      }
      selected = bestPlan.selected;
      sumPts = bestPlan.sumPts;
    }

    var rawSelected = selected.map(function (x) { return x.raw; });
    var batches = [];
    var storageCnt = 0, tradeCnt = 0, evCnt = 0, totalCost = 0;
    for (var sIdx2 = 0; sIdx2 < selected.length; sIdx2++) {
      if (selected[sIdx2].dupe) storageCnt++;
      if (selected[sIdx2].tradeable) tradeCnt++;
      if (selected[sIdx2].isEvent) evCnt++;
      totalCost += selected[sIdx2].cost;
    }

    for (var off = 0; off < selected.length; off += maxBatchSize) {
      var slice = selected.slice(off, off + maxBatchSize);
      var bPts = 0;
      for (var k = 0; k < slice.length; k++) bPts += slice[k].points;
      batches.push({
        batchIndex: batches.length + 1,
        items: slice.map(function (x) { return x.raw; }),
        itemIds: slice.map(function (x) { return x.id; }),
        count: slice.length,
        points: bPts
      });
    }

    var complete = sumPts >= remainingNeeded;
    var overshoot = Math.max(0, sumPts - remainingNeeded);
    return {
      ok: rawSelected.length > 0,
      complete: complete,
      partial: !complete && rawSelected.length > 0,
      pointsMode: pointsMode,
      selected: rawSelected,
      selectedIds: selected.map(function (x) { return x.id; }),
      batches: batches,
      totalBatches: batches.length,
      maxBatchSize: maxBatchSize,
      totalPoints: sumPts,
      neededPoints: remainingNeeded,
      overshoot: overshoot,
      totalCost: totalCost,
      sourceBreakdown: {
        storage: storageCnt,
        club: rawSelected.length - storageCnt,
        tradeable: tradeCnt,
        events: evCnt
      },
      reason: complete
        ? ('جاهز: ' + rawSelected.length + ' لاعب على ' + batches.length + ' دفعة (' + sumPts.toLocaleString() + ' نقطة · هدر +' + overshoot.toLocaleString() + ')')
        : ('متاح فقط ' + sumPts.toLocaleString() + ' من أصل ' + remainingNeeded.toLocaleString() + ' نقطة مطلوبة (إرسال جزئي).')
    };
  }

  function scoreItemForGallery(item) {
    if (!item || isLoan(item)) return 0;
    if (isEvolution(item)) {
      var baseR = toInt(item.baseRating || item.originalRating || getItemRating(item), 75);
      return baseR >= 75 ? (FC27_SCORE_TABLE[Math.min(99, baseR)] || 90) : (baseR >= 65 ? 35 : 20);
    }
    return getItemSbcScore(item);
  }

  /* Exact FC 27 FUT Gallery Multi-Tier Tag Multiplier Calculator (Each tag multiplies ONLY matching cards' points!) */
  function scoreGallerySet(items) {
    var list = (items || []).filter(function (x) { return x && !isLoan(x); });
    var baseScore = 0;
    var foCnt = 0, foPts = 0;
    var brCnt = 0, brPts = 0;
    var svCnt = 0, svPts = 0;
    var holoCnt = 0, holoPts = 0;
    var heroCnt = 0, heroPts = 0;
    var totwCnt = 0, totwPts = 0;

    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var pts = scoreItemForGallery(it);
      baseScore += pts;
      var r = isEvolution(it) ? toInt(it.baseRating || it.originalRating || getItemRating(it), 75) : getItemRating(it);

      if (isFirstOwner(it)) { foCnt++; foPts += pts; }
      if (r < 65) { brCnt++; brPts += pts; }
      else if (r < 75) { svCnt++; svPts += pts; }
      if (isHolographic(it)) { holoCnt++; holoPts += pts; }
      if (isHeroCard(it) || isHallOfFutCard(it)) { heroCnt++; heroPts += pts; }
      if (isTotwCard(it)) { totwCnt++; totwPts += pts; }
    }

    var bonusScore = 0;
    var bonusPct = 0;
    var tags = [];

    function applyTier(label, cnt, subPts, t1, p1, t2, p2, t3, p3) {
      var pct = 0;
      if (cnt >= t3) pct = p3;
      else if (cnt >= t2) pct = p2;
      else if (cnt >= t1) pct = p1;
      if (pct > 0) {
        bonusScore += Math.round(subPts * (pct / 100));
        bonusPct += pct;
        tags.push(label + ' +' + pct + '%');
      }
    }

    applyTier('First Owner', foCnt, foPts, 5, 150, 10, 300, 20, 500);
    applyTier('Bronze', brCnt, brPts, 5, 20, 10, 40, 20, 80);
    applyTier('Silver', svCnt, svPts, 5, 15, 10, 30, 20, 60);
    applyTier('Holographic', holoCnt, holoPts, 2, 8, 4, 12, 6, 20);
    applyTier('Heroic', heroCnt, heroPts, 2, 8, 4, 12, 6, 20);
    applyTier('TOTW', totwCnt, totwPts, 3, 4, 6, 8, 10, 15);

    var totalScore = baseScore + bonusScore;
    var grade = 'D', estTokens = 10;
    if (totalScore >= 8500) { grade = 'S'; estTokens = 120; }
    else if (totalScore >= 4500) { grade = 'A'; estTokens = 75; }
    else if (totalScore >= 2200) { grade = 'B'; estTokens = 45; }
    else if (totalScore >= 1000) { grade = 'C'; estTokens = 25; }

    return {
      count: list.length,
      firstOwnerCount: foCnt,
      baseScore: baseScore,
      bonusScore: bonusScore,
      bonusPct: bonusPct,
      totalScore: totalScore,
      grade: grade,
      estTokens: estTokens,
      tags: tags
    };
  }

  /* EA Legal Transfer Market Price Step Ladder */
  function snapEaPriceUp(rawPrice) {
    var p = Math.ceil(Number(rawPrice) || 0);
    if (p <= 200) return 200;
    var step = 50;
    if (p > 100000) step = 1000;
    else if (p > 50000) step = 500;
    else if (p > 10000) step = 250;
    else if (p > 1000) step = 100;
    return Math.ceil(p / step) * step;
  }

  function eaTaxNet(sellPrice, buyPrice) {
    var sell = toInt(sellPrice, 0);
    var buy = toInt(buyPrice, 0);
    var afterTax = Math.floor(sell * 0.95);
    var breakEvenExact = buy > 0 ? Math.ceil(buy / 0.95) : 0;
    var minLegalSell = buy > 0 ? snapEaPriceUp(breakEvenExact) : 0;
    if (buy > 0 && Math.floor(minLegalSell * 0.95) <= buy) {
      minLegalSell = snapEaPriceUp(minLegalSell + 1);
    }
    var minProfitAtLegalSell = buy > 0 ? (Math.floor(minLegalSell * 0.95) - buy) : 0;
    return {
      sellPrice: sell,
      buyPrice: buy,
      tax: sell - afterTax,
      afterTax: afterTax,
      netProfit: afterTax - buy,
      breakEvenExact: breakEvenExact,
      minProfitableSellPrice: minLegalSell,
      minProfitAtLegalSell: minProfitAtLegalSell
    };
  }

  function compareBuyVsCraft(marketCost, fodderUnitCost, fodderCount) {
    var buy = toInt(marketCost, 0);
    var craft = toInt(fodderUnitCost, 0) * toInt(fodderCount, 11);
    var cheaper = buy <= craft ? 'buy' : 'craft';
    return {
      buyCost: buy,
      craftCost: craft,
      diff: Math.abs(buy - craft),
      recommendation: cheaper === 'buy'
        ? 'أرخص تشتري الكارت من السوق (وفر ' + Math.abs(buy - craft).toLocaleString() + ' كوين)'
        : 'أرخص تعمله من Fodder ناديك (وفر ' + Math.abs(buy - craft).toLocaleString() + ' كوين)'
    };
  }

  /* Multi-Listing Verified Price Analysis (Snipe/Outlier Filter + Confidence Level) */
  function computeVerifiedPriceFromBins(bins, totalListings, passesDone) {
    var clean = [];
    for (var i = 0; i < (bins || []).length; i++) {
      var v = toInt(bins[i], 0);
      if (v >= 150) clean.push(v);
    }
    clean.sort(function (a, b) { return a - b; });
    if (!clean.length) {
      return {
        verifiedPrice: 0,
        lowestBin: 0,
        secondBin: 0,
        medianTop3: 0,
        sampleCount: 0,
        confidence: 'extinct',
        isSnipeOutlier: false,
        note: 'غير موجود في السوق حالياً (قد يكون منقرض أو نادر جداً!)'
      };
    }

    var lowest = clean[0];
    var second = clean.length >= 2 ? clean[1] : lowest;
    var top3 = clean.slice(0, Math.min(3, clean.length));
    var medianTop3 = top3[Math.floor(top3.length / 2)];

    // Snipe outlier protection: if 1 single listing is < 60% of the 2nd lowest BIN, use 2nd lowest BIN as reliable value
    var isSnipeOutlier = clean.length >= 2 && lowest < Math.floor(second * 0.60);
    var verified = isSnipeOutlier ? second : lowest;

    var listingsCount = toInt(totalListings, clean.length);
    var confidence = 'high';
    var note = 'سعر مؤكد من ' + clean.length + ' عرض نشط';
    if (clean.length === 1) {
      confidence = 'medium';
      note = 'عرض واحد فقط في السوق (ثقة متوسطة)';
    } else if (listingsCount >= 20 && toInt(passesDone, 1) < 2) {
      confidence = 'medium';
      note = 'صفحة مزدحمة — قد توجد عروض أرخص قليلاً';
    } else if (isSnipeOutlier) {
      note = 'تم استبعاد عرض شاذ (' + lowest.toLocaleString() + ') واعتماد السعر الحقيقي (' + verified.toLocaleString() + ')';
    }

    return {
      verifiedPrice: verified,
      lowestBin: lowest,
      secondBin: second,
      medianTop3: medianTop3,
      sampleCount: clean.length,
      confidence: confidence,
      isSnipeOutlier: isSnipeOutlier,
      note: note
    };
  }

  /* Smart Player Pick Evaluator (highest_price | highest_rating | event_priority + Unverified/Extinct & Hard Decision Guard) */
  function evaluatePlayerPickOptions(entries, options) {
    var opt = options || {};
    var mode = opt.mode || 'highest_price'; // 'highest_price' | 'highest_rating' | 'event_priority'
    var stopOnUnverifiedPrice = opt.stopOnUnverifiedPrice !== false;
    var hardDecisionGuard = opt.hardDecisionGuard !== false;
    var manualThresholdCoins = toInt(opt.manualThresholdCoins, 25000);
    var list = entries || [];

    if (!list.length) {
      return {
        ok: false,
        chosenIndex: -1,
        chosen: null,
        needsManualDecision: true,
        manualReason: 'لا توجد خيارات ظاهرة داخل الـ Player Pick.',
        ranked: []
      };
    }

    var enriched = [];
    var unverifiedCards = [];
    var expensiveCards = [];
    var strongEventCards = [];

    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var item = (e && e.item) ? e.item : e;
      var rating = getItemRating(item);
      var isEvent = isPromoOrEventCard(item);
      var dupe = Boolean((e && e.isDuplicate) || isDuplicate(item));
      var priceInfo = (e && e.priceInfo) ? e.priceInfo : null;
      var verifiedPrice = priceInfo ? toInt(priceInfo.verifiedPrice, 0) : toInt(e && e.verifiedPrice, 0);
      var confidence = priceInfo ? (priceInfo.confidence || 'unverified') : (verifiedPrice > 0 ? 'high' : 'unverified');
      var score = getItemSbcScore(item);

      var row = {
        index: (e && e.index !== undefined) ? e.index : i,
        item: item,
        name: getItemName(item),
        rating: rating,
        cardType: getCardTypeLabel(item),
        isEvent: isEvent,
        isDuplicate: dupe,
        verifiedPrice: verifiedPrice,
        confidence: confidence,
        priceNote: (priceInfo && priceInfo.note) ? priceInfo.note : '',
        itemScore: score
      };
      enriched.push(row);

      if (confidence === 'extinct' || confidence === 'error' || confidence === 'unverified') {
        unverifiedCards.push(row);
      }
      if (verifiedPrice >= manualThresholdCoins) {
        expensiveCards.push(row);
      }
      if (isEvent && rating >= 87) {
        strongEventCards.push(row);
      }
    }

    var ranked = enriched.slice();
    ranked.sort(function (a, b) {
      if (mode === 'highest_price') {
        if (a.verifiedPrice !== b.verifiedPrice) return b.verifiedPrice - a.verifiedPrice;
        if (a.isEvent !== b.isEvent) return a.isEvent ? -1 : 1;
        if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? 1 : -1;
        if (a.rating !== b.rating) return b.rating - a.rating;
        return b.itemScore - a.itemScore;
      }
      if (mode === 'event_priority') {
        if (a.isEvent !== b.isEvent) return a.isEvent ? -1 : 1;
        if (a.rating !== b.rating) return b.rating - a.rating;
        if (a.verifiedPrice !== b.verifiedPrice) return b.verifiedPrice - a.verifiedPrice;
        if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? 1 : -1;
        return b.itemScore - a.itemScore;
      }
      // highest_rating
      if (a.rating !== b.rating) return b.rating - a.rating;
      if (a.isEvent !== b.isEvent) return a.isEvent ? -1 : 1;
      if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? 1 : -1;
      if (a.verifiedPrice !== b.verifiedPrice) return b.verifiedPrice - a.verifiedPrice;
      return b.itemScore - a.itemScore;
    });

    var needsManual = false;
    var reasons = [];

    if (mode === 'highest_price' && stopOnUnverifiedPrice && unverifiedCards.length > 0) {
      needsManual = true;
      reasons.push('يوجد كارت سعره غير مؤكد/منقرض في السوق (' + unverifiedCards.map(function (x) { return x.name + ' ' + x.rating; }).join('، ') + ') — راجعه بنفسك قبل الاختيار');
    }
    if (hardDecisionGuard && expensiveCards.length >= 2) {
      needsManual = true;
      reasons.push('يوجد ' + expensiveCards.length + ' لاعبين غاليين (≥ ' + manualThresholdCoins.toLocaleString() + ' كوين) في نفس الـ Pick');
    }
    if (hardDecisionGuard && strongEventCards.length >= 2) {
      needsManual = true;
      reasons.push('يوجد ' + strongEventCards.length + ' كروت أحداث قوية (87+) في نفس الـ Pick');
    }

    var winner = ranked[0];
    var modeLabel = mode === 'highest_price' ? 'الأعلى سعراً' : (mode === 'event_priority' ? 'أولوية كروت الأحداث' : 'أعلى ريت');
    return {
      ok: true,
      mode: mode,
      modeLabel: modeLabel,
      chosenIndex: winner.index,
      chosen: winner,
      ranked: ranked,
      needsManualDecision: needsManual,
      manualReason: reasons.join(' · '),
      summary: 'المرشح الأفضل (' + modeLabel + '): ' + winner.name + ' (' + winner.rating + ' · ' + winner.cardType + ')' +
        (winner.verifiedPrice > 0 ? (' · السعر المؤكد: ' + winner.verifiedPrice.toLocaleString() + ' كوين') : '')
    };
  }

  /* Normalize Arabic-Indic (٠-٩) & Persian (۰-۹) digits to ASCII 0-9 */
  function normalizeDigits(str) {
    return String(str || '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  }

  function formatRequirementsSummary(req) {
    var parts = [];
    parts.push((req.minPlayers || req.squadSize || 11) + ' لاعبين');
    if (req.minSquadRating > 0) parts.push('ريت ≥ ' + req.minSquadRating);
    if (req.exactQuality) parts.push('جودة: ' + req.exactQuality.toUpperCase() + ' فقط');
    else if (req.minQuality) parts.push('أقل جودة: ' + req.minQuality.toUpperCase());
    if (req.maxQuality) parts.push('أقصى جودة: ' + req.maxQuality.toUpperCase());
    if (req.minGoldRare > 0) parts.push('Gold Rare ≥ ' + req.minGoldRare);
    else if (req.minGold > 0) parts.push('Gold ≥ ' + req.minGold);
    if (req.minSilverRare > 0) parts.push('Silver Rare ≥ ' + req.minSilverRare);
    else if (req.minSilver > 0) parts.push('Silver ≥ ' + req.minSilver);
    if (req.minBronzeRare > 0) parts.push('Bronze Rare ≥ ' + req.minBronzeRare);
    else if (req.minBronze > 0) parts.push('Bronze ≥ ' + req.minBronze);
    if (req.minRare > 0) parts.push('Rare ≥ ' + req.minRare);
    if (req.minTotw > 0) parts.push('TOTW ≥ ' + req.minTotw);
    if (req.minFirstOwner > 0) parts.push('First Owner ≥ ' + req.minFirstOwner);
    if (req.minOvrValue > 0 && req.minOvrCount > 0) parts.push(req.minOvrCount + '× OVR≥' + req.minOvrValue);
    (req.requiredLeagues || []).forEach(function (x) { parts.push('دوري #' + x.id + ' ≥ ' + x.min); });
    (req.requiredNations || []).forEach(function (x) { parts.push('جنسية #' + x.id + ' ≥ ' + x.min); });
    (req.requiredClubs || []).forEach(function (x) { parts.push('نادي #' + x.id + ' ≥ ' + x.min); });
    if (req.minSameLeague > 0) parts.push('نفس الدوري ≥ ' + req.minSameLeague);
    if (req.maxSameLeague > 0) parts.push('نفس الدوري ≤ ' + req.maxSameLeague);
    if (req.minSameNation > 0) parts.push('نفس الجنسية ≥ ' + req.minSameNation);
    if (req.maxSameNation > 0) parts.push('نفس الجنسية ≤ ' + req.maxSameNation);
    if (req.minSameClub > 0) parts.push('نفس النادي ≥ ' + req.minSameClub);
    if (req.maxSameClub > 0) parts.push('نفس النادي ≤ ' + req.maxSameClub);
    if (req.minLeagues > 0) parts.push('دوريات ≥ ' + req.minLeagues);
    if (req.maxLeagues > 0) parts.push('دوريات ≤ ' + req.maxLeagues);
    if (req.minNations > 0) parts.push('جنسيات ≥ ' + req.minNations);
    if (req.maxNations > 0) parts.push('جنسيات ≤ ' + req.maxNations);
    if (req.minClubs > 0) parts.push('أندية ≥ ' + req.minClubs);
    if (req.maxClubs > 0) parts.push('أندية ≤ ' + req.maxClubs);
    if (req.minChemistry > 0) parts.push('تناغم ≥ ' + req.minChemistry);
    else parts.push('أي مركز (Any-Pos)');
    return parts.join(' · ');
  }

  /* Universal EA SBC Requirements Parser (Handles ALL EA kvPairs/scope/enum variants + Arabic/English text + Arabic-Indic digits + Empty-Parse Guard!) */
  function parseChallengeRequirements(rawReqs, textLines, fillableCount, slotPositions, brickCount) {
    var sqSize = toInt(fillableCount, 0);
    var req = {
      squadSize: sqSize,
      minPlayers: sqSize,
      minSquadRating: 0,
      minRare: 0,
      minGold: 0,
      minSilver: 0,
      minBronze: 0,
      minGoldRare: 0,
      minSilverRare: 0,
      minBronzeRare: 0,
      exactQuality: null,
      minQuality: null,
      maxQuality: null,
      minFirstOwner: 0,
      minTotw: 0,
      minOvrValue: 0,
      minOvrCount: 0,
      minSameLeague: 0,
      maxSameLeague: 0,
      minSameNation: 0,
      maxSameNation: 0,
      minSameClub: 0,
      maxSameClub: 0,
      minLeagues: 0,
      maxLeagues: 0,
      minNations: 0,
      maxNations: 0,
      minClubs: 0,
      maxClubs: 0,
      requiredLeagues: [],
      requiredNations: [],
      requiredClubs: [],
      minChemistry: 0,
      minPlayerChemistry: 0,
      brickCount: Math.max(0, toInt(brickCount, 0)),
      unknownLines: [],
      hasUnknownRequirement: false,
      unparsedModelWarning: false,
      slotPositions: slotPositions || null
    };

    function addSpecific(arr, id, minCount) {
      var cid = toInt(id, 0);
      if (!cid) return;
      var cnt = Math.max(1, toInt(minCount, 1));
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === cid) { arr[i].min = Math.max(arr[i].min, cnt); return; }
      }
      arr.push({ id: cid, min: cnt });
    }

    function resolveQualityToken(v) {
      if (v === null || v === undefined) return '';
      var s = String(v).trim().toLowerCase();
      if (s === 'gold' || s === 'g' || s.indexOf('gold') !== -1 || s.indexOf('ذهب') !== -1) return 'gold';
      if (s === 'silver' || s === 's' || s.indexOf('silver') !== -1 || s.indexOf('فضي') !== -1 || s.indexOf('فضّ') !== -1) return 'silver';
      if (s === 'bronze' || s === 'b' || s.indexOf('bronze') !== -1 || s.indexOf('برونز') !== -1) return 'bronze';
      var n = parseInt(s, 10);
      if (n === 1) return 'bronze';
      if (n === 2) return 'silver';
      if (n === 3) return 'gold';
      return '';
    }

    function applyQualityRule(qStr, count, isExact, isMax) {
      if (!qStr) return;
      var targetN = sqSize > 0 ? sqSize : 11;
      if (isMax) {
        if (qStr === 'bronze') req.maxQuality = 'bronze';
        else if (qStr === 'silver' && req.maxQuality !== 'bronze') req.maxQuality = 'silver';
        return;
      }
      if (count <= 0 || count >= targetN) {
        if (isExact) req.exactQuality = qStr;
        else if (qStr === 'gold') req.minQuality = 'gold';
        else if (qStr === 'silver' && req.minQuality !== 'gold') req.minQuality = 'silver';
        if (qStr === 'gold') req.minGold = Math.max(req.minGold, count || targetN);
        else if (qStr === 'silver') req.minSilver = Math.max(req.minSilver, count || targetN);
        else if (qStr === 'bronze') req.minBronze = Math.max(req.minBronze, count || targetN);
      } else {
        if (qStr === 'gold') req.minGold = Math.max(req.minGold, count);
        else if (qStr === 'silver') req.minSilver = Math.max(req.minSilver, count);
        else if (qStr === 'bronze') req.minBronze = Math.max(req.minBronze, count);
      }
    }

    function unwrapRaw(v) {
      if (Array.isArray(v)) return v.length ? v[0] : '';
      return v;
    }

    var modelDescLines = [];
    var list = Array.isArray(rawReqs) ? rawReqs : [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r) continue;
      try {
        var descText = (typeof r.getDescription === 'function' ? r.getDescription() : '') ||
                       (typeof r.getRequirementText === 'function' ? r.getRequirementText() : '') ||
                       r.description || r._description || r.text || '';
        if (descText && typeof descText === 'string') modelDescLines.push(descText.trim());
      } catch (e) {}

      var rawT = String(r.type || r.requirementType || r.eligibilityKey || '').toUpperCase();
      var rawScope = r.scope !== undefined ? r.scope : (r.operator !== undefined ? r.operator : r.eligibilityScope);
      var scopeStr = String(rawScope !== undefined && rawScope !== null ? rawScope : '').toUpperCase();
      var isMax = scopeStr === '1' || scopeStr.indexOf('LOWER') !== -1 || scopeStr.indexOf('LESS') !== -1 || scopeStr.indexOf('MAX') !== -1 || rawT.indexOf('MAX_') !== -1;
      var isExact = scopeStr === '2' || scopeStr.indexOf('EXACT') !== -1 || scopeStr.indexOf('EQUAL') !== -1 || rawT.indexOf('EXACT') !== -1;
      var rawCountNum = r.count !== undefined ? parseInt(r.count, 10) : NaN;
      var allSquadScope = (rawCountNum === -1);
      var countVal = allSquadScope ? (sqSize > 0 ? sqSize : 11) : toInt(r.count !== undefined ? r.count : (r.eligibilityValue !== undefined ? r.eligibilityValue : (r.value !== undefined ? r.value : 0)), 0);

      var pairs = [];
      var kv = r.kvPairs || r._kvPairs || null;
      if (kv) {
        var rawCol = (kv._collection && typeof kv._collection === 'object') ? kv._collection : null;
        if (rawCol) {
          Object.keys(rawCol).forEach(function (ck) {
            var rv = unwrapRaw(rawCol[ck]);
            pairs.push({ k: String(ck || '').toUpperCase(), rawV: rv, v: toInt(rv, 0) });
          });
        } else if (typeof kv.keys === 'function' && typeof kv.values === 'function') {
          var kArr = kv.keys() || [];
          var vArr = kv.values() || [];
          for (var ki = 0; ki < kArr.length; ki++) {
            var rv2 = unwrapRaw(vArr[ki]);
            pairs.push({ k: String(kArr[ki] || '').toUpperCase(), rawV: rv2, v: toInt(rv2, 0) });
          }
        } else if (typeof kv === 'object') {
          Object.keys(kv).forEach(function (kj) {
            if (kj === '_collection') return;
            var rv3 = unwrapRaw(kv[kj]);
            pairs.push({ k: String(kj || '').toUpperCase(), rawV: rv3, v: toInt(rv3, 0) });
          });
        }
      }
      if (!pairs.length && Array.isArray(r.eligibilityValues) && r.eligibilityValues.length) {
        var rv4 = unwrapRaw(r.eligibilityValues[0]);
        pairs.push({ k: rawT, rawV: rv4, v: toInt(rv4, 0) });
      }
      if (!pairs.length) {
        var rv5 = r.eligibilityValue !== undefined ? r.eligibilityValue : countVal;
        pairs.push({ k: rawT, rawV: rv5, v: toInt(rv5, 0) });
      }

      for (var pi = 0; pi < pairs.length; pi++) {
        var pk = pairs[pi].k;
        var kvRaw = pairs[pi].rawV;
        var kvVal = pairs[pi].v;
        var t = (rawT + ' ' + pk).trim();
        var val = countVal || kvVal;

        if (t.indexOf('PLAYER_COUNT') !== -1 || t.indexOf('NUM_PLAYERS') !== -1) {
          if (val > 0 && !req.squadSize) { req.squadSize = val; req.minPlayers = val; }
        } else if (t.indexOf('TEAM_RATING') !== -1 || t.indexOf('SQUAD_RATING') !== -1) {
          req.minSquadRating = Math.max(req.minSquadRating, kvVal || val);
        } else if (t.indexOf('ALL_PLAYERS_CHEMISTRY') !== -1) {
          req.minPlayerChemistry = Math.max(req.minPlayerChemistry, kvVal || val);
          req.minChemistry = Math.max(req.minChemistry, (kvVal || val) * (sqSize || 11));
        } else if (t.indexOf('CHEMISTRY') !== -1) {
          req.minChemistry = Math.max(req.minChemistry, kvVal || val);
        } else if (t.indexOf('SAME_LEAGUE') !== -1) {
          if (isMax) req.maxSameLeague = kvVal || val; else req.minSameLeague = Math.max(req.minSameLeague, kvVal || val);
        } else if (t.indexOf('SAME_NATION') !== -1) {
          if (isMax) req.maxSameNation = kvVal || val; else req.minSameNation = Math.max(req.minSameNation, kvVal || val);
        } else if (t.indexOf('SAME_CLUB') !== -1) {
          if (isMax) req.maxSameClub = kvVal || val; else req.minSameClub = Math.max(req.minSameClub, kvVal || val);
        } else if (t.indexOf('LEAGUE_COUNT') !== -1) {
          if (isMax) req.maxLeagues = kvVal || val; else req.minLeagues = Math.max(req.minLeagues, kvVal || val);
        } else if (t.indexOf('NATION_COUNT') !== -1) {
          if (isMax) req.maxNations = kvVal || val; else req.minNations = Math.max(req.minNations, kvVal || val);
        } else if (t.indexOf('CLUB_COUNT') !== -1) {
          if (isMax) req.maxClubs = kvVal || val; else req.minClubs = Math.max(req.minClubs, kvVal || val);
        } else if (t.indexOf('LEAGUE_ID') !== -1 || pk === 'LEAGUE_ID') {
          addSpecific(req.requiredLeagues, kvVal, countVal || 1);
        } else if (t.indexOf('NATION_ID') !== -1 || pk === 'NATION_ID') {
          addSpecific(req.requiredNations, kvVal, countVal || 1);
        } else if (t.indexOf('CLUB_ID') !== -1 || pk === 'CLUB_ID') {
          addSpecific(req.requiredClubs, kvVal, countVal || 1);
        } else if (t.indexOf('FIRST_OWNER') !== -1) {
          req.minFirstOwner = Math.max(req.minFirstOwner, val);
        } else if (t.indexOf('PLAYER_MIN_OVR') !== -1 || t.indexOf('MIN_OVR') !== -1 || t.indexOf('PLAYER_EXACT_OVR') !== -1) {
          req.minOvrValue = Math.max(req.minOvrValue, kvVal || 0);
          req.minOvrCount = Math.max(req.minOvrCount, countVal || 1);
        } else if (t.indexOf('TOTW') !== -1 || t.indexOf('TEAM_OF_THE_WEEK') !== -1) {
          req.minTotw = Math.max(req.minTotw, countVal || 1);
        } else if (t.indexOf('PLAYER_QUALITY') !== -1 || t.indexOf('PLAYER_LEVEL') !== -1 || t.indexOf('ALL_PLAYERS_QUALITY') !== -1 || t.indexOf('QUALITY') !== -1) {
          // Handle BOTH EA kvPairs formats:
          // Format 1: { "0": [3] } or { "PLAYER_LEVEL": [3] } or { "0": ["GOLD"] } with r.count = 5
          // Format 2: { "3": [5] } where key "3" = GOLD and value = count 5!
          var qFromVal = resolveQualityToken(kvRaw);
          var qFromKey = (pk === '1' || pk === '2' || pk === '3' || pk === 'GOLD' || pk === 'SILVER' || pk === 'BRONZE') ? resolveQualityToken(pk) : '';
          if (qFromVal) {
            applyQualityRule(qFromVal, countVal, isExact, isMax);
          } else if (qFromKey) {
            applyQualityRule(qFromKey, countVal || kvVal, isExact, isMax);
          }
        } else if (t.indexOf('ALL_PLAYERS_CHEMISTRY') !== -1) {
          req.minPlayerChemistry = Math.max(req.minPlayerChemistry, kvVal || val);
          req.minChemistry = Math.max(req.minChemistry, (kvVal || val) * (sqSize || 11));
        } else if (t.indexOf('PLAYER_RARITY_GROUP') !== -1) {
          if (kvVal === 4 || toInt(pk, -1) === 4) {
            req.minRare = Math.max(req.minRare, countVal || (sqSize || 11));
          } else if (kvVal === 3 || toInt(pk, -1) === 3) {
            req.minTotw = Math.max(req.minTotw, countVal || 1);
          }
        } else if (t.indexOf('RARITY') !== -1 || t.indexOf('RARE') !== -1) {
          var rarityCode = kvVal;
          var rarityKeyCode = toInt(pk, -1);
          if (rarityCode === 3 || rarityKeyCode === 3) {
            req.minTotw = Math.max(req.minTotw, countVal || 1);
          } else if (rarityCode === 1 || rarityKeyCode === 1 || rarityCode === 4 || t.indexOf('RARE') !== -1) {
            if (rarityCode !== 0) {
              req.minRare = Math.max(req.minRare, countVal || (rarityKeyCode === 1 ? kvVal : val));
            }
          }
        } else if (t.indexOf('GOLD') !== -1) {
          applyQualityRule('gold', val, isExact, isMax);
        } else if (t.indexOf('SILVER') !== -1) {
          applyQualityRule('silver', val, isExact, isMax);
        } else if (t.indexOf('BRONZE') !== -1) {
          applyQualityRule('bronze', val, isExact, isMax);
        }
      }
    }

    // Merge visible DOM lines + EA model descriptions (with Arabic-Indic digit normalization!)
    var allLines = [];
    var rawLines = (Array.isArray(textLines) ? textLines : []).concat(modelDescLines);
    for (var l = 0; l < rawLines.length; l++) {
      var cleanLine = normalizeDigits(rawLines[l]).replace(/\s+/g, ' ').trim();
      if (cleanLine && allLines.indexOf(cleanLine) === -1) allLines.push(cleanLine);
    }

    for (var d = 0; d < allLines.length; d++) {
      var line = allLines[d];
      var numMatch = line.match(/(\d+)/);
      var num = numMatch ? parseInt(numMatch[1], 10) : 0;
      var lineIsExact = /exact|بالضبط|فقط|تحديداً/i.test(line);
      var lineIsMax = /max\.?|حد أقصى|على الأكثر|بحد أقصى/i.test(line);
      var lineIsRare = /\brare\b|نادر|نادرة|نادرين|نادرون/i.test(line);
      var matched = true;

      if (/ovr of (\d+)|تقييم إجمالي\s*(\d+)|تقييم\s*(\d+)\s*\+/i.test(line)) {
        var ovrM0 = line.match(/(?:ovr of|تقييم إجمالي|تقييم)\s*(\d+)/i);
        var cntM0 = line.match(/(?:min\.?|الحد الأدنى)\s*(\d+)/i);
        if (ovrM0) req.minOvrValue = Math.max(req.minOvrValue, parseInt(ovrM0[1], 10));
        if (cntM0) req.minOvrCount = Math.max(req.minOvrCount, parseInt(cntM0[1], 10) || 1);
      }

      if (/number of players|عدد اللاعبين/i.test(line)) {
        if (num && !req.squadSize) { req.squadSize = num; req.minPlayers = num; }
      } else if (/team rating|squad rating|تقييم الفريق/i.test(line) && num) {
        req.minSquadRating = Math.max(req.minSquadRating, num);
      } else if (/chemistry|كيمياء|تناغم/i.test(line) && num) {
        req.minChemistry = Math.max(req.minChemistry, num);
      } else if (/totw|team of the week|فريق الأسبوع/i.test(line)) {
        req.minTotw = Math.max(req.minTotw, num || 1);
      } else if (/gold|ذهبي|ذهبيون|ذهبيين|جولد/i.test(line)) {
        if (lineIsRare && num) {
          req.minGoldRare = Math.max(req.minGoldRare, num);
          req.minGold = Math.max(req.minGold, num);
          req.minRare = Math.max(req.minRare, num);
        } else if (lineIsExact && !num) {
          applyQualityRule('gold', 0, true, false);
        } else if (/quality|level|جودة|مستوى/i.test(line) && !num) {
          applyQualityRule('gold', 0, lineIsExact, lineIsMax);
        } else {
          applyQualityRule('gold', num, lineIsExact, lineIsMax);
        }
      } else if (/silver|فضي|فضيون|فضيين/i.test(line)) {
        if (lineIsRare && num) {
          req.minSilverRare = Math.max(req.minSilverRare, num);
          req.minSilver = Math.max(req.minSilver, num);
          req.minRare = Math.max(req.minRare, num);
        } else if (/quality|level|جودة|مستوى/i.test(line) && !num) {
          applyQualityRule('silver', 0, lineIsExact, lineIsMax);
        } else {
          applyQualityRule('silver', num, lineIsExact, lineIsMax);
        }
      } else if (/bronze|برونزي|برونزيون|برونزيين/i.test(line)) {
        if (lineIsRare && num) {
          req.minBronzeRare = Math.max(req.minBronzeRare, num);
          req.minBronze = Math.max(req.minBronze, num);
          req.minRare = Math.max(req.minRare, num);
        } else if (/quality|level|جودة|مستوى/i.test(line) && !num) {
          applyQualityRule('bronze', 0, lineIsExact, lineIsMax);
        } else {
          applyQualityRule('bronze', num, lineIsExact, lineIsMax);
        }
      } else if (lineIsRare && num) {
        req.minRare = Math.max(req.minRare, num);
      } else if (/first owned|المالك الأول/i.test(line) && num) {
        req.minFirstOwner = Math.max(req.minFirstOwner, num);
      } else if (/same league|نفس الدوري/i.test(line) && num) {
        if (lineIsMax) req.maxSameLeague = num; else req.minSameLeague = Math.max(req.minSameLeague, num);
      } else if (/same nation|نفس الجنسية/i.test(line) && num) {
        if (lineIsMax) req.maxSameNation = num; else req.minSameNation = Math.max(req.minSameNation, num);
      } else if (/same club|نفس النادي/i.test(line) && num) {
        if (lineIsMax) req.maxSameClub = num; else req.minSameClub = Math.max(req.minSameClub, num);
      } else if (/leagues|دوريات/i.test(line) && num) {
        if (lineIsMax) req.maxLeagues = num; else req.minLeagues = Math.max(req.minLeagues, num);
      } else if (/nations|جنسيات/i.test(line) && num) {
        if (lineIsMax) req.maxNations = num; else req.minNations = Math.max(req.minNations, num);
      } else if (/clubs|أندية/i.test(line) && num) {
        if (lineIsMax) req.maxClubs = num; else req.minClubs = Math.max(req.minClubs, num);
      } else if (/ovr of (\d+)|تقييم إجمالي\s*(\d+)|تقييم\s*(\d+)\s*\+/i.test(line)) {
        // already captured
      } else {
        matched = false;
      }

      if (!matched && line.length > 5 && !/^(requirements|الشروط|المتطلبات|rewards|المكافآت|exchange|تبديل)$/i.test(line)) {
        req.unknownLines.push(line);
      }
    }

    if (!req.squadSize) req.squadSize = 11;
    if (!req.minPlayers) req.minPlayers = req.squadSize;

    // Auto-detect if EA listed requirements in model, yet ZERO constraints were parsed -> Safety Guard!
    var hasAnyConstraint = Boolean(
      req.minSquadRating > 0 || req.minRare > 0 || req.minGold > 0 || req.minSilver > 0 || req.minBronze > 0 ||
      req.minGoldRare > 0 || req.minSilverRare > 0 || req.minBronzeRare > 0 ||
      req.exactQuality || req.minQuality || req.maxQuality || req.minFirstOwner > 0 || req.minTotw > 0 ||
      req.minOvrValue > 0 || req.minSameLeague > 0 || req.maxSameLeague > 0 ||
      req.minSameNation > 0 || req.maxSameNation > 0 || req.minSameClub > 0 || req.maxSameClub > 0 ||
      req.minLeagues > 0 || req.maxLeagues > 0 || req.minNations > 0 || req.maxNations > 0 ||
      req.minClubs > 0 || req.maxClubs > 0 || req.minChemistry > 0 ||
      req.requiredLeagues.length > 0 || req.requiredNations.length > 0 || req.requiredClubs.length > 0
    );

    if (list.length > 0 && !hasAnyConstraint) {
      // Check if list only had PLAYER_COUNT; if any other requirement existed, raise unparsed warning!
      var hasNonCountReq = list.some(function (x) {
        var rt = String((x && (x.type || x.requirementType)) || '').toUpperCase();
        return rt.indexOf('PLAYER_COUNT') === -1 && rt.indexOf('NUM_PLAYERS') === -1;
      });
      if (hasNonCountReq) {
        req.unparsedModelWarning = true;
        req.hasUnknownRequirement = true;
        req.unknownLines.push('تعذر قراءة شرط من EA تلقائياً — افتح قائمة الشروط أو انسخ تقرير الشاشة.');
      }
    }

    req.hasUnknownRequirement = req.hasUnknownRequirement || req.unknownLines.length > 0;
    req.summaryText = formatRequirementsSummary(req);
    return req;
  }

  /* Unified Good Pull Evaluator (Packs & Player Picks) */
  function evaluateGoodPull(item, options) {
    var opt = options || {};
    var rating = getItemRating(item);
    var name = getItemName(item);
    var cardType = getCardTypeLabel(item);
    var isEvent = isPromoOrEventCard(item) && !isConmebolCard(item);
    var stopRating = toInt(opt.stopOnPullRating, 87);
    var stopPromo = opt.stopOnPromoPull !== false;
    var stopCoins = toInt(opt.stopOnPullCoins, 0);
    var price = toInt(opt.verifiedPrice !== undefined ? opt.verifiedPrice : estimateItemCost(item), 0);
    var wishlist = Array.isArray(opt.wishlistNames) ? opt.wishlistNames : [];

    var lowerName = name.toLowerCase();
    var matchedWishlist = '';
    for (var w = 0; w < wishlist.length; w++) {
      var kw = String(wishlist[w] || '').trim().toLowerCase();
      if (kw && lowerName.indexOf(kw) !== -1) {
        matchedWishlist = String(wishlist[w]).trim();
        break;
      }
    }

    var reasons = [];
    if (matchedWishlist) reasons.push('قائمة الأمنيات (' + matchedWishlist + ')');
    if (stopPromo && isEvent) reasons.push('كارت حدث (' + cardType + ')');
    if (stopRating > 0 && rating >= stopRating) reasons.push('ريت عالي (' + rating + ' ≥ ' + stopRating + ')');
    if (stopCoins > 0 && price >= stopCoins) reasons.push('قيمة عالية (' + price.toLocaleString() + ' كوين)');

    return {
      isHit: reasons.length > 0,
      reason: reasons.join(' · '),
      rating: rating,
      name: name,
      cardType: cardType,
      isEvent: isEvent,
      price: price,
      matchedWishlist: matchedWishlist
    };
  }

  /* Fast Non-Destructive Fodder Forecast */
  function forecastSbcRuns(candidates, targetInfo, options) {
    var opt = options || {};
    var info = targetInfo || {};
    var blockEventCards = opt.blockEventCards !== false;
    var allowConmebolFodder = opt.allowConmebolFodder === true;
    var allowTradeable = opt.allowTradeable === true;
    var maxTradeablePrice = toInt(opt.maxTradeablePrice, 0);
    var minRating = toInt(opt.minRating, 45);
    var maxRating = toInt(opt.maxRating, 84);
    var lockedSet = {};
    (opt.lockedIds || []).forEach(function (x) { lockedSet[String(x)] = true; });
    var activeSet = {};
    (opt.activeSquadIds || []).forEach(function (x) { activeSet[String(x)] = true; });

    var safeCards = [];
    var totalPts = 0;
    for (var i = 0; i < (candidates || []).length; i++) {
      var c = candidates[i];
      if (!c || !isPlayerItem(c)) continue;
      var id = getItemId(c);
      var defId = getDefId(c);
      if (lockedSet[id] || lockedSet[defId] || activeSet[id] || activeSet[defId]) continue;
      if (isLoan(c) || isEvolution(c)) continue;
      var r = getItemRating(c);
      if (r < minRating || r > maxRating) continue;
      var tr = isTradeable(c);
      if (!allowTradeable && tr) continue;
      if (allowTradeable && tr && maxTradeablePrice > 0 && estimateItemCost(c) > maxTradeablePrice) continue;
      var ev = isPromoOrEventCard(c);
      if (allowConmebolFodder && isConmebolCard(c) && r <= 82) ev = false;
      if (blockEventCards && ev) continue;
      if (info.minCardRating && r < info.minCardRating) continue;
      if (info.minQuality === 'gold' && r < 75) continue;
      if (info.exactQuality && getQuality(c) !== info.exactQuality) continue;
      if (info.rareOnly && !isRareForSbc(c)) continue;
      safeCards.push(c);
      totalPts += getItemSbcScore(c);
    }

    if (info.isPoints && info.target > 0) {
      var perRunPts = Math.max(1, toInt(info.target, 1));
      return {
        safeCardCount: safeCards.length,
        totalSafePoints: totalPts,
        estimatedRuns: Math.floor(totalPts / perRunPts),
        mode: 'points'
      };
    }

    var slotsPerRun = Math.max(1, toInt(info.squadSize || info.minPlayers, 11));
    return {
      safeCardCount: safeCards.length,
      totalSafePoints: totalPts,
      estimatedRuns: Math.floor(safeCards.length / slotsPerRun),
      mode: 'squad'
    };
  }

  /* FUTGenie-Style FC 27 Gallery Level, Score, Potential Tokens, Level Rewards & Goal Engine */
  var GALLERY_LEVEL_THRESHOLDS = [
    0, 50000, 120000, 220000, 350000, 500000,
    750000, 1100000, 1600000, 2200000, 3000000,
    4200000, 5600000, 7200000, 9000000, 11500000,
    14500000, 18000000, 22000000, 26000000, 30000000
  ];

  var GALLERY_LEVEL_REWARDS = [
    { level: 3,  score: 120000,  reward: '250 Gallery Tokens + Rare Players Pack' },
    { level: 5,  score: 500000,  reward: '500 Gallery Tokens + 84+ Holographic Pack' },
    { level: 8,  score: 1600000, reward: '1,000 Gallery Tokens + Hero Player Pick' },
    { level: 10, score: 3000000, reward: 'Holographic Hero / ICON Pack' },
    { level: 15, score: 11500000, reward: 'Pristine Holographic ICON Pack' }
  ];

  function computeGalleryOverview(sets, cards, prevSetScores, goalKey) {
    var list = Array.isArray(sets) ? sets : [];
    var cardList = Array.isArray(cards) ? cards : [];
    var prev = prevSetScores || {};

    var totalScore = 0;
    var potentialTokens = 0;
    var maxPossibleTokens = 0;
    var setsChanged = 0;
    var gradeSCount = 0;
    var gradeACount = 0;

    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s) continue;
      totalScore += toInt(s.totalScore, 0);
      maxPossibleTokens += 120;
      if (!s.graded || s.grade !== s.graded) {
        potentialTokens += toInt(s.estTokens, 0);
      }
      if (s.grade === 'S') gradeSCount++;
      if (s.grade === 'A' || s.grade === 'S') gradeACount++;
      if (prev[s.key] !== undefined && prev[s.key] !== s.totalScore) {
        setsChanged++;
      }
    }

    var level = 1;
    var nextTarget = GALLERY_LEVEL_THRESHOLDS[1];
    for (var lv = 1; lv < GALLERY_LEVEL_THRESHOLDS.length; lv++) {
      if (totalScore >= GALLERY_LEVEL_THRESHOLDS[lv]) {
        level = lv + 1;
        nextTarget = GALLERY_LEVEL_THRESHOLDS[lv + 1] || (GALLERY_LEVEL_THRESHOLDS[lv] + 4000000);
      } else {
        nextTarget = GALLERY_LEVEL_THRESHOLDS[lv];
        break;
      }
    }
    var toNextLevel = Math.max(0, nextTarget - totalScore);

    var firstOwnerCount = 0;
    var haveCount = 0;
    var hadCount = 0;
    for (var c = 0; c < cardList.length; c++) {
      if (cardList[c].firstOwner) firstOwnerCount++;
      if (cardList[c].status === 'had') hadCount++;
      else haveCount++;
    }

    var gKey = goalKey || 'level_5';
    var goalPct = 0;
    var goalLabel = '';
    var goalReached = false;
    if (gKey === 'level_5') {
      goalPct = Math.min(100, Math.round((totalScore / 500000) * 100));
      goalReached = totalScore >= 500000;
      goalLabel = 'Level 5 (500K pts)';
    } else if (gKey === 'level_10') {
      goalPct = Math.min(100, Math.round((totalScore / 3000000) * 100));
      goalReached = totalScore >= 3000000;
      goalLabel = 'Level 10 (3M pts · Holographic Icon)';
    } else if (gKey === 'tokens_500') {
      goalPct = Math.min(100, Math.round((potentialTokens / 500) * 100));
      goalReached = potentialTokens >= 500;
      goalLabel = '500 Potential Tokens';
    } else if (gKey === 'tokens_1000') {
      goalPct = Math.min(100, Math.round((potentialTokens / 1000) * 100));
      goalReached = potentialTokens >= 1000;
      goalLabel = '1,000 Potential Tokens';
    } else if (gKey === 'grade_s_1') {
      goalPct = gradeSCount >= 1 ? 100 : Math.min(95, Math.round((totalScore / 8500) * 100));
      goalReached = gradeSCount >= 1;
      goalLabel = '1× Grade S Set';
    } else {
      goalPct = Math.min(100, Math.round((gradeACount / 5) * 100));
      goalReached = gradeACount >= 5;
      goalLabel = '5× Grade A/S Sets';
    }

    return {
      totalScore: totalScore,
      potentialTokens: potentialTokens,
      maxPossibleTokens: Math.max(potentialTokens, maxPossibleTokens),
      level: level,
      nextLevel: level + 1,
      toNextLevel: toNextLevel,
      setsSynced: list.length,
      setsChanged: setsChanged,
      firstOwnerCount: firstOwnerCount,
      haveCount: haveCount,
      hadCount: hadCount,
      goalKey: gKey,
      goalLabel: goalLabel,
      goalPct: goalPct,
      goalReached: goalReached,
      rewards: GALLERY_LEVEL_REWARDS.map(function (rw) {
        return Object.assign({}, rw, { unlocked: level >= rw.level });
      })
    };
  }

  var READY_MARKET_PLANS = [
    {
      id: 'fodder_83_84',
      title: 'خطة 1: تجميع Fodder (83–84)',
      level: 'سهلة وآمنة',
      summary: 'اشترِ كروت Gold Rare ريت 83–84 وقت هبوط السوق وبيعها وقت نزول SBC قوي.',
      note: 'اشترِ كروت Gold Rare ريت 83–84 وقت هبوط السوق وبيعها وقت نزول SBC قوي.',
      buyMax: 1100,
      maxBuy: 1100,
      sellTarget: 1800,
      filter: { quality: 'Gold', rarity: 'Rare', minRating: 83, maxRating: 84, maxBuyNow: 1100 }
    },
    {
      id: 'gallery_cheap',
      title: 'خطة 2: كروت الجاليري الرخيصة',
      level: 'مناسبة لرفع الـ Grade',
      summary: 'تجميع كروت Bronze/Silver من الدوريات الأساسية بسعر رخيص لرفع تقييم الجاليري.',
      note: 'تجميع كروت Bronze/Silver من الدوريات الأساسية بسعر رخيص لرفع تقييم الجاليري.',
      buyMax: 350,
      maxBuy: 350,
      sellTarget: 650,
      filter: { quality: 'Silver', rarity: 'Common', minRating: 65, maxRating: 74, maxBuyNow: 350 }
    },
    {
      id: 'upgrade_gold',
      title: 'خطة 3: تدوير Gold Upgrades',
      level: 'للفرم مع الـ Auto-SBC',
      summary: 'أرخص كروت ذهبية Common/Rare بسقف 450–650 كوين لتغذية حلقة الـ Upgrades.',
      note: 'أرخص كروت ذهبية Common/Rare بسقف 450–650 كوين لتغذية حلقة الـ Upgrades.',
      buyMax: 500,
      maxBuy: 500,
      sellTarget: 750,
      filter: { quality: 'Gold', rarity: 'Common', minRating: 75, maxRating: 81, maxBuyNow: 500 }
    }
  ];

  root.O7FCSolver = {
    calculateSquadRating: calculateSquadRating,
    calculateSquadChemistry: calculateSquadChemistry,
    isStandardCard: isStandardCard,
    isPromoOrEventCard: isPromoOrEventCard,
    isTotwCard: isTotwCard,
    isConmebolCard: isConmebolCard,
    isIconCard: isIconCard,
    isHeroCard: isHeroCard,
    getCardTypeLabel: getCardTypeLabel,
    getItemRating: getItemRating,
    getItemId: getItemId,
    getDefId: getDefId,
    getItemName: getItemName,
    getQuality: getQuality,
    getLeagueId: getLeagueId,
    getNationId: getNationId,
    getClubId: getClubId,
    getPositions: getPositions,
    isTradeable: isTradeable,
    isFirstOwner: isFirstOwner,
    isLoan: isLoan,
    isEvolution: isEvolution,
    getItemSbcScore: getItemSbcScore,
    solvePointsChallenge: solvePointsChallenge,
    analyzeClubFodder: analyzeClubFodder,
    computeClubFodderMatrix: computeClubFodderMatrix,
    isDuplicate: isDuplicate,
    estimateItemCost: estimateItemCost,
    solveCheapest: solveCheapest,
    evaluateConstraints: evaluateConstraints,
    scoreItemForGallery: scoreItemForGallery,
    scoreGallerySet: scoreGallerySet,
    eaTaxNet: eaTaxNet,
    compareBuyVsCraft: compareBuyVsCraft,
    computeVerifiedPriceFromBins: computeVerifiedPriceFromBins,
    evaluatePlayerPickOptions: evaluatePlayerPickOptions,
    isHolographic: isHolographic,
    normalizeDigits: normalizeDigits,
    formatRequirementsSummary: formatRequirementsSummary,
    parseChallengeRequirements: parseChallengeRequirements,
    isHallOfFutCard: isHallOfFutCard,
    isPromoHeroCard: isPromoHeroCard,
    isRareForSbc: isRareForSbc,
    calculateDecimalSquadRating: calculateDecimalSquadRating,
    snapEaPriceUp: snapEaPriceUp,
    snapEaPriceDown: snapEaPriceDown,
    readAuctionBuyNow: readAuctionBuyNow,
    EA_POSITION_MAP: EA_POSITION_MAP,
    normalizePosition: normalizePosition,
    isPlayerItem: isPlayerItem,
    getRarityId: getRarityId,
    evaluateGoodPull: evaluateGoodPull,
    forecastSbcRuns: forecastSbcRuns,
    computeGalleryOverview: computeGalleryOverview,
    GALLERY_LEVEL_REWARDS: GALLERY_LEVEL_REWARDS,
    FC27_SCORE_TABLE: FC27_SCORE_TABLE,
    READY_MARKET_PLANS: READY_MARKET_PLANS
  };
})(typeof window !== 'undefined' ? window : globalThis);
