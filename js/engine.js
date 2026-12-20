// A small DAX interpreter for practice. It supports SUM, AVERAGE, MIN, MAX,
// COUNTROWS, DISTINCTCOUNT, DIVIDE, CALCULATE with column filters, and ALL.
// One table is supported, called Sales.

export function createEngine(rows, measures) {
  const COLS = Object.keys(rows[0]);
  const cache = {};

  function lex(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const c = src[i], r = src.slice(i); let m;
      if (/\s/.test(c)) { i++; continue; }
      if ((m = r.match(/^Sales\[([A-Za-z]+)\]/i))) t.push({ k: 'col', v: m[1] });
      else if ((m = r.match(/^\[([^\]]+)\]/))) t.push({ k: 'meas', v: m[1].trim() });
      else if ((m = r.match(/^"([^"]*)"/))) t.push({ k: 'str', v: m[1] });
      else if ((m = r.match(/^\d+(\.\d+)?/))) t.push({ k: 'num', v: +m[0] });
      else if ((m = r.match(/^[A-Za-z_]+/))) t.push({ k: 'id', v: m[0].toUpperCase() });
      else if ('()+-*/,='.includes(c)) { t.push({ k: c }); i++; continue; }
      else throw Error(`I don't understand "${c}" at position ${i + 1}.`);
      i += m[0].length;
    }
    return t;
  }

  function parse(src) {
    const t = lex(src); let p = 0;
    const peek = () => t[p] || { k: 'end' };
    const eat = k => { if (peek().k !== k) throw Error(`Expected "${k}" but found ${peek().v ?? peek().k}.`); return t[p++]; };
    const colArg = () => {
      const x = eat('col'), c = COLS.find(c => c.toLowerCase() === x.v.toLowerCase());
      if (!c) throw Error(`Sales has no column "${x.v}". Columns: ${COLS.join(', ')}.`);
      return c;
    };
    function expr() { let n = term(); while (peek().k === '+' || peek().k === '-') { const o = t[p++].k; n = { op: o, a: n, b: term() }; } return n; }
    function term() { let n = fac(); while (peek().k === '*' || peek().k === '/') { const o = t[p++].k; n = { op: o, a: n, b: fac() }; } return n; }
    function filt() {
      if (peek().k === 'id' && peek().v === 'ALL') {
        p++; eat('('); let n;
        if (peek().k === 'col') n = { all: colArg() };
        else { if (eat('id').v !== 'SALES') throw Error('ALL takes Sales or a Sales column.'); n = { all: '*' }; }
        eat(')'); return n;
      }
      const c = colArg(); eat('=');
      const v = peek().k === 'str' ? t[p++].v : eat('num').v;
      return { col: c, val: v };
    }
    function fac() {
      const x = peek();
      if (x.k === 'num') { p++; return { num: x.v }; }
      if (x.k === '-') { p++; return { op: 'neg', a: fac() }; }
      if (x.k === '(') { p++; const n = expr(); eat(')'); return n; }
      if (x.k === 'meas') { p++; return { meas: x.v }; }
      if (x.k === 'id') {
        p++; const f = x.v; eat('('); let n;
        if (['SUM', 'AVERAGE', 'MIN', 'MAX', 'DISTINCTCOUNT'].includes(f)) n = { f, col: colArg() };
        else if (f === 'COUNTROWS') { if (eat('id').v !== 'SALES') throw Error('Use COUNTROWS(Sales).'); n = { f }; }
        else if (f === 'DIVIDE') { const a = expr(); eat(','); const b = expr(); let alt = null; if (peek().k === ',') { p++; alt = expr(); } n = { f, a, b, alt }; }
        else if (f === 'CALCULATE') { const a = expr(); const fs = []; while (peek().k === ',') { p++; fs.push(filt()); } n = { f, a, fs }; }
        else throw Error(`This playground knows SUM, AVERAGE, MIN, MAX, COUNTROWS, DISTINCTCOUNT, DIVIDE, CALCULATE and ALL. "${f}" isn't one of them.`);
        eat(')'); return n;
      }
      throw Error(`Unexpected ${x.v ?? x.k}.`);
    }
    const n = expr();
    if (peek().k !== 'end') throw Error(`Unexpected ${peek().v ?? peek().k} after the formula.`);
    return n;
  }

  function ev(n, ctx, d = 0) {
    if (d > 20) throw Error('A measure refers to itself.');
    if ('num' in n) return n.num;
    if (n.op) {
      if (n.op === 'neg') { const a = ev(n.a, ctx, d); return a == null ? null : -a; }
      const a = ev(n.a, ctx, d) ?? 0, b = ev(n.b, ctx, d) ?? 0;
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : b === 0 ? NaN : a / b;
    }
    if (n.meas) {
      const def = measures[n.meas];
      if (!def) throw Error(`No measure called [${n.meas}]. You can use ${Object.keys(measures).map(k => '[' + k + ']').join(', ')}.`);
      return ev(cache[n.meas] ||= parse(def), ctx, d + 1);
    }
    const rs = rows.filter(r => Object.entries(ctx).every(([c, v]) => r[c] == v));
    switch (n.f) {
      case 'SUM': return rs.length ? rs.reduce((s, r) => s + r[n.col], 0) : null;
      case 'AVERAGE': return rs.length ? rs.reduce((s, r) => s + r[n.col], 0) / rs.length : null;
      case 'MIN': return rs.length ? Math.min(...rs.map(r => r[n.col])) : null;
      case 'MAX': return rs.length ? Math.max(...rs.map(r => r[n.col])) : null;
      case 'DISTINCTCOUNT': return new Set(rs.map(r => r[n.col])).size;
      case 'COUNTROWS': return rs.length || null;
      case 'DIVIDE': { const a = ev(n.a, ctx, d), b = ev(n.b, ctx, d); return !b || a == null ? (n.alt ? ev(n.alt, ctx, d) : null) : a / b; }
      case 'CALCULATE': {
        const c2 = { ...ctx };
        n.fs.forEach(f => { if (f.all === '*') for (const k in c2) delete c2[k]; else if (f.all) delete c2[f.all]; else c2[f.col] = f.val; });
        return ev(n.a, c2, d);
      }
    }
  }

  function split(src) {
    const m = src.trim().match(/^([^=\[\]()"]+?)\s*=\s*([\s\S]+)$/);
    return m ? [m[1].trim(), m[2]] : ['Measure', src];
  }

  // Runs a measure for every value of one column, plus the total.
  function run(src, by) {
    const [name, body] = split(src), ast = parse(body);
    const keys = [...new Set(rows.map(r => r[by]))];
    return { name, keys, vals: keys.map(k => ev(ast, { [by]: k })), tot: ev(ast, {}), pct: /share|%|pct|percent/i.test(name) };
  }
  const measure = (name, ctx = {}) => ev(parse(`[${name}]`), ctx);

  return { run, measure, parse, columns: COLS };
}

export const fmt = (v, pct) =>
  v == null ? '(blank)' : Number.isNaN(v) ? 'Error: divide by 0'
  : pct ? (v * 100).toFixed(1) + '%'
  : Number.isInteger(v) ? v.toLocaleString('en-IN') : v.toLocaleString('en-IN', { maximumFractionDigits: 1 });
