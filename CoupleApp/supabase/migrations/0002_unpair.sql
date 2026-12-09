-- Allow a member to leave a shared space without deleting the other member or its history.
create or replace function public.leave_pair()
returns void language plpgsql security definer set search_path=public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  delete from public.pair_members where user_id=auth.uid();
  delete from public.push_subscriptions where user_id=auth.uid();
end; $$;

revoke all on function public.leave_pair() from public;
grant execute on function public.leave_pair() to authenticated;

-- A remaining member can invite a new person into their now-single-member space.
create or replace function public.create_pair_invite(p_display_name text)
returns jsonb language plpgsql security definer set search_path=public,extensions
as $$
declare v_pair uuid; v_code text; v_hash text; v_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(trim(p_display_name)) not between 1 and 24 then raise exception 'Name must be 1–24 characters'; end if;
  select pair_id into v_pair from public.pair_members where user_id=auth.uid();
  if v_pair is null then
    v_pair := gen_random_uuid();
    insert into public.pairs(id) values(v_pair);
    insert into public.pair_members(pair_id,user_id,display_name) values(v_pair,auth.uid(),trim(p_display_name));
  else
    select count(*) into v_count from public.pair_members where pair_id=v_pair;
    if v_count>=2 then raise exception 'This account is already paired'; end if;
    update public.pair_members set display_name=trim(p_display_name) where pair_id=v_pair and user_id=auth.uid();
  end if;
  v_code := upper(encode(gen_random_bytes(10),'hex'));
  v_hash := encode(digest(v_code,'sha256'),'hex');
  insert into public.pair_invites(pair_id,code_hash,created_by) values(v_pair,v_hash,auth.uid());
  return jsonb_build_object('pair_id',v_pair,'invite_code',v_code,'expires_at',now()+interval '24 hours');
end; $$;

revoke all on function public.create_pair_invite(text) from public;
grant execute on function public.create_pair_invite(text) to authenticated;
