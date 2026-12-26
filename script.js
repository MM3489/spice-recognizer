// ---------- Settings you can tune ----------
const MODEL_URL = "./model/"; // new model? replace the 3 files in this folder
const SURE_AT = 0.8;          // from this probability on, the page gives one answer
const HOLD_MS = 1200;         // it has to stay that sure for this long
const DOUBT_MS = 3500;        // still not sure after this long? then ask the user
const NOTHING_AT = 0.3;       // from this probability of "niets" on, there is no spice in view
const SMOOTHING = 0.3;        // 1 = nervous, 0.1 = calm and slow
const LOOK_EVERY = 90;        // milliseconds between two looks of the model
 
// ---------- Elements ----------
const $ = id => document.getElementById(id);
const stage = $("stage"), title = $("title"), panel = $("panel");
const webcam = $("webcam"), view = $("view"), startBtn = $("start-btn"), photoInput = $("photo-input");
const pen = view.getContext("2d");
 
// ---------- What the page remembers ----------
const labels = Object.keys(SPICES);
let scene = null;         // the 3D stage from scene.js (stays null if 3D does not work)
let model = null;
let scores = {};          // probability per class, smoothed over time
let scanId = 0;           // goes up when a scan starts or stops
let mySpices = loadMySpices();
 
// ---------- Changing what the stage shows ----------
// mode: idle, scan, result, doubt or list. colors: { glow, base, ink }
function setStage(mode, text, colors, spices = []) {
  if (mode !== "scan") $("legend").innerHTML = "";
  stage.dataset.mode = mode;
  title.innerHTML = text.split(" ").map(word => `<span>${word}</span>`).join(" ");
  fitTitle();
  paint(colors, spices);
  const inks = spices.length === 2 ? spices.map(label => SPICES[label].ink) : [colors.ink];
  stage.style.setProperty("--ink-right", inks.at(-1));
  $("measure").textContent = spices.length === 1 ? SPICES[spices[0]].size : "";
  if (scene) {
    scene.show(mode, spices, inks);
    scene.title();
  }
}
 
// Makes the name of a spice exactly as wide as the page
function fitTitle() {
  if (stage.dataset.mode !== "result") return;
  title.style.setProperty("--fit", "100px");
  const words = [...title.children], first = words[0].getBoundingClientRect(), end = words.at(-1).getBoundingClientRect();
  const style = getComputedStyle(stage);
  const room = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const size = Math.min(100 * room / (end.right - first.left) * 0.985, innerHeight * 0.36);
  title.style.setProperty("--fit", size + "px");
}
 
// The new colour floods in from the lens
let flooding = null;
function paint(colors, spices) {
  const set = (el, c) => { el.style.setProperty("--glow", c.glow); el.style.setProperty("--base", c.base); };
  if (flooding) { flooding.cancel(); flooding = null; }
  if (paint.now) set($("paint"), paint.now);
  if (spices.length === 2) set($("half"), SPICES[spices[1]]);
  const box = $("lens").getBoundingClientRect(), home = stage.getBoundingClientRect();
  const x = box.left + box.width / 2 - home.left, y = box.top + box.height / 2 - home.top;
  set($("flood"), colors);
  if (paint.now !== colors && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const far = Math.hypot(home.width, home.height);
    flooding = $("flood").animate(
      [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }],
      { duration: 1100, easing: "cubic-bezier(0.6, 0, 0.2, 1)" });
    flooding.onfinish = () => { set($("paint"), colors); flooding = null; };
  } else set($("paint"), colors);
  paint.now = colors;
 
  stage.style.setProperty("--ink", colors.ink);
  stage.style.setProperty("--on-ink", colors.base);
  document.querySelector("meta[name=theme-color]").content = colors.base;
}
 
// ---------- The panel ----------
// buttons is a list of [text, function]; the first one is the main button
function showPanel(html, buttons = [], plain = false) {
  panel.innerHTML = html + `<div class="actions"></div>`;
  buttons.forEach(([text, action], i) => {
    const btn = document.createElement("button");
    btn.className = i === 0 && !plain ? "main-btn" : "plain-btn";
    btn.textContent = text;
    btn.onclick = action;
    panel.querySelector(".actions").append(btn);
  });
}
const usePhoto = ["Use a photo", () => photoInput.click()];
 
function showWelcome() {
  stopScan();
  scores = {};
  startBtn.hidden = false;
  drawIris(0);
  setStage("idle", "Which spice is this?", START_COLORS);
  showPanel(`<p class="lead">Hold a few pieces under your camera. You get the name, the taste and what to cook with it.</p>`, [usePhoto], true);
}
 
function showProblem(heading, text) {
  setStage("idle", heading, START_COLORS);
  showPanel(`<p class="lead">${text}</p>`, [["Try the camera again", startCamera], usePhoto]);
}
 
// how: one sentence on why the page says this (empty when someone taps a spice)
function showSpice(label, how = "", canDoubt = false) {
  const spice = SPICES[label];
  if (!how) { startBtn.hidden = true; if (!model) drawIris(0); }
  setStage("result", spice.title, spice, [label]);
  const buttons = [["Scan a spice", startCamera]];
  if (canDoubt) buttons.push(["That's not it", () => showOthers(label)]);
  showPanel(`
    <dl>
      ${how ? `<div><dt>Match</dt><dd>${how}</dd></div>` : ""}
      <div><dt>Taste</dt><dd>${spice.taste}</dd></div>
      <div><dt>Use</dt><dd>${spice.use}</dd></div>
    </dl>`, buttons);
}
 
// The model hesitates: let the user's nose decide between the best two
function showDoubt() {
  const [a, b] = ranking();
  setStage("doubt", `${SPICES[a].title} or ${SPICES[b].title}?`, SPICES[a], [a, b]);
  showChoices("", [a, b], "Scan again");
}
 
// The user says the answer is wrong: offer the other spices
function showOthers(wrong) {
  mySpices.delete(wrong);
  saveMySpices();
  setStage("list", "What do you smell?", START_COLORS);
  showChoices("Crush a piece between your fingers and pick what fits best.", ranking().filter(label => label !== wrong), "Scan again");
}
 
function showChoices(text, options, again) {
  showPanel(`${text ? `<p class="lead">${text}</p>` : ""}<div class="choices"></div>`, [[again, startCamera]]);
  options.forEach(label => {
    const btn = document.createElement("button");
    btn.className = "choice";
    colorize(btn, label);
    btn.innerHTML = `${portrait(label)}<strong>${SPICES[label].check}</strong><small>${SPICES[label].name}, ${percent(label)}</small>`;
    btn.onclick = () => { addSpice(label); showSpice(label, "Decided by smell. Added to your spices"); };
    panel.querySelector(".choices").append(btn);
  });
}
 
function showSure(label) {
  addSpice(label);
  if (navigator.vibrate) navigator.vibrate(60);
  showSpice(label, `${percent(label)} sure. Added to your spices`, true);
}
 
function percent(label) {
  const p = (scores[label] || 0) * 100;
  return p > 99 ? "more than 99%" : Math.round(p) + "%"; // a model is never 100% sure
}
 
function colorize(el, label) {
  el.style.setProperty("--glow", SPICES[label].glow);
  el.style.setProperty("--base", SPICES[label].base);
  el.style.setProperty("--c-ink", SPICES[label].ink);
}
 
function portrait(label, extra = "") {
  return scene
    ? `<img class="pic ${extra}" src="${scene.pictures[label]}" alt="">`
    : `<i class="pic ${extra}" style="--glow:${SPICES[label].glow};--base:${SPICES[label].base}"></i>`;
}
 
// Spices from most to least likely, without "niets"
function ranking() {
  return [...labels].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
}
 
// ---------- Live probabilities while scanning ----------
// The ring in the lens shows all of them, this list names the best three
function updateScores() {
  if (scene) scene.scores(scores);
  const best = ranking().slice(0, 3).filter(label => scores[label] > 0.03);
  $("legend").innerHTML = seesNothing() ? "" : best.map(label =>
    `<div>${portrait(label)}<span>${SPICES[label].title}</span><b>${Math.round(scores[label] * 100)}%</b></div>`).join("");
}
 
// ---------- Model ----------
async function loadModel() {
  if (model) return;
  model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
  const unknown = model.getClassLabels().filter(l => l !== NOTHING && !SPICES[l]);
  if (unknown.length) console.warn("These classes are missing in spices.js:", unknown);
}
 
// The model looks at its own small canvas, so the opening shutter never gets in the way
const eye = document.createElement("canvas");
eye.width = eye.height = 224;
 
// Copies the middle square of a video or photo to the lens and to the eye of the model
function drawSquare(source, width, height) {
  const side = Math.min(width, height), x = (width - side) / 2, y = (height - side) / 2;
  pen.drawImage(source, x, y, side, side, 0, 0, view.width, view.height);
  eye.getContext("2d").drawImage(source, x, y, side, side, 0, 0, eye.width, eye.height);
  if (scene) scene.picture();
}
 
// The shutter of the lens: eight blades. open goes from 0 (closed) to 1 (open)
function drawIris(open) {
  const m = view.width / 2, R = open * m * 1.1, far = m * 3, eighth = Math.PI / 4;
  // corner k of the hole, and the direction in which the edge of blade k runs outwards
  const corner = k => [Math.cos(k * eighth) * R, Math.sin(k * eighth) * R];
  const edge = k => [Math.cos(k * eighth + 1.96) * far, Math.sin(k * eighth + 1.96) * far];
  pen.save();
  pen.translate(m, m);
  pen.rotate(open * 0.9);
  for (let k = 0; k < 8; k++) {
    const [x, y] = corner(k), [ex, ey] = edge(k), [x2, y2] = corner(k + 1), [ex2, ey2] = edge(k + 1);
    const metal = pen.createLinearGradient(x + ex * 0.2, y + ey * 0.2, x2 + ex2 * 0.2, y2 + ey2 * 0.2);
    metal.addColorStop(0, "#3d3336");
    metal.addColorStop(1, "#161113");
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + ex, y + ey);
    pen.lineTo(ex + ex2, ey + ey2);
    pen.lineTo(x2 + ex2, y2 + ey2);
    pen.lineTo(x2, y2);
    pen.closePath();
    pen.fillStyle = metal;
    pen.fill();
  }
  pen.restore();
  if (scene) scene.picture();
}
 
// weight 1 = only this image counts, lower = average with the previous images
async function readScores(weight) {
  const prediction = await model.predict(eye);
  prediction.forEach(p => {
    const before = scores[p.className] || 0;
    scores[p.className] = before + weight * (p.probability - before);
  });
}
 
function seesNothing() {
  return (scores[NOTHING] || 0) >= NOTHING_AT;
}
 
// ---------- Scanning with the camera ----------
async function startCamera() {
  const id = ++scanId;
  startBtn.hidden = true;
  scores = {};
  updateScores();
  drawIris(0);
  setStage("scan", "One moment", START_COLORS);
  showPanel(`<p class="lead">The camera and the model are starting.</p>`);
  scrollTo({ top: 0 });
 
  try {
    await loadModel();
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("The model did not load", "Check your internet connection and try again.");
    return;
  }
  try {
    const stream = webcam.srcObject;
    if (!stream || !stream.active) {
      webcam.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    }
    await webcam.play();
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("No camera", "Allow the camera in your browser settings, or choose a photo instead.");
    return;
  }
  if (id !== scanId) return;
  showImage(id);
  scan(id);
}
 
function stopScan() {
  scanId++;
}
 
// Puts the camera image in the lens, as fast as the screen can show it
function showImage(id) {
  const start = performance.now();
  (function next() {
    if (id !== scanId) return;
    drawSquare(webcam, webcam.videoWidth, webcam.videoHeight);
    const open = Math.min(1, (performance.now() - start) / 700);
    if (open < 1) drawIris(open * open * (3 - 2 * open));
    requestAnimationFrame(next);
  })();
}
 
async function scan(id) {
  let message = "";
  let best = "";
  let bestSince = 0;    // since when the page is sure about the same spice
  let spiceSince = 0;   // since when there is a spice in view
 
  while (id === scanId) {
    await readScores(SMOOTHING);
    if (id !== scanId) return;
    updateScores();
 
    const now = performance.now();
    const top = ranking()[0];
    const nothing = seesNothing();
 
    if (nothing) spiceSince = 0;
    else if (!spiceSince) spiceSince = now;
 
    if (nothing || top !== best || scores[top] < SURE_AT) bestSince = now;
    best = top;
 
    if (now - bestSince > HOLD_MS) { stopScan(); return showSure(top); }
    if (spiceSince && now - spiceSince > DOUBT_MS && scores[top] < SURE_AT) { stopScan(); return showDoubt(); }
 
    // Only change the words when there is something new to say
    const next = nothing ? "nothing" : "looking";
    if (next !== message) {
      message = next;
      setStage("scan", nothing ? "Show me a spice" : "Hold still", START_COLORS);
      showPanel(nothing ? `<p class="lead">Put a few pieces on a plain plate and hold your phone about 15 cm above it.</p>` : "", [usePhoto], true);
    }
    await new Promise(done => setTimeout(done, LOOK_EVERY));
  }
}
 
// ---------- Using a photo instead ----------
photoInput.onchange = async () => {
  const file = photoInput.files[0];
  photoInput.value = "";
  if (!file) return;
  stopScan();
  startBtn.hidden = true;
  const id = scanId;
  setStage("scan", "One moment", START_COLORS);
  showPanel(`<p class="lead">Looking at your photo.</p>`);
  try {
    const photo = new Image();
    photo.src = URL.createObjectURL(file);
    await photo.decode();
    drawSquare(photo, photo.naturalWidth, photo.naturalHeight);
    URL.revokeObjectURL(photo.src);
    await loadModel();
    if (id !== scanId) return;
    scores = {};
    await readScores(1);
    if (id !== scanId) return;
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("That photo did not work", "Try another photo, or check your internet connection.");
    return;
  }
  updateScores();
  const top = ranking()[0];
  if (seesNothing()) showProblem("No spice found", "Take the photo closer, with the spice in the middle.");
  else if (scores[top] >= SURE_AT) showSure(top);
  else showDoubt();
};
 
// ---------- Cook with what you have ----------
function loadMySpices() {
  try {
    const saved = JSON.parse(localStorage.getItem("my-spices")) || [];
    return new Set(saved.filter(label => SPICES[label]));
  } catch { return new Set(); }
}
 
function saveMySpices() {
  try { localStorage.setItem("my-spices", JSON.stringify([...mySpices])); } catch { /* private mode */ }
  showDishes();
}
 
function addSpice(label) {
  mySpices.add(label);
  saveMySpices();
}
 
function buildToggles() {
  $("my-spices").innerHTML = "";
  labels.forEach(label => {
    const btn = document.createElement("button");
    btn.className = "toggle";
    btn.dataset.label = label;
    colorize(btn, label);
    btn.innerHTML = portrait(label) + SPICES[label].title;
    btn.onclick = () => {
      if (!mySpices.delete(label)) mySpices.add(label);
      saveMySpices();
    };
    $("my-spices").append(btn);
  });
}
 
function showDishes() {
  $("count").textContent = mySpices.size;
  document.querySelectorAll(".toggle").forEach(btn =>
    btn.setAttribute("aria-pressed", mySpices.has(btn.dataset.label)));
 
  // The dishes you can already make come first
  const missing = dish => dish.needs.filter(label => !mySpices.has(label));
  const sorted = [...DISHES].sort((a, b) => missing(a).length - missing(b).length);
 
  $("dishes").innerHTML = sorted.map(dish => {
    const todo = missing(dish).map(label => SPICES[label].name);
    return `<details class="${todo.length ? "" : "ready"}">
      <summary>
        <h3>${dish.name}</h3>
        <span class="needs">${dish.needs.map(label => portrait(label, mySpices.has(label) ? "" : "missing")).join("")}</span>
        <span class="status">${todo.length ? "You still need " + todo.join(", ") : "You have the spices"}</span>
      </summary>
      <p class="how">${dish.how}</p>
    </details>`;
  }).join("");
}
 
// ---------- Start ----------
startBtn.onclick = startCamera;
$("home").onclick = showWelcome;
stage.addEventListener("spice", e => { stopScan(); showSpice(e.detail); });
buildToggles();
showDishes();
showWelcome();
addEventListener("resize", () => { fitTitle(); if (scene) scene.title(); });
 
// The 3D stage loads last. If it fails, the page still works, only flat
import("./scene.js").then(async ({ createStage }) => {
  await document.fonts.ready;
  scene = createStage({ section: stage, canvas: $("scene"), title, lens: $("lens"), view, measure: $("measure") });
  document.documentElement.classList.add("has-3d");
  buildToggles();
  showDishes();
  scene.show(stage.dataset.mode, [], [getComputedStyle(stage).getPropertyValue("--ink").trim()]);
  scene.title();
}).catch(error => console.warn("No 3D on this device, showing the flat version.", error));
 
