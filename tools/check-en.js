// 日本語版と英語版に同じ操作をして、数値が一致することと、英語版に日本語が残らないことをブラウザで確かめる
// 使い方：NODE_PATH=<playwright のある node_modules> node tools/check-en.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// 操作：['click', セレクタ] / ['fill', セレクタ, 値] / ['select', セレクタ, 値]
const cell = (tab, r, col) => `input.cell[data-k="in"][data-tab="${tab}"][data-r="${r}"][data-col="${col}"]`;
const tol = (r, col) => `input.cell[data-k="tol"][data-r="${r}"][data-col="${col}"]`;
const F = v => ['click', `#segFormula button[data-v="${v}"]`];
const G = v => ['click', `#segGeom button[data-v="${v}"]`];
const M = v => ['click', `#segAccMode button[data-v="${v}"]`];
const MID = ['click', '#tab-mid'];
const diffs = (a, b) => [0, 1, 2].flatMap(k => [['fill', cell('acc', 0, 3 + k), String(a[k])], ['fill', cell('acc', 0, 6 + k), String(b[k])]]);
const CASES = [];
for (const g of ['multi', 'single']) for (const f of ['de76', 'de94', 'cmc', 'de00']) for (const m of ['anchor', 'all', 'none']) CASES.push([G(g), F(f), M(m)]);
CASES.push(
  [F('de94'), ['select', '#sel94', 'textile']],
  [F('cmc'), ['fill', '#cmcL', '1'], ['fill', '#cmcC', '1']],
  [F('de00'), ['fill', '#kL', '2']],
  [['click', '#nMinus']],
  [['click', '#nPlus'], ['click', '#nPlus'], ['click', '#nPlus']],
  [['select', '#selAnchor', '2'], ['fill', cell('acc', 2, 0), '60']],
  [G('single'), ['fill', '#singleLabel', 'SCE']],
  [G('single'), ...diffs([0.5, 0.3, 0.2], [0.4, 0.2, 0.3])],
  [G('single'), ...diffs([0.5, 0.3, 0.2], [-0.4, -0.3, -0.2])],
  [G('single'), ...diffs([0.5, 0, 0], [0, 0.6, 0])],
  [G('single'), ...diffs([0, 0, 0], [0.6, -0.4, 0.2])],
  [G('single'), ...diffs([1.5, 1.2, -1.1], [-1.2, -0.9, 1.4])],
  [G('single'), ['click', '#nPlus'], ...diffs([0.4, 0.3, 0.2], [0.5, 0.2, 0.3])],
  [G('single'), ['click', '#nPlus'], ...diffs([0.4, 0.3, 0.2], [-0.5, -0.2, -0.3])],
  [G('single'), ['click', '#nPlus'], ...diffs([0.4, 0, 0], [0, 0.5, 0])],
  [G('single'), ['click', '#nPlus'], ...diffs([0, 0, 0], [0, 0, 0]), ['fill', cell('acc', 0, 9), '0'], ['fill', cell('acc', 0, 10), '0'], ['fill', cell('acc', 0, 11), '0']],
  [['fill', cell('acc', 0, 3), 'x'], ['fill', tol(0, 0), '-1'], ['fill', tol(0, 5), '0.01']],
  [['click', '#accAngTabs button[data-sel="3"]']],
  [['click', '#accAng rect[data-sel="4"]']],
  [MID],
  ...['de76', 'de94', 'cmc', 'de00'].map(f => [MID, F(f), ['fill', '#midTnum', '30']]),
  [MID, G('single'), ['click', '#segMidMode button[data-v="anchor"]'], ['fill', cell('mid', 0, 3), '2']],
  [MID, ['click', '#midAngTabs button[data-sel="2"]']],
  [MID, ['fill', '#midTnum', '0']],
  [MID, ['fill', '#midTnum', '100']],
  [MID, ['fill', '#midTnum', 'abc']],
);

async function act(page, steps) {
  for (const [k, sel, v] of steps) {
    if (k === 'click') await page.click(sel);
    else if (k === 'fill') await page.fill(sel, v);
    else if (k === 'select') await page.selectOption(sel, v);
  }
  await page.waitForTimeout(30);
}

async function state(page) {
  return page.evaluate(() => ({
    nums: [...document.querySelectorAll('.num, svg .t-num')].map(e => e.textContent.replace(/\s%/g, '%')), // 英語は数値と % の間を空ける
    inputs: [...document.querySelectorAll('input')].map(e => e.value),
    marks: [...document.querySelectorAll('.chip, .banner, .cell.bad')].map(e => e.className),
    shown: [...document.querySelectorAll('[hidden]')].map(e => e.id),
  }));
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    document.body.innerText.replace('日本語', '').split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('svg text, svg title').forEach(t => { if (ja.test(t.textContent)) out.push('svg: ' + t.textContent); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    if (ja.test(document.title)) out.push(document.title);
    return out;
  }, JA.source);
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
  const errors = [];
  const problems = [];
  const open = async url => {
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
    await page.goto(base + url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    return page;
  };
  let compared = 0;
  for (const steps of CASES) {
    const ja = await open(''), en = await open('en/');
    await act(ja, steps); await act(en, steps);
    const a = await state(ja), b = await state(en);
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`数値が違う ${JSON.stringify(steps)}\n  ja ${JSON.stringify(a).slice(0, 400)}\n  en ${JSON.stringify(b).slice(0, 400)}`);
    compared++;
    const left = await leftovers(en);
    if (left.length) problems.push(`英語版に日本語が残る ${JSON.stringify(steps)}: ${left.join(' | ')}`);
    await ja.close(); await en.close();
  }

  // コピーする文・ボタン・テーマ
  const en = await open('en/');
  const copied = [];
  for (const [btn, pre] of [['#accCopy', []], ['#accCopy', [G('single')]], ['#midCopy', [MID]], ['#midCopy', [MID, G('single')]]]) {
    await act(en, pre);
    await en.click(btn);
    await en.waitForTimeout(100);
    const txt = await en.evaluate(() => navigator.clipboard.readText());
    copied.push(txt);
    if (!txt || JA.test(txt)) problems.push(`コピーした文に日本語が残る（${btn}）: ${txt.split('\n').filter(l => JA.test(l)).join(' | ')}`);
    const left = await leftovers(en);
    if (left.length) problems.push(`英語版に日本語が残る（${btn} の後）: ${left.join(' | ')}`);
  }
  await en.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); });
  await en.click('#midCopy');
  await en.waitForTimeout(100);
  if (!(await en.evaluate(() => !!document.querySelector('#midCopyFb textarea')))) problems.push('コピーできないときの枠が出ない');
  for (const b of ['#tab-acc', '#accReset', '#tab-mid', '#midReset', '#themeBtn', '#themeBtn', '#themeBtn']) {
    await en.click(b);
    const left = await leftovers(en);
    if (left.length) problems.push(`英語版に日本語が残る（${b} の後）: ${left.join(' | ')}`);
  }
  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, a.getAttribute('hreflang'), document.querySelector('a.home').getAttribute('href')]; });
  if (link.join() !== '../,日本語,ja,https://kotaooka.github.io/qc-workbench/en/') problems.push('言語のリンクが違う: ' + link);
  const ja = await open('');
  const jlink = await ja.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, a.getAttribute('hreflang')]; });
  if (jlink.join() !== 'en/,English,en') problems.push('日本語版の言語のリンクが違う: ' + jlink);
  // 入力の保存は日本語版と英語版で共通
  await ja.click('#nPlus');
  await en.reload();
  const n = await en.evaluate(() => document.getElementById('nOut').textContent);
  if (n !== '4 samples (A–D)') problems.push('日本語版の入力が英語版に引き継がれない: ' + n);
  await browser.close();
  srv.close();
  errors.forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の数値の比較 ${compared} 組、コピーする文 ${copied.length} 件、ボタン 7 回のあとの表示を確認`);
  if (problems.length) { problems.forEach(p => console.log('✕ ' + p)); process.exit(1); }
  console.log('問題なし');
})();
