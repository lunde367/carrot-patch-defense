// This game's save data, built on the kit's save system.
import { createSave } from '../kit/js/storage.js';
import { PERKS } from './data/perks.js';
import { LEVELS } from './data/levels.js';
import { challengesFor, oldChallengesFor } from './data/challenges.js';

const defaults = () => ({
  v: 2,
  stars: [],                                   // best stars per level, by level index
  perks: {},                                   // Garden Shed tiers owned, e.g. { pouch:2 }
  seen: {},                                    // defenders already introduced
  tutorialDone: false,
  settings: { sfx:true, music:true, speed:1, diff:'normal' },
  owned: {},                                   // purchases, e.g. { remove_ads:true }
  stats: { wins:0, losses:0, kills:0, bossKills:0, flowerSeeds:0 },
  ach: {},                                     // achievements earned, id → date
  diary: {},                                   // diary pages read
  skills: {},                                  // defender skills bought with challenge stars: type → { a:steps, b:steps }
  rating: {},                                  // the 'enjoying the game?' question: asks, last, never, done
  chal: {},                                    // challenge stars earned: level index → { challenge id: true }
  chalV: 2,                                    // which set of challenge goals `chal` refers to (2 = December 2026)
  intros: {},                                  // levels whose intro card was shown
  ended: false,
  endless: { best:0, runs:0 },                 // Endless Garden: best wave cleared, games played                                // the ending has been seen
  parts: {},                                   // story parts whose title card was shown
  fold: {},                                    // home screen: parts the player opened (true) or closed (false)
  pests: null,                                 // pests already introduced with a card (null = not set up yet)
  fast3Until: 0,                               // 3× speed is unlocked until this time (ms), from watching an ad
  bonusStars: 0,                               // extra stars earned from ads
  adStars: { day:'', n:0 },                    // bonus stars claimed today (2 a day)
});

// Upgrade older saves to the current shape so updates never wipe progress.
function migrate(d, base){
  const out = { ...base, ...d, v:base.v,
    stars: Array.isArray(d.stars) ? d.stars : [],
    perks: { ...(d.perks||{}) }, seen: { ...(d.seen||{}) },
    settings: { ...base.settings, ...(d.settings||{}) },
    owned: { ...(d.owned||{}) }, stats: { ...base.stats, ...(d.stats||{}) }, ach: { ...(d.ach||{}) }, diary: { ...(d.diary||{}) }, parts: { ...(d.parts||{}) }, intros: { ...(d.intros||{}) }, chal: { ...(d.chal||{}) }, rating: { ...(d.rating||{}) }, skills: (o => { delete o.ladybug; return o; })(JSON.parse(JSON.stringify(d.skills||{}))),   /* the Ladybug Nest is gone: its skill stars come back */ endless: { ...base.endless, ...(d.endless||{}) }, fold: { ...(d.fold||{}) }, pests: d.pests ? { ...d.pests } : null, adStars: { ...base.adStars, ...(d.adStars||{}) } };
  // The challenge goals changed in December 2026: a star earned in a slot moves to the new goal in that slot.
  if (!(d.chalV >= 2)){
    const moved = {};
    for (const [gi, got] of Object.entries(out.chal)){ const L = LEVELS[+gi]; if (!L) continue;
      const was = oldChallengesFor(L), now = challengesFor(L), m = {};
      was.forEach((id, i) => { if (got[id] && now[i]) m[now[i]] = true; });
      const n = Object.keys(got).length, room = () => Object.keys(m).length < n;   // never lose or gain a star
      for (const id of Object.keys(got)) if (room() && now.includes(id)) m[id] = true;   // same goal in a different slot
      for (const id of now) if (room()) m[id] = true;
      moved[gi] = m; }
    out.chal = moved; out.chalV = 2;
  }
  if (!d.v || d.v < 2){
    // v1 players already know the basics; introduce only defenders they haven't reached.
    out.tutorialDone = out.stars.some(Boolean);
  }
  return out;
}

export const Save = createSave({
  key: 'carrot-patch-save', defaults, migrate,
  legacy: () => { const old = JSON.parse(localStorage.getItem('cpd-prog2')); return old && old.stars ? { stars:old.stars } : null; },
});

// Stars: earned (best per level), spent in the shed, and left to spend.
// The Endless Garden pays a star for every 3 waves of your best run.
export const endlessStars = () => Math.floor((Save.data.endless.best||0)/3);
export const starsEarned = () => Save.data.stars.reduce((a,b)=>a+(b||0),0) + (Save.data.bonusStars||0) + endlessStars();
// Part 4 has begun once the last Part 3 garden is beaten: the Sprayer is put away and its upgrades are free again.
export const PART4 = LEVELS.findIndex(l => l.ch.act===4);
export const part4Open = () => (Save.data.stars[PART4-1]||0) > 0;
export const sprayStars = () => PERKS.filter(p => p.spray).reduce((sum,p)=>sum+p.costs.slice(0,Save.data.perks[p.id]||0).reduce((a,b)=>a+b,0),0);
export const starsSpent = () => PERKS.reduce((sum,p)=>sum+(p.spray && part4Open() ? 0 : p.costs.slice(0,Save.data.perks[p.id]||0).reduce((a,b)=>a+b,0)),0);
export const starsLeft = () => starsEarned() - starsSpent();
