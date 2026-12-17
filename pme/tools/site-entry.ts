/** 娛樂聚寶盆用的入口：只帶遊戲需要的函式。打包：npm run site -- <輸出檔> */
export { DEFAULT_PACK, findPack } from '../engine/world/packs/index.ts';
export { generateCase } from '../engine/generator/case.ts';
export { buyClue, resumeSolo, startSolo, submitAccusation, viewOf } from '../engine/session/solo.ts';
export { explainProof } from '../engine/solver/explain.ts';
export { renderClue, renderPublicRules as publicRules } from '../engine/clues/render.ts';
export { ENGINE_VERSION } from '../engine/versions.ts';
export { createRng } from '../engine/random/seeded-rng.ts';
export { solveLikeHuman } from '../engine/solver/human.ts';
export { generateTable, subjectKey } from '../engine/generator/table.ts';
export { accuse, answerAsk, askAbout, chooseOffer, drawInstead, eligibleOffers, EXCHANGE_RULES, exchangeView, startExchange } from '../engine/session/exchange.ts';
export { answersLeft, botAccuse, botAnswer, botAsk, botChoose } from '../engine/session/bot.ts';
