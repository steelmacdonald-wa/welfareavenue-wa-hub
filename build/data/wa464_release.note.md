wave464 (29/12/26): everyone's inbox connected to the CRM, and teammates' faces on a contact's touchpoints.
Page: design/w464/w464.block.html, built on the live page with design/w464/build_w464.py (ten edits), released with build/data/wa464_gate.sql.
Live md5 8ca6224396ad325ef93a9832255509a9 -> d19cedf732d019378bd7ed9282df818d (matched on hub.welfareavenue.com). The page before is in site_files_bak_wa464.
Test: test/w464drive.js (22 of 22, desktop and phone) with test/boot.js, test/stub_supabase.js and test/fixture.json from f1d96de; FACES=<dir of ahmed.png, adelina.png, ibrahim.png>.
Function: fn/inbox-connect v8.3 (deployed version 19).
Database: migrations wa464_inbox_for_everyone, wa464b_enrol_log_column, wa464c_external_contact_tag; cron wa-crm-inbox-enrol; app_config crm_inbox_ai = claude;
the External kind on inbox-added contacts with no other kind, and wa393_inbox_contact gives it to new ones.
