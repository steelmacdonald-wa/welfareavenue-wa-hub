# 06/12/26 - wave369: Program Builder's look, milestones, and questions for Ask the Hub

Steel, 06/12/26: "make the program builder's UI look much better", "find opportunities on reaching milestones maybe in
numbers", and "I'd like ask the hub to offer the program development team to ask questions on the data (no
hallucinating, it must pull from the data)", for example whether we serve more men now, on average, than in October.

## What changed

- **The look** (`build/src/369_wave369.seg`, styles over wave298's): the tabs as one segmented control, tiles and cards on
  soft surfaces, the people counted as the lead tile, numbers with separators in tabular figures, a table header that
  stays put.
- **Motion** (the page is opened now and then, so it qualifies; nothing moves on a repaint): tiles and cards arrive once
  per view (40 ms apart, 380 ms, `cubic-bezier(0.23, 1, 0.32, 1)`); a tile's number counts from what it showed to what it
  shows (600 ms); press feedback on tabs and buttons. Reduced motion: no movement, no counting.
- **Milestones**: 50, 100, 250, 500, 1,000 and so on, for people counted, servings held and volunteer survey answers
  since we started. A gold card, once per person per milestone (localStorage `wa369.ms.*`), dismissable.
- **Considered and left still**: the Forms tab's live count (it refreshes every 10 seconds: too frequent), the bars on
  every repaint (wave298 already grows them once), switching tabs (frequent), the table's rows (data being read).
- **Ask the Hub about these numbers**: four questions under the tiles that open Ask the Hub and send themselves.
- **From the data, never guessed** (`build/data/wa369_program_data.sql`): `pb_knowledge_refresh()` rebuilds the
  hub_knowledge page `program-data` from the count and Conversations every hour: each serving's count, monthly averages
  (servings with 10 or more people counted), ethnicity and needs. Ask the Hub already reads hub_knowledge, so its
  function is untouched. The page tells it to quote only the figures written there and to say when a month has no count.
- **What broke with the worst realistic data, now fixed**: "1 servings held" (and the other tiles at exactly one), long
  labels pushing the figures out of a card (the Tracking form's longest ethnicity label), big counts without separators.

## What the data can answer today

The count has one full Hub serving (15 November 2026: 108 people) and the Tracking form's February to May servings.
October has a single test entry, so "more men now than in October" has no honest answer yet: Ask the Hub should say so.

## Checks

- `test/w369drive.js`: 21 of 21 (demo data, worst case at 1366, 390 and 320 px, big counts, an empty period, reduced
  motion, the milestone shown once). `test/w366drive.js` still 25 of 25. Build guards clean.
- `build/data/wa369_release.sql` and `wa369_undo.sql` were run on a scratch Postgres 16 (with Windows line ends, undo,
  release); `wa369_program_data.sql` was run there on sample rows.
- Not done: the page tour step, `test/compare.sh`, a check of Ask the Hub's real answers (the page has to be live first).
