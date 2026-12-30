const shapes = {
  search: '<circle cx="10.6" cy="10.6" r="7.2"/><path d="m16 16 5 5"/>',
  gear: '<path d="m9.4 3 .5-1h4.2l.8 2.5 2 .9 2.5-1 2.2 3.8-2 1.8.1 2.4 2 1.8-2.1 3.8-2.6-.6-2.1 1.2-.6 2.8H9.8L9 18.7l-2-1.2-2.7.6-2.1-3.8 2.1-1.9V10L2.5 8.2l2.1-3.7 2.5.9 2-.9Z"/><circle cx="12" cy="11.6" r="3.1"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  book: '<rect x="5" y="3" width="16" height="18" rx="3"/><path d="M3 7h4m-4 5h4m-4 5h4m3-1c0-3 7-3 7 0"/><circle cx="13.5" cy="9" r="2"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5Z"/><path d="m9 12 2 2 4-4"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  next: '<path d="m9.5 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  pin: '<path d="M20 10c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  bar: '<path d="m3 5 9 10 9-10H3Zm9 10v6m-4 0h8M7 9h10m-4 0 5-7"/>',
  edit: '<path d="m4 15-1 6 6-1L21 8q2-2-1-4t-4-1ZM14 5l5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  cake: '<path d="M4 20v-8c0-3 16-3 16 0v8H4Zm0-6q2 4 5 0 3 4 6 0 3 4 5 0M12 9V6m0-4v1M2 20h20"/>',
  backup: '<path d="M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12m-5-5 5 5 5-5"/>',
  upload: '<path d="M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12M7 8l5-5 5 5"/>',
  key: '<circle cx="8" cy="15" r="5"/><path d="M12 11 21 2m-2 2 3 3m-6 0 3 3"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14m-9 4v6m4-6v6"/>'
}
export const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`
