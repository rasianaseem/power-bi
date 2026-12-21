// Renders one session (mission) for a learner, step by step.
import { createEngine, fmt } from './engine.js';
import { BAKERY, MEASURES, CITIES, DAYS, CAKES, PQ_RAW, PQ_WED, PQ_STEPS, dayName } from './sessions.js';
import { PRODUCTS, SALES_RAW, SALES_COLS, SOURCES, TRANSFORMS, ERRV, shapeSales, shapeChecks, runVisual, CAKE_TARGET } from './intro.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
const eng = createEngine(BAKERY, MEASURES);

export const blankProgress = () => ({ step: 0, done: {}, votes: {}, checks: {}, pq: {}, fix: {}, chart: {}, titles: {}, whatif: 0, sort: {}, order: {}, flow: {}, rq: {}, quiz: {}, task: {}, note: null, wrong: [], at: 0 });

/* ================= Power Query simulator ================= */
const ERR = { err: true };
const isBlank = v => v === '' || v == null;
export function applyPQ(list) {
  let t = { headers: PQ_RAW.headers.slice(), rows: PQ_RAW.rows.map(r => r.slice()) };
  const problems = [];
  const col = name => { const i = t.headers.indexOf(name); if (i < 0) throw Error(`Column "${name}" wasn't found. The columns are still called ${t.headers.slice(0, 2).join(', ')}…`); return i; };
  const proper = s => String(s).trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  list.forEach((k, si) => {
    try {
      const T = t.rows;
      switch (k) {
        case 'top': t.rows = T.slice(1); break;
        case 'hdr': t.headers = T[0].map(v => String(v ?? '')); t.rows = T.slice(1); break;
        case 'blank': t.rows = T.filter(r => !r.every(isBlank)); break;
        case 'trim': { const a = col('City'), b = col('Category'); t.rows = T.map(r => { r = r.slice(); [a, b].forEach(i => { if (typeof r[i] === 'string' && r[i] !== '') r[i] = proper(r[i]); }); return r; }); break; }
        case 'typo': { const a = col('City'); t.rows = T.map(r => { r = r.slice(); if (typeof r[a] === 'string' && r[a].trim().toLowerCase() === 'chenai') r[a] = 'Chennai'; return r; }); break; }
        case 'cur': { const a = col('Amount'); t.rows = T.map(r => { r = r.slice(); if (typeof r[a] === 'string') r[a] = r[a].replace(/[₹,]/g, ''); return r; }); break; }
        case 'type': { const a = col('Amount'), b = col('Qty'); t.rows = T.map(r => { r = r.slice(); [a, b].forEach(i => { const v = r[i]; if (v === ERR || typeof v === 'number' || isBlank(v)) { if (isBlank(v)) r[i] = null; return; } r[i] = /^\s*\d+\s*$/.test(v) ? +v : ERR; }); return r; }); break; }
        case 'dup': { const seen = new Set(); t.rows = T.filter(r => { const key = JSON.stringify(r.map(v => v === ERR ? '#ERR' : v)); if (seen.has(key)) return false; seen.add(key); return true; }); break; }
        case 'append': {
          const want = ['Day', 'City', 'Category', 'Amount', 'Qty'];
          if (want.some((h, i) => t.headers[i] !== h)) problems.push({ si, msg: 'Wednesday\'s file has the columns Day, City, Category, Amount, Qty. Yours don\'t match yet, so the rows land in the wrong places.' });
          t.rows = T.concat(PQ_WED.map(r => r.slice()));
          break;
        }
      }
    } catch (e) { problems.push({ si, msg: e.message, stop: true }); }
  });
  return { t, problems };
}
export function pqChecks(t) {
  const H = t.headers, R = t.rows, i = n => H.indexOf(n);
  const hdrOk = ['Day', 'City', 'Category', 'Amount', 'Qty'].every((h, k) => H[k] === h);
  const keys = R.map(r => JSON.stringify(r));
  return [
    ['Column names are Day, City, Category, Amount, Qty', hdrOk],
    ['No blank rows', !R.some(r => r.every(isBlank))],
    ['City is only Chennai, Pune or Jaipur', hdrOk && R.every(r => CITIES.includes(r[i('City')]))],
    ['Category is only Bread, Cakes or Drinks', hdrOk && R.every(r => ['Bread', 'Cakes', 'Drinks'].includes(r[i('Category')]))],
    ['Amount and Qty are numbers, with no errors', hdrOk && R.every(r => typeof r[i('Amount')] === 'number' && typeof r[i('Qty')] === 'number')],
    ['No duplicate rows', new Set(keys).size === keys.length],
    ['All three days are in: 27 rows', R.length === 27 && hdrOk && DAYS.every(d => R.some(r => r[0] === d))]
  ];
}
const cell = v => v === ERR ? '<td class="errc">Error</td>' : v == null || v === '' ? '<td class="nullc">null</td>' : `<td>${esc(typeof v === 'string' ? v.replace(/ /g, '·') : v)}</td>`;
function tableHTML(t, max = 14) {
  return `<div class="scroll"><table class="pq"><thead><tr><th>#</th>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.slice(0, max).map((r, k) => `<tr><td class="small">${k + 1}</td>${r.map(cell).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="small">${t.rows.length} rows${t.rows.length > max ? `, first ${max} shown` : ''}. Spaces show as · so you can spot them.</p>`;
}

/* ================= Small charts for the Day 3 chooser ================= */
function drawChart(kind) {
  const tot = Object.fromEntries(CITIES.map(c => [c, CAKES[c].reduce((a, b) => a + b, 0)]));
  if (kind === 'bars') { const mx = Math.max(...Object.values(tot)); return `<div class="hbars">${CITIES.map(c => `<div><span>${c}</span><i style="width:${tot[c] / mx * 100}%"></i><b>₹${fmt(tot[c])}</b></div>`).join('')}</div>`; }
  if (kind === 'matrix') return `<div class="scroll"><table><thead><tr><th>City</th>${DAYS.map(d => `<th>${d}</th>`).join('')}<th>Total</th></tr></thead><tbody>${CITIES.map(c => `<tr><td>${c}</td>${CAKES[c].map(v => `<td>${fmt(v)}</td>`).join('')}<td><b>${fmt(tot[c])}</b></td></tr>`).join('')}</tbody></table></div>`;
  if (kind === 'share') {
    const cats = ['Bread', 'Cakes', 'Drinks'], v = cats.map(k => BAKERY.filter(r => r.City === 'Chennai' && r.Category === k).reduce((a, r) => a + r.Amount, 0)), s = v.reduce((a, b) => a + b, 0);
    return `<div class="stack100">${cats.map((k, j) => `<i class="c${j}" style="width:${v[j] / s * 100}%">${k} ${(v[j] / s * 100).toFixed(0)}%</i>`).join('')}</div><p class="small">Chennai, share of sales by category</p>`;
  }
  if (kind === 'trend') {
    const W = 420, H = 190, P = 34, mn = 500, mx = 1300, x = i => P + i * (W - 2 * P) / 2, y = v => H - P - (v - mn) / (mx - mn) * (H - 2 * P);
    return `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Cake sales by day for each city">${DAYS.map((d, i) => `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${d}</text>`).join('')}
      ${CITIES.map((c, k) => `<polyline class="l${k}" points="${CAKES[c].map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/><text class="t${k}" x="${x(2) + 6}" y="${y(CAKES[c][2]) + 4}">${c}</text>`).join('')}</svg>`;
  }
  return '';
}

/* ================= The player ================= */
export function mountPlayer(host, session, o) {
  // o: { progress, save(p), vote(pollId, choice), otherVote(pollId) -> Promise, onStep(i) }
  const P = Object.assign(blankProgress(), o.progress || {});
  const steps = session.steps;
  let cur = Math.min(P.step || 0, steps.length - 1);
  const save = () => { P.at = Date.now(); o.save(JSON.parse(JSON.stringify(P))); };
  const done = i => !!P.done[i];
  const markDone = i => { if (!P.done[i]) { P.done[i] = 1; save(); paintRail(); } };
  const logWrong = (k, v, c) => { P.wrong.push({ k, v: String(v).slice(0, 80), c: c || 0, t: Date.now() }); if (P.wrong.length > 80) P.wrong.shift(); };

  host.innerHTML = `<div class="layout"><aside><button class="btn ghost back" id="pl-home">← Home</button><div class="rail" id="pl-rail"></div><div class="gauge" id="pl-gauge"></div></aside><div id="pl-step"></div></div>`;
  host.querySelector('#pl-home').addEventListener('click', () => { location.hash = '#home'; });
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];

  function paintRail() {
    $('#pl-rail').innerHTML = steps.map((s, i) => `<button data-i="${i}" class="${i === cur ? 'on' : ''} ${done(i) ? 'done' : ''}" aria-current="${i === cur ? 'step' : 'false'}"><i>${done(i) ? '✓' : i + 1}</i>${esc(s.t)}</button>`).join('');
    $$('#pl-rail button').forEach(b => b.addEventListener('click', () => goto(+b.dataset.i)));
    const n = steps.filter((s, i) => done(i)).length;
    $('#pl-gauge').innerHTML = `${n} of ${steps.length} steps done<div><span style="width:${n / steps.length * 100}%"></span></div>`;
  }
  function goto(i) { cur = Math.max(0, Math.min(steps.length - 1, i)); P.step = cur; save(); paintRail(); render(); window.scrollTo(0, 0); o.onStep && o.onStep(cur); }

  /* ----- shared pieces ----- */
  const pollBox = (p, title = 'Predict') => {
    const v = P.votes[p.id], has = p.ans != null;
    return `<div class="box" id="poll-${p.id}"><h3>${title}</h3><p>${esc(p.q)}</p><div class="opts">${p.opts.map((x, j) => {
      let c = v === j ? 'sel' : ''; if (has && v != null) c = j === p.ans ? 'right' : v === j ? 'wrong' : '';
      return `<button data-j="${j}" class="${c}">${esc(x)}</button>`; }).join('')}</div>
      <p class="fb ${has && v != null ? (v === p.ans ? 'ok' : 'no') : 'ok'}">${v == null ? '' : has ? (v === p.ans ? 'Right. ' : 'Not quite. ') + esc(p.why || '') : 'Saved.'}</p></div>`;
  };
  const bindPoll = (p, after) => $$(`#poll-${p.id} button`).forEach(b => b.addEventListener('click', () => {
    const j = +b.dataset.j; P.votes[p.id] = j; if (p.ans != null && j !== p.ans) logWrong('poll:' + p.id, p.opts[j]);
    save(); o.vote(p.id, j); const box = $('#poll-' + p.id); box.outerHTML = pollBox(p, box.querySelector('h3').textContent); bindPoll(p, after); after && after(j);
  }));
  const confHTML = (id, sel) => `<div class="conf" id="${id}"><span>How sure are you?</span>${['Guessing', 'Fairly sure', 'Certain'].map((c, j) => `<button data-c="${j + 1}" class="${sel === j + 1 ? 'sel' : ''}">${c}</button>`).join('')}</div>`;
  const bindConf = (id, set) => $$(`#${id} button`).forEach(b => b.addEventListener('click', () => { set(+b.dataset.c); $$(`#${id} button`).forEach(x => x.classList.toggle('sel', x === b)); }));

  const checkHTML = (s, i) => {
    const c = P.checks[i] || {};
    return `<div class="box em"><h3>Prove it in Power BI Desktop</h3><p>${esc(s.check.q)}</p>
      <div class="row"><input class="num" id="ck-val" inputmode="decimal" aria-label="Your answer" value="${c.ok ? esc(c.val) : ''}"><span>${s.check.unit === '%' ? '%' : ''}</span></div>
      ${confHTML('ck-conf', c.conf)}
      <div class="row" style="margin-top:10px"><button class="btn" id="ck-go">Check</button><span class="small">${c.tries ? 'Attempts: ' + c.tries : ''}</span></div>
      <p class="fb ${c.ok ? 'ok' : ''}" id="ck-fb" role="status">${c.ok ? 'Correct.' : ''}</p></div>`;
  };
  const bindCheck = (s, i, onOk) => {
    const c = P.checks[i] ||= { tries: 0 }; let conf = c.conf || 0;
    bindConf('ck-conf', v => conf = v);
    $('#ck-go').addEventListener('click', () => {
      const raw = $('#ck-val').value.replace(/[,₹%\s]/g, ''), v = parseFloat(raw), fb = $('#ck-fb');
      if (!conf) { fb.className = 'fb no'; fb.textContent = 'Pick how sure you are first.'; return; }
      if (Number.isNaN(v)) { fb.className = 'fb no'; fb.textContent = 'Type a number from your Power BI report.'; return; }
      c.tries++; c.conf = conf; c.val = raw;
      if (Math.abs(v - s.check.ans) <= s.check.tol) { c.ok = 1; fb.className = 'fb ok'; fb.textContent = 'Correct.'; onOk ? onOk() : markDone(i); }
      else { c.ok = 0; logWrong('check:' + session.id + ':' + i, raw, conf); fb.className = 'fb no'; fb.textContent = (conf === 3 ? 'Not quite, even though you were certain. Worth a second look. ' : 'Not quite. ') + s.check.hint; }
      save();
    });
  };
  const playHTML = (id, start, extra = '') => `<div class="play"><h3>DAX playground</h3><span class="small">Runs on the bakery data. You can use ${Object.keys(MEASURES).map(m => '[' + m + ']').join(', ')}. Ctrl+Enter runs.</span>
    <textarea class="dax" id="${id}-code" spellcheck="false" aria-label="DAX measure">${esc(start)}</textarea>
    <div class="row"><button class="btn em" id="${id}-run">Run</button><label class="small" for="${id}-by">Rows</label><select id="${id}-by"><option>City</option><option>Category</option><option>Day</option></select>${extra}</div>
    <div class="err" id="${id}-err" role="status"></div><div class="scroll" id="${id}-out"></div></div>`;
  const bindPlay = (id, onRun) => {
    const code = $(`#${id}-code`), by = $(`#${id}-by`), out = $(`#${id}-out`), err = $(`#${id}-err`);
    const run = () => {
      err.textContent = '';
      try {
        const r = eng.run(code.value, by.value);
        out.innerHTML = `<table><thead><tr><th>${esc(by.value)}</th><th>Total Sales</th><th>${esc(r.name)}</th></tr></thead><tbody>` +
          r.keys.map((k, j) => `<tr><td>${esc(k)}</td><td>${fmt(eng.measure('Total Sales', { [by.value]: k }))}</td><td><b>${fmt(r.vals[j], r.pct)}</b></td></tr>`).join('') +
          `<tr class="tot"><td>Total</td><td>${fmt(eng.measure('Total Sales'))}</td><td>${fmt(r.tot, r.pct)}</td></tr></tbody></table>`;
        onRun && onRun(r, by.value);
      } catch (e) { err.textContent = e.message; out.innerHTML = ''; }
    };
    $(`#${id}-run`).addEventListener('click', run); by.addEventListener('change', run);
    code.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    run(); return { code, run };
  };

  /* ----- step renderers ----- */
  const R = {
    read(s, i) {
      const A = P.rq[i] ||= {}, qs = s.blocks.map((b, k) => b.q ? k : -1).filter(k => k >= 0);
      const qBox = (b, k) => { const v = A[k], q = b.q;
        return `<div class="box rq" id="rq-${k}"><h3>Check yourself</h3><p>${md(q.q)}</p><div class="opts ${q.col ? 'col' : ''}">${q.opts.map((x, j) => `<button data-rq="${k}" data-j="${j}" class="${v == null ? '' : j === q.ans ? 'right' : v === j ? 'wrong' : ''}">${md(x)}</button>`).join('')}</div>${v != null ? `<p class="fb ${v === q.ans ? 'ok' : 'no'}">${v === q.ans ? 'Right. ' : 'Not quite. '}${md(q.why || '')}</p>` : ''}</div>`; };
      const block = (b, k) => [
        b.h ? `<h2>${md(b.h)}</h2>` : '',
        b.p ? (Array.isArray(b.p) ? b.p : [b.p]).map(x => `<p>${md(x)}</p>`).join('') : '',
        b.ul ? `<ul>${b.ul.map(x => `<li>${md(x)}</li>`).join('')}</ul>` : '',
        b.ol ? `<ol>${b.ol.map(x => `<li>${md(x)}</li>`).join('')}</ol>` : '',
        b.table ? `<div class="scroll"><table><thead><tr>${b.table[0].map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '',
        b.code ? `<pre>${esc(b.code)}</pre>` : '',
        b.tip ? `<div class="tip"><b>${esc(b.tipTitle || 'Tip')}</b> ${md(b.tip)}</div>` : '',
        b.play ? playHTML('rp', b.play) : '',
        b.q ? qBox(b, k) : ''
      ].join('');
      const n = qs.filter(k => A[k] != null).length;
      return { html: `<div class="reading">${s.blocks.map(block).join('')}
        ${qs.length ? `<p class="small" id="rq-n">${n} of ${qs.length} checks answered${n === qs.length ? '. Section complete.' : '.'}</p>` : `<div class="row"><button class="btn em" id="rq-done" ${done(i) ? 'disabled' : ''}>${done(i) ? 'Marked as read ✓' : 'Mark as read'}</button></div>`}
        ${s.poll ? pollBox(s.poll) : ''}</div>`,
        bind() {
          const wire = () => $$('[data-rq]').forEach(b => b.onclick = () => {
            const k = +b.dataset.rq, j = +b.dataset.j, q = s.blocks[k].q; A[k] = j; if (j !== q.ans) logWrong('rq:' + session.id + ':' + i + ':' + k, q.opts[j]);
            $('#rq-' + k).outerHTML = qBox(s.blocks[k], k); wire();
            const m = qs.filter(x => A[x] != null).length; $('#rq-n').textContent = `${m} of ${qs.length} checks answered${m === qs.length ? '. Section complete.' : '.'}`;
            if (m === qs.length) markDone(i); save();
          });
          wire();
          $('#rq-done')?.addEventListener('click', () => { markDone(i); save(); render(); });
          if (s.blocks.some(b => b.play)) bindPlay('rp');
          if (s.poll) bindPoll(s.poll);
        } };
    },
    quiz(s, i) {
      const Q = P.quiz[i] ||= { a: {}, sub: 0, best: 0, tries: 0 }, n = s.qs.length, need = s.pass || Math.ceil(n * 0.7);
      const right = k => { const q = s.qs[k], v = Q.a[k]; if (v == null || v === '') return false; return q.opts ? v === q.ans : Math.abs(parseFloat(String(v).replace(/[,₹%\s]/g, '')) - q.ans) <= (q.tol || 0); };
      const score = s.qs.filter((q, k) => right(k)).length;
      return { html: `<div class="quiz">${s.qs.map((q, k) => { const v = Q.a[k], r = Q.sub && right(k);
          return `<div class="box qq ${Q.sub ? (r ? 'em' : 'badq') : ''}"><p><b>${k + 1}.</b> ${md(q.q)}</p>${q.opts
            ? `<div class="opts ${q.col ? 'col' : ''}">${q.opts.map((x, j) => `<button data-q="${k}" data-j="${j}" ${Q.sub ? 'disabled' : ''} class="${Q.sub ? (j === q.ans ? 'right' : v === j ? 'wrong' : '') : v === j ? 'sel' : ''}">${md(x)}</button>`).join('')}</div>`
            : `<div class="row"><input class="num" data-qn="${k}" inputmode="decimal" aria-label="Answer to question ${k + 1}" value="${esc(v ?? '')}" ${Q.sub ? 'disabled' : ''}><span>${esc(q.unit || '')}</span></div>`}
            ${Q.sub ? `<p class="fb ${r ? 'ok' : 'no'}">${r ? 'Right. ' : `Answer: ${q.opts ? md(q.opts[q.ans]) : esc(q.ans)}. `}${md(q.why || '')}</p>` : ''}</div>`; }).join('')}
        <div class="box ${Q.sub && score >= need ? 'em' : ''}">${Q.sub
          ? `<h3>You scored ${score} of ${n}</h3><p>${score >= need ? 'Passed. This module is complete.' : `You need ${need} to pass. Read the explanations, then try again.`}</p><button class="btn ${score >= need ? 'ghost' : 'em'}" id="qz-again">Try again</button>`
          : `<p>Answer all ${n} questions, then submit. You need ${need} of ${n} to pass.${Q.best ? ` Your best so far: ${Q.best}.` : ''}</p><button class="btn em" id="qz-go">Submit answers</button><p class="fb" id="qz-fb" role="status"></p>`}</div></div>`,
        bind() {
          $$('[data-q]').forEach(b => b.addEventListener('click', () => { Q.a[+b.dataset.q] = +b.dataset.j; save(); $$(`[data-q="${b.dataset.q}"]`).forEach(x => x.classList.toggle('sel', x === b)); }));
          $$('[data-qn]').forEach(b => b.addEventListener('input', () => { Q.a[+b.dataset.qn] = b.value; save(); }));
          $('#qz-go')?.addEventListener('click', () => {
            const miss = s.qs.filter((q, k) => Q.a[k] == null || Q.a[k] === '').length;
            if (miss) { const fb = $('#qz-fb'); fb.className = 'fb no'; fb.textContent = `Answer every question first. ${miss} left.`; return; }
            Q.sub = 1; Q.tries++; const sc = s.qs.filter((q, k) => right(k)).length; Q.best = Math.max(Q.best, sc);
            s.qs.forEach((q, k) => { if (!right(k)) logWrong('quiz:' + session.id + ':' + k, Q.a[k]); });
            if (sc >= need) markDone(i); save(); render();
          });
          $('#qz-again')?.addEventListener('click', () => { Q.sub = 0; Q.a = {}; save(); render(); });
        } };
    },
    task(s, i) {
      const T = P.task[i] ||= { ticks: {} }, all = () => s.todo.every((x, k) => T.ticks[k]);
      const finish = () => { if (all() && (!s.check || P.checks[i]?.ok)) markDone(i); };
      return { html: `<div class="two"><div><div class="box em"><h3>Do it in Power BI Desktop</h3><p class="small">About ${s.mins || 15} minutes. Tick each step as you finish it.</p>
          ${s.files ? `<p><b>Files</b></p><div class="files">${s.files.map(f => `<a class="btn ghost" href="data/${encodeURIComponent(f)}" download>⬇ ${esc(f)}</a>`).join('')}</div>` : ''}
          <ol class="todo">${s.todo.map((x, k) => `<li><label><input type="checkbox" data-tk="${k}" ${T.ticks[k] ? 'checked' : ''}> <span>${md(x)}</span></label></li>`).join('')}</ol>
          ${s.code ? `<pre>${esc(s.code)}</pre>` : ''}<p class="fb ${done(i) ? 'ok' : ''}" id="tk-fb" role="status">${done(i) ? 'Task complete.' : ''}</p></div></div>
        <div>${s.check ? checkHTML(s, i) : ''}${s.tips ? `<div class="box"><h3>If you get stuck</h3><ul>${s.tips.map(x => `<li>${md(x)}</li>`).join('')}</ul></div>` : ''}${s.poll ? pollBox(s.poll) : ''}</div></div>`,
        bind() {
          $$('[data-tk]').forEach(b => b.addEventListener('change', () => { T.ticks[+b.dataset.tk] = b.checked ? 1 : 0; save(); finish(); if (done(i)) { $('#tk-fb').className = 'fb ok'; $('#tk-fb').textContent = 'Task complete.'; } }));
          if (s.check) bindCheck(s, i, () => { finish(); if (!done(i)) { const fb = $('#ck-fb'); fb.textContent = 'Correct. Tick every step on the left to finish the task.'; } });
          if (s.poll) bindPoll(s.poll);
        } };
    },
    concept(s, i) {
      return { html: `<div class="ladder">${s.ladder.map((x, k) => `<div class="rung r${k}"><span class="small">${k + 1}. ${esc(x.k)}</span><b>${esc(x.v)}</b><span class="small">${esc(x.note)}</span></div>`).join('')}</div>
        <div class="two"><div>${pollBox(s.poll)}</div><div class="box"><h3>Why it matters</h3><p>A report full of numbers is information. It becomes useful when someone can say "so we should…". In this workshop every task ends with a decision for Meera, owner of Sweet Crumb Bakery.</p></div></div>`,
        bind() { bindPoll(s.poll, () => markDone(i)); } };
    },
    sort(s, i) {
      const a = P.sort[i] ||= {};
      return { html: `<div class="two"><div>${s.items.map((it, k) => { const v = a[k];
          return `<div class="box sortq"><p><b>${esc(it.q)}</b></p><div class="opts">${s.groups.map((g, j) => `<button data-k="${k}" data-j="${j}" class="${v == null ? '' : j === it.ans ? 'right' : v === j ? 'wrong' : ''}">${esc(g)}</button>`).join('')}</div></div>`; }).join('')}</div>
        <div><div class="box"><h3>${esc(s.notesTitle || 'The groups')}</h3><ol class="kinds">${s.groups.map((g, j) => `<li><b>${esc(g)}</b> <span class="small">${esc((s.notes || [])[j] || '')}</span></li>`).join('')}</ol>
          <p class="small" id="so-n">${Object.keys(a).filter(k => a[k] === s.items[k].ans).length} of ${s.items.length} sorted correctly.</p></div>${s.poll ? pollBox(s.poll) : ''}</div></div>`,
        bind() {
          $$('.sortq [data-k]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, j = +b.dataset.j; a[k] = j; if (j !== s.items[k].ans) logWrong('sort:' + k, s.groups[j]);
            if (s.items.every((it, n) => a[n] === it.ans)) markDone(i); save(); render();
          }));
          if (s.poll) bindPoll(s.poll);
        } };
    },
    order(s, i) {
      const list = P.order[i] ||= s.start.slice(), ok = list.every((v, k) => v === k);
      return { html: `<div class="two"><div><div class="box ${ok ? 'em' : ''}"><h3>${ok ? 'The analytics workflow' : 'Put the stages in order'}</h3>
          <ol class="applied flow-order">${list.map((v, k) => `<li class="${ok ? 'okrow' : ''}"><span><b>${esc(s.stages[v].k)}</b>${ok ? `<br><span class="small">In Power BI: ${esc(s.stages[v].pbi)}</span>` : ''}</span>${ok ? '' : `<span class="mv"><button data-a="up" data-k="${k}" aria-label="Move up" ${k === 0 ? 'disabled' : ''}>↑</button><button data-a="dn" data-k="${k}" aria-label="Move down" ${k === list.length - 1 ? 'disabled' : ''}>↓</button></span>`}</li>`).join('')}</ol>
          ${ok ? `<p class="fb ok">${esc(s.okText || 'Right.')}</p>` : '<div class="row"><button class="btn em" id="or-go">Check order</button></div><p class="fb" id="or-fb" role="status"></p>'}</div></div>
        <div>${s.poll ? pollBox(s.poll) : ''}${s.side ? `<div class="box"><h3>${esc(s.side.h)}</h3><ul>${s.side.ul.map(x => `<li>${md(x)}</li>`).join('')}</ul></div>` : ''}</div></div>`,
        bind() {
          if (ok) markDone(i);
          $$('.flow-order [data-a]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, m = b.dataset.a === 'up' ? k - 1 : k + 1; [list[k], list[m]] = [list[m], list[k]]; save(); render();
          }));
          $('#or-go')?.addEventListener('click', () => {
            if (list.every((v, k) => v === k)) { markDone(i); save(); render(); return; }
            const wrong = list.filter((v, k) => v !== k).length; logWrong('order', list.join(','));
            const fb = $('#or-fb'); fb.className = 'fb no'; fb.textContent = `${wrong} stage${wrong === 1 ? ' is' : 's are'} out of place. ${s.hint || ''}`;
          });
          if (s.poll) bindPoll(s.poll);
        } };
    },
    flow(s, i) {
      const F = P.flow[i] ||= { stage: 0, src: [], tf: [], rel: false, vis: { type: 'bar', axis: '', val: 'sum', filt: '' } };
      const t = shapeSales(F.tf), shapeOk = shapeChecks(t).every(c => c[1]);
      const askOk = F.ask === 1, getOk = SOURCES.every(x => F.src.includes(x.id) === x.need);
      const res = runVisual(t, F.rel, F.vis), v = F.vis;
      const visOk = F.rel && ['bar', 'table'].includes(v.type) && v.axis === 'City' && v.val === 'sum' && v.filt === 'Cakes' && res.keys.every((k, j) => CAKE_TARGET[k] === res.vals[j]);
      const ansOk = F.ans === 'Chennai';
      const unlocked = !askOk ? 0 : !getOk ? 1 : !shapeOk ? 2 : !visOk ? 4 : 5;
      const STAGES = [['Ask', 'The question'], ['Get data', 'Home › Get data'], ['Transform', 'Power Query'], ['Model', 'Model view'], ['Report', 'Report view'], ['Answer', 'Decide']];
      const doneSt = [askOk, getOk, shapeOk, F.rel, visOk, ansOk];
      let st = Math.min(F.stage || 0, unlocked);
      const sel = (id, opts, val) => `<select id="${id}">${opts.map(([k, l]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      const mini = (cols, rows, n = 8) => `<div class="scroll"><table class="pq"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, n).map(r => `<tr>${r.map(x => x === '' || x == null ? '<td class="nullc">blank</td>' : `<td>${esc(typeof x === 'string' ? x.replace(/ /g, '·') : x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small">${rows.length} rows${rows.length > n ? `, first ${n} shown` : ''}.</p>`;
      let body = '';
      if (st === 0) body = `<div class="brief"><h3>Message from Meera, owner of Sweet Crumb Bakery</h3><p>"We bake bread, cakes and drinks in three cities. I want to know where people buy our cakes, so I know where demand is."</p></div>
        <div class="box"><h3>Turn it into a clear question</h3><p>A good analytics question names what to measure and how to compare it. Which one will you answer?</p><div class="opts col" id="fl-ask">${['Show me some charts about our sales', 'Which city sells the most cakes, in rupees?', 'Is our data any good?'].map((q, j) => `<button data-j="${j}" class="${F.ask == null ? '' : j === 1 ? 'right' : F.ask === j ? 'wrong' : ''}">${esc(q)}</button>`).join('')}</div>
        ${F.ask != null ? `<p class="fb ${askOk ? 'ok' : 'no'}">${askOk ? 'Right. It names the measure (cake sales in rupees) and the comparison (by city). Go to Get data.' : 'Too vague to answer with one number. Pick the one that says what to measure and how to compare.'}</p>` : ''}</div>`;
      if (st === 1) body = `<p>Power BI can connect to files, databases and online services. Pick only the sources that help answer: <b>which city sells the most cakes?</b></p>
        <div class="srcs">${SOURCES.map(x => `<button data-s="${x.id}" class="src ${F.src.includes(x.id) ? 'sel' : ''}"><b>${esc(x.name)}</b><span class="small">${esc(x.about)}</span></button>`).join('')}</div>
        <p class="fb ${getOk ? 'ok' : F.src.length ? 'no' : ''}" role="status">${getOk ? 'Loaded. Sales tells you who sold what; Products tells you which ProductID is Cakes. Go to Transform.' : F.src.some(id => !SOURCES.find(x => x.id === id).need) ? 'Only load what the question needs. Extra sources slow you down.' : F.src.length ? 'Something is still missing. How will you know which product is Cakes?' : ''}</p>
        ${F.src.includes('sales') ? `<h3>Sales.xlsx, as it arrives</h3>${mini(SALES_COLS, SALES_RAW)}` : ''}
        ${F.src.includes('products') ? `<h3>Products.csv</h3>${mini(['ProductID', 'Product', 'Price'], PRODUCTS.map(p => [p.ProductID, p.Product, p.Price]))}` : ''}`;
      if (st === 2) {
        const ch = shapeChecks(t), nOk = ch.filter(c => c[1]).length, ai = t.cols.indexOf('Amount');
        const hasErr = ai >= 0 && t.rows.some(r => r[ai] === ERRV);
        const typeOf = c => { const i = t.cols.indexOf(c); return i >= 0 && t.rows.every(r => typeof r[i] === 'number' || r[i] === ERRV || r[i] == null) && t.rows.some(r => typeof r[i] === 'number' || r[i] === ERRV) ? '123' : 'ABC'; };
        const cellH = x => x === ERRV ? '<td class="errc">Error</td>' : x === '' || x == null ? '<td class="nullc">null</td>' : `<td>${esc(typeof x === 'string' ? x.replace(/ /g, '·') : x)}</td>`;
        const last = t.list.length ? TRANSFORMS[t.list[t.list.length - 1]] : null;
        const groups = ['Home', 'Transform'];
        body = `<div class="pq-ribbon">${groups.map(g => `<div class="pq-group"><span class="small">${g}</span><div>${Object.entries(TRANSFORMS).filter(([, x]) => x.group === g).map(([k, x]) => `<button data-op="${k}" ${t.list.includes(k) ? 'disabled' : ''}><span class="col">${esc(x.col)}</span>${esc(x.label)}</button>`).join('')}</div></div>`).join('')}</div>
          <div class="pq-fx"><b>fx</b><code>${esc(last ? last.m : '= Excel.Workbook(File.Contents("Sales.xlsx"))')}</code></div>
          <div class="pq-main"><div class="pq-grid"><div class="scroll"><table class="pq"><thead><tr><th>#</th>${t.cols.map(c => `<th><span class="ty">${typeOf(c)}</span> ${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.slice(0, 12).map((r, k) => `<tr><td class="small">${k + 1}</td>${r.map(cellH).join('')}</tr>`).join('')}</tbody></table></div><p class="small">${t.rows.length} rows, first 12 shown. Spaces show as ·</p></div>
          <div class="pq-side"><h3>Applied steps</h3><ol class="applied steps">${['Source', ...t.list].map((k, j) => `<li><span>${j ? esc(TRANSFORMS[k].col + ': ' + TRANSFORMS[k].label) : 'Source'}</span>${j ? `<span class="mv"><button data-del="${j - 1}" aria-label="Delete step">×</button></span>` : ''}</li>`).join('')}</ol>
            ${hasErr ? '<p class="warn">Amount shows Error. The type change ran while Amount still had ₹ or commas. Delete the Data Type step (×), replace those first, then change the type again.</p>' : ''}
            <div class="box ${nOk === ch.length ? 'em' : ''} autocheck"><h3>Auto check · ${nOk} of ${ch.length}</h3><ul class="checks">${ch.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(l)}</li>`).join('')}</ul>
            ${shapeOk ? '<p class="fb ok">All checks passed. Your query is clean.</p><button class="btn em" id="fl-apply">Close &amp; Apply → Model</button>' : ''}</div></div></div>`;
      }
      if (st === 3) {
        const pick = F.pick || {};
        const fld = (tb, c) => `<button class="fld ${pick[tb] === c ? 'sel' : ''} ${F.rel && c === 'ProductID' ? 'linked' : ''}" data-tb="${tb}" data-c="${c}">${esc(c)}</button>`;
        body = `<p>Sales has ProductID but not the product name. Products has both. Connect the two tables by clicking the matching column in each.</p>
        <div class="model"><div class="tbl"><b>Sales</b>${t.cols.map(c => fld('Sales', c)).join('')}</div>
        <div class="wire ${F.rel ? 'on' : ''}" aria-label="${F.rel ? 'Relationship on ProductID' : 'No relationship'}">${F.rel ? '<span>* ── 1</span><span class="small">ProductID</span>' : '<span class="small">no relationship</span>'}</div>
        <div class="tbl"><b>Products</b>${['ProductID', 'Product', 'Price'].map(c => fld('Products', c)).join('')}</div></div>
        <p class="fb ${F.rel ? 'ok' : F.relMsg ? 'no' : ''}" role="status">${F.rel ? 'Connected: one product, many sales rows (one-to-many). Now a filter on Product can reach Sales. Go to Report.' : esc(F.relMsg || '')}</p>
        ${F.rel ? '<button class="btn ghost" id="fl-unrel">Delete relationship (to experiment)</button>' : '<p class="small">You can also skip to Report and come back. See what happens.</p>'}`;
      }
      if (st === 4) {
        const mx = Math.max(1, ...res.vals);
        const vis = v.type === 'card' || !v.axis ? `<div class="card1"><b>${v.val === 'count' ? res.total : '₹' + fmt(res.total)}</b><span class="small">${v.val === 'count' ? 'Count of Amount' : 'Sum of Amount'}${v.filt ? ' · ' + esc(v.filt) : ''}</span></div>`
          : v.type === 'table' ? `<table><thead><tr><th>${esc(v.axis)}</th><th>${v.val === 'count' ? 'Count of Amount' : 'Sum of Amount'}</th></tr></thead><tbody>${res.keys.map((k, j) => `<tr><td>${esc(k)}</td><td>${fmt(res.vals[j])}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${fmt(res.total)}</td></tr></tbody></table>`
          : `<div class="hbars">${res.keys.map((k, j) => `<div><span>${esc(k)}</span><i style="width:${res.vals[j] / mx * 100}%"></i><b>${v.val === 'count' ? res.vals[j] : '₹' + fmt(res.vals[j])}</b></div>`).join('')}</div>`;
        const tips = [];
        if (v.type === 'card') tips.push('A card shows one number. To compare cities, use a bar chart or a table.');
        else if (v.axis !== 'City') tips.push('Meera\'s question compares cities. What goes on the axis?');
        if (v.val === 'count') tips.push('Count of Amount counts rows. Meera asked about rupees, so use Sum.');
        if (!v.filt) tips.push('This includes bread and drinks. Meera asked about cakes only.');
        else if (v.filt !== 'Cakes') tips.push(`You're looking at ${v.filt}. Meera asked about cakes.`);
        else if (!F.rel) tips.push('You filtered to Cakes, but the numbers are the same as with no filter. The filter on Products isn\'t reaching Sales. Is there a relationship in Model view?');
        body = `<div class="two"><div class="pane"><h3>Visualizations</h3>
          <label for="fl-type">Visual</label>${sel('fl-type', [['bar', 'Bar chart'], ['table', 'Table'], ['card', 'Card']], v.type)}
          <label for="fl-axis">Axis / rows</label>${sel('fl-axis', [['', '(empty)'], ['City', 'Sales › City'], ['Day', 'Sales › Day'], ['Product', 'Products › Product']], v.axis)}
          <label for="fl-val">Values</label>${sel('fl-val', [['sum', 'Sum of Sales › Amount'], ['count', 'Count of Sales › Amount']], v.val)}
          <label for="fl-filt">Filter: Products › Product</label>${sel('fl-filt', [['', 'All'], ['Bread', 'Bread'], ['Cakes', 'Cakes'], ['Drinks', 'Drinks']], v.filt)}</div>
          <div><h3>Canvas</h3><div class="canvas">${vis}</div><p class="fb ${visOk ? 'ok' : tips.length ? 'no' : ''}" role="status">${visOk ? 'That answers the question. Go to Answer.' : esc(tips[0] || '')}</p></div></div>`;
      }
      if (st === 5) body = `<div class="box em"><h3>Which city sells the most cakes?</h3><div class="opts" id="fl-ans">${CITIES.map(c => `<button data-c="${c}" class="${F.ans == null ? '' : c === 'Chennai' ? 'right' : F.ans === c ? 'wrong' : ''}">${c}</button>`).join('')}</div>
        ${F.ans ? `<p class="fb ${ansOk ? 'ok' : 'no'}">${ansOk ? 'Right: Chennai, ₹3,720 over three days. You ran the whole workflow: ask, get, clean, model, visualise, answer.' : 'Look at the chart again: whose bar is longest?'}</p>` : ''}</div>
        ${ansOk ? `<div class="box"><h3>But look closer</h3><p>Chennai sells the most, but its cake sales are flat (1,250 › 1,240 › 1,230). Jaipur's grew from 620 to 960 in three days. "Most sales" and "most growth" point to different cities. Which matters more for a new oven? That is the Day 2 question.</p></div>` : ''}`;
      return { html: `<div class="pbi"><div class="pbi-top"><b>Power BI playground</b><span class="small">Sweet Crumb sales.pbix</span></div>
        <div class="pbi-tabs">${STAGES.map(([a, b], k) => `<button data-st="${k}" class="${k === st ? 'on' : ''} ${doneSt[k] ? 'done' : ''}" ${k > unlocked ? 'disabled' : ''}><i>${doneSt[k] ? '✓' : k + 1}</i><span>${a}<br><span class="small">${b}</span></span></button>`).join('')}</div>
        <div class="pbi-body">${body}</div></div>
        <div class="box wfcheck"><h3>Workflow checklist · ${doneSt.filter(Boolean).length} of 6</h3><ul class="checks">${['Asked a clear, measurable question', 'Loaded only the data the question needs', 'Cleaned the data until every check passed', 'Connected Sales to Products in the model', 'Built a visual that answers the question', 'Answered Meera\'s question'].map((l, k) => `<li class="${doneSt[k] ? 'ok' : ''}">${doneSt[k] ? '✓' : '○'} ${l}</li>`).join('')}</ul></div>${pollBox(s.poll)}`,
        bind() {
          const keep = () => { save(); render(); };
          $$('.pbi-tabs [data-st]').forEach(b => b.addEventListener('click', () => { F.stage = +b.dataset.st; keep(); }));
          $$('#fl-ask button').forEach(b => b.addEventListener('click', () => { F.ask = +b.dataset.j; if (F.ask !== 1) logWrong('flow:ask', b.textContent); else F.stage = 1; keep(); }));
          $$('.srcs [data-s]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.s, k = F.src.indexOf(id); k < 0 ? F.src.push(id) : F.src.splice(k, 1); if (SOURCES.every(x => F.src.includes(x.id) === x.need)) F.stage = 2; keep(); }));
          if (st === 2 && t.list.join() !== F.tf.join()) F.tf = t.list.slice(); // upgrade older saved steps
          $$('.pq-ribbon [data-op]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.op; if (!F.tf.includes(k)) F.tf.push(k); if (k === 'noday') logWrong('flow:noday', k); keep(); }));
          $$('.steps [data-del]').forEach(b => b.addEventListener('click', () => { F.tf.splice(+b.dataset.del, 1); keep(); }));
          $('#fl-apply')?.addEventListener('click', () => { F.stage = 3; keep(); });
          $$('.model [data-tb]').forEach(b => b.addEventListener('click', () => {
            F.pick = F.pick || {}; F.pick[b.dataset.tb] = b.dataset.c; F.relMsg = '';
            if (F.pick.Sales && F.pick.Products) {
              if (F.pick.Sales === 'ProductID' && F.pick.Products === 'ProductID') F.rel = true;
              else { F.relMsg = `Sales[${F.pick.Sales}] and Products[${F.pick.Products}] don't hold the same values, so they can't be matched. Find the column the two tables share.`; logWrong('flow:rel', F.pick.Sales + '-' + F.pick.Products); }
              F.pick = {};
            }
            keep();
          }));
          $('#fl-unrel')?.addEventListener('click', () => { F.rel = false; keep(); });
          ['type', 'axis', 'val', 'filt'].forEach(k => $('#fl-' + k)?.addEventListener('change', e => { F.vis[k] = e.target.value; keep(); }));
          $$('#fl-ans [data-c]').forEach(b => b.addEventListener('click', () => { F.ans = b.dataset.c; if (F.ans === 'Chennai') markDone(i); else logWrong('flow:ans', F.ans); keep(); }));
          bindPoll(s.poll);
        } };
    },
    brief(s, i) {
      const prev = s.preview === 'raw' ? tableHTML(PQ_RAW, 10) :
        `<div class="scroll"><table class="stack"><thead><tr><th>Day</th><th>City</th><th>Category</th><th>Amount (₹)</th><th>Qty</th></tr></thead><tbody>${BAKERY.filter(r => r.Day === 'Mon').map(r => `<tr><td>${r.Day}</td><td>${r.City}</td><td>${r.Category}</td><td>${r.Amount}</td><td>${r.Qty}</td></tr>`).join('')}</tbody></table></div><p class="small">Monday rows shown. 27 rows in all, Monday to Wednesday.</p>`;
      return { html: `<div class="brief"><h3>Message from ${esc(s.from)}</h3><p>"${esc(s.message)}"</p></div>
        <div class="two"><div><h2>The data</h2>${prev}<p class="small">Download the same files from the platform to use in Power BI Desktop. Sample data made up for this workshop.</p></div>
        <div>${pollBox(s.poll, 'Your gut call')}<div class="box"><h3>How this session works</h3><ol><li>Learn one idea and try it right here.</li><li>Prove it: build it in Power BI Desktop and enter a number from your report.</li><li>Fix something that's broken.</li><li>Make a decision and back it up.</li></ol></div></div></div>`,
        bind() { bindPoll(s.poll, () => markDone(i)); } };
    },
    profile(s, i) {
      const T = PQ_RAW, n = T.rows.length;
      const stats = T.headers.map((h, k) => { const vals = T.rows.map(r => r[k]); return { h, empty: vals.filter(isBlank).length, distinct: new Set(vals).size }; });
      return { html: `<div class="two"><div><h2>Column quality</h2><div class="scroll"><table><thead><tr><th>Column</th><th>Empty</th><th>Distinct values</th></tr></thead><tbody>${stats.map(x => `<tr><td>${x.h}</td><td>${Math.round(x.empty / n * 100)}%</td><td>${x.distinct}</td></tr>`).join('')}</tbody></table></div>
        <p>Things to look for: a title row on top, headers that are still data, blank rows, extra spaces, mixed capitals, a typo in a city, money stored as text, and repeated rows.</p>
        ${pollBox(s.poll)}${checkHTML(s, i)}</div><div><h2>Raw export</h2>${tableHTML(T, 24)}</div></div>`,
        bind() { bindPoll(s.poll); bindCheck(s, i); } };
    },
    pq(s, i) {
      const list = P.pq[i] ||= (s.preset ? s.preset.slice() : []);
      return { html: `<div class="two"><div>
          ${s.fix ? '' : `<h2>Available steps</h2><div class="pqadd">${Object.entries(PQ_STEPS).map(([k, v]) => `<button data-k="${k}" ${list.includes(k) ? 'disabled' : ''}>+ ${esc(v.label)}</button>`).join('')}</div>`}
          <h2>Applied steps</h2><ol class="applied" id="pq-list"></ol>
          <div class="row"><button class="btn ghost" id="pq-reset">Reset</button>${s.fix ? '<button class="btn ghost" id="pq-hint">Show a hint</button>' : ''}</div>
          ${s.fix ? `<p class="small" id="pq-hintT" hidden>${esc(s.hint)}</p>` : ''}
          <div class="box"><h3>Checks</h3><ul class="checks" id="pq-checks"></ul></div>
          ${s.poll ? pollBox(s.poll) : ''}${s.check ? checkHTML(s, i) : ''}
        </div><div><h2>Preview</h2><div id="pq-prob"></div><div id="pq-prev"></div></div></div>`,
        bind() {
          const paint = () => {
            const { t, problems } = applyPQ(list), ch = pqChecks(t), all = ch.every(c => c[1]);
            $('#pq-list').innerHTML = list.map((k, j) => `<li class="${problems.some(p => p.si === j) ? 'bad' : ''}"><span>${esc(PQ_STEPS[k].label)}</span><span class="mv"><button data-a="up" data-j="${j}" aria-label="Move up" ${j === 0 ? 'disabled' : ''}>↑</button><button data-a="dn" data-j="${j}" aria-label="Move down" ${j === list.length - 1 ? 'disabled' : ''}>↓</button>${s.fix ? '' : `<button data-a="x" data-j="${j}" aria-label="Remove step">×</button>`}</span></li>`).join('') || '<li class="small">No steps yet. Add one from the list.</li>';
            $('#pq-prob').innerHTML = problems.map(p => `<p class="warn">Step ${p.si + 1}: ${esc(p.msg)}</p>`).join('');
            $('#pq-prev').innerHTML = tableHTML(t, 14);
            $('#pq-checks').innerHTML = ch.map(([l, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(l)}</li>`).join('');
            $$('#pq-list button').forEach(b => b.addEventListener('click', () => {
              const j = +b.dataset.j;
              if (b.dataset.a === 'x') list.splice(j, 1);
              else { const k = b.dataset.a === 'up' ? j - 1 : j + 1; [list[j], list[k]] = [list[k], list[j]]; }
              P.pq[i] = list; save(); paint(); syncAdd();
            }));
            if (all && (s.fix || !s.check || P.checks[i]?.ok)) markDone(i);
            P.pqOk = P.pqOk || {}; if (all) { P.pqOk[i] = 1; }
          };
          const syncAdd = () => $$('.pqadd button').forEach(b => b.disabled = list.includes(b.dataset.k));
          $$('.pqadd button').forEach(b => b.addEventListener('click', () => { list.push(b.dataset.k); P.pq[i] = list; save(); syncAdd(); paint(); }));
          $('#pq-reset').addEventListener('click', () => { list.splice(0, list.length, ...(s.preset || [])); P.pq[i] = list; save(); syncAdd(); paint(); });
          $('#pq-hint')?.addEventListener('click', () => { $('#pq-hintT').hidden = false; P.fix[i] = { ...(P.fix[i] || {}), hint: 1 }; save(); });
          if (s.poll) bindPoll(s.poll);
          if (s.check) bindCheck(s, i, () => { if (P.pqOk?.[i]) markDone(i); else { const fb = $('#ck-fb'); fb.textContent = 'Correct. Now get every check on this page green to finish the step.'; } });
          paint();
        } };
    },
    learn(s, i) {
      return { html: `<div class="two"><div><pre>${esc(s.code)}</pre>${s.poll ? pollBox(s.poll) : ''}${checkHTML(s, i)}</div>${playHTML('pl', s.play)}</div>`,
        bind() { if (s.poll) bindPoll(s.poll); bindCheck(s, i); bindPlay('pl'); } };
    },
    fix(s, i) {
      const f = P.fix[i] ||= {};
      return { html: `<div class="two"><div><div class="box"><h3>What it should show</h3><p>Cake growth, Monday to Wednesday, by city:</p>
        <table><thead><tr><th>City</th><th>Expected</th><th>Yours</th></tr></thead><tbody>${CITIES.map(c => `<tr><td>${c}</td><td>${fmt(s.target[c])}</td><td id="fx-${c}">…</td></tr>`).join('')}</tbody></table>
        <p class="fb" id="fxfb" role="status"></p><button class="btn ghost" id="fxHint">Show a hint</button><p id="fxHintT" class="small" ${f.hint ? '' : 'hidden'}>${esc(s.hint)}</p></div>${s.poll ? pollBox(s.poll) : ''}</div>
        ${playHTML('fx', f.code || s.broken, '<button class="btn ghost" id="fx-reset">Reset</button>')}</div>`,
        bind() {
          let first = true;
          const test = r => {
            if (!r) return; f.code = $('#fx-code').value;
            let ok = true;
            if ($('#fx-by').value === 'City') r.keys.forEach((k, j) => { const c = $('#fx-' + k); if (c) { c.textContent = fmt(r.vals[j]); const g = r.vals[j] === s.target[k]; c.className = g ? 'okc' : 'badc'; ok = ok && g; } });
            else return;
            const fb = $('#fxfb');
            if (ok) { f.ok = 1; markDone(i); } else if (!first) f.tries = (f.tries || 0) + 1;
            fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.textContent = ok ? 'Fixed. Step complete.' : 'Not yet. Compare your numbers with the expected ones.';
            first = false; save();
          };
          const p = bindPlay('fx', test);
          $('#fx-reset').addEventListener('click', () => { p.code.value = s.broken; p.run(); });
          $('#fxHint').addEventListener('click', () => { $('#fxHintT').hidden = false; f.hint = 1; save(); });
          if (s.poll) bindPoll(s.poll);
        } };
    },
    chart(s, i) {
      return { html: `<div class="two"><div>${s.items.map((it, k) => { const v = P.chart[k];
          return `<div class="box" id="ch-${k}"><h3>Question ${k + 1}</h3><p>${esc(it.q)}</p><div class="opts">${it.opts.map((x, j) => `<button data-k="${k}" data-j="${j}" class="${v == null ? '' : j === it.ans ? 'right' : v === j ? 'wrong' : ''}">${esc(x)}</button>`).join('')}</div>
          ${v != null ? `<p class="fb ${v === it.ans ? 'ok' : 'no'}">${v === it.ans ? 'Right. ' : 'Better: ' + esc(it.opts[it.ans]) + '. '}${esc(it.why)}</p><div class="chartbox">${drawChart(it.draw)}</div>` : ''}</div>`; }).join('')}</div>
        <div>${pollBox(s.poll)}</div></div>`,
        bind() {
          $$('[data-k][data-j]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, j = +b.dataset.j; P.chart[k] = j; if (j !== s.items[k].ans) logWrong('chart:' + k, s.items[k].opts[j]);
            if (s.items.every((x, n) => P.chart[n] != null)) markDone(i); save(); render();
          }));
          bindPoll(s.poll);
        } };
    },
    titles(s, i) {
      return { html: `<div class="two"><div>${s.items.map((it, k) => { const v = P.titles[k];
          return `<div class="box"><h3>${esc(it.chart)}</h3><p class="small">Pick the better title.</p><div class="opts col">${it.opts.map((x, j) => `<button data-k="${k}" data-j="${j}" class="${v == null ? '' : j === it.ans ? 'right' : v === j ? 'wrong' : ''}">${esc(x)}</button>`).join('')}</div>${v != null ? `<p class="fb ${v === it.ans ? 'ok' : 'no'}">${v === it.ans ? 'Right: it tells the reader what to notice.' : 'The other one states the finding, so the reader gets the point at a glance.'}</p>` : ''}</div>`; }).join('')}</div>
        <div>${s.poll ? pollBox(s.poll) : ''}<div class="box"><h3>Try it in Desktop</h3><p>${esc(s.desktop || 'Rename every visual on your Day 2 page with an action title. Keep each under ten words and include a number.')}</p></div></div></div>`,
        bind() {
          $$('[data-k][data-j]').forEach(b => b.addEventListener('click', () => {
            const k = +b.dataset.k, j = +b.dataset.j; P.titles[k] = j; if (j !== s.items[k].ans) logWrong('title:' + k, s.items[k].opts[j]);
            if (s.items.every((x, n) => P.titles[n] != null)) markDone(i); save(); render();
          }));
          bindPoll(s.poll);
        } };
    },
    whatif(s, i) {
      const pc = P.whatif || 0;
      return { html: `<div class="two"><div><pre>${esc(s.code)}</pre>${pollBox(s.poll)}${checkHTML(s, i)}</div>
        <div class="play"><h3>Price change</h3><div class="row"><input type="range" id="wi" min="-10" max="15" step="1" value="${pc}" aria-label="Price change percent"><b id="wiv"></b></div><div id="wio"></div></div></div>`,
        bind() {
          const paint = () => {
            const p = +$('#wi').value / 100; $('#wiv').textContent = (p >= 0 ? '+' : '') + Math.round(p * 100) + '%';
            const rows = CITIES.map(c => { const base = CAKES[c].reduce((a, b) => a + b, 0); return [c, base, base * (1 + p) * (1 - 0.4 * p)]; });
            $('#wio').innerHTML = `<table><thead><tr><th>City</th><th>Cake Sales</th><th>Projected</th><th>Change</th></tr></thead><tbody>${rows.map(([c, b, n]) => `<tr><td>${c}</td><td>${fmt(b)}</td><td><b>${fmt(Math.round(n * 10) / 10)}</b></td><td>${n >= b ? '+' : ''}${fmt(Math.round(n - b))}</td></tr>`).join('')}</tbody></table><p class="small">Volume drops 0.4% for each 1% price rise, as assumed above.</p>`;
          };
          $('#wi').addEventListener('input', paint); $('#wi').addEventListener('change', () => { P.whatif = +$('#wi').value; save(); });
          paint(); bindPoll(s.poll); bindCheck(s, i);
        } };
    },
    decide(s, i) {
      const n = P.note || {};
      return { html: `<div class="two"><div><div class="box em"><h3>Your decision</h3>
        <label for="dn-c"><b>${esc(s.choiceLabel)}</b></label><div class="row"><select id="dn-c"><option value="">Choose…</option>${s.choices.map(c => `<option ${n.choice === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <p style="margin:14px 0 4px"><b>${esc(s.evidenceLabel)}</b></p><div class="opts" id="dn-ev">${s.evidence.map(e => `<button data-e="${esc(e)}" class="${(n.ev || []).includes(e) ? 'sel' : ''}">${esc(e)}</button>`).join('')}</div>
        <label for="dn-why"><b>${esc(s.whyLabel)}</b></label><textarea class="note" id="dn-why" maxlength="800">${esc(n.why || '')}</textarea>
        <label for="dn-risk"><b>${esc(s.riskLabel)}</b></label><textarea class="note short" id="dn-risk" maxlength="400">${esc(n.risk || '')}</textarea>
        ${s.link ? `<label for="dn-link"><b>Link to your published report or screenshot (optional)</b></label><input class="num wide" id="dn-link" type="url" placeholder="https://" value="${esc(n.link || '')}">` : ''}
        ${confHTML('dn-conf', n.conf)}
        <div class="row" style="margin-top:12px"><button class="btn em" id="dn-go">${P.note ? 'Update' : 'Submit'}</button></div><p class="fb ${P.note ? 'ok' : ''}" id="dn-fb" role="status">${P.note ? 'Submitted. It may be shown, without your name, in the live session.' : ''}</p></div></div>
        <div id="dn-side"></div></div>`,
        bind() {
          const ev = (n.ev || []).slice(); let conf = n.conf || 0;
          $$('#dn-ev button').forEach(b => b.addEventListener('click', () => { const e = b.dataset.e, k = ev.indexOf(e); k < 0 ? ev.push(e) : ev.splice(k, 1); b.classList.toggle('sel'); }));
          bindConf('dn-conf', v => conf = v);
          const side = async () => {
            if (!s.compareGut) { $('#dn-side').innerHTML = ''; return; }
            const g = session.id.startsWith('day2') ? P.votes[s.compareGut] : await o.otherVote(s.compareGut);
            const facts = CITIES.map(c => ({ c, cake: eng.measure('Cake Sales', { City: c }), share: eng.measure('Cake Sales', { City: c }) / eng.measure('Total Sales', { City: c }), grow: CAKES[c][2] - CAKES[c][0] }));
            const pick = P.note?.choice;
            $('#dn-side').innerHTML = `<div class="box"><h3>Your gut call vs the data</h3><p>${g != null ? `Before seeing the data you picked <b>${esc(CITIES[g])}</b>.` : 'You skipped the gut call on Day 2.'} ${pick ? `Your decision: <b>${esc(pick)}</b>. ${g != null ? (CITIES[g] === pick ? 'The data backed up your instinct.' : 'The data changed your mind, which is what it is for.') : ''}` : ''}</p>
              <div class="vs">${facts.map(f => `<div><span class="small">${f.c}</span><b>₹${fmt(f.cake)}</b><span class="small">cake sales · ${(f.share * 100).toFixed(1)}% of city · ${f.grow >= 0 ? '+' : ''}${f.grow} growth</span></div>`).join('')}</div></div>`;
          };
          $('#dn-go').addEventListener('click', () => {
            const choice = $('#dn-c').value, why = $('#dn-why').value.trim(), risk = $('#dn-risk').value.trim(), link = $('#dn-link')?.value.trim() || '', fb = $('#dn-fb');
            const miss = [!choice && s.choiceLabel.toLowerCase(), !ev.length && 'at least one item under "' + s.evidenceLabel + '"', why.length < 40 && 'a reason of a sentence or two', !conf && 'how sure you are'].filter(Boolean);
            if (link && !/^https:\/\//.test(link)) miss.push('a link that starts with https://');
            if (miss.length) { fb.className = 'fb no'; fb.textContent = 'Add ' + miss.join(', ') + '.'; return; }
            P.note = { choice, ev: ev.slice(), why, risk, link, conf, at: Date.now() }; markDone(i); save();
            fb.className = 'fb ok'; fb.textContent = 'Submitted. It may be shown, without your name, in the live session.'; $('#dn-go').textContent = 'Update'; side();
          });
          side();
        } };
    }
  };

  function render() {
    const s = steps[cur], r = R[s.kind](s, cur);
    $('#pl-step').innerHTML = `<p class="kicker">${esc(dayName(session))} · Step ${cur + 1} of ${steps.length}</p><h1>${esc(s.title)}</h1><p class="lead">${esc(s.lead)}</p>${r.html}
      <div class="nav"><button class="btn ghost" id="bk" ${cur === 0 ? 'disabled' : ''}>← Back</button><button class="btn em" id="nx">${cur === steps.length - 1 ? 'Back to home' : 'Next step →'}</button></div>`;
    r.bind();
    $('#bk').addEventListener('click', () => goto(cur - 1));
    $('#nx').addEventListener('click', () => cur === steps.length - 1 ? (location.hash = '#home') : goto(cur + 1));
  }
  paintRail(); render();
  return { goto, current: () => cur, progress: () => P, rerenderIfPoll(pollId) { const s = steps[cur]; if (s.poll && s.poll.id === pollId) render(); } };
}

export function progressSummary(session, p) {
  if (!p) return { n: 0, of: session.steps.length };
  return { n: Object.keys(p.done || {}).length, of: session.steps.length };
}
