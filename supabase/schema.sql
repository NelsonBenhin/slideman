-- SlideMan database, storage and access rules (already applied to the live project).
-- Site owners who are not UG students go in private.admins.
create schema if not exists private;
create table private.admins (email text primary key);
insert into private.admins values ('your-email@example.com');

create function private.allowed_email(e text) returns boolean language sql stable security definer set search_path='' as $$
  select lower(e) like '%@st.ug.edu.gh' or exists(select 1 from private.admins a where a.email = lower(e)) $$;

create function private.is_member() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users u where u.id = (select auth.uid()) and u.email_confirmed_at is not null and private.allowed_email(u.email)) $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80),
  created_at timestamptz not null default now());

create function private.check_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.email is null or not private.allowed_email(new.email) then
    raise exception 'Only University of Ghana student emails can join';
  end if;
  return new;
end $$;
create trigger ug_only before insert or update of email on auth.users for each row execute function private.check_new_user();

create function private.make_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id, full_name) values (new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''), split_part(new.email,'@',1)), 80));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.make_profile();

create table public.courses (
  code text primary key check (code ~ '^[A-Z]{3,5} [0-9]{3}$'),
  name text not null check (char_length(name) between 1 and 80),
  level int check (level in (100,200,300,400,500,600)));
insert into public.courses values
 ('DCIT 204','Data Structures',200),('MATH 102','Calculus II',100),('PHY 105','Mechanics',100),
 ('ENG 111','Communication in English',100),('BIO 101','Cell Biology',100),('ACC 101','Financial Accounting',100),
 ('CHEM 101','General Chemistry',100),('ECON 101','Principles of Economics',100),('DCIT 205','Digital Logic',200);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  course_code text not null references public.courses,
  title text not null check (char_length(title) between 3 and 140),
  type text not null check (type in ('Slides','Past questions','Notes','Diagrams')),
  level int check (level in (100,200,300,400,500,600)),
  description text not null default '' check (char_length(description) <= 1000),
  file_path text not null unique,
  file_ext text not null check (file_ext in ('PDF','DOCX','PPTX','PNG','XLSX')),
  file_size bigint not null check (file_size > 0 and file_size <= 52428800),
  page_count int check (page_count > 0),
  preview_count int not null default 0 check (preview_count between 0 and 4),
  downloads int not null default 0,
  saves int not null default 0,
  created_at timestamptz not null default now(),
  check (split_part(file_path,'/',1) = owner::text));
create index on public.materials (course_code);
create index on public.materials (owner);
create index on public.materials (created_at desc);

create table public.saves (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  material_id uuid not null references public.materials on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, material_id));
create index on public.saves (material_id);

create table public.download_log (
  user_id uuid not null references public.profiles on delete cascade,
  material_id uuid not null references public.materials on delete cascade,
  primary key (user_id, material_id));
create index on public.download_log (material_id);

create table public.reports (
  id bigint generated always as identity primary key,
  material_id uuid not null references public.materials on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now(),
  unique (material_id, reporter));
create index on public.reports (reporter);

create function private.count_saves() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then update public.materials set saves = saves+1 where id=new.material_id;
  else update public.materials set saves = saves-1 where id=old.material_id; end if;
  return null;
end $$;
create trigger saves_count after insert or delete on public.saves for each row execute function private.count_saves();

create function public.record_download(mid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_member() then raise exception 'Members only'; end if;
  insert into public.download_log values ((select auth.uid()), mid) on conflict do nothing;
  if found then update public.materials set downloads = downloads+1 where id=mid; end if;
end $$;
revoke execute on function public.record_download(uuid) from public, anon;
grant execute on function public.record_download(uuid) to authenticated;

grant usage on schema private to authenticated, anon;
revoke execute on all functions in schema private from public;
grant execute on function private.is_member() to authenticated, anon;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.materials enable row level security;
alter table public.saves enable row level security;
alter table public.download_log enable row level security;
alter table public.reports enable row level security;

revoke all on public.profiles, public.courses, public.materials, public.saves, public.download_log, public.reports from anon, authenticated;
grant select on public.profiles, public.courses, public.materials to anon, authenticated;
grant insert (code, name, level) on public.courses to authenticated;
grant insert (course_code,title,type,level,description,file_path,file_ext,file_size,page_count,preview_count) on public.materials to authenticated;
grant update (course_code,title,type,level,description) on public.materials to authenticated;
grant delete on public.materials to authenticated;
grant select, delete on public.saves to authenticated;
grant insert (material_id) on public.saves to authenticated;
grant insert (material_id, reason) on public.reports to authenticated;

create policy read_profiles on public.profiles for select using (true);
create policy read_courses on public.courses for select using (true);
create policy add_course on public.courses for insert to authenticated with check ((select private.is_member()));
create policy read_materials on public.materials for select using (true);
create policy add_material on public.materials for insert to authenticated with check (owner=(select auth.uid()) and (select private.is_member()));
create policy edit_material on public.materials for update to authenticated using (owner=(select auth.uid()) and (select private.is_member())) with check (owner=(select auth.uid()));
create policy delete_material on public.materials for delete to authenticated using (owner=(select auth.uid()));
create policy own_saves_read on public.saves for select to authenticated using (user_id=(select auth.uid()));
create policy own_saves_add on public.saves for insert to authenticated with check (user_id=(select auth.uid()) and (select private.is_member()));
create policy own_saves_del on public.saves for delete to authenticated using (user_id=(select auth.uid()));
create policy add_report on public.reports for insert to authenticated with check (reporter=(select auth.uid()) and (select private.is_member()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values
 ('materials','materials',false,52428800,array['application/pdf','image/png','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),
 ('previews','previews',false,524288,array['image/jpeg']);
create policy member_read on storage.objects for select to authenticated using (bucket_id in ('materials','previews') and (select private.is_member()));
create policy member_upload on storage.objects for insert to authenticated with check (bucket_id in ('materials','previews') and (storage.foldername(name))[1]=(select auth.uid())::text and (select private.is_member()));
create policy owner_delete on storage.objects for delete to authenticated using (bucket_id in ('materials','previews') and (storage.foldername(name))[1]=(select auth.uid())::text);
