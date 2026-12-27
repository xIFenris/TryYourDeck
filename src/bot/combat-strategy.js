// Inputs contain public combat values only. One defender per attacker in this drill.
function lethal(unit, target) {
  return unit.deathtouch ? 1 : target.health;
}

function exchange(unit, blocker, first) {
  const attack = Boolean(unit.firstStrike) === first ? unit.power : 0;
  const defend = blocker && Boolean(blocker.firstStrike) === first ? blocker.power : 0;
  const required = blocker ? lethal(unit,blocker) : 0;
  return {
    damage: !blocker ? attack : unit.trample ? Math.max(0,attack-required) : 0,
    kills: !!blocker && attack >= required,
    dies: !!blocker && defend >= lethal(blocker,unit),
    attackGain: unit.lifelink ? attack : 0,
    defenseGain: blocker?.lifelink ? defend : 0
  };
}

export function outcome(attackers, blocks, defendingLife = Infinity) {
  const fallenAttackers = [], fallenDefenders = [];
  let damage = 0, attackGain = 0, defenseGain = 0;
  const finished = new Set();
  for (const first of [true,false]) {
    for (const unit of attackers) {
      if (finished.has(unit.id)) continue;
      const blocker = blocks.get(unit.id);
      if (first && !unit.firstStrike && !blocker?.firstStrike) continue;
      const hit = exchange(unit,blocker,first);
      damage += hit.damage;
      attackGain += hit.attackGain;
      defenseGain += hit.defenseGain;
      if (hit.kills) fallenDefenders.push(blocker);
      if (hit.dies) fallenAttackers.push(unit);
      if (hit.kills || hit.dies) finished.add(unit.id);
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
  let incoming = attackers.reduce((n, unit) => n + unit.power, 0);
  const threats = [...attackers].sort((a,b) => b.power - a.power);
  for (const unit of threats) {
    let best = -1, score = 0, saved = 0;
    available.forEach((blocker, index) => {
      if (!canBlock(unit,blocker)) return;
      const hit = outcome([unit],new Map([[unit.id,blocker]]),life);
      const prevented = unit.power - hit.damage + hit.defenseGain;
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
  for (const unit of enemies.filter(u=>!u.defender).sort((a,b)=>b.power-a.power)) {
    if (!unit.flying && ground) ground--;
    else if (air) air--;
    else damage += unit.power;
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
    ready.sort((a,b) => b.power - a.power);
    for (const count of [1, Math.ceil(ready.length/2), ready.length]) consider(ready.slice(0,count));
  }
  return best.map(unit => unit.id);
}
