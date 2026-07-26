-- =====================================================================
-- VICTORY PORTAL — Database Schema (PostgreSQL / Supabase or Firebase port)
-- =====================================================================
-- The frontend currently uses src/lib/store.ts (localStorage placeholder).
-- Swap that for live queries when the backend is wired in.
--
-- Conventions:
--   * uuid PKs with gen_random_uuid()
--   * Roles in a separate user_roles table (NOT on profiles)
--   * RLS on every table; SECURITY DEFINER has_role() avoids recursion
-- =====================================================================

-- 1. ROLES ------------------------------------------------------------
create type public.app_role as enum ('super_admin', 'division_admin', 'teacher', 'parent');

create table public.user_roles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  role        app_role not null,
  division    text,                 -- nullable; only set for division_admin
  created_at  timestamptz default now(),
  unique (user_id, role, division)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- 2. PROFILES ---------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null,
  avatar_url   text,
  bio          text,
  created_at   timestamptz default now()
);
alter table public.profiles enable row level security;

-- 3. AWARD CATEGORIES ------------------------------------------------
-- Categories group awards. Includes a Miscellaneous bucket for one-offs.
create table public.award_categories (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,  -- Arts | Sports | Science | Miscellaneous | ...
  description  text,
  color        text,                  -- hex accent (#c9a84c)
  created_at   timestamptz default now()
);
alter table public.award_categories enable row level security;

-- 4. AWARDS ----------------------------------------------------------
-- Each award belongs to a category and represents one recipient win.
create table public.awards (
  id              uuid primary key default gen_random_uuid(),
  category_id     uuid references public.award_categories(id) on delete set null,
  title           text not null,        -- e.g. "Annual Art Competition"
  prize           text not null,        -- "1st Prize" | "Gold Medal" | "Special Mention"...
  recipient_name  text not null,
  division        text not null,        -- Pre-KG | Jr KG | Sr KG | Class I..XII
  award_date      date not null,
  citation        text,
  photo_url       text,                 -- storage path / public URL
  published       boolean default true,
  created_by      uuid references auth.users(id),
  created_at      timestamptz default now()
);
alter table public.awards enable row level security;
create index on public.awards (division);
create index on public.awards (category_id);

-- 5. STAR OF THE MONTH -----------------------------------------------
create table public.stars_of_month (
  id            uuid primary key default gen_random_uuid(),
  division      text not null,
  month         date not null,        -- first of the month
  student_name  text not null,
  citation      text,
  photo_url     text,
  created_at    timestamptz default now(),
  unique (division, month)
);
alter table public.stars_of_month enable row level security;

-- 6. RESEARCH PAPERS -------------------------------------------------
create type public.paper_status as enum ('pending', 'approved', 'rejected');

create table public.research_papers (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid references auth.users(id) on delete set null,
  author_name   text not null,        -- denormalised for fast listing
  title         text not null,
  abstract      text,
  subject       text,                 -- Mathematics | Science | Humanities | ...
  file_url      text,                 -- storage path to PDF
  cover_url     text,                 -- optional cover image
  status        paper_status not null default 'pending',
  reviewer_note text,
  paper_date    date,
  published_at  timestamptz,
  created_at    timestamptz default now()
);
alter table public.research_papers enable row level security;
create index on public.research_papers (subject);
create index on public.research_papers (status);

-- 7. ANNOUNCEMENTS ---------------------------------------------------
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text,
  pinned      boolean default false,
  created_at  timestamptz default now()
);
alter table public.announcements enable row level security;

-- 8. RLS POLICIES (sketch) -------------------------------------------
-- Public read for published content
create policy "public read categories"  on public.award_categories  for select using (true);
create policy "public read awards"      on public.awards            for select using (published);
create policy "public read stars"       on public.stars_of_month    for select using (true);
create policy "public read approved papers" on public.research_papers
  for select using (status = 'approved');
create policy "public read announcements" on public.announcements   for select using (true);

-- Admin writes
create policy "admins manage categories" on public.award_categories
  for all using (public.has_role(auth.uid(), 'super_admin'));
create policy "admins manage awards" on public.awards
  for all using (public.has_role(auth.uid(), 'super_admin') or public.has_role(auth.uid(), 'division_admin'));
create policy "admins manage stars" on public.stars_of_month
  for all using (public.has_role(auth.uid(), 'super_admin') or public.has_role(auth.uid(), 'division_admin'));

-- Teachers can submit, admins can review
create policy "teachers submit papers" on public.research_papers
  for insert with check (public.has_role(auth.uid(), 'teacher') and author_id = auth.uid());
create policy "authors view own papers" on public.research_papers
  for select using (author_id = auth.uid());
create policy "admins review papers" on public.research_papers
  for update using (public.has_role(auth.uid(), 'super_admin'));

-- Storage buckets to create:
--   * award-photos     (public read)
--   * star-photos      (public read)
--   * research-papers  (authenticated read)
--   * paper-covers     (public read)