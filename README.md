# strawberry

A small, offline-capable address book for the iPhone Home Screen. Built with HTML, CSS and JavaScript. There is no build step or application server.

Only app files belong in this repository. Keep personal records, exports and recovery keys out of Git.

## Install

1. Open [strawberry](https://dust4k.github.io/strawberry/) in Safari on iPhone.
2. Choose **Share → Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**.
3. Open the strawberry icon while online. Check for **Ready for offline use** in Settings. Use this installed copy for your contacts, since browser tabs and Home Screen apps can have separate storage.

## Contacts

Use **Add contact** and tap **+** to create new areas and bars as needed. Name, area and bar are required. Leave the birth year blank if unknown. Dates use Bangkok time and amounts use Thai baht.

Browse by area and bar or tap the magnifying glass to search all names. Open a contact to edit, move, mark a visit or delete it. In **Settings → Areas & bars**, tap an area to manage its bars. Only empty places can be deleted.

## Privacy and recovery

- The app opens immediately. Anyone with access to the unlocked app can view its records.
- Contact data stays in IndexedDB. The app encrypts records using AES-GCM and stores the non-exportable key alongside them for automatic access. Code running on the [same origin](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) can use this key. Keep projects on the same Pages host and updates to this repository trusted.
- The site serves public static files. There is no account, analytics service, contact upload or automatic sync.
- Device loss, app removal or [website data eviction](https://webkit.org/blog/14403/updates-to-storage-policy/) can erase contacts. Make a fresh backup after important changes.
- Choose **Settings → Create backup**. Save both files from the same window. On iPhone, use **Save to Files** if prompted. Store the key separately from its encrypted backup. Keep copies off the phone. The matching filenames have the same date and code. Each new export has a different key.
- **Restore backup** checks both files and shows the record counts before replacing everything on this device. Back up the current data first. Losing either file makes that export unusable.

## Development

Serve this directory over localhost or HTTPS. Run `node --test` on Node.js 24 to check the data model and backup format. For a browser smoke test, use fictional records, reload offline, edit a record and restore a backup into a separate browser profile.

The [Pages workflow](.github/workflows/pages.yml) publishes the static app files on pushes to `main`. You can also run it manually on another standard GitHub runner. When changing app files, bump the cache version in `sw.js` and update its file list as needed. Close all open copies and reopen online to pick up an installed update.

The bundled Nunito font is distributed under the [SIL Open Font License](assets/fonts/OFL.txt). Province names follow the [Thailand Ministry of Tourism and Sports directory](https://www.thailandtourismdirectory.go.th/en/accommodations).
