// Renders stills of the 3D scene (the picture shown before the live scene loads).
// node tests/render-art.js <baseUrl> <outDir>
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const shots = [
  { name: 'hero-start', preset: 'hero', t: 0, w: 1100, h: 940 },
  { name: 'hero-end', preset: 'hero', t: 99, w: 1100, h: 940 },
  { name: 'art-login-3d', preset: 'login', t: 99, w: 900, h: 1125 },
  { name: 'art-wide-3d', preset: 'wide', t: 99, w: 1600, h: 900 }
];
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of (process.argv[4] ? shots.filter(x => x.name === process.argv[4]) : shots)) {
    const p = await b.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(`${base}tests/render-art.html?preset=${s.preset}&t=${s.t}`);
    await p.waitForFunction('window.done === true', null, { timeout: 60000 });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${s.name}.png`, omitBackground: true });
    console.log('ok', s.name);
    await p.close();
  }
  await b.close();
})();
