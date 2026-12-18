# wave414 (18/12/26): the Goals page redesigned

The Goals block (build/src/205_wave205.seg) was edited in place. These are the pieces the edit was made from:

- `patch414.py <seg_in> <seg_out>`: applies the edit to the segment as it stood on the live page before the release
  (wave413's version, md5 33f3f8fd898fc343976b63bffb5c4bb2). Every anchor must match exactly once.
- `new414.js`: the new and rewritten functions. `css414.css`: the stylesheet (with $NAME placeholders). `tour414.js`: the page tour.
- `stage414.py`: how the new segment and the migration were staged for the gated release.
- Database: `build/data/wa414_live_numbers.sql` (migration wa414_live_numbers) and `build/data/wa414b_cleanup.sql`.
- The manual: `build/guides/goals/index.html` (site_files path guides/goals/index.html). Trainings 265 and 266.
- Test: `CAND=<page.html> node test/w414drive.js` (61 checks), fixture `test/w414fixture.js`; `test/boot.js` takes `now` for a fixed clock.

Released by replacing the block inside site_files part 7, gated on the live page's checksum, the old block's checksum and
the assembled page's checksum (4e3340fe360c58068dede4e92bc6a8ac). Undo: public.wa_backup_w414.
