-- Messages from the public /contact form (visitors, not signed in). Saved by the server (admin
-- client) after its checks and limits, then emailed to ADMIN_EMAIL; read and closed in
-- /admin/messages. Nobody reads or writes it with their own client. Lengths match
-- src/lib/validation/contact.ts (with room to spare). No IP address is stored.

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  company text check (company is null or char_length(company) <= 200),
  topic text not null check (char_length(topic) between 1 and 100),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);

create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

comment on table public.contact_messages is
  'Messages from the public contact form. Server only; read in /admin/messages.';

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from public, anon, authenticated;
grant select, insert, update, delete on public.contact_messages to service_role;
