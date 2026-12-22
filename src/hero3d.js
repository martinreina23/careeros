/* =========================================================
   CareerOS · hero3d.js (source)
   The 3D moment of the home page: a printed job offer and a
   highlighter that marks what you can prove. Made with Three.js.
   Built into js/hero3d.js with:
     npx esbuild src/hero3d.js --bundle --minify --format=iife --outfile=js/hero3d.js
   (only the parts of Three.js we use go into that file).

   Progressive enhancement: the page shows a still picture of the
   same scene first (fast, and the only thing without WebGL or
   with "reduce motion"); the live scene replaces it when ready.
   ========================================================= */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, CylinderGeometry, BoxGeometry,
  SphereGeometry, MeshStandardMaterial, MeshPhysicalMaterial, ShadowMaterial, CanvasTexture,
  SRGBColorSpace, DirectionalLight, HemisphereLight, PMREMGenerator, NeutralToneMapping,
  PCFSoftShadowMap, Quaternion, Vector3, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const INK = '#14213D', MARK = '#3F62DB', PEN = '#2440A0', GREY = '#5B6478';
const W = 2.1, H = 2.97;                 // the sheet, A4 proportions
const TW = 1024, TH = 1448;              // its texture, in pixels

// What the offer asks for, and what CareerOS writes next to it.
const REQS = [
  { pre: '–  ', key: 'Advanced Excel', post: ' for weekly reports', note: 'only half… add the number!' },
  { pre: '–  ', key: 'Clear written communication', post: ' in English', note: 'yes! launch plan, best of 6' },
  { pre: '–  ', key: 'Teamwork', post: ' in a small team', note: 'yes! group of 5' },
  { pre: '–  ', key: 'Google Analytics', post: ' is a plus', note: 'nice to have: later' }
];
const LINE_Y = [560, 700, 840, 980];

// Timeline (seconds): move, mark, move, mark… then rest.
const START = 0.6, MOVE = 0.6, STROKE = 0.95;
const strokeStart = i => START + MOVE + i * (MOVE + STROKE);
const END = strokeStart(2) + STROKE;          // after the third mark
const CIRCLE_AT = END + 0.15, CIRCLE_T = 0.9;
const REST_AT = END + MOVE;

const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clamp01 = t => Math.min(1, Math.max(0, t));

// The sheet is not flat: a soft bow and a lifted corner.
function curl(x, y) {
  const u = x / W + .5, v = .5 - y / H;
  let z = .05 * Math.pow(2 * u - 1, 2);
  const c = Math.max(0, (u - .7) / .3) * Math.max(0, (v - .76) / .24);
  return z + .2 * c * c;
}
const px = (x, y) => [(x / TW - .5) * W, (.5 - y / TH) * H];

/* ---------- the printed offer, drawn on a canvas ---------- */
function makeSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = TW; canvas.height = TH;
  const g = canvas.getContext('2d');
  const geo = [];                                   // where each keyword is
  g.font = '500 38px Inter, sans-serif';
  REQS.forEach((r, i) => {
    const x0 = 96 + g.measureText(r.pre).width;
    geo.push({ x0: x0, x1: x0 + g.measureText(r.key).width, y: LINE_Y[i] });
  });

  function bars(y, widths) {
    g.fillStyle = '#E4E7EC';
    widths.forEach((w, i) => { g.beginPath(); g.roundRect(96, y + i * 34, w, 14, 7); g.fill(); });
  }

  function draw(s) {
    g.fillStyle = '#FBFBF8'; g.fillRect(0, 0, TW, TH);
    g.fillStyle = INK; g.textBaseline = 'alphabetic';
    g.font = '700 40px Inter, sans-serif'; g.fillText('calma', 96, 150);
    const cw = g.measureText('calma ').width;
    g.font = '400 40px Inter, sans-serif'; g.fillStyle = GREY; g.fillText('cosmetics', 96 + cw, 150);
    g.fillStyle = INK; g.font = '700 66px Inter, sans-serif'; g.fillText('Junior Marketing Analyst', 96, 270);
    g.fillStyle = GREY; g.font = '400 32px Inter, sans-serif'; g.fillText('Internship  ·  Barcelona  ·  6 months', 96, 324);
    g.fillStyle = '#DDE1E7'; g.fillRect(96, 384, TW - 192, 3);
    g.fillStyle = INK; g.font = '700 34px Inter, sans-serif'; g.fillText('What we are looking for', 96, 470);

    REQS.forEach((r, i) => {
      const p = geo[i], y = p.y;
      const k = s.marks[i] || 0;
      if (k > 0) {                                  // the highlighter stroke, slanted ends
        const x1 = p.x0 + (p.x1 - p.x0 + 16) * k;
        g.fillStyle = 'rgba(190, 207, 255, .92)';
        g.beginPath();
        g.moveTo(p.x0 - 10, y - 34); g.lineTo(x1, y - 36); g.lineTo(x1 - 6, y + 10); g.lineTo(p.x0 - 14, y + 12);
        g.closePath(); g.fill();
      }
      g.fillStyle = INK; g.font = '500 38px Inter, sans-serif';
      g.fillText(r.pre + r.key + r.post, 96, y);
      const n = s.notes[i] || 0;                    // the pen note under it
      if (n > 0) {
        g.save(); g.globalAlpha = n; g.fillStyle = PEN; g.font = '400 60px "Reenie Beanie", cursive';
        g.translate(128, y + 58); g.rotate(-.025); g.fillText(r.note, 0, 0); g.restore();
      }
    });
    if (s.circle > 0) {                             // the pen circles the "nice to have"
      const p = geo[3];
      g.save(); g.strokeStyle = PEN; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath();
      g.ellipse((p.x0 + p.x1) / 2, p.y - 12, (p.x1 - p.x0) / 2 + 22, 34, -.04, -.6, -.6 + Math.PI * 2.1 * s.circle);
      g.stroke(); g.restore();
    }
    g.fillStyle = INK; g.font = '700 34px Inter, sans-serif'; g.fillText('What you will do', 96, 1130);
    bars(1170, [720, 640, 760]);
    g.fillStyle = '#DDE1E7'; g.fillRect(96, 1340, TW - 192, 3);
    g.fillStyle = GREY; g.font = '400 24px Inter, sans-serif'; g.fillText('Fictional offer, marked the way CareerOS reads it.', 96, 1392);
  }
  return { canvas: canvas, draw: draw, geo: geo };
}

/* ---------- a status chip floating next to the sheet ---------- */
function makeChip(skill, word, color, bg) {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '700 50px Inter, sans-serif'; const sw = m.measureText(skill).width;
  m.font = '600 38px Inter, sans-serif'; const ww = m.measureText(word).width;
  const cw = Math.ceil(44 + sw + 26 + ww + 92 + 40), ch = 180;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cw, ch);
  g.textBaseline = 'middle';
  g.fillStyle = INK; g.font = '700 50px Inter, sans-serif'; g.fillText(skill, 44, 92);
  const x = 44 + sw + 26;
  g.fillStyle = bg; g.beginPath(); g.roundRect(x, 56, ww + 92, 72, 36); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(x + 38, 92, 15, 0, Math.PI * 2); g.fill();
  g.font = '600 38px Inter, sans-serif'; g.fillText(word, x + 66, 93);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  const side = new MeshStandardMaterial({ color: '#FFFFFF', roughness: .5 });
  const face = new MeshStandardMaterial({ map: tex, roughness: .45 });
  const h = .4, w = h * cw / ch;
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, .06, 4, .08), [side, side, side, side, face, side]);
  mesh.castShadow = true;
  mesh.userData.w = w;
  return mesh;
}

/* ---------- the highlighter (tip at the origin, body along +Y) ---------- */
function makeMarker() {
  const m = new Group();
  const body = new MeshPhysicalMaterial({ color: MARK, roughness: .32, clearcoat: .7, clearcoatRoughness: .25 });
  const ink = new MeshPhysicalMaterial({ color: INK, roughness: .38, clearcoat: .6, clearcoatRoughness: .3 });
  const felt = new MeshStandardMaterial({ color: '#9DB4FF', roughness: 1, emissive: '#0a1440', emissiveIntensity: .25 });
  const add = (geo, mat, y) => { const o = new Mesh(geo, mat); o.position.y = y; o.castShadow = true; m.add(o); return o; };
  add(new BoxGeometry(.085, .1, .045), felt, .03);                       // chisel tip
  add(new CylinderGeometry(.085, .118, .2, 40), body, .17);            // cone
  add(new CylinderGeometry(.122, .122, 1.18, 48), body, .86);          // body
  add(new CylinderGeometry(.126, .126, .05, 48), ink, .32);              // grip ring
  add(new CylinderGeometry(.125, .118, .16, 48), ink, 1.52);             // end cap
  const end = add(new SphereGeometry(.118, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ink, 1.6);
  end.scale.y = .45;
  return m;
}
function makeCap() {
  const g = new Group();
  const ink = new MeshPhysicalMaterial({ color: INK, roughness: .38, clearcoat: .6, clearcoatRoughness: .3 });
  const body = new Mesh(new CylinderGeometry(.135, .135, .5, 48), ink); body.castShadow = true; g.add(body);
  const top = new Mesh(new SphereGeometry(.135, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), ink);
  top.position.y = .25; top.scale.y = .4; top.castShadow = true; g.add(top);
  const clip = new Mesh(new BoxGeometry(.05, .4, .03), ink); clip.position.set(0, .03, .15); clip.castShadow = true; g.add(clip);
  return g;
}

/* ---------- the scene ---------- */
const PRESETS = {
  hero:  { fov: 24, cam: [0, -.25, 7.6], look: [.25, -.05, 0], rot: [-.38, -.34, .1], pos: [-.45, -.05, 0] },
  login: { fov: 30, cam: [0, -.2, 6.6], look: [.1, .25, 0], rot: [-.62, -.18, .22], pos: [0, .25, 0] },
  wide:  { fov: 24, cam: [0, 0, 8.4], look: [.2, -.05, 0], rot: [-.72, -.08, .5], pos: [-.4, 0, 0] }
};

export function mount(container, opts) {
  const o = Object.assign({ preset: 'hero', time: null, interactive: true, onReady: null }, opts || {});
  const P = PRESETS[o.preset] || PRESETS.hero;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: o.time !== null });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.time !== null ? 2 : 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  container.append(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;

  const camera = new PerspectiveCamera(P.fov, 1, .1, 50);
  camera.position.set(...P.cam);
  camera.lookAt(new Vector3(...P.look));

  scene.add(new HemisphereLight('#DCE5FF', '#0B1322', .35));
  const key = new DirectionalLight('#FFFFFF', 2.4);
  key.position.set(-3.2, 4.2, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(o.time !== null ? 2048 : 1024, o.time !== null ? 2048 : 1024);
  key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
  key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  scene.add(key);
  const rim = new DirectionalLight('#BFD0FF', 1.6);   // a cool light from behind: yellow is kept for the button
  rim.position.set(4, 2.5, -3);
  scene.add(rim);

  // Everything sits on the sheet, so it all tilts together.
  const desk = new Group();
  desk.rotation.set(...P.rot);
  desk.position.set(...P.pos);
  scene.add(desk);

  const sheet = makeSheet();
  const tex = new CanvasTexture(sheet.canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const paperGeo = new PlaneGeometry(W, H, 48, 64);
  const pos = paperGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, curl(pos.getX(i), pos.getY(i)));
  paperGeo.computeVertexNormals();
  const paper = new Mesh(paperGeo, new MeshStandardMaterial({ map: tex, roughness: .9, metalness: 0 }));
  paper.castShadow = true; paper.receiveShadow = true;
  desk.add(paper);

  const floor = new Mesh(new PlaneGeometry(9, 9), new ShadowMaterial({ opacity: .42 }));
  floor.position.z = -.22; floor.receiveShadow = true;
  desk.add(floor);

  const marker = makeMarker();
  desk.add(marker);
  const cap = makeCap();
  cap.position.set(1.42, 1.0, -.22 + .135);
  cap.rotation.set(0, 0, .9);
  desk.add(cap);

  const chips = [makeChip('Excel', 'Partly proven', '#9A3F00', '#FDEBE0'), makeChip('Communication', 'Proven', '#0F6B40', '#E7F5EE')];
  placeChips(chips);
  chips.forEach(c => { c.scale.setScalar(.0001); desk.add(c); });

  function placeChips(list) {
    list[0].position.set(.72 + list[0].userData.w / 2, -.02, .5); list[0].rotation.set(.05, -.14, -.05); list[0].userData.z = .5;
    list[1].position.set(.6 + list[1].userData.w / 2, -.5, .7); list[1].rotation.set(.03, -.18, .03); list[1].userData.z = .7;
  }

  // The marker leans towards the lower right, like in a right hand.
  const lean = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(.58, -.66, .48).normalize());
  marker.quaternion.copy(lean);
  const REST = new Vector3(.86, -.78, .38);
  const tipAt = (i, k) => {                       // a point on keyword i, k from 0 to 1
    const g = sheet.geo[i];
    const p = px(g.x0 + (g.x1 - g.x0 + 10) * k, g.y - 12);
    return new Vector3(p[0], p[1], curl(p[0], p[1]) + .02);
  };

  // Where everything is at time t (deterministic: a still can be any moment).
  function stateAt(t) {
    const s = { marks: [0, 0, 0, 0], notes: [0, 0, 0, 0], circle: 0, tip: REST.clone(), chips: [0, 0] };
    let from = REST.clone();
    for (let i = 0; i < 3; i++) {
      const a = strokeStart(i) - MOVE, b = strokeStart(i), c = b + STROKE;
      const start = tipAt(i, 0), end = tipAt(i, 1);
      if (t >= a && t < b) {                       // travel to the start of the keyword, in an arc
        const k = ease(clamp01((t - a) / MOVE));
        s.tip.lerpVectors(from, start, k); s.tip.z += Math.sin(k * Math.PI) * .45;
      } else if (t >= b && t < c) {                // the stroke
        const k = ease(clamp01((t - b) / STROKE));
        s.tip.lerpVectors(start, end, k); s.marks[i] = k;
      }
      if (t >= c) { s.marks[i] = 1; s.notes[i] = clamp01((t - c) / .5); }
      if (i < 2 && t >= c) s.chips[i] = backOut(clamp01((t - c - .1) / .45));
      from = end;
    }
    if (t >= END) {                                // back to rest, then float
      const k = ease(clamp01((t - END) / MOVE));
      s.tip.lerpVectors(tipAt(2, 1), REST, k); s.tip.z += Math.sin(k * Math.PI) * .35;
      if (t >= REST_AT) s.tip.z += Math.sin((t - REST_AT) * 1.5) * .04;
    } else if (t < START) s.tip.copy(REST);
    s.circle = clamp01((t - CIRCLE_AT) / CIRCLE_T);
    s.notes[3] = clamp01((t - CIRCLE_AT - CIRCLE_T) / .5);
    return s;
  }

  let lastKey = '';
  function apply(t) {
    const s = stateAt(t);
    const keyNow = s.marks.map(v => v.toFixed(3)).join() + s.notes.map(v => v.toFixed(2)).join() + s.circle.toFixed(3);
    if (keyNow !== lastKey) { sheet.draw(s); tex.needsUpdate = true; lastKey = keyNow; }
    marker.position.copy(s.tip);
    chips.forEach((c, i) => c.scale.setScalar(Math.max(.0001, s.chips[i] * .82)));
    if (t >= REST_AT) chips.forEach((c, i) => { c.position.z = c.userData.z + Math.sin(t * 1.2 + i * 1.7) * .03; });
  }

  // Size: fill the container, keep the sheet in frame on narrow screens.
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = w / h < 1 ? 1 + (1 - w / h) * .9 : 1;
    camera.position.set(P.cam[0], P.cam[1], P.cam[2] * fit);
    camera.lookAt(new Vector3(...P.look));
    camera.updateProjectionMatrix();
  }
  resize();

  // Pointer and scroll make the desk turn a little (never with reduced motion).
  const tilt = { x: 0, y: 0, tx: 0, ty: 0, scroll: 0 };
  if (o.interactive && !reduce && o.time === null) {
    window.addEventListener('pointermove', e => {
      tilt.tx = (e.clientY / window.innerHeight - .5) * .16;
      tilt.ty = (e.clientX / window.innerWidth - .5) * .26;
    }, { passive: true });
    window.addEventListener('scroll', () => {
      const r = container.getBoundingClientRect();
      tilt.scroll = clamp01(-r.top / Math.max(1, r.height));
    }, { passive: true });
  }

  function frame(t) {
    apply(t);
    tilt.x += (tilt.tx - tilt.x) * .06;
    tilt.y += (tilt.ty - tilt.y) * .06;
    desk.rotation.set(P.rot[0] + tilt.x - tilt.scroll * .35, P.rot[1] + tilt.y, P.rot[2] + tilt.scroll * .12);
    desk.position.y = P.pos[1] + tilt.scroll * .5;
    renderer.render(scene, camera);
  }

  const ready = (document.fonts ? Promise.all([
    document.fonts.load('700 40px Inter'), document.fonts.load('500 38px Inter'), document.fonts.load('400 32px Inter'),
    document.fonts.load('600 38px Inter'), document.fonts.load('400 50px "Reenie Beanie"')
  ]).catch(() => null) : Promise.resolve());

  return ready.then(() => {
    // Chips were drawn before the fonts were sure: draw them again.
    chips.splice(0, 2).forEach(c => desk.remove(c));
    const fresh = [makeChip('Excel', 'Partly proven', '#9A3F00', '#FDEBE0'), makeChip('Communication', 'Proven', '#0F6B40', '#E7F5EE')];
    placeChips(fresh);
    fresh.forEach(c => { c.scale.setScalar(.0001); desk.add(c); chips.push(c); });

    if (o.time !== null || reduce) {               // one still frame
      frame(o.time !== null ? o.time : REST_AT + 2);
      if (o.onReady) o.onReady();
      return { canvas: canvas, stop() {} };
    }
    // The clock only runs while the scene is on screen and the tab is open:
    // no battery or CPU spent on something nobody sees.
    let visible = true, raf = 0, elapsed = 0, prev = 0;
    const start = () => { if (!raf && visible && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); });
    io.observe(container);
    window.addEventListener('resize', resize, { passive: true });
    function loop(ms) {
      raf = 0;
      if (!visible || document.hidden) return;
      elapsed += Math.min(.05, Math.max(0, (ms - prev) / 1000));
      prev = ms;
      frame(elapsed);
      raf = requestAnimationFrame(loop);
    }
    frame(0);
    if (o.onReady) o.onReady();
    start();
    document.addEventListener('visibilitychange', start);
    return { canvas: canvas, stop() { cancelAnimationFrame(raf); io.disconnect(); } };
  });
}

window.CareerHero = { mount: mount };
