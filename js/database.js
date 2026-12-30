import { newKey, seal, unseal } from './security.js'
import { emptyBook } from './contacts.js'

// A single encrypted snapshot keeps location changes and contact edits atomic.
async function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('strawberry-contacts', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('local')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

function snapshot(db, update) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('local', update ? 'readwrite' : 'readonly')
    const store = tx.objectStore('local')
    const request = store.get('book')
    let result
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error || Error('Could not save. Check available storage.'))
    request.onsuccess = () => {
      result = request.result
      if (update) {
        const next = update(result)
        if (next) {
          result = next
          store.put(next, 'book')
        }
      }
    }
  })
}

export async function connect() {
  const db = await open()
  let row = await snapshot(db)
  if (!row) {
    const key = await newKey()
    const first = { revision: 0, key, ...await seal(key, emptyBook()) }
    row = await snapshot(db, current => current ? null : first)
  }
  const { key } = row
  let revision = row.revision
  return {
    book: await unseal(key, row),
    async save(book) {
      const expected = revision
      const payload = { key, revision: expected + 1, ...await seal(key, book) }
      const saved = await snapshot(db, current => current?.revision === expected ? payload : null)
      if (saved !== payload) throw Error('Contacts changed in another window. Reopen strawberry before editing.')
      revision = saved.revision
    }
  }
}
