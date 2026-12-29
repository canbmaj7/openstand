import type { Chart } from './chart'

// A tune in the library: a chart plus where it came from
export interface Tune {
  id: string
  chart: Chart
  source: 'example' | 'import' | 'link' | 'own'
  playlist?: string
  addedAt: number
  twin?: true // the library has the same chords under the same name in an earlier list
  editedAt?: number // when its chart was last changed in the editor
}
