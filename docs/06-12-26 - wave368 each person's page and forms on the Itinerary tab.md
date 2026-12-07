# 06/12/26 - wave368: each person's page and forms on the Itinerary tab

Steel, 06/12/26, after the Program Leaders meeting of 03/12/26 with Shima: "The volunteer manager should be able to show
what each person's confirmation link looks like. Once they confirm they should have all their details on the itinerary
show up and the volunteers depending on their position should have the necessary surveys to fill in", with the three
Google Forms (Debrief, Volunteer, Tracking) kept "aligned to the ones on the hub", "easily editable via the program
builder app and visible on the itinerary page of the volunteer manager event page".

## What changed

- **Volunteer Manager, a serving's Itinerary tab** (`build/src/368_wave368.seg`): a first card, Each person's page and
  forms. Every person on the serving with the forms their role gets, See their page and See their itinerary (their own
  link with `?test=1`, a preview that saves nothing) and Copy their link. Under it, the four forms of the serving, who
  fills each, the links to share the count or Conversations on their own (made on a click, `pb_links_for`) and the way
  into Program Builder, Forms. Reads `wa368_people` (staff; links only for people who may message volunteers).
  The volunteer's page cannot be framed (X-Frame-Options DENY, kept), so the preview opens in a new tab.
- **The volunteer's own page** (`c/index.html`): Your forms for this serving, on the confirmed page (under the itinerary
  card) and as a section of the itinerary booklet. It lists what this person fills (the count and Conversations for the
  people the database gives them to, the team leader's storage check, the debrief or the survey) with Open once it is
  time, or when it opens. The forms themselves are unchanged.
- **The forms beside the Google Forms** (`build/data/wa368_forms.sql`): the count's age choices say their bands (Child
  0-12, Teen 13-19, Adult 20-59, Senior 60+; the four stored values are unchanged), two needs take the forms' words
  (Housing assistance, Employment assistance) and the debrief follows the Debrief form's order.

## Where the Hub and the Google Forms still differ (left for the team to decide)

- Tracking form: aligned on 06/12/26 (wave368b, Steel's yes to both). Young adult (20-29) is its own band (stored as
  `young_adult`; Adult is 30-59 from now on, and 20-59 in everything counted before), and Perceived race/ethnicity is on
  the count with the form's nine choices (question `eth`, switched on; it can be switched off in Program Builder). The
  count still asks Indigenous yes or no as well, because the dashboard and past reports are built on it.
- Volunteer form: needs and barriers are asked of every volunteer there. In the Hub, needs sit with the community leads
  (Conversations and the debrief) and barriers with the servers (Steel's decision of 12/11/26 on double counting).
- Debrief form: barriers are asked there; in the Hub's debrief the question is switched off (same decision).
- The Hub asks more than the forms: the phone and online questions, familiar faces, referrals, follow-ups.

## Sources and release

- The repo's `build/c/src.html` is older than the live volunteer page (it stops before wave298). The live page was
  patched in place: `build/data/wa368_c_edits.py` holds the edits, `build/c/index.html` is the released page.
- `build/data/wa368_release_gen.py` writes `build/data/wa368_release.sql` (both pages, each checked against the live
  md5 before anything is written); `build/data/wa368_undo.sql` puts both back. Both were run on a scratch Postgres 16
  (release, release again, undo, release).
- Build guards clean (remaps at the baseline, ratchet clean). The database function was run as a signed-in staff
  account in a rolled-back transaction against serving 28 (39 people, 2 with the count, 2 with Conversations).
- Not done: a drive test for the new card, `test/compare.sh`, and the page tour step for the Itinerary tab.
