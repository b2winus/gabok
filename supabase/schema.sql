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

-- v0.4: 가족모임 · 가족 공지 (그 가족만 봄, 리더·임원·관리자가 씀)
create table if not exists public.family_posts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null check (kind in ('meeting', 'notice')),
  title text not null default '',
  body text not null default '',
  passage text not null default '',
  meet_date date,
  place text not null default '',
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists family_posts_family_idx on public.family_posts (family_id, kind, created_at desc);
-- 서버가 등급·가족을 확인한 뒤 service role 로만 읽고 씀
alter table public.family_posts enable row level security;

-- v0.4: 등급에 교역자(pastor)·부장(director) 추가 (임원과 같은 급)
alter table public.profiles drop constraint if exists profiles_grade_check;
alter table public.profiles add constraint profiles_grade_check
  check (grade in ('admin', 'pastor', 'director', 'officer', 'leader', 'youth', 'newcomer'));

-- v0.4: 가족 그룹 채팅 (가족원 · 그 가족 리더 · 관리자만)
create table if not exists public.family_messages (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists family_messages_family_idx on public.family_messages (family_id, created_at desc);
alter table public.family_messages enable row level security;

create or replace function public.in_family_chat(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.approved or p.role = 'admin')
      and (p.family_id = fid or p.role = 'admin' or p.grade = 'admin'
           or exists (select 1 from public.families f where f.id = fid and f.leader_id = p.id))
  );
$$;

-- 실시간 수신을 위해 읽기만 허용 (쓰기는 서버가 확인 후 service role 로)
drop policy if exists "family_messages: chat members read" on public.family_messages;
create policy "family_messages: chat members read" on public.family_messages
  for select to authenticated using (public.in_family_chat(family_id));
grant select on public.family_messages to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.family_messages;
exception when duplicate_object then null; end $$;

-- v0.4: 기도제목 (공개 범위: person 한 사람 / family 우리 가족 / all 가복청년 전체)
create table if not exists public.prayers (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('person', 'family', 'all')),
  family_id uuid references public.families(id) on delete cascade,
  recipient_id uuid references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists prayers_created_idx on public.prayers (created_at desc);
alter table public.prayers enable row level security;

-- v0.6: 캘린더에서 바로 올리는 일정 (임원급 이상 작성, 서버가 확인한 뒤 service role 로만 읽고 씀)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'youth' check (category in ('youth', 'church', 'migrant', 'goel')),
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '',
  start_date date not null,
  end_date date,
  time text not null default '',
  place text not null default '',
  address text not null default '',
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists events_start_idx on public.events (start_date);
alter table public.events enable row level security;

-- v0.7: 소식 페이지에서 바로 쓰는 공지도 같은 events 표에 (날짜가 있으면 캘린더에도 나옴)
alter table public.events alter column start_date drop not null;
alter table public.events add column if not exists summary text not null default '';
alter table public.events add column if not exists contact text not null default '';
alter table public.events add column if not exists tags text[] not null default '{}';
create index if not exists events_created_idx on public.events (created_at desc);

-- v0.8: 성도 등급 (청년과 같은 급) · 나눔터 (성도 소그룹, 가족과 같은 표에서 kind 로 구분)
alter table public.profiles drop constraint if exists profiles_grade_check;
alter table public.profiles add constraint profiles_grade_check
  check (grade in ('admin', 'pastor', 'director', 'officer', 'leader', 'youth', 'member', 'newcomer'));
alter table public.families add column if not exists kind text not null default 'family';
alter table public.families drop constraint if exists families_kind_check;
alter table public.families add constraint families_kind_check check (kind in ('family', 'nanum'));

-- v0.9: 캘린더 생일·행사·공지에 회원 댓글 (target = 캘린더 일정 key, 예: "birthday|<id>|2026", "event|<id>")
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  target text not null check (char_length(target) between 1 and 300),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists comments_target_idx on public.comments (target, created_at);
alter table public.comments enable row level security;

-- v0.10: 공지·소식 사진 첨부 (비공개 버킷: 앱의 /api/img 가 회원 확인 후 서명 주소로 보여줌.
-- 올리기는 서버가 발급한 1회용 주소로만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
alter table public.events add column if not exists images text[] not null default '{}';
update storage.buckets set public = false where id = 'post-images';

-- v0.11: 배움터 (성경 개관·배경·신앙 기초 등 교육 글. 임원 이상이 쓰고 회원이 읽고 댓글)
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'bible' check (category in ('bible', 'background', 'faith', 'video', 'etc')),
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '',
  body text not null default '',
  refs text not null default '',
  images text[] not null default '{}',
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists lessons_created_idx on public.lessons (category, created_at desc);
alter table public.lessons enable row level security;

-- v0.12: 배움터 PDF 첨부 (만화·자료). 비공개 버킷 lesson-files, 50MB까지.
-- 보기는 앱의 /api/file 이 회원 확인 후 서명 주소로 넘겨줌
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-files', 'lesson-files', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;
alter table public.lessons add column if not exists files jsonb not null default '[]'::jsonb;

-- v0.13: 광장 (회원 누구나 글 500자, 댓글·답글 스레드). 맨 위 글은 root_id 없음
create table if not exists public.square_posts (
  id uuid primary key default gen_random_uuid(),
  root_id uuid references public.square_posts(id) on delete cascade,
  parent_id uuid references public.square_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  deleted boolean not null default false,
  reply_count int not null default 0,
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists square_root_idx on public.square_posts (root_id, created_at);
create index if not exists square_last_idx on public.square_posts (last_at desc) where root_id is null;
alter table public.square_posts enable row level security;

-- v0.14: 회원에게 공지·주보 보내기 (받은 소식함)
create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  body text not null default '' check (char_length(body) <= 2000),
  path text not null check (char_length(path) between 1 and 300),
  note text not null default '' check (char_length(note) <= 200),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists shares_to_idx on public.shares (to_id, created_at desc);
create index if not exists shares_from_idx on public.shares (from_id, created_at desc);
alter table public.shares enable row level security;

-- v0.15: 푸시 알림 (받은 소식·광장 답글·새 소식/주보). VAPID 키는 서버가 처음 쓸 때 만들어 app_config에 보관
create table if not exists public.app_config (
  key text primary key,
  value jsonb not null
);
alter table public.app_config enable row level security;
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
alter table public.profiles add column if not exists notify jsonb not null default '{"inbox": true, "replies": true, "news": true}'::jsonb;

-- v0.16: 1:1 메시지. 받은 소식함(shares)을 대화로 씀: path 가 빈 줄이면 그냥 메시지, 있으면 공유한 공지
alter table public.shares alter column path set default '';
alter table public.shares drop constraint if exists shares_path_check;
alter table public.shares add constraint shares_path_check check (char_length(path) <= 300);
create index if not exists shares_pair_idx on public.shares (least(from_id, to_id), greatest(from_id, to_id), created_at desc);

-- v0.17: 공감 이모지 (카톡처럼 메시지·댓글·공지에 ❤️👍 달기). target 예: dm|<id>, comment|<id>, square|<id>, fchat|<id>, week|<주보id>|<번호>, event|<id>
create table if not exists public.reactions (
  target text not null check (char_length(target) between 1 and 200),
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (target, user_id, emoji)
);
alter table public.reactions enable row level security;

-- v0.18: 주중 특별예배 (성탄절·송구영신·고난주간 등 주일이 아닌 날). service_type 에 special 추가,
-- 특별예배 시각은 service_time (HH:MM, 주일예배·전체모임은 빈 문자열). 기존 주보 내용은 바뀌지 않음
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.weeks'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%service_type%'
  loop
    execute format('alter table public.weeks drop constraint %I', c);
  end loop;
end $$;
alter table public.weeks add constraint weeks_service_type_check check (service_type in ('sunday', 'gathering', 'special'));
alter table public.weeks add column if not exists service_time text not null default '';
