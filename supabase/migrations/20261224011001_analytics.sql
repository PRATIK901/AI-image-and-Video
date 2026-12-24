-- Product analytics (PostHog): each person's answer to the cookie banner, and a list of events
-- that may be sent only once (an ad's "ready" / "failed" is worked out several times).

-- ---------- the cookie banner's answer, per person ----------
-- The browser keeps it in a cookie; the profile keeps it for events the server sends without a
-- browser (an ad finished, a payment recorded). Null = not answered yet = no analytics.

alter table public.profiles
  add column analytics_consent text
    check (analytics_consent is null or analytics_consent in ('granted', 'denied')),
  add column analytics_consent_at timestamptz;

comment on column public.profiles.analytics_consent is
  'Answer to the cookie banner: granted = PostHog analytics allowed, denied / null = not allowed.';

-- people change their own answer (Supabase column grants: only these two columns)
grant update (analytics_consent, analytics_consent_at) on public.profiles to authenticated;

-- ---------- events sent once ----------

create table public.analytics_once (
  key text primary key check (char_length(key) between 1 and 200),
  created_at timestamptz not null default now()
);

comment on table public.analytics_once is
  'Keys of analytics events already sent (e.g. ad_ready:<ad id>:…), so a repeated webhook sends nothing new. Server only.';

alter table public.analytics_once enable row level security;
revoke all on public.analytics_once from public, anon, authenticated;
grant select, insert, delete on public.analytics_once to service_role;
