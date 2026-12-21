import { store } from './store.js';
import { SESSIONS, sessionById, dayName, kindName, DAY_META } from './sessions.js';
import { mountPlayer, esc, progressSummary } from './player.js';
import { WORKSHOP_TITLE, SUPABASE_URL } from './config.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
// Label table cells so narrow screens can show rows as stacked cards.
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document, { childList: true, subtree: true });
const app = $('#app');
let me = null, unsubs = [], player = null;
const cleanup = () => { unsubs.forEach(f => { try { f(); } catch (e) {} }); unsubs = []; player = null; };
const isAdmin = () => me && me.role === 'admin';

function header() {
  $('#who').innerHTML = me ? `<span>${esc(me.name)}${isAdmin() ? ' · Admin' : ''}</span>${isAdmin() ? '<a href="#admin">Admin</a>' : ''}<a href="#home">Home</a><button id="out" class="link">Sign out</button>` : '';
  $('#out')?.addEventListener('click', async () => { await store.signOut(); me = null; location.hash = '#login'; route(); });
  $('#who').querySelectorAll('a').forEach(a => a.addEventListener('click', () => { if (a.getAttribute('href') === location.hash) { lastKey = ''; route(); } }));
  $('#demo').hidden = store.mode !== 'demo';
  if (store.mode === 'demo' && SUPABASE_URL) $('#demo').textContent = 'Couldn\'t reach the workshop server, so nothing will be saved for others to see. Check your connection and reload the page.';
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3500); }

/* ================= Auth ================= */
function authView(kind) {
  const up = kind === 'signup';
  app.innerHTML = `<div class="auth"><div class="authcard">
    <h1>${up ? 'Create your account' : 'Sign in'}</h1>
    <p class="lead">${esc(WORKSHOP_TITLE)}. ${up ? 'All three days of learning are free. Live sessions appear once your trainer adds you.' : 'Welcome back.'}</p>
    <form id="af" novalidate>
      ${up ? '<label for="a-name">Full name</label><input id="a-name" autocomplete="name" required>' : ''}
      <label for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" required>
      <label for="a-pw">Password</label><input id="a-pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="8" required>
      ${up ? '<p class="small">At least 8 characters.</p>' : ''}
      <button class="btn em full" type="submit">${up ? 'Create account' : 'Sign in'}</button>
      <p class="fb no" id="a-err" role="alert"></p>
    </form>
    <p>${up ? 'Already have an account? <a href="#login">Sign in</a>' : 'New here? <a href="#signup">Create an account</a>'}${up ? '' : ' · <button class="link" id="forgot">Forgot password?</button>'}</p>
    ${store.mode === 'demo' ? `<p class="small demo-note">Demo mode: accounts are kept in this browser only. The first account you create becomes the admin.</p>` : ''}
  </div></div>`;
  $('#af').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#a-err'), email = $('#a-email').value.trim(), pw = $('#a-pw').value, name = $('#a-name')?.value.trim();
    err.textContent = '';
    if (up && !name) return err.textContent = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email)) return err.textContent = 'Enter a valid email.';
    if (pw.length < 8) return err.textContent = 'The password needs at least 8 characters.';
    const btn = e.submitter || $('#af button'); btn.disabled = true;
    try {
      if (up) { const r = await store.signUp({ name, email, password: pw }); if (r.confirm) { app.innerHTML = `<div class="auth"><div class="authcard"><h1>Check your email</h1><p class="lead">We sent a confirmation link to ${esc(email)}. Open it, then sign in.</p><a class="btn em" href="#login">Go to sign in</a></div></div>`; return; } }
      else await store.signIn({ email, password: pw });
      me = store.me(); location.hash = isAdmin() ? '#admin' : '#home'; route();
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  });
  $('#forgot')?.addEventListener('click', async () => {
    const email = $('#a-email').value.trim(), err = $('#a-err');
    if (!email) return err.textContent = 'Type your email above first.';
    try { await store.resetPassword(email); err.className = 'fb ok'; err.textContent = 'If that account exists, a reset link is on its way.'; } catch (x) { err.textContent = x.message; }
  });
}

/* ================= Learner home ================= */
const when = iso => { if (!iso) return 'Time to be confirmed'; const d = new Date(iso); return isNaN(d) ? 'Time to be confirmed' : d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
async function homeView() {
  app.innerHTML = `<div class="wrap"><h1>Hi ${esc(me.name.split(' ')[0])}</h1><p class="lead">All three days of learning are open to you. Work through them at your own pace. Live sessions appear below when your trainer adds you.</p>
    <h2>Live sessions</h2><div id="lives"><p class="small">Loading…</p></div>
    <h2>Learning</h2><div id="cards"><p class="small">Loading…</p></div></div>`;
  const paintLearning = async () => {
    const all = await store.allProgress().catch(() => []);
    if (!$('#cards')) return;
    const mine = Object.fromEntries(all.filter(x => x.user_id === me.id).map(x => [x.session_id, x.data]));
    $('#cards').innerHTML = [1, 2, 3].map(d => {
      const list = SESSIONS.filter(s => s.day === d), mins = list.reduce((a, s) => a + (s.mins || 0), 0);
      const steps = list.reduce((a, s) => a + s.steps.length, 0), doneN = list.reduce((a, s) => a + progressSummary(s, mine[s.id]).n, 0);
      const firstOpen = list.find(s => progressSummary(s, mine[s.id]).n < s.steps.length);
      return `<section class="dayblock"><div class="dayhead"><div><span class="day">Day ${d}</span><h2>${esc(DAY_META[d].title)}</h2>
          <p class="small">${list.length - 2} modules, a project and a quiz · about ${Math.round(mins / 6) / 10} h of self-study · ${esc(DAY_META[d].live)}</p></div>
          <div class="dayprog"><div class="meter"><i style="width:${doneN / steps * 100}%"></i></div><span class="small">${doneN} of ${steps} steps done</span>${firstOpen ? `<a class="btn em" href="#m-${firstOpen.id}">${doneN ? 'Continue' : 'Start'}</a>` : '<span class="livebadge static">Complete</span>'}</div></div>
        <div class="mods">${list.map(s => { const p = progressSummary(s, mine[s.id]);
          return `<a class="mod ${p.n >= p.of ? 'done' : ''}" href="#m-${s.id}"><span class="badge ${s.kind}">${esc(kindName(s))}</span><span class="mt"><b>${esc(s.title)}</b><span class="small">${esc(s.summary)}</span></span>
            <span class="mm"><span class="small">${s.mins} min</span><span class="meter"><i style="width:${p.n / p.of * 100}%"></i></span><span class="small">${p.n >= p.of ? '✓ Done' : p.n ? `${p.n}/${p.of}` : ''}</span></span></a>`; }).join('')}</div></section>`;
    }).join('');
  };
  const paintLives = async () => {
    if (!$('#lives')) return;
    try {
      const lives = isAdmin() ? [] : await store.liveSessions();
      const states = await Promise.all(lives.map(l => store.getLive(l.id).catch(() => null)));
      if (!$('#lives')) return;
      if (isAdmin()) { $('#lives').innerHTML = '<p class="small">You run live sessions from <a href="#admin">Admin</a>.</p>'; return; }
      $('#lives').innerHTML = lives.length ? `<div class="lives">${lives.map((l, k) => { const s = sessionById(l.mission_id), on = states[k] && states[k].step != null;
        return `<div class="lrow ${on ? 'on' : ''}"><div><b>${esc(l.title)}</b><span class="small">${esc(when(l.starts_at))} · ${dayName(s)}: ${esc(s ? s.title : '')}</span></div>${on ? '<span class="livebadge static">Live now</span>' : ''}<a class="btn ${on ? 'em' : 'ghost'}" href="#m-${esc(l.mission_id)}">${on ? 'Join' : 'Open'}</a></div>`; }).join('')}</div>`
        : '<div class="empty small-empty"><p>No live sessions yet. When your trainer adds you to one, it shows up here by itself.</p></div>';
    } catch (e) { $('#lives').innerHTML = `<p class="fb no">Couldn't load live sessions: ${esc(e.message)}</p>`; }
  };
  await Promise.all([paintLearning(), paintLives()]);
  if (!isAdmin()) {
    unsubs.push(store.subscribeMyAssignments(() => { if (store.me()) paintLives(); }));
    (await store.liveSessions().catch(() => [])).forEach(l => unsubs.push(store.subscribeLive(l.id, () => paintLives())));
  }
}

/* ================= Mission player (open to everyone) ================= */
async function missionView(ref) {
  const [id, jump] = ref.split('~');
  const s = sessionById(id);
  if (!s) { location.hash = '#home'; return; }
  app.innerHTML = `<div id="livebar" class="livebar"></div><div class="wrap" id="ph"></div>`;
  let saveT = null, pending = null;
  const flush = async () => { const d = pending; pending = null; if (!d) return; try { await store.saveProgress(id, d); } catch (e) { toast('Couldn\'t save your progress. Check your connection.'); } };
  const progress = await store.getProgress(id).catch(() => null);
  // Live sessions this learner was added to that use this mission.
  const lives = isAdmin() ? [] : (await store.liveSessions().catch(() => [])).filter(l => l.mission_id === id);
  const states = {};
  await Promise.all(lives.map(async l => { states[l.id] = await store.getLive(l.id).catch(() => null); }));
  const active = () => { const l = lives.find(x => states[x.id] && states[x.id].step != null); return l ? { l, st: states[l.id] } : null; };
  player = mountPlayer($('#ph'), s, {
    progress,
    save: d => { pending = d; clearTimeout(saveT); saveT = setTimeout(flush, 700); },
    vote: (pid, j) => { const a = active(); if (a) store.vote(a.l.id, pid, j).catch(() => {}); },
    otherVote: async pid => { for (const x of SESSIONS.filter(x => x.kind === 'project')) { const p = await store.getProgress(x.id).catch(() => null); if (p && p.votes && p.votes[pid] != null) return p.votes[pid]; } return null; },
    onStep: () => paintLive()
  });
  if (jump != null && !isNaN(+jump)) player.goto(+jump);
  addEventListener('pagehide', () => pending && flush(), { once: true });
  function paintLive() {
    const bar = $('#livebar'); if (!bar || !player) return;
    const a = active();
    if (!a) { bar.classList.remove('on'); return; }
    const live = a.st, st = s.steps[live.step], poll = live.poll && st && st.poll && st.poll.id === live.poll ? st.poll : null;
    const voted = poll && player.progress().votes[poll.id] != null, here = player.current() === live.step;
    bar.classList.add('on');
    bar.innerHTML = poll && !voted ? `<b>Live poll · ${esc(a.l.title)}: ${esc(poll.q)}</b>${here ? '<span>Answer it below.</span>' : '<button class="btn" id="lj">Answer the poll</button>'}`
      : `<b>Live now · ${esc(a.l.title)}: your trainer is on step ${live.step + 1}, ${esc(st ? st.t : '')}.</b>${here ? '<span>You are here.</span>' : '<button class="btn" id="lj">Go to the live step</button>'}`;
    $('#lj')?.addEventListener('click', () => player.goto(live.step));
  }
  paintLive();
  lives.forEach(l => unsubs.push(store.subscribeLive(l.id, st => { const old = states[l.id]; states[l.id] = st; paintLive(); if (st && st.poll && (!old || old.reveal !== st.reveal || old.poll !== st.poll)) player.rerenderIfPoll(st.poll); })));
}

/* ================= Admin ================= */
async function adminView() {
  if (!isAdmin()) { location.hash = '#home'; return; }
  app.innerHTML = `<div class="wrap"><h1>Admin</h1><p class="lead">Learning is open to everyone. Here you create live sessions, add learners to them, and present. A learner sees a live session the moment you add them.</p>
    <h2>New live session</h2>
    <form class="newlive" id="nl" novalidate>
      <div><label for="nl-t">Title</label><input id="nl-t" placeholder="e.g. Batch A, Day 1 live" maxlength="80"></div>
      <div><label for="nl-m">Module</label><select id="nl-m">${[1, 2, 3].map(d => `<optgroup label="Day ${d}: ${esc(DAY_META[d].title)}">${SESSIONS.filter(s => s.day === d).map(s => `<option value="${s.id}">${esc(kindName(s))}: ${esc(s.title)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div><label for="nl-w">Date and time</label><input id="nl-w" type="datetime-local"></div>
      <div><button class="btn em" type="submit">Create</button></div>
    </form><p class="fb no" id="nl-err" role="alert"></p>
    <h2>Live sessions</h2><div class="cards" id="ad-s"></div>
    <div class="row between"><h2>Learners</h2>${store.mode === 'demo' ? '<button class="btn ghost" id="ad-sample">Add 3 sample learners</button>' : ''}</div>
    <div id="ad-l"><p class="small">Loading…</p></div>
    <h2>Learning content</h2>${[1, 2, 3].map(d => `<p><b>Day ${d}:</b> ${SESSIONS.filter(s => s.day === d).map(s => `<a href="#m-${s.id}">${esc(kindName(s))}</a>`).join(' · ')}</p>`).join('')}</div>`;
  const paint = async () => {
    if (!$('#ad-l')) return;
    let people = [], asg = [], prog = [], lives = [];
    try { [people, asg, prog, lives] = await Promise.all([store.people(), store.assignments(), store.allProgress(), store.liveSessions()]); }
    catch (e) { $('#ad-l').innerHTML = `<p class="fb no">Couldn't load: ${esc(e.message)}</p>`; return; }
    if (!$('#ad-l')) return;
    const has = (u, s) => asg.some(a => a.user_id === u && a.session_id === s);
    const learners = people.filter(p => p.role !== 'admin');
    $('#ad-s').innerHTML = lives.length ? lives.map(l => { const s = sessionById(l.mission_id), n = learners.filter(x => has(x.id, l.id)).length;
      return `<div class="scard"><span class="day">${dayName(s)} · ${esc(when(l.starts_at))}</span><h2>${esc(l.title)}</h2><p>${esc(s ? s.title : '')}</p><p class="small">${n} of ${learners.length} learners added</p>
        <div class="row"><a class="btn em" href="#present-${esc(l.id)}">Present</a><button class="btn ghost" data-all="${esc(l.id)}" ${learners.length && n < learners.length ? '' : 'disabled'}>Add everyone</button><button class="btn ghost" data-del="${esc(l.id)}">Delete</button></div></div>`; }).join('')
      : '<div class="empty small-empty"><p>No live sessions yet. Create one above.</p></div>';
    const prg = (u, sid, of) => { const pr = prog.find(x => x.user_id === u && x.session_id === sid); return pr ? Object.keys(pr.data?.done || {}).length : 0; };
    $('#ad-l').innerHTML = people.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Name</th><th>Role</th><th>Learning progress</th>${lives.map(l => `<th>${esc(l.title)}</th>`).join('')}</tr></thead><tbody>
      ${people.map(p => `<tr><td>${esc(p.name)}${p.id === me.id ? ' (you)' : ''}<br><span class="small">${esc(p.email)}</span></td>
        <td><select data-role="${esc(p.id)}" aria-label="Role for ${esc(p.name)}" ${p.id === me.id ? 'disabled' : ''}><option value="learner" ${p.role !== 'admin' ? 'selected' : ''}>Learner</option><option value="admin" ${p.role === 'admin' ? 'selected' : ''}>Admin</option></select></td>
        <td class="small">${[1, 2, 3].map(d => { const l = SESSIONS.filter(s => s.day === d); return `Day ${d}: ${l.reduce((a, s) => a + prg(p.id, s.id), 0)}/${l.reduce((a, s) => a + s.steps.length, 0)}`; }).join(' · ')}</td>
        ${lives.map(l => p.role === 'admin' ? '<td class="small">Presenter</td>' : `<td><label class="tick"><input type="checkbox" data-u="${esc(p.id)}" data-s="${esc(l.id)}" ${has(p.id, l.id) ? 'checked' : ''}> ${has(p.id, l.id) ? 'Added' : 'Add'}</label></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>` : '<div class="empty"><p>No one has signed up yet. Share this page\'s link so learners can create an account.</p></div>';
    $$('[data-u]').forEach(c => c.addEventListener('change', async () => { c.disabled = true; try { await store.setAssigned(c.dataset.u, c.dataset.s, c.checked); toast(c.checked ? 'Added. The learner sees this live session now.' : 'Removed from the live session.'); } catch (e) { toast(e.message); } paint(); }));
    $$('[data-role]').forEach(c => c.addEventListener('change', async () => { try { await store.setRole(c.dataset.role, c.value); toast('Role updated.'); } catch (e) { toast(e.message); } paint(); }));
    $$('[data-all]').forEach(b => b.addEventListener('click', async () => { b.disabled = true; for (const l of learners) if (!has(l.id, b.dataset.all)) await store.setAssigned(l.id, b.dataset.all, true).catch(() => {}); toast('Everyone added.'); paint(); }));
    $$('[data-del]').forEach(b => b.addEventListener('click', async () => {
      if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Click again to delete'; return; }
      try { await store.deleteLiveSession(b.dataset.del); toast('Live session deleted. Learners\' learning progress is kept.'); } catch (e) { toast(e.message); } paint();
    }));
  };
  $('#nl').addEventListener('submit', async e => {
    e.preventDefault(); const t = $('#nl-t').value.trim(), m = $('#nl-m').value, wv = $('#nl-w').value, err = $('#nl-err'); err.textContent = '';
    if (!t) { err.textContent = 'Give the live session a title.'; return; }
    try { await store.createLiveSession({ title: t, mission_id: m, starts_at: wv ? new Date(wv).toISOString() : null }); $('#nl-t').value = ''; $('#nl-w').value = ''; toast('Live session created. Now add learners below.'); paint(); }
    catch (x) { err.textContent = x.message; }
  });
  $('#ad-sample')?.addEventListener('click', async () => { await store.addSampleLearners(); paint(); });
  await paint();
}

/* ================= Presenter ================= */
async function presentView(liveId) {
  if (!isAdmin()) { location.hash = '#home'; return; }
  const ls = (await store.liveSessions().catch(() => [])).find(l => l.id === liveId);
  const s = ls && sessionById(ls.mission_id); if (!s) { location.hash = '#admin'; return; }
  const id = liveId;
  let live = await store.getLive(id).catch(() => null) || { step: 0, poll: null, reveal: false };
  if (live.step == null) live = { step: 0, poll: null, reveal: false };
  await store.setLive(id, live).catch(e => toast('Couldn\'t start the live session: ' + e.message));
  app.innerHTML = `<div class="stage"><div class="row between"><a class="link light" href="#admin">← Admin</a><span class="small light">${esc(ls.title)} · ${dayName(s)}: ${esc(s.title)}</span></div><div class="ctl" id="pr-steps"></div><div id="pr-body"></div></div>`;
  const set = async patch => { live = Object.assign({}, live, patch); paint(); try { await store.setLive(id, live); } catch (e) { toast('Learners didn\'t get that update: ' + e.message); } };
  async function paint() {
    if (!$('#pr-steps')) return;
    const st = s.steps[live.step ?? 0];
    $('#pr-steps').innerHTML = s.steps.map((x, i) => `<button data-i="${i}" class="${i === live.step ? 'on' : ''}">${i + 1}. ${esc(x.t)}</button>`).join('') + '<button id="pr-end">End live session</button>';
    $$('#pr-steps [data-i]').forEach(b => b.addEventListener('click', () => set({ step: +b.dataset.i, poll: null, reveal: false })));
    $('#pr-end').addEventListener('click', async () => { await set({ step: null, poll: null, reveal: false }); location.hash = '#admin'; });
    let html = `<h1>${esc(st.title)}</h1><p class="lead">${esc(st.lead)}</p>`;
    if (st.message) html += `<blockquote>"${esc(st.message)}"<cite>${esc(st.from)}</cite></blockquote>`;
    if (st.code) html += `<pre class="big">${esc(st.code)}</pre>`;
    if (st.blocks) html += `<ul class="points">${st.blocks.filter(b => b.h).map(b => `<li>${esc(b.h)}</li>`).join('')}</ul>${st.blocks.filter(b => b.q).map(b => `<p class="lead">Ask the room: ${esc(b.q.q.replace(/[*`]/g, ''))}</p>`).slice(0, 2).join('')}`;
    if (st.todo) html += `<ol class="points">${st.todo.map(x => `<li>${esc(x.replace(/[*`]/g, ''))}</li>`).join('')}</ol>`;
    if (st.kind === 'quiz') html += `<p class="lead">Learners take this quiz on their own: ${st.qs.length} questions, pass mark ${st.pass || Math.ceil(st.qs.length * 0.7)}.</p>`;
    if (st.kind === 'sort' && !st.points) html += `<ul class="points">${st.items.map(x => `<li>${esc(x.q)}</li>`).join('')}</ul>`;
    if (st.ladder) html += `<div class="ladder">${st.ladder.map((x, k) => `<div class="rung r${k}"><span class="small">${k + 1}. ${esc(x.k)}</span><b>${esc(x.v)}</b></div>`).join('')}</div>`;
    else if (st.points) html += `<ul class="points">${st.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const tryIt = `#m-${s.id}~${live.step ?? 0}`;
    if (st.kind === 'flow') html += `<p><a class="btn em big" href="${tryIt}" target="_blank" rel="noopener">Open the playground ↗</a></p><p class="lead">It opens in a new tab. Drive it on the shared screen while learners follow on theirs, then come back here for the poll.</p>`;
    else html += `<p><a class="link light" href="${tryIt}" target="_blank" rel="noopener">Open this step as learners see it ↗</a></p>`;
    if (st.broken) html += `<pre class="big">${esc(st.broken)}</pre><p class="lead">Ask the room: what is this measure really adding up?</p>`;
    if (st.kind === 'pq' && st.fix) html += `<p class="lead">Ask the room: which step breaks Amount, and why?</p>`;
    if (st.poll) {
      const on = live.poll === st.poll.id, votes = await store.tally(id, st.poll.id).catch(() => []), c = st.poll.opts.map((x, j) => votes.filter(v => v === j).length), tot = votes.length;
      html += `<h2 class="pq-q">${esc(st.poll.q)}</h2><div class="ctl">${on ? '' : '<button id="pr-open" class="on">Open poll for learners</button>'}${on && !live.reveal && st.poll.ans != null ? '<button id="pr-rev" class="on">Reveal answer</button>' : ''}${on ? '<button id="pr-close">Close poll</button>' : ''}</div>
        <div class="bars">${st.poll.opts.map((x, j) => `<div class="bar ${live.reveal && on && j === st.poll.ans ? 'ans' : ''}"><span>${esc(x)}</span><div><i style="width:${tot ? c[j] / tot * 100 : 0}%"></i></div><b>${c[j]}</b></div>`).join('')}</div>
        <p class="small light">${tot} answer${tot === 1 ? '' : 's'} so far${live.reveal && on && st.poll.why ? '. ' + esc(st.poll.why) : ''}</p>`;
    }
    if (st.kind === 'decide') {
      const [prog, asg] = await Promise.all([store.allProgress().catch(() => []), store.assignments().catch(() => [])]);
      const inRoom = new Set(asg.filter(a => a.session_id === id).map(a => a.user_id));
      const notes = prog.filter(p => p.session_id === s.id && inRoom.has(p.user_id) && p.data?.note).map(p => p.data.note);
      const cc = st.choices.map(c => notes.filter(n => n.choice === c).length);
      html += `<h2 class="pq-q">${esc(st.choiceLabel)}</h2><div class="bars">${st.choices.map((c, j) => `<div class="bar"><span>${esc(c)}</span><div><i style="width:${notes.length ? cc[j] / notes.length * 100 : 0}%"></i></div><b>${cc[j]}</b></div>`).join('')}</div>
        <h2 class="pq-q">Notes from the room (names hidden)</h2><div class="notes">${notes.slice(0, 12).map(n => `<div><b>${esc(n.choice)}</b><p>${esc(n.why)}</p><span class="small light">${esc(n.risk || '')}</span></div>`).join('') || '<p class="small light">No notes submitted yet.</p>'}</div>`;
    }
    if (!$('#pr-body')) return;
    $('#pr-body').innerHTML = html;
    $('#pr-open')?.addEventListener('click', () => set({ poll: st.poll.id, reveal: false }));
    $('#pr-rev')?.addEventListener('click', () => set({ reveal: true }));
    $('#pr-close')?.addEventListener('click', () => set({ poll: null, reveal: false }));
  }
  await paint();
  unsubs.push(store.subscribeVotes(id, () => paint()));
}

/* ================= Router ================= */
let lastKey = '';
async function route() {
  me = store.me();
  const key = (me ? me.id + ':' + me.role : '') + '|' + location.hash;
  if (key === lastKey) return; // already showing this view; don't wipe what someone is typing
  lastKey = key;
  cleanup();
  header();
  const h = location.hash.replace(/^#/, '');
  if (!me) { authView(h === 'signup' ? 'signup' : 'login'); return; }
  if (h.startsWith('m-')) return missionView(h.slice(2));
  if (h.startsWith('s-')) { location.hash = '#m-' + h.slice(2); return; }
  if (h.startsWith('present-')) return presentView(h.slice(8));
  if (h === 'admin') return adminView();
  if (h === 'home' || !isAdmin()) return homeView();
  location.hash = '#admin';
}
addEventListener('hashchange', route);

(async () => {
  try { me = await store.start(); } catch (e) { me = null; }
  store.onAuth(p => { const was = me?.id; me = p; if (was !== p?.id) route(); });
  route();
})();
