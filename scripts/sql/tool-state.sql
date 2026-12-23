-- tool_state: which tools the menus list (the switches on /hub/, Dec 23, 2026).
-- One row per tool that was ever switched; no row = the default in shared/tools.js.
-- Read by everyone (the public home's menu), written by the owner only. Safe to run again.
create table if not exists public.tool_state (
  path       text primary key check (path ~ '^/[a-z0-9-]+/$'),
  active     boolean not null,
  updated_at timestamptz not null default now()
);

alter table public.tool_state enable row level security;

revoke all on public.tool_state from anon, authenticated;
grant select on public.tool_state to anon, authenticated;
grant insert, update on public.tool_state to authenticated;

drop policy if exists "read all" on public.tool_state;
create policy "read all" on public.tool_state for select using (true);

drop policy if exists "owner inserts" on public.tool_state;
create policy "owner inserts" on public.tool_state for insert to authenticated with check (public.is_owner());

drop policy if exists "owner updates" on public.tool_state;
create policy "owner updates" on public.tool_state for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
