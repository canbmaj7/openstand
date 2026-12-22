import type { NoteEvent } from '../src/engine/events'

/** Notes grouped into strokes: a strummed chord sounds string by string, each just after the last. */
export function strokesOf(events: NoteEvent[]): NoteEvent[][] {
  const groups: NoteEvent[][] = []
  for (const event of [...events].sort((a, b) => a.tick - b.tick)) {
    const group = groups[groups.length - 1]
    if (group && event.tick - group[group.length - 1].tick <= 30) group.push(event)
    else groups.push([event])
  }
  return groups
}

/** The first note of every stroke. */
export const strokeStarts = (events: NoteEvent[]): NoteEvent[] => strokesOf(events).map((stroke) => stroke[0])
