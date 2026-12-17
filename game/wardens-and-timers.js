// The four wardens on the cover are named people with readable
// states and exact timers — the panel prints what the code runs.
// A state is a promise: when the timer ends, the warden does the
// thing the label said, so waiting is a priced decision, not luck.

export const COVER_WARDENS = [
  {
    name: 'MARA VOSS', role: 'gate warden', colour: '#d7263d', hat: 'wide brim',
    state: 'LOSING INTEREST', suspicion: 82, timer: 3.1,
    note: 'keys jingle — heard, not seen',
  },
  {
    name: 'TOMAS REY', role: 'pan walker', colour: '#f46036', hat: 'flat cap',
    state: 'NODS OFF', suspicion: 12, timer: 0.8,
    note: 'rake down, eyes shut 0.8s',
  },
  {
    name: 'INES KATO', role: 'glare spotter', colour: '#ffb400', hat: 'gold visor',
    state: 'LOOKS AWAY', suspicion: 34, timer: 1.4,
    note: 'mirror down in 1.4s',
  },
  {
    name: 'BRUNO HALE', role: 'bell keeper', colour: '#1b998b', hat: 'teal hood',
    state: 'TURNS', suspicion: 47, timer: 1.4,
    note: 'bell turn in 1.4s',
  },
];

// State machine every warden runs: calm -> curious -> wary -> alarm,
// with the printed timer counting down to the next honest change.
export const WARDEN_STATES = {
  calm: { label: 'CALM', cone: '#e4572e', speed: 1 },
  curious: { label: 'LOSING INTEREST', cone: '#d7263d', speed: 0 },
  nodding: { label: 'NODS OFF', cone: '#f2c14e', speed: 0 },
  lookingAway: { label: 'LOOKS AWAY', cone: '#f2c14e', speed: 0 },
  turning: { label: 'TURNS', cone: '#e4572e', speed: 0.6 },
  wary: { label: 'WARY', cone: '#b3001b', speed: 1.3 },
  alarm: { label: 'ALARM', cone: '#b3001b', speed: 2 },
};

export function tickWarden(warden, dt) {
  warden.timer -= dt;
  if (warden.timer > 0) return warden.state;
  // The timer fired: do exactly what the label promised.
  if (warden.state === 'nodding') { warden.state = 'calm'; warden.timer = 2.6; }
  else if (warden.state === 'lookingAway') { warden.state = 'calm'; warden.timer = 3.0; }
  else if (warden.state === 'turning') {
    warden.facing += Math.PI / 2; warden.state = 'calm'; warden.timer = 2.8;
  } else if (warden.state === 'curious') {
    warden.suspicion = Math.max(0, warden.suspicion - 64);
    warden.state = 'calm'; warden.timer = 3.4;
  } else if (warden.state === 'wary') { warden.state = 'calm'; warden.timer = 4.0; }
  else { warden.state = 'turning'; warden.timer = 1.4; }
  return warden.state;
}
