-- closely / CoupleApp — Supabase schema
-- Run this file in Supabase SQL Editor. Enable Anonymous Sign-Ins in Auth settings.
create extension if not exists pgcrypto;

create table if not exists public.pairs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table if not exists public.pair_members (
  pair_id uuid not null references public.pairs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  joined_at timestamptz not null default now(),
  primary key (pair_id,user_id),
  unique (user_id)
);
create table if not exists public.pair_invites (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  code_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 64),
  body text not null check (char_length(body) between 1 and 500),
  theme text not null check (theme in ('pink','blue','yellow','dark')),
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_created_idx on public.messages(pair_id,created_at desc);
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pairs enable row level security;
alter table public.pair_members enable row level security;
alter table public.pair_invites enable row level security;
alter table public.messages enable row level security;
alter table public.push_subscriptions enable row level security;

create or replace function public.is_pair_member(p_pair_id uuid,p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.pair_members where pair_id=p_pair_id and user_id=p_user_id); $$;
revoke all on function public.is_pair_member(uuid,uuid) from public;
grant execute on function public.is_pair_member(uuid,uuid) to authenticated;

drop policy if exists "members can read own pair" on public.pairs;
create policy "members can read own pair" on public.pairs for select to authenticated
using (public.is_pair_member(id,auth.uid()));
drop policy if exists "members can read pair membership" on public.pair_members;
create policy "members can read pair membership" on public.pair_members for select to authenticated
using (public.is_pair_member(pair_id,auth.uid()));
drop policy if exists "members can read messages" on public.messages;
create policy "members can read messages" on public.messages for select to authenticated
using (public.is_pair_member(pair_id,auth.uid()));
drop policy if exists "members can send messages as themselves" on public.messages;
create policy "members can send messages as themselves" on public.messages for insert to authenticated
with check (sender_id=auth.uid() and public.is_pair_member(pair_id,auth.uid()));
drop policy if exists "users manage own push subscriptions" on public.push_subscriptions;
create policy "users manage own push subscriptions" on public.push_subscriptions for all to authenticated
using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function public.create_pair_invite(p_display_name text)
returns jsonb language plpgsql security definer set search_path=public,extensions
as $$
declare v_pair uuid; v_code text; v_hash text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists(select 1 from pair_members where user_id=auth.uid()) then raise exception 'This account is already paired'; end if;
  if char_length(trim(p_display_name)) not between 1 and 24 then raise exception 'Name must be 1–24 characters'; end if;
  v_pair := gen_random_uuid();
  insert into pairs(id) values(v_pair);
  insert into pair_members(pair_id,user_id,display_name) values(v_pair,auth.uid(),trim(p_display_name));
  v_code := upper(encode(gen_random_bytes(10),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');
  insert into pair_invites(pair_id,code_hash,created_by) values(v_pair,v_hash,auth.uid());
  return jsonb_build_object('pair_id',v_pair,'invite_code',v_code,'expires_at',now()+interval '24 hours');
end; $$;

create or replace function public.join_pair_by_code(p_code text,p_display_name text)
returns jsonb language plpgsql security definer set search_path=public,extensions
as $$
declare v_inv pair_invites%rowtype; v_count integer; v_pair_name text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if exists(select 1 from pair_members where user_id=auth.uid()) then raise exception 'This account is already paired'; end if;
  if char_length(trim(p_display_name)) not between 1 and 24 then raise exception 'Name must be 1–24 characters'; end if;
  select * into v_inv from pair_invites
    where code_hash=encode(digest(upper(regexp_replace(trim(p_code),'[^A-Za-z0-9]','','g')),'sha256'),'hex')
      and redeemed_at is null and expires_at>now()
    for update;
  if not found then raise exception 'Invite code is invalid or expired'; end if;
  select count(*) into v_count from pair_members where pair_id=v_inv.pair_id;
  if v_count>=2 then raise exception 'This pair already has two members'; end if;
  insert into pair_members(pair_id,user_id,display_name) values(v_inv.pair_id,auth.uid(),trim(p_display_name));
  update pair_invites set redeemed_at=now() where id=v_inv.id;
  return jsonb_build_object('pair_id',v_inv.pair_id);
end; $$;

revoke all on function public.create_pair_invite(text) from public;
revoke all on function public.join_pair_by_code(text,text) from public;
grant execute on function public.create_pair_invite(text) to authenticated;
grant execute on function public.join_pair_by_code(text,text) to authenticated;

grant select on public.pairs,public.pair_members,public.messages to authenticated;
grant insert on public.messages to authenticated;
grant select,insert,update,delete on public.push_subscriptions to authenticated;
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='pair_members'
  ) then
    alter publication supabase_realtime add table public.pair_members;
  end if;
end
$$;
