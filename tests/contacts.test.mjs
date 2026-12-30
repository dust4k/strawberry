import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exportFiles, importFiles } from '../js/backup.js'
import { validateBook, formatDate, searchKey } from '../js/contacts.js'
import { newKey, seal, unseal } from '../js/security.js'

const provinces = JSON.parse(readFileSync(new URL('../data/provinces.json', import.meta.url)))

function fixture() {
  const area = { id: crypto.randomUUID(), name: 'A' }
  const bar = { id: crypto.randomUUID(), name: 'B', areaId: area.id }
  return {
    areas: [area], bars: [bar],
    contacts: [{
      id: crypto.randomUUID(), name: 'Example', barId: bar.id, province: 'Buri Ram',
      birthday: '-02-29', visited: '', fine: 0, st: null, lt: 1.25, notes: 'ทดสอบ 🍓'
    }]
  }
}

test('all provinces are distinct and spaces are optional in search', () => {
  assert.equal(new Set(provinces).size, 77)
  assert.equal(searchKey('Buri Ram'), searchKey('buriram'))
})

test('accepts an unknown birth year and validates the actual date when present', () => {
  const book = fixture()
  assert.equal(formatDate(book.contacts[0].birthday), '29 Feb')
  validateBook(book, provinces)
  book.contacts[0].birthday = '2000-02-29'
  validateBook(book, provinces)
  for (const birthday of ['2001-02-29', '-04-31', '2020--', '-09-']) {
    book.contacts[0].birthday = birthday
    assert.throws(() => validateBook(book, provinces))
  }
})

test('rejects broken location links, duplicate places, invalid amounts and dates', () => {
  for (const change of [
    b => b.bars.pop(),
    b => b.areas.pop(),
    b => b.bars.push({ ...b.bars[0], id: crypto.randomUUID(), name: ' b ' }),
    b => { b.contacts[0].fine = -1 },
    b => { b.contacts[0].st = 1.001 },
    b => { b.contacts[0].visited = '2021-02-29' }
  ]) {
    const book = fixture()
    change(book)
    assert.throws(() => validateBook(book, provinces))
  }
})

test('device key is non-exportable and snapshots round trip', async () => {
  const book = fixture()
  const key = await newKey()
  assert.equal(key.extractable, false)
  const snapshot = await seal(key, book)
  assert.deepEqual(await unseal(key, snapshot), book)
})

test('restores only complete, correctly paired and valid backups', async () => {
  const book = fixture()
  const [backup, key] = await exportFiles(book)
  const [, otherKey] = await exportFiles(book)
  assert.deepEqual(await importFiles(backup, key, provinces), book)
  await assert.rejects(importFiles(backup, otherKey, provinces))
  await assert.rejects(importFiles(new File(['{'], 'invalid'), key, provinces))
  book.bars = []
  const [broken, brokenKey] = await exportFiles(book)
  await assert.rejects(importFiles(broken, brokenKey, provinces))
})
