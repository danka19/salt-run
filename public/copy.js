// Russian interface copy. UI state decisions live in the corresponding view/controller.
export const STATIC_COPY = Object.freeze({
  title: "Salt Run",
  brandStart: "Salt",
  brandEnd: "Run",
  fuel: "Топливо",
  route: "Маршрут",
  credits: "Кредиты",
  arena: "Трасса по солончаку",
  scene: "Багги и трасса до радиовышки",
  gas: "Газ",
  restart: "Начать сначала",
  skip: "Пропустить",
  turnTitle: "Поверни экран",
  turnDescription: "Заезд рассчитан на альбомную ориентацию.",
  space: "Пробел",
  controlHint: "или удерживай «Газ»",
});

export const COPY = Object.freeze({
  readyTitle: "До радиовышки",
  readyDescription: "Набирай ход перед песком. Сбрасывай газ перед гребёнкой.",
  start: "Начать заезд",
  basicTank: "Базовый бак",
  upgradedTank: "Увеличенный бак",
  finish: "Финиш",
  fuel: "Закончилось топливо",
  rollover: "Пикап перевернулся",

  claim: "Забрать награду",
  garageTitle: "Гараж",
  failed: "Заезд не пройден. Награда только за финиш.",
  tankInstalled: "Увеличенный бак установлен.",
  tankOffer: "Увеличенный бак даст больше топлива в следующем заезде.",
  deferred: "Отложенная награда появится после следующего финиша.",
  retry: "Новый заезд",
  pauseTitle: "Пауза",
  pauseDescription: "Нажми «Продолжить», чтобы вернуться к заезду.",
  resume: "Продолжить",

  ramp: "Трамплин",
  washboard: "Гребёнка",
  releaseGas: "отпусти газ",
  shortPresses: "короткие нажатия",
  sandSlip: "Песок · пикап теряет тягу",
  sandHold: "Песок · держи газ",
  sandAhead: "Песок впереди · набери ход",
  gapAhead: "Промоина впереди · разгонись и держи газ",
});

export const formatPercent = progress => `${progress}%`;
export const formatReward = amount => `+${amount} кр.`;
export const formatPurchase = price => `${COPY.upgradedTank} · ${price} кр.`;
export const formatApproach = (obstacle, instruction) => `${obstacle} · ${instruction}`;

export function formatRewardDetails(progress, reward, carried) {
  const summary = `Маршрут: ${formatPercent(progress)} · Награда за заезд: ${reward} кр.`;
  return carried > 0 ? `${summary} · Отложено ранее: ${carried} кр.` : summary;
}
