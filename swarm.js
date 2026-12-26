// Small 3D spices that float around the lens and move away from your mouse or finger.
// script.js says WHICH spices to show, this file only draws and moves them.
// The page also works without this file: then you simply see no floating spices.
import * as THREE from "three";
import { BUILD, spiceMaterial } from "./models.js";

const COUNT = 12;          // pieces in the ring
const DISTANCE = 1.6;      // from the middle of the lens. 1 = the edge of the lens
const SIZE = 0.16;         // of one piece, compared to the lens
const REACH = 0.9;         // how close the mouse has to be
const PUSH = 0.55;         // how far a piece moves away
const TURN = 0.05;         // how fast the ring turns

const LABELS = Object.keys(BUILD);
const FIT = { komijn: 1, steranijs: 1.15, sumak: 0.8, kardemom: 1, kruidnagel: 1.1, sichuan: 0.85 };
const VIEW = 2.4;          // the canvas is 2.4 times as wide as the lens, see #swarm in style.css
const CAMERA = 14;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createSwarm(canvas) {
  // ---------- Renderer, camera and light ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(VIEW / CAMERA)), 1, 0.1, 60);
  camera.position.z = CAMERA;

  // A photo studio with softboxes: you only see it as reflections
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.5, 0.5, 0.5);
  for (const [x, y, z, w, h, power] of [[-5, 6, 4, 6, 4, 8], [7, 1, -3, 3, 8, 8], [-7, -1, -4, 3, 8, 6]]) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff").multiplyScalar(power), side: THREE.DoubleSide }));
    box.position.set(x, y, z);
    box.lookAt(0, 0, 0);
    studio.add(box);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.03).texture;
  const sun = new THREE.DirectionalLight("#fff", 2.2);
  sun.position.set(-3, 5, 8);
  scene.add(sun);

  // ---------- The pieces ----------
  const material = spiceMaterial(), meshes = {};
  for (const label of LABELS) {
    const mesh = new THREE.InstancedMesh(BUILD[label](0.7), material, COUNT);
    mesh.frustumCulled = false;
    scene.add(mesh);
    meshes[label] = mesh;
  }
  const random = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); }; // always the same
  const pieces = Array.from({ length: COUNT }, (_, i) => ({
    i, label: null, wish: null,
    out: 0, speed: 0, wait: 0,                          // out: 0 = behind the lens, 1 = in its place
    angle: (i + (random(i, 1) - 0.5) * 0.3) / COUNT * Math.PI * 2,
    far: 1 + (random(i, 2) - 0.5) * 0.14,
    big: 0.82 + random(i, 3) * 0.36,
    turn: [random(i, 4) * 6, random(i, 5) * 6, random(i, 6) * 6],
    spin: 0, x: 0, y: 0, vx: 0, vy: 0                   // x and y: how far it is pushed away
  }));

  let ring = 0, turning = TURN, clock = 0;
  const pointer = { x: 0, y: 0, on: false };

  // One spice: a ring of that spice. Two: each on its own half of the band. More: mixed. None: all go in
  function show(labels) {
    const upright = matchMedia("(min-width: 56rem)").matches;   // on a laptop the band stands upright
    turning = labels.length === 2 ? 0 : TURN;
    for (const p of pieces) {
      const a = p.angle + ring, second = upright ? Math.sin(a) < 0 : Math.cos(a) > 0;
      p.wish = labels.length === 2 ? labels[second ? 1 : 0] : labels.length ? labels[p.i % labels.length] : null;
      p.wait = p.label === p.wish ? 0 : random(p.i, 7) * 0.18;
    }
    wake();
  }

  // ---------- Every frame ----------
  const dummy = new THREE.Object3D();
  function step(dt) {
    clock += dt;
    ring += turning * dt;
    for (const label of LABELS) meshes[label].count = 0;
    for (const p of pieces) {
      // A piece that has to become another spice first goes in, and comes out as the new one
      if (p.label !== p.wish && (!p.label || p.out < 0.05)) p.label = p.wish;
      const goal = p.label && p.label === p.wish ? 1 : 0;
      if (p.wait > 0) p.wait -= dt;
      else if (calm) p.out = goal;
      else {
        p.speed += ((goal - p.out) * 70 - p.speed * (goal ? 12 : 17)) * dt;
        p.out = Math.max(0, p.out + p.speed * dt);
      }
      if (!p.label || p.out < 0.02) continue;

      const a = p.angle + ring + (1 - p.out) * 1.1;             // a small swirl on the way in and out
      const far = DISTANCE * p.far * p.out + Math.sin(clock * 0.7 + p.i * 2) * 0.025;
      const homeX = Math.cos(a) * far, homeY = Math.sin(a) * far;

      // Pushed away by the pointer, pulled back by a spring
      let pushX = 0, pushY = 0;
      if (pointer.on && !calm) {
        const dx = homeX - pointer.x, dy = homeY - pointer.y, d = Math.hypot(dx, dy) || 0.01;
        const power = Math.max(0, 1 - d / REACH) ** 2 * (3 - 2 * Math.max(0, 1 - d / REACH));
        pushX = dx / d * power * PUSH;
        pushY = dy / d * power * PUSH;
        p.spin += power * dt * 14;
      }
      p.vx += ((pushX - p.x) * 90 - p.vx * 11) * dt;
      p.vy += ((pushY - p.y) * 90 - p.vy * 11) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin *= Math.exp(-1.6 * dt);
      p.turn[0] += (0.16 + p.spin * 1.2) * dt;
      p.turn[1] += (0.22 + p.spin) * dt;

      dummy.position.set(homeX + p.x, homeY + p.y, 0);
      dummy.rotation.set(...p.turn);
      dummy.scale.setScalar(SIZE * p.big * FIT[p.label] * Math.min(1, p.out));
      dummy.updateMatrix();
      const mesh = meshes[p.label];
      mesh.setMatrixAt(mesh.count++, dummy.matrix);
    }
    for (const label of LABELS) meshes[label].instanceMatrix.needsUpdate = true;
  }

  let width = 0, last = 0, running = false, visible = true;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (canvas.clientWidth !== width) {
      width = canvas.clientWidth;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(width, width, false);
    }
    step(calm ? 0.034 : dt);
    renderer.render(scene, camera);
    // Nothing to see, or nothing moves? Then stop drawing, that saves battery
    const busy = pieces.some(p => p.wait > 0 || p.label !== p.wish || (p.label && p.out < 0.02));
    running = visible && (busy || (!calm && pieces.some(p => p.label)));
    if (running) requestAnimationFrame(frame);
  }
  function wake() {
    if (running || !visible) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);

  // ---------- Mouse and finger ----------
  function point(event) {
    const box = canvas.getBoundingClientRect(), unit = VIEW * 2 / box.width;
    pointer.x = (event.clientX - box.left - box.width / 2) * unit;
    pointer.y = (box.top + box.height / 2 - event.clientY) * unit;
    pointer.on = true;
    clearTimeout(timer);
  }
  let timer;
  function away(event) {
    if (event.type === "pointerup" && event.pointerType === "mouse") return;
    timer = setTimeout(() => { pointer.on = false; }, event.pointerType === "touch" ? 350 : 0); // a short tap also counts
  }
  addEventListener("pointermove", point);
  addEventListener("pointerdown", point);
  addEventListener("pointerup", away);
  addEventListener("pointercancel", away);
  document.documentElement.addEventListener("pointerleave", away);
  addEventListener("resize", wake);

  return { show };
}
