import { payment, sourceColor } from "./strategy.js";

// Only public combat values and the bot's own hand and lands enter the planner.
export function chooseReaction(hand, lands, style, life, card, blockers) {
  if (card.uncounterable || !card.creature) return null;
  const [power, health] = card.stats.split("/").map(Number);
  const immediate = card.haste && !card.defender && !blockers;
  const danger = !card.defender && power >= life && !blockers;
  const value = (card.defender ? 0 : power) + health / 2 +
    Number(!!card.vigilance) + (immediate ? 2 : 0);
  const threshold = {control:3,classic:4,midrange:4,aggro:5}[style] ?? 4;
  if (!danger && value < threshold) return null;
  let best = null;
  hand.forEach((answer,index) => {
    if (!answer.counterCreature) return;
    const cost = payment(answer.mana,lands);
    if (cost && (!best || cost.length < best.cost.length)) best = {index,cost};
  });
  return best;
}

// Select a land even when the best move is to pass with mana available.
export function reserveMana(hand, lands, style, options, allowLand, needsBlocker) {
  if (style === "aggro" || needsBlocker) return options;
  const answers = [...new Set(hand.filter(card=>card.counterCreature).map(card=>card.mana))];
  if (!answers.length) return options;
  const sources = land => land ? [...lands,{color:land.color}] : lands;
  const safe = [];
  for (const {land,spell} of options) {
    if (!spell) continue;
    const available = sources(land);
    for (const mana of answers) {
      const reserved = payment(mana,available);
      if (!reserved) continue;
      const pay = payment(hand[spell.index].mana,available.map((item,i)=>
        reserved.includes(i) ? {...item,tapped:true} : item));
      const cost = pay ?? (payment(mana,available.map((item,i)=>
        spell.cost.includes(i) ? {...item,tapped:true} : item)) ? spell.cost : null);
      if (cost) {
        safe.push({land,spell:{...spell,cost}});
        break;
      }
    }
  }
  if (safe.length) return safe;
  if (style !== "control" && options[0].spell) return options;
  const choices = allowLand ? hand.flatMap((card,index)=>{
    const color = sourceColor(card);
    return color ? [{color,index}] : [];
  }) : [];
  for (const land of choices.length ? choices : [null]) {
    if (answers.some(mana=>payment(mana,sources(land)))) return [{land,spell:null}];
  }
  return options;
}
