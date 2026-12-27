// Inputs contain public combat values only.
function lethal(unit, target, marked) {
  return Math.min(unit.deathtouch ? 1 : Infinity, Math.max(0,target.health-marked));
}

const strikes = (unit, first) => unit.doubleStrike || Boolean(unit.firstStrike) === first;
const potential = unit => unit.power * (unit.doubleStrike ? 2 : 1);

export function outcome(attackers, blocks, defendingLife = Infinity) {
  const fallenAttackers = [], fallenDefenders = [];
  let damage = 0, attackGain = 0, defenseGain = 0;
  // Mark damage locally so repeated previews never mutate the battlefield.
  const pairs = attackers.map(unit=>({
    unit, blocked:blocks.has(unit.id), taken:0,
    guards:[].concat(blocks.get(unit.id) ?? []).map(card=>({card,marked:0}))
  }));
  for (const first of [true,false]) {
    for (const pair of pairs) {
      const {unit,guards} = pair;
      if (!unit) continue;
      const hasTarget = guards.length || !pair.blocked || unit.trample;
      let remaining = hasTarget && strikes(unit,first) ? unit.power : 0;
      if (unit.lifelink) attackGain += remaining;
      let touched = false;
      // All blockers still deal their simultaneous damage before casualties leave.
      pair.guards = guards.filter((guard,i)=>{
        const {card} = guard;
        const required = lethal(unit,card,guard.marked);
        const assigned = !unit.trample && i === guards.length-1 ? remaining : Math.min(remaining,required);
        remaining -= assigned;
        guard.marked += assigned;
        if (strikes(card,first)) {
          pair.taken += card.power;
          if (card.lifelink) defenseGain += card.power;
          if (card.deathtouch && card.power > 0) touched = true;
        }
        if (card.indestructible || !assigned || assigned < required) return true;
        fallenDefenders.push(card);
        return false;
      });
      damage += remaining;
      if (!unit.indestructible && (touched || pair.taken >= unit.health)) {
        fallenAttackers.push(unit);
        pair.unit = null;
      }
    }
    // All simultaneous life changes count before checking for a loss.
    if (damage >= defendingLife + defenseGain) break;
  }
  return { damage, attackGain, defenseGain, fallenAttackers, fallenDefenders };
}

const value = unit => 1 + unit.power + unit.health / 2;
const loss = units => units.reduce((total, unit) => total + value(unit), 0);

const airGuard = unit => Boolean(unit.flying || unit.reach);
export function canBlock(attacker, blocker) {
  return !blocker.tapped && (!attacker.flying || airGuard(blocker));
}

export function planBlocks(attackers, defenders, life) {
  const available = defenders.filter(unit => !unit.tapped)
    .sort((a,b)=>Number(airGuard(a))-Number(airGuard(b)));
  const blocks = new Map();
  let incoming = attackers.reduce((n, unit) => n + potential(unit), 0);
  const threats = [...attackers].sort((a,b) => potential(b) - potential(a));
  for (const unit of threats) {
    let best = [], score = 0, saved = 0;
    const legal = available.filter(card=>canBlock(unit,card));
    function consider(group) {
      const hit = outcome([unit],new Map([[unit.id,group]]),life);
      const prevented = potential(unit) - hit.damage + hit.defenseGain;
      const benefit = prevented + (incoming >= life && prevented > 0 ? 10000 : 0)
        + (hit.fallenAttackers.length ? value(unit) : 0)
        - loss(hit.fallenDefenders) - (group.length-1)*0.1;
      if (benefit > score || (best.length && benefit === score && loss(group) < loss(best))) {
        score = benefit;
        best = group;
        saved = prevented;
      }
    }
    for (const card of legal) consider([card]);
    // Bound the additional search even when evaluating many attack subsets.
    const pool = legal.slice(0,6).sort((a,b)=>value(b)-value(a));
    for (let i=0;i<pool.length;i++) {
      for (let j=i+1;j<pool.length;j++) consider([pool[i],pool[j]]);
    }
    if (best.length) {
      blocks.set(unit.id,best);
      for (const card of best) available.splice(available.indexOf(card),1);
      incoming -= saved;
    }
  }
  return blocks;
}

function counterDamage(enemies, guards) {
  // Opposing units can ready on their next turn. Assume one guard per threat.
  let air = guards.filter(airGuard).length;
  let ground = guards.length - air;
  let damage = 0;
  for (const unit of enemies.filter(u=>!u.defender).sort((a,b)=>potential(b)-potential(a))) {
    if (!unit.flying && ground) ground--;
    else if (air) air--;
    else damage += potential(unit);
  }
  return damage;
}

export function planAttack(team, enemies, ownLife, enemyLife) {
  const ready = team.filter(unit => !unit.tapped && !unit.defender && !unit.sick && unit.power > 0);
  let best = [], score = 0;
  function consider(group) {
    const blocks = planBlocks(group, enemies, enemyLife);
    const result = outcome(group, blocks, enemyLife);
    const guards = team.filter(unit => !unit.tapped && !result.fallenAttackers.includes(unit)
      && (unit.vigilance || !group.includes(unit)));
    const survivors = enemies.filter(unit => !result.fallenDefenders.includes(unit));
    const danger = counterDamage(survivors, guards);
    const win = result.damage >= enemyLife + result.defenseGain;
    const gain = win ? 100000 + result.damage : result.damage + result.attackGain - result.defenseGain + loss(result.fallenDefenders)
      - loss(result.fallenAttackers) - (danger >= ownLife + result.attackGain ? 10000 : .6 * danger);
    if (gain > score) {
      best = group;
      score = gain;
    }
  }
  if (ready.length <= 8) {
    for (let mask = 1; mask < 2 ** ready.length; mask++) {
      consider(ready.filter((_, i) => mask & (1 << i)));
    }
  } else {
    // Limit planning work for large boards.
    ready.sort((a,b) => potential(b) - potential(a));
    for (const count of [1, Math.ceil(ready.length/2), ready.length]) consider(ready.slice(0,count));
  }
  return best.map(unit => unit.id);
}
