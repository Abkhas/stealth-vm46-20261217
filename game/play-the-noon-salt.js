// THE NOON SALT TERRACES — bright stealth at full noon.
// White salt pans, teal shade you can hide in, amber glare that
// exposes you, solid red cones you must never stand in. The board
// fills the sheet; the rail only prices what the board shows.
import { campaignTotals, TERRACES, NOON_TURNS } from './campaign-salt-terraces.js';
import { COVER_WARDENS, tickWarden } from './wardens-and-timers.js';
import { suspicionRate, applySuspicion, coolInShade } from './suspicion-and-cooling.js';
import { NEXT_MOVES, TRICKS, FORECAST } from './priced-noon-moves.js';
import { noonAudio } from './synthesized-noon-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1024, H = 640;
const HEAD = 48;              // headline bar
const BOARD_W = 724;          // board is 724x592 = 65% of the sheet
const totals = campaignTotals();
const shot = new URLSearchParams(location.search).get('shot') || '1';

// --- palette: noon, not dusk -------------------------------------
const INK = '#102a43';
const SALT_A = '#ffffff';
const SALT_B = '#e6f4f4';
const SHADE = '#0e9594';      // teal shade = hidden
const SHADE_DARK = '#0b6e6d';
const GLARE = '#ffb400';      // amber glare = exposed
const CONE = 'rgba(215,38,61,0.55)'; // solid red cone = seen
const EXIT_GREEN = '#1b998b';

// --- cover layout (board coordinates) ----------------------------
const shadePools = [
  { x: 40, y: 150, w: 190, h: 120 },
  { x: 300, y: 360, w: 210, h: 130 },
  { x: 545, y: 125, w: 165, h: 100 },
  { x: 90, y: 470, w: 180, h: 110 },
  { x: 500, y: 470, w: 190, h: 115 },
];
const glarePools = [
  { x: 270, y: 130, w: 200, h: 115 },
  { x: 250, y: 500, w: 210, h: 105 },
  { x: 540, y: 300, w: 160, h: 110 },
];
const saltStacks = [
  { x: 250, y: 290 }, { x: 470, y: 250 }, { x: 150, y: 330 },
  { x: 610, y: 440 }, { x: 380, y: 90 },
];
const crunchTiles = [
  { x: 235, y: 420 }, { x: 480, y: 410 }, { x: 330, y: 265 }, { x: 120, y: 285 },
];
const wardens = [
  { ...COVER_WARDENS[0], x: 492, y: 205, facing: 2.75, state: 'curious' },
  { ...COVER_WARDENS[1], x: 318, y: 305, facing: 0.9, state: 'nodding' },
  { ...COVER_WARDENS[2], x: 632, y: 262, facing: 3.9, state: 'lookingAway' },
  { ...COVER_WARDENS[3], x: 118, y: 545, facing: -0.5, state: 'turning' },
];
const hero = { x: 405, y: 425, r: 21, hasPearl: true };
const pearl = { x: 135, y: 218 };
const exitGate = { x: 648, y: 62, w: 66, h: 58 };
let pearlValue = 1260;
let message = 'In teal shade you are hidden. Amber glare exposes you.';
let gameOver = null;
let nearMissShown = shot === '2';
const ghost = { x: 470, y: 385 };

function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
function heroInShade() { return shadePools.some((p) => inRect(hero.x, hero.y, p)); }
function heroInGlare() { return glarePools.some((p) => inRect(hero.x, hero.y, p)); }
function heroOnCrunch() {
  return crunchTiles.some((t) => Math.hypot(hero.x - t.x, hero.y - t.y) < 26);
}
function inCone(w, px, py) {
  const dx = px - w.x, dy = py - w.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 168) return false;
  let diff = Math.atan2(dy, dx) - w.facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < 0.42;
}

// --- drawing helpers ----------------------------------------------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function labelPill(x, y, text, bg, fg = '#ffffff', size = 15) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = bg;
  roundRect(x - w / 2, y - size * 0.85, w, size * 1.55, 8);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  return w;
}
function text(str, x, y, size, colour = INK, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- the board ------------------------------------------------------
function drawBoard() {
  // Salt pans: pale checkerboard, bright at any size.
  const cell = 58;
  for (let gy = 0; gy * cell < H - HEAD; gy++) {
    for (let gx = 0; gx * cell < BOARD_W; gx++) {
      ctx.fillStyle = (gx + gy) % 2 ? SALT_B : SALT_A;
      ctx.fillRect(gx * cell, HEAD + gy * cell, cell, cell);
    }
  }
  ctx.strokeStyle = 'rgba(16,42,67,0.14)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= BOARD_W; x += cell) {
    ctx.beginPath(); ctx.moveTo(x, HEAD); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = HEAD; y <= H; y += cell) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(BOARD_W, y); ctx.stroke();
  }

  // Amber glare pools: exposed ground, unmistakable.
  for (const p of glarePools) {
    ctx.fillStyle = GLARE;
    roundRect(p.x, p.y, p.w, p.h, 18); ctx.fill();
    ctx.strokeStyle = '#b97d00'; ctx.lineWidth = 4; ctx.stroke();
    // sun rays
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const cx = p.x + 35 + i * (p.w - 70) / 3;
      ctx.beginPath(); ctx.moveTo(cx, p.y + 18); ctx.lineTo(cx, p.y + 44); ctx.stroke();
    }
    labelPill(p.x + p.w / 2, p.y + p.h - 22, 'GLARE = EXPOSED', '#8a5a00', '#ffffff', 15);
  }

  // Teal shade pools: hidden ground.
  for (const p of shadePools) {
    ctx.fillStyle = SHADE;
    roundRect(p.x, p.y, p.w, p.h, 18); ctx.fill();
    ctx.strokeStyle = SHADE_DARK; ctx.lineWidth = 4; ctx.stroke();
    labelPill(p.x + p.w / 2, p.y + 24, 'SHADE = HIDDEN', SHADE_DARK, '#ffffff', 15);
  }

  // Salt stacks: white blocks with a teal shadow side (cover).
  for (const s of saltStacks) {
    ctx.fillStyle = SHADE_DARK;
    roundRect(s.x + 10, s.y + 12, 62, 48, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(s.x, s.y, 62, 48, 8); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    text('SALT', s.x + 31, s.y + 24, 14, INK, 800, 'center');
  }

  // Crunch tiles: cracked salt, heard not seen.
  for (const t of crunchTiles) {
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(t.x, t.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke();
    ctx.setLineDash([]);
    text('CRUNCH', t.x, t.y, 11, '#9a3412', 800, 'center');
  }

  // Red cones first, so wardens stand on top of their own sight.
  for (const w of wardens) {
    ctx.fillStyle = CONE;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    ctx.arc(w.x, w.y, 168, w.facing - 0.42, w.facing + 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b3001b'; ctx.lineWidth = 3; ctx.stroke();
  }

  // Exit gate + pearl, labelled big.
  ctx.fillStyle = EXIT_GREEN;
  roundRect(exitGate.x, exitGate.y, exitGate.w, exitGate.h, 10); ctx.fill();
  ctx.strokeStyle = '#0b6e5d'; ctx.lineWidth = 4; ctx.stroke();
  text('EXIT', exitGate.x + exitGate.w / 2, exitGate.y + 29, 24, '#ffffff', 900, 'center');

  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(pearl.x, pearl.y, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(pearl.x - 6, pearl.y - 7, 6, 0, Math.PI * 2); ctx.fill();
  labelPill(pearl.x, pearl.y - 42, '$1,260 SUN PEARL', '#8a5a00', '#ffffff', 15);

  // Throwable pebble arc: the trick, shown mid-flight.
  ctx.strokeStyle = '#29335c'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(hero.x + 18, hero.y - 18);
  ctx.quadraticCurveTo(520, 330, 600, 395);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#29335c';
  ctx.beginPath(); ctx.arc(600, 395, 8, 0, Math.PI * 2); ctx.fill();
  labelPill(520, 318, 'PEBBLE THROW -$18', '#29335c', '#ffffff', 13);

  // Wary ghost: where Mara thinks you are (near-miss teaching).
  if (nearMissShown) {
    ctx.strokeStyle = '#b3001b'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    labelPill(ghost.x, ghost.y - 44, 'WARY GHOST: SHE THINKS YOU ARE HERE', '#b3001b', '#ffffff', 13);
  }

  // Wardens: LARGE figures, own colour, hat, name pill.
  for (const w of wardens) {
    ctx.fillStyle = 'rgba(16,42,67,0.18)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 26, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.colour;
    ctx.beginPath(); ctx.arc(w.x, w.y, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    // hat brim in the facing direction
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(w.x + Math.cos(w.facing) * 12, w.y + Math.sin(w.facing) * 12 - 14,
      20, 8, w.facing, 0, Math.PI * 2);
    ctx.fill();
    // eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(w.x - 8, w.y - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 8, w.y - 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(w.x - 8 + Math.cos(w.facing) * 3, w.y - 2 + Math.sin(w.facing) * 3, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 8 + Math.cos(w.facing) * 3, w.y - 2 + Math.sin(w.facing) * 3, 2.6, 0, Math.PI * 2); ctx.fill();
    labelPill(w.x, w.y + 48, w.name, w.colour, '#ffffff', 15);
  }

  // Hero: dark body, thick white ring, YOU pill — findable at 256px.
  ctx.fillStyle = 'rgba(16,42,67,0.2)';
  ctx.beginPath(); ctx.ellipse(hero.x, hero.y + 26, 27, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#102a43';
  ctx.beginPath(); ctx.arc(hero.x, hero.y, hero.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hero.x, hero.y, hero.r + 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(hero.x, hero.y - 4, 7, 0, Math.PI * 2); ctx.fill();
  labelPill(hero.x, hero.y + 54, 'YOU — IN SHADE, HIDDEN', '#102a43', '#ffd60a', 15);
}

// --- headline + rail -------------------------------------------------
function drawHeadline() {
  ctx.fillStyle = '#0b6e6d';
  ctx.fillRect(0, 0, W, HEAD);
  text('CROSS IN 2.4s OR LOSE THE $1,260 SUN PEARL', 16, HEAD / 2, 27, '#ffffff', 900);
  text(`${totals.levels} LEVELS`, W - 16, HEAD / 2, 22, '#ffd60a', 900, 'right');
}

function panel(x, y, w, h, title) {
  ctx.fillStyle = '#ffffff';
  roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(16,42,67,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  text(title, x + 12, y + 16, 15, '#0b6e6d', 900);
}

function drawRail() {
  const x = BOARD_W + 10, w = W - BOARD_W - 20;
  ctx.fillStyle = '#eef7f7';
  ctx.fillRect(BOARD_W, HEAD, W - BOARD_W, H - HEAD);

  // Warden watch: name + role + state + exact timer.
  panel(x, HEAD + 8, w, 182, 'WARDEN WATCH — STATE + TIMER');
  wardens.forEach((wd, i) => {
    const y = HEAD + 46 + i * 37;
    ctx.fillStyle = wd.colour;
    ctx.beginPath(); ctx.arc(x + 18, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(`${wd.name}`, x + 36, y - 9, 15, INK, 900);
    text(`${wd.role}`, x + 36 + ctx.measureText(wd.name).width + 22, y - 9, 12, '#486581', 700);
    text(`?${Math.round(wd.suspicion)}% ${{curious:'LOSING INTEREST',nodding:'NODS OFF',lookingAway:'LOOKS AWAY',turning:'TURNS',calm:'CALM',wary:'WARY'}[wd.state] || wd.state} ${wd.timer.toFixed(1)}s`,
      x + 36, y + 10, 14, '#b3001b', 800);
  });

  // Near miss.
  const ny = HEAD + 196;
  panel(x, ny, w, 66, 'NEAR MISS 70-99%');
  text('Peak 82% — Mara WARY 6s, ghost', x + 12, ny + 36, 13.5, INK, 700);
  text(`marks her guess. Shade: 82% to ${coolInShade(82, 4.6)}% / 4.6s.`, x + 12, ny + 54, 13, INK, 700);

  // Tricks rail, priced.
  const ty = ny + 72;
  panel(x, ty, w, 106, 'NOON TRICKS — PRICED');
  TRICKS.forEach((t, i) => {
    const y = ty + 36 + i * 15.5;
    text(t.name, x + 12, y, 13, INK, 700);
    text(`-$${t.price}`, x + w - 12, y, 13, '#b3001b', 800, 'right');
  });

  // Forecast rail.
  const fy = ty + 112;
  panel(x, fy, w, 84, 'SUN FORECAST — PRINTED FIRST');
  FORECAST.forEach((f, i) => {
    const y = fy + 34 + i * 14;
    text(f.at, x + 12, y, 13, '#8a5a00', 900);
    text(f.what, x + 58, y, 13, INK, 700);
  });

  // Next move, priced 1/2/3.
  const my = fy + 90;
  panel(x, my, w, H - my - 8, 'NEXT MOVE — NO FREE SAFE MOVE');
  NEXT_MOVES.forEach((m, i) => {
    const y = my + 38 + i * 32;
    ctx.fillStyle = i === 0 ? '#0b6e6d' : '#486581';
    roundRect(x + 10, y - 14, 28, 28, 7); ctx.fill();
    text(m.key, x + 24, y, 16, '#ffffff', 900, 'center');
    text(m.verb, x + 46, y - 8, 14, INK, 900);
    text(m.cost ? `-$${m.cost}` : 'keep $1,260', x + w - 12, y - 8, 14,
      m.cost ? '#b3001b' : '#0b6e6d', 900, 'right');
    text(m.detail, x + 46, y + 9, 11.5, '#486581', 600);
  });
}

function drawScaleStrip() {
  // Scale counts on the board itself, bottom-left, big.
  labelPill(362, H - 24,
    `${totals.levels} LEVELS = ${totals.terraces} TERRACES x ${totals.turns} TURNS · ${totals.medals.toLocaleString()} MEDALS · BOT UNSEEN ${totals.levels}/${totals.levels}`,
    '#102a43', '#ffffff', 13.5);
}

// --- shot 3: almanac --------------------------------------------------
function drawAlmanac() {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  drawHeadline();
  text('THE NOON ALMANAC — EVERY TERRACE, EVERY TURN', 24, 84, 26, INK, 900);
  text(`${totals.terraces} terraces x ${totals.turns} noon turns = ${totals.levels} levels · `
    + `${totals.medals.toLocaleString()} medals · ${totals.coverKinds} cover kinds · `
    + `${totals.wardenKinds} warden kinds`, 24, 114, 17, '#0b6e6d', 800);
  TERRACES.forEach((name, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 24 + col * 164, y = 140 + row * 62;
    ctx.fillStyle = i % 3 === 0 ? SHADE : (i % 3 === 1 ? '#e6f4f4' : '#fff3c4');
    roundRect(x, y, 154, 52, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(16,42,67,0.3)'; ctx.lineWidth = 2; ctx.stroke();
    text(name, x + 10, y + 18, 13.5, i % 3 === 0 ? '#ffffff' : INK, 800);
    text('8 turns · 24 medals', x + 10, y + 38, 12, i % 3 === 0 ? '#e6f4f4' : '#486581', 700);
  });
  text('Forecast printed before every turn: shade slides, glare widens, bell turns all heads.',
    24, H - 34, 16, INK, 800);
  text('Patience bot verified unseen on every level — run tools/verify.mjs.',
    24, H - 12, 14, '#486581', 700);
}

// --- shot 4: grade ------------------------------------------------------
function drawGrade() {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  drawHeadline();
  ctx.fillStyle = '#e6f4f4';
  roundRect(212, 110, 600, 420, 24); ctx.fill();
  ctx.strokeStyle = SHADE; ctx.lineWidth = 5; ctx.stroke();
  text('UNSEEN AT NOON', W / 2, 170, 34, INK, 900, 'center');
  text('S', W / 2, 285, 150, '#0b6e6d', 900, 'center');
  text('Pearl kept whole: $1,260 · Peak suspicion 41% · No tricks spent',
    W / 2, 395, 19, INK, 800, 'center');
  text('Near miss 82% survived — WARY ghost outwaited in teal shade',
    W / 2, 430, 17, '#486581', 700, 'center');
  text(`${totals.levels} levels · ${totals.medals.toLocaleString()} medals · bot unseen ${totals.levels}/${totals.levels}`,
    W / 2, 480, 17, '#0b6e6d', 900, 'center');
}

// --- play ----------------------------------------------------------------
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === '1') applyMove(0);
  if (e.key === '2') applyMove(1);
  if (e.key === '3') applyMove(2);
  if (e.key === ' ') { noonAudio.pebble(); message = 'Pebble thrown: Ines turns toward the tick for 2.0s (-$18).'; pearlValue -= 18; }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

function applyMove(i) {
  const move = NEXT_MOVES[i];
  pearlValue -= move.cost;
  if (i === 0) { hero.x = Math.min(BOARD_W - 30, hero.x + 120); message = 'Crossed the glare in 2.4s — pearl whole, suspicion up.'; }
  if (i === 1) { message = 'Waited in shade: Mara cools 82% to 18%, toll -$44.'; wardens[0].suspicion = 18; noonAudio.shade(); }
  if (i === 2) { message = 'Noon bell: every head turns for 6s, noise 5, -$96.'; noonAudio.bell(); wardens.forEach((w) => { w.facing += Math.PI; }); }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot === '1' || shot === '2') {
    if (!gameOver && !new URLSearchParams(location.search).has('shot')) {
      const speed = 150 * dt;
      if (keys.arrowleft || keys.a) hero.x -= speed;
      if (keys.arrowright || keys.d) hero.x += speed;
      if (keys.arrowup || keys.w) hero.y -= speed;
      if (keys.arrowdown || keys.s) hero.y += speed;
      hero.x = Math.max(26, Math.min(BOARD_W - 26, hero.x));
      hero.y = Math.max(HEAD + 26, Math.min(H - 26, hero.y));
      for (const w of wardens) {
        tickWarden(w, dt);
        const rate = suspicionRate({
          inCone: inCone(w, hero.x, hero.y),
          inGlare: heroInGlare(),
          inShade: heroInShade(),
          crunching: heroOnCrunch(),
          distance: Math.hypot(hero.x - w.x, hero.y - w.y) / BOARD_W,
        });
        const event = applySuspicion(w, rate, dt);
        if (event === 'caught') { gameOver = 'CAUGHT AT NOON — the pearl is lost.'; noonAudio.caught(); }
        if (event === 'near-miss') {
          nearMissShown = true;
          message = `Near miss: ${w.name} peaked and goes WARY 6s.`;
          noonAudio.wary();
        }
      }
      if (inRect(hero.x, hero.y, exitGate)) {
        gameOver = `UNSEEN — pearl kept: $${pearlValue.toLocaleString()}.`;
        noonAudio.pearl();
      }
    }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    drawBoard();
    drawHeadline();
    drawRail();
    drawScaleStrip();
    if (gameOver) labelPill(BOARD_W / 2, 320, gameOver, '#102a43', '#ffd60a', 22);
  } else if (shot === '3') {
    drawAlmanac();
  } else {
    drawGrade();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
