// The campaign is data, not a claim: 42 named salt terraces, each
// played at 8 different noon turns (the sun swings, the shade pools
// slide one pan per turn). Every count the cover prints is summed
// from these arrays by tools/verify.mjs.

export const TERRACES = [
  'First Pan', 'Mirror Steps', 'Brine Gate', 'White Ledger', 'Noon Causeway',
  'Pearl Yard', 'Glare Hollow', 'Salt Cathedral', 'Kite Shadow', 'Low Terraces',
  'Cracked Choir', 'Sun Ledger', 'Pale Bastion', 'Wardens Walk', 'Evaporation Row',
  'Crystal Market', 'The Bright Stair', 'Shade Auction', 'Noon Observatory',
  'Salt Amphitheatre', 'Pearl Causeway', 'White Watchtower', 'Glare Gardens',
  'Brine Observatory', 'The Long Pan', 'Kestrel Terrace', 'Mirror Bastion',
  'Noon Granary', 'Salt Colonnade', 'Pale Reservoir', 'Sunken Shade',
  'The White Spiral', 'Crystal Causeway', 'Wardens Terrace', 'Noon Aqueduct',
  'Pearl Observatory', 'Glare Bastion', 'Salt Meridian', 'The Bright Vault',
  'Evaporation Crown', 'Noon Saltworks', 'The Last Terrace',
];

export const NOON_TURNS = [
  '11:20 sun east', '11:35 shade slides', '11:50 glare widens', '12:00 full noon',
  '12:10 shade returns', '12:25 bell turn', '12:40 long shadows', '12:55 last shade',
];

// 20 kinds of cover, each with a real rule the simulation reads:
// shade hides, glare exposes, crunch is heard, stacks block sight.
export const COVER_KINDS = [
  ['teal shade pool', 'hidden', 0], ['salt stack', 'blocks sight', 0],
  ['amber glare pool', 'exposed +38%/s', 38], ['cracked salt', 'crunch noise 3', 0],
  ['brine channel', 'slow, silent', 0], ['canvas awning', 'hidden', 0],
  ['mirror pan', 'reflects cone', 22], ['kite shadow', 'moving hidden', 0],
  ['pearl crate', 'blocks sight', 0], ['low dyke', 'crouch hidden', 0],
  ['white wall', 'blocks sight', 0], ['shade sail', 'hidden', 0],
  ['glare crust', 'exposed +30%/s', 30], ['wet pan', 'splash noise 2', 0],
  ['salt arch', 'hidden', 0], ['watchtower shadow', 'hidden', 0],
  ['crystal cluster', 'blocks sight', 0], ['brine pool', 'slow, silent', 0],
  ['market canopy', 'hidden', 0], ['sun dial shadow', 'timed hidden', 0],
];

// 16 warden kinds: silhouette colour, hat, tool, and the sense that
// makes each one different to sneak past.
export const WARDEN_KINDS = [
  ['gate warden', '#d7263d', 'wide brim', 'keys', 'hears crunch'],
  ['pan walker', '#f46036', 'flat cap', 'rake', 'nods off'],
  ['glare spotter', '#ffb400', 'gold visor', 'mirror', 'sees glare'],
  ['bell keeper', '#1b998b', 'teal hood', 'bell', 'turns on bell'],
  ['brine warden', '#2e86ab', 'blue scarf', 'pole', 'hears splash'],
  ['pearl guard', '#7b2d8b', 'violet cap', 'ledger', 'counts pearls'],
  ['kite watcher', '#e4572e', 'orange hood', 'kite string', 'watches shadows'],
  ['salt foreman', '#29335c', 'navy hat', 'whistle', 'wakes others'],
  ['mirror tender', '#f2c14e', 'yellow visor', 'cloth', 'sees reflections'],
  ['dyke patrol', '#669bbc', 'grey cap', 'lantern', 'slow, thorough'],
  ['awning keeper', '#c73e1d', 'red scarf', 'pole hook', 'lifts awnings'],
  ['crystal counter', '#5f0f40', 'plum hood', 'scales', 'notices weight'],
  ['causeway guard', '#0f4c5c', 'teal cap', 'spear', 'holds the gate'],
  ['noon singer', '#9a3412', 'amber hood', 'drum', 'noise masks you'],
  ['shade broker', '#155e63', 'green visor', 'abacus', 'sells shade time'],
  ['last warden', '#111827', 'black brim', 'bell + keys', 'every sense'],
];

export const MEDALS_PER_LEVEL = 3; // unseen, no tricks, under par time
export const PEARL_VALUE = 1260;

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// One level = one terrace at one noon turn. Shade pools slide with
// the turn; wardens, glare and crunch tiles are placed by seed so
// the bot in bot-verifies-every-level.js plays the real layout.
export function levelAt(terraceIndex, turnIndex) {
  const rand = seeded(104729 * (terraceIndex + 1) + 1299709 * (turnIndex + 1));
  const shadePools = [];
  for (let i = 0; i < 5; i++) {
    shadePools.push({
      x: 0.08 + 0.18 * i + rand() * 0.05,
      y: 0.15 + rand() * 0.65,
      w: 0.13 + rand() * 0.05,
      h: 0.16 + rand() * 0.08,
      slidePerTurn: 0.012 * (turnIndex - 3),
    });
  }
  const wardens = [];
  const wardenCount = 3 + (terraceIndex % 3);
  for (let i = 0; i < wardenCount; i++) {
    wardens.push({
      kind: (terraceIndex * 3 + i * 5 + turnIndex) % WARDEN_KINDS.length,
      x: 0.2 + rand() * 0.65,
      y: 0.15 + rand() * 0.7,
      facing: rand() * Math.PI * 2,
      turnEvery: 2.4 + rand() * 2.2,
    });
  }
  return {
    terrace: TERRACES[terraceIndex],
    turn: NOON_TURNS[turnIndex],
    shadePools,
    wardens,
    glarePools: 2 + (turnIndex % 3),
    crunchTiles: 4 + (terraceIndex % 5),
    pearl: PEARL_VALUE + terraceIndex * 10,
    parSeconds: 40 + terraceIndex,
  };
}

export function campaignTotals() {
  const levels = TERRACES.length * NOON_TURNS.length;
  return {
    terraces: TERRACES.length,
    turns: NOON_TURNS.length,
    levels,
    medals: levels * MEDALS_PER_LEVEL,
    coverKinds: COVER_KINDS.length,
    wardenKinds: WARDEN_KINDS.length,
  };
}
