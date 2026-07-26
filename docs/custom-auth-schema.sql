-- =====================================================================
-- CUSTOM AUTHENTICATION SCHEMA
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Create the custom admin users table
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password text NOT NULL, -- Storing in plain text for this simple demo
  role text NOT NULL DEFAULT 'admin',
  created_at timestamptz DEFAULT now()
);

-- Insert a default demo user
INSERT INTO public.admin_users (email, password, role) 
VALUES ('admin@ansarvictory.com', 'password123', 'super_admin')
ON CONFLICT (email) DO NOTHING;

-- 2. Disable Row Level Security (RLS) on all content tables
-- Because the frontend is querying without a Supabase Auth Token, it is viewed as "anonymous".
-- To allow inserts/updates, we must drop the restrictive policies and allow public access.

-- Drop old restrictive policies if they exist (ignoring errors if they don't)
DROP POLICY IF EXISTS "admins manage categories" ON public.award_categories;
DROP POLICY IF EXISTS "admins manage awards" ON public.awards;
DROP POLICY IF EXISTS "admins manage stars" ON public.stars_of_month;
DROP POLICY IF EXISTS "admins review papers" ON public.research_papers;
DROP POLICY IF EXISTS "teachers submit papers" ON public.research_papers;
DROP POLICY IF EXISTS "authors view own papers" ON public.research_papers;

-- Create wide-open policies allowing all operations for everyone
-- This is necessary since the custom auth doesn't use Supabase's secure token system.
CREATE POLICY "public all categories" ON public.award_categories FOR ALL USING (true);
CREATE POLICY "public all awards" ON public.awards FOR ALL USING (true);
CREATE POLICY "public all stars" ON public.stars_of_month FOR ALL USING (true);
CREATE POLICY "public all research_papers" ON public.research_papers FOR ALL USING (true);
CREATE POLICY "public all announcements" ON public.announcements FOR ALL USING (true);
CREATE POLICY "public all admin_users" ON public.admin_users FOR ALL USING (true);
