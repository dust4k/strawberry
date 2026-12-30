import { icon } from './icons.js'
import { alphabetical, byId, formatDate, months, searchKey, today } from './contacts.js'

export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch])

export const count = (n, label = 'contact') => `${n} ${label}${n === 1 ? '' : 's'}`
export const round = (action, glyph, label) =>
  `<button type="button" data-action="${action}" class="round" aria-label="${label}">${icon(glyph)}</button>`

export function button(action, glyph, text, style = 'primary') {
  return `<button type="button" class="action ${style}" data-action="${action}">${glyph ? icon(glyph) : ''}${text}</button>`
}

function header(title, end = '') {
  return `<header>${round('back', 'back', 'Back')}<h1>${esc(title)}</h1>${end}</header>`
}

function home(book) {
  return `<div class="home">
    <nav>${round('search', 'search', 'Search contacts')}${round('settings', 'gear', 'Settings')}</nav>
    <div class="welcome">
      <div class="art" aria-hidden="true">
        <svg class="stars" viewBox="0 0 320 215" fill="currentColor">
          <path id="spark" d="M0-11Q1-1 8 0 1 1 0 11-1 1-8 0-1-1 0-11" transform="translate(64 47)"/>
          <path d="M0-13Q1-1 10 0 1 1 0 13-1 1-10 0-1-1 0-13" transform="translate(256 132)" fill="#ffc997"/>
          <path d="M0-7Q1-1 6 0 1 1 0 7-1 1-6 0-1-1 0-7" transform="translate(79 162)" fill="#ffe0af"/>
          <circle cx="86" cy="29" r="2.6"/><circle cx="44" cy="106" r="2" opacity=".55"/>
          <circle cx="255" cy="68" r="3.4"/><circle cx="271" cy="113" r="2" opacity=".6"/>
          <circle cx="205" cy="181" r="2" opacity=".7"/>
        </svg>
        <img alt="" src="./assets/icons/berry.svg">
      </div>
      <h1>strawberry</h1>
      <p class="total">${count(book.contacts.length)}</p>
      <div class="actions">
        ${button('add', 'plus', 'Add contact')}
        ${button('browse', 'book', 'Browse', 'secondary')}
      </div>
    </div>
    <footer>${icon('shield')}Stored on this device</footer>
  </div>`
}

function row(action, glyph, title, subtitle = '', id = '', end = 'next') {
  const symbol = glyph ? icon(glyph) : esc([...title][0]?.toUpperCase())
  return `<button type="button" class="row" data-action="${action}" data-id="${id}">
    <span class="badge${glyph ? '' : ' initial'}">${symbol}</span>
    <span class="row-text">${esc(title)}${subtitle ? `<small>${esc(subtitle)}</small>` : ''}</span>
    ${icon(end)}</button>`
}

const stack = content => `<div class="stack">${content}</div>`
function empty(glyph, title, description = '') {
  return `<section class="empty"><span class="badge">${icon(glyph)}</span><h2>${title}</h2><p>${description}</p></section>`
}

function place(book, barId) {
  const bar = byId(book.bars, barId)
  return `${bar.name} · ${byId(book.areas, bar.areaId).name}`
}

function contactRows(book, contacts, showPlace) {
  return stack(alphabetical(contacts).map(contact => row('contact', '', contact.name,
    showPlace ? place(book, contact.barId) : contact.visited ? 'Last visited ' + formatDate(contact.visited) : '',
    contact.id)).join(''))
}

function browse(book, route) {
  const { areaId, barId } = route
  const area = byId(book.areas, areaId)
  const bar = byId(book.bars, barId)
  const heading = header(bar?.name ?? area?.name ?? 'Browse', round('search', 'search', 'Search contacts'))
  const list = bar ? book.contacts.filter(c => c.barId === barId) :
    area ? book.bars.filter(b => b.areaId === areaId) : book.areas
  const label = bar ? 'contact' : area ? 'bar' : 'area'
  const sub = `<div class="subhead"><h2>${bar ? esc(area.name) : area ? 'Bars' : 'Areas'}</h2>
    <span>${count(list.length, label)}</span></div>`
  let body
  if (!list.length) {
    body = empty(bar ? 'book' : area ? 'bar' : 'pin', `No ${label}s yet`,
      area ? 'Add a contact here to get started.' : 'Create an area and bar when you add your first contact.')
  } else if (bar) {
    body = contactRows(book, list, false)
  } else {
    body = stack(alphabetical(list).map(item => {
      const bars = area ? [item] : book.bars.filter(b => b.areaId === item.id)
      const total = book.contacts.filter(c => bars.some(b => b.id === c.barId)).length
      return row(label, area ? 'bar' : 'pin', item.name, (area ? '' : count(bars.length, 'bar') + ' · ') + count(total), item.id)
    }).join(''))
  }
  return heading + sub + body + button('add', 'plus', 'Add contact')
}

export const searchInput = (id, placeholder, value = '') =>
  `<label class="search">${icon('search')}<input type="search" id="${id}" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off" value="${esc(value)}"></label>`

export function results(book, query) {
  const list = book.contacts.filter(c => searchKey(c.name).includes(searchKey(query)))
  if (!list.length) return empty('search', book.contacts.length ? 'No matches' : 'No contacts yet',
    book.contacts.length ? 'Try a different name.' : 'Add your first contact to start searching.')
  return contactRows(book, list, true)
}

function detail(book, id) {
  const c = byId(book.contacts, id)
  const line = (glyph, label, value) =>
    `<div class="info">${icon(glyph)}${label}<strong>${esc(value || '—')}</strong></div>`
  const amount = (label, n) =>
    `<div><dt>${label}</dt><dd>${n === null ? '—' : '฿' + n.toLocaleString('en-US', {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2
    })}</dd></div>`
  return `${header('Contact', round('edit', 'edit', 'Edit contact'))}
    <div class="profile"><span class="badge initial">${esc([...c.name][0].toUpperCase())}</span>
    <h2>${esc(c.name)}</h2><p>${esc(place(book, c.barId))}</p></div>
    ${stack(line('cake', 'Birthday', formatDate(c.birthday)) + line('pin', 'Home province', c.province)
      + line('calendar', 'Last visited', formatDate(c.visited)))}
    <dl class="amounts">${amount('Bar fine', c.fine)}${amount('ST', c.st)}${amount('LT', c.lt)}</dl>
    <section class="notes"><h2>Notes</h2><p>${esc(c.notes) || '—'}</p></section>
    ${button('visited', 'calendar', 'Visited today')}
    ${button('delete', 'trash', 'Delete contact', 'danger')}`
}

function option(value, label, selected) {
  return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`
}

export function placeOptions(list, kind, selected) {
  return option('', `Choose ${kind === 'area' ? 'an area' : 'a bar'}`) +
    alphabetical(list).map(item => option(item.id, item.name, selected)).join('')
}

export const select = (attrs, options) => `<span class="select"><select ${attrs}>${options}</select>${icon('down')}</span>`

function locationField(kind, options, disabled) {
  const title = kind === 'area' ? 'Area' : 'Bar'
  return `<div><label for="${kind}Id">${title} <b>*</b></label><div class="combo">
    ${select(`id="${kind}Id" name="${kind}Id" required ${disabled ? 'disabled' : ''}`, options)}
    <button type="button" class="new" data-action="new-${kind}" aria-label="Add ${kind}" ${disabled ? 'disabled' : ''}>${icon('plus')}</button>
    </div></div>`
}

function editor(book, route) {
  const c = byId(book.contacts, route.contactId) ?? {}
  const barId = c.barId ?? route.barId
  const areaId = byId(book.bars, barId)?.areaId ?? route.areaId
  const bars = book.bars.filter(b => b.areaId === areaId)
  const [year, month, day] = (c.birthday || '--').split('-')
  const dates = (label, n, selected) => select(`name="${label.toLowerCase()}" aria-label="Birth ${label.toLowerCase()}"`,
    option('', label) + Array.from({ length: n }, (_, i) =>
      option(String(i + 1).padStart(2, '0'), n === 12 ? months[i].slice(0, 3) : i + 1, selected)).join(''))
  const amount = (field, label) => `<label>${label}<span class="baht"><span>฿</span>
    <input name="${field}" aria-label="${label}" inputmode="decimal" placeholder="—" maxlength="12" value="${esc(c[field])}"></span></label>`
  return `${header(c.id ? 'Edit contact' : 'Add contact')}
    <form id="editor" autocomplete="off">
      <label>Name <b>*</b><input name="name" required maxlength="100" placeholder="Name or nickname" value="${esc(c.name)}"></label>
      ${locationField('area', placeOptions(book.areas, 'area', areaId))}
      ${locationField('bar', placeOptions(bars, 'bar', barId), !areaId)}
      <fieldset><legend>Birthday</legend><div class="three birthday">${dates('Day', 31, day)}${dates('Month', 12, month)}
        <input name="year" inputmode="numeric" aria-label="Birth year (optional)" maxlength="4" placeholder="Year (opt.)" value="${esc(year)}"></div></fieldset>
      <div><label for="province">Home province</label>
        <button type="button" id="province" class="picker" data-action="province"><span>${esc(c.province) || 'Choose province'}</span>${icon('down')}</button>
        <input name="province" type="hidden" value="${esc(c.province)}"></div>
      <div class="three">${amount('fine', 'Bar fine')}${amount('st', 'ST')}${amount('lt', 'LT')}</div>
      <label>Last visited<input name="visited" type="date" max="${today()}" value="${esc(c.visited ?? today())}"></label>
      <label>Notes<textarea name="notes" maxlength="10000" rows="4" placeholder="Anything to remember?">${esc(c.notes)}</textarea></label>
      <button class="action primary" type="submit">${icon('check')}${c.id ? 'Save changes' : 'Save contact'}</button>
    </form>`
}

function locations(book, areaId) {
  const area = byId(book.areas, areaId)
  const list = area ? book.bars.filter(b => b.areaId === areaId) : book.areas
  const kind = area ? 'bar' : 'area'
  return header(area?.name ?? 'Areas & bars') +
    `<div class="subhead"><h2>${area ? 'Bars' : 'Areas'}</h2></div>` +
    (list.length ? stack(alphabetical(list).map(item => area ?
      row('edit-bar', 'bar', item.name, count(book.contacts.filter(c => c.barId === item.id).length), item.id, 'edit') :
      `<div class="manage">${row('manage-area', 'pin', item.name, count(book.bars.filter(b => b.areaId === item.id).length, 'bar'), item.id)}
      <button class="link" data-action="edit-area" data-id="${item.id}">Edit</button></div>`
    ).join('')) : empty(area ? 'bar' : 'pin', `No ${kind}s yet`)) +
    button('new-' + kind, 'plus', 'Add ' + kind)
}

function settings() {
  return `${header('Settings')}
    <h2>Locations</h2>${stack(row('places', 'pin', 'Areas & bars', 'Add, rename or remove places'))}
    <h2>Backups</h2>${stack(row('export', 'backup', 'Create backup') + row('restore', 'upload', 'Restore backup'))}
    <p class="hint">Save both the encrypted backup and its matching key. Keep the key in a separate safe place.</p>
    <h2>On this device</h2>
    <p class="hint">Anyone who can open this app can see your contacts. They stay in this app on this device, with no automatic sync. Clearing storage or removing the app may erase them.</p>
    <p class="hint" id="offline"></p>`
}

export function render(book, route, query) {
  switch (route.page) {
    case 'home': return home(book)
    case 'browse': return browse(book, route)
    case 'contact': return detail(book, route.contactId)
    case 'form': return editor(book, route)
    case 'settings': return settings()
    case 'places': return locations(book, route.areaId)
    case 'search': return header('Search') + searchInput('query', 'Search by name', query) +
      `<div id="results">${results(book, query)}</div>` + button('add', 'plus', 'Add contact')
  }
}
