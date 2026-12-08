// index.html の <script> の中の文字列を集める。テンプレート文字列は ${} の外の部分（quasi）と、${} の中の文字列に分ける
const fs = require('fs');
const path = require('path');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');

function scripts(html) {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
}

function lex(src) {
  const strings = [], quasis = [];
  const stack = [];
  let i = 0, last = '', word = '';
  const n = src.length;
  const template = () => {
    let q = '';
    while (i < n) {
      const c = src[i];
      if (c === '\\') { q += c + src[i + 1]; i += 2; continue; }
      if (c === '`') { i++; quasis.push(q); return; }
      if (c === '$' && src[i + 1] === '{') { i += 2; quasis.push(q); stack.push(0); return; }
      q += c; i++;
    }
    throw new Error('テンプレート文字列が閉じていない');
  };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; if (src[j] === '\n') throw new Error('文字列が閉じていない: ' + src.slice(i, j)); j++; }
      strings.push(Function('return ' + src.slice(i, j + 1))());
      i = j + 1; last = 'a'; word = ''; continue;
    }
    if (c === '`') { i++; template(); last = 'a'; word = ''; continue; }
    if (c === '/' && (last === '' || '(,=:[!&|?{};+-*%<>~^'.includes(last) || ['return', 'typeof'].includes(word))) {
      let j = i + 1, cls = false;
      while (j < n && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      j++;
      while (/[a-z]/.test(src[j] || '')) j++;
      i = j; last = 'a'; word = ''; continue;
    }
    if (c === '{' && stack.length) stack[stack.length - 1]++;
    if (c === '}' && stack.length) {
      if (stack[stack.length - 1] === 0) { stack.pop(); i++; template(); last = 'a'; word = ''; continue; }
      stack[stack.length - 1]--;
    }
    if (!/\s/.test(c)) {
      if (/[\w$]/.test(c)) { word = /[\w$]/.test(last) ? word + c : c; last = c; }
      else { last = c; word = ''; }
    }
    i++;
  }
  return { strings, quasis };
}

function scan(html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) {
  const strings = [], templates = [];
  for (const src of scripts(html)) {
    const r = lex(src);
    r.strings.forEach(text => strings.push({ text }));
    r.quasis.filter(q => JA.test(q)).forEach(text => templates.push({ text }));
  }
  return { strings, templates };
}

if (require.main === module) {
  const { strings, templates } = scan();
  const ja = [...new Set(strings.filter(s => JA.test(s.text)).map(s => s.text))];
  console.log(JSON.stringify(ja, null, 1));
  if (templates.length) console.log('日本語を直接書いたテンプレート文字列:', templates.map(t => t.text.slice(0, 80)));
}

module.exports = { scan, lex };
