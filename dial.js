// The ring around the lens: 100 lines, and every line is one percent.
// script.js says what the ring shows, this file only draws and moves the lines.
const LINES = 100;
const GREY = [200, 205, 213], BLACK = [0, 0, 0];

function createDial(canvas, lens) {
  const pen = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = Array.from({ length: LINES }, () => ({ size: 0, speed: 0, color: [...GREY] }));
  let mode = "off";     // off, wait or scan
  let parts = [];       // [{ color, until }], the most likely spice first. until goes from 0 to 1
  let hold = 0;         // 0 to 1: how long the page has been sure
  let time = 0, last = 0, running = false;

  const mix = (a, b, part) => a.map((value, k) => value + (b[k] - value) * part);

  // The length (1 = normal) and the colour that line i wants to have
  function wish(i) {
    const place = (i + 0.5) / LINES;
    if (mode === "off") return [0, lines[i].color];
    if (mode === "wait") {                          // a wave runs around and draws the ring
      if (calm) return [1, GREY];
      const head = Math.max(0, time - 0.3), behind = head - place;
      if (behind < 0) return [0, GREY];
      const wave = Math.max(0, 1 - (behind % 1) * 2) ** 2;
      return [1 + wave * 0.9, mix(GREY, BLACK, wave)];
    }
    const part = parts.find(part => place < part.until);
    if (!part) return [1, GREY];
    if (part !== parts[0]) return [1.25, part.color];
    return [place < hold * part.until ? 2.1 : 1.5, part.color];
  }

  function draw(now) {
    const dt = Math.min((now - last) / 1000, 0.034);
    last = now;
    time += dt;

    const dpr = Math.min(devicePixelRatio, 3) * 1.35, side = Math.round(canvas.clientWidth * dpr);
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const radius = lens.offsetWidth / 2 * dpr;
    pen.clearRect(0, 0, side, side);
    pen.lineWidth = Math.max(1.5 * dpr, radius * 0.015);

    lines.forEach((line, i) => {
      const [size, color] = wish(i);
      // Every line hangs on a small spring, so it moves softly and swings a little
      line.speed += ((size - line.size) * 300 - line.speed * 24) * dt;
      line.size = calm ? size : Math.max(0, line.size + line.speed * dt);
      line.color = mix(line.color, color, 1 - Math.exp(-12 * dt));
      if (line.size < 0.02) return;

      const angle = (i + 0.5) / LINES * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle), y = Math.sin(angle);
      const from = radius * 1.09, to = from + line.size * radius * 0.085;
      pen.strokeStyle = `rgb(${line.color.map(Math.round)})`;
      pen.beginPath();
      pen.moveTo(side / 2 + x * from, side / 2 + y * from);
      pen.lineTo(side / 2 + x * to, side / 2 + y * to);
      pen.stroke();
    });

    // Stop drawing when the ring is gone, that saves battery
    running = mode !== "off" || lines.some(line => line.size > 0.02);
    if (running) requestAnimationFrame(draw);
  }

  function wake() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(draw);
  }

  return {
    show(newMode) { if (newMode !== mode) time = 0; mode = newMode; hold = 0; wake(); },
    parts(newParts, newHold) { parts = newParts; hold = newHold; },
    kick() { lines.forEach(line => line.speed += 16); }
  };
}
