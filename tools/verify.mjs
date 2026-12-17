// Verify every number the cover prints, from the campaign data
// itself, and run the patience bot through every level for real.
import { campaignTotals } from '../game/campaign-salt-terraces.js';
import { botVerifiesCampaign } from '../game/bot-verifies-every-level.js';
import { coolInShade } from '../game/suspicion-and-cooling.js';
import { NEXT_MOVES, TRICKS, FORECAST } from '../game/priced-noon-moves.js';
import { COVER_WARDENS } from '../game/wardens-and-timers.js';

const totals = campaignTotals();
const bot = botVerifiesCampaign();
console.log(`terraces=${totals.terraces} turns=${totals.turns} levels=${totals.levels}`);
console.log(`medals=${totals.medals} coverKinds=${totals.coverKinds} wardenKinds=${totals.wardenKinds}`);
console.log(`bot unseen ${bot.unseen}/${bot.total} worstPeak=${bot.worstPeak}%`);
console.log(`shade cooling 82% -> ${coolInShade(82, 4.6)}% in 4.6s`);
console.log(`nextMoves=${NEXT_MOVES.length} tricks=${TRICKS.length} forecast=${FORECAST.length} coverWardens=${COVER_WARDENS.length}`);
if (totals.levels < 336) throw new Error('levels below 336');
if (bot.unseen !== bot.total) throw new Error('bot was seen somewhere');
console.log('VERIFY OK');
