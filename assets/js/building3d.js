// Plazuela del Country — volumetría 3D del proyecto sobre el lote.
// Unidades en metros. Ejes: x = frente (Carrera 19 B), z = fondo (+z hacia la calle), y = altura.
// Datos de licencia: lote 16,5 x 26,5 m · antejardín 5,0 m · aislamiento posterior 5,30 m ·
// voladizo 0,80 m · altura máx. 21,75 m · 2 sótanos · 7 pisos (1 no habitable + 6).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const stage = document.getElementById('stage3d');
const canvas = document.getElementById('c3d');

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
if (!stage || !webglOK()) {
  stage?.querySelector('.viewer__fallback')?.removeAttribute('hidden');
} else {
  init();
}

function init() {
  const LOT_W = 16.5, LOT_D = 26.5, ANTE = 5.0, REAR = 5.3, VOL = 0.8;
  const FRONT = 0, BACK = -LOT_D;
  const B_FRONT = FRONT - ANTE, B_BACK = BACK + REAR;           // huella del edificio
  const H1 = 3.6, HT = 2.95, H7 = 3.4;                         // alturas de piso
  const levels = [];                                            // [y0, y1] por piso 1..7
  let yy = 0; levels[1] = [0, H1]; yy = H1;
  for (let i = 2; i <= 6; i++) { levels[i] = [yy, yy + HT]; yy += HT; }
  levels[7] = [yy, yy + H7];                                    // = 21,75 m

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf1ede4, 90, 190);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600);
  camera.position.set(26, 19, 46);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 9, -12);
  controls.enableDamping = true;
  controls.minDistance = 18; controls.maxDistance = 120;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.5;
  canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; });

  // Luces
  scene.add(new THREE.HemisphereLight(0xfaf6ee, 0xb9b1a0, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(30, 50, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 150 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
  const box = (w, h, d, m, x, y, z, shadow = true) => {
    const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    me.position.set(x, y + h / 2, z); me.castShadow = shadow; me.receiveShadow = true; return me;
  };

  // ---------- Contexto ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0xe7e1d3));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const ctx = new THREE.Group(); scene.add(ctx);
  ctx.add(box(200, 0.02, 7.5, mat(0x5a5d68), 0, 0, 7.25, false));           // calzada
  ctx.add(box(200, 0.15, 3.5, mat(0xd8d1c2), 0, 0, 1.75, false));           // andén
  ctx.add(box(200, 0.15, 3.5, mat(0xd8d1c2), 0, 0, 12.75, false));
  for (let x = -90; x < 90; x += 6) ctx.add(box(2.6, 0.03, 0.18, mat(0xf3efe6), x, 0.02, 7.25, false));
  // vecinos
  // vecinos en tono de contexto, translúcidos para que el proyecto sea el protagonista
  const ctxM = (c, o = 0.55) => mat(c, { transparent: true, opacity: o, depthWrite: false });
  const glass = ctxM(0x6d7f92, 0.6);
  const brick = ctxM(0xb07a62, 0.55);
  const neutral = ctxM(0xd2cab9, 0.5);
  ctx.add(box(15, 30, 22, glass, -LOT_W / 2 - 7.6, 0, -13));                // torre de vidrio (izq.)
  ctx.add(box(17, 18.5, 20, brick, LOT_W / 2 + 8.6, 0, -12));               // edificio de ladrillo (der.)
  ctx.add(box(14, 12, 18, neutral, LOT_W / 2 + 26, 0, -12));
  ctx.add(box(16, 9, 18, neutral, -LOT_W / 2 - 24, 0, -13));
  ctx.add(box(60, 10, 16, neutral, 0, 0, -36));                       // manzana posterior
  // frente de calle: volúmenes bajos y translúcidos para no tapar la vista
  const ghost = mat(0xd9d2c4, { transparent: true, opacity: 0.35, depthWrite: false });
  ctx.add(box(22, 9, 14, ghost, -22, 0, 23, false));
  ctx.add(box(18, 6, 14, ghost, 2, 0, 23, false));
  ctx.add(box(16, 9, 14, ghost, 24, 0, 23, false));
  // árboles
  const trunkM = mat(0x6b5440), leafM = mat(0x7c9a5a);
  const tree = (x, z, s = 1) => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 3.2 * s), trunkM); t.position.y = 1.6 * s; t.castShadow = true;
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 * s, 1), leafM); c.position.y = 4.4 * s; c.castShadow = true;
    g.add(t, c); g.position.set(x, 0, z); return g;
  };
  [[-14, 1.6], [-3, 12.6], [9, 12.6], [20, 1.6], [-26, 12.6], [30, 1.6]].forEach(([x, z]) => ctx.add(tree(x, z, 1)));

  // ---------- Lote ----------
  const lotG = new THREE.Group(); scene.add(lotG);
  const lotPts = [[-LOT_W / 2, FRONT], [LOT_W / 2, FRONT], [LOT_W / 2, BACK], [-LOT_W / 2, BACK], [-LOT_W / 2, FRONT]].map(([x, z]) => new THREE.Vector3(x, 0.06, z));
  const lotLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lotPts), new THREE.LineDashedMaterial({ color: 0x9c7a4b, dashSize: 0.8, gapSize: 0.5 }));
  lotLine.computeLineDistances(); lotG.add(lotLine);
  const lotFill = new THREE.Mesh(new THREE.PlaneGeometry(LOT_W, LOT_D), new THREE.MeshStandardMaterial({ color: 0xcfc3a6, transparent: true, opacity: 0.55 }));
  lotFill.rotation.x = -Math.PI / 2; lotFill.position.set(0, 0.04, FRONT - LOT_D / 2); lotFill.receiveShadow = true; lotG.add(lotFill);
  const green = mat(0x8fae6a);
  lotG.add(box(LOT_W, 0.12, ANTE, green, 0, 0, FRONT - ANTE / 2, false));
  lotG.add(box(LOT_W, 0.12, REAR, green, 0, 0, BACK + REAR / 2, false));

  // Casa existente (vista "Lote hoy")
  const house = new THREE.Group(); scene.add(house);
  house.add(box(LOT_W - 0.4, 6.2, 13, mat(0xd8c49c), 0, 0, FRONT - 3 - 6.5));
  house.add(box(LOT_W, 0.35, 13.6, mat(0xf2efe8), 0, 6.2, FRONT - 3 - 6.5));
  house.add(box(LOT_W - 3, 1.2, 4, mat(0xbfc3c7), 0, 6.55, FRONT - 9.5));

  // ---------- Edificio ----------
  const bld = new THREE.Group(); scene.add(bld);
  const M = {
    stone: mat(0xddd3c2), slab: mat(0xf4f1ea), glass: mat(0x8aa1b5, { roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.92 }),
    rail: mat(0x2d2f36), dark: mat(0x3a3c44), plant: mat(0x6f9150), pergola: mat(0x8c6a4a), basement: mat(0x9aa0aa, { transparent: true, opacity: 0.55 })
  };
  const HL = mat(0xc9a26a, { emissive: 0x6b4c22, emissiveIntensity: 0.25 });
  const floors = []; // índice 0 = sótanos
  const depth = B_FRONT - B_BACK; // 16,2

  // Sótanos
  const sot = new THREE.Group();
  sot.add(box(LOT_W - 0.6, 5.8, LOT_D - 1.2, M.basement, 0, -6.0, FRONT - LOT_D / 2, false));
  sot.visible = false; bld.add(sot); floors[0] = sot;

  // Piso 1: base retrocedida con vidrio, núcleo y acceso
  const p1 = new THREE.Group();
  p1.add(box(LOT_W, 0.3, depth, M.slab, 0, 0, B_FRONT - depth / 2));
  p1.add(box(LOT_W - 1, H1 - 0.3, depth - 1.6, M.glass, 0, 0.3, B_FRONT - 0.8 - (depth - 1.6) / 2));
  p1.add(box(4.2, H1 - 0.3, 1.8, M.stone, -LOT_W / 2 + 2.1, 0.3, B_FRONT - 1.2));   // rampa / portería
  p1.add(box(3.6, H1 - 0.3, 1.6, M.stone, LOT_W / 2 - 1.8, 0.3, B_FRONT - 1.0));
  bld.add(p1); floors[1] = p1;

  // Pisos 2–6
  const fFront = B_FRONT + VOL;
  for (let i = 2; i <= 6; i++) {
    const [y0] = levels[i], g = new THREE.Group();
    g.add(box(LOT_W, 0.3, depth + VOL, M.slab, 0, y0, fFront - (depth + VOL) / 2));                  // placa + voladizo
    g.add(box(LOT_W - 1.4, HT - 0.3, depth - 1.4, M.glass, 0, y0 + 0.3, fFront - 1.4 - (depth - 1.4) / 2)); // fachada vidriada retrocedida (balcones)
    g.add(box(LOT_W - 1.4, HT - 0.3, 0.6, M.stone, 0, y0 + 0.3, B_BACK + 0.3));                       // fachada posterior
    [-LOT_W / 2 + 0.35, -1.9, 2.6, LOT_W / 2 - 0.35].forEach(x => g.add(box(0.5, HT - 0.3, 1.4, M.stone, x, y0 + 0.3, fFront - 0.7))); // muros divisorios de balcón
    g.add(box(LOT_W - 0.8, 1.0, 0.06, M.rail, 0, y0 + 0.3, fFront - 0.05));                          // baranda frontal
    g.add(box(LOT_W - 0.8, 1.0, 0.06, M.rail, 0, y0 + 0.3, B_BACK - 0.05));
    for (let k = 0; k < 4; k++) g.add(box(0.5, 0.5, 0.5, M.plant, -6 + k * 4, y0 + 0.3, fFront - 0.45));
    bld.add(g); floors[i] = g;
  }

  // Piso 7: penthouses al frente + terraza comunal posterior
  const p7 = new THREE.Group(), [y7] = levels[7];
  const phD = 8.6;
  p7.add(box(LOT_W, 0.3, depth + VOL, M.slab, 0, y7, fFront - (depth + VOL) / 2));
  p7.add(box(LOT_W - 1.4, H7 - 0.6, phD, M.glass, 0, y7 + 0.3, fFront - 1.6 - phD / 2));
  p7.add(box(LOT_W, 0.35, phD + 1.6, M.slab, 0, y7 + H7 - 0.35, fFront - (phD + 1.6) / 2));             // cubierta PH
  p7.add(box(3.4, H7 - 0.3, 3.6, M.stone, 4.5, y7 + 0.3, fFront - 1.6 - phD - 1.8));                    // punto fijo
  p7.add(box(LOT_W - 0.6, 1.1, 0.08, M.rail, 0, y7 + 0.3, B_BACK + 0.04));                               // baranda terraza
  p7.add(box(0.08, 1.1, depth - phD - 1.6, M.rail, -LOT_W / 2 + 0.3, y7 + 0.3, B_BACK + (depth - phD - 1.6) / 2));
  p7.add(box(0.08, 1.1, depth - phD - 1.6, M.rail, LOT_W / 2 - 0.3, y7 + 0.3, B_BACK + (depth - phD - 1.6) / 2));
  for (let k = 0; k < 6; k++) p7.add(box(0.12, 0.12, 4.2, M.pergola, -6 + k * 1.3, y7 + 2.7, B_BACK + 3.2)); // pérgola
  [-6, 6].forEach(x => p7.add(box(0.15, 2.7, 0.15, M.pergola, x, y7 + 0.3, B_BACK + 1.2)));
  p7.add(box(LOT_W - 1, 0.5, 0.8, M.plant, 0, y7 + 0.3, B_BACK + 0.6));
  bld.add(p7); floors[7] = p7;

  // Marco de piedra de la fachada (como en el render)
  const frame = new THREE.Group();
  const topY = levels[7][1];
  frame.add(box(0.6, topY - H1, 1.2, M.stone, -LOT_W / 2 + 0.3, H1, fFront - 0.3));
  frame.add(box(0.6, topY - H1, 1.2, M.stone, LOT_W / 2 - 0.3, H1, fFront - 0.3));
  frame.add(box(LOT_W, 0.6, 1.2, M.stone, 0, topY - 0.3, fFront - 0.3));
  bld.add(frame);

  // guardar materiales originales para resaltar
  bld.traverse(o => { if (o.isMesh) o.userData.base = o.material; });

  // ---------- Etiquetas HTML ----------
  const labels = [];
  const addLabel = (text, pos, cls = '') => {
    const el = document.createElement('div');
    el.className = 'tag3d ' + cls; el.textContent = text;
    stage.appendChild(el); labels.push({ el, pos: new THREE.Vector3(...pos) }); return el;
  };
  const lblH = addLabel('21,75 m · 7 pisos', [LOT_W / 2 + 0.5, topY + 1.2, fFront], 'is-b');
  const lblW = addLabel('Frente 16,5 m', [0, 0.4, FRONT + 0.6], 'is-l');
  const lblD = addLabel('Fondo 26,5 m', [-LOT_W / 2 - 0.4, 0.4, BACK / 2], 'is-l');
  addLabel('Carrera 19 B', [-20, 0.2, 7.2], 'is-s');
  const lblHouse = addLabel('Construcción existente · 2 pisos', [0, 7.4, FRONT - 9.5], 'is-l');
  const style = document.createElement('style');
  style.textContent = `.tag3d{z-index:1;position:absolute;left:0;top:0;transform:translate(-50%,-100%);font:600 12px Manrope,system-ui,sans-serif;padding:5px 9px;border-radius:999px;background:rgba(28,31,48,.82);color:#f6f2ea;white-space:nowrap;pointer-events:none;transition:opacity .3s}
  .tag3d.is-b{background:#9c7a4b}.tag3d.is-s{background:rgba(255,253,249,.9);color:#4a4c5a}.tag3d.is-hidden{opacity:0}`;
  document.head.appendChild(style);

  // ---------- Modos ----------
  let mode = 'proyecto', selected = null, rise = 0; // rise: animación 0→1
  const floorEls = [...document.querySelectorAll('#floors li')];
  const segBtns = [...stage.querySelectorAll('.seg button')];

  function applyHighlight() {
    floors.forEach((g, i) => g && g.traverse(o => {
      if (!o.isMesh) return;
      if (mode === 'corte' && selected !== null) {
        if (i === selected) o.material = HL;
        else { o.material = o.userData.ghost ||= Object.assign(o.userData.base.clone(), { transparent: true, opacity: 0.18, depthWrite: false }); }
      } else o.material = o.userData.base;
    }));
    floorEls.forEach(li => li.classList.toggle('is-on', mode === 'corte' && +li.dataset.floor === selected));
  }

  function setMode(m) {
    mode = m;
    segBtns.forEach(b => b.classList.toggle('is-on', b.dataset.mode === m));
    house.visible = m === 'lote';
    bld.visible = m !== 'lote';
    floors[0].visible = m === 'corte';
    ground.material.transparent = m === 'corte'; ground.material.opacity = m === 'corte' ? 0.7 : 1;
    lblHouse.classList.toggle('is-hidden', m !== 'lote');
    lblH.classList.toggle('is-hidden', m === 'lote');
    if (m === 'proyecto') { rise = 0; selected = null; }
    if (m === 'corte' && selected === null) selected = 1;
    applyHighlight();
  }
  segBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  floorEls.forEach(li => li.addEventListener('click', () => {
    selected = +li.dataset.floor; controls.autoRotate = false;
    if (mode !== 'corte') setMode('corte'); else applyHighlight();
  }));

  // ---------- Bucle ----------
  const tmp = new THREE.Vector3();
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage); resize();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 }).observe(stage);

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    // animación de crecimiento piso a piso
    if (mode !== 'lote' && rise < 1) rise = Math.min(1, rise + dt * 0.45);
    for (let i = 1; i <= 7; i++) {
      const t = THREE.MathUtils.clamp(rise * 8 - (i - 1), 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      floors[i].scale.y = Math.max(0.001, e);
      floors[i].visible = t > 0;
      // separación vertical en modo "por pisos"
      floors[i].position.y = mode === 'corte' ? (i - 1) * 0.9 : 0;
    }
    frame.visible = mode === 'proyecto' && rise >= 1;
    controls.update();
    renderer.render(scene, camera);
    const w = stage.clientWidth, h = stage.clientHeight;
    labels.forEach(({ el, pos }) => {
      tmp.copy(pos).project(camera);
      el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
      el.style.display = tmp.z > 1 ? 'none' : '';
    });
  }
  setMode('proyecto');
  tick();
}
