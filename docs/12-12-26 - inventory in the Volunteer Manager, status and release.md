# 12/12/26 - Inventory in the Volunteer Manager (Ibrahim's QR stock system): status and release

Steel, 12/12/26: "make the inventory module of volunteer manager a workable piece." Ibrahim (Slack, 08/12/26): the system is "99% done", in pull requests 10 to 13.

## Status

**Live since 12/12/26, 20:12 (Montreal).** Live page md5 fdb0ef94a99452785730ccc1e86f6f19, the tested build.

| Piece | State |
| --- | --- |
| `inventory-share` function | Live (version 11), deployed from the session |
| Database (`build/data/storage_inventory.sql`) | Applied by Steel in the SQL editor; checked after: 21 items, 21 codes, both triggers, the page policy, the Hub's access rule |
| Hub page | Released by Steel with `12-12-26 - inventory page release (2).sql` (built on the page with waves 373 to 375); the hosted page matches the build |
| Tests | 25 database checks, 29 page checks on the released build |
| Security advisor | No error from this release. The new functions show as warnings ("security definer function executable"), as the Hub's other checked functions do; each checks access inside |
| Code | Draft pull request 15; pull requests 10 to 13 still open |

Not run: the dry run on the live database as real people (its confirmation went unanswered twice). The same checks passed on the local copy of the schema.

## What the team gets

- **Volunteer Manager > Inventory** becomes the stock page: every item has a ten-digit code and a printable QR label; scan it (or type the code) on a phone, then Take out, Add stock or Count.
- Each item can have a low-stock number; low and out-of-stock items show under Alerts and as a badge on Inventory.
- Activity keeps every change with who made it; the last change can be undone; Activity exports to CSV.
- Print labels in sheets of up to 48.
- The previous table stays one click away (Previous inventory table) for In and Reorder notes.
- The team leader's storage check after a serving works as before.

## What I changed on top of Ibrahim's work

1. **Access.** His check refused anyone whose profile has not decided the Volunteer Manager page. The Hub's rule everywhere else is the opposite (undecided follows the built-in staff gate), so those people would have lost the inventory they can read today. Now the Hub's rule; a profile that says no (the board) is still refused. A database check covers it.
2. **Comments** on every new table, column and function (release checklist).
3. **Wording.** The banner said the stock is saved "in Supabase"; it says the Hub. Categories show without the sheet's ordering number ("Hygiene & PPE", not "1. Hygiene & PPE").
4. **The Storage unit shortcut** sat fourth in the apps and pushed the HR centre off Home's app row; it is last now. Operations Montreal still has it under Your apps.

## What the first day looks like

All 21 items have a unit but no current quantity (the Remaining column was never filled). Each one shows **Count needed** until someone counts it at the storage unit. The In numbers are not taken as current stock. Nothing can be taken out of an item before its first count.

## Release order (as planned; see Status for what ran)

1. Dry run on the live database: `docs/12-12-26 - inventory, dry run on the live database (rolls back).sql`. It applies the migration, acts as a real Operations Montreal member, a director, a staff member with no role row and a signed-out visitor, repeats the team leader's check write, then raises an error on purpose so everything rolls back. The error text is the report.
2. Deploy `fn/inventory-share` (it refuses changed Remaining values from old shared links with a clear message).
3. Apply `build/data/storage_inventory.sql`.
4. Release the page (`build/candidate.html`, md5 in the pull request) through the usual staged parts and `host-sync`.
5. Security advisor; regenerate `docs/DATA_MODEL.md`.

Steel asked for the release on 12/12/26, before the 13 December serving. The team leader's storage check writes only the Reorder note, which the new rules let through (tested locally); watch the first check after the serving.

## Undo

- Page: put back the previous `index.html` parts (the release row in `change_log` holds both md5s) and run `host-sync`.
- Database: drop the two triggers and the policy `storage_inventory_page` to return to the old behaviour at once. Keep `storage_activity`, `storage_alerts` and the codes: printed labels depend on them.

## Still open

- The repository is public. Ibrahim asked for it to be private; that is a setting on Steel's GitHub account.
- Scanning has been tested with QR images, not yet with a real phone camera and a printed label (Ibrahim's notes say the same).
- Code: draft pull request 15 on `welfareavenue-wa-hub`. Pull requests 10 to 13 stay open until this is released.
- No Slack or email goes out for low stock (by design; nothing new is sent without Steel's yes).
- Toronto has no inventory of its own; this is the Montreal storage unit.
