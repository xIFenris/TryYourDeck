// Inputs contain public combat values only. One defender per attacker in this drill.
export function outcome(attackers, blocks) {
  const fallenAttackers = [], fallenDefenders = [];
  let damage = 0;
  for (const unit of attackers) {
    const blocker = blocks.get(unit.id);
    if (!blocker) damage += unit.power;
    else {
      if (unit.power >= blocker.health) fallenDefenders.push(blocker);
      if (blocker.power >= unit.health) fallenAttackers.push(unit);
    }
  }
  return { damage, fallenAttackers, fallenDefenders };
}

const value = unit => 1 + unit.power + unit.health / 2;
const loss = units => units.reduce((total, unit) => total + value(unit), 0);

export function planBlocks(attackers, defenders, life) {
  const available = defenders.filter(unit => !unit.tapped);
  const blocks = new Map();
  let incoming = attackers.reduce((n, unit) => n + unit.power, 0);
  const threats = [...attackers].sort((a,b) => b.power - a.power);
  for (const unit of threats) {
    let best = -1, score = 0;
    available.forEach((blocker, index) => {
      const kills = blocker.power >= unit.health;
      const dies = unit.power >= blocker.health;
      const prevented = incoming >= life ? 10000 : unit.power;
      const benefit = prevented + (kills ? value(unit) : 0) - (dies ? value(blocker) : 0);
      if (benefit > score || (best >= 0 && benefit === score && value(blocker) < value(available[best]))) {
        score = benefit;
        best = index;
      }
    });
    if (best >= 0) {
      blocks.set(unit.id, available.splice(best, 1)[0]);
      incoming -= unit.power;
    }
  }
  return blocks;
}

function counterDamage(enemies, guards) {
  // Opposing units can ready on their next turn. Assume one guard per threat.
  const powers = enemies.filter(unit => !unit.defender).map(unit => unit.power).sort((a,b) => b-a);
  return powers.slice(guards.length).reduce((total, n) => total+n, 0);
}

export function planAttack(team, enemies, ownLife, enemyLife) {
  const ready = team.filter(unit => !unit.tapped && !unit.defender && !unit.sick && unit.power > 0);
  let best = [], score = 0;
  function consider(group) {
    const blocks = planBlocks(group, enemies, enemyLife);
    const result = outcome(group, blocks);
    const guards = team.filter(unit => !unit.tapped && !result.fallenAttackers.includes(unit)
      && (unit.vigilance || !group.includes(unit)));
    const survivors = enemies.filter(unit => !result.fallenDefenders.includes(unit));
    const danger = counterDamage(survivors, guards);
    const win = result.damage >= enemyLife;
    const gain = win ? 100000 + result.damage : result.damage + loss(result.fallenDefenders)
      - loss(result.fallenAttackers) - (danger >= ownLife ? 10000 : .6 * danger);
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
