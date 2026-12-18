-- wave414 (18/12/26, Claude for Steel): applied as migration wa414_cleanup after the release.
-- The release's staging table goes; strategy_milestone_meta, which wave414 replaced, is callable by signed-in people only
-- (it already refused anyone who cannot edit the goal; the security advisor flagged it as open to the public key).
drop table if exists public.wa_stage_w414;
revoke execute on function public.strategy_milestone_meta(bigint, smallint, text, numeric) from public, anon;
grant execute on function public.strategy_milestone_meta(bigint, smallint, text, numeric) to authenticated, service_role;
