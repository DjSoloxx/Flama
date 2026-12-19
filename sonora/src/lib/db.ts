// Archivos importados: se guardan como Blob en IndexedDB (sin servidor).
const NAME = 'sonora'
const STORE = 'files'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(NAME, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

export const putBlob = (id: string, b: Blob) => run('readwrite', (s) => s.put(b, id)).then(() => undefined)
export const getBlob = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id))
export const delBlob = (id: string) => run('readwrite', (s) => s.delete(id)).then(() => undefined)
