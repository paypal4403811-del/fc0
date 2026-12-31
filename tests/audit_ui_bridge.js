/* O7FC v8.0.0 PRO Automated UI Button, Input-Safety, Cross-Module & Kotlin<->JS Bridge Auditor */
'use strict';
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

const solverJs = read('app/src/main/assets/o7fc_solver.js');
const apiJs = read('app/src/main/assets/o7fc_api.js');
const runnerJs = read('app/src/main/assets/o7fc_runner.js');
const uiJs = read('app/src/main/assets/o7fc_ui.js');
const mainKt = read('app/src/main/java/com/o7games/o7fc/MainActivity.kt');
const receiverKt = read('app/src/main/java/com/o7games/o7fc/O7FCActionReceiver.kt');
const serviceKt = read('app/src/main/java/com/o7games/o7fc/O7FCForegroundService.kt');
const appGradle = read('app/build.gradle.kts');

const errors = [];

function extractExports(code, name) {
  const idx = code.indexOf('root.' + name + ' = {');
  if (idx === -1) { errors.push('Missing export block for ' + name); return new Set(); }
  const end = code.indexOf('};', idx);
  const block = code.slice(idx, end);
  return new Set([...block.matchAll(/^\s*(\w+)\s*:/gm)].map((m) => m[1]));
}

const expSolver = extractExports(solverJs, 'O7FCSolver');
const expStore = extractExports(apiJs, 'O7FCStore');
const expApi = extractExports(apiJs, 'O7FCApi');
const expRunner = extractExports(runnerJs, 'O7FCRunner');

// 1. Verify all cross-module calls
for (const [fname, txt] of [['o7fc_api.js', apiJs], ['o7fc_runner.js', runnerJs], ['o7fc_ui.js', uiJs]]) {
  for (const m of txt.matchAll(/(?<![\w.])S\.(\w+)/g)) {
    if (!expSolver.has(m[1])) errors.push(`${fname}: S.${m[1]} not exported by O7FCSolver`);
  }
  for (const m of txt.matchAll(/(?<![\w.])Store\.(\w+)/g)) {
    if (!expStore.has(m[1])) errors.push(`${fname}: Store.${m[1]} not exported by O7FCStore`);
  }
  for (const m of txt.matchAll(/(?<![\w.])Api\.(\w+)/g)) {
    if (!expApi.has(m[1])) errors.push(`${fname}: Api.${m[1]} not exported by O7FCApi`);
  }
  for (const m of txt.matchAll(/(?<![\w.])Runner\.(\w+)/g)) {
    if (!expRunner.has(m[1])) errors.push(`${fname}: Runner.${m[1]} not exported by O7FCRunner`);
  }
}

// 2. Verify Kotlin @JavascriptInterface <-> JS Native.* 100% parity
const bridgeMethods = new Set([...mainKt.matchAll(/@JavascriptInterface\s+fun\s+(\w+)\s*\(/g)].map((m) => m[1]));
for (const [fname, txt] of [['o7fc_api.js', apiJs], ['o7fc_runner.js', runnerJs], ['o7fc_ui.js', uiJs]]) {
  for (const m of txt.matchAll(/(?:Store\.)?Native\.(\w+)/g)) {
    if (!bridgeMethods.has(m[1])) errors.push(`${fname}: Native.${m[1]} missing @JavascriptInterface in MainActivity.kt`);
  }
}

// 3. Verify Kotlin dispatchJsCommand / evaluateControl commands match Runner.control()
const ktCmds = new Set([
  ...[...mainKt.matchAll(/evaluateControl\("([^"]+)"\)/g)].map((m) => m[1]),
  ...[...receiverKt.matchAll(/dispatchJsCommand\("([^"]+)"\)/g)].map((m) => m[1]),
  ...[...serviceKt.matchAll(/dispatchJsCommand\("([^"]+)"\)/g)].map((m) => m[1]),
]);
const runnerCtrlBlock = runnerJs.slice(runnerJs.indexOf('function control(cmd)'));
for (const cmd of ktCmds) {
  if (!runnerCtrlBlock.includes(`'${cmd}'`)) {
    errors.push(`Kotlin command "${cmd}" is not handled in o7fc_runner.js control()`);
  }
}

// 4. Verify 100% of data-action & data-inpage buttons have live handlers (0 orphan buttons!)
const sheetActionsUsed = new Set([...uiJs.matchAll(/data-action="([^"]+)"/g)].map((m) => m[1]));
const sheetActionsHandled = new Set([...uiJs.matchAll(/act === '([^']+)'/g)].map((m) => m[1]));
for (const a of sheetActionsUsed) {
  if (!sheetActionsHandled.has(a)) errors.push(`Orphan button data-action="${a}" has no handler in handleSheetClick`);
}

const inpageUsed = new Set([...uiJs.matchAll(/data-inpage="([^"]+)"/g)].map((m) => m[1]));
const inpageHandled = new Set([...uiJs.matchAll(/act === '([^']+)'/g)].map((m) => m[1]));
for (const a of inpageUsed) {
  if (!inpageHandled.has(a)) errors.push(`Orphan in-page button data-inpage="${a}" has no handler`);
}

// 5. Verify handleSheetInput NEVER calls renderBody() (prevents mobile keyboard close bug!)
const inputFnStart = uiJs.indexOf('function handleSheetInput(');
const inputFnEnd = uiJs.indexOf('function handleBack()', inputFnStart);
const inputFnBody = uiJs.slice(inputFnStart, inputFnEnd);
if (inputFnBody.includes('renderBody(') || inputFnBody.includes('renderModal(')) {
  errors.push('handleSheetInput calls renderBody/renderModal — will close mobile keyboard!');
}

// 6. Verify SPA Back safety: MainActivity must NOT call webView.goBack() on EA URLs
if (mainKt.includes('binding.webView.goBack()')) {
  errors.push('MainActivity.kt still references binding.webView.goBack()');
}

// 7. Verify pinned Android SDK compatibility and bilingual DOM localization
if (!mainKt.includes('WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()')) {
  errors.push('MainActivity.kt missing edge-to-edge systemBars/IME insets');
}
if (!uiJs.includes('applyDomLocalization') || !uiJs.includes('MutationObserver')) {
  errors.push('UI is missing whole-DOM English localization');
}
if (!expStore.has('trText')) {
  errors.push('O7FCStore must export trText for bilingual runtime notices');
}
if (!/\bcompileSdk\s*=\s*35\b/.test(appGradle) || !/\btargetSdk\s*=\s*35\b/.test(appGradle)) {
  errors.push('AGP compatibility requires compileSdk = 35 and targetSdk = 35');
}

if (errors.length) {
  console.error('AUDIT FAILED WITH ' + errors.length + ' ERRORS:');
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}

console.log('O7FC v8.0.0 PRO UI/Bridge Audit PASSED 100%!');
console.log('  Sheet actions verified:', sheetActionsUsed.size, '| In-page actions verified:', inpageUsed.size, '| Native bridge methods:', bridgeMethods.size);
