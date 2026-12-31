/* O7FC v6.0.0 Automated Solver & Safety Unit Tests (runs in GitHub Actions before Gradle build) */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const solverPath = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'o7fc_solver.js');
const solverSource = fs.readFileSync(solverPath, 'utf8');

const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(solverSource, sandbox);
const S = sandbox.O7FCSolver;
assert(S, 'O7FCSolver must attach to global scope');

function mkCard(opts) {
  return Object.assign({
    id: String(opts.id),
    definitionId: String(opts.defId || opts.id),
    name: opts.name || ('Player ' + opts.id),
    rating: opts.rating || 82,
    rareflag: opts.rareflag !== undefined ? opts.rareflag : 1,
    untradeable: opts.tradeable ? false : true,
    firstOwner: opts.firstOwner !== undefined ? opts.firstOwner : true,
    leagueId: opts.leagueId || 13,
    nationId: opts.nationId || 14,
    teamid: opts.clubId || 1,
    preferredPosition: opts.pos || 'CM',
    possiblePositions: opts.positions || [opts.pos || 'CM']
  }, opts.extra || {});
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('  PASS:', name);
}

console.log('Running O7FC v8.0.0 Solver & Safety Test Suite...');

test('Event Shield blocks Promo, TOTW, Hero, and Icon cards by default', () => {
  const club = [];
  for (let i = 1; i <= 11; i++) club.push(mkCard({ id: i, rating: 82 }));
  club.push(mkCard({ id: 101, rating: 88, rareflag: 3, name: 'TOTW Star' }));
  club.push(mkCard({ id: 102, rating: 90, rareflag: 12, extra: { isIcon: true }, name: 'Icon Legend' }));
  club.push(mkCard({ id: 103, rating: 89, rareflag: 72, extra: { isHero: true }, name: 'Hero Star' }));
  club.push(mkCard({ id: 104, rating: 87, rareflag: 42, extra: { isPromo: true }, name: 'Promo Card' }));

  const res = S.solveCheapest(club, { squadSize: 11, minSquadRating: 82 }, { maxRating: 92, blockEventCards: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.sourceBreakdown.events, 0);
  res.squad.forEach((p) => assert.strictEqual(S.isPromoOrEventCard(p), false));
});

test('Event Shield stops safely when SBC demands TOTW and surgical exception is OFF', () => {
  const club = [];
  for (let i = 1; i <= 11; i++) club.push(mkCard({ id: i, rating: 83 }));
  club.push(mkCard({ id: 201, rating: 84, rareflag: 3, name: 'TOTW Card' }));

  const blocked = S.solveCheapest(club, { squadSize: 11, minSquadRating: 83, minTotw: 1 }, {
    maxRating: 85, blockEventCards: true, allowRequiredTotwOnly: false
  });
  assert.strictEqual(blocked.ok, false);
  assert.strictEqual(blocked.blockedByEventShield, true);

  const allowedSurgical = S.solveCheapest(club, { squadSize: 11, minSquadRating: 83, minTotw: 1 }, {
    maxRating: 85, blockEventCards: true, allowRequiredTotwOnly: true
  });
  assert.strictEqual(allowedSurgical.ok, true);
  assert.strictEqual(allowedSurgical.squad.filter((p) => S.isTotwCard(p)).length, 1);
});

test('Active Squad & Bench IDs are strictly protected from SBC usage', () => {
  const club = [];
  for (let i = 1; i <= 12; i++) club.push(mkCard({ id: i, rating: 83 }));
  const res = S.solveCheapest(club, { squadSize: 11, minSquadRating: 83 }, {
    maxRating: 85, activeSquadIds: ['1', '2']
  });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.skippedReasons.activeSquad, 2);
});

test('Constraint-Locked Rating Upgrade satisfies rating without breaking minRare or First Owner', () => {
  const club = [];
  for (let i = 1; i <= 11; i++) club.push(mkCard({ id: i, rating: 80, rareflag: 1, firstOwner: true }));
  for (let i = 20; i <= 25; i++) club.push(mkCard({ id: i, rating: 86, rareflag: 0, firstOwner: false }));
  for (let i = 30; i <= 35; i++) club.push(mkCard({ id: i, rating: 85, rareflag: 1, firstOwner: true }));

  const res = S.solveCheapest(club, { squadSize: 11, minSquadRating: 83, minRare: 11, minFirstOwner: 11 }, {
    maxRating: 86, blockEventCards: true
  });
  assert.strictEqual(res.ok, true);
  assert(res.squadRating >= 83, 'Rating must be >= 83');
  assert.strictEqual(res.squad.filter((p) => p.rareflag >= 1).length, 11, 'All 11 must remain Rare');
  assert.strictEqual(res.squad.filter((p) => S.isFirstOwner(p)).length, 11, 'All 11 must remain First Owner');
});

test('Enforces maxLeagues <= 2 strictly', () => {
  const club = [];
  for (let i = 1; i <= 7; i++) club.push(mkCard({ id: i, rating: 82, leagueId: 13 }));
  for (let i = 8; i <= 14; i++) club.push(mkCard({ id: i, rating: 82, leagueId: 53 }));
  for (let i = 15; i <= 20; i++) club.push(mkCard({ id: i, rating: 78, leagueId: 100 + i }));

  const res = S.solveCheapest(club, { squadSize: 11, maxLeagues: 2 }, { maxRating: 84 });
  assert.strictEqual(res.ok, true);
  const leagues = new Set(res.squad.map((p) => p.leagueId));
  assert(leagues.size <= 2, 'Distinct leagues must be <= 2, got ' + leagues.size);
});

test('Enforces maxLeagues <= 2 AND maxNations <= 2 simultaneously despite cheaper decoys', () => {
  const club = [];
  for (let i = 1; i <= 6; i++) club.push(mkCard({ id: i, rating: 81, leagueId: 13, nationId: 14 }));
  for (let i = 7; i <= 12; i++) club.push(mkCard({ id: i, rating: 82, leagueId: 53, nationId: 45 }));
  for (let i = 13; i <= 24; i++) club.push(mkCard({ id: i, rating: 75, leagueId: 200 + i, nationId: 300 + i }));

  const res = S.solveCheapest(club, { squadSize: 11, maxLeagues: 2, maxNations: 2 }, { maxRating: 84 });
  assert.strictEqual(res.ok, true, res.reason);
  assert(new Set(res.squad.map((p) => p.leagueId)).size <= 2);
  assert(new Set(res.squad.map((p) => p.nationId)).size <= 2);
});

test('Enforces specific requiredLeagues IDs', () => {
  const club = [];
  for (let i = 1; i <= 11; i++) club.push(mkCard({ id: i, rating: 79, leagueId: 19 }));
  for (let i = 20; i <= 24; i++) club.push(mkCard({ id: i, rating: 82, leagueId: 13 }));

  const res = S.solveCheapest(club, {
    squadSize: 11,
    requiredLeagues: [{ id: 13, min: 4 }]
  }, { maxRating: 84 });
  assert.strictEqual(res.ok, true);
  const plCount = res.squad.filter((p) => p.leagueId === 13).length;
  assert(plCount >= 4, 'Expected at least 4 League #13 players, got ' + plCount);
});

test('Real FC Chemistry reaches >= 24 when same league + same nation + matching positions', () => {
  const positions = ['GK', 'RB', 'CB', 'CB', 'LB', 'CM', 'CM', 'CM', 'RW', 'ST', 'LW'];
  const club = positions.map((pos, idx) => mkCard({
    id: idx + 1, rating: 82, leagueId: 13, nationId: 14, clubId: (idx % 3) + 1, pos
  }));
  for (let d = 50; d <= 60; d++) {
    club.push(mkCard({ id: d, rating: 75, leagueId: 900 + d, nationId: 900 + d, clubId: 900 + d, pos: 'ST' }));
  }

  const res = S.solveCheapest(club, {
    squadSize: 11,
    minChemistry: 24,
    slotPositions: positions
  }, { maxRating: 84 });
  assert.strictEqual(res.ok, true, res.reason);
  assert(res.squadChemistry >= 24, 'Expected chemistry >= 24, got ' + res.squadChemistry);
});

test('Any-Position Mode allows any positions when minChemistry is 0', () => {
  const club = [];
  for (let i = 1; i <= 11; i++) club.push(mkCard({ id: i, rating: 81, pos: 'GK' }));
  const res = S.solveCheapest(club, {
    squadSize: 11, minChemistry: 0,
    slotPositions: ['GK', 'RB', 'CB', 'CB', 'LB', 'CM', 'CM', 'CM', 'RW', 'ST', 'LW']
  }, { maxRating: 84 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.squad.length, 11);
});

test('1-Tap Fix suggests minimum maxRating needed when current cap is too low', () => {
  const club = [];
  for (let i = 1; i <= 7; i++) club.push(mkCard({ id: i, rating: 83 }));
  for (let i = 8; i <= 13; i++) club.push(mkCard({ id: i, rating: 85 }));

  const res = S.solveCheapest(club, { squadSize: 11, minSquadRating: 84 }, { maxRating: 83 });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.suggestedMaxRating, 85);
});

test('Max Tradeable Price Cap skips tradeable cards pricier than threshold', () => {
  const club = [];
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: i, rating: 82, tradeable: false }));
  club.push(mkCard({ id: 50, rating: 82, tradeable: true, extra: { estimatedCost: 5000 } }));
  club.push(mkCard({ id: 51, rating: 82, tradeable: true, extra: { estimatedCost: 900 } }));

  const res = S.solveCheapest(club, { squadSize: 11 }, {
    maxRating: 84, allowTradeable: true, maxTradeablePrice: 1500
  });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.squadIds.indexOf('50'), -1, 'Expensive tradeable card 50 must be skipped');
  assert(res.squadIds.indexOf('51') !== -1, 'Cheap tradeable card 51 should be used');
});

test('Re-roll excludeIds produces an alternative valid squad', () => {
  const club = [];
  for (let i = 1; i <= 16; i++) club.push(mkCard({ id: i, rating: 82 }));
  const first = S.solveCheapest(club, { squadSize: 11 }, { maxRating: 84 });
  assert.strictEqual(first.ok, true);
  const excluded = first.squadIds.slice(0, 3);
  const second = S.solveCheapest(club, { squadSize: 11 }, { maxRating: 84, excludeIds: excluded });
  assert.strictEqual(second.ok, true);
  excluded.forEach((id) => assert.strictEqual(second.squadIds.indexOf(id), -1));
});

test('Points Challenge Solver deduplicates item.id, allows duplicate defIds, and splits into 30-player batches', () => {
  const club = [];
  for (let i = 1; i <= 40; i++) {
    club.push(mkCard({ id: 'p_' + i, defId: '999', rating: 83, extra: { __o7Storage: i <= 20 } }));
  }
  club.push(mkCard({ id: 'p_1', defId: '999', rating: 83 }));
  club.push(mkCard({ id: 'p_2', defId: '999', rating: 83 }));

  const res = S.solvePointsChallenge(club, 15000, 0, { maxRating: 84, maxBatchSize: 30, blockEventCards: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.complete, true);
  assert.strictEqual(res.totalBatches, 2, '37 players must split into 2 batches (30 + 7)');
  assert(res.batches[0].count <= 30 && res.batches[1].count <= 30);
  const idSet = new Set(res.selectedIds);
  assert.strictEqual(idSet.size, res.selectedIds.length, 'No duplicate item.id allowed across points batches');
});

test('Club Fodder Analyzer deduplicates overlapping IDs cleanly', () => {
  const c1 = mkCard({ id: 'x1', rating: 84 });
  const c2 = mkCard({ id: 'x2', rating: 85 });
  const st = S.analyzeClubFodder([c1, c2], [c1], 88);
  assert.strictEqual(st.storageCount, 1);
  assert.strictEqual(st.total, 1);
  assert.strictEqual(st.r84, 1);
  assert.strictEqual(st.r85, 1);
});

test('EA 5% Tax calculator returns exact after-tax net profit', () => {
  const t = S.eaTaxNet(2000, 1500);
  assert.strictEqual(t.tax, 100);
  assert.strictEqual(t.afterTax, 1900);
  assert.strictEqual(t.netProfit, 400);
});

test('Points SBC Solver enforces card eligibility rules (minCardRating & rareOnly)', () => {
  const club = [];
  for (let i = 1; i <= 15; i++) club.push(mkCard({ id: 'lo_' + i, rating: 78, rareflag: 1 }));
  for (let i = 1; i <= 15; i++) club.push(mkCard({ id: 'cm_' + i, rating: 82, rareflag: 0 }));
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'ok_' + i, rating: 83, rareflag: 1 }));

  const res = S.solvePointsChallenge(club, 2000, 0, {
    maxRating: 84, minCardRating: 80, rareOnly: true, blockEventCards: true
  });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.complete, true);
  res.selected.forEach((c) => {
    assert(S.getItemRating(c) >= 80, 'Card must meet minCardRating 80');
    assert(c.rareflag >= 1, 'Card must be Rare');
  });
});

test('Item Score stacks Holographic bonus (1.50x exact FC 27) when live EA score is absent', () => {
  const normal84 = mkCard({ id: 'n84', rating: 84, rareflag: 1 });
  const holo84 = mkCard({ id: 'h84', rating: 84, rareflag: 1, extra: { isHolographic: true } });
  const totwHolo84 = mkCard({ id: 'th84', rating: 84, rareflag: 3, extra: { isHolographic: true } });
  const promoHeroHolo86 = mkCard({ id: 'phh86', rating: 86, rareflag: 72, extra: { isHero: true, isPromoHero: true, isHolographic: true } });
  assert.strictEqual(S.getItemSbcScore(normal84), 830);
  assert.strictEqual(S.getItemSbcScore(holo84), Math.round(830 * 1.50));
  assert.strictEqual(S.getItemSbcScore(totwHolo84), Math.round(830 * 1.25 * 1.50));
  assert.strictEqual(S.getItemSbcScore(promoHeroHolo86), Math.round(4100 * 1.75 * 1.50));
});

test('Holographic cards are recognized from rarity metadata without boolean flags', () => {
  const holo = mkCard({
    id: 'named-holo',
    rating: 84,
    rareflag: 1,
    extra: { rarityName: 'Pristine Holographic' }
  });
  assert.strictEqual(S.isHolographic(holo), true);
  assert.strictEqual(S.getItemSbcScore(holo), Math.round(830 * 1.5));
});

test('Verified Price Math rejects 1-card snipe outlier and uses real market BIN', () => {
  const p = S.computeVerifiedPriceFromBins([500, 18000, 18500, 19000], 4, 2);
  assert.strictEqual(p.isSnipeOutlier, true);
  assert.strictEqual(p.verifiedPrice, 18000);
  assert.strictEqual(p.confidence, 'high');
});

test('Verified Price Math marks 0 active listings as extinct (never assumes 0 coins)', () => {
  const p = S.computeVerifiedPriceFromBins([], 0, 1);
  assert.strictEqual(p.verifiedPrice, 0);
  assert.strictEqual(p.confidence, 'extinct');
});

test('Player Pick highest_price mode chooses highest verified priced card over higher OVR', () => {
  const opts = [
    { index: 0, item: mkCard({ id: 'a', name: 'Slow 88', rating: 88, rareflag: 1 }), priceInfo: { verifiedPrice: 14000, confidence: 'high' } },
    { index: 1, item: mkCard({ id: 'b', name: 'Meta 85', rating: 85, rareflag: 42, extra: { isPromo: true } }), priceInfo: { verifiedPrice: 95000, confidence: 'high' } },
    { index: 2, item: mkCard({ id: 'c', name: 'Fodder 84', rating: 84, rareflag: 1 }), priceInfo: { verifiedPrice: 1800, confidence: 'high' } }
  ];
  const res = S.evaluatePlayerPickOptions(opts, { mode: 'highest_price', stopOnUnverifiedPrice: true, hardDecisionGuard: true, manualThresholdCoins: 25000 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.chosenIndex, 1);
  assert.strictEqual(res.needsManualDecision, false);
});

test('Player Pick highest_price mode stops for manual review if any option is extinct/unverified', () => {
  const opts = [
    { index: 0, item: mkCard({ id: 'a', name: 'Gold 86', rating: 86, rareflag: 1 }), priceInfo: { verifiedPrice: 7000, confidence: 'high' } },
    { index: 1, item: mkCard({ id: 'b', name: 'Extinct Promo', rating: 85, rareflag: 42, extra: { isPromo: true } }), priceInfo: { verifiedPrice: 0, confidence: 'extinct' } }
  ];
  const res = S.evaluatePlayerPickOptions(opts, { mode: 'highest_price', stopOnUnverifiedPrice: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.needsManualDecision, true);
});

test('Player Pick event_priority picks highest-rated event & Hard Decision Guard triggers on 2+ expensive cards', () => {
  const opts = [
    { index: 0, item: mkCard({ id: 'a', name: 'Gold 89', rating: 89, rareflag: 1 }), priceInfo: { verifiedPrice: 30000, confidence: 'high' } },
    { index: 1, item: mkCard({ id: 'b', name: 'Promo 87', rating: 87, rareflag: 42, extra: { isPromo: true } }), priceInfo: { verifiedPrice: 120000, confidence: 'high' } },
    { index: 2, item: mkCard({ id: 'c', name: 'TOTW 86', rating: 86, rareflag: 3 }), priceInfo: { verifiedPrice: 22000, confidence: 'high' } }
  ];
  const res = S.evaluatePlayerPickOptions(opts, { mode: 'event_priority', hardDecisionGuard: true, manualThresholdCoins: 25000 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.chosenIndex, 1);
  assert.strictEqual(res.needsManualDecision, true, '2 cards >= 25k should trigger Hard Decision Guard');
});

test('5 Gold Players Only (5-slot SBC) NEVER picks Bronze or Silver cards', () => {
  const club = [];
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'br_' + i, rating: 55, rareflag: 0 }));
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'sv_' + i, rating: 68, rareflag: 0 }));
  for (let i = 1; i <= 8; i++) club.push(mkCard({ id: 'gd_' + i, rating: 77, rareflag: 0 }));

  const req = S.parseChallengeRequirements(
    [{ type: 'PLAYER_QUALITY', scope: 'EXACT', count: 5, kvPairs: { _collection: { '0': [3] } } }],
    [],
    5,
    null
  );
  const res = S.solveCheapest(club, req, { maxRating: 84, blockEventCards: true });
  assert.strictEqual(res.ok, true, res.reason);
  assert.strictEqual(res.squad.length, 5);
  res.squad.forEach((p) => assert(S.getItemRating(p) >= 75, 'Must ONLY pick Gold (>=75), got ' + S.getItemRating(p)));
});

test('Parses EA PLAYER_LEVEL kvPairs { "3": [5] } format (key=Gold enum, val=count) without picking Bronze', () => {
  const club = [];
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'br_' + i, rating: 58, rareflag: 0 }));
  for (let i = 1; i <= 8; i++) club.push(mkCard({ id: 'gd_' + i, rating: 78, rareflag: 0 }));

  const req = S.parseChallengeRequirements(
    [{ type: 'PLAYER_LEVEL', scope: 'GREATER', kvPairs: { _collection: { '3': [5] } } }],
    [],
    5,
    null
  );
  const res = S.solveCheapest(club, req, { maxRating: 84 });
  assert.strictEqual(res.ok, true, res.reason);
  res.squad.forEach((p) => assert(S.getItemRating(p) >= 75, 'Must ONLY pick Gold'));
});

test('Parses EA string quality kvPairs { "0": ["GOLD"] } format accurately', () => {
  const req = S.parseChallengeRequirements(
    [{ type: 'PLAYER_QUALITY', scope: 'EXACT', count: 5, kvPairs: { _collection: { '0': ['GOLD'] } } }],
    [],
    5,
    null
  );
  assert.strictEqual(req.exactQuality, 'gold');
  assert.strictEqual(req.minGold, 5);
});

test('Parses Arabic requirement text with Arabic-Indic digits (٥ لعيبة ذهبي، تقييم ٨٣)', () => {
  const req = S.parseChallengeRequirements(
    [],
    ['اللاعبون الذهبيون: الحد الأدنى ٥', 'تقييم الفريق: ٨٣', 'نادر: الحد الأدنى ٣'],
    5,
    null
  );
  assert.strictEqual(req.minGold, 5);
  assert.strictEqual(req.minSquadRating, 83);
  assert.strictEqual(req.minRare, 3);
});

test('5 Gold Rare SBC does NOT mix Gold Commons with Bronze Rares', () => {
  const club = [];
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'gc_' + i, rating: 76, rareflag: 0 }));
  for (let i = 1; i <= 10; i++) club.push(mkCard({ id: 'br_' + i, rating: 60, rareflag: 1 }));
  for (let i = 1; i <= 6; i++) club.push(mkCard({ id: 'gr_' + i, rating: 79, rareflag: 1 }));

  const req = S.parseChallengeRequirements([], ['Min. 5 Gold Rare Players'], 5, null);
  const res = S.solveCheapest(club, req, { maxRating: 84 });
  assert.strictEqual(res.ok, true, res.reason);
  res.squad.forEach((p) => {
    assert(S.getItemRating(p) >= 75 && p.rareflag >= 1, 'Every card must be Gold Rare');
  });
});

test('Max. Silver quality constraint strictly excludes Gold cards', () => {
  const club = [];
  for (let i = 1; i <= 6; i++) club.push(mkCard({ id: 'gd_' + i, rating: 76, rareflag: 0 }));
  for (let i = 1; i <= 8; i++) club.push(mkCard({ id: 'sv_' + i, rating: 70, rareflag: 0 }));

  const req = S.parseChallengeRequirements([], ['Player Quality: Max. Silver'], 5, null);
  const res = S.solveCheapest(club, req, { maxRating: 84 });
  assert.strictEqual(res.ok, true, res.reason);
  res.squad.forEach((p) => assert(S.getItemRating(p) < 75, 'Gold cards must be excluded when Max. Silver'));
});

test('Unparsed Model Requirement Guard flags hasUnknownRequirement instead of blindly picking Bronze', () => {
  const req = S.parseChallengeRequirements(
    [{ type: 'SOME_BRAND_NEW_EA_CONSTRAINT_2027', scope: 'EXACT', count: 5 }],
    [],
    5,
    null
  );
  assert.strictEqual(req.unparsedModelWarning, true);
  assert.strictEqual(req.hasUnknownRequirement, true);
});

test('Brick Slots count as OVR 50 inside 11-slot Squad Rating formula (7x81+3x80+1Brick=80, 10x80+1Brick=79)', () => {
  assert.strictEqual(S.calculateSquadRating([81, 81, 81, 81, 81, 81, 81, 80, 80, 80], 1), 80);
  assert.strictEqual(S.calculateSquadRating([80, 80, 80, 80, 80, 80, 80, 80, 80, 80], 1), 79);
  assert.strictEqual(S.calculateDecimalSquadRating([90, 91, 89, 90, 90, 90, 89, 88, 89, 85, 90], 0) > 89, true);
});

test('FC 27 Corrected Item Score Table matches launch values (81=280, 86=4100, 87=5500, 90=14000, 97=85000)', () => {
  assert.strictEqual(S.getItemSbcScore(mkCard({ id: 'r81', rating: 81 })), 280);
  assert.strictEqual(S.getItemSbcScore(mkCard({ id: 'r86', rating: 86 })), 4100);
  assert.strictEqual(S.getItemSbcScore(mkCard({ id: 'r87', rating: 87 })), 5500);
  assert.strictEqual(S.getItemSbcScore(mkCard({ id: 'r90', rating: 90 })), 14000);
  assert.strictEqual(S.getItemSbcScore(mkCard({ id: 'r97', rating: 97 })), 85000);
});

test('FC 27 Chemistry: ICON gives +1 Nation (not +2) and +1 to EVERY league', () => {
  const iconFr = { isIcon: true, isHero: false, isHallOfFut: false, clubId: 112658, nationId: 18, leagueId: 2118, positions: ['ST'] };
  const pl1 = { isIcon: false, isHero: false, isHallOfFut: false, clubId: 1, nationId: 18, leagueId: 13, positions: ['CM'] };
  const pl2 = { isIcon: false, isHero: false, isHallOfFut: false, clubId: 2, nationId: 45, leagueId: 13, positions: ['CB'] };
  // pl1 gets 1 chem from France (1+1=2) + 1 chem from EPL (2+1 icon=3) = 2 chem
  // pl2 gets 1 chem from EPL (2+1 icon=3) = 1 chem
  // iconFr gets 3 chem -> Total = 6
  const chem = S.calculateSquadChemistry([iconFr, pl1, pl2], ['ST', 'CM', 'CB']);
  assert.strictEqual(chem, 6);
});

test('FC 27 Chemistry: Hero & Hall of FUT give +1 League (not +2) and 3/3 personal chem', () => {
  const heroEpl = { isIcon: false, isHero: true, isHallOfFut: false, clubId: 114605, nationId: 14, leagueId: 13, positions: ['ST'] };
  const pl1 = { isIcon: false, isHero: false, isHallOfFut: false, clubId: 1, nationId: 45, leagueId: 13, positions: ['CM'] };
  // Total EPL count = 2 (< 3 threshold!) -> pl1 gets 0 league chem; hero gets 3 -> Total = 3 (would have been 4 under FC 26 +2 rule!)
  const chem = S.calculateSquadChemistry([heroEpl, pl1], ['ST', 'CM']);
  assert.strictEqual(chem, 3);
});

test('parseChallengeRequirements handles count === -1 as all-squad constraint & PLAYER_RARITY_GROUP=4', () => {
  const req = S.parseChallengeRequirements([
    { type: 'PLAYER_QUALITY', scope: 'EXACT', count: -1, kvPairs: { _collection: { '0': [3] } } },
    { type: 'PLAYER_RARITY_GROUP', scope: 'GREATER', count: 5, kvPairs: { _collection: { '0': [4] } } }
  ], [], 11, null, 0);
  assert.strictEqual(req.exactQuality, 'gold');
  assert.strictEqual(req.minGold, 11);
  assert.strictEqual(req.minRare, 5);
});

test('CONMEBOL Libertadores counts as Rare while Sudamericana counts as Common for SBCs', () => {
  const lib = mkCard({ id: 'lib1', rating: 78, rareflag: 0, leagueId: 1003 });
  const sud = mkCard({ id: 'sud1', rating: 78, rareflag: 1, leagueId: 1014 });
  assert.strictEqual(S.isRareForSbc(lib), true);
  assert.strictEqual(S.isRareForSbc(sud), false);
});

test('Points SBC Balanced mode completes 40,000 pts in 1 batch (<=30 cards) with minimal overshoot', () => {
  const club = [];
  for (let i = 1; i <= 5; i++) club.push(mkCard({ id: 'g86_' + i, rating: 86 }));
  for (let i = 1; i <= 15; i++) club.push(mkCard({ id: 'g85_' + i, rating: 85 }));
  for (let i = 1; i <= 5; i++) club.push(mkCard({ id: 'g83_' + i, rating: 83 }));
  const res = S.solvePointsChallenge(club, 40000, 0, { pointsMode: 'balanced', maxRating: 88, maxBatchSize: 30 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.complete, true);
  assert.strictEqual(res.totalBatches, 1, 'Balanced mode must solve 40k in 1 batch');
  assert(res.overshoot <= 500, 'Expected low overshoot, got ' + res.overshoot);
});

test('Points SBC Unassigned Recycle mode only uses unassigned cards', () => {
  const club = [
    mkCard({ id: 'c1', rating: 85 }),
    mkCard({ id: 'u1', rating: 85, extra: { inUnassigned: true } }),
    mkCard({ id: 'u2', rating: 85, extra: { inUnassigned: true } })
  ];
  const res = S.solvePointsChallenge(club, 4000, 0, { unassignedOnly: true, maxRating: 88 });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.selected.length, 2);
  res.selected.forEach((c) => assert.strictEqual(c.inUnassigned, true));
});

test('FUT Gallery multi-tier tag bonuses multiply ONLY matching cards and exclude Loans', () => {
  const items = [];
  for (let i = 1; i <= 5; i++) items.push(mkCard({ id: 'fo_' + i, rating: 75, extra: { firstOwner: true } })); // 5 * 90 = 450, +150% FO = +675
  items.push(mkCard({ id: 'nonfo_1', rating: 85, extra: { firstOwner: false, owners: 2 } })); // 2100 (NO FO bonus!)
  items.push(mkCard({ id: 'loan_1', rating: 95, extra: { loans: 5, firstOwner: true } })); // Loan excluded!
  const sc = S.scoreGallerySet(items);
  assert.strictEqual(sc.count, 6);
  assert.strictEqual(sc.baseScore, 450 + 2100);
  assert.strictEqual(sc.bonusScore, Math.round(450 * 1.5));
  assert.strictEqual(sc.totalScore, 450 + 2100 + 675);
});

test('EA Legal Price Ladder & 5% Tax Calculator computes exact minProfitableSellPrice (10000 -> 10750)', () => {
  const t = S.eaTaxNet(11000, 10000);
  assert.strictEqual(t.tax, 550);
  assert.strictEqual(t.afterTax, 10450);
  assert.strictEqual(t.netProfit, 450);
  assert.strictEqual(t.minProfitableSellPrice, 10750);
  assert.strictEqual(t.minProfitAtLegalSell, 212);
  assert.strictEqual(S.snapEaPriceUp(50100), 50500);
  assert.strictEqual(S.snapEaPriceUp(100100), 101000);
});

test('Parse ALL_PLAYERS_CHEMISTRY requirement multiplies per-player chem across squad', () => {
  const req = S.parseChallengeRequirements([
    { type: 'ALL_PLAYERS_CHEMISTRY', scope: 'GREATER', count: -1, kvPairs: { _collection: { '0': [2] } } }
  ], [], 11, null, 0);
  assert.strictEqual(req.minPlayerChemistry, 2);
  assert.strictEqual(req.minChemistry, 22);
});


test('Strict isPlayerItem filter excludes Kits, Badges, Balls, Managers and -1 positions', () => {
  assert.strictEqual(S.isPlayerItem({ id: 'k1', name: 'Kits', rating: 99, preferredPosition: -1 }), false);
  assert.strictEqual(S.isPlayerItem({ id: 'b1', name: 'Badge', rating: 99, type: 'badge' }), false);
  assert.strictEqual(S.isPlayerItem({ id: 'bl1', name: 'Ball', rating: 90, type: 'ball' }), false);
  assert.strictEqual(S.isPlayerItem(mkCard({ id: 'p1', name: 'Mbappe', rating: 91, pos: 25 })), true);
});

test('EA numeric position IDs normalize to readable position names (18->CAM, 25->ST, 3->RB, 0->GK)', () => {
  assert.strictEqual(S.normalizePosition(0), 'GK');
  assert.strictEqual(S.normalizePosition(3), 'RB');
  assert.strictEqual(S.normalizePosition(18), 'CAM');
  assert.strictEqual(S.normalizePosition(25), 'ST');
  assert.strictEqual(S.normalizePosition(-1), '');
  const p = mkCard({ id: 'np1', rating: 89, pos: 18, positions: [18, 25] });
  assert.deepStrictEqual(Array.from(S.getPositions(p)), ['CAM', 'ST']);
});

test('Event Shield v3 blocks promo cards detected via rarityId even when rareflag is missing', () => {
  const promoByRarityId = { id: 'pr1', name: 'Promo Star', rating: 86, rarityId: 42, preferredPosition: 'ST' };
  assert.strictEqual(S.isPromoOrEventCard(promoByRarityId), true);
  assert.strictEqual(S.isStandardCard(promoByRarityId), false);
});

test('evaluateGoodPull detects High Rating, Event Cards, Price Threshold, and Wishlist names', () => {
  const gold88 = mkCard({ id: 'g88', name: 'Rodri', rating: 88 });
  const promo84 = mkCard({ id: 'p84', name: 'Promo Gem', rating: 84, rareflag: 42, extra: { isPromo: true } });
  const wish82 = mkCard({ id: 'w82', name: 'Kylian Mbappe', rating: 82 });
  const fodder82 = mkCard({ id: 'f82', name: 'Normal Fodder', rating: 82 });

  assert.strictEqual(S.evaluateGoodPull(gold88, { stopOnPullRating: 87 }).isHit, true);
  assert.strictEqual(S.evaluateGoodPull(promo84, { stopOnPullRating: 87, stopOnPromoPull: true }).isHit, true);
  assert.strictEqual(S.evaluateGoodPull(wish82, { stopOnPullRating: 87, wishlistNames: ['Mbappe'] }).isHit, true);
  assert.strictEqual(S.evaluateGoodPull(fodder82, { stopOnPullRating: 87, stopOnPromoPull: true, stopOnPullCoins: 25000, verifiedPrice: 700 }).isHit, false);
});

test('forecastSbcRuns estimates safe sustainable runs for Points and Squad SBCs', () => {
  const club = [];
  for (let i = 1; i <= 22; i++) club.push(mkCard({ id: 'fc_' + i, rating: 83 })); // 410 pts each
  club.push(mkCard({ id: 'ev_1', rating: 88, rareflag: 42, extra: { isPromo: true } }));
  const sqFc = S.forecastSbcRuns(club, { isPoints: false, squadSize: 11 }, { maxRating: 84, blockEventCards: true });
  assert.strictEqual(sqFc.estimatedRuns, 2);
  const ptsFc = S.forecastSbcRuns(club, { isPoints: true, target: 3000 }, { maxRating: 84, blockEventCards: true });
  assert.strictEqual(ptsFc.estimatedRuns, 3);
});

test('computeGalleryOverview computes FUTGenie-style score, level, potential tokens and goal progress', () => {
  const sets = [
    { key: 'دوري #13', totalScore: 180000, grade: 'S', estTokens: 120, graded: null },
    { key: 'دوري #53', totalScore: 340000, grade: 'S', estTokens: 120, graded: null }
  ];
  const cards = [
    { firstOwner: true, status: 'have' },
    { firstOwner: true, status: 'had' },
    { firstOwner: false, status: 'have' }
  ];
  const ov = S.computeGalleryOverview(sets, cards, { 'دوري #13': 100000 }, 'level_5');
  assert.strictEqual(ov.totalScore, 520000);
  assert.strictEqual(ov.potentialTokens, 240);
  assert.strictEqual(ov.setsChanged, 1);
  assert.strictEqual(ov.firstOwnerCount, 2);
  assert.strictEqual(ov.goalReached, true);
  assert(ov.level >= 6);
});


test('Strict isLoan detects active, expired, loansInfo, isLoaned() and rarityName loans while keeping permanent items', () => {
  assert.strictEqual(S.isLoan({ id: 'l1', loans: 5, rating: 90 }), true);
  assert.strictEqual(S.isLoan({ id: 'l2', loans: 0, discardValue: 0, untradeable: true, rating: 88 }), true);
  assert.strictEqual(S.isLoan({ id: 'l3', loans: -1, isLoaned: () => true, rating: 91 }), true);
  assert.strictEqual(S.isLoan({ id: 'l4', loans: -1, loansInfo: { loanType: 'MATCHES', loanDuration: 7 }, rating: 89 }), true);
  assert.strictEqual(S.isLoan({ id: 'l5', rarityName: 'Icon Loan', rating: 92 }), true);
  assert.strictEqual(S.isLoan({ id: 'l6', isLimitedUse: () => true, rating: 87 }), true);
  assert.strictEqual(S.isLoan(mkCard({ id: 'perm1', rating: 85, extra: { loans: -1, discardValue: 650 } })), false);
  assert.strictEqual(S.isLoan(mkCard({ id: 'perm2', rating: 84 })), false);
});

test('readAuctionBuyNow ignores closed/expired auctions and snapEaPriceDown respects EA step ladder', () => {
  assert.strictEqual(S.readAuctionBuyNow({ _auction: { buyNowPrice: 1200, expires: 300, tradeState: 'active' } }), 1200);
  assert.strictEqual(S.readAuctionBuyNow({ _auction: { buyNowPrice: 1200, expires: -1, tradeState: 'expired' } }), 0);
  assert.strictEqual(S.readAuctionBuyNow({ _auction: { buyNowPrice: 1200, tradeState: 'closed' } }), 0);
  assert.strictEqual(S.readAuctionBuyNow({ getAuctionData: () => ({ buyNowPrice: 4500, expires: 60 }) }), 4500);
  assert.strictEqual(S.snapEaPriceDown(1500), 1400);
  assert.strictEqual(S.snapEaPriceDown(10500), 10250);
  assert.strictEqual(S.snapEaPriceDown(51000), 50500);
});


test('FC 27 Verified Loan & Academy rules: loans !== -1, endTime > 0, and isEnrolledInAcademy()', () => {
  assert.strictEqual(S.isLoan({ id: 'tl1', loans: -1, endTime: 1799999999, rating: 88 }), true);
  assert.strictEqual(S.isLoan({ id: 'z1', loans: 0, rating: 87 }), true);
  assert.strictEqual(S.isLoan({ id: 'ok1', loans: -1, endTime: -1, rating: 86 }), false);
  assert.strictEqual(S.isEvolution({ id: 'ev1', rating: 85, isEnrolledInAcademy: () => true }), true);
  assert.strictEqual(S.isEvolution({ id: 'ev2', rating: 85, isEnrolledInAcademy: () => false }), false);
});

test('computeClubFodderMatrix computes exact 82-88+ safe buckets while excluding Loans, Evos & Event Cards', () => {
  const pool = [
    mkCard({ id: 'm1', rating: 82 }),
    mkCard({ id: 'm2', rating: 84 }),
    mkCard({ id: 'm3', rating: 84 }),
    mkCard({ id: 'm4', rating: 89 }),
    mkCard({ id: 'm5', rating: 91, extra: { loans: 3 } }),
    mkCard({ id: 'm6', rating: 86, extra: { isEnrolledInAcademy: () => true } }),
    mkCard({ id: 'm7', rating: 88, rareflag: 42, extra: { isPromo: true } })
  ];
  const mat = S.computeClubFodderMatrix(pool, { blockEventCards: true });
  assert.strictEqual(mat.buckets[82], 1);
  assert.strictEqual(mat.buckets[84], 2);
  assert.strictEqual(mat.buckets[88], 1);
  assert.strictEqual(mat.totalLoans, 1);
  assert.strictEqual(mat.totalEvos, 1);
  assert.strictEqual(mat.totalEvents, 1);
  assert.strictEqual(mat.totalSafe, 4);
});

console.log('\nAll ' + passed + ' O7FC v8.0.0 solver & safety tests passed 100%!');
