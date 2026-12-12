# Shared inventory integration

Storage unit opens from **Apps** and from **Volunteer Manager → Inventory**, at `#volunteering/inventory`. Both entries use the same records. This branch is based on the current organization source; it does not depend on the separate lab UI pull request.

## Stack and data

The interface is plain HTML, CSS and JavaScript in the Hub's existing single-file build. The QR encoder is **qrcode-generator** and the decoder is **jsQR 1.4.0**, bundled locally with their licenses. Camera frames and uploaded PNG/JPEG/WebP images are decoded on the device. A QR contains only its ten-digit item identifier; it never authorizes access or changes stock by itself.

| Record | Original experimental lab | Hub integration |
| --- | --- | --- |
| Stock, item codes and thresholds | Browser `localStorage` | Existing Supabase PostgreSQL `public.volunteer_inventory` |
| Stock movements and settings history | Browser-local sample ledger | Append-only `public.storage_activity` |
| Current low/out-of-stock alerts | Derived in the local demo | `public.storage_alerts`, with resolved/reopened state |
| Unfinished entries | Browser session recovery | Account-scoped `sessionStorage`, separate per tab |

The lab's fictional records are not imported. Existing Hub items get stable codes. An unknown `qty_remaining` stays unknown; `qty_in` is not inferred to be current stock. A missing unit can be recorded in Settings, followed by a physical count. Established units and printed codes cannot be reassigned.

## Supported workflow

- Create an item type with its recorded unit, opening quantity, location and optional threshold. Print or download its SVG label.
- Use **Needs setup** to find older records without a unit or current quantity. Unit setup explains that an unqualified older quantity will be cleared and requires acknowledgement when one exists; then a physical count with a source note establishes usable stock. Unknown stock cannot be taken out or added to.
- Print QR labels in reviewed batches of up to 48 from the current filtered view. Items without units must be set up first. A sheet uses the existing codes and never creates stock movements.
- Scan its QR or enter the ten digits. Review and confirm Take out, Add stock or a physical Count. A count requires a source note.
- Change the per-item threshold. Low stock means `quantity < threshold`; equality clears that warning. A blank threshold disables low-stock alerts. Zero also has an explicit out-of-stock alert.
- Filter Activity by action, inclusive Montreal/Toronto dates, category or a search for an item, person, note or request ID. Export the same matches to CSV, including matches beyond the first visible page. The interface states its latest-500-record scope; the full ledger remains in PostgreSQL. CSV keeps zero distinct from unknown and escapes formula-like user text.
- Read Activity and use guarded Undo for the latest stock movement. Undo creates a reversal and never removes history.
- Recover unfinished entries after closing/reopening the editor or reloading the same tab. Retry an uncertain save using its original request ID.

Alerts appear in the Inventory view and its Volunteer Manager badge. No email, Slack, SMS or push delivery is enabled. Activity loads the latest 500 entries; the database retains the full ledger.

## Transaction and access rules

`storage_commit(jsonb)` checks the existing staff and Volunteer Manager page permissions, validates inputs and locks the item row. The source revision must still match. Quantity, revision, activity receipt and alert changes happen in one PostgreSQL transaction. Concurrent requests cannot oversell stock; duplicate request IDs return the original receipt, and conflicting reuse is rejected. The actor comes from the authenticated session.

Row-level security also restricts direct inventory reads/writes to staff with the owning page. Clients cannot update/delete activity or alert rows. Triggers give every relevant legacy metadata edit a revision and receipt. Direct current-quantity writes are blocked so older clients cannot overwrite a newer movement.

The previous inventory table remains available for reference and editing **In** and **Reorder**. Its current quantities are read-only and new-item creation continues into Storage. The `inventory-share` handler rejects changed Remaining values before applying a batch, with an explicit message to use the Hub. Unchanged Remaining values from older shared editors are ignored; notes and In values still work. Existing team-leader checks of low/missing items remain separate from current quantity counts.

## Source and build

- `build/storage/`: component markup, scoped styles, shared-data adapter, entry recovery and QR libraries.
- `build/storage/assemble.py`: emits `build/src/storage_inventory.seg`; its name avoids numbered-wave collisions.
- `build/data/storage_inventory.sql`: schema, triggers, RLS and RPCs. It is prepared source, not a record of a production migration.
- Native hooks: Inventory's existing renderer in wave20; legacy table in wave63; Apps and the existing route listener in parts153.

```sh
python3 build/parts153/assemble.py
python3 build/storage/assemble.py
bash build/build.sh
```

The build stays within the existing brand and layering ceilings. No additional routing wrapper, MutationObserver or hashchange listener is added. qrcode-generator's unused default white color was mapped to the existing cream palette for the brand guard; the generated label retains its white QR quiet zone.

## Verification

24 real PostgreSQL checks cover migration, access denial, stable identifiers, thresholds, zero/unknown stock, duplicate/stale requests, direct-write protection, ledger permissions, guarded Undo, simultaneous withdrawals/creation retries and atomic rollback when ledger insertion fails. Twenty-two DOM checks use that PostgreSQL backend for stock changes and test QR decoding, draft recovery, uncertain acknowledgements, route startup, the alert-response race and camera cleanup. Seven report checks cover inclusive local dates, clock changes, invalid ranges, CSV formulas and UTC timestamps.

Tests require an explicitly disposable localhost database whose name ends in `_test`; they recreate its fixture schema. They do not read Hub credentials or connect to production.

```sh
# Prepare a disposable Postgres instance; choose another port if this one is occupied.
docker run --rm -d --name wa-inventory-test \
  -e POSTGRES_HOST_AUTH_METHOD=trust \
  -p 127.0.0.1:55474:5432 postgres:17-alpine
docker exec wa-inventory-test createdb -U postgres wa_storage_test
export WA_STORAGE_TEST_DSN=postgresql://postgres@127.0.0.1:55474/wa_storage_test
python3 test/storage-postgres.py
cd test
npm ci --ignore-scripts --no-audit --no-fund
npm run test:inventory
```

`test/storage-preview.py` serves the assembled Hub with an offline Supabase stub for other pages and real local PostgreSQL stock RPCs. Its visible banner identifies fictional stock. Production connections are blocked by CSP. Use a separate `wa_storage_preview_test` database and `test/storage-postgres.py --seed` to prepare its fixture.

## Release status and order

This implementation has not been applied or deployed to production. Before release:

1. Check the migration against the organization's staging schema and real authentication/access profiles. The tests use small fixture implementations of the existing permission helpers.
2. Deploy the updated `inventory-share` handler before the migration, so older shared editors receive a clear quantity-edit error rather than a false save acknowledgement.
3. Apply `build/data/storage_inventory.sql` in staging, then deploy the rebuilt Hub. Verify permitted staff, staff without Volunteer Manager access, board and anonymous requests.
4. Verify old inventory/shared-link notes, leader checks, simultaneous saves from two real accounts, and the intended physical labels/camera devices.
5. Review the staged result with the organization before the production migration and normal release process. Keep the recorded codes and ledger; do not regenerate labels or drop these tables as a UI rollback.

Browser checks exercised manual lookup and a confirmed 12 → 9 withdrawal against the local PostgreSQL fixture, the Apps shortcut, printable label, Activity and a 390 × 650 layout. Physical camera/printed-label reliability and the deployed Supabase environment remain unverified.
