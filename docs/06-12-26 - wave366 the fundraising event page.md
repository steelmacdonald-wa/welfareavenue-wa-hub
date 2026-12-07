# 06/12/26 - wave366: the fundraising event page

Steel, 06/12/26: fundraising events were managed in three apps (volunteers in the Volunteer Manager, forms in the CRM,
events in Fundraising) and money given toward an event did not show on it. His choices the same day: the page lives in
the Fundraising app; events are cards and a click opens everything about one; each event can link its volunteer events,
its CRM forms, the campaign funds that count and its link pages with their traffic; a form's answers at a glance or in
the CRM; Ask the Hub offers questions by role; designed with Emil Kowalski's rules; One Bag Challenge is part of the
Gift Basket Drive; "January 9th - Bagging" is its own event; header and footer Donate buttons stay general.

## What changed

- **Events (#fundevents).** The goals and the year at a glance stay. Under them the events are cards behind three
  filters (On now and coming up, Done, Ideas) in place of the season sections. A card shows what the event raised from
  the gifts on its ticked campaigns (the typed figure for an older event with no gift records), its forms, volunteer
  sign-ups and open tasks.
- **An event's page (#fundevents/<id>).** Overview (needs attention, details, Ask the Hub's questions for the reader's
  role), Money (tick the campaigns that count; how it came in; the latest gifts without names), Forms (answers at a
  glance, link and unlink), Volunteers (shifts, roles, people by stage, link a volunteer event, the way into the
  Volunteer Manager), Links (link pages with 30 days of views, visitors, clicks and sources), Tasks (the project's open
  tasks, opened in the drawer). Board viewers read the Overview and the Money totals. wave124's sheet still edits the
  event and still holds the photos and past editions.
- **One home for each thing.** Nothing is copied. The links are the columns that already existed:
  wa_campaigns.fund_event_id, crm_forms.settings.fund_event_id, volunteer_events.fund_event_id, and
  link_pages.settings.fund_event_id (new key).

## Sources

- `build/src/366_wave366.seg` (new), hooks in `124_wave124.seg` (fundPaint, the card clicks, the exports, the page
  line, the tour) and `320_wave320.seg` (publishes `ask`).
- Data: `build/data/wa366_event_page.sql`: `wa366_list()`, `wa366_event(id)`, `wa366_form_peek(form)`,
  `wa366_link(event, kind, ref, on)`. Applied as migrations `wa366_event_page` and `wa366_event_list`.
- Test: `test/w366drive.js` (23 checks: admin, board viewer, phone).

## The re-base (same release)

main was behind the live page: it built 7.7 MB against 9.46 MB live and held none of waves 271 to 365. Releasing from
it would have removed them. `build/rebase_live2.py` split the live page at its wave headers into `build/src` (33 new
segments, 150 refreshed) and the plain build now reproduces the live page byte for byte (md5 e11ae5763ad0d5b2d36236a04862dec1).

- `rebase_live.py` (wave117) is stale; use `rebase_live2.py`.
- The parts folders of 124 and 152 no longer match their segments (as 122, 123 and 129 before them): edit those
  segments by hand until the parts are brought up to date.
- `check_remaps.py` holds a baseline of 93 legacy-colour lines that live waves carry (`remaps_baseline.json`); baking
  them repaints 21 waves and is a release of its own.
- `ratchet.json` ceilings were raised to the live counts, with the reason recorded.

## Checks

- `test/w366drive.js`: 23 of 23. `tour1.js fundevents`: 6 of 6 steps. Build guards clean.
- `test/compare.sh` against the live page: fundevents changes for staff, board and member, as meant. Overview (staff)
  also differed, and differs between two renders of the live page itself (names decorated on a timer), so it is noise.
- The database functions were run as a signed-in staff account in a rolled-back transaction against event 4.
- Released 06/12/26 21:45 Toronto: the database fetched `build/data/wa366_release.sql` at commit 6208b6c, checked its md5
  and ran it; the live page's md5 is 428b7aeeed264971385f92c846888c73.
- Security advisor (06/12/26, after the release): nothing about the wa366 functions beyond the standing "signed-in users
  can execute" warning every Hub function carries; none is open to signed-out visitors. One ERROR that is older than this
  wave: the view `public.volunteer_people` is SECURITY DEFINER.
- `docs/DATA_MODEL.md` regenerated. French: new interface words are picked up by i18n-translate overnight (wave198);
  typed content carries `data-w198skip`.
- Not done: the older `w124drive.js` (it no longer boots against any current build).

## Not in this wave

Recording a gift from the event (it links to the CRM's Gifts page), paid sign-ups, turning on giving for a new event
from its page (the donation page's campaign setting is still an admin setting), costs and net, and the new-event flow
with switches. One Bag Challenge (06/12/26, Steel): its campaign is archived and its event row (id 3) is cancelled with a note and unlinked from the drive's project.

## Undo

The previous live page is commit c6a5a8f's build (byte-identical to the page live before this release): build it,
stage it and run the gate. The four functions can stay; nothing calls them without the page.
