-- 가복청년 웹앱 스키마. Supabase > SQL Editor 에 통째로 붙여넣고 Run.

-- 회원 정보
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text not null default '',
  nickname text not null default '',
  phone text not null default '',
  birthdate date,
  gender text check (gender in ('male', 'female')),
  baptism text check (baptism in ('baptized', 'confirmed', 'infant', 'catechumen', 'none')),
  role text not null default 'member' check (role in ('member', 'admin')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 예전 버전에서 올린 경우를 위한 열 추가
alter table public.profiles add column if not exists nickname text not null default '';
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists birthdate date;
alter table public.profiles add column if not exists gender text check (gender in ('male', 'female'));
alter table public.profiles add column if not exists baptism text
  check (baptism in ('baptized', 'confirmed', 'infant', 'catechumen', 'none'));

-- 가입하면 profiles 행 자동 생성 (가입 화면에서 받은 정보 포함)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, nickname, phone, birthdate, gender, baptism)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'nickname', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    nullif(new.raw_user_meta_data->>'birthdate', '')::date,
    nullif(new.raw_user_meta_data->>'gender', ''),
    nullif(new.raw_user_meta_data->>'baptism', '')
  )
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

-- API 권한 (RLS 정책이 실제 접근을 제한함)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.weeks to authenticated;
grant execute on function public.is_admin(), public.is_approved() to authenticated;

-- ── v0.2: 회원 등급 · 가족 · 임원 공지 ─────────────────────────
-- 등급: admin 관리자 > officer 임원 > leader 리더 > youth 청년 > newcomer 새가족
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  leader_id uuid references public.profiles(id) on delete set null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists grade text not null default 'newcomer'
  check (grade in ('admin', 'officer', 'leader', 'youth', 'newcomer'));
alter table public.profiles add column if not exists family_id uuid references public.families(id) on delete set null;
update public.profiles set grade = 'admin' where role = 'admin' and grade <> 'admin';

create table if not exists public.officer_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  author_id uuid references public.profiles(id) on delete set null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- 가족·임원 공지·연락처는 서버가 등급을 확인한 뒤 service role 로만 읽고 씀
alter table public.families enable row level security;
alter table public.officer_notices enable row level security;

-- ── v0.3: 예배 종류 · 청년찬양예배 ──────────────────────────────
-- sunday = 11시 주일예배(본예배), gathering = 1시 20분 가복청년 전체모임
alter table public.weeks add column if not exists service_type text not null default 'sunday'
  check (service_type in ('sunday', 'gathering'));
-- 주일예배 주보에 함께 실린 청년찬양예배(홀수달 넷째 주 1시 20분) 내용
alter table public.weeks add column if not exists praise jsonb;

-- v0.4: 오후예배 종류(praise.kind) + 봉사자 명단 (기존 설치에서는 이 부분만 실행)
alter table public.weeks add column if not exists duties jsonb not null default '[]'::jsonb;
