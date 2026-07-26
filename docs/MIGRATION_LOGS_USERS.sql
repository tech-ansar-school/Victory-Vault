-- =====================================================================
-- MIGRATION FOR ACTION LOGS & USERS MANAGEMENT
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Create the action logs table
CREATE TABLE IF NOT EXISTS public.action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email text NOT NULL,
  action_type text NOT NULL, -- 'create', 'update', 'delete', 'login'
  entity_type text NOT NULL, -- 'award', 'award_name', 'student', 'star', 'paper', 'user'
  details text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Disable RLS or create open policies for action_logs
ALTER TABLE public.action_logs DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public all action_logs" ON public.action_logs;
CREATE POLICY "public all action_logs" ON public.action_logs FOR ALL USING (true);

-- Ensure admin_users has open policies and extra fields
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS admin_permission_only boolean DEFAULT false;
ALTER TABLE public.admin_users DISABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public all admin_users" ON public.admin_users;
CREATE POLICY "public all admin_users" ON public.admin_users FOR ALL USING (true);
