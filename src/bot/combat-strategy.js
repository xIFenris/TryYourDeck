// Inputs contain public combat values only. One defender per attacker in this drill.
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
    unit, blocker:blocks.get(unit.id), blocked:blocks.has(unit.id), taken:0, dealt:0
  }));
  for (const first of [true,false]) {
    for (const pair of pairs) {
      const {unit,blocker} = pair;
      if (!unit) continue;
      const hasTarget = blocker || !pair.blocked || unit.trample;
      const attack = hasTarget && strikes(unit,first) ? unit.power : 0;
      const defend = blocker && strikes(blocker,first) ? blocker.power : 0;
      const required = blocker ? lethal(unit,blocker,pair.dealt) : 0;
      const spill = !blocker ? attack : unit.trample ? Math.max(0,attack-required) : 0;
      damage += spill;
      if (unit.lifelink) attackGain += attack;
      if (blocker?.lifelink) defenseGain += defend;
      if (!blocker) continue;
      if (!blocker.indestructible && attack > 0 && attack >= required) {
        fallenDefenders.push(blocker);
        pair.blocker = null;
      }
      if (!unit.indestructible && defend > 0 && defend >= lethal(blocker,unit,pair.taken)) {
        fallenAttackers.push(unit);
        pair.unit = null;
      }
      pair.dealt += attack - spill;
      pair.taken += defend;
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
    let best = -1, score = 0, saved = 0;
    available.forEach((blocker, index) => {
      if (!canBlock(unit,blocker)) return;
      const hit = outcome([unit],new Map([[unit.id,blocker]]),life);
      const prevented = potential(unit) - hit.damage + hit.defenseGain;
      const benefit = prevented + (incoming >= life && prevented > 0 ? 10000 : 0)
        + (hit.fallenAttackers.length ? value(unit) : 0)
        - (hit.fallenDefenders.length ? value(blocker) : 0);
      if (benefit > score || (best >= 0 && benefit === score && value(blocker) < value(available[best]))) {
        score = benefit;
        best = index;
        saved = prevented;
      }
    });
    if (best >= 0) {
      blocks.set(unit.id, available.splice(best, 1)[0]);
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
