// ---------- Settings you can tune ----------
const MODEL_URL = "./model/"; // new model? replace the 3 files in this folder
const SURE_AT = 0.8;          // from this probability on, the page gives one answer
const HOLD_MS = 3000;         // it has to stay that sure for this long
const DOUBT_MS = 7000;        // still not sure after this long? then ask the user
const NOTHING_AT = 0.3;       // from this probability of "niets" on, there is no spice in view
const SMOOTHING = 0.3;        // 1 = nervous, 0.1 = calm and slow
const LOOK_EVERY = 90;        // milliseconds between two looks of the model
const EXAMPLE = "steranijs";  // the spice on the start screen
const CAMERA = { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 960 } }; // the camera on the back

// ---------- Elements ----------
const $ = id => document.getElementById(id);
const stage = $("stage"), title = $("title"), panel = $("panel"), live = $("live");
const webcam = $("webcam"), view = $("view"), photoInput = $("photo-input");
const dial = createDial($("dial"), $("lens")); // the ring of lines, see dial.js
const swarm = createSwarm($("swarm"));               // the small spices around the lens, see swarm.js
const pause = ms => new Promise(done => setTimeout(done, ms));

// ---------- What the page remembers ----------
const labels = Object.keys(SPICES);
let model = null;
let scores = {};          // probability per class, smoothed over time
let scanId = 0;           // goes up when a scan starts or stops
let onBand = [];          // the spices that colour the two halves of the band
let single = null;        // the spice that has the whole band
let homeAt = 0;           // how far you had scrolled before you opened a spice page
let mySpices = loadMySpices();

// ---------- Changing what the page shows ----------
// The data- attributes start the movements in style.css.
// mode: idle, wait, scan, result, doubt, list or page
// lens: "off" (gone), "shut" (empty) or "open" (shows the image)
// spices: the one or two spices that give the band its colour. None? Then the band closes
function setStage(mode, text, lens, spices = []) {
  colourBand(spices);
  Object.assign(stage.dataset, { mode, lens, band: spices.length ? "open" : "shut" });
  dial.show(mode === "wait" || mode === "scan" ? mode : "off");
  swarm.show(mode === "idle" ? labels : spices);
  $("spice").disabled = mode !== "idle";
  live.innerHTML = "";
  setTitle(text);
}

// The band has two halves. --split says how much of it is for the first one.
// Moving that border makes one colour push the other one away
function colourBand(spices) {
  const [first, second] = spices;
  const paint = (a, b, split) => {
    onBand = [a, b];
    stage.style.setProperty("--a", SPICES[a].color);
    stage.style.setProperty("--b", SPICES[b].color);
    stage.style.setProperty("--split", split);
  };
  const paintAtOnce = (...colours) => {
    $("band").style.transition = "none";
    paint(...colours);
    $("band").offsetWidth; // draws it now, without a movement
    $("band").style.transition = "";
  };
  if (second) {
    paint(first, second, "50%");
    single = null;
  } else if (!first) {
    if (single) paintAtOnce(single, single, "100%"); // the closed lens gets the same colour
  } else if (first !== single) {
    if (stage.dataset.mode === "doubt" && onBand.includes(first)) paint(...onBand, first === onBand[0] ? "100%" : "0%");
    else if (single && stage.dataset.band === "open") {
      paintAtOnce(single, first, "100%");
      paint(single, first, "0%");
    } else paintAtOnce(first, first, "100%");
    single = first;
  }
}

// The photo of a spice on the band. A new one spins in when the old one is gone
let onPhoto = null;
async function showPhoto(label) {
  if (label === onPhoto) return;
  onPhoto = label;
  const spot = $("spice"), image = spot.firstChild;
  if (spot.classList.contains("ready") && stage.dataset.lens === "off") {
    spot.classList.remove("ready");
    await pause(calm ? 0 : 420);
    if (label !== onPhoto) return;
  }
  image.src = photo(label);
  await image.decode().catch(() => {});
  if (label === onPhoto) spot.classList.add("ready");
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
  showPhoto(EXAMPLE);
  setStage("idle", "Which spice is this?", "off", [EXAMPLE]);
  showPanel(`<p class="lead">Hold a few pieces under your camera.</p>`, [["Start camera", startCamera], usePhoto]);
}

function showProblem(heading, text) {
  showPhoto(EXAMPLE);
  setStage("idle", heading, "off", [EXAMPLE]);
  showPanel(`<p class="lead">${text}</p>`, [["Try again", startCamera], usePhoto]);
}

// how: a few words on why the page says this
function showSpice(label, how, buttons = [["Scan another", startCamera]], mode = "result", lens = "open") {
  const spice = SPICES[label];
  setStage(mode, spice.name, lens, [label]);
  showAbout(label);
  const { dish, row } = easiestDish(label);
  showPanel(`
    <p class="lead">${how}</p>
    <dl>
      <div><dt>Taste</dt><dd>${spice.taste}</dd></div>
      <div><dt>Use</dt><dd>${spice.use}</dd></div>
      <div><dt>Cook</dt><dd><button class="text-btn" id="to-dish">${dish.name}</button></dd></div>
    </dl>`, [...buttons, ["Facts and recipes", () => $("about").scrollIntoView()]]);
  $("to-dish").onclick = () => {
    row.open = true;
    row.scrollIntoView({ block: "center" });
    row.firstChild.focus({ preventScroll: true });
  };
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
  showSpice(label, `${percent(label)} sure <button class="text-btn" id="wrong">Not right?</button>`);
  $("wrong").onclick = () => showOthers(label);
}

function percent(label) {
  const p = (scores[label] || 0) * 100;
  return p > 99 ? "More than 99%" : Math.round(p) + "%"; // a model is never 100% sure
}

const photo = label => `spices/${label}.webp?v=10`;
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
// The two big libraries for the model. Fixed versions, so an update cannot break the page.
// They are not in index.html, because there they would slow down the pictures
const LIBRARIES = [
  "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js",
  "https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js"
];
const addLibrary = url => new Promise((done, failed) => {
  const script = document.createElement("script");
  script.async = false; // the second one needs the first one
  script.onload = done;
  script.onerror = () => failed(new Error("Could not load " + url));
  script.src = url;
  document.head.append(script);
});
const opening = pause(1500);  // first the page comes in smoothly, then the heavy work starts
let loading = null;
function loadModel() {
  loading ??= Promise.all(LIBRARIES.map(addLibrary)).then(() => tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json")).then(async loaded => {
    await opening;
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
function drawSquare(source, width, height, canvases = [view, eye]) {
  const side = Math.min(width, height), x = (width - side) / 2, y = (height - side) / 2;
  canvases.forEach(canvas =>
    canvas.getContext("2d").drawImage(source, x, y, side, side, 0, 0, canvas.width, canvas.height));
}
const drawCamera = canvases => drawSquare(webcam, webcam.videoWidth, webcam.videoHeight, canvases);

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
  leavePage();
  const id = ++scanId;
  const running = webcam.srcObject?.active;
  scores = {};
  updateScores();
  if (!running) {
    setStage("wait", "One moment", "shut");
    showPanel(`<p class="lead">Allow the camera if your browser asks.</p>`);
    setTimeout(() => {
      if (id === scanId && !model) showPanel(`<p class="lead">Still loading. This only takes long the first time.</p>`);
    }, 4000);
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
  if (!running) await Promise.race([new Promise(nextImage), pause(1500)]).then(() => pause(250)); // the first images are often dark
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

// Puts every new image of the camera in the lens
const nextImage = todo => webcam.requestVideoFrameCallback ? webcam.requestVideoFrameCallback(todo) : requestAnimationFrame(todo);
function showImage(id) {
  if (id !== scanId) return;
  drawCamera([view]);
  nextImage(() => showImage(id));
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
  await pause(1000);     // first the lens opens, then the model starts to look

  while (id === scanId) {
    drawCamera([eye]);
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
  leavePage();
  scrollTo({ top: 0 });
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

// ---------- A page for every spice ----------
// Every spice has its own address, for example .../#sumac. So the back button works and you can share it
const spiceIn = address => labels.find(label => address === "#" + SPICES[label].link);

function showPage(label) {
  if (stage.dataset.mode !== "page") homeAt = stage.dataset.mode === "idle" ? scrollY : 0;
  stopScan();
  stopCamera();
  showPhoto(label);
  showSpice(label, SPICES[label].about, [["Start camera", startCamera]], "page", "off");
  document.title = `${SPICES[label].name} - Spice lens`;
  scrollTo({ top: 0, behavior: "instant" });
}

// Takes the spice out of the address when you go and do something else
function leavePage() {
  if (location.hash) history.pushState(null, "", location.pathname + location.search);
  document.title = "Spice lens";
}

function followAddress() {
  const label = spiceIn(location.hash);
  if (label) {
    showPage(label);
    title.focus({ preventScroll: true }); // screen readers start at the new title
  } else if (!location.hash) {
    document.title = "Spice lens";
    showWelcome();
    scrollTo({ top: homeAt, behavior: "instant" });
  }
}

const newTab = `target="_blank" rel="noopener"`;
const site = url => new URL(url).hostname.replace("www.", "");

function showAbout(label) {
  const spice = SPICES[label];
  const [main, ...others] = spice.facts;
  const place = recipe => recipe.spices.indexOf(label); // 0: this recipe is mainly about this spice
  const recipes = RECIPES.filter(recipe => place(recipe) >= 0).sort((a, b) => place(a) - place(b));
  const about = $("about");
  about.style.setProperty("--color", spice.color);
  about.style.setProperty("--ink", spice.ink || "#000");
  about.innerHTML = `
    <div class="main-fact"><h2>${main[0]}</h2><p>${main[1]}</p></div>
    <div class="facts">${others.map(([fact, text]) => `<div><h3>${fact}</h3><p>${text}</p></div>`).join("")}</div>
    <dl class="rows">
      <div><dt>What it is</dt><dd>${spice.part}</dd></div>
      <div><dt>Where it comes from</dt><dd>${spice.origin}</dd></div>
      <div><dt>How to keep it</dt><dd>${spice.keep}</dd></div>
      <div><dt>Easy to mix up with</dt><dd>${spice.twin}</dd></div>
    </dl>
    <h2>Recipes from famous cooks</h2>
    ${spice.tip ? `<p class="tip">${spice.tip}</p>` : ""}
    <div class="rows">${recipes.map(recipe => `
      <a class="recipe" href="${recipe.url}" ${newTab}><h3>${recipe.name}</h3><p>${recipe.cook}<small>${site(recipe.url)}</small></p></a>`).join("")}
    </div>
    <p class="sources">Read more about these facts: ${spice.sources.map(([name, url]) => `<a href="${url}" ${newTab}>${name}</a>`).join(", ")}</p>`;
}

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
  const item = document.createElement("div");
  item.innerHTML = `<button class="toggle" data-label="${label}" aria-label="I have ${SPICES[label].name.toLowerCase()}">${disc(label)}</button>
    <a href="#${SPICES[label].link}">${SPICES[label].title}</a>`;
  item.firstChild.onclick = () => {
    if (!mySpices.delete(label)) mySpices.add(label);
    saveMySpices();
  };
  $("my-spices").append(item);
});

const list = new Intl.ListFormat("en-GB"); // makes "cloves and star anise"
const small = name => name[0].toLowerCase() + name.slice(1);
const rows = DISHES.map(dish => {
  const row = document.createElement("details");
  const next = RECIPES.find(recipe => recipe.name === dish.next);
  row.innerHTML = `<summary><h3>${dish.name}</h3><span class="status"></span></summary>
    <div class="how"><p>${dish.how}</p><p>Liked it? Then try <a href="${next.url}" ${newTab}>${next.name}</a> by ${next.cook}.</p></div>`;
  return { row, dish };
});

// The dish that needs the fewest other spices
function easiestDish(label) {
  return rows.filter(({ dish }) => dish.needs.includes(label)).sort((a, b) => a.dish.needs.length - b.dish.needs.length)[0];
}

function showDishes() {
  $("count").textContent = mySpices.size;
  document.querySelectorAll(".toggle").forEach(btn =>
    btn.setAttribute("aria-pressed", mySpices.has(btn.dataset.label)));

  // The dishes you can already make come first
  const missing = dish => dish.needs.filter(label => !mySpices.has(label));
  const old = new Map(rows.map(({ row }) => [row, row.offsetTop]));
  rows.sort((a, b) => missing(a.dish).length - missing(b.dish).length || DISHES.indexOf(a.dish) - DISHES.indexOf(b.dish));
  rows.forEach(({ row, dish }) => {
    const todo = missing(dish).map(label => SPICES[label].name).map(small);
    row.classList.toggle("ready", !todo.length);
    row.querySelector(".status").textContent = todo.length ? `You still need ${list.format(todo)}` : "You have everything";
    $("dishes").append(row);
  });
  // Every row glides from its old place to its new one
  rows.forEach(({ row }) => glide(row, [{ translate: `0 ${old.get(row) - row.offsetTop}px` }, { translate: "0" }]));
}

// ---------- Start ----------
$("home").onclick = () => { leavePage(); showWelcome(); };
$("spice").onclick = () => { location.hash = SPICES[EXAMPLE].link; };
document.querySelector("header a").onclick = event => {
  event.preventDefault(); // keeps the address of the spice page
  $("cook").scrollIntoView();
  $("cook").focus({ preventScroll: true });
};
history.scrollRestoration = "manual"; // followAddress scrolls to the right place
addEventListener("hashchange", followAddress);
showDishes();
stage.offsetWidth; // draws the closed band first, so it can open now
if (spiceIn(location.hash)) showPage(spiceIn(location.hash));
else showWelcome();
// First the small spices fly out, then the heavy model loads. The other way round you wait seconds for them
swarm.load("pieces.webp?v=7")
  .then(() => pause(700), error => console.warn("No floating spices:", error))
  .then(loadModel)
  .catch(() => { /* the page tries again when you start the camera */ });
