# 06/12/26 - wave369: keyword replies in the Content Studio

Steel, 06/12/26, after reading a guide that named FewChat (a self-hosted ManyChat): "Okay set up FewChat in content studio".

FewChat itself is not installed. Its repository had no stars and two commits, and it would have kept a second contact
list on a separate Cloudflare account. The same thing is built on the Hub's own Meta app, which already hears every
Instagram comment.

## What it does

Content Studio > Inbox > Keyword replies (`#studio/flows`). A flow is a keyword (up to ten), the post it listens on (one
post or every post) and a direct message. When someone comments the keyword on our Instagram, the Hub sends them the
message as Instagram's private reply, and a public reply under their comment when the flow has one.

- **Sending** is Off, Test or Live. Off: nothing is sent, read from Meta or recorded. Test: only comments from the test
  Instagram accounts are answered; everyone else who matches is listed as held. Live: every matching comment.
- **Who does what.** The marketing team and admins write flows and edit the ones that are off (`wa225_marketing`).
  Marketing leads and admins turn a flow on or off, remove it, change a flow that is on, and change Sending
  (`wa225_publisher`). Every check is inside the database functions.
- **Steel's rule (17/11/26), nothing goes out unless a person chooses it:** Sending starts Off and every flow starts off.
  Saving a flow never turns it on. This is the one place the Hub answers by itself once a lead has switched it on.
- **Never answered:** our own comments, a comment older than 7 days or older than the moment its flow was turned on, the
  same person twice for one flow inside 24 hours, anything past the hourly limit (100; `studio_flows.hourly_cap`).
- **Try a comment** shows which flow would answer a typed comment. It sends nothing.
- **What happened** lists each comment that matched: Sent, Held (test), Already sent today, Over the hourly limit, or
  Did not send with Meta's reason. The comment's text and the message's text are never stored in the run.

## Meta's limit today

The HUB-Analytics app has Standard Access to `instagram_manage_messages`. Until Meta grants Advanced Access (App Review),
Meta refuses a private reply to anyone without a role on the app, and the run shows as Did not send with that reason.
The page says so in a gold note while `studio_dm_sync` reports Instagram as limited. Business verification is approved
(checked 06/12/26), so the App Review request can be made. Steel's steps are in the project doc for this wave.

Comment alerts do arrive: Meta sent the one Instagram comment of the last seven weeks to `meta-events`, signed.

## Pieces

- **Database** `build/data/wa369_keyword_replies.sql`: `social_flows`, `social_flow_runs` (read by `wa225_marketing`, no
  direct writes), `wa369_norm`, `wa369_flow_save`, `wa369_flow_set`, `wa369_flow_archive`, `wa369_flows_mode`,
  `hub_settings studio_flows`, cron `wa-social-flows` (every 10 minutes, the safety net behind the live alert).
- **Functions:** `fn/social-flows` (new, verify_jwt off: comment, scan, try, status); `fn/meta-events` v1.2 hands an
  Instagram comment to social-flows after the inbox sync. Both are deployed as one line importing the source from this
  repository at a pinned commit, as mail-send and recruit-actions are since wave273.
- **Front end:** `build/parts225/o_flows.js`, spliced into `build/src/225_wave225.seg` before the tours; the section is
  wired in the same segment (SECTIONS, SECT, paint, show, the test hook) and in `build/src/306_wave306.seg` (the Inbox
  tabs). **The parts225 folder no longer rebuilds the segment** (later waves edited the segment itself): running
  `parts225/assemble.py` would take those waves out. Edit the segment, and keep `o_flows.js` as the readable copy.
- **Tour:** the Content Studio tour's app menu step names Keyword replies and a new step explains it.
- **Access:** no new page; it is a section of `studio`, so the access profiles and the page lock are unchanged.
- **Release:** `build/data/wa369_release.sql` and `wa369_undo.sql` (edits to the live page, written by
  `build/data/wa369_make_release.py`).

## Checked

- `test/w369drive.js`: 31 of 31 (a publisher, a marketing member, staff outside marketing, a phone).
- The migration in a rolled-back transaction on the live database, as Steel and as a member outside marketing.
- `build.sh`: both guards clean. `test/compare.sh`: 51 pages for staff, board and member, no page differs (the body's
  class order differs for staff, which is timing).
- `test/w250drive.js` 23 of 24 and `test/w134drive.js` 32 of 34: the same failures as before this wave.

## To switch it off

Sending Off on the page stops everything. To remove the 10-minute check: `select cron.unschedule('wa-social-flows');`.
`wa369_undo.sql` takes the page back; the tables can stay.

## Not built

- A follow-up message when someone does not click (FewChat offers it). It needs the 24-hour window and a reply from the
  person first.
- Story replies and direct-message keywords. Only comments on posts and reels.
- Facebook comments. Instagram only.

## Released 12/12/26

Steel, 12/12/26: "All right, release it."

- The live page had moved on (waves 368 to 372), so the twelve edits were applied to the live page of 08/12/26
  (`ad800c74…`) and the release and undo files were rebuilt on it. `test/w369drive.js` passed 31 of 31 on that page.
- Database: `wa369_keyword_replies` applied. Functions: `social-flows` v1 and `meta-events` v5, each pinned to commit
  `62a8dcf`. Page: live md5 `9d9f35e412d7ef4c9e4ca1c8057bb523`, 9,570,850 bytes, served by hub.welfareavenue.com.
- Checked live: social-flows answers scan, status, try and comment with Sending off ("sending is off"); a replayed
  Instagram comment alert reaches social-flows through meta-events. No message was sent.
- `build/candidate.html` and the segments on this branch are still built on wave367. Main is at wave367 too, while
  the live page holds waves 368 to 372, so this branch is merged after those waves' sources reach main, then rebuilt.
