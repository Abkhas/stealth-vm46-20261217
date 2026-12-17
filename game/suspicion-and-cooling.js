// Suspicion is one number with honest arithmetic. Seen in a red
// cone it climbs; standing in amber glare it climbs faster; hidden
// in teal shade it cools. Peaking at 70-99% without being caught is
// a near miss: the warden goes WARY for 6s and a ghost marks where
// they think you are — information you can play around.

export const NEAR_MISS_LOW = 70;
export const NEAR_MISS_HIGH = 99;
export const WARY_SECONDS = 6;

export function suspicionRate({ inCone, inGlare, inShade, crunching, distance }) {
  if (inShade && !crunching) return -14; // shade cools 82% -> 18% in ~4.6s
  let rate = 0;
  if (inCone) rate += distance < 0.25 ? 46 : 30;
  if (inGlare) rate += 38;
  if (crunching) rate += 18;
  if (!inCone && !inGlare && !crunching) rate -= 6;
  return rate;
}

export function applySuspicion(warden, rate, dt) {
  const before = warden.suspicion;
  warden.suspicion = Math.max(0, Math.min(100, before + rate * dt));
  const peaked = Math.max(warden.peak ?? 0, warden.suspicion);
  warden.peak = peaked;
  let event = null;
  if (warden.suspicion >= 100) event = 'caught';
  else if (before >= NEAR_MISS_LOW && warden.suspicion < NEAR_MISS_LOW
      && peaked <= NEAR_MISS_HIGH && !warden.nearMissed) {
    warden.nearMissed = true;
    warden.state = 'wary';
    warden.timer = WARY_SECONDS;
    event = 'near-miss';
  }
  return event;
}

export function coolInShade(suspicion, seconds) {
  return Math.max(0, Math.round(suspicion - 14 * seconds));
}
