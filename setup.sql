-- =====================================================================
--  Adamco Fighters — database setup for Supabase
--  Run once: Supabase → SQL Editor → New query → paste all → Run
-- =====================================================================

-- 1) Team profiles (one per login) -------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name  text,
  role  text,   -- comma list: Admin | View all | Talent Acquisition, Personnel, Payroll, OD, Org Chart, Performance, L&D
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
-- older installs had a fixed list of single roles: allow access lists
alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'Admin' where role = 'Head of HR';

-- The Head of HR (first admin). Change the email if needed.
create or replace function public.admin_emails() returns text[] language sql immutable as
$$ select array['hesham.ibrahim@adamcopharm.com'] $$;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,name,role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          case when lower(new.email) = any(public.admin_emails()) then 'Admin' else null end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_member() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.profiles where id = auth.uid() and coalesce(trim(role),'') <> '') $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path=public as
$$ select role from public.profiles where id = auth.uid() $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.profiles where id = auth.uid() and (role ~ '(^|,\s*)(Admin|Head of HR)\s*(,|$)' or lower(email) = any(public.admin_emails()))) $$;
-- "View all" alone = read everything, change nothing
create or replace function public.can_write() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.profiles where id = auth.uid() and coalesce(trim(role),'') not in ('','View all')) $$;

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles insert" on public.profiles;
drop policy if exists "profiles self"   on public.profiles;
drop policy if exists "profiles admin"  on public.profiles;
create policy "profiles read"   on public.profiles for select to authenticated using (true);
create policy "profiles insert" on public.profiles for insert to authenticated with check (id = auth.uid() and (role is null or lower(email) = any(public.admin_emails())));
create policy "profiles self"   on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role is not distinct from public.my_role());
create policy "profiles admin"  on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 2) All HR records (employees, candidates, jobs, org chart, appraisals …) ---
create table if not exists public.docs (
  col text not null,
  id  text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now(),
  updated_by uuid,
  primary key (col, id)
);
alter table public.docs replica identity full;
alter table public.docs enable row level security;
drop policy if exists "docs team" on public.docs;
drop policy if exists "docs read" on public.docs;
drop policy if exists "docs write" on public.docs;
create policy "docs read" on public.docs for select to authenticated
  using (public.is_member() and (col not like 'data/users/%' or col = 'data/users/' || auth.uid()::text));
create policy "docs team" on public.docs for all to authenticated
  using ((public.can_write() and col not like 'data/users/%') or col = 'data/users/' || auth.uid()::text)
  with check ((public.can_write() and col not like 'data/users/%') or (public.is_member() and col = 'data/users/' || auth.uid()::text));

-- 3) Filled forms (public links can only ADD, never read) ----------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  form text not null check (form in ('application','hiring-request','candidate-eval','final-eval','exit-interview','survey','ess')),
  lang text, ref text, "refKind" text, job text,
  data jsonb not null default '{}'::jsonb,
  files jsonb not null default '[]'::jsonb,
  status text not null default 'new',
  "candidateId" text, by uuid
);
alter table public.submissions replica identity full;
alter table public.submissions enable row level security;
drop policy if exists "subs public add" on public.submissions;
drop policy if exists "subs team"       on public.submissions;
create policy "subs public add" on public.submissions for insert to anon, authenticated with check (status = 'new' and pg_column_size(data) < 200000);
drop policy if exists "subs read" on public.submissions;
create policy "subs read"       on public.submissions for select to authenticated using (public.is_member());
create policy "subs team"       on public.submissions for all to authenticated using (public.can_write()) with check (public.can_write());

-- 4) File storage --------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('files','files',false, 52428800) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads','uploads',false, 5242880, array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists "files team"       on storage.objects;
drop policy if exists "uploads public"   on storage.objects;
drop policy if exists "uploads team"     on storage.objects;
drop policy if exists "uploads team del" on storage.objects;
drop policy if exists "files read" on storage.objects;
create policy "files read"     on storage.objects for select to authenticated using (bucket_id = 'files' and public.is_member());
create policy "files team"     on storage.objects for all to authenticated using (bucket_id = 'files' and public.can_write()) with check (bucket_id = 'files' and public.can_write());
create policy "uploads public" on storage.objects for insert to anon, authenticated with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = 'cv');
create policy "uploads team"   on storage.objects for select to authenticated using (bucket_id = 'uploads' and public.is_member());
create policy "uploads team del" on storage.objects for delete to authenticated using (bucket_id = 'uploads' and public.can_write());

-- 5) Live updates ----------------------------------------------------------
do $$ begin
  begin alter publication supabase_realtime add table public.docs; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.submissions; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.profiles; exception when duplicate_object then null; end;
end $$;

-- 6) Table access for the app (new Supabase projects don't grant this automatically)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.docs, public.submissions to authenticated;
grant insert on public.submissions to anon;
grant execute on all functions in schema public to anon, authenticated;

-- Dec 2026: surveys and employee self-service requests
alter table public.submissions drop constraint if exists submissions_form_check;
alter table public.submissions add constraint submissions_form_check check (form in ('application','hiring-request','candidate-eval','final-eval','exit-interview','survey','ess'));

-- Dec 2026: short survey links — anyone with the link can read the published survey questions only
drop policy if exists "public surveys read" on public.docs;
create policy "public surveys read" on public.docs for select to anon using (col = 'pubsurveys');
grant select on public.docs to anon;

-- ===== Dec 2026: employee self-service app · attendance with fingerprint · private employee data =====
create extension if not exists pgcrypto with schema extensions;

-- 1) private employee data (national ID, address, family…) — only Admin, Personnel and Payroll
create or replace function public.can_private() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.profiles where id = auth.uid() and (role ~ '(^|,\s*)(Admin|Head of HR|Personnel|Payroll)\s*(,|$)' or lower(email) = any(public.admin_emails()))) $$;
drop policy if exists "docs read" on public.docs;
drop policy if exists "docs team" on public.docs;
create policy "docs read" on public.docs for select to authenticated
  using (public.is_member() and (col not like 'data/users/%' or col = 'data/users/' || auth.uid()::text) and (col <> 'emppriv' or public.can_private()));
create policy "docs team" on public.docs for all to authenticated
  using (((public.can_write() and col not like 'data/users/%') or col = 'data/users/' || auth.uid()::text) and (col <> 'emppriv' or public.can_private()))
  with check (((public.can_write() and col not like 'data/users/%') or (public.is_member() and col = 'data/users/' || auth.uid()::text)) and (col <> 'emppriv' or public.can_private()));

-- 2) employee accounts (username = employee code)
create table if not exists public.staff (
  code text primary key,
  uid uuid unique,
  emp_id text,
  name text,
  branch text,
  must_change boolean not null default true,
  active boolean not null default true,
  device text,
  created_at timestamptz default now(),
  last_login timestamptz
);
alter table public.staff enable row level security;
drop policy if exists "staff own" on public.staff;
drop policy if exists "staff hr" on public.staff;
create policy "staff own" on public.staff for select to authenticated using (uid = auth.uid());
create policy "staff hr"  on public.staff for select to authenticated using (public.is_member());
grant select on public.staff to authenticated;

-- employee accounts never get a place in the HR team list
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if lower(new.email) like '%@staff.adamco' then return new; end if;
  insert into public.profiles(id,email,name,role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          case when lower(new.email) = any(public.admin_emails()) then 'Admin' else null end)
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.staff_email(p_code text) returns text language sql immutable as
$$ select lower(regexp_replace(p_code,'[^A-Za-z0-9]','','g')) || '@staff.adamco' $$;

-- HR (Admin / Personnel / Payroll) creates an account for every active employee that has none
create or replace function public.create_staff_accounts(p_password text) returns integer language plpgsql security definer set search_path=public, extensions as $$
declare r record; v_uid uuid; v_email text; n integer := 0;
begin
  if not public.can_private() then raise exception 'Only Admin, Personnel or Payroll can create employee accounts'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'The password must be at least 6 characters'; end if;
  for r in select id, data from public.docs where col = 'employees' and coalesce(data->>'status','Active') <> 'Resigned' and coalesce(trim(data->>'code'),'') <> '' loop
    if exists(select 1 from public.staff where code = trim(r.data->>'code')) then continue; end if;
    v_email := public.staff_email(trim(r.data->>'code'));
    select id into v_uid from auth.users where lower(email) = v_email;
    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,email_change,email_change_token_new,recovery_token)
      values('00000000-0000-0000-0000-000000000000',v_uid,'authenticated','authenticated',v_email,crypt(p_password,gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('name',r.data->>'name','staff',true),now(),now(),'','','','');
      insert into auth.identities(id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
      values(gen_random_uuid(),v_uid,v_uid::text,jsonb_build_object('sub',v_uid::text,'email',v_email,'email_verified',true),'email',now(),now(),now());
    else
      update auth.users set encrypted_password = crypt(p_password,gen_salt('bf')) where id = v_uid;
    end if;
    insert into public.staff(code,uid,emp_id,name,branch,must_change) values (trim(r.data->>'code'),v_uid,r.id,r.data->>'name',r.data->>'branch',true)
      on conflict (code) do update set uid = excluded.uid, emp_id = excluded.emp_id, name = excluded.name, branch = excluded.branch;
    n := n + 1;
  end loop;
  return n;
end $$;

-- HR resets one employee: new password (changed again at first login) and/or a new phone
create or replace function public.reset_staff(p_code text, p_password text, p_device boolean) returns void language plpgsql security definer set search_path=public, extensions as $$
declare v_uid uuid;
begin
  if not public.can_private() then raise exception 'Only Admin, Personnel or Payroll can reset employee accounts'; end if;
  select uid into v_uid from public.staff where code = p_code;
  if v_uid is null then raise exception 'No account for %', p_code; end if;
  if coalesce(p_password,'') <> '' then
    if length(p_password) < 6 then raise exception 'The password must be at least 6 characters'; end if;
    update auth.users set encrypted_password = crypt(p_password,gen_salt('bf')) where id = v_uid;
    update public.staff set must_change = true where code = p_code;
  end if;
  if p_device then update public.staff set device = null where code = p_code; end if;
end $$;

-- what the employee app may read: the employee's own record only
create or replace function public.staff_me() returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.staff; out jsonb;
begin
  select * into s from public.staff where uid = auth.uid() and active;
  if s.code is null then return null; end if;
  update public.staff set last_login = now() where code = s.code;
  select jsonb_build_object(
    'code', s.code, 'name', s.name, 'must_change', s.must_change, 'device', s.device,
    'emp',   (select data from public.docs where col = 'employees' and id = s.emp_id),
    'priv',  (select data from public.docs where col = 'emppriv'   and id = s.emp_id),
    'leave', (select data->'emps'->s.code from public.docs where col = 'leaves' and id = '2026'),
    'codes', (select data->'codes' from public.docs where col = 'leaves' and id = '2026'),
    'work',  (select data->'attendance' from public.docs where col = 'settings' and id = 'main')
  ) into out;
  return out;
end $$;
create or replace function public.staff_password_changed() returns void language sql security definer set search_path=public as
$$ update public.staff set must_change = false where uid = auth.uid() $$;
-- the phone is registered once; another phone needs HR to reset it
create or replace function public.staff_set_device(p_device text) returns boolean language plpgsql security definer set search_path=public as $$
declare d text;
begin
  select device into d from public.staff where uid = auth.uid();
  if d is null then update public.staff set device = p_device where uid = auth.uid(); return true; end if;
  return d = p_device;
end $$;

-- 3) attendance: the server sets the time — the phone cannot change it
create table if not exists public.attendance (
  id bigserial primary key,
  code text not null,
  uid uuid default auth.uid(),
  kind text not null check (kind in ('in','out')),
  at timestamptz not null default now(),
  lat double precision, lng double precision, acc double precision,
  verified boolean not null default false,
  device text, note text, ua text, by_hr boolean not null default false
);
create index if not exists attendance_code_at on public.attendance(code, at);
create or replace function public.attendance_stamp() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if public.can_private() then
    new.by_hr := true; new.at := coalesce(new.at, now()); return new;
  end if;
  new.at := now(); new.uid := auth.uid(); new.by_hr := false;
  select code into new.code from public.staff where uid = auth.uid() and active;
  if new.code is null then raise exception 'No employee account'; end if;
  new.verified := coalesce(new.verified,false) and exists(select 1 from public.staff where uid = auth.uid() and device = new.device);
  return new;
end $$;
drop trigger if exists attendance_stamp on public.attendance;
create trigger attendance_stamp before insert on public.attendance for each row execute function public.attendance_stamp();
alter table public.attendance enable row level security;
drop policy if exists "att own read" on public.attendance;
drop policy if exists "att own add" on public.attendance;
drop policy if exists "att hr read" on public.attendance;
drop policy if exists "att hr edit" on public.attendance;
create policy "att own read" on public.attendance for select to authenticated using (uid = auth.uid());
create policy "att own add"  on public.attendance for insert to authenticated with check (exists(select 1 from public.staff where uid = auth.uid() and active) or public.can_private());
create policy "att hr read"  on public.attendance for select to authenticated using (public.is_member());
create policy "att hr edit"  on public.attendance for all to authenticated using (public.can_private()) with check (public.can_private());
grant select, insert, update, delete on public.attendance to authenticated;
grant usage, select on sequence public.attendance_id_seq to authenticated;
grant execute on function public.create_staff_accounts(text), public.reset_staff(text,text,boolean), public.staff_me(), public.staff_password_changed(), public.staff_set_device(text) to authenticated;
do $$ begin alter publication supabase_realtime add table public.attendance; exception when others then null; end $$;
