import { useSyncExternalStore } from 'react'

/** Mini store externo: estado inmutable + suscripción. */
export function createStore<T extends object>(initial: T) {
  let state = initial
  const subs = new Set<() => void>()
  return {
    get: () => state,
    set(patch: Partial<T> | ((s: T) => Partial<T>)) {
      const p = typeof patch === 'function' ? patch(state) : patch
      state = { ...state, ...p }
      subs.forEach((f) => f())
    },
    subscribe(f: () => void) {
      subs.add(f)
      return () => subs.delete(f)
    },
    use(): T {
      return useSyncExternalStore(
        (f) => {
          subs.add(f)
          return () => subs.delete(f)
        },
        () => state,
      )
    },
  }
}
