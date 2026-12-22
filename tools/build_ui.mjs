/* =========================================================
   CareerOS · tools/build_ui.mjs
   Builds css/ui.css from Basecoat (MIT, basecoatui.com): the shadcn/ui
   components in plain HTML and CSS, without React.
   We take only the components we use, put "ui-" in front of every class
   and variable (so they never mix with ours) and connect their tokens
   to our colours.

   Run once in an empty folder, then copy css/ui.css:
     npm i basecoat-css@1.5.0 tailwindcss @tailwindcss/cli postcss postcss-selector-parser
     node build_ui.mjs ../css/ui.css
   ========================================================= */
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/x.js');
const postcss = require('postcss'), parser = require('postcss-selector-parser');

const USE = ['questionnaire', 'input', 'kbd', 'table', 'item'];
fs.writeFileSync('in.css', `@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);
@import "./node_modules/basecoat-css/dist/basecoat-base.css";
@import "./node_modules/basecoat-css/dist/styles/vega.css";`);
execSync('npx @tailwindcss/cli -i in.css -o all.css', { stdio: 'ignore' });

const root = postcss.parse(fs.readFileSync('all.css', 'utf8'));
const out = postcss.root();
const keepSel = sel => {
  let has = false, other = false;
  parser(s => s.walkClasses(c => { if (USE.includes(c.value)) has = true; else other = true; })).processSync(sel);
  return has && !other && !/dark|data-theme/.test(sel);
};
const rename = sel => parser(s => s.walkClasses(c => { c.value = 'ui-' + c.value; })).processSync(sel);
const clean = node => {
  const n = node.clone();
  if (n.type === 'atrule' && n.name === 'layer') return n.nodes ? n.nodes.map(clean).flat().filter(Boolean) : [];
  if (n.type === 'atrule' && ['media', 'supports', 'container'].includes(n.name)) {
    const kids = n.nodes.map(clean).flat().filter(Boolean); n.removeAll(); n.append(kids); return kids.length ? [n] : [];
  }
  if (n.type === 'rule') {
    const sels = n.selectors.filter(keepSel).map(rename);
    if (!sels.length) return [];
    n.selectors = sels;
    n.walkRules(r => { if (/\.dark|data-theme/.test(r.selector)) r.remove(); else r.selector = rename(r.selector); });
    return [n];
  }
  return [];
};
root.nodes.forEach(n => out.append(clean(n)));
let css = out.toString();
const used = new Set(); const vals = {};
root.walkDecls(/^--/, d => { if (/^:root|:host/.test(d.parent.selector || '')) vals[d.prop] = d.value; });
const need = t => { for (const m of t.matchAll(/var\((--[\w-]+)/g)) if (!used.has(m[1])) { used.add(m[1]); if (vals[m[1]]) need(vals[m[1]]); } };
need(css);
const OURS = { '--primary': 'var(--ink)', '--primary-foreground': '#FFFFFF', '--background': '#FFFFFF', '--foreground': 'var(--ink)', '--muted': 'var(--surface)', '--muted-foreground': 'var(--muted)', '--accent': 'var(--surface-2)', '--accent-foreground': 'var(--ink)', '--secondary': 'var(--surface-2)', '--secondary-foreground': 'var(--ink)', '--card': '#FFFFFF', '--card-foreground': 'var(--ink)', '--border': 'var(--line-strong)', '--input': 'var(--field)', '--ring': 'var(--ink)', '--destructive': 'var(--missing)', '--radius': '.75rem' };
const mark = s => s.replace(/--(?=[a-z_])/g, '--ui-');
let tokens = '';
[...used].sort().forEach(v => { const val = OURS[v]; if (val) tokens += `  ${mark(v)}: ${val};\n`; else if (vals[v]) tokens += `  ${mark(v)}: ${mark(vals[v])};\n`; });
let props = '';
root.walkAtRules('property', p => { if (used.has(p.params.trim()) || css.includes(p.params.trim())) props += mark(p.toString()) + '\n'; });
css = `/* CareerOS · ui.css · made by tools/build_ui.mjs, do not edit by hand.
   shadcn/ui components from Basecoat 1.5.0 (MIT licence, github.com/hunvreus/basecoat),
   with "ui-" names and our colours. Used here: ${USE.join(', ')}. */
:root {\n${tokens}}\n${props}${mark(css)}\n`;
fs.writeFileSync(process.argv[2], css);
console.log(css.length, 'bytes');
