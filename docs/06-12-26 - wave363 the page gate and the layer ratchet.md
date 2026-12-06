# wave363: the page gate and the layer ratchet (06/12/26)

Steel, 06/12/26: no rewrite; a safety net first, then stop the layers growing, then unpick one function at a time. This wave is the first two. Nothing in the page changes: the build is byte-identical to wave361 (md5 3f8e74da439bae1ba86a21fa58714704).

## What changed

- `build/check_ratchet.py` and `build/ratchet.json` (new), called from `build/build.sh`: the build fails when the wrapper layers on `startApp`, `showPanel`, `applyHash`, `renderSection`, `renderAllSections`, `renderMyPage`, `renderGoalsPage`, `wa40Render` or `waVolRender`, the MutationObservers, the `hashchange` listeners or the empty catches go above today's counts. `--lower` after a clean-up; `--raise "why"` keeps the reason in `ratchet.json`.
- `test/compare.sh`: renders its own reference (the last committed build, or the file given as the second argument) beside the candidate, so the stored `baseline_*` folders, missing since the audit, are no longer needed. It names the pages that differ.
- `test/harness.js`: `WA_CHROME` names another Chromium; without the pinned one it falls back to Playwright's own.
- `.gitignore`: `test/baseline_*/` and `test/cand_*/` (they hold rendered fixture rows).

## Checked

- `build.sh` output equals the committed `candidate.html`, both guards clean.
- `compare.sh` on the unchanged build: 48 pages x 3 identities, all identical, two runs.
- A build with one changed line on Home: `compare.sh` exits 1 and names `mypage.html` for staff only.
- A build with one added `startApp` layer, one observer and one empty catch: `check_ratchet` exits 1 and names all three.

## Limits

- The page gate sees what each page shows when it opens on the fixture. Text only shown after a click, editors, sheets and error states are not in the snapshots (a change to the old "Open decisions" heading, which no page shows any more, passed unseen). The drive tests cover those.
- The ratchet counts patterns in the text of the build. A layer written in an unusual form (for example `window["startApp"] = ...`) is not counted.

## Next (not started; each needs Steel's go-ahead)

Turn the `startApp` layers into an ordered list of registered start steps, one release, verified identical by `compare.sh`; then `showPanel` by page.
