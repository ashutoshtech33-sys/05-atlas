import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
const P = JSON.parse(document.getElementById('project-data').textContent);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, .1, 100); camera.position.set(0, 0, 7);
const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(3, 5, 4); scene.add(key);
const rim = new THREE.DirectionalLight('#C9D2FF', 1.2); rim.position.set(-4, 1, -3); scene.add(rim);
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .3, metalness: .02, clearcoat: 1, clearcoatRoughness: .14, ...o });
const builders = {
  orbit(g, c) {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(.62, 64, 64), phys(c)));
    g.userData.sats = [];
    [[1.1, .9], [1.45, -.5]].forEach(([r, tilt], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 16, 128), phys('#F1F1F4', { metalness: 1, roughness: .16 }));
      ring.rotation.x = Math.PI / 2 + tilt * .5; ring.rotation.y = tilt; g.add(ring);
      for (let k = 0; k < 2; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 24), phys(k ? '#3D5AFE' : '#FFFFFF')); s.userData = { r, ph: k * Math.PI + i, sp: .6 - i * .2, rot: ring.rotation.clone() }; g.add(s); g.userData.sats.push(s); }
    });
  },
  lumen(g, c) {
    g.userData.bars = [];
    for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.11, 1, 8, 20), phys(i === 5 ? '#FFFFFF' : c)); m.position.x = (i - 5) * .3; g.add(m); g.userData.bars.push(m); }
  },
  verity(g, c) {
    const pts = [[0, 0, 0], [.9, .5, .2], [-.8, .6, -.2], [.7, -.7, .3], [-.9, -.5, .1], [0, 1.1, -.3], [.1, -1.1, -.2], [1.5, -.1, -.3], [-1.5, .1, .2]].map(a => new THREE.Vector3(...a));
    const link = phys('#F1F1F4', { metalness: 1, roughness: .2 });
    [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [3, 6], [4, 6], [1, 7], [3, 7], [2, 8], [4, 8]].forEach(([a, b]) => {
      const A = pts[a], B = pts[b], len = A.distanceTo(B);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, len, 10), link);
      m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(m);
    });
    g.userData.hot = [];
    pts.forEach((p, i) => { const hot = i === 7 || i === 4; const m = new THREE.Mesh(new THREE.SphereGeometry(i ? .17 : .3, 32, 32), phys(hot ? '#FF6B2C' : i ? '#FFFFFF' : c)); m.position.copy(p); g.add(m); if (hot) g.userData.hot.push(m); });
  },
  prism(g, c) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 1.5, 3, 1), phys(c, { iridescence: 1, iridescenceIOR: 1.6, roughness: .08, transparent: true, opacity: .92 }));
    p.rotation.x = Math.PI / 2; p.rotation.z = .3; g.add(p);
    g.userData.cubes = [];
    ['#FF8FB8', '#F4E27A', '#8EE6C4', '#3D5AFE'].forEach((col, i) => { const m = new THREE.Mesh(new RoundedBoxGeometry(.34, .34, .34, 3, .08), phys(col)); m.userData.i = i; g.add(m); g.userData.cubes.push(m); });
  },
  atlas(g, c) {
    const geo = new THREE.IcosahedronGeometry(.8, 24), pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = v.clone().normalize(); const h = 1 + .07 * Math.sin(n.x * 7) * Math.cos(n.y * 6 + n.z * 4); v.copy(n).multiplyScalar(.8 * h); pos.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, phys(c, { roughness: .4 })));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .05, 16, 128), phys('#F1F1F4', { metalness: 1, roughness: .16 })); ring.rotation.x = 1.25; ring.rotation.y = .3; g.add(ring);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 32), phys('#FFFFFF')); g.add(moon); g.userData.moon = moon;
  }
};

const g = new THREE.Group(); builders[P.id](g, P.color); g.scale.setScalar(1.05); g.position.y = .75; scene.add(g);
const fit = () => { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
fit(); addEventListener('resize', fit);
let rx = .15, ry = 0, vy = .004, drag = false, lx = 0, ly = 0;
canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; vy = (e.clientX - lx) * .006; rx += (e.clientY - ly) * .004; lx = e.clientX; ly = e.clientY; });
canvas.addEventListener('pointerup', () => { drag = false; });
function frame(ms) {
  const t = ms * .001, u = g.userData, id = P.id;
  if (!drag) vy += (.004 - vy) * .03;
  ry += reduce ? 0 : vy; g.rotation.set(rx, ry, 0);
  if (id === 'orbit') u.sats.forEach(s => { const a = t * s.userData.sp + s.userData.ph; s.position.set(Math.cos(a) * s.userData.r, Math.sin(a) * s.userData.r, 0).applyEuler(s.userData.rot); });
  if (id === 'lumen') u.bars.forEach((b, k) => { const x = (k - 5) / 5; b.scale.y = .25 + Math.abs(Math.sin(t * 2.2 + k * .7)) * (1.3 - x * x); });
  if (id === 'verity') u.hot.forEach((m, k) => m.scale.setScalar(1 + .25 * Math.sin(t * 3 + k * 2)));
  if (id === 'prism') u.cubes.forEach(m => { const a = (m.userData.i - 1.5) * .45; m.position.set(1.25 + Math.sin(t + m.userData.i) * .08, a * 1.3, 0); m.rotation.set(t * .6 + m.userData.i, t * .4, 0); });
  if (id === 'atlas') u.moon.position.set(Math.cos(t * .7) * 1.25, Math.sin(t * .7) * .4, Math.sin(t * .7) * 1.1);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);
