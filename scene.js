// The 3D stage: a glass lens with the camera image, and spices that move around it.
// script.js decides WHAT happens, this file only decides how it looks and moves.
import * as THREE from "three";
import { BUILD, spiceMaterial } from "./models.js";
 
const LABELS = Object.keys(BUILD);
const SWARM = 44;                    // small pieces per spice
const RING = 32;                     // places in the ring around the lens while scanning
const VIEW = 6.4;                    // height of the stage in 3D units
const CAM_Z = 12;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
 
// How each big spice is turned towards you
const POSE = {
  komijn: [0.3, 0.5, 0.5], steranijs: [1.05, 0.2, 0.1], sumak: [0.3, 0.4, 0.3],
  kardemom: [0.4, 0.4, 0.5], kruidnagel: [0.5, 0.2, -0.6], sichuan: [0.75, 0.5, 0.1]
};
const SIZE = { komijn: 0.95, steranijs: 1.1, sumak: 0.85, kardemom: 0.95, kruidnagel: 1.05, sichuan: 0.9 };
 
// Half of the length of each big spice, for the measuring line
const REACH = { komijn: 1.02, steranijs: 1.06, sumak: 0.88, kardemom: 1, kruidnagel: 1, sichuan: 0.95 };
 
const ease = (from, to, speed, dt) => from + (to - from) * (1 - Math.exp(-speed * dt));
 
export function createStage({ section, canvas, title, lens, view, measure }) {
  // ---------- Renderer, camera and light ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(VIEW / 2 / CAM_Z)), 1, 0.1, 60);
  camera.position.z = CAM_Z;
 
  // A photo studio with softboxes: you only see it as reflections on the spices
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.2, 0.18, 0.21);
  const softbox = (x, y, z, w, h, power, color) => {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    box.position.set(x, y, z);
    box.lookAt(0, 0, 0);
    studio.add(box);
  };
  softbox(-5, 6, 4, 6, 4, 9, "#fff3e0");
  softbox(7, 1, -3, 3, 8, 13, "#ffe0c0");
  softbox(-7, -1, -4, 3, 8, 9, "#d6dcff");
  softbox(0, -7, 2, 8, 4, 1.2, "#ffffff");
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.03).texture;
 
  const sun = new THREE.DirectionalLight("#fff1dd", 2.6);
  sun.position.set(-2, 4, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.001;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 22 });
  scene.add(sun);
 
  // An invisible wall in the back that only catches shadows
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.ShadowMaterial({ opacity: 0.13 }));
  wall.position.z = -2.6;
  wall.receiveShadow = true;
  scene.add(wall);
 
  // ---------- The spices: one big one and a swarm of small ones each ----------
  const material = spiceMaterial();
  const heroes = {}, swarms = {}, pieces = [];
  LABELS.forEach((label, n) => {
    const hero = new THREE.Mesh(BUILD[label](1.7), material);
    hero.castShadow = hero.receiveShadow = true;
    hero.rotation.set(...POSE[label]);
    hero.userData = { label, n, pos: new THREE.Vector3(0, 0, -2), size: 0.001, turnX: 0, turnY: 0, pose: hero.quaternion.clone() };
    scene.add(hero);
    heroes[label] = hero;
 
    const swarm = new THREE.InstancedMesh(BUILD[label](label === "steranijs" || label === "sichuan" ? 0.42 : 0.6), material, SWARM);
    swarm.castShadow = true;
    swarm.frustumCulled = false;
    scene.add(swarm);
    swarms[label] = swarm;
 
    for (let i = 0; i < SWARM; i++) {
      pieces.push({
        label, n, i, r1: Math.random(), r2: Math.random(), wave: 0, cell: null,
        pos: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, -8), vel: new THREE.Vector3(),
        turn: new THREE.Euler(...POSE[label]), size: 0
      });
    }
  });
 
  // ---------- The lens: metal ring, camera image, glass and a progress ring ----------
  const lensGroup = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: "#e9e4ea", metalness: 1, roughness: 0.16 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.045, 0.075, 28, 120), metal);
  ring.castShadow = true;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.03, 16, 120), new THREE.MeshStandardMaterial({ color: "#1b1320", metalness: 0.6, roughness: 0.35 }));
  const picture = new THREE.CanvasTexture(view);
  picture.colorSpace = THREE.SRGBColorSpace;
  const image = new THREE.Mesh(new THREE.CircleGeometry(0.965, 72), new THREE.MeshBasicMaterial({ map: picture, toneMapped: false }));
  image.position.z = -0.03;
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 64, 24, 0, Math.PI * 2, 0, Math.asin(0.965 / 1.75)),
    new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.04, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.1 }));
  glass.rotation.x = Math.PI / 2;
  glass.position.z = -1.75 * Math.cos(Math.asin(0.965 / 1.75));
  // one little mark per place in the ring, like on a measuring tool
  const marks = [];
  for (let k = 0; k < RING; k++) {
    const a = Math.PI / 2 - (k + 0.5) / RING * Math.PI * 2;
    marks.push(Math.cos(a) * 1.47, Math.sin(a) * 1.47, 0, Math.cos(a) * 1.57, Math.sin(a) * 1.57, 0);
  }
  const ticks = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, opacity: 0, toneMapped: false }));
  ticks.geometry.setAttribute("position", new THREE.Float32BufferAttribute(marks, 3));
  lensGroup.add(ring, lip, image, glass, ticks);
  scene.add(lensGroup);
 
  // ---------- The title: real text from the page, but standing between the spices ----------
  const titleCanvas = document.createElement("canvas");
  let titleTexture = new THREE.CanvasTexture(titleCanvas);
  const titleMat = new THREE.MeshBasicMaterial({ map: titleTexture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const titlePlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), titleMat);
  titlePlane.renderOrder = 2;
  scene.add(titlePlane);
  let titleTodo = true, titleBox = null;
 
  // Finds the lines of the title as the browser placed them, and paints them on a canvas
  function paintTitle() {
    const box = title.getBoundingClientRect(), style = getComputedStyle(title);
    const scale = Math.min(devicePixelRatio, 2), pad = parseFloat(style.fontSize) * 0.3;
    titleCanvas.width = Math.ceil((box.width + pad * 2) * scale);
    titleCanvas.height = Math.ceil((box.height + pad * 2) * scale);
    const ctx = titleCanvas.getContext("2d");
    ctx.scale(scale, scale);
    // in the doubt screen the right half of the title gets the colour of the right half
    const cut = section.getBoundingClientRect().left + W / 2 - box.left + pad;
    const color = ctx.createLinearGradient(cut - 0.5, 0, cut + 0.5, 0);
    color.addColorStop(0, now.inks[0]);
    color.addColorStop(1, now.inks.at(-1));
    ctx.fillStyle = color;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const tight = parseFloat(style.letterSpacing) || 0;
    title.querySelectorAll("span").forEach(word => {
      const r = word.getBoundingClientRect(), m = ctx.measureText(word.textContent);
      const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
      const x = r.left - box.left + pad, y = r.top - box.top + pad + r.height / 2 + (up - down) / 2;
      // letter by letter, because not every browser knows letter-spacing on a canvas
      [...word.textContent].forEach((letter, i) => {
        ctx.fillText(letter, x + ctx.measureText(word.textContent.slice(0, i + 1)).width - ctx.measureText(letter).width + i * tight, y);
      });
    });
    titleTexture.dispose();
    titleTexture = new THREE.CanvasTexture(titleCanvas);
    titleTexture.colorSpace = THREE.SRGBColorSpace;
    titleTexture.anisotropy = 4;
    titleMat.map = titleTexture;
    titleMat.needsUpdate = true;
    const stage = section.getBoundingClientRect();
    titleBox = { x: box.left - stage.left - pad, y: box.top - stage.top - pad, w: box.width + pad * 2, h: box.height + pad * 2 };
  }
 
  // ---------- From pixels on the page to places in 3D ----------
  let W = 1, H = 1, unit = 1;        // unit: how many 3D units one pixel is
  const place = { lens: { x: 0, y: 0, r: 1 }, floor: 0 };
  const toX = px => (px - W / 2) * unit, toY = py => (H / 2 - py) * unit;
 
  function layout() {
    const s = section.getBoundingClientRect();
    if (Math.abs(s.width - W) > 0.5 || Math.abs(s.height - H) > 0.5) {
      W = s.width; H = s.height;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      resize();
    }
    unit = VIEW / H;
    const l = lens.getBoundingClientRect();
    place.lens = { x: toX(l.left + l.width / 2 - s.left), y: toY(l.top + l.height / 2 - s.top), r: l.width / 2 * unit };
    const spot = section.querySelector("#spot").getBoundingClientRect();
    place.spot = { x: toX(spot.left + spot.width / 2 - s.left), y: toY(spot.top + spot.height / 2 - s.top), r: Math.min(spot.width, spot.height) / 2 * unit, w: spot.width / 2 * unit };
  }
  let gridKey = "";
  function checkGrid() {
    const key = [W, H, place.spot.x, place.spot.y, place.spot.r].map(v => v.toFixed(2)).join();
    if (now.mode === "idle" && key !== gridKey) { gridKey = key; buildGrid(); }
  }
  let sharp = Math.min(devicePixelRatio, 2);
  function resize() {
    renderer.setPixelRatio(sharp);
    renderer.setSize(W, H, false);
  }
 
  // ---------- What is going on ----------
  const now = { mode: "idle", spices: [], scores: {}, share: {}, inks: ["#1a0803"] };
  const ink = new THREE.Color("#fff"), inkGoal = new THREE.Color("#fff");
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, wx: 99, wy: 99, down: false, lastX: 0, lastY: 0 };
  let clock = 0;
 
  // At rest the small spices lie in a strict grid, and the lens bends that grid like a real lens
  function buildGrid() {
    const phone = W < 900, s = section.getBoundingClientRect(), spot = section.querySelector("#spot").getBoundingClientRect();
    const step = phone ? W / 7 : Math.max(82, W / 17);
    const left = phone ? 0 : spot.left - s.left, top = phone ? spot.top - s.top + step * 0.15 : step * 0.7, bottom = phone ? spot.bottom - s.top - step * 0.15 : H;
    const cols = Math.ceil((W - left) / step), rows = Math.max(1, Math.round((bottom - top) / step)), rowStep = (bottom - top) / rows;
    const spare = {};
    LABELS.forEach(l => { spare[l] = pieces.filter(p => p.label === l); });
    pieces.forEach(p => { p.cell = null; });
    const { x, y, r } = place.lens;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const cx = toX(left + (i + 0.5) * step), cy = toY(top + (j + 0.5) * rowStep);
      if (Math.hypot(cx - x, cy - y) < r * 1.16) continue;   // no spices behind the lens
      const p = spare[LABELS[(i + j * 2) % 6]].pop();
      if (p) p.cell = { x: cx, y: cy, size: step * unit * 0.36, wave: i * 0.5 + j * 0.35 };
    }
  }
 
  // Divides the ring over the spices: 60% sumac means 60% of the places. Empty places are "nothing"
  function shareRing() {
    let from = 0;
    for (const label of LABELS) {
      const share = now.scores[label] || 0;
      now.share[label] = { first: Math.round(from * RING), last: Math.round((from + share) * RING) };
      from += share;
    }
  }
 
  // Where does a small piece want to be? Fills goal and returns its size
  const goal = new THREE.Vector3();
  function swarmGoal(p) {
    const { x, y, r } = place.lens;
    if (now.mode === "result" || now.mode === "doubt") {
      if (now.mode === "doubt" || p.label !== now.spices[0]) { goal.set(p.pos.x, p.pos.y, -6); return 0; }
      // evenly spaced on two tilted rings around the big spice
      const outer = p.i % 2, count = SWARM / 2, R = place.spot.r * (outer ? 1.36 : 1.14);
      const a = (Math.floor(p.i / 2) + outer / 2) / count * Math.PI * 2 + clock * 0.2;
      goal.set(place.spot.x + Math.cos(a) * R, place.spot.y + Math.sin(a) * R * 0.16 + Math.cos(a) * R * 0.3, 0.9 - Math.sin(a) * R * 0.95);
      return place.spot.r * (outer ? 0.06 : 0.075) * SIZE[p.label];
    }
    if (now.mode === "scan") {
      const { first, last } = now.share[p.label], k = first + p.i;
      if (k >= last) { goal.set(p.pos.x, p.pos.y, -6); return 0; }
      const a = Math.PI / 2 - (k + 0.5) / RING * Math.PI * 2;
      goal.set(x + Math.cos(a) * r * 1.36, y + Math.sin(a) * r * 1.36, 0.15);
      return r * 0.145 * SIZE[p.label];
    }
    if (!p.cell || now.mode === "list") { goal.set(p.pos.x, p.pos.y, -6); return 0; }
    // push every place in the grid outwards, strongest close to the lens
    const dx = p.cell.x - x, dy = p.cell.y - y, d = Math.hypot(dx, dy) || 0.001;
    const out = Math.cbrt(d ** 3 + (r * 0.95) ** 3) / d;
    goal.set(x + dx * out, y + dy * out, 0);
    return p.cell.size * SIZE[p.label] ;
  }
 
  // The same for the big spices
  function heroGoal(h) {
    const { label } = h.userData, k = now.spices.indexOf(label), split = now.mode === "doubt";
    if (k < 0 || (now.mode !== "result" && !split)) { goal.set(place.lens.x, place.lens.y, -3); return 0; }
    goal.set(place.spot.x + (split ? (k ? 0.5 : -0.5) * place.spot.w : 0), place.spot.y, 0.9);
    return (split ? Math.min(place.spot.w * 0.44, place.spot.r * 1.12) : place.spot.r * 0.8) * SIZE[label];
  }
 
  // ---------- Every frame ----------
  const dummy = new THREE.Object3D(), push = new THREE.Vector3(), spot3 = new THREE.Vector3();
  function step(dt) {
    if (!calm) clock += dt;
 
    // the mouse moves the camera a little, so you see the depth
    mouse.sx = ease(mouse.sx, mouse.x, 4, dt);
    mouse.sy = ease(mouse.sy, mouse.y, 4, dt);
    camera.position.set(mouse.sx * 0.5, mouse.sy * 0.35, CAM_Z);
    camera.lookAt(0, 0, 0);
 
    wall.position.z = ease(wall.position.z, now.mode === "result" || now.mode === "doubt" ? -2.2 : -0.5, 4, dt);
 
    // lens
    const L = place.lens;
    lensGroup.scale.setScalar(ease(lensGroup.scale.x, now.mode === "list" ? 0.001 : L.r / 1.12, 5, dt));
    lensGroup.position.x = ease(lensGroup.position.x, L.x, 5, dt);
    lensGroup.position.y = ease(lensGroup.position.y, L.y, 5, dt);
    lensGroup.rotation.set(-mouse.sy * 0.12, mouse.sx * 0.16, 0);
    ticks.material.opacity = ease(ticks.material.opacity, now.mode === "scan" ? 0.55 : 0, 5, dt);
    ticks.material.color.copy(ink);
 
    // big spices
    for (const label of LABELS) {
      const h = heroes[label], u = h.userData;
      const size = heroGoal(h), speed = now.mode === "result" ? 4.5 : 3.5;
      u.pos.set(ease(u.pos.x, goal.x, speed, dt), ease(u.pos.y, goal.y, speed, dt), ease(u.pos.z, goal.z, speed, dt));
      u.size = ease(u.size, size, speed, dt);
      h.visible = u.size > 0.01;
      h.position.copy(u.pos);
      h.scale.setScalar(Math.max(u.size, 0.001));
      // it swings slowly from left to right, until you drag it around yourself
      if (!mouse.down) {
        u.turnY = ease(u.turnY, Math.sin(clock * 0.55 + u.n) * 0.6, 1.4, dt);
        u.turnX = ease(u.turnX, Math.sin(clock * 0.4) * 0.12, 1.4, dt);
      }
      h.quaternion.setFromEuler(dummy.rotation.set(u.turnX, u.turnY, 0)).multiply(u.pose);
    }
 
    // swarm: every piece is pulled to its goal by a spring, and pushed away by the mouse
    for (const label of LABELS) swarms[label].count = 0;
    for (const p of pieces) {
      const size = swarmGoal(p);
      const pull = 14 + p.r1 * 12;
      push.copy(goal).sub(p.pos).multiplyScalar(pull);
      const dx = p.pos.x - mouse.wx, dy = p.pos.y - mouse.wy, d2 = dx * dx + dy * dy;
      if (d2 < 0.7) push.x += dx / (d2 + 0.06) * 2.4, push.y += dy / (d2 + 0.06) * 2.4;
      p.vel.addScaledVector(push, dt).multiplyScalar(Math.exp(-6.5 * dt));
      p.pos.addScaledVector(p.vel, dt);
      p.size = ease(p.size, size, size ? 3 : 5, dt);
      if (p.cell && now.mode === "idle") {
        // in the grid all spices turn together, like one wave
        const want = POSE[p.label][1] + clock * 0.35 + Math.sin(clock * 0.8 + p.cell.wave) * 0.3 - p.turn.y;
        p.turn.y += Math.atan2(Math.sin(want), Math.cos(want)) * (1 - Math.exp(-5 * dt));
        p.turn.x = POSE[p.label][0] + Math.sin(clock * 0.8 + p.cell.wave) * 0.35;
      } else if (!calm) p.turn.y += (0.35 + p.vel.length() * 0.6) * dt;
      if (p.size < 0.004) continue;     // too small to see: don't draw it
      dummy.position.copy(p.pos);
      dummy.rotation.copy(p.turn);
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      swarms[p.label].setMatrixAt(swarms[p.label].count++, dummy.matrix);
    }
    for (const label of LABELS) swarms[label].instanceMatrix.needsUpdate = true;
 
    // title: fades out, gets repainted, comes back
    ink.lerp(inkGoal, 1 - Math.exp(-5 * dt));
    if (titleTodo) {
      titleMat.opacity = Math.max(0, titleMat.opacity - dt * 9);
      if (titleMat.opacity === 0) { paintTitle(); titleTodo = false; titlePlane.position.z = -1.6; }
    } else if (titleBox) {
      titleMat.opacity = Math.min(1, titleMat.opacity + dt * 3);
      titlePlane.position.z = ease(titlePlane.position.z, 0, 5, dt);
      titlePlane.position.x = toX(titleBox.x + titleBox.w / 2);
      titlePlane.position.y = toY(titleBox.y + titleBox.h / 2);
      titlePlane.scale.set(titleBox.w * unit, titleBox.h * unit, 1);
    }
 
    // the measuring line under the big spice
    const h = heroes[now.spices[0]], wide = now.mode === "result" ? place.spot.r * 0.8 * SIZE[now.spices[0]] * REACH[now.spices[0]] * 2 / unit : 0;
    measure.style.width = wide + "px";
    if (h && wide) measure.style.transform = `translate(${(place.spot.x / unit + W / 2 - wide / 2).toFixed(1)}px, ${(H / 2 - (place.spot.y - place.spot.r * 0.98) / unit).toFixed(1)}px)`;
  }
 
  let last = 0, slow = 0, visible = true;
  function frame(time) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) { last = time; return; }
    const real = (time - last) / 1000;
    last = time;
    layout();
    checkGrid();
    step(Math.min(real, 0.05));
    renderer.render(scene, camera);
    // slow phone? then draw fewer pixels
    slow = real > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && sharp > 1) { sharp = Math.max(1, sharp - 0.5); slow = 0; resize(); }
  }
 
  // ---------- Mouse and touch ----------
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  function hit(e) {
    const s = section.getBoundingClientRect();
    pointer.set((e.clientX - s.left) / W * 2 - 1, 1 - (e.clientY - s.top) / H * 2);
    ray.setFromCamera(pointer, camera);
    const found = ray.intersectObjects(LABELS.map(l => { swarms[l].boundingSphere = null; return swarms[l]; }))[0];
    return found ? LABELS.find(l => swarms[l] === found.object) : null;
  }
  section.addEventListener("pointermove", e => {
    const s = section.getBoundingClientRect();
    mouse.x = (e.clientX - s.left) / W * 2 - 1;
    mouse.y = 1 - (e.clientY - s.top) / H * 2;
    mouse.wx = toX(e.clientX - s.left); mouse.wy = toY(e.clientY - s.top);
    if (mouse.down) {
      for (const label of now.spices) {
        heroes[label].userData.turnY += (e.clientX - mouse.lastX) * 0.012;
        heroes[label].userData.turnX += (e.clientY - mouse.lastY) * 0.012;
      }
      mouse.lastX = e.clientX; mouse.lastY = e.clientY;
    } else if (e.pointerType === "mouse") {
      section.style.cursor = e.target.closest("button, a") ? "" : now.spices.length ? "grab" : now.mode === "idle" && hit(e) ? "pointer" : "";
    }
  });
  section.addEventListener("pointerdown", e => { mouse.down = true; mouse.lastX = e.clientX; mouse.lastY = e.clientY; });
  addEventListener("pointerup", () => { mouse.down = false; });
  addEventListener("pointercancel", () => { mouse.down = false; });
  section.addEventListener("pointerleave", () => { mouse.wx = 99; mouse.x = mouse.y = 0; });
  section.addEventListener("click", e => {
    if (e.target.closest("button, a") || now.mode !== "idle") return;
    const label = hit(e);
    if (label) section.dispatchEvent(new CustomEvent("spice", { detail: label }));
  });
 
  // ---------- Small portraits of each spice, for the buttons and the recipes ----------
  function portraits() {
    const pictures = {}, hidden = [lensGroup, titlePlane, wall, ...Object.values(swarms), ...Object.values(heroes)];
    hidden.forEach(o => { o.visible = false; });
    renderer.setPixelRatio(1);
    renderer.setSize(320, 320, false);
    const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 50);
    cam.position.z = 6.6;
    for (const label of LABELS) {
      const h = heroes[label];
      h.visible = true;
      h.position.set(0, 0, 0);
      h.scale.setScalar(SIZE[label] * 0.98);
      renderer.render(scene, cam);
      pictures[label] = canvas.toDataURL("image/png");
      h.visible = false;
    }
    hidden.forEach(o => { o.visible = true; });
    return pictures;
  }
  const pictures = portraits();
  W = H = 1;
  layout();
  lensGroup.position.set(place.lens.x, place.lens.y, 0);
  lensGroup.scale.setScalar(place.lens.r / 1.3);
  shareRing();
  checkGrid();
  if (calm) for (let i = 0; i < 120; i++) step(0.05);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(section);
  requestAnimationFrame(frame);
 
  return {
    pictures,
    // mode: "idle", "scan", "result" or "doubt"; spices: which ones are in the picture
    show(mode, spices, inks) {
      now.mode = mode; now.spices = spices; now.inks = inks;
      inkGoal.set(inks[0]);
      if (mode === "result" || mode === "doubt") {
        // a burst out of the lens
        for (const p of pieces) if (spices.includes(p.label)) {
          const a = p.i / SWARM * Math.PI * 2;
          p.pos.set(place.lens.x, place.lens.y, 0);
          p.vel.set(Math.cos(a), Math.sin(a), p.r2 - 0.5).multiplyScalar(14 + p.r1 * 8);
        }
      }
    },
    scores(scores) { now.scores = scores; shareRing(); },
    title() { titleTodo = true; },
    picture() { picture.needsUpdate = true; }
  };
}
 
