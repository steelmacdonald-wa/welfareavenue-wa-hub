wave461 (27/12/26): the onboarding plan, one step at a time; role trainings that come first.
Page: design/w461/w461.block.html, built on the live page with design/w461/build_w461.py (three edits), released with build/data/wa461_gate.sql.
Live md5 7ae2a1cde23a4845d3d0659486d882d9 -> ba5788acf576a31c040833367189dd99 (matched on hub.welfareavenue.com).
Test: test/w461drive.js (12 of 12 on the candidate, 8 fail on the page before). It needs a fixture with live-shaped onboarding data
(FX=...), a boot with today's clock and an `as` identity (BOOT=...): neither is in the repo.
Database: migration wa461_role_recommend_first (wa279_recommended reads by_department.<team>.first); app_config onboard_role_recommend
rewritten (first lists per team; fundraising: crm and benevity avenues in, keela out; marketing: crm in). The old value is in change_log.
Data on 27/12/26: training 172 retired, role picks 20 and 25 removed, picks topped up, then training 263 swapped for 273 on plans 12 and 14.
The wave450 data step (HR profile wording, Hub module 7) was applied the same day.
