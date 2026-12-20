// A small stand-in for Supabase (Auth + PostgREST + RLS), only for our tests.
// It answers like the real APIs that cloud.js calls.
const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8790);
const KEY = 'test-anon-key';
const CONFIRM = process.env.CONFIRM === '1';
const SITE = process.env.SITE || 'http://127.0.0.1:8767';

const users = new Map();      // id -> {id,email,password,meta,confirmed}
const tokens = new Map();     // access -> {uid, exp}
const refreshes = new Map();  // refresh -> uid
const tables = { projects: [], checks: [] };
const demoRequests = [];
const log = [];

const rid = () => crypto.randomBytes(16).toString('hex');
const now = () => Math.floor(Date.now() / 1000);

function send(res, status, body, extra) {
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'apikey, authorization, content-type, prefer',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  }, extra || {}));
  res.end(body === undefined ? '' : JSON.stringify(body));
}
const userJson = u => ({ id: u.id, email: u.email, user_metadata: u.meta, aud: 'authenticated', role: 'authenticated' });
function session(u) {
  const access = 'at_' + rid(), refresh = 'rt_' + rid();
  tokens.set(access, { uid: u.id, exp: now() + 3600 });
  refreshes.set(refresh, u.id);
  return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: now() + 3600, refresh_token: refresh, user: userJson(u) };
}
function authUser(req) {
  const h = req.headers.authorization || '';
  const t = tokens.get(h.replace(/^Bearer /, ''));
  if (!t || t.exp < now()) return null;
  return users.get(t.uid) || null;
}
const byEmail = email => [...users.values()].find(u => u.email === String(email).toLowerCase());

function readBody(req) {
  return new Promise(resolve => {
    let b = '';
    req.on('data', c => { b += c; });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { resolve({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;
  if (req.method === 'OPTIONS') return send(res, 204);

  // Test helpers (not part of Supabase)
  if (path === '/__test/state') return send(res, 200, { users: [...users.values()].map(u => ({ id: u.id, email: u.email, confirmed: u.confirmed })), projects: tables.projects, checks: tables.checks, demoRequests, log });
  if (path === '/__test/expire') { tokens.forEach(t => { t.exp = now() - 10; }); return send(res, 200, { ok: true }); }
  if (path === '/__test/link') {
    const u = byEmail(url.searchParams.get('email'));
    if (!u) return send(res, 404, {});
    u.confirmed = true;
    const s = session(u);
    const type = url.searchParams.get('type') || 'signup';
    const to = (url.searchParams.get('redirect') || SITE + '/account.html') + '#access_token=' + s.access_token + '&expires_at=' + s.expires_at + '&expires_in=3600&refresh_token=' + s.refresh_token + '&token_type=bearer&type=' + type;
    return send(res, 200, { url: to });
  }

  if (req.headers.apikey !== KEY) return send(res, 401, { message: 'Invalid API key' });
  const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};
  log.push(req.method + ' ' + path + url.search);

  // ---- Auth ----
  if (path === '/auth/v1/signup' && req.method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { code: 400, error_code: 'email_address_invalid', msg: 'Email address is invalid' });
    if (String(body.password || '').length < 6) return send(res, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
    if (byEmail(email)) return send(res, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
    const u = { id: crypto.randomUUID(), email: email, password: body.password, meta: body.data || {}, confirmed: !CONFIRM, redirect: url.searchParams.get('redirect_to') };
    users.set(u.id, u);
    if (CONFIRM) return send(res, 200, Object.assign(userJson(u), { confirmation_sent_at: new Date().toISOString() }));
    return send(res, 200, session(u));
  }
  if (path === '/auth/v1/token' && req.method === 'POST') {
    const grant = url.searchParams.get('grant_type');
    if (grant === 'password') {
      const u = byEmail(body.email);
      if (!u || u.password !== body.password) return send(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      if (!u.confirmed) return send(res, 400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
      return send(res, 200, session(u));
    }
    if (grant === 'refresh_token') {
      const uid = refreshes.get(body.refresh_token);
      if (!uid || !users.has(uid)) return send(res, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' });
      refreshes.delete(body.refresh_token);
      return send(res, 200, session(users.get(uid)));
    }
    return send(res, 400, { msg: 'bad grant' });
  }
  if (path === '/auth/v1/user') {
    const u = authUser(req);
    if (!u) return send(res, 401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' });
    if (req.method === 'PUT' && body.password) u.password = body.password;
    if (req.method === 'PUT' && body.data) u.meta = Object.assign({}, u.meta, body.data);
    return send(res, 200, userJson(u));
  }
  if (path === '/auth/v1/logout') return send(res, 204);
  if (path === '/auth/v1/recover') return send(res, 200, {});

  // ---- Demo requests: insert only, for anyone with the public key ----
  if (path === '/rest/v1/demo_requests') {
    if (req.method !== 'POST') return send(res, 401, { code: '42501', message: 'permission denied for table demo_requests' });
    const r = body || {};
    if (!(r.name && r.email && r.university && String(r.email).indexOf('@') > 0)) return send(res, 400, { code: '23514', message: 'check constraint' });
    demoRequests.push({ name: r.name, email: r.email, university: r.university, created_at: new Date().toISOString() });
    return send(res, 201);
  }

  // ---- REST with Row Level Security ----
  const u = authUser(req);
  const m = path.match(/^\/rest\/v1\/(projects|checks)$/);
  if (m || path.startsWith('/rest/v1/rpc/')) {
    if (!u) return send(res, 401, { code: 'PGRST301', message: 'JWT expired' });
  }
  if (path === '/rest/v1/rpc/delete_my_account' && req.method === 'POST') {
    users.delete(u.id);
    tables.projects = tables.projects.filter(r => r.user_id !== u.id);
    tables.checks = tables.checks.filter(r => r.user_id !== u.id);
    return send(res, 204);
  }
  if (m) {
    const t = m[1];
    const own = tables[t].filter(r => r.user_id === u.id);
    const filters = [...url.searchParams.entries()].filter(([k]) => !['select', 'order'].includes(k));
    const match = r => filters.every(([k, v]) => v.startsWith('eq.') && String(r[k]) === decodeURIComponent(v.slice(3)));
    if (req.method === 'GET') {
      let rows = own.filter(match);
      const order = url.searchParams.get('order');
      if (order) {
        const [col, dir] = order.split('.');
        rows = rows.slice().sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (dir === 'desc' ? -1 : 1));
      }
      return send(res, 200, rows.map(r => { const c = Object.assign({}, r); delete c.user_id; return c; }));
    }
    if (req.method === 'POST') {
      const list = Array.isArray(body) ? body : [body];
      const ids = list.map(r => r.id);
      if (new Set(ids).size !== ids.length) return send(res, 500, { code: '21000', message: 'ON CONFLICT DO UPDATE command cannot affect row a second time' });
      for (const r of list) {
        const existing = tables[t].find(x => x.id === r.id);
        if (existing && existing.user_id !== u.id) return send(res, 403, { code: '42501', message: 'new row violates row-level security policy' });
        if (r.user_id && r.user_id !== u.id) return send(res, 403, { code: '42501', message: 'new row violates row-level security policy' });
        if (t === 'projects' && !(r.name && r.name.length <= 120)) return send(res, 400, { code: '23514', message: 'check constraint' });
        if (existing) Object.assign(existing, r);
        else tables[t].push(Object.assign({ user_id: u.id }, t === 'projects' ? { created_at: new Date(Date.now() + tables[t].length).toISOString() } : {}, r));
      }
      return send(res, 201);
    }
    if (req.method === 'DELETE') {
      if (!filters.length) return send(res, 400, { code: '21000', message: 'DELETE requires a WHERE clause' });
      tables[t] = tables[t].filter(r => !(r.user_id === u.id && match(r)));
      return send(res, 204);
    }
  }
  send(res, 404, { message: 'not found' });
});
server.listen(PORT, '127.0.0.1', () => console.log('mock supabase on ' + PORT + (CONFIRM ? ' (confirm email on)' : '')));
