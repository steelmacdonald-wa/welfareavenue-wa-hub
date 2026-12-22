# 21/12/26 - wave449: info@ intake (automatic reply, forward to the managers)

Steel (21/12/26): "I want emails that come in to info@ that get automatically sent to hub@ to inform the person that sent us the email that a member of our team will respond within the next 7 days. And from there ... the email should be forwarded directly to the appropriate manager(s)." After a three-month preview he set the routing and said "Build it and release it".

## What happens to an email sent to info@

1. mail-pull reads it from hub@ and files it, as before (:12 and :42).
2. info-intake (cron `wa-info-intake`, every 5 minutes) decides its category, sets the team, who it is with and the one-line ask on `hub_mail`, and marks it a request when a real person is waiting.
3. The sender gets one automatic reply from info@, in their language, in the same thread: only a real person with an ask, once per thread, once per sender in 7 days, never an automated sender, a suspected scam or our own team, at most 40 a day. During a break (settings `break`) it says when we are back and by when they will hear.
4. The category's people get the email from hub@ with the ask first, the team address copied, Reply-To the sender, and a link to the email in the Hub (where "With" hands it to someone else on the team).
5. The Hub's own Slack DM and notice for the email wait for step 2 (`hub_mail.intake` is null until then), so they go to the right person once. If info-intake has not run after 45 minutes the cron releases the email with the Hub's first filing.
6. An email mail-pull ignored as noise but that a person wrote is filed for its team.

## Routing (app_config `mail_info_intake`, admins)

| Category | To | Copied | Automatic reply |
|---|---|---|---|
| Individual volunteers (Montreal) | Ahmed, Adelina (hand-off: Mary, Terry) | operations@ | yes |
| Group, school and corporate volunteering | Ahmed, Adelina | Shima, operations@ | yes |
| In-kind donations | Ahmed, Adelina, Suro | operations@ | yes |
| Fundraising events, donors and sponsors | Amanda, Albert, Jemeela | fundraising@ | yes |
| Partnerships and program collaboration | Shima, Brianna, Vatsala | | yes |
| People asking for help | Shima, Brianna | | yes |
| Team and internship applications | Caline, Valex, Samson, Rania | job@ | yes |
| Grants and funders | Suhaib, Tate; Shima unless it is Toronto only | grants@ | yes |
| Media, speaking and marketing | Ian, Kahkashan | marketing@ | yes |
| Toronto volunteering and operations | Tate, Karan | toronto@ | yes |
| Sensitive or no clear fit | Shima, Ian, Suhaib | | no |
| Workplace giving and platform notices | Steel | fundraising@ | no |
| Invoices, receipts and bank notices | finance@ | | no |
| Volunteer replies to a Hub email | Ahmed, Adelina | operations@ | no |
| Offers, pitches and solicitations | nobody (filed quietly) | | no |
| A teammate already on the thread, system mail | nobody | | no |

The reply wording (English, French, the break versions) and the break dates (20/12/26 to 04/01/27, reply by 11 January) are in the same setting.

## Built

- Edge function `info-intake` v3 (actions run, preview, status, sample), deployed as an import of this repo's file at a commit.
- Migration `wa449_info_intake`: `hub_mail.intake`, `wa449_intake_live()`, the hold in `trg_wa123_mail_filed` and `wa430_mail_after`, `wa_tmp_info_preview` (temporary).
- Cron `wa-info-intake` (job 181).
- Live since 2026-12-22 04:52 UTC (`since` in the setting); earlier emails are untouched.

## Checked

- Preview on 80 past info@ emails (nothing written or sent): categories as Steel set them; the 11 real emails mail-pull had dropped as noise are picked up.
- The hold, in a rolled-back transaction: no notification while intake is null, one when it is set, none on later edits.
- A sample of both emails to Steel's own address (sent from info@ and from hub@, both arrived).

## Not in this release

- The routing panel on each team's request inbox page. The page was not rebuilt: the repo's main is behind the live build and the page could not be tested from this session. Until then the setting is edited by an admin.
- Switch off: set `on` to false in `mail_info_intake` (the Hub goes back to its earlier behaviour at once).
