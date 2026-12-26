// The six spices as 3D models, made with formulas instead of downloaded files.
// Every function returns a shape around (0,0,0) that is about 2 units long.
import * as THREE from "three";
 
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = hex => new THREE.Color(hex).toArray();
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
 
// Soft random bumps: the same input always gives the same value, from -1 to 1
function hash(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const layer = k => mix(
    mix(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), u),
    mix(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), u), v);
  return mix(layer(0), layer(1), w);
}
const rough = (x, y, z) => noise(x, y, z) * 0.6 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;
 
// Turns a formula into a mesh. shape(u, v) gives { p: position, c: colour, g: gloss }.
// gloss 1 = matte, lower = shinier. closed = the left and right edge touch.
function surface(cols, rows, closed, shape) {
  const position = [], color = [], gloss = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const { p, c, g = 1 } = shape(i / cols, j / rows);
      position.push(...p); color.push(...c); gloss.push(g); uv.push(g < 0.3 ? 0 : i / cols * 2, g < 0.3 ? 0 : j / rows * 2); // very shiny parts get no grain
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute("gloss", new THREE.Float32BufferAttribute(gloss, 1));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  if (closed) {
    // give both sides of the seam the same direction, so you don't see a line
    const n = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= rows; j++) {
      const l = j * (cols + 1), r = l + cols;
      a.fromBufferAttribute(n, l).add(b.fromBufferAttribute(n, r)).normalize();
      n.setXYZ(l, a.x, a.y, a.z); n.setXYZ(r, a.x, a.y, a.z);
    }
  }
  return geo;
}
 
// Glues several meshes together into one
function join(parts) {
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["color", 3], ["gloss", 1], ["uv", 2]]) {
    const all = [];
    parts.forEach(g => { for (const v of g.attributes[name].array) all.push(v); });
    out.setAttribute(name, new THREE.Float32BufferAttribute(all, size));
  }
  const index = [];
  let start = 0;
  parts.forEach(g => { for (const i of g.index.array) index.push(i + start); start += g.attributes.position.count; });
  out.setIndex(index);
  return out;
}
 
const ball = (cols, rows, r, c, g, dent = 0) => surface(cols, rows, true, (u, v) => {
  const a = u * TAU, b = v * Math.PI;
  const d = [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)];
  const k = 1 + dent * rough(d[0] * 2, d[1] * 2, d[2] * 2);
  return { p: d.map((x, i) => x * r[i] * k), c, g };
});
 
// ---------- Cumin: a thin, bent seed with pale ridges ----------
function cumin(q) {
  const dark = rgb("#6a4319"), light = rgb("#d9ac62"), tip = rgb("#8b6a3a");
  return surface(Math.round(36 * q), Math.round(40 * q), true, (u, v) => {
    const a = u * TAU, t = v * 2 - 1;
    const ridge = Math.pow(Math.abs(Math.cos(a * 4.5)), 1.3);
    const body = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.75);
    const r = 0.235 * body * (0.8 + 0.24 * ridge) + 0.012 * (1 - Math.abs(t));
    const wob = rough(t * 4, Math.cos(a) * 1.5, Math.sin(a) * 1.5);
    return {
      p: [t * 1.02, Math.cos(a) * r + 0.17 * (1 - t * t) - 0.09 + wob * 0.012, Math.sin(a) * r * 0.86 + 0.05 * Math.sin(t * 2.2)],
      c: blend(blend(dark, light, ridge * 0.95 + wob * 0.25), tip, smooth(0.8, 1, Math.abs(t))),
      g: 0.85
    };
  });
}
 
// ---------- Cardamom: a papery pod with three sides ----------
function cardamom(q) {
  const deep = rgb("#4c6a1c"), pale = rgb("#a9bf5e"), straw = rgb("#a88548");
  const pod = surface(Math.round(60 * q), Math.round(40 * q), true, (u, v) => {
    const a = u * TAU, t = v * 2 - 1;
    const line = Math.pow(Math.abs(Math.cos(a * 10.5 + Math.sin(t * 2) * 0.35)), 1.4);
    const body = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 0.99), 2.1)), 0.62) * mix(1.04, 0.86, smooth(-0.2, 1, t));
    const side = 1 + 0.1 * Math.cos(3 * a);
    const crease = 1 - 0.1 * Math.pow(Math.max(0, Math.cos(1.5 * a + Math.PI / 2)), 40);
    const wob = rough(t * 2.6 + 3, Math.cos(a) * 1.3, Math.sin(a) * 1.3);
    const r = 0.46 * body * side * crease * (0.955 + 0.05 * line) * (1 + 0.07 * wob);
    return {
      p: [t * 1.0, Math.cos(a) * r + 0.03 * wob, Math.sin(a) * r],
      c: blend(blend(deep, pale, 0.25 + line * 0.55 + wob * 0.55), straw, smooth(0.78, 1, Math.abs(t)) * 0.9 + smooth(0.25, 0.7, wob) * 0.35),
      g: 0.95
    };
  });
  const stalk = surface(Math.round(10 * q), 3, true, (u, v) => {
    const a = u * TAU, r = mix(0.05, 0.035, v);
    return { p: [-0.96 - v * 0.16, Math.cos(a) * r, Math.sin(a) * r], c: straw };
  });
  return join([pod, stalk]);
}
 
// ---------- Clove: a nail with four teeth and a round bud ----------
function clove(q) {
  const dark = rgb("#2b120a"), warm = rgb("#6a3519"), bud = rgb("#a2602f");
  const stem = surface(Math.round(28 * q), Math.round(34 * q), true, (u, v) => {
    const a = u * TAU, square = 1 + 0.07 * Math.cos(4 * a);
    const wob = rough(Math.cos(a) * 2, v * 6, Math.sin(a) * 2);
    let r = mix(0.095, 0.2, smooth(0, 0.75, v)) * square + 0.05 * smooth(0.7, 0.95, v);
    r *= 1 - smooth(0.965, 1, v) * 0.55;
    if (v < 0.03) r *= Math.sqrt(v / 0.03);
    return { p: [Math.cos(a) * r * (1 + wob * 0.14), v * 1.5 - 1.05, Math.sin(a) * r * (1 + wob * 0.14)], c: blend(dark, warm, 0.45 + wob * 0.9), g: 0.8 };
  });
  const teeth = [0, 1, 2, 3].map(k => surface(Math.round(10 * q), Math.round(12 * q), true, (u, v) => {
    const a = u * TAU, dir = k * TAU / 4, w = 0.19 * Math.pow(1 - v * v, 0.75) + 0.004, th = 0.08 * (1 - v * 0.75);
    const out = 0.15 + 0.2 * v + 0.14 * v * v, up = 0.33 + 0.33 * v - 0.02 * v * v;
    const side = Math.cos(a) * w, thick = Math.sin(a) * th;
    const wob = noise(v * 5 + k * 3, side * 9, thick * 9);
    const rad = out - thick * 0.7;
    return {
      p: [Math.cos(dir) * rad - Math.sin(dir) * side, up + thick * 0.8, Math.sin(dir) * rad + Math.cos(dir) * side],
      c: blend(dark, warm, 0.5 + 0.5 * v + wob * 0.4), g: 0.8
    };
  }));
  const head = surface(Math.round(28 * q), Math.round(18 * q), true, (u, v) => {
    const a = u * TAU, b = v * Math.PI;
    const fold = Math.pow(Math.abs(Math.cos(2 * a)), 24) * Math.sin(b);
    const r = 0.27 * (1 - 0.08 * fold) * (1 + 0.04 * noise(Math.cos(a) * 3, v * 5, Math.sin(a) * 3));
    return { p: [Math.sin(b) * Math.cos(a) * r, 0.62 - Math.cos(b) * r * 0.95, Math.sin(b) * Math.sin(a) * r], c: blend(bud, dark, fold * 0.6), g: 0.75 };
  });
  return join([stem, ...teeth, head]);
}
 
// ---------- Star anise: eight open boats, each with a shiny seed ----------
function starAnise(q) {
  const bark = rgb("#5b2611"), rust = rgb("#a3542a"), inside = rgb("#c98650"), seed = rgb("#5e2409");
  const parts = [];
  for (let k = 0; k < 8; k++) {
    const dir = k * TAU / 8 + hash(k, 1, 2) * 0.05, len = 1 + hash(k, 5, 1) * 0.1, open = 1 + hash(k, 3, 3) * 0.3;
    const place = (s, side, up) => {
      const out = 0.05 + s * 0.95 * len;
      return [Math.cos(dir) * out - Math.sin(dir) * side, up, Math.sin(dir) * out + Math.cos(dir) * side];
    };
    const width = s => 0.2 * Math.pow(Math.sin(Math.PI * clamp(Math.pow(s, 0.8) * 0.94 + 0.05)), 0.85) + 0.012;
    const depth = s => 0.3 * Math.pow(Math.sin(Math.PI * clamp(s * 0.86 + 0.1)), 0.8) + 0.02;
    const lift = s => 0.16 * s * s * s;
    const shell = inner => surface(Math.round(16 * q), Math.round(18 * q), false, (u, v) => {
      // u runs from one lip, under the boat, to the other lip
      const s = v, a = mix(-1, 1, inner ? 1 - u : u) * (Math.PI * 0.5 + 0.85);
      const lips = 0.35 + 0.65 * smooth(0.02, 0.3, s) * open;
      const k2 = inner ? 0.8 : 1;
      const wob = rough(s * 5 + k * 7, a * 1.2, inner ? 5 : 1);
      const w = width(s) * k2 * (1 + wob * 0.1), d = depth(s) * k2;
      const curl = Math.abs(a) > Math.PI / 2 ? 1 - (1 - Math.cos(Math.abs(a) - Math.PI / 2)) * (1.6 - lips) : 1;
      return {
        p: place(s, Math.sin(clamp(a, -Math.PI / 2, Math.PI / 2)) * w * curl, -Math.cos(a) * d + lift(s) + (inner ? 0.005 : 0)),
        c: inner ? blend(inside, bark, 0.15 + wob * 0.4 + smooth(0.75, 1, s) * 0.5) : blend(bark, rust, 0.4 + wob * 1.0 + smooth(1.6, 2.4, Math.abs(a)) * 0.5),
        g: inner ? 0.55 : 0.95
      };
    });
    parts.push(shell(false), shell(true));
    const pip = ball(Math.round(12 * q), Math.round(8 * q), [0.17, 0.085, 0.105], seed, 0.18);
    pip.rotateY(-dir);
    const c = place(0.44, 0, 0.02);
    pip.translate(...c);
    parts.push(pip);
  }
  parts.push(ball(Math.round(12 * q), Math.round(8 * q), [0.13, 0.12, 0.13], bark, 1, 0.5));
  return join(parts);
}
 
// ---------- Sumac: a small flat berry with a velvet, wrinkled skin ----------
function sumac(q) {
  const deep = rgb("#360d0c"), red = rgb("#7a221d"), light = rgb("#ad5f45");
  const berry = surface(Math.round(56 * q), Math.round(40 * q), true, (u, v) => {
    const a = u * TAU, b = v * Math.PI;
    const d = [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)];
    const big = noise(d[0] * 1.7 + 9, d[1] * 1.7, d[2] * 1.7);
    const fold = 1 - Math.abs(noise(d[0] * 3.1 + 4, d[1] * 2.2, d[2] * 3.1));      // long, soft folds
    const fine = noise(d[0] * 11, d[1] * 11, d[2] * 11);
    const top = Math.pow(Math.max(0, d[1]), 10);
    const k = 1 + big * 0.07 - Math.pow(fold, 9) * 0.075 + fine * 0.012 - 0.12 * top;
    return {
      p: [d[0] * 0.9 * k, d[1] * 0.82 * k, d[2] * 0.6 * k],
      c: blend(blend(red, deep, Math.pow(fold, 5) * 0.8 + top * 0.5), light, 0.18 + big * 0.35 + fine * 0.3),
      g: 0.85
    };
  });
  const stalk = surface(Math.round(9 * q), 5, true, (u, v) => {
    const a = u * TAU, r = mix(0.085, 0.045, smooth(0, 0.5, v));
    return { p: [Math.cos(a) * r + v * v * 0.05, 0.68 + v * 0.17, Math.sin(a) * r], c: blend(deep, light, 0.25) };
  });
  return join([berry, stalk]);
}
 
// ---------- Green Sichuan pepper: a bumpy husk that split open ----------
function sichuan(q) {
  const moss = rgb("#3c5010"), lime = rgb("#839a2c"), cream = rgb("#cfc487"), black = rgb("#0d0b0c");
  const warts = Array.from({ length: 90 }, (_, i) => {
    const y = 1 - (i + 0.5) / 45, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const half = side => {
    const husk = inner => surface(Math.round(30 * q), Math.round(26 * q), false, (u, v) => {
      // half a ball: a runs over the outside, from edge to edge
      const a = (inner ? 1 - u : u) * Math.PI - Math.PI / 2, b = v * Math.PI;
      const d = [Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a)];
      let bump = 0;
      if (!inner) for (const w of warts) bump = Math.max(bump, 1 - (1 - (d[0] * w[0] + d[1] * w[1] + d[2] * w[2])) * 42);
      bump = smooth(0, 1, bump);
      const edge = smooth(0.8, 1, Math.abs(a) / (Math.PI / 2));
      const wob = rough(d[0] * 2 + side * 5, d[1] * 2, d[2] * 2);
      const r = (inner ? 0.7 : 0.8 + bump * 0.05) * (1 + wob * 0.05) + (inner ? edge * 0.06 : -edge * 0.035);
      return {
        p: [d[0] * r, d[1] * r, d[2] * r],
        c: inner ? blend(cream, moss, edge * 0.45 + wob * 0.2) : blend(blend(moss, lime, 0.25 + bump * 0.75 + wob * 0.5), cream, edge * 0.25),
        g: inner ? 0.6 : mix(0.9, 0.55, bump)
      };
    });
    const both = join([husk(false), husk(true)]);
    both.translate(0, 0.8, 0);
    both.rotateZ(-0.36);          // open the shell
    if (side < 0) both.rotateY(Math.PI);
    both.translate(0, -0.8, 0);
    return both;
  };
  const seed = ball(Math.round(26 * q), Math.round(18 * q), [0.36, 0.38, 0.36], black, 0.12);
  seed.translate(0.3, 0.02, 0.02);
  const stalk = surface(Math.round(9 * q), 4, true, (u, v) => {
    const a = u * TAU, r = mix(0.075, 0.05, v);
    return { p: [Math.cos(a) * r, -0.7 - v * 0.34, Math.sin(a) * r], c: blend(moss, cream, 0.3) };
  });
  return join([half(1), half(-1), seed, stalk]);
}
 
// The keys are the class names of the model. q is the quality: 1 = small, 2.5 = close-up
export const BUILD = {
  komijn: cumin, steranijs: starAnise, sumak: sumac,
  kardemom: cardamom, kruidnagel: clove, sichuan
};
 
// One material for all spices: the colour and the gloss come from the model itself
export function spiceMaterial() {
  const size = 256, grain = document.createElement("canvas");
  grain.width = grain.height = size;
  const ctx = grain.getContext("2d"), img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size);
    const v = 128 + 70 * noise(x / 6, y / 6, 1) + 60 * noise(x / 2.2, y / 2.2, 2);
    img.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  const bump = new THREE.CanvasTexture(grain);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
 
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, bumpMap: bump, bumpScale: 1, side: THREE.DoubleSide });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float gloss; varying float vGloss;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGloss = gloss;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGloss;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor *= vGloss;");
  };
  return mat;
}
 
