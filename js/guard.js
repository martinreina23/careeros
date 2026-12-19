/* =========================================================
   CareerOS · guard.js  (pages in /app/ only)
   Runs in the <head>, before the page paints. Real apps work
   like this: the app is closed. Without a session you never see
   it; you go to the login page, and after logging in you come
   back to the page you asked for (?next=).
   This is the quick check, in the browser. The real one is the
   server: app.js asks Supabase who the user is, and the database
   (Row Level Security) only gives each user their own rows.
   ========================================================= */
(function () {
  'use strict';
  var s = null;
  try { s = JSON.parse(localStorage.getItem('careeros.session') || 'null'); } catch (e) { s = null; }
  if (s && s.user && s.refresh_token) {
    document.documentElement.classList.add('js', 'has-session');
    return;
  }
  var here = location.pathname.split('/').pop() || 'index.html';
  location.replace('../login.html?next=' + encodeURIComponent('app/' + here + location.search));
}());
