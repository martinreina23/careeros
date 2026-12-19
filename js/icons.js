/* =========================================================
   CareerOS · icons.js
   One set of line icons (24 px grid, 1.75 stroke), added once
   to the page as an SVG sprite. Pages use them with
   <svg><use href="#i-name"></use></svg>.
   Icons are decorative: the words next to them carry the meaning.
   ========================================================= */
(function () {
  'use strict';
  var L = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
  var line = {
    logo: '<path d="M5 12.5l4.2 4.2L19 7" stroke-width="2.6"/>',
    today: '<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M16 2.5v3M8 2.5v3M3 9.5h18M9 15l2 2 4-4"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M8 7.5v8M12 7.5v4M16 7.5v6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    scan: '<path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M13 3l6 6M13 3v6h6v2"/><circle cx="16.5" cy="16.5" r="3"/><path d="m21 21-2.3-2.3"/>',
    interview: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 8.5h8M8 12.5h5"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/><path d="m9 13 2 2 4-4"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M16 2.5v3M8 2.5v3M3 9.5h18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.9 4.2A9 9 0 0 1 12 4c6.5 0 10 8 10 8a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    marker: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>',
    shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    move: '<path d="M5 9l-3 3 3 3M19 9l3 3-3 3M2 12h20"/>'
  };
  var filled = {
    proven: '<circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M6 10.5l2.6 2.6L14 7.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    partly: '<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 1.75a8.25 8.25 0 0 1 0 16.5z" fill="currentColor"/>',
    missing: '<circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.6"/>'
  };
  // The logo: a check drawn with a chisel-tip highlighter. Where the two
  // strokes cross, the yellow is darker, like real highlighter ink.
  var MARK_S = '11.72,38.91 26.72,51.91 30.28,41.09 15.28,28.09', MARK_L = '30.89,48.82 56.89,19.32 46.11,15.68 20.11,45.18';
  var out = '<defs><clipPath id="cos-j"><polygon points="' + MARK_L + '"/></clipPath></defs>' +
    '<symbol id="i-mark" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#14213D"/><g transform="translate(-2.3 -1.8)">' +
    '<polygon points="' + MARK_S + '" fill="#FFD93D"/><polygon points="' + MARK_L + '" fill="#FFD93D" fill-opacity=".94"/>' +
    '<polygon points="' + MARK_S + '" fill="#E9BE12" clip-path="url(#cos-j)"/></g></symbol>';
  Object.keys(line).forEach(function (k) { out += '<symbol id="i-' + k + '" viewBox="0 0 24 24" ' + L + '>' + line[k] + '</symbol>'; });
  Object.keys(filled).forEach(function (k) { out += '<symbol id="i-' + k + '" viewBox="0 0 20 20">' + filled[k] + '</symbol>'; });
  function add() {
    if (document.getElementById('careeros-icons')) return;
    var holder = document.createElement('div');
    holder.innerHTML = '<svg id="careeros-icons" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">' + out + '</svg>';
    document.body.prepend(holder.firstChild);
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
}());
