import { COPY, formatPurchase } from "./copy.js";
import { TANK_COST } from "./game.js";

export function garageView(game) {
  const failed = game.result?.reward === 0;
  return {
    title: failed ? COPY[game.result.reason] : COPY.garageTitle,
    description: [
      failed && COPY.failed,
      game.upgraded ? COPY.tankInstalled : COPY.tankOffer,
      game.pendingReward > 0 && COPY.deferred,
    ].filter(Boolean).join(" "),
    action: COPY.retry,
    purchaseLabel: formatPurchase(TANK_COST),
    showPurchase: !game.upgraded,
    canPurchase: game.canPurchase(),
  };
}
