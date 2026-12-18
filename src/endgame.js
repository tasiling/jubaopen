// Generated from endgame.ts by node tools/endgame.mjs
var MK_SETTLE = (function () {
// Inputs are settled, public values in action order. A round may end without a score target.

function settle(previous, input) {
  if (previous?.phase === 'FINISHED') return previous
  const revision = (previous?.revision ?? 0) + 1
  const { order, scores = {}, targetScore } = input
  const threatThreshold = input.threatThreshold ?? Math.ceil(targetScore * 0.8)
  const locked = previous?.phase === 'FINAL_ROUND'
  const threats = order.filter(id => scores[id] >= threatThreshold ||
    (input.protectWarning && previous?.threats.includes(id)))
  const leader = threats.reduce((best, id) =>
    best === null || scores[id] > scores[best] ? id : best, null)
  const first = order.find(id => scores[id] >= targetScore) ?? null
  const final = locked || input.ended || (input.final ?? first !== null)
  const triggeredByPlayerId = locked ? previous.triggeredByPlayerId :
    final ? (input.trigger === undefined ? first : input.trigger) : null
  const completed = new Set([...(previous?.completedFinalTurnPlayerIds ?? []), ...(input.completed ?? [])])
  const remaining = input.pending ?? (locked ? previous.pending : order.slice(order.indexOf(triggeredByPlayerId ?? '') + 1))
  const pending = final && !input.ended ? order.filter(id => remaining.includes(id) && !completed.has(id)) : []
  return {
    phase: input.ended ? 'FINISHED' : final ? 'FINAL_ROUND' :
      (input.warning ?? threats.length > 0) ? 'THREAT_WARNING' : 'NORMAL',
    revision, targetScore, threatThreshold, triggeredByPlayerId, pending,
    completedFinalTurnPlayerIds: final ? order.filter(id => !pending.includes(id)) : [],
    threats: final ? [] : threats, leader, gap: leader ? Math.max(0, targetScore - scores[leader]) : 0,
    bannerEvent: final ? previous?.bannerEvent ?? { bannerVersion: revision } : null
  }
}
return settle;
})();
if (typeof module !== "undefined") module.exports = MK_SETTLE;
