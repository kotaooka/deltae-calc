const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const m = html.match(/\/\*MATH-START\*\/([\s\S]*?)\/\*MATH-END\*\//);
if (!m) { console.error('index.html に MATH-START / MATH-END の目印が見つかりません'); process.exit(1); }
const ctx = {};
vm.createContext(ctx);
vm.runInContext(m[1] + '\n;Object.assign(this,{cie76,cie94,cmc,ciede2000,deltaE,flopIndex,midPoint,P94});', ctx);
const { cie76, cie94, cmc, ciede2000, deltaE, flopIndex, midPoint, P94 } = ctx;

const K1 = { kL: 1, kC: 1, kH: 1 };
const fails = [];
const counts = {};
const check = (group, ok, msg) => {
  counts[group] = (counts[group] || 0) + 1;
  if (!ok) fails.push(`[${group}] ${msg}`);
};

const sharma = require('./sharma.js');
sharma.forEach(([a, b, exp], i) => {
  for (const [r, s, dir] of [[a, b, '1→2'], [b, a, '2→1']]) {
    const v = ciede2000(r, s, K1).dE;
    check('Sharma', Math.abs(v - exp) <= 5e-5 + 1e-12, `${i + 1} 組目 ${dir}: ${v.toFixed(6)}（公表値 ${exp.toFixed(4)}）`);
  }
});

const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'reference.json'), 'utf8'));
const calc = {
  de76:         (r, s) => cie76(r, s).dE,
  de94_graphic: (r, s) => cie94(r, s, P94.graphic).dE,
  de94_textile: (r, s) => cie94(r, s, P94.textile).dE,
  cmc_2_1:      (r, s) => cmc(r, s, { l: 2, c: 1 }).dE,
  cmc_1_1:      (r, s) => cmc(r, s, { l: 1, c: 1 }).dE,
  de00:         (r, s) => ciede2000(r, s, K1).dE,
  de00_kL2:     (r, s) => ciede2000(r, s, { kL: 2, kC: 1, kH: 1 }).dE,
};
const maxDiff = {};
for (const [key, f] of Object.entries(calc)) {
  const exp = ref.dE[key];
  if (!exp) { check('colour', false, `参照値に ${key} がありません`); continue; }
  let worst = 0;
  ref.pairs.forEach(([r, s], i) => {
    const d = Math.abs(f(r, s) - exp[i]);
    worst = Math.max(worst, d);
    check('colour', d <= 1e-9, `${key} ${i + 1} 組目: 差 ${d.toExponential(2)}`);
  });
  maxDiff[key] = worst;
}

check('FI', flopIndex(118.2, 58.1, 30.5).toFixed(2) === '11.73', `FI = ${flopIndex(118.2, 58.1, 30.5)}`);
check('FI', Number.isNaN(flopIndex(118.2, 0, 30.5)), 'L*45° = 0 のときは NaN');
check('FI', flopIndex(30.5, 58.1, 118.2) < 0, 'L*15° < L*110° のときは負');

let seed = 12345;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const lab = () => [rand() * 100, rand() * 200 - 100, rand() * 200 - 100];
const opt = { p94: 'graphic', cmc: { l: 2, c: 1 }, k: K1 };
const ratio = (A, B, s, f) => {
  const M = A.map((v, k) => v + s * (B[k] - v));
  const dA = deltaE(f, M, A, opt).dE, dB = deltaE(f, M, B, opt).dE;
  return dA / (dA + dB);
};
let midWorst = 0, midJump = 0;
for (let i = 0; i < 500; i++) {
  const A = lab(), B = lab();
  for (const f of ['de76', 'de94', 'cmc', 'de00']) {
    for (const t of [0.25, 0.5, 0.75]) {
      const { s } = midPoint(A, B, t, f, opt);
      const d = Math.abs(ratio(A, B, s, f) - t);
      let ok = d <= 1e-9;
      if (!ok && f === 'cmc') {
        const lo = ratio(A, B, s - 1e-9, f), hi = ratio(A, B, s + 1e-9, f);
        if (lo <= t && t <= hi) { ok = true; midJump++; }
      }
      if (d <= 1e-9) midWorst = Math.max(midWorst, d);
      check('中間色', ok, `${f} t=${t} ${i + 1} 組目: 比の差 ${d.toExponential(2)}`);
    }
  }
}

// 英語版（en/index.html と js/i18n-en.js は tools/make-en.js が作る）
const EN = require('../tools/make-en.js');
const { scan } = require('../tools/i18n-scan.js');
const DICT = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'en.json'), 'utf8'));
const built = EN.build();
const onDisk = f => { try { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return null; } };
const visible = h => h.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script(?! type="application\/ld\+json")[\s\S]*?<\/script>/g, '');
const lits = scan();
const enCheck = (name, fn) => { let msg = ''; try { msg = fn() || ''; } catch (e) { msg = e.message; } check('英語版', !msg, `${name}: ${msg}`); };
enCheck('index.html の文に全部訳がある', () => built.missing.length ? JSON.stringify(built.missing) : '');
enCheck('en/index.html が作り直されている', () => onDisk('en/index.html') === built.html ? '' : 'node tools/make-en.js を実行する');
enCheck('js/i18n-en.js が作り直されている', () => onDisk('js/i18n-en.js') === built.js ? '' : 'node tools/make-en.js を実行する');
enCheck('en/manifest.webmanifest が作り直されていて、英語で英語版を開く', () => {
  if (typeof built.manifest !== 'string' || onDisk('en/manifest.webmanifest') !== built.manifest) return 'node tools/make-en.js を実行する';
  const m = JSON.parse(built.manifest);
  if (m.lang !== 'en') return 'lang が en でない: ' + m.lang;
  if (EN.JA.test(m.name + m.short_name + m.description)) return '名前・説明に日本語が残っている: ' + m.name + ' / ' + m.short_name + ' / ' + m.description;
  return built.html.includes('<link rel="manifest" href="manifest.webmanifest">') ? '' : '英語版が en/manifest.webmanifest を指していない';
});
enCheck('en/index.html に日本語が残っていない（言語のリンクを除く）', () => {
  const left = visible(built.html).replace('>日本語</a>', '></a>').split('\n').filter(l => EN.JA.test(l));
  return left.length ? JSON.stringify(left) : '';
});
enCheck('JS のテンプレート文字列に日本語を直接書かない', () => lits.templates.length ? JSON.stringify(lits.templates.map(t => t.text)) : '');
enCheck('JS の日本語の文に全部訳がある', () => {
  const miss = [...new Set(lits.strings.filter(s => EN.JA.test(s.text) && !(s.text in DICT)).map(s => s.text))];
  return miss.length ? JSON.stringify(miss) : '';
});
enCheck('使っていない訳が無い', () => {
  const used = new Set([...built.used, ...lits.strings.map(s => s.text)]);
  const extra = Object.keys(DICT).filter(k => !used.has(k));
  return extra.length ? JSON.stringify(extra) : '';
});
enCheck('訳に日本語が混ざらず、{0} などの差し込みが原文と同じ', () => {
  const ph = s => (s.match(/\{\d+\}/g) || []).sort().join();
  const bad = Object.entries(DICT).filter(([k, v]) => EN.JA.test(v) || ph(v) !== ph(k)).map(([k]) => k);
  return bad.length ? JSON.stringify(bad) : '';
});
enCheck('t() が訳と差し込みを返す', () => {
  const run = (lang, dict) => {
    const g = { document: { documentElement: { lang } }, I18N_EN: dict };
    vm.createContext(g);
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'i18n.js'), 'utf8').replace(/typeof window !== 'undefined' \? window : globalThis/, 'this'), g);
    return g.I18N.t;
  };
  const en = run('en', DICT), ja = run('ja', DICT);
  const got = [en('{0}試料（A〜{1}）', 3, 'C'), en('CIE76'), ja('{0}試料（A〜{1}）', 3, 'C')];
  const want = ['3 samples (A–C)', 'CIE76', '3試料（A〜C）'];
  return JSON.stringify(got) === JSON.stringify(want) ? '' : JSON.stringify(got);
});

console.log(Object.entries(counts).map(([k, v]) => `${k}:${v}`).join('  '));
console.log(`colour-science（${ref.generator}）との最大差: ` +
  Object.entries(maxDiff).map(([k, v]) => `${k} ${v.toExponential(1)}`).join(', '));
console.log(`中間色の比の最大差: ${midWorst.toExponential(1)}（CMC の不連続点に当たったもの ${midJump} 件を除く）`);
const total = Object.values(counts).reduce((a, b) => a + b, 0);
if (fails.length) {
  console.error(`${fails.length} / ${total} 件が不一致`);
  fails.slice(0, 20).forEach(f => console.error('  ' + f));
  process.exit(1);
}
console.log(`全 ${total} 件一致`);
