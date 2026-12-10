// Challenge stars: three extra goals on every level, open once the level has been beaten.
// They are checked when a replay is won; nothing is switched off, so the player decides how to try.
//
// Every level (after the first two) gets one goal from each of three groups, so no level has two
// goals of the same flavor, and each group rotates at its own pace so neighboring levels rarely match:
//   skill:    no crops lost · squash the boss early · few defenders at once · only a few kinds
//   limits:   no planting a certain defender · build only between waves · nothing above level 2
//   thrift:   seeds left over · no Sprayer/Compost · no Sunflowers · never sell
import { TYPES } from './towers.js';
import { SPRAY } from './spray.js';
import { FERT } from './fertilizer.js';

const BANNABLE = ['sprinkler','pine','bunny','rose','squirrel','owl','cow','scarecrow'];
const pick = (list, n) => list[((n % list.length) + list.length) % list.length];
export function challengesFor(L){
  const gi=L.gi, big=(L.cols||9)>9, spray=gi>=SPRAY.unlock && L.ch.act<4, fert=gi>=FERT.unlock;
  if (gi===0) return ['perfect','few:4'];
  if (gi===1) return ['perfect','few:6','thrifty:80'];
  const kinds=BANNABLE.filter(k => TYPES[k].unlock<=gi);
  const skill=['perfect', 'boss', `few:${(big?9:7)-(gi>=18?1:0)}`, `kinds:${gi<9?2:3}`];
  const limits=[`ban:${pick(kinds, gi*3+1)}`, 'calm', 'cap2'];
  const thrift=[`thrifty:${Math.round((100+gi*5)/10)*10}`, (spray||fert) ? 'noskills' : 'nosell', 'ban:sunflower', 'nosell'];
  const a=pick(skill, gi+(gi>>2)), b=pick(limits, gi*2+(gi>>3));
  let c=pick(thrift, gi*3+(gi>>1));
  if (c.startsWith('ban') && b.startsWith('ban')) c=thrift[0];   // never two "without planting" goals on one level
  return [a, b, c];
}
export function challengeText(id, L){
  const [k,v]=id.split(':'), spray=L.gi>=SPRAY.unlock && L.ch.act<4, fert=L.gi>=FERT.unlock;
  switch (k){
    case 'few': return `Win with ${v} defenders or fewer in the garden at once.`;
    case 'ban': return `Win without planting a ${TYPES[v].name}.`;
    case 'perfect': return 'Win without losing a single crop.';
    case 'noskills': { const f=L.ch.act===4||L.endless?'Compost':'Fertilizer'; return `Win without using ${spray&&fert?`the Sprayer or ${f}`:spray?'the Sprayer':f}.`; }
    case 'cap2': return 'Win without upgrading any defender to level 3.';
    case 'thrifty': return `Win with ${v} seeds or more left over.`;
    case 'boss': return 'Squash the boss before it gets halfway down the path.';
    case 'kinds': return `Win using only ${v} kinds of defender.`;
    case 'calm': return 'Win without planting or upgrading while a wave is running.';
    case 'nosell': return 'Win without selling a defender.';
  }
  return '';
}
// S is the finished game's state; S.track is what the player did along the way.
export function challengeMet(id, S){
  const [k,v]=id.split(':'), T=S.track;
  switch (k){
    case 'few': return T.peak<=+v;
    case 'ban': return !T.kinds[v];
    case 'perfect': return S.lives>=S.maxLives;
    case 'noskills': return !T.spray && !T.fert;
    case 'cap2': return T.maxLv<2;
    case 'thrifty': return S.seeds>=+v;
    case 'boss': return T.bossFar<.5;
    case 'kinds': return Object.values(T.kinds).filter(n => n>0).length<=+v;
    case 'calm': return !T.busy;
    case 'nosell': return !T.sold;
  }
  return false;
}
export const CHALLENGE_TOTAL = 36*3 - 1;   // every level has three, except the first (two)

// The goals levels had before December 2026. Saves from then keep their stars: a star earned for the
// old goal in a slot counts for the new goal in the same slot (see save.js).
export function oldChallengesFor(L){
  const gi=L.gi, big=(L.cols||9)>9, spray=gi>=SPRAY.unlock && L.ch.act<4, fert=gi>=FERT.unlock;
  if (gi<2) return challengesFor(L);
  const kinds=['sprinkler','pine','bunny','rose','squirrel','owl'].filter(k => TYPES[k].unlock<=gi);
  return [ gi%2 ? `few:${big?9:7}` : `ban:${kinds[(gi>>1)%kinds.length]}`, (spray||fert) && gi%3!==0 ? 'noskills' : 'perfect', gi%2 ? 'cap2' : 'thrifty:120' ];
}
