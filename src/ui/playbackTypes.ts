export type Readiness = { kind: 'loading'; progress: number } | { kind: 'ready' } | { kind: 'error'; message: string }
export type ModeOption = 'original' | 'major' | 'minor'
