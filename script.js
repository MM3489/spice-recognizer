// ---------- Settings you can tune ----------
const MODEL_URL = "./model/"; // new model? replace the 3 files in this folder
const SURE_AT = 0.8;          // from this probability on, the page gives one answer
const HOLD_MS = 1200;         // it has to stay that sure for this long
const DOUBT_MS = 3500;        // still not sure after this long? then ask the user
const NOTHING_AT = 0.3;       // from this probability of "niets" on, there is no spice in view
const SMOOTHING = 0.3;        // 1 = nervous, 0.1 = calm and slow
const LOOK_EVERY = 90;        // milliseconds between two looks of the model
const EXAMPLE = "steranijs";  // the spice on the start screen
const CAMERA = { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 960 } }; // the camera on the back

// ---------- Elements ----------
const $ = id => document.getElementById(id);
const stage = $("stage"), title = $("title"), panel = $("panel"), live = $("live");
const webcam = $("webcam"), view = $("view"), photoInput = $("photo-input");
const pen = view.getContext("2d");
const dial = createDial($("dial"), $("lens")); // the ring of lines, see dial.js
const pause = ms => new Promise(done => setTimeout(done, ms));

// ---------- What the page remembers ----------
const labels = Object.keys(SPICES);
let model = null;
let scores = {};          // probability per class, smoothed over time
let scanId = 0;           // goes up when a scan starts or stops
let shown = [];           // the spices on the band
let mySpices = loadMySpices();

// ---------- Changing what the page shows ----------
// The data- attributes start the movements in style.css.
// mode: idle, wait, scan, result, doubt or list
// lens: "off" (gone), "shut" (empty) or "open" (shows the image)
// spices: the one or two spices that give the band its colour. None? Then the band closes
function setStage(mode, text, lens, spices = []) {
  const [first, second = first] = spices;
  if (first) {
    // After "Sumac or Sichuan?" the chosen half pushes the other one away
    const chosen = stage.dataset.mode === "doubt" && spices.length === 1;
    if (!chosen) shown = [first, second];
    const split = spices.length === 2 ? "50%" : shown[0] === first ? "100%" : "0%";
    stage.style.setProperty("--a", SPICES[shown[0]].color);
    stage.style.setProperty("--b", SPICES[shown[1]].color);
    stage.style.setProperty("--split", split);
  }
  Object.assign(stage.dataset, { mode, lens, band: first ? "open" : "shut" });
  dial.show(mode === "wait" || mode === "scan" ? mode : "off");
  float(mode === "idle" ? labels : spices);
  $("spice").disabled = lens !== "off";
  live.innerHTML = "";
  setTitle(text);
}

// The small 3D spices around the lens come later, when the page already works
let swarm = null, floating = [];
function float(spices) {
  floating = spices;
  if (swarm) swarm.show(spices);
}
function loadSwarm() {
  import("./swarm.js?v=5").then(({ createSwarm }) => {
    swarm = createSwarm($("swarm"));
    swarm.show(floating);
  }).catch(error => console.warn("No floating spices:", error)); // no 3D on this device: the rest still works
}

function setTitle(text) {
  if (title.textContent === text) return;
  title.textContent = text;
  glide(title, [{ opacity: 0, translate: "0 0.25em" }, { opacity: 1, translate: "0" }]);
}

// A short, soft movement. Not for people who asked their device for less motion
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function glide(element, steps) {
  if (!calm) element.animate(steps, { duration: 600, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
}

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
  stopCamera();
  setStage("idle", "Which spice is this?", "off", [EXAMPLE]);
  showPanel(`<p class="lead">Hold a few pieces under your camera.</p>`, [["Start camera", startCamera], usePhoto]);
}

function showProblem(heading, text) {
  setStage("idle", heading, "off", [EXAMPLE]);
  showPanel(`<p class="lead">${text}</p>`, [["Try again", startCamera], usePhoto]);
}

// how: a few words on why the page says this
function showSpice(label, how, buttons = [["Scan another", startCamera]]) {
  const spice = SPICES[label];
  setStage("result", spice.name, stage.dataset.lens, [label]);
  showPanel(`
    <p class="lead">${how}</p>
    <dl>
      <div><dt>Taste</dt><dd>${spice.taste}</dd></div>
      <div><dt>Use</dt><dd>${spice.use}</dd></div>
    </dl>`, buttons);
}

// The model hesitates: let the user's nose decide between the best two
function showDoubt() {
  const [a, b] = ranking();
  setStage("doubt", `${SPICES[a].title} or ${SPICES[b].title}?`, "open", [a, b]);
  showChoices("They look alike. Crush a piece and smell it.", [a, b]);
}

// The user says the answer is wrong: offer the other spices
function showOthers(wrong) {
  mySpices.delete(wrong);
  saveMySpices();
  setStage("list", "What do you smell?", "open");
  showChoices("Crush a piece and pick what fits best.", ranking().filter(label => label !== wrong));
}

function showChoices(text, options) {
  showPanel(`<p class="lead">${text}</p><div class="choices"></div>`, [["Scan again", startCamera]], true);
  options.forEach(label => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.innerHTML = `${disc(label)}<strong>${SPICES[label].check}</strong><small>${SPICES[label].name}</small>`;
    btn.onclick = () => { addSpice(label); showSpice(label, "You decided by smell"); };
    panel.querySelector(".choices").append(btn);
  });
}

function showSure(label) {
  addSpice(label);
  if (navigator.vibrate) navigator.vibrate(60);
  showSpice(label, `${percent(label)} sure`, [["Scan another", startCamera], ["That's not it", () => showOthers(label)]]);
}

function percent(label) {
  const p = (scores[label] || 0) * 100;
  return p > 99 ? "More than 99%" : Math.round(p) + "%"; // a model is never 100% sure
}

const photo = label => `spices/${label}.webp`;
const disc = label => `<span class="disc" style="--color:${SPICES[label].color}"><img src="${photo(label)}" alt=""></span>`;

// Spices from most to least likely, without "niets"
function ranking() {
  return [...labels].sort((a, b) => (scores[b] || 0) - (scores[a] || 0));
}

// ---------- Live probabilities while scanning ----------
// The ring shows all of them, the line of text names the best two
function updateScores(hold = 0) {
  let until = 0;
  const top = ranking();
  dial.parts(top.map(label => {
    until += scores[label] || 0;
    return { color: rgb(SPICES[label].color), until };
  }), hold);
  if (stage.dataset.mode !== "scan") return;
  live.innerHTML = seesNothing() ? "" : top.slice(0, 2).filter(label => scores[label] > 0.03).map(label =>
    `<span style="--color:${SPICES[label].color}">${SPICES[label].title} ${Math.round(scores[label] * 100)}%</span>`).join("");
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

// ---------- Model ----------
const libraries = new Promise(done => addEventListener("DOMContentLoaded", done));
let loading = null;
function loadModel() {
  loading ??= libraries.then(() => tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json")).then(async loaded => {
    await loaded.predict(eye); // the first look is slow, so do it before the camera opens
    model = loaded;
    const unknown = model.getClassLabels().filter(l => l !== NOTHING && !SPICES[l]);
    if (unknown.length) console.warn("These classes are missing in spices.js:", unknown);
  }).catch(error => { loading = null; throw error; });
  return loading;
}

// The model looks at its own small canvas
const eye = document.createElement("canvas");
eye.width = eye.height = 224;

// Copies the middle square of a video or photo to the lens and to the eye of the model
function drawSquare(source, width, height) {
  const side = Math.min(width, height), x = (width - side) / 2, y = (height - side) / 2;
  pen.drawImage(source, x, y, side, side, 0, 0, view.width, view.height);
  eye.getContext("2d").drawImage(source, x, y, side, side, 0, 0, eye.width, eye.height);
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
  const running = webcam.srcObject?.active;
  scores = {};
  updateScores();
  if (!running) {
    setStage("wait", "One moment", "shut");
    showPanel(`<p class="lead">Allow the camera if your browser asks.</p>`);
  }
  scrollTo({ top: 0 });
  const closed = pause(running ? 0 : 700); // let the lens close before it opens again

  try {
    await loadModel();
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("The model did not load", "Check your internet connection and reload the page.");
    return;
  }
  try {
    if (!running) webcam.srcObject = await navigator.mediaDevices.getUserMedia({ video: CAMERA });
    await webcam.play();
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("No camera", "Allow the camera in your browser settings, or choose a photo instead.");
    return;
  }
  await closed;
  if (id !== scanId) return stopCamera(); // the user left while the camera was opening
  showImage(id);
  scan(id);
}

function stopScan() {
  scanId++;
}

function stopCamera() {
  webcam.srcObject?.getTracks().forEach(track => track.stop());
}

// Puts the camera image in the lens, as fast as the screen can show it
function showImage(id) {
  if (id !== scanId) return;
  drawSquare(webcam, webcam.videoWidth, webcam.videoHeight);
  requestAnimationFrame(() => showImage(id));
}

async function scan(id) {
  let message = "nothing";
  let best = "";
  let weight = 1;       // the first look counts fully, after that the page smooths
  let bestSince = 0;    // since when the page is sure about the same spice
  let spiceSince = 0;   // since when there is a spice in view

  const tip = `<p class="lead">About 15 cm away, on a plain plate.</p>`;
  setStage("scan", "Show me a spice", "open");
  showPanel(tip, [usePhoto], true);
  setTimeout(dial.kick, 200);
  await pause(800);      // first the lens opens, then the model starts to look

  while (id === scanId) {
    await readScores(weight);
    if (id !== scanId) return;
    weight = SMOOTHING;

    const now = performance.now();
    const top = ranking()[0];
    const nothing = seesNothing();

    if (nothing) spiceSince = 0;
    else if (!spiceSince) spiceSince = now;

    if (nothing || top !== best || scores[top] < SURE_AT) bestSince = now;
    best = top;
    updateScores((now - bestSince) / HOLD_MS);

    if (now - bestSince > HOLD_MS) { stopScan(); return showSure(top); }
    if (spiceSince && now - spiceSince > DOUBT_MS && scores[top] < SURE_AT) { stopScan(); return showDoubt(); }

    // Only change the words when there is something new to say
    const next = nothing ? "nothing" : "looking";
    if (next !== message) {
      message = next;
      setTitle(nothing ? "Show me a spice" : "Hold still");
      showPanel(nothing ? tip : "", [usePhoto], true);
    }
    await pause(LOOK_EVERY);
  }
}

// ---------- Using a photo instead ----------
photoInput.onchange = async () => {
  const file = photoInput.files[0];
  photoInput.value = "";
  if (!file) return;
  stopScan();
  const id = scanId;
  setStage("wait", "One moment", "shut");
  showPanel(`<p class="lead">Looking at your photo.</p>`);
  const closed = pause(700);
  try {
    const image = new Image();
    image.src = URL.createObjectURL(file);
    await image.decode();
    await loadModel();
    await closed;
    if (id !== scanId) return;
    drawSquare(image, image.naturalWidth, image.naturalHeight);
    URL.revokeObjectURL(image.src);
    scores = {};
    await readScores(1);
    if (id !== scanId) return;
  } catch (error) {
    console.error(error);
    if (id === scanId) showProblem("That photo did not work", "Try another photo, or check your internet connection.");
    return;
  }
  stage.dataset.lens = "open";
  const top = ranking()[0];
  if (seesNothing()) {
    setStage("list", "No spice found", "open");
    showPanel(`<p class="lead">Take the photo closer, with the spice in the middle.</p>`, [["Start camera", startCamera], usePhoto]);
  } else if (scores[top] >= SURE_AT) showSure(top);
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

labels.forEach(label => {
  const btn = document.createElement("button");
  btn.className = "toggle";
  btn.dataset.label = label;
  btn.innerHTML = disc(label) + SPICES[label].title;
  btn.onclick = () => {
    if (!mySpices.delete(label)) mySpices.add(label);
    saveMySpices();
  };
  $("my-spices").append(btn);
});

const list = new Intl.ListFormat("en"); // makes "cloves and star anise"
const rows = DISHES.map(dish => {
  const row = document.createElement("details");
  row.innerHTML = `<summary><h3>${dish.name}</h3><span class="status"></span></summary><p class="how">${dish.how}</p>`;
  return { row, dish };
});

function showDishes() {
  $("count").textContent = mySpices.size;
  document.querySelectorAll(".toggle").forEach(btn =>
    btn.setAttribute("aria-pressed", mySpices.has(btn.dataset.label)));

  // The dishes you can already make come first
  const missing = dish => dish.needs.filter(label => !mySpices.has(label));
  const old = new Map(rows.map(({ row }) => [row, row.offsetTop]));
  rows.sort((a, b) => missing(a.dish).length - missing(b.dish).length || DISHES.indexOf(a.dish) - DISHES.indexOf(b.dish));
  rows.forEach(({ row, dish }) => {
    const todo = missing(dish).map(label => SPICES[label].name).map(name => name[0].toLowerCase() + name.slice(1));
    row.classList.toggle("ready", !todo.length);
    row.querySelector(".status").textContent = todo.length ? `You still need ${list.format(todo)}` : "You have everything";
    $("dishes").append(row);
  });
  // Every row glides from its old place to its new one
  rows.forEach(({ row }) => glide(row, [{ translate: `0 ${old.get(row) - row.offsetTop}px` }, { translate: "0" }]));
}

// ---------- Start ----------
$("home").onclick = showWelcome;
$("spice").onclick = () => showSpice(EXAMPLE, "This is an example", [["Start camera", startCamera], usePhoto]);
$("spice").firstChild.src = photo(EXAMPLE);
$("spice").firstChild.decode().finally(() => $("spice").classList.add("ready"));
showDishes();
stage.offsetWidth; // draws the closed band first, so it can open now
showWelcome();
loadModel().catch(() => { /* the page tries again when you start the camera */ }).finally(loadSwarm);
