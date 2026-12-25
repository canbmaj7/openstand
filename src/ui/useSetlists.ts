import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadSetlists, removeSetlist, saveSetlist } from '../library/db'
import { arranged, freeName, insertAt, addTune, addTunes, createSetlist, move, nextShuffledTuneId, nextTuneId, prevTuneId, removeAt, sorted, type Setlist, type SetlistSort } from '../music/setlist'
import type { Tune } from '../music/songs'

const PLAY_THROUGH_KEY = 'openstand:play-through'
const SHUFFLE_KEY = 'openstand:setlist-shuffle'
const REPEAT_KEY = 'openstand:setlist-repeat'
const ORDER_KEY = 'openstand:setlist-order'
const PLAY_THROUGH_DELAY_MS = 1000

function loadFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

function loadOrder(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function saveFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    // Storage may be disabled in private browsing
  }
}

interface UseSetlistsOptions {
  tunes: Tune[]
  songId: string
  showTune: (tune: Tune) => void
  startNext: () => void
  onError: (message: string) => void
}

export interface SetlistPosition {
  setlistId: string
  name: string
  index: number
  total: number
}

export function useSetlists({ tunes, songId, showTune, startNext, onError }: UseSetlistsOptions) {
  const [setlists, setSetlistsState] = useState<Setlist[]>([])
  const setlistsRef = useRef<Setlist[]>([])
  const commitSetlists = useCallback((next: Setlist[]) => {
    setlistsRef.current = next
    setSetlistsState(next)
  }, [])
  // Empty until the player moves a setlist: the ones changed last come first
  const [order, setOrder] = useState(loadOrder)
  const shownSetlists = useMemo(() => arranged(setlists, order), [setlists, order])
  const moveSetlist = useCallback(
    (id: string, toId: string) => {
      const ids = shownSetlists.map((s) => s.id)
      const [from, to] = [ids.indexOf(id), ids.indexOf(toId)]
      if (from < 0 || to < 0 || from === to) return
      ids.splice(to, 0, ...ids.splice(from, 1))
      setOrder(ids)
      try {
        localStorage.setItem(ORDER_KEY, JSON.stringify(ids))
      } catch {
        // Storage may be disabled in private browsing
      }
    },
    [shownSetlists],
  )
  const [openSetlistId, setOpenSetlistId] = useState<string | null>(null)
  const [activeSetlistId, setActiveSetlistId] = useState<string | null>(null)
  const [playThrough, setPlayThrough] = useState<boolean>(() => loadFlag(PLAY_THROUGH_KEY))
  const [shuffle, setShuffle] = useState<boolean>(() => loadFlag(SHUFFLE_KEY))
  const [repeat, setRepeat] = useState<boolean>(() => loadFlag(REPEAT_KEY))
  const playedRef = useRef<Set<string>>(new Set())

  const timerRef = useRef(0)
  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = 0
    }
  }, [])

  useEffect(() => () => clearTimer(), [clearTimer])

  const reload = useCallback(async () => {
    const loaded = await loadSetlists(onError)
    commitSetlists(loaded)
  }, [commitSetlists, onError])

  useEffect(() => {
    let cancelled = false
    void loadSetlists(onError).then((loaded) => {
      if (!cancelled) commitSetlists(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [commitSetlists, onError])

  const updateSetlist = useCallback(
    (id: string, transform: (current: Setlist) => Setlist) => {
      const current = setlistsRef.current.find((s) => s.id === id)
      if (!current) return
      const transformed = transform(current)
      if (transformed === current) return
      const updated = { ...transformed, updatedAt: Date.now() }
      commitSetlists(setlistsRef.current.map((s) => (s.id === id ? updated : s)))
      void saveSetlist(updated, onError)
    },
    [commitSetlists, onError],
  )

  const create = useCallback(
    (name: string, initialTuneId?: string): Setlist => {
      const base = createSetlist(freeName(name, setlistsRef.current))
      const created = initialTuneId ? addTune(base, initialTuneId) : base
      commitSetlists([created, ...setlistsRef.current])
      void saveSetlist(created, onError)
      return created
    },
    [commitSetlists, onError],
  )

  // From a link. Opening the same link again opens the setlist it made the first time.
  const addShared = useCallback(
    async (name: string, tuneIds: string[]) => {
      const base = createSetlist(name)
      const ids = [...new Set(tuneIds)]
      const saved = await loadSetlists(onError)
      const same = saved.find((s) => s.name === base.name && s.tuneIds.join() === ids.join())
      const shared = same ?? { ...base, tuneIds: ids }
      if (!same) await saveSetlist(shared, onError)
      await reload()
      setOpenSetlistId(shared.id)
      setActiveSetlistId(shared.id)
    },
    [onError, reload],
  )

  const rename = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      const free = freeName(trimmed, setlistsRef.current.filter((s) => s.id !== id))
      updateSetlist(id, (s) => (s.name === free ? s : { ...s, name: free }))
    },
    [updateSetlist],
  )

  const duplicate = useCallback(
    (id: string, name: string) => {
      const original = setlistsRef.current.find((s) => s.id === id)
      if (!original) return
      const copy = { ...createSetlist(freeName(name, setlistsRef.current)), tuneIds: [...original.tuneIds] }
      commitSetlists([copy, ...setlistsRef.current])
      void saveSetlist(copy, onError)
      setOpenSetlistId(copy.id)
    },
    [commitSetlists, onError],
  )

  const sort = useCallback((id: string, by: SetlistSort) => updateSetlist(id, (s) => sorted(s, tunes, by)), [tunes, updateSetlist])

  const remove = useCallback(
    (id: string) => {
      if (activeSetlistId === id) {
        clearTimer()
        playedRef.current = new Set()
        setActiveSetlistId(null)
      }
      if (openSetlistId === id) setOpenSetlistId(null)
      commitSetlists(setlistsRef.current.filter((s) => s.id !== id))
      void removeSetlist(id, onError)
    },
    [activeSetlistId, clearTimer, commitSetlists, onError, openSetlistId],
  )

  const add = useCallback(
    (setlistId: string, tuneId: string) => {
      updateSetlist(setlistId, (s) => addTune(s, tuneId))
    },
    [updateSetlist],
  )

  const addAll = useCallback((setlistId: string, ids: string[]) => updateSetlist(setlistId, (s) => addTunes(s, ids)), [updateSetlist])

  const removeTuneAt = useCallback(
    (setlistId: string, index: number) => {
      updateSetlist(setlistId, (s) => removeAt(s, index))
    },
    [updateSetlist],
  )

  const restoreTuneAt = useCallback(
    (setlistId: string, tuneId: string, index: number) => updateSetlist(setlistId, (s) => insertAt(s, tuneId, index)),
    [updateSetlist],
  )

  const moveTune = useCallback(
    (setlistId: string, from: number, to: number) => {
      updateSetlist(setlistId, (s) => move(s, from, to))
    },
    [updateSetlist],
  )

  const selectTune = useCallback(
    (setlistId: string, tune: Tune) => {
      clearTimer()
      playedRef.current = new Set([tune.id])
      setActiveSetlistId(setlistId)
      showTune(tune)
    },
    [clearTimer, showTune],
  )

  const clearActive = useCallback(() => {
    clearTimer()
    playedRef.current = new Set()
    setActiveSetlistId(null)
  }, [clearTimer])

  const togglePlayThrough = useCallback(() => {
    setPlayThrough((prev) => {
      const next = !prev
      if (!next) clearTimer()
      saveFlag(PLAY_THROUGH_KEY, next)
      return next
    })
  }, [clearTimer])

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev
      saveFlag(SHUFFLE_KEY, next)
      return next
    })
  }, [])

  const toggleRepeat = useCallback(() => {
    setRepeat((prev) => {
      saveFlag(REPEAT_KEY, !prev)
      return !prev
    })
  }, [])

  const tuneMap = useMemo(() => new Map(tunes.map((t) => [t.id, t])), [tunes])

  const activePosition = useMemo<SetlistPosition | null>(() => {
    if (!activeSetlistId) return null
    const active = setlists.find((s) => s.id === activeSetlistId)
    if (!active) return null
    const validIds = active.tuneIds.filter((id) => tuneMap.has(id))
    const index = validIds.indexOf(songId)
    if (index === -1) return null
    return { setlistId: active.id, name: active.name, index, total: validIds.length }
  }, [activeSetlistId, setlists, songId, tuneMap])

  const latestRef = useRef({ playThrough, shuffle, repeat, activeSetlistId, setlists, tuneMap, songId, showTune, startNext })
  useEffect(() => {
    latestRef.current = { playThrough, shuffle, repeat, activeSetlistId, setlists, tuneMap, songId, showTune, startNext }
  })

  const onTrackEnded = useCallback((): boolean => {
    const {
      playThrough: pt,
      shuffle: sh,
      repeat: rp,
      activeSetlistId: activeId,
      setlists: lists,
      tuneMap: map,
      songId: currentId,
      showTune: open,
      startNext: playNext,
    } = latestRef.current
    if (!pt || !activeId) return false
    const active = lists.find((s) => s.id === activeId)
    if (!active) return false
    const validIds = active.tuneIds.filter((id) => map.has(id))
    let nextId: string | null
    if (sh) {
      const result = nextShuffledTuneId(validIds, currentId, playedRef.current)
      playedRef.current = result.played
      nextId = result.nextId
    } else {
      nextId = nextTuneId({ ...active, tuneIds: validIds }, currentId, rp)
    }
    if (!nextId) return false
    const nextTune = map.get(nextId)
    if (!nextTune) return false
    clearTimer()
    open(nextTune)
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0
      playNext()
    }, PLAY_THROUGH_DELAY_MS)
    return true
  }, [clearTimer])

  const openAdjacent = useCallback(
    (dir: 1 | -1): boolean => {
      const { activeSetlistId: activeId, setlists: lists, tuneMap: map, songId: currentId, showTune: open } = latestRef.current
      if (!activeId) return false
      const active = lists.find((s) => s.id === activeId)
      if (!active) return false
      const validIds = active.tuneIds.filter((id) => map.has(id))
      const subset = { ...active, tuneIds: validIds }
      const targetId = dir === 1 ? nextTuneId(subset, currentId) : prevTuneId(subset, currentId)
      if (!targetId) return false
      const targetTune = map.get(targetId)
      if (!targetTune) return false
      clearTimer()
      playedRef.current.add(targetTune.id)
      open(targetTune)
      return true
    },
    [clearTimer],
  )

  const hasAdjacent = useCallback(
    (dir: 1 | -1): boolean => {
      if (!activePosition) return false
      return dir === 1 ? activePosition.index + 1 < activePosition.total : activePosition.index > 0
    },
    [activePosition],
  )

  return {
    setlists: shownSetlists,
    moveSetlist,
    openSetlistId,
    setOpenSetlistId,
    activeSetlistId,
    activePosition,
    playThrough,
    togglePlayThrough,
    shuffle,
    toggleShuffle,
    repeat,
    toggleRepeat,
    create,
    addShared,
    duplicate,
    sort,
    rename,
    remove,
    add,
    addAll,
    removeTuneAt,
    restoreTuneAt,
    moveTune,
    selectTune,
    clearActive,
    reload,
    onTrackEnded,
    cancelAutoPlay: clearTimer,
    openAdjacent,
    hasAdjacent,
  }
}
