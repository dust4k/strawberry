import { newKey, seal, unseal } from './security.js'
import { validateBook, today } from './contacts.js'

function encode(bytes) {
  const view = new Uint8Array(bytes)
  let binary = ''
  for (let i = 0; i < view.length; i += 8192) {
    binary += String.fromCharCode(...view.subarray(i, i + 8192))
  }
  return btoa(binary)
}

const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0))

export async function exportFiles(book) {
  const key = await newKey(true)
  const { iv, data } = await seal(key, book)
  const id = crypto.randomUUID()
  const file = (kind, contents) => new File(
    [JSON.stringify({ version: 1, id, ...contents })],
    `strawberry-${kind}-${today()}-${id.slice(0, 6)}.json`, { type: 'application/json' }
  )
  return [
    file('backup', { iv: encode(iv), data: encode(data) }),
    file('key', { key: encode(await crypto.subtle.exportKey('raw', key)) })
  ]
}

export async function saveFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export async function importFiles(backup, recovery, provinces) {
  let book
  try {
    const data = JSON.parse(await backup.text())
    const credentials = JSON.parse(await recovery.text())
    if (data.version !== 1 || credentials.version !== 1 || data.id !== credentials.id) throw Error()
    const key = await crypto.subtle.importKey('raw', decode(credentials.key), 'AES-GCM', false, ['decrypt'])
    book = await unseal(key, { iv: decode(data.iv), data: decode(data.data) })
  } catch {
    throw Error('Could not open the backup. Choose the backup and key files with matching names.')
  }
  return validateBook(book, provinces)
}
