import { canBlock, outcome, planAttack, planBlocks } from "../bot/combat-strategy.js";

export function publicUnits(state, side) {
  const bot = side === "bot";
  const list = bot ? state.botDeck.field : state.creatures;
  return list.flatMap((item, index) => {
    const card = bot ? item : item.identity;
    if (!/^\d+\/[1-9]\d*$/.test(card?.stats)) return [];
    const [power, health] = card.stats.split("/").map(Number);
    return [{
      id: bot ? index : item.id, name: card.name, power, health, tapped: Boolean(item.tapped),
      doubleStrike:!!card.doubleStrike, indestructible:!!card.indestructible,
      firstStrike:!!card.firstStrike, trample:!!card.trample,
      deathtouch:!!card.deathtouch, lifelink:!!card.lifelink,
      flying:!!card.flying, reach:!!card.reach,
      defender: card.defender, vigilance: card.vigilance, sick: item.entered === state.turn && !card.haste
    }];
  });
}

export function startBotCombat(state) {
  const team = publicUnits(state,"bot"), enemies = publicUnits(state,"player");
  const ids = planAttack(team, enemies, state.players.bot.life, state.players.player.life);
  if (!ids.length) return finishPractice(state);
  return { ...state, phase:"BOT_BLOCKS", combat:{side:"bot", ids, pairs:[]} };
}

export function startPlayerCombat(state) {
  const attackers = publicUnits(state,"player").filter(unit => state.attackers.includes(unit.id));
  if (attackers.length !== state.attackers.length || attackers.some(unit => unit.tapped || unit.sick || unit.defender)) return state;
  const blocks = planBlocks(attackers, publicUnits(state,"bot"), state.players.bot.life);
  const pairs = [...blocks].flatMap(([a,group]) => group.map(b=>[a,b.id]));
  return { ...state, phase:"BOT_BLOCKS", combat:{side:"player", ids:state.attackers, pairs}, attackers:[] };
}

export function finishPractice(state) {
  const turn = state.turn + 1;
  return { ...state, turn, phase:state.guided ? "READY" : "MAIN_PHASE", attackers:[],
    log:[{turn, message:"Du bist am Zug. Physische Karten prüfen und enttappen."}, ...state.log] };
}

export function previewCombat(state, choices, priority) {
  if (state.phase !== "BOT_BLOCKS" || !state.combat) return null;
  const { side, ids, pairs } = state.combat;
  const defending = side === "bot" ? "player" : "bot";
  const attackers = publicUnits(state,side).filter(unit => ids.includes(unit.id));
  const defenders = publicUnits(state,defending).filter(unit => !unit.tapped);
  const blocks = new Map(), used = new Set();
  for (const [a,b] of side === "bot" ? (choices ?? []) : pairs) {
    const blocker = defenders.find(unit => unit.id === b);
    if (!blocker || used.has(b) || !ids.includes(a)) return null;
    used.add(b);
    const attacker = attackers.find(unit=>unit.id === a);
    if (!attacker || !canBlock(attacker,blocker)) return null;
    if (!blocks.has(a)) blocks.set(a,[]);
    blocks.get(a).push(blocker);
  }
  if (side === "player" && priority) {
    for (const [id,order] of priority) {
      const group = blocks.get(id);
      if (!group || group.length !== order.length || new Set(order).size !== group.length ||
        !group.every(card=>order.includes(card.id))) return null;
      group.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
    }
  }
  if (side === "bot") for (const group of blocks.values()) {
    group.sort((a,b)=>Number(a.indestructible)-Number(b.indestructible) || b.power-a.power);
  }
  return { attackers, defenders, blocks, defending, ...outcome(attackers, blocks, state.players[defending].life) };
}

export function resolveCombat(state, choices, priority) {
  const result = previewCombat(state, choices, priority);
  if (!result) return state;
  const { damage, defending, fallenAttackers, fallenDefenders } = result;
  const { side, ids } = state.combat;
  const dead = who => new Set((who === side ? fallenAttackers : fallenDefenders).map(unit => unit.id));
  const lostBot = dead("bot"), lostPlayer = dead("player");
  const deck = state.botDeck;
  const graveyard = [...deck.graveyard, ...deck.field.filter((_, i) => lostBot.has(i))];
  const field = deck.field.flatMap((item,i) => lostBot.has(i) ? [] :
    [side === "bot" && ids.includes(i) && !item.vigilance ? { ...item, tapped:true } : item]);
  const creatures = state.creatures.filter(item => !lostPlayer.has(item.id)).map(item =>
    side === "player" && ids.includes(item.id) && !item.identity.vigilance ? { ...item, tapped:true } : item);
  const players = {
    player: { ...state.players.player, graveyardCount:state.players.player.graveyardCount + lostPlayer.size },
    bot: { ...state.players.bot, graveyardCount:graveyard.length }
  };
  players[defending].life += result.defenseGain - damage;
  players[side].life += result.attackGain;
  const message = (defending === "player" ? "Du erhältst " : "Bot erhält ") + damage +
    " Schaden." + (result.attackGain || result.defenseGain ?
      " Lebensverknüpfung · Angriff +" + result.attackGain + " · Verteidigung +" + result.defenseGain : "") +
    (lostPlayer.size ? " Ablegen · Nr. " + [...lostPlayer].join(", ") : "");
  const next = { ...state, combat:null, players, creatures, botDeck:{...deck,field,graveyard},
    phase:state.guided ? "SECOND_MAIN" : "ATTACKING", log:[{turn:state.turn,message},...state.log] };
  if (players[defending].life <= 0) return { ...next, phase:"BOT_FINISHED",
    log:[{turn:state.turn,message:side === "bot" ? "Bot gewinnt den Test." : "Du gewinnst den Test."}, ...next.log] };
  return side === "bot" ? finishPractice(next) : next;
}
