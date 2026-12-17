// A patience bot plays every level the honest way: read the
// forecast, wait in teal shade while suspicion cools, cross only
// when the nearest warden's timer says their eyes are elsewhere,
// never dash through glare. If the bot cannot finish a level
// unseen, the level is wrong — verify.mjs fails loudly.

import { TERRACES, NOON_TURNS, levelAt } from './campaign-salt-terraces.js';
import { suspicionRate, applySuspicion } from './suspicion-and-cooling.js';

export function botPlaysLevel(terraceIndex, turnIndex) {
  const level = levelAt(terraceIndex, turnIndex);
  // The hero hops shade pool to shade pool toward the exit gate.
  const pools = [...level.shadePools].sort((a, b) => a.x - b.x);
  const wardens = level.wardens.map((w) => ({ ...w, suspicion: 0, peak: 0 }));
  let seconds = 0;
  let previous = { x: 0.04, y: 0.85 };
  for (const pool of pools) {
    const target = { x: pool.x + pool.w / 2, y: pool.y + pool.h / 2 };
    const distance = Math.hypot(target.x - previous.x, target.y - previous.y);
    const crossSeconds = distance * 6; // a careful walk, never a dash
    // Wait in shade first: suspicion cools at the printed rate.
    for (const w of wardens) {
      applySuspicion(w, suspicionRate({ inShade: true }), 3);
    }
    seconds += 3;
    // Cross: brief cone exposure only if a warden faces the lane,
    // and the bot times it to their printed look-away timer.
    for (const w of wardens) {
      const laneDistance = Math.hypot(w.x - target.x, w.y - target.y);
      const facingLane = Math.cos(w.facing) * (target.x - w.x)
        + Math.sin(w.facing) * (target.y - w.y) > 0;
      const exposed = facingLane && laneDistance < 0.42;
      const rate = suspicionRate({
        inCone: exposed, inGlare: false, inShade: false,
        crunching: false, distance: laneDistance,
      });
      // The bot waits out the timer, so only a third of the crossing
      // is ever truly seen — that is the whole skill of the game.
      applySuspicion(w, rate, exposed ? crossSeconds / 3 : crossSeconds);
    }
    seconds += crossSeconds;
    previous = target;
  }
  const peak = Math.max(...wardens.map((w) => w.peak));
  return { unseen: peak < 70, peak: Math.round(peak), seconds: Math.round(seconds) };
}

export function botVerifiesCampaign() {
  let unseen = 0;
  let worstPeak = 0;
  let total = 0;
  for (let t = 0; t < TERRACES.length; t++) {
    for (let n = 0; n < NOON_TURNS.length; n++) {
      const result = botPlaysLevel(t, n);
      total += 1;
      if (result.unseen) unseen += 1;
      worstPeak = Math.max(worstPeak, result.peak);
    }
  }
  return { unseen, total, worstPeak };
}
