# wave372: the count without Indigenous yes or no, role ticks and briefing additions

07/12/26. From the Program Development meeting of 7 December 2026 (Hub transcript 331), ahead of the 13 December serving.

## What changed

1. **The count no longer asks Indigenous yes or no.** Ola: nobody can tell by looking. Shima: the ethnicity question already has an Indigenous choice. The question stays in the form's definition, switched off, so earlier counts keep their answers. The Forms tab shows it with an On the form switch and a note. The dashboard's Indigenous card now also counts the ethnicity answer, and a Perceived race/ethnicity card appears once there are answers. Ask the Hub's program data page follows the same rule.
2. **A tick for the role before Confirm** on the volunteer's page, beside the 4-day rule:
   - Cook: tells the team early if they can no longer cook.
   - Driver: knows the serving depends on them and tells the team right away if anything changes.
   - Community lead and community welcome: wears the pinny for the whole serving.
   The tick is kept on the person's confirmation as `role_ok`. The wording is in the page for now, not yet editable in Settings.
3. **Briefings** (`volunteer_role_guides`, a copy of the earlier rows is in `volunteer_role_guides_bak_wa372`):
   - Community lead: wear the pinny, as does anyone counting or in conversations; bring other volunteers into conversations.
   - Community welcome: wear the pinny.
   - Team leader: check the clothing is in the car before leaving the storage unit; ask one volunteer to look out for elderly people and people with a disability in the line.
   - Server and team leader: the survey line no longer says it comes by text (it is on the person's page and in the WhatsApp group).
4. **The two test entries on the 13 December serving are cleared** (ids 8463 and 8464, made through a count link on 3 December). Their values are in `build/data/wa372_data.sql`.

## Files

- `build/data/wa372_data.sql`: the three functions and the data, for the record.
- `build/data/wa372_release.sql` / `wa372_undo.sql`: the data steps and the two pages.
- `build/data/wa372_c_edits.py`, `wa372_release_gen.py`.

## Checked

- Release, a second run, undo and release again on the scratch database, with Windows line ends.
- The volunteer's page for a cook, driver, community lead, community welcome (French) and server: the tick shows, Confirm waits for it, the confirmation carries `role_ok`; nothing scrolls sideways at 390 px.
- `test/w369drive.js` 21/21 and `test/w366drive.js` 25/25 on the new Hub page.

## Not in this wave

Two versions of the conversation form (waiting on Ola's framework), the written purpose for the data, the recipe changes, a volunteer cap per role, and making the role ticks editable in Settings.
