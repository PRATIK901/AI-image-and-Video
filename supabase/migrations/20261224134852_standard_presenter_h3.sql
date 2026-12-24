-- Standard presenter: fal-ai/flashtalk (deprecated on fal, "no longer supported") is replaced
-- by MiniMax H3 Max Lip Sync at 480p. Checked on fal on 2026-12-24: endpoint
-- minimax/h3-max/lip-sync/image-to-video, $0.05/s at 480p (×1.2 for audio over 15 s), audio at
-- least 5 s (the app pads short voice-overs). Credits stay 200 (hook 50) = creditCosts in
-- config/pricing.ts. Same values as scripts/seed-models.ts, so the seed finds no differences.
-- FlashTalk stays (switched off): old jobs point to it.

insert into public.models
  (slug, name, provider, endpoint_id, type, tier, cost_usd_per_unit, unit, unit_size,
   credits, credits_per_hook, badge, description, sort_order)
values
  ('h3-max-lip-sync-480p', 'H3 Max Lip Sync (480p)', 'fal',
   'minimax/h3-max/lip-sync/image-to-video', 'avatar', 'standard',
   0.05, 'second', 1, 200, 50, 'Fast', 'Standard AI presenter.', 10)
on conflict (slug) do nothing;

-- the Standard preset (if the seed already made it) moves to H3 before FlashTalk goes off
update public.ad_tier_presets
set avatar_model_id = (select id from public.models where slug = 'h3-max-lip-sync-480p')
where tier = 'standard'
  and avatar_model_id = (select id from public.models where slug = 'flashtalk');

update public.models
set enabled = false, sort_order = 11, description = 'Standard AI presenter (retired).'
where slug = 'flashtalk';
