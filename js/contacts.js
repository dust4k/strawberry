export const emptyBook = () => ({ areas: [], bars: [], contacts: [] })
export const byId = (list, id) => list.find(item => item.id === id)
export const alphabetical = list => [...list].sort((a, b) =>
  a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }))
export const searchKey = value => value.normalize('NFC').toLowerCase().replace(/[\s-]+/g, '')

const bangkok = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
})
export function today() {
  const parts = Object.fromEntries(bangkok.formatToParts(new Date()).map(p => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export const months = 'January February March April May June July August September October November December'.split(' ')

function validDate(value, optionalYear = false) {
  if (value === '') return true
  if (typeof value !== 'string' || !/^(\d{4})?-\d\d-\d\d$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  if ((!y && (!optionalYear || value[0] !== '-')) || (y && y < 1900) || value > today()) return false
  // Leap day is valid when the year isn't known.
  return m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y || 2000, m, 0)).getUTCDate()
}

export function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return `${Number(day)} ${months[month - 1].slice(0, 3)} ${year}`.trim()
}

export function readContact(form, id) {
  const fields = new FormData(form)
  const year = fields.get('year').trim()
  const month = fields.get('month')
  const day = fields.get('day')
  const birthday = year || month || day ? `${year}-${month}-${day}` : ''
  const money = field => {
    const value = fields.get(field).trim()
    if (!value) return null
    if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(value)) throw Error('Use a positive baht amount with up to two decimals.')
    return Number(value)
  }
  return {
    id, name: fields.get('name').trim(), barId: fields.get('barId'),
    birthday, province: fields.get('province'), visited: fields.get('visited'),
    fine: money('fine'), st: money('st'), lt: money('lt'), notes: fields.get('notes').trim()
  }
}

function check(ok, message = 'This address book is incomplete or invalid.') {
  if (!ok) throw Error(message)
}

function onlyFields(record, names) {
  check(record && Object.keys(record).length === names.length && names.every(key => Object.hasOwn(record, key)))
}

export function validateBook(book, provinces) {
  onlyFields(book, ['areas', 'bars', 'contacts'])
  const places = new Set()
  const ids = new Set()
  const areas = new Set()
  const bars = new Set()
  for (const kind of ['areas', 'bars', 'contacts']) {
    check(Array.isArray(book[kind]))
    for (const item of book[kind]) {
      const { id, name } = item
      check(typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id) && !ids.has(id))
      ids.add(id)
      check(typeof name === 'string' && name.length <= 100 && name.trim(), 'Enter a name.')
      if (kind === 'contacts') {
        onlyFields(item, ['id', 'name', 'barId', 'birthday', 'province', 'visited', 'fine', 'st', 'lt', 'notes'])
        check(bars.has(item.barId), 'Choose a bar.')
        check(validDate(item.birthday, true), 'Choose a valid birthday. You can leave the year blank.')
        check(validDate(item.visited), 'Choose a visit date up to today.')
        check(item.province === '' || provinces.includes(item.province))
        check(typeof item.notes === 'string' && item.notes.length <= 10000)
        for (const field of ['fine', 'st', 'lt']) {
          const n = item[field]
          check(n === null || (Number.isFinite(n) && n >= 0 && n < 1e9 && Number(n.toFixed(2)) === n))
        }
      } else {
        if (kind === 'areas') {
          onlyFields(item, ['id', 'name'])
          areas.add(id)
        } else {
          onlyFields(item, ['id', 'name', 'areaId'])
          check(areas.has(item.areaId), 'Choose an area.')
          bars.add(id)
        }
        const key = `${item.areaId || 'area'}:${name.trim().normalize().toLowerCase()}`
        check(!places.has(key), 'That name is already in use here.')
        places.add(key)
      }
    }
  }
  return book
}
