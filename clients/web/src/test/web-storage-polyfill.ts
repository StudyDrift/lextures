/**
 * Node 22+ ships an experimental global `localStorage` / `sessionStorage` getter that returns
 * `undefined` unless `--localstorage-file` is passed. It shadows jsdom's Storage, because
 * Vitest skips globals that already exist on `globalThis`, so tests see `localStorage` as
 * undefined under Node 26. Rebind both to jsdom's implementation (or an in-memory Storage).
 */
class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length(): number {
    return this.data.size
  }
  clear(): void {
    this.data.clear()
  }
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null
  }
  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null
  }
  removeItem(key: string): void {
    this.data.delete(key)
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value))
  }
}

function usable(storage: unknown): storage is Storage {
  return (
    typeof storage === 'object' &&
    storage !== null &&
    typeof (storage as Storage).getItem === 'function' &&
    typeof (storage as Storage).clear === 'function'
  )
}

type JsdomGlobal = { jsdom?: { window?: { localStorage?: unknown; sessionStorage?: unknown } } }

for (const name of ['localStorage', 'sessionStorage'] as const) {
  let current: unknown
  try {
    current = (globalThis as Record<string, unknown>)[name]
  } catch {
    current = undefined
  }
  if (usable(current)) continue
  let fromJsdom: unknown
  try {
    fromJsdom = (globalThis as JsdomGlobal).jsdom?.window?.[name]
  } catch {
    fromJsdom = undefined
  }
  const storage = usable(fromJsdom) ? fromJsdom : new MemoryStorage()
  Object.defineProperty(globalThis, name, {
    configurable: true,
    enumerable: true,
    writable: true,
    value: storage,
  })
}
