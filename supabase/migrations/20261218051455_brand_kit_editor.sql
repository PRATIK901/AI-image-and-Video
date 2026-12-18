-- Brand kit editor (Prompt 22): second logo for dark backgrounds, accent colour, default CTA,
-- end-card style, Instagram handle, tone of voice as a fixed choice, and
-- set_default_brand_kit() to switch the default kit safely.
--
-- The allowed tones and end-card styles match config/brand-kit.ts: change both together
-- (a new migration here + the config). Fonts are only checked for their shape here; the app
-- checks them against the curated list in config/brand-kit.ts.

-- ---------- new columns ----------

alter table public.brand_kits
  -- logo_key = logo for light backgrounds; this one is for dark backgrounds
  add column logo_dark_key text,
  add column accent_color text check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  -- button text on the end card, e.g. "Shop now", "Order on WhatsApp"
  add column cta_text text check (char_length(cta_text) between 1 and 30),
  add column end_card_style text check (end_card_style in ('minimal', 'light', 'bold', 'gradient')),
  -- without the @
  add column instagram_handle text check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$');

comment on column public.brand_kits.logo_key is 'Logo for light backgrounds (R2 key).';
comment on column public.brand_kits.logo_dark_key is 'Logo for dark backgrounds (R2 key).';
comment on column public.brand_kits.font is 'Caption font id from config/brand-kit.ts, e.g. "poppins".';
comment on column public.brand_kits.tone_of_voice is 'fun | premium | desi | professional';

-- ---------- stricter checks on existing columns ----------
-- tone_of_voice and font were free text, but the app never wrote them: clear anything odd first.

update public.brand_kits set tone_of_voice = null
  where tone_of_voice not in ('fun', 'premium', 'desi', 'professional');
update public.brand_kits set font = null where font !~ '^[a-z0-9-]{1,40}$';
update public.brand_kits set website_url = null
  where website_url !~ '^https?://' or char_length(website_url) > 200;

alter table public.brand_kits
  add constraint brand_kits_tone_of_voice_check
    check (tone_of_voice in ('fun', 'premium', 'desi', 'professional')),
  add constraint brand_kits_font_check check (font ~ '^[a-z0-9-]{1,40}$'),
  add constraint brand_kits_website_url_check
    check (website_url ~ '^https?://' and char_length(website_url) <= 200);

-- ---------- set_default_brand_kit: one default kit per workspace ----------
-- Two steps in one transaction (the unique index allows only one default per workspace, so the
-- old default must be cleared first). Runs as the caller: Row Level Security still decides
-- which kits they may change, so it only works for members of the kit's workspace.

create function public.set_default_brand_kit(p_kit_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_workspace_id uuid;
begin
  select workspace_id into v_workspace_id from public.brand_kits where id = p_kit_id;
  if v_workspace_id is null then
    raise exception 'Brand kit not found' using errcode = 'P0002';
  end if;

  update public.brand_kits set is_default = false
    where workspace_id = v_workspace_id and is_default and id <> p_kit_id;
  update public.brand_kits set is_default = true where id = p_kit_id;
end;
$$;

revoke execute on function public.set_default_brand_kit(uuid) from public, anon;
grant execute on function public.set_default_brand_kit(uuid) to authenticated, service_role;
