# wave451: Notes on a contact's Overview (23/12/26)

Steel: "there's not yet a notes section for contacts, can you please add that in?"

## What changed
- A contact's Overview in the CRM always shows a **Notes** section (it replaces "Good to know", which only appeared when a note already existed).
- **Add a note** / **Edit** opens a text box in place, with Save and Cancel. No trip through More > Edit their details (that form still has the same field).
- It writes `crm_contacts.notes`, the field that already existed, with the same change-log line (`details: notes`). Nothing new in the database, no new page, no new role: whoever can edit a contact can edit its note (row security decides, as before).

## How it was released
The repo's `main` was behind live (wave367 vs v450), so this wave is a three-string patch on the live build rather than a new segment:
- `build/parts451/patch_live.py` holds the exact old and new strings (it asserts the live md5 `ce7a313387fa67283a0d8075a9ae1420` and that each old string occurs once).
- Staged the six strings in a temporary table (`wa_stage_451`, anon insert only, dropped after), applied them to `site_files` in one gated block that checked the live md5 before and the candidate md5 after, then `host-sync`.
- Live after the release: md5 `8f19f6abfcef332936ef4a4f4a53bfd8`, 11,208,123 bytes. Confirmed by downloading hub.welfareavenue.com.

## Checks
- `node --check` on both changed script blocks.
- `node test/w451notes.js`: add, edit, unchanged (no write), clear, a database error, a refused write (row security), cancel.
- No new observer, hashchange listener, wrapper layer or empty catch.
- Not checked in a signed-in browser: open any contact and try Add a note once.

## Undo
Run the same block with old and new swapped (the six strings are in `patch_live.py`), then `host-sync`.

## Follow-up for whoever rebases the sources
Fold the three changes into the wave152/394 sources (the `contactHtml` Overview line, the two functions and the click listener before `contactHtml`, and the `.w451*` styles after `.w394add`).
