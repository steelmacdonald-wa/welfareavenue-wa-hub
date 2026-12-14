# Waves 381 to 388 (13 and 14 December 2026)

- **381** menu doodle icons and one-page More. **382** Team pages with pinned teams. **383** team rows without dropdowns.
  **384** profile menu in the Apple style. 385 and 386 (another session): team inbox and calmer team pages.
  All are in `build/candidate.html`, which is the live page as of this commit (the repo had stopped at wave367; this brings it up to date).
- **387** loading-screen animations (eleven, data from `wa387_loading_feed.sql`). Source: `design/loading-animations/`
  (`preview-engine.js` is the stand-alone preview; `build_hub_engine.py` turns it into the Hub engine with the controller files).
  Undo: `wave387-undo.sql`.
- **388** meal counts asked for in Slack when a serving was not counted: `wa388_meal_count_asks.sql`, `fn/meal-count-ask`,
  and the additions to `fn/slack-command` (the "Add the count" box and thread replies).
- **389** phone versions of the eleven animations (portrait layouts, 720 x 1280): `design/loading-animations/portrait_layouts.py`
  applied to the preview engine; the Hub block is `design/loading-animations/w387-w389.block.html` (it replaces the wave387 block in place,
  so `wave387-undo.sql` still removes it). `build/candidate.html` is the page with it.
