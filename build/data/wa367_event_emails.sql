-- wave367 (06/12/26): the Emails tab of the fundraising event page.
-- The function bodies are in the Supabase migration history: wa367_event_emails, then wa367_event_emails_campaigns
-- (the final wa367_event_emails), which also re-created wa366_link with the link kind 'email'. The comments are kept
-- here so docs/DATA_MODEL.md carries them.
-- Undo: drop function public.wa367_event_emails(bigint);
comment on function public.wa367_event_emails(bigint) is 'wave367: the emails sent for a fundraising event, counted and never listed by person: the confirmation emails of the forms linked to it or to its ticked campaigns (crm_forms.settings.confirm_template), any email stamped with one of those campaigns (crm_email_sends.meta.campaign_id), and the email campaigns linked to it (crm_campaigns.vars.fund_event_id), each with sent, delivered, opened, clicked and failed. People with the CRM page only.';
comment on function public.wa366_link(bigint, text, bigint, boolean) is 'wave366: link or unlink a campaign, a form, a volunteer shift, a link page or (wave367) an email campaign to a fundraising event (staff; one change_log line each). Links are the existing columns: wa_campaigns.fund_event_id, crm_forms.settings.fund_event_id, volunteer_events.fund_event_id, link_pages.settings.fund_event_id, crm_campaigns.vars.fund_event_id.';
