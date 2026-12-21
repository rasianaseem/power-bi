// Data layer. Uses Supabase when js/config.js has a URL and key,
// otherwise a demo mode that keeps everything in this browser.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// The Supabase library loads only when the site is configured to use it.
let supabaseLib = null;
if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  try { supabaseLib = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm'); }
  catch (e) { console.error('Could not load Supabase', e); }
}
const hasSupabase = !!supabaseLib;

/* ======================= Supabase ======================= */
function supabaseStore() {
  const sb = supabaseLib.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let profile = null;
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

  async function loadProfile() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { profile = null; return null; }
    const rows = must(await sb.from('profiles').select('id,email,full_name,role').eq('id', user.id).limit(1));
    const p = rows[0] || { id: user.id, email: user.email, full_name: user.user_metadata?.full_name || '', role: 'learner' };
    profile = { id: p.id, email: p.email, name: p.full_name || p.email, role: p.role };
    return profile;
  }

  return {
    mode: 'supabase',
    async start() { return loadProfile(); },
    onAuth(cb) { sb.auth.onAuthStateChange(async (ev) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') cb(await loadProfile()); }); },
    me: () => profile,
    async signUp({ name, email, password }) {
      const data = must(await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } }));
      if (!data.session) return { confirm: true };
      await loadProfile(); return { confirm: false };
    },
    async signIn({ email, password }) { must(await sb.auth.signInWithPassword({ email, password })); return loadProfile(); },
    async signOut() { await sb.auth.signOut(); profile = null; },
    async resetPassword(email) { must(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },

    // Live sessions: learners only see the ones they were added to (enforced by the database rules).
    async liveSessions() { return must(await sb.from('live_sessions').select('id,title,mission_id,starts_at').order('starts_at')); },
    async createLiveSession(ls) { return must(await sb.from('live_sessions').insert({ title: ls.title, mission_id: ls.mission_id, starts_at: ls.starts_at || null }).select('id,title,mission_id,starts_at'))[0]; },
    async deleteLiveSession(id) { must(await sb.from('live_sessions').delete().eq('id', id)); },
    async mySessions() { return must(await sb.from('assignments').select('session_id').eq('user_id', profile.id)).map(r => r.session_id); },
    subscribeMyAssignments(cb) {
      const ch = sb.channel('assign-' + profile.id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments', filter: `user_id=eq.${profile.id}` }, cb).subscribe();
      return () => sb.removeChannel(ch);
    },
    async people() { return must(await sb.from('profiles').select('id,email,full_name,role').order('full_name')).map(p => ({ id: p.id, email: p.email, name: p.full_name || p.email, role: p.role })); },
    async assignments() { return must(await sb.from('assignments').select('user_id,session_id')); },
    async setAssigned(userId, sessionId, on) {
      if (on) must(await sb.from('assignments').upsert({ user_id: userId, session_id: sessionId }, { onConflict: 'user_id,session_id' }));
      else must(await sb.from('assignments').delete().eq('user_id', userId).eq('session_id', sessionId));
    },
    async setRole(userId, role) { must(await sb.from('profiles').update({ role }).eq('id', userId)); },

    async getProgress(sid) { const r = must(await sb.from('progress').select('data').eq('user_id', profile.id).eq('session_id', sid).limit(1)); return r[0]?.data || null; },
    async allProgress() { return must(await sb.from('progress').select('user_id,session_id,data')); },
    async saveProgress(sid, data) { must(await sb.from('progress').upsert({ user_id: profile.id, session_id: sid, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id,session_id' })); },

    async getLive(sid) { const r = must(await sb.from('live_state').select('step,poll,reveal').eq('session_id', sid).limit(1)); return r[0] || null; },
    async setLive(sid, st) { must(await sb.from('live_state').upsert({ session_id: sid, step: st.step, poll: st.poll, reveal: !!st.reveal, updated_at: new Date().toISOString() }, { onConflict: 'session_id' })); },
    subscribeLive(sid, cb) {
      const ch = sb.channel('live-' + sid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_state', filter: `session_id=eq.${sid}` }, p => cb(p.new && p.new.session_id ? p.new : null)).subscribe();
      return () => sb.removeChannel(ch);
    },
    async vote(sid, pollId, choice) { must(await sb.from('votes').upsert({ session_id: sid, poll_id: pollId, user_id: profile.id, choice }, { onConflict: 'session_id,poll_id,user_id' })); },
    async tally(sid, pollId) { return must(await sb.from('votes').select('choice').eq('session_id', sid).eq('poll_id', pollId)).map(r => r.choice); },
    subscribeVotes(sid, cb) {
      const ch = sb.channel('votes-' + sid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `session_id=eq.${sid}` }, cb).subscribe();
      return () => sb.removeChannel(ch);
    }
  };
}

/* ======================= Demo (this browser only) ======================= */
function demoStore() {
  const KEY = 'pbi-workshop-demo-v1';
  const subs = new Set();
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  let db = load() || { users: [], assign: [], progress: {}, live: {}, votes: {}, current: null };
  db.lives ||= [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} subs.forEach(f => f()); };
  addEventListener('storage', e => { if (e.key === KEY) { db = load() || db; subs.forEach(f => f()); } });
  const sub = f => { subs.add(f); return () => subs.delete(f); };
  const hash = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pbi:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'x' + s.length; } };
  const pub = u => u && ({ id: u.id, email: u.email, name: u.name, role: u.role });
  const me = () => pub(db.users.find(u => u.id === db.current));
  let authCb = () => {};

  return {
    mode: 'demo',
    async start() { return me(); },
    onAuth(cb) { authCb = cb; },
    me,
    async signUp({ name, email, password }) {
      email = email.trim().toLowerCase();
      if (db.users.some(u => u.email === email)) throw new Error('An account with this email already exists. Sign in instead.');
      const u = { id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), email, name: name.trim(), role: db.users.length ? 'learner' : 'admin', pw: await hash(password) };
      db.users.push(u); db.current = u.id; save(); authCb(me()); return { confirm: false };
    },
    async signIn({ email, password }) {
      const u = db.users.find(x => x.email === email.trim().toLowerCase());
      if (!u || u.pw !== await hash(password)) throw new Error('Email or password is wrong.');
      db.current = u.id; save(); authCb(me()); return me();
    },
    async signOut() { db.current = null; save(); authCb(null); },
    async resetPassword() { throw new Error('Password reset needs the live setup. In demo mode, create a new account.'); },

    async liveSessions() {
      const u = db.users.find(x => x.id === db.current); if (!u) return [];
      const mine = new Set(db.assign.filter(a => a.user_id === u.id).map(a => a.session_id));
      return db.lives.filter(l => u.role === 'admin' || mine.has(l.id)).sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)));
    },
    async createLiveSession(ls) { const l = { id: 'ls' + Date.now().toString(36), title: ls.title, mission_id: ls.mission_id, starts_at: ls.starts_at || null }; db.lives.push(l); save(); return l; },
    async deleteLiveSession(id) { db.lives = db.lives.filter(l => l.id !== id); db.assign = db.assign.filter(a => a.session_id !== id); delete db.live[id]; delete db.votes[id]; save(); },
    async mySessions() { return db.assign.filter(a => a.user_id === db.current).map(a => a.session_id); },
    subscribeMyAssignments(cb) { return sub(cb); },
    async people() { return db.users.map(pub); },
    async assignments() { return db.assign.slice(); },
    async setAssigned(userId, sessionId, on) {
      db.assign = db.assign.filter(a => !(a.user_id === userId && a.session_id === sessionId));
      if (on) db.assign.push({ user_id: userId, session_id: sessionId });
      save();
    },
    async setRole(userId, role) { const u = db.users.find(x => x.id === userId); if (u) { u.role = role; save(); } },
    async addSampleLearners() {
      ['Anu Thomas', 'Rahul Verma', 'Priya Nair'].forEach((n, i) => {
        const email = n.split(' ')[0].toLowerCase() + '@example.com';
        if (!db.users.some(u => u.email === email)) db.users.push({ id: 's' + i + Date.now().toString(36), email, name: n, role: 'learner', pw: '' , sample: true });
      });
      save();
    },

    async getProgress(sid) { return db.progress[db.current]?.[sid] || null; },
    async allProgress() { const out = []; for (const u in db.progress) for (const s in db.progress[u]) out.push({ user_id: u, session_id: s, data: db.progress[u][s] }); return out; },
    async saveProgress(sid, data) { (db.progress[db.current] ||= {})[sid] = data; save(); },

    async getLive(sid) { return db.live[sid] || null; },
    async setLive(sid, st) { db.live[sid] = { step: st.step, poll: st.poll, reveal: !!st.reveal }; save(); },
    subscribeLive(sid, cb) { return sub(() => cb(db.live[sid] || null)); },
    async vote(sid, pollId, choice) { ((db.votes[sid] ||= {})[pollId] ||= {})[db.current] = choice; save(); },
    async tally(sid, pollId) { return Object.values(db.votes[sid]?.[pollId] || {}); },
    subscribeVotes(sid, cb) { return sub(cb); }
  };
}

export const store = hasSupabase ? supabaseStore() : demoStore();
