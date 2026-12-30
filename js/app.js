import { connect } from './database.js'
import { byId, readContact, searchKey, today, validateBook } from './contacts.js'
import { exportFiles, importFiles, saveFile } from './backup.js'
import { button, count, esc, placeOptions, render, results, round, searchInput, select } from './views.js'
import { icon } from './icons.js'

const $ = selector => document.querySelector(selector)
const app = $('#app')
const sheet = $('#sheet')
const toast = $('#toast')
let storage, book, provinces, route, toastTimer
let query = ''
let dirty = false
let saving = false
let offline = 'Preparing offline access…'

function notify(text) {
  toast.textContent = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.textContent = '' }, 3000)
}

function show(next) {
  if (sheet.open) sheet.close()
  if ((next.contactId && !byId(book.contacts, next.contactId)) ||
      (next.areaId && !byId(book.areas, next.areaId)) || (next.barId && !byId(book.bars, next.barId))) {
    next = { page: 'home' }
  }
  dirty = false
  route = next
  app.innerHTML = render(book, route, query)
  window.scrollTo(0, 0)
  if ($('#offline')) $('#offline').textContent = offline
  if ($('#query')) $('#query').focus()
}

function go(page, params = {}, replace = false) {
  const next = { page, ...params }
  history[replace ? 'replaceState' : 'pushState'](next, '')
  show(next)
}

function modal(title, content) {
  sheet.innerHTML = `<div class="sheet-title"><h2 id="sheet-title">${title}</h2>
    ${round('close', 'close', 'Close')}</div>${content}<p role="alert" id="message"></p>`
  sheet.querySelector('[data-action="close"]').onclick = () => sheet.close()
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
}

function report(error) {
  const text = error instanceof DOMException ? 'Could not save. Check available storage and try again.' : error.message
  if (sheet.open) $('#message').textContent = text
  else notify(text)
}

function confirmAction(title, description, label, run) {
  modal(title, `<p>${esc(description)}</p>${button('confirm', '', label, 'destructive')}${button('cancel', '', 'Cancel', 'secondary')}`)
  sheet.querySelector('[data-action="cancel"]').onclick = () => sheet.close()
  sheet.querySelector('[data-action="confirm"]').onclick = async () => {
    try {
      await run()
      sheet.close()
    } catch (error) { report(error) }
  }
}

function back() {
  if (dirty) {
    confirmAction('Discard changes?', 'Your unsaved edits will be lost.', 'Discard', () => {
      dirty = false
      history.back()
    })
  } else history.back()
}

window.addEventListener('popstate', event => {
  if (!book) return
  if (sheet.open || dirty || saving) {
    history.pushState(route, '')
    if (sheet.open) sheet.close()
    else if (!saving) back()
  } else show(event.state ?? { page: 'home' })
})

// Publish changes to the UI only after the entire transaction has committed.
async function commit(next) {
  if (saving) throw Error('A save is already in progress.')
  validateBook(next, provinces)
  saving = true
  try {
    await storage.save(next)
    book = next
    navigator.storage?.persist?.().catch(() => {})
  } finally {
    saving = false
  }
}

function upsert(kind, item) {
  const list = book[kind].filter(record => record.id !== item.id)
  return commit({ ...book, [kind]: [...list, item] })
}

function remove(kind, id) {
  return commit({ ...book, [kind]: book[kind].filter(record => record.id !== id) })
}

function updateBars(selected) {
  const areaId = $('#areaId').value
  const bars = book.bars.filter(b => b.areaId === areaId)
  $('#barId').innerHTML = placeOptions(bars, 'bar', selected)
  $('#barId').disabled = !areaId
  $('[data-action="new-bar"]').disabled = !areaId
}

function editPlace(kind, id) {
  const list = kind + 's'
  const place = byId(book[list], id)
  const isBar = kind === 'bar'
  const areaId = place?.areaId ?? $('#areaId')?.value ?? route.areaId
  const inUse = isBar ? book.contacts.some(c => c.barId === id) : book.bars.some(b => b.areaId === id)
  const areaSelect = isBar && place ?
    `<label>Area${select('name="areaId" required', placeOptions(book.areas, 'area', areaId))}</label>` : ''
  const deletion = !place ? '' : inUse ?
    `<p class="hint">Move or remove the ${isBar ? 'contacts' : 'bars'} here before deleting this ${kind}.</p>` :
    button('remove-place', 'trash', 'Delete ' + kind, 'danger')
  modal(`${place ? 'Edit' : 'Add'} ${kind}`,
    `<form autocomplete="off"><label>${isBar ? 'Bar' : 'Area'} name
      <input name="name" maxlength="100" required value="${esc(place?.name)}" autofocus></label>${areaSelect}
      <button class="action primary">${place ? 'Save changes' : 'Add ' + kind}</button></form>${deletion}`)
  const form = sheet.querySelector('form')
  form.elements.name.focus()
  form.onsubmit = async event => {
    event.preventDefault()
    try {
      const data = new FormData(form)
      const item = { id: id ?? crypto.randomUUID(), name: data.get('name').trim() }
      if (isBar) item.areaId = data.get('areaId') ?? areaId
      await upsert(list, item)
      sheet.close()
      if (route.page === 'form') {
        if (!isBar) $('#areaId').innerHTML = placeOptions(book.areas, 'area', item.id)
        updateBars(isBar ? item.id : '')
        dirty = true
      } else show(route)
    } catch (error) { report(error) }
  }
  if (place && !inUse) {
    sheet.querySelector('[data-action="remove-place"]').onclick = () =>
      confirmAction(`Delete ${kind}?`, `Remove ${place.name}?`, 'Delete ' + kind, async () => {
        await remove(list, id)
        show(route)
      })
  }
}

function chooseProvince() {
  const input = $('#editor input[name="province"]')
  modal('Home province', searchInput('filter', 'Search provinces') + '<div class="options"></div>')
  const filter = $('#filter')
  const options = sheet.querySelector('.options')
  function list() {
    const matches = provinces.filter(p => searchKey(p).includes(searchKey(filter.value)))
    if (!filter.value) matches.unshift('')
    options.innerHTML = matches.map(p =>
      `<button type="button" value="${esc(p)}">${esc(p) || 'No province'}${p === input.value ? icon('check') : ''}</button>`
    ).join('') || '<p>No matching provinces</p>'
  }
  filter.oninput = list
  options.onclick = event => {
    const choice = event.target.closest('button')
    if (!choice) return
    input.value = choice.value
    $('#province span').textContent = choice.value || 'Choose province'
    dirty = true
    sheet.close()
  }
  list()
  filter.focus()
}

async function backup() {
  const files = await exportFiles(book)
  modal('Create backup', `<p>Save both files before closing this window. They contain ${count(book.contacts.length)} and all your places. Store the key separately.</p>
    ${button('backup-file', 'backup', 'Save backup file')}
    ${button('key-file', 'key', 'Save key file', 'secondary')}
    <p class="hint">Each backup has its own key. Match the date and six-character code in the filenames. Anyone with both files can read this backup.</p>`)
  sheet.querySelectorAll('.action').forEach((btn, i) => {
    btn.onclick = () => saveFile(files[i]).catch(report)
  })
}

function restore() {
  modal('Restore backup', `<form>
    <label>Backup file<input type="file" name="data" required></label>
    <label>Key file<input type="file" name="key" required></label>
    <button class="action primary">Review backup</button></form>`)
  const form = sheet.querySelector('form')
  form.onsubmit = async event => {
    event.preventDefault()
    try {
      const next = await importFiles(form.elements.data.files[0], form.elements.key.files[0], provinces)
      if (!sheet.open || !form.isConnected) return
      const message = `Replace all current contacts and places with ${count(next.contacts.length)}, ${count(next.areas.length, 'area')} and ${count(next.bars.length, 'bar')} from this backup? This cannot be undone.`
      confirmAction('Restore backup?', message, 'Replace all data', async () => {
        await commit(next)
        show(route)
        notify('Backup restored')
      })
    } catch (error) { report(error) }
  }
}

async function action({ action, id }) {
  const { areaId, barId, contactId } = route
  const contact = byId(book.contacts, contactId)
  switch (action) {
    case 'back': return back()
    case 'browse': case 'places': case 'settings': return go(action)
    case 'search': query = ''; return go('search')
    case 'area': return go('browse', { areaId: id })
    case 'bar': return go('browse', { areaId, barId: id })
    case 'contact': return go('contact', { contactId: id })
    case 'add': return go('form', { areaId, barId })
    case 'edit': return go('form', { contactId })
    case 'new-area': case 'edit-area': return editPlace('area', id)
    case 'new-bar': case 'edit-bar': return editPlace('bar', id)
    case 'manage-area': return go('places', { areaId: id })
    case 'province': return chooseProvince()
    case 'export': return backup()
    case 'restore': return restore()
    case 'visited':
      await upsert('contacts', { ...contact, visited: today() })
      show(route)
      notify('Last visit set to today')
      break
    case 'delete':
      confirmAction('Delete contact?', `Delete ${contact.name}? This cannot be undone.`, 'Delete contact', async () => {
        await remove('contacts', contactId)
        history.back()
        notify('Contact deleted')
      })
      break
  }
}

app.addEventListener('click', event => {
  const target = event.target.closest('[data-action]')
  if (target && !saving) action(target.dataset).catch(report)
})

app.addEventListener('input', event => {
  if (event.target.id === 'query') {
    query = event.target.value
    $('#results').innerHTML = results(book, query)
  }
  if (route.page === 'form') dirty = true
})

app.addEventListener('change', event => {
  if (event.target.id === 'areaId') updateBars()
})

app.addEventListener('submit', async event => {
  event.preventDefault()
  if (saving) return
  try {
    const contact = readContact(event.target, route.contactId ?? crypto.randomUUID())
    await upsert('contacts', contact)
    dirty = false
    if (route.contactId) history.back()
    else go('contact', { contactId: contact.id }, true)
    notify('Contact saved')
  } catch (error) { report(error) }
})

async function offlineAccess() {
  try {
    await navigator.serviceWorker.register('./sw.js')
    await navigator.serviceWorker.ready
    offline = 'Ready for offline use'
  } catch {
    offline = 'Offline access unavailable. Reopen while connected to try again.'
  }
  if ($('#offline')) $('#offline').textContent = offline
}

async function start() {
  try {
    const response = await fetch('./data/provinces.json')
    provinces = await response.json()
    storage = await connect()
    book = validateBook(storage.book, provinces)
    go('home', {}, true)
    offlineAccess()
  } catch {
    app.innerHTML = `<div class="intro"><h1>Couldn’t open strawberry</h1>
      <p>Check that website storage is enabled and connect to the internet for first use. Keep existing site data to preserve your contacts.</p>
      <button class="action secondary">Try again</button></div>`
    $('button').onclick = () => location.reload()
  }
}

start()
