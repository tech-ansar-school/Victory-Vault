-- =============================================================
-- SECURE ADMIN POLICIES
-- Only people listed in public.admin_users may change data.
-- A self sign-up through the public anon key gets no rights.
-- Safe to run more than once.
-- =============================================================

-- 1. Helper checks (SECURITY DEFINER so they can read admin_users under RLS)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_user_manager()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  );
$$;

REVOKE ALL ON FUNCTION public.is_staff() FROM public;
REVOKE ALL ON FUNCTION public.is_user_manager() FROM public;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_user_manager() TO authenticated, anon;

-- 2. New auth users are only linked to an admin_users row an admin created first.
--    Role is never taken from client-supplied sign-up metadata.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.admin_users SET id = new.id WHERE lower(email) = lower(new.email);
  RETURN new;
END;
$$;

-- 3. Replace "any logged-in user" policies with staff-only policies
DROP POLICY IF EXISTS "Authenticated users can modify award_names" ON public.award_names;
CREATE POLICY "Staff can modify award_names" ON public.award_names
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can modify awards" ON public.awards;
CREATE POLICY "Staff can modify awards" ON public.awards
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can modify stars" ON public.stars_of_month;
CREATE POLICY "Staff can modify stars" ON public.stars_of_month
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can modify students" ON public.students;
CREATE POLICY "Staff can modify students" ON public.students
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can update/delete research papers" ON public.research_papers;
CREATE POLICY "Staff can manage research papers" ON public.research_papers
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can view action_logs" ON public.action_logs;
DROP POLICY IF EXISTS "Authenticated users can create action_logs" ON public.action_logs;
CREATE POLICY "Staff can view action_logs" ON public.action_logs
  FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Staff can create action_logs" ON public.action_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Authenticated users can view admin_users" ON public.admin_users;
DROP POLICY IF EXISTS "Authenticated users can manage admin_users" ON public.admin_users;
CREATE POLICY "Staff can view admin_users" ON public.admin_users
  FOR SELECT TO authenticated USING (public.is_staff());
CREATE POLICY "Managers can manage admin_users" ON public.admin_users
  FOR ALL TO authenticated USING (public.is_user_manager()) WITH CHECK (public.is_user_manager());
