export type Readiness = { kind: 'loading'; progress: number; queued?: boolean /* play was pressed: starts when they are in */ } | { kind: 'ready' } | { kind: 'error'; message: string }
export type ModeOption = 'original' | 'major' | 'minor'
