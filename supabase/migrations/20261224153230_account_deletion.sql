-- Account deletion ("Delete account" in Settings, or an admin for a request by email).
-- delete_account() removes a person's workspaces; the server then deletes their R2 folders and
-- their sign-in (auth.users), which removes the profile and everything tied to the person
-- (memberships, declarations, email settings and outbox, favourites) by the existing cascades.
--
-- A workspace without payments is deleted completely (its ads, products, jobs, credits …).
-- A workspace WITH payments is closed instead: payment records must be kept by law (tax), and
-- payments.workspace_id refuses the delete on purpose. Everything the customer made goes (ads,
-- products, brand kits, studio images, feedback, job inputs and outputs), the plan is cancelled,
-- and the workspace row stays with closed_at set (name / GSTIN / currency stay for invoices).
--
-- Refused while anything is being made (a webhook or the worker would come back to deleted rows),
-- and when the person owns a workspace that has other members (they would lose it too).
-- Server only (service role). Errors: BUSY, OTHER_MEMBERS (detail = a readable sentence).

alter table public.workspaces add column closed_at timestamptz;

comment on column public.workspaces.closed_at is
  'Set when the owner deleted their account and the workspace had payments (kept by law).';

create function public.delete_account(p_user_id uuid, p_actor uuid default null)
returns table (workspace_id uuid, closed boolean)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_ws record;
  v_closed integer := 0;
  v_deleted integer := 0;
begin
  -- 1. checks first (nothing is changed when one fails); lock the workspaces meanwhile
  for v_ws in
    select m.workspace_id as id, m.role,
      exists (
        select 1 from public.workspace_members o
        where o.workspace_id = m.workspace_id and o.user_id <> p_user_id
      ) as shared
    from public.workspace_members m
    where m.user_id = p_user_id
  loop
    perform 1 from public.workspaces w where w.id = v_ws.id for update;
    if v_ws.shared and v_ws.role = 'owner' then
      raise exception 'OTHER_MEMBERS'
        using detail = 'Your workspace has other members. Remove them first, or contact support.';
    end if;
    if not v_ws.shared and (
      exists (
        select 1 from public.jobs j
        where j.workspace_id = v_ws.id and j.status in ('queued', 'running')
      )
      or exists (
        select 1 from public.render_tasks t
        where t.workspace_id = v_ws.id and t.status in ('queued', 'running')
      )
    ) then
      raise exception 'BUSY'
        using detail = 'Something is still being made. Try again once your ads and images have finished.';
    end if;
  end loop;

  -- 2. each workspace only this person uses: delete it, or close it if it has payments
  --    (shared workspaces they don't own: only their membership goes, with their sign-in)
  for v_ws in
    select m.workspace_id as id
    from public.workspace_members m
    where m.user_id = p_user_id
      and not exists (
        select 1 from public.workspace_members o
        where o.workspace_id = m.workspace_id and o.user_id <> p_user_id
      )
  loop
    if exists (select 1 from public.payments p where p.workspace_id = v_ws.id) then
      delete from public.ad_projects a where a.workspace_id = v_ws.id;
      delete from public.products p where p.workspace_id = v_ws.id;
      delete from public.brand_kits b where b.workspace_id = v_ws.id;
      delete from public.studio_images s where s.workspace_id = v_ws.id;
      delete from public.feedback f where f.workspace_id = v_ws.id;
      delete from public.referral_codes r where r.workspace_id = v_ws.id;
      -- kept for our cost history and the credit history, without what was asked or made
      update public.jobs j set input = '{}'::jsonb, output = null, error = null
      where j.workspace_id = v_ws.id;
      if exists (
        select 1 from public.subscriptions s
        where s.workspace_id = v_ws.id and s.status in ('trialing', 'active', 'past_due')
      ) then
        perform public.cancel_subscription(v_ws.id, true, p_actor);
      end if;
      update public.workspaces w set closed_at = now() where w.id = v_ws.id;
      delete from public.workspace_members m where m.workspace_id = v_ws.id;
      v_closed := v_closed + 1;
      workspace_id := v_ws.id;
      closed := true;
    else
      delete from public.workspaces w where w.id = v_ws.id;
      v_deleted := v_deleted + 1;
      workspace_id := v_ws.id;
      closed := false;
    end if;
    return next;
  end loop;

  -- no email or name in the log: the person is being erased
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values (
    case when p_actor is distinct from p_user_id then p_actor end,
    'account.deleted',
    'profiles',
    p_user_id::text,
    jsonb_build_object(
      'by', case when p_actor is null or p_actor = p_user_id then 'self' else 'admin' end,
      'workspaces_deleted', v_deleted,
      'workspaces_closed', v_closed
    )
  );
end;
$$;

revoke all on function public.delete_account(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid, uuid) to service_role;
