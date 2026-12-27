// Small spices that float around the lens and move away from your mouse or finger.
// They are real photos (pieces.webp: one row per spice, six pieces in every row).
// This file puffs every photo up like a cushion, so it gets real depth and can tilt in the light.
// script.js says WHICH spices to show. Without this file the page works too, then you just see none.

const ROWS = ["komijn", "steranijs", "sumak", "kardemom", "kruidnagel", "sichuan"]; // the rows of pieces.webp
const PER_ROW = 6;
const COUNT = 12;          // pieces in the ring
const DISTANCE = 1.69;     // from the middle of the lens. 1 = the edge of the lens
const SIZE = 0.16;         // of one piece, compared to the lens
const REACH = 0.9;         // how close the mouse has to be
const PUSH = 0.55;         // how far a piece moves away
const TURN = 0.045;        // how fast the ring turns
const VIEW = 2.4;          // the canvas is 2.4 times as wide as the lens, see #swarm in style.css
const GRID = 40;           // every photo becomes a cushion of 40 by 40 little squares

// Star anise is really bigger than a cumin seed, but not as much as here in real life
const BIG = { komijn: 0.85, steranijs: 1.6, sumak: 0.72, kardemom: 1.2, kruidnagel: 1.2, sichuan: 0.8 };
const DEEP = { komijn: 0.9, steranijs: 0.8, sumak: 0.85, kardemom: 0.8, kruidnagel: 0.9, sichuan: 0.6 };

// The program for the graphics chip: turn the cushion, then paint the photo on it.
// The light in the photo stays, it only gets a little brighter or darker when a side turns to the light
const CORNERS = `#version 300 es
  in vec3 place; in vec3 side;
  uniform mat3 turn; uniform vec4 spot; uniform vec2 tile;
  out vec2 onPhoto; out float light;
  void main() {
    vec3 sun = normalize(vec3(-0.5, 0.75, 0.6)), at = turn * place * spot.z;
    onPhoto = (tile + vec2(place.x, -place.y) * 0.5 + 0.5) / 6.0;
    light = dot(turn * side, sun) - dot(side, sun);
    gl_Position = vec4(at.xy + spot.xy, -at.z * 0.5, 1.0);
  }`;
const PAINT = `#version 300 es
  precision mediump float;
  in vec2 onPhoto; in float light;
  uniform sampler2D photo;
  out vec4 color;
  void main() {
    color = texture(photo, onPhoto);
    if (color.a < 0.02) discard;
    color.rgb = min(color.rgb * (1.0 + clamp(light * 0.3, -0.16, 0.14)), color.a);
  }`;

function createSwarm(canvas) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  let image = null, shapes = [], cushions = [], find = {};

  // ---------- From photo to cushion ----------
  // Inside the outline of the spice the height grows towards the middle, like a blown up balloon
  function puffUp(alpha, row, column, deep) {
    const wide = GRID * PER_ROW, n = GRID + 1;
    const inside = [], air = new Float32Array(n * n);
    for (let y = 1; y < GRID; y++) for (let x = 1; x < GRID; x++) {
      if (alpha[((row * GRID + y) * wide + column * GRID + x) * 4 + 3] > 110) inside.push(y * n + x);
    }
    for (let round = 0; round < 160; round++) {
      for (const i of inside) air[i] = (air[i - 1] + air[i + 1] + air[i - n] + air[i + n]) / 4 + 0.5;
    }
    const step = 2 / GRID, height = air.map(value => (Math.sqrt(value + 9) - 3) * step * deep);
    const middle = Math.max(...height) * 0.4;
    const corners = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const h = (dx, dy) => height[Math.min(n - 1, Math.max(0, y + dy)) * n + Math.min(n - 1, Math.max(0, x + dx))];
      const sx = (h(-1, 0) - h(1, 0)) / (2 * step), sy = (h(0, 1) - h(0, -1)) / (2 * step), long = Math.hypot(sx, sy, 1);
      corners.push(x * step - 1, 1 - y * step, h(0, 0) - middle, sx / long, sy / long, 1 / long);
    }
    return new Float32Array(corners);
  }

  // Sends everything to the graphics chip. Again when the phone threw it away to save memory
  function setUp() {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PAINT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    for (const name of ["turn", "spot", "tile"]) find[name] = gl.getUniformLocation(program, name);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const squares = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const i = y * (GRID + 1) + x, under = i + GRID + 1;
      squares.push(i, under, i + 1, i + 1, under, under + 1);
    }
    const order = gl.createBuffer(), place = gl.getAttribLocation(program, "place"), side = gl.getAttribLocation(program, "side");
    cushions = shapes.map(row => row.map(shape => {
      const cushion = gl.createVertexArray();
      gl.bindVertexArray(cushion);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(side);
      gl.vertexAttribPointer(side, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
      return cushion;
    }));
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(squares), gl.STATIC_DRAW);
  }

  // ---------- The pieces ----------
  const random = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); }; // always the same
  const pieces = Array.from({ length: COUNT }, (_, i) => ({
    i, label: null, wish: null,
    out: 0, speed: 0, wait: 0,                          // out: 0 = behind the lens, 1 = in its place
    angle: (i + (random(i, 1) - 0.5) * 0.34) / COUNT * Math.PI * 2,
    far: 1 + (random(i, 2) - 0.5) * 0.17,
    big: 0.86 + random(i, 3) * 0.3,
    turn: random(i, 4) * Math.PI * 2, spin: 0,          // turning flat, like a hand of a clock
    drift: (random(i, 5) < 0.5 ? -1 : 1) * (0.05 + random(i, 6) * 0.08),
    x: 0, y: 0, vx: 0, vy: 0                            // x and y: how far it is pushed away
  }));

  let ring = 0, turning = TURN, clock = 0;
  const pointer = { x: 0, y: 0, on: false };

  // One spice: a ring of that spice. Two: each on its own half of the band. More: mixed. None: all go in
  function show(labels) {
    const band = document.getElementById("band"), upright = band.offsetHeight > band.offsetWidth; // as on a laptop
    turning = labels.length === 2 ? 0 : TURN;
    for (const p of pieces) {
      const a = p.angle + ring, second = upright ? Math.sin(a) < 0 : Math.cos(a) > 0;
      p.wish = labels.length === 2 ? labels[second ? 1 : 0] : labels.length ? labels[p.i % labels.length] : null;
      p.wait = p.label === p.wish ? 0 : random(p.i, 7) * 0.18;
    }
    wake();
  }

  // ---------- Every frame ----------
  function step(dt) {
    clock += dt;
    ring += turning * dt;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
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
        const near = Math.max(0, 1 - d / REACH), power = near * near * (3 - 2 * near);
        pushX = dx / d * power * PUSH;
        pushY = dy / d * power * PUSH;
        p.spin += power * dt * 9 * Math.sign(p.drift);
      }
      p.vx += ((pushX - p.x) * 90 - p.vx * 11) * dt;
      p.vy += ((pushY - p.y) * 90 - p.vy * 11) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin *= Math.exp(-1.6 * dt);
      p.turn += (p.drift + p.spin) * dt;

      // It rocks slowly, and leans over when it moves fast
      const lean = value => Math.max(-0.45, Math.min(0.45, value));
      const tiltX = Math.sin(clock * 0.55 + p.i * 1.7) * 0.3 - lean(p.vy * 0.5);
      const tiltY = Math.sin(clock * 0.43 + p.i * 2.9) * 0.3 + lean(p.vx * 0.5);
      paint(p, homeX + p.x, homeY + p.y, tiltX, tiltY);
    }
  }

  function paint(p, x, y, tiltX, tiltY) {
    const [cx, sx, cy, sy, cz, sz] = [tiltX, tiltY, p.turn].flatMap(a => [Math.cos(a), Math.sin(a)]);
    const row = ROWS.indexOf(p.label), column = (p.i * 5 + (p.i / PER_ROW | 0)) % PER_ROW;
    gl.uniformMatrix3fv(find.turn, false, [
      cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz,
      -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz,
      sy, -sx * cy, cx * cy]);
    gl.uniform4f(find.spot, x / VIEW, y / VIEW, SIZE * p.big * BIG[p.label] * Math.min(1, p.out) / VIEW, 0);
    gl.uniform2f(find.tile, column, row);
    gl.bindVertexArray(cushions[row][column]);
    gl.drawElements(gl.TRIANGLES, GRID * GRID * 6, gl.UNSIGNED_SHORT, 0);
  }

  let last = 0, running = false, visible = true;
  function frame(now) {
    running = false;
    if (!visible || !image || gl.isContextLost()) return;
    const dt = Math.min((now - last) / 1000, 0.034);
    last = now;
    const side = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2.5));
    if (canvas.width !== side) {
      canvas.width = canvas.height = side;
      gl.viewport(0, 0, side, side);
    }
    step(calm ? 0.034 : dt);
    // Nothing to see, or nothing moves? Then stop drawing, that saves battery
    const busy = pieces.some(p => p.wait > 0 || p.label !== p.wish || (p.label && p.out < 0.02));
    running = busy || (!calm && pieces.some(p => p.label));
    if (running) requestAnimationFrame(frame);
  }
  function wake() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // ---------- Mouse and finger ----------
  let timer;
  function point(event) {
    const box = canvas.getBoundingClientRect(), unit = VIEW * 2 / box.width;
    pointer.x = (event.clientX - box.left - box.width / 2) * unit;
    pointer.y = (box.top + box.height / 2 - event.clientY) * unit;
    pointer.on = true;
    clearTimeout(timer);
  }
  function away(event) {
    if (event.type === "pointerup" && event.pointerType === "mouse") return;
    timer = setTimeout(() => { pointer.on = false; }, event.pointerType === "touch" ? 350 : 0); // a short tap also counts
  }

  if (!gl) return { show() {}, async load() {} }; // a very old phone: no floating spices
  addEventListener("pointermove", point);
  addEventListener("pointerdown", point);
  addEventListener("pointerup", away);
  addEventListener("pointercancel", away);
  document.documentElement.addEventListener("pointerleave", away);
  addEventListener("resize", wake);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(canvas);
  canvas.addEventListener("webglcontextlost", event => event.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { setUp(); canvas.width = 0; wake(); });

  async function load(url) {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const small = document.createElement("canvas");
    small.width = small.height = GRID * PER_ROW;
    const pen = small.getContext("2d", { willReadFrequently: true });
    pen.drawImage(photo, 0, 0, small.width, small.height);
    const alpha = pen.getImageData(0, 0, small.width, small.height).data;
    for (const [row, label] of ROWS.entries()) {
      shapes.push(Array.from({ length: PER_ROW }, (_, column) => puffUp(alpha, row, column, DEEP[label])));
      await new Promise(done => setTimeout(done, 30)); // a short break, so the page keeps moving
    }
    image = photo;
    setUp();
    wake();
  }
  return { show, load };
}
