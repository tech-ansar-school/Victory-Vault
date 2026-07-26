-- =====================================================================
-- VICTORY PORTAL - Students Table Migration
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Create the `students` table
create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  division text not null,      -- e.g., 'Class XII'
  section text,                -- e.g., 'A', 'B', 'C'
  created_at timestamptz default now()
);

-- Enable RLS for students
alter table public.students enable row level security;

-- RLS Policies for Students
-- Public can read students
create policy "public read students" on public.students 
  for select using (true);

-- Admins can manage students
create policy "admins manage students" on public.students 
  for all using (
    public.has_role(auth.uid(), 'super_admin') or 
    public.has_role(auth.uid(), 'division_admin')
  );

-- 2. Modify `awards` table
-- Add student_id reference and section string
alter table public.awards 
  add column student_id uuid references public.students(id) on delete set null,
  add column section text;

-- 3. Modify `stars_of_month` table
-- Add student_id reference and section string
alter table public.stars_of_month 
  add column student_id uuid references public.students(id) on delete set null,
  add column section text;

-- (Optional) If you want to migrate existing awards text names to students:
-- This is manual work and usually requires creating students first, 
-- but for new awards, the system will use student_id.
