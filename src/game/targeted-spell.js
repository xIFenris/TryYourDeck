// Cost and card were committed when the response window opened.
export function resolveTargeted(state,countered) {
  const {pending, target, graveyard} = state.botDeck;
  const botDeck = {...state.botDeck,pending:null,target:null,graveyard:[...graveyard,pending]};
  const player = {...state.players.player};
  const bot = {...state.players.bot,graveyardCount:botDeck.graveyard.length};
  let creatures = state.creatures;
  let message = "Zauber neutralisiert.";
  if (!countered && target.player) {
    player.life -= pending.effect.damage;
    message = "Du erhältst " + pending.effect.damage + " Schaden.";
  } else if (!countered) {
    creatures = creatures.filter(item=>item.id !== target.id);
    player.graveyardCount += state.creatures.length - creatures.length;
    message = creatures.length === state.creatures.length ? "Ziel fehlt." :
      "Lege Kreatur Nr. " + target.id + " auf deinen Friedhof.";
  }
  const log = [{turn:state.turn,message},...state.log];
  const next = {...state,botDeck,creatures,players:{player,bot},log};
  if (player.life > 0) return next;
  return {...next,phase:"BOT_FINISHED",log:[{turn:state.turn,message:"Bot gewinnt den Test."},...log]};
}
