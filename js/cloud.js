/* =========================================================
   CareerOS · cloud.js
   Accounts and saved data, with no library: two HTTP APIs of
   Supabase, called with fetch().
   - Auth  (/auth/v1): create an account, log in, log out,
     reset a password. It returns a token (a JWT) for the user.
   - REST  (/rest/v1): read and write our two tables, projects
     and checks. Every request carries the user's token, and the
     database only returns that user's rows (Row Level Security).
   If config.js has no project, this file does nothing and the
   app keeps working in the browser only.
   ========================================================= */
(function () {
  'use strict';

  const cfg = window.CAREEROS_CONFIG || {};
  const BASE = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  const KEY = String(cfg.supabaseAnonKey || '');
  const enabled = Boolean(BASE && KEY);
  const SESSION_KEY = 'careeros.session';
  // The root of the site, from where this file lives (js/cloud.js),
  // so pages in /app/ and at the root build the same links.
  const ROOT = new URL('../', (document.currentScript && document.currentScript.src) || window.location.href).href;

  // Local storage can be blocked: the app must keep working.
  const local = {
    get(key) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* nothing to remove */ } }
  };

  // Errors in plain words. The codes come from Supabase Auth and PostgREST.
  const MESSAGES = {
    invalid_credentials: 'The email or the password is not right.',
    email_not_confirmed: 'Confirm your email first: we sent you a link.',
    user_already_exists: 'There is already an account with this email. Log in instead.',
    email_exists: 'There is already an account with this email. Log in instead.',
    weak_password: 'Use a longer password: at least 8 characters.',
    email_address_invalid: 'This email does not look right.',
    over_email_send_rate_limit: 'Too many emails in a short time. Try again in a while.',
    over_request_rate_limit: 'Too many tries. Wait a minute and try again.',
    signup_disabled: 'New accounts are closed right now.',
    email_address_not_authorized: 'We cannot send emails to this address yet. Ask the CareerOS team for help.',
    network: 'We could not connect. Check your internet connection and try again.',
    session_expired: 'Your session has ended. Log in again.',
    not_logged_in: 'Log in first.'
  };

  class CloudError extends Error {
    constructor(code, message, status) {
      super(message);
      this.code = code;
      this.status = status || 0;
    }
  }

  function friendly(raw, status) {
    if (/invalid login credentials/i.test(raw)) return MESSAGES.invalid_credentials;
    if (/already (been )?registered|already exists/i.test(raw)) return MESSAGES.user_already_exists;
    if (/email not confirmed/i.test(raw)) return MESSAGES.email_not_confirmed;
    if (/password should be at least/i.test(raw)) return MESSAGES.weak_password;
    if (/rate limit/i.test(raw)) return MESSAGES.over_request_rate_limit;
    if (/not authorized/i.test(raw)) return MESSAGES.email_address_not_authorized;
    return 'Something went wrong (' + status + '). Try again.';
  }

  /* Session: the token of the logged-in user, kept in this browser. */
  let session = enabled ? local.get(SESSION_KEY) : null;
  const listeners = [];

  function publicUser(u) {
    if (!u) return null;
    const meta = u.user_metadata || {};
    return { id: u.id, email: u.email || '', firstName: String(meta.first_name || '').slice(0, 40) };
  }

  function setSession(data) {
    if (!data || !data.access_token) {
      session = null;
      local.remove(SESSION_KEY);
    } else {
      session = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || (session && session.refresh_token) || '',
        expires_at: Number(data.expires_at) || Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
        user: data.user ? publicUser(data.user) : (session && session.user) || null
      };
      local.set(SESSION_KEY, session);
    }
    listeners.forEach(fn => fn(session ? session.user : null));
  }

  async function request(path, options) {
    const o = options || {};
    const headers = Object.assign({ apikey: KEY, 'Content-Type': 'application/json' }, o.headers || {});
    if (o.auth !== false && session) headers.Authorization = 'Bearer ' + session.access_token;
    let res;
    try {
      res = await fetch(BASE + path, {
        method: o.method || 'GET',
        headers: headers,
        body: o.body === undefined ? undefined : JSON.stringify(o.body)
      });
    } catch (e) {
      throw new CloudError('network', MESSAGES.network, 0);
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) {
      const code = String((data && (data.error_code || data.error || data.code)) || 'http_' + res.status);
      const raw = String((data && (data.msg || data.message || data.error_description)) || '');
      throw new CloudError(code, MESSAGES[code] || friendly(raw, res.status), res.status);
    }
    return data;
  }

  // One refresh at a time: two requests that fail together share it,
  // because a refresh token can only be used once.
  let refreshing = null;
  function refresh() {
    if (!refreshing) {
      refreshing = (async () => {
        if (!session || !session.refresh_token) throw new CloudError('session_expired', MESSAGES.session_expired, 401);
        try {
          const data = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token }, auth: false });
          setSession(data);
        } catch (e) {
          if (e.code !== 'network') setSession(null);
          throw e.code === 'network' ? e : new CloudError('session_expired', MESSAGES.session_expired, 401);
        }
      })();
      refreshing.then(() => { refreshing = null; }, () => { refreshing = null; });
    }
    return refreshing;
  }

  // Every data request: a fresh token, and one more try if it expired.
  async function dataRequest(path, options) {
    if (!session) throw new CloudError('not_logged_in', MESSAGES.not_logged_in, 401);
    if (session.expires_at * 1000 - Date.now() < 60000) await refresh();
    try {
      return await request(path, options);
    } catch (e) {
      if (e.status !== 401) throw e;
      await refresh();
      return request(path, options);
    }
  }

  // After a link in an email (confirm account, reset password),
  // Supabase sends the user back with the tokens after "#".
  async function handleRedirect() {
    const hash = window.location.hash.slice(1);
    if (!/access_token=|error_description=/.test(hash)) return null;
    const p = new URLSearchParams(hash);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if (p.get('error_description')) return { error: p.get('error_description').replace(/\+/g, ' ') };
    setSession({
      access_token: p.get('access_token'),
      refresh_token: p.get('refresh_token'),
      expires_at: p.get('expires_at'),
      expires_in: p.get('expires_in')
    });
    try {
      const user = await request('/auth/v1/user');
      setSession({ access_token: session.access_token, refresh_token: session.refresh_token, expires_at: session.expires_at, user: user });
    } catch (e) {
      setSession(null);
      return { error: e.message };
    }
    return { type: p.get('type') || '' };
  }

  // The page where email links come back to (reset password). It is the old
  // account.html, already allowed in Supabase (Redirect URLs): it sends the
  // link on to login.html with its #tokens, and login.html shows "new password".
  const backTo = () => ROOT + 'account.html';

  async function start() {
    if (!enabled) return null;
    const result = await handleRedirect();
    if (session && session.expires_at * 1000 - Date.now() < 60000) {
      try { await refresh(); } catch (e) { /* logged out or offline: the page shows it */ }
    }
    return result;
  }

  /* Rows of the database <-> objects of the app */
  const toProject = r => ({ id: r.id, name: r.name || '', what: r.what || '', result: r.result || '', link: r.link || '', skills: Array.isArray(r.skills) ? r.skills : [] });
  const fromProject = p => ({ id: p.id, name: p.name, what: p.what || '', result: p.result || '', link: p.link || '', skills: p.skills || [] });
  const toCheck = r => ({ id: r.id, title: r.title || 'Job offer', text: r.offer_text || '', reqs: Array.isArray(r.reqs) ? r.reqs : [], meta: r.meta && typeof r.meta === 'object' && !Array.isArray(r.meta) ? r.meta : {}, savedAt: r.saved_at });
  const fromCheck = c => ({ id: c.id, title: c.title, offer_text: c.text || '', reqs: c.reqs || [], meta: c.meta || {}, saved_at: c.savedAt || new Date().toISOString() });

  const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };
  const uid = () => (session && session.user ? session.user.id : '');

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  window.CareerCloud = {
    enabled: enabled,
    root: ROOT,
    ready: start(),
    CloudError: CloudError,
    newId: newId,
    isUuid: id => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(id)),
    user: () => (session ? session.user : null),
    isLoggedIn: () => Boolean(enabled && session && session.user),
    onChange: fn => listeners.push(fn),

    async signUp(email, password, firstName) {
      const data = await request('/auth/v1/signup?redirect_to=' + encodeURIComponent(backTo()), {
        method: 'POST', auth: false,
        body: { email: email, password: password, data: firstName ? { first_name: firstName } : {} }
      });
      if (data && data.access_token) { setSession(data); return { needsConfirm: false }; }
      return { needsConfirm: true };
    },
    async signIn(email, password) {
      const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: email, password: password } });
      setSession(data);
    },
    async signOut() {
      try { if (session) await request('/auth/v1/logout', { method: 'POST' }); } catch (e) { /* we log out here anyway */ }
      setSession(null);
    },
    recover(email) {
      return request('/auth/v1/recover?redirect_to=' + encodeURIComponent(backTo()), { method: 'POST', auth: false, body: { email: email } });
    },
    updatePassword(password) {
      return dataRequest('/auth/v1/user', { method: 'PUT', body: { password: password } });
    },
    // Asks the server who is logged in. A token that is old or was
    // revoked fails here, and the app sends the user to the login page.
    async verify() {
      const u = await dataRequest('/auth/v1/user');
      setSession({ access_token: session.access_token, refresh_token: session.refresh_token, expires_at: session.expires_at, user: u });
      return session.user;
    },
    async updateName(firstName) {
      const u = await dataRequest('/auth/v1/user', { method: 'PUT', body: { data: { first_name: String(firstName || '').slice(0, 40) } } });
      setSession({ access_token: session.access_token, refresh_token: session.refresh_token, expires_at: session.expires_at, user: u });
      return session.user;
    },

    async listProjects() {
      const rows = await dataRequest('/rest/v1/projects?select=id,name,what,result,link,skills&order=created_at.asc');
      return (rows || []).map(toProject);
    },
    saveProjects(list) {
      return dataRequest('/rest/v1/projects', { method: 'POST', headers: UPSERT, body: list.map(fromProject) });
    },
    deleteProject(id) {
      return dataRequest('/rest/v1/projects?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    },
    async listChecks() {
      const rows = await dataRequest('/rest/v1/checks?select=id,title,offer_text,reqs,meta,saved_at&order=saved_at.desc');
      return (rows || []).map(toCheck);
    },
    saveChecks(list) {
      return dataRequest('/rest/v1/checks', { method: 'POST', headers: UPSERT, body: list.map(fromCheck) });
    },
    deleteCheck(id) {
      return dataRequest('/rest/v1/checks?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    },
    async deleteAllData() {
      // Supabase refuses a DELETE without a filter, so we name the user.
      await dataRequest('/rest/v1/checks?user_id=eq.' + encodeURIComponent(uid()), { method: 'DELETE' });
      await dataRequest('/rest/v1/projects?user_id=eq.' + encodeURIComponent(uid()), { method: 'DELETE' });
    },
    // Careers offices asking for a demo. Anyone may write a request; nobody can
    // read them through the web (only the team, in the Supabase dashboard).
    requestDemo(r) {
      if (!enabled) return Promise.reject(new CloudError('offline', MESSAGES.network, 0));
      return request('/rest/v1/demo_requests', { method: 'POST', auth: false, headers: { Authorization: 'Bearer ' + KEY, Prefer: 'return=minimal' }, body: { name: r.name, email: r.email, university: r.university } });
    },
    async deleteAccount() {
      await dataRequest('/rest/v1/rpc/delete_my_account', { method: 'POST', body: {} });
      setSession(null);
    }
  };
}());
