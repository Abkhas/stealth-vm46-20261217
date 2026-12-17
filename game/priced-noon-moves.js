// Every next move is priced in dollars of pearl value, because at
// noon nothing is free: crossing spends safety, waiting spends the
// shade, and a trick spends silence. The rail prints these numbers;
// the game charges exactly these numbers.

export const NEXT_MOVES = [
  {
    key: '1', verb: 'CROSS THE GLARE', seconds: 2.4, seenDelta: 31, cost: 0,
    detail: '2.4s in amber, pearl whole',
  },
  {
    key: '2', verb: 'WAIT IN SHADE', seconds: 6, seenDelta: -64, cost: 44,
    detail: 'shade toll -$44, Mara cools 82% to 18%',
  },
  {
    key: '3', verb: 'RING THE NOON BELL', seconds: 6, seenDelta: 84, cost: 96,
    detail: 'every head turns, noise 5',
  },
];

// The tricks rail: throwable, noise and shade tools, each priced.
export const TRICKS = [
  { name: 'salt pebble throw', price: 18, effect: 'turns one head 2.0s' },
  { name: 'crunch decoy step', price: 26, effect: 'false noise 3 pans away' },
  { name: 'shade sail drop', price: 52, effect: 'new hidden pool 8s' },
  { name: 'mirror flash', price: 38, effect: 'spotter looks away 1.4s' },
  { name: 'brine splash', price: 22, effect: 'walker investigates splash' },
];

// The forecast is printed before the sun moves: shade pools slide
// one pan east at 12:10, the bell turn comes at 12:25, and the
// glare widens at 11:50. Read it, then commit.
export const FORECAST = [
  { at: '11:50', what: 'glare widens +1 pan' },
  { at: '12:10', what: 'shade slides east' },
  { at: '12:25', what: 'bell turn, all heads' },
  { at: '12:40', what: 'long shadows return' },
];

export function priceOfMove(move, secondsWaited) {
  // Waiting tolls grow by the second; the rail never lies about it.
  if (move.verb.startsWith('WAIT')) return move.cost + Math.round(secondsWaited * 3);
  return move.cost;
}
