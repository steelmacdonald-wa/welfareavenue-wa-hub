# 06/12/26 - wave367: the event page's Emails tab

Steel, 06/12/26: "Could we also have a section where it shows emails sent out? That are related to the campaign or the
fundraising event?"

- A new Emails tab on #fundevents/<id>, between Links and Tasks, for people with the CRM page.
- It counts, and never lists by person: the confirmation emails of the forms linked to the event or to its ticked
  campaigns, any email stamped with one of those campaigns, and the email campaigns (the CRM's sends to a list) linked
  to the event. Each shows sent, opened, clicked and those that did not arrive, the last send and this week's count.
- An email campaign is linked from the tab (wa366_link kind `email`, stored in crm_campaigns.vars.fund_event_id).
- Sources: `build/src/366_wave366.seg`; data `build/data/wa367_event_emails.sql`; test `test/w366drive.js` (25 checks).
- Release and undo: `build/data/wa367_release.sql`, `build/data/wa367_undo.sql` (tested on a scratch Postgres 16).
