-- =====================================================================
-- VICTORY PORTAL - Award Names Migration & Clean Slate
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Wipe existing awards to start fresh
truncate table public.awards cascade;

-- 2. Drop the redundant 'title' column from awards (Award Name replaces it)
alter table public.awards drop column title;

-- 3. Rename 'award_categories' table to 'award_names'
alter table public.award_categories rename to award_names;

-- 4. Rename 'category_id' to 'award_name_id' inside the awards table
alter table public.awards rename column category_id to award_name_id;

-- 5. Drop old policies and recreate them with the new table name
drop policy if exists "public read categories" on public.award_names;
drop policy if exists "admins manage categories" on public.award_names;

create policy "public read award_names" on public.award_names for select using (true);
create policy "admins manage award_names" on public.award_names for all using (true);

-- 6. Insert some sample Award Names
insert into public.award_names (name, description, color) values 
('Arts Fest 2026', 'Annual school arts and cultural competition', '#f59e0b'),
('Sports Day 2026', 'Athletics and sports championships', '#3b82f6'),
('Science Fair 2026', 'Innovative science projects', '#10b981');

-- 7. Insert some sample Students
insert into public.students (name, division, section) values
('Mohamed', 'Class XII', 'A'),
('Aisha', 'Class X', 'C'),
('Rahul', 'Class VIII', 'B');

-- 8. Let's create an award linking them!
-- Since IDs are UUIDs, we will do a dynamic insert for testing:
insert into public.awards (award_name_id, prize, recipient_name, division, section, student_id, award_date, citation, photo_url)
select 
  (select id from public.award_names where name = 'Arts Fest 2026' limit 1),
  '1st Prize',
  'Mohamed',
  'Class XII',
  'A',
  (select id from public.students where name = 'Mohamed' limit 1),
  '2026-06-14',
  'For outstanding performance in oil painting.',
  'https://firebasestorage.googleapis.com/v0/b/cda-scholarship.appspot.com/o/demo%2Fsample-student-1.webp?alt=media'
;
