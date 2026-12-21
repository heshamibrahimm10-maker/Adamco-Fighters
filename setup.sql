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
