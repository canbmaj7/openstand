// Tempo practice: how many speed-up steps apply on a chorus. With `total` choruses given, the tempo climbs
// to the middle of the tune's choruses and comes back down the same way, ending where it started.
export function rampStep(chorus: number, every: number, total?: number): number {
  const length = Math.max(1, Math.floor(every || 1))
  const step = Math.floor(Math.max(0, chorus) / length)
  if (total === undefined) return step
  const last = Math.floor(Math.max(0, total - 1) / length)
  return Math.max(0, Math.min(step, last - step))
}
