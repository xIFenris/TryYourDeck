import { payment, sourceColor } from "./strategy.js";

// Read only the active hand, available lands and public targets.
export function planTarget(hand, lands, creatures, life, allowLand, style) {
  if (!hand.some(card=>card.effect)) return null;
  const choices = new Map();
  if (allowLand) hand.forEach((card,index)=>{
    const color = sourceColor(card);
    if (color && !choices.has(color)) choices.set(color,{color,index});
  });
  const targets = creatures.filter(item=>!item.identity.protectedTarget)
    .map(item=>{
      const [power,health] = item.identity.stats.split("/").map(Number);
      return {id:item.id,health,threat:(item.identity.defender ? 0 : power*2)
        + health + Number(!item.tapped) + Number(!!item.identity.vigilance)};
    });
  let best;
  for (const land of choices.size ? choices.values() : [null]) {
    const pool = land ? [...lands,{color:land.color}] : lands;
    const seen = new Set();
    hand.forEach(({effect,name,mana},index)=>{
      if (!effect || seen.has(name)) return;
      seen.add(name);
      const cost = payment(mana,pool);
      if (!cost) return;
      function consider(target,priority,value) {
        if (best && (priority < best.priority || (priority === best.priority &&
          (value < best.value || (value === best.value && cost.length >= best.spell.cost.length))))) return;
        best = {land,spell:{index,cost,target},priority,value};
      }
      if (effect.player) {
        const lethal = effect.damage >= life;
        consider({player:true},lethal ? 3 : 1,effect.damage);
      }
      if (effect.creature) for (const unit of targets) {
        if (effect.destroy || effect.damage >= unit.health) {
          consider({id:unit.id},2,unit.threat);
        }
      }
    });
  }
  if (best?.priority === 1 && style !== "aggro" && best.value*2 < life) return null;
  return best ?? null;
}
