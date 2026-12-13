-- 가복청년 웹앱 스키마. Supabase > SQL Editor 에 통째로 붙여넣고 Run.

-- 회원 정보
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text not null default '',
  role text not null default 'member' check (role in ('member', 'admin')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 가입하면 profiles 행 자동 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and (approved or role = 'admin'));
$$;

-- 주차별 예배·광고
create table if not exists public.weeks (
  id uuid primary key default gen_random_uuid(),
  service_date date,
  title text not null default '',
  sermon jsonb not null default '{}'::jsonb,
  worship_order jsonb not null default '[]'::jsonb,
  announcements jsonb not null default '[]'::jsonb,
  prayer_requests jsonb not null default '[]'::jsonb,
  notes text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  source_path text,
  source_name text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists weeks_status_date on public.weeks (status, service_date desc);

alter table public.profiles enable row level security;
alter table public.weeks enable row level security;

drop policy if exists "profiles: self or admin read" on public.profiles;
create policy "profiles: self or admin read" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "weeks: members read published" on public.weeks;
create policy "weeks: members read published" on public.weeks
  for select using ((status = 'published' and public.is_approved()) or public.is_admin());

drop policy if exists "weeks: admin write" on public.weeks;
create policy "weeks: admin write" on public.weeks
  for all using (public.is_admin()) with check (public.is_admin());

-- 업로드한 주보 원본 보관 (비공개). 업로드·읽기는 서버가 service role 로 처리.
insert into storage.buckets (id, name, public)
values ('bulletins', 'bulletins', false)
on conflict (id) do nothing;
