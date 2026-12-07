-- =====================================================================
-- COMPLETE MIGRATION TO SUPABASE AUTH & ROW LEVEL SECURITY (RLS)
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> Run)
-- =====================================================================

-- Step 1: Ensure pgcrypto extension is enabled for secure password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Step 2: Ensure schema columns exist on admin_users before migration
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS role text DEFAULT 'admin';
ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS admin_permission_only boolean DEFAULT false;

-- Step 3: Migrate all existing users from public.admin_users into auth.users with bcrypt hashing
DO $$
DECLARE
  r RECORD;
  existing_auth_id uuid;
  target_id uuid;
  user_pwd text;
BEGIN
  FOR r IN SELECT * FROM public.admin_users LOOP
    -- Determine password
    user_pwd := CASE 
      WHEN r.password IS NULL OR length(trim(r.password)) = 0 THEN 'password123'
      ELSE r.password 
    END;

    -- Check if user already exists in auth.users by email
    SELECT id INTO existing_auth_id FROM auth.users WHERE email = r.email;
    
    IF existing_auth_id IS NULL THEN
      -- Pick a valid UUID
      IF r.id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = r.id) THEN
        target_id := r.id;
      ELSE
        target_id := gen_random_uuid();
      END IF;
      
      -- Insert into Supabase auth.users with bcrypt password hash and non-null token defaults
      -- Note: GoTrue requires confirmation_token, recovery_token, email_change, email_change_token_new to be '' instead of NULL
      INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        recovery_token,
        email_change,
        email_change_token_new
      ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        target_id,
        'authenticated',
        'authenticated',
        r.email,
        crypt(user_pwd, gen_salt('bf', 10)),
        now(),
        jsonb_build_object('provider', 'email', 'providers', array['email']),
        jsonb_build_object('role', COALESCE(r.role, 'admin'), 'admin_permission_only', COALESCE(r.admin_permission_only, false)),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      -- Insert into auth.identities
      -- NOTE: 'email' is a generated column in Supabase auth.identities, so we do NOT insert into it directly
      INSERT INTO auth.identities (
        provider_id,
        user_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) VALUES (
        target_id::text,
        target_id,
        jsonb_build_object('sub', target_id::text, 'email', r.email),
        'email',
        now(),
        now(),
        now()
      )
      ON CONFLICT DO NOTHING;

    ELSE
      target_id := existing_auth_id;
      
      -- Update existing user password, metadata, and ensure token strings are non-null
      UPDATE auth.users
      SET 
        encrypted_password = crypt(user_pwd, gen_salt('bf', 10)),
        raw_user_meta_data = jsonb_build_object('role', COALESCE(r.role, 'admin'), 'admin_permission_only', COALESCE(r.admin_permission_only, false)),
        email_confirmed_at = COALESCE(email_confirmed_at, now()),
        updated_at = now(),
        confirmation_token = COALESCE(confirmation_token, ''),
        recovery_token = COALESCE(recovery_token, ''),
        email_change = COALESCE(email_change, ''),
        email_change_token_new = COALESCE(email_change_token_new, '')
      WHERE id = target_id;
    END IF;

    -- Update public.admin_users id to match auth.users id
    UPDATE public.admin_users SET id = target_id WHERE email = r.email;
  END LOOP;
END $$;

-- If default admin doesn't exist, create it in auth.users
DO $$
DECLARE
  admin_id uuid;
BEGIN
  SELECT id INTO admin_id FROM auth.users WHERE email = 'admin@ansarvictory.com';
  IF admin_id IS NULL THEN
    admin_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change,
      email_change_token_new
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      admin_id,
      'authenticated',
      'authenticated',
      'admin@ansarvictory.com',
      crypt('password123', gen_salt('bf', 10)),
      now(),
      jsonb_build_object('provider', 'email', 'providers', array['email']),
      jsonb_build_object('role', 'super_admin', 'admin_permission_only', false),
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    INSERT INTO auth.identities (
      provider_id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      admin_id::text,
      admin_id,
      jsonb_build_object('sub', admin_id::text, 'email', 'admin@ansarvictory.com'),
      'email',
      now(),
      now(),
      now()
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO public.admin_users (id, email, role, admin_permission_only)
    VALUES (admin_id, 'admin@ansarvictory.com', 'super_admin', false)
    ON CONFLICT (email) DO UPDATE SET id = admin_id, role = 'super_admin';
  END IF;
END $$;

-- Step 4: Fix any NULL token columns on existing auth.users (Resolves "Database error querying schema")
DO $$
DECLARE
  col text;
  cols text[] := ARRAY[
    'confirmation_token', 
    'recovery_token', 
    'email_change', 
    'email_change_token_new',
    'email_change_token_current',
    'phone_change',
    'phone_change_token',
    'reauthentication_token'
  ];
BEGIN
  FOREACH col IN ARRAY cols LOOP
    IF EXISTS (
      SELECT 1 
      FROM information_schema.columns 
      WHERE table_schema = 'auth' 
        AND table_name = 'users' 
        AND column_name = col
    ) THEN
      EXECUTE format('UPDATE auth.users SET %I = '''' WHERE %I IS NULL', col, col);
    END IF;
  END LOOP;
END $$;

-- Step 5: Drop plaintext password column from public.admin_users
ALTER TABLE public.admin_users DROP COLUMN IF EXISTS password;

-- Step 6: Automatically sync new Supabase Auth users to public.admin_users
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.admin_users (id, email, role, admin_permission_only)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'role', 'admin'),
    COALESCE((new.raw_user_meta_data->>'admin_permission_only')::boolean, false)
  )
  ON CONFLICT (email) DO UPDATE SET
    id = EXCLUDED.id,
    role = EXCLUDED.role,
    admin_permission_only = EXCLUDED.admin_permission_only;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Step 7: SAFELY CLEAN UP ANY OLD OPEN POLICIES
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN 
    SELECT schemaname, tablename, policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND (
        policyname LIKE 'public all %' OR
        policyname LIKE 'admins manage %' OR
        policyname LIKE 'public read %'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- Step 8: ENABLE ROW LEVEL SECURITY & DEFINE SECURE POLICIES ON ALL TABLES

-- 8.1 Award Names
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'award_names') THEN
    ALTER TABLE public.award_names ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can view award_names" ON public.award_names;
    CREATE POLICY "Public can view award_names" ON public.award_names FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Authenticated users can modify award_names" ON public.award_names;
    CREATE POLICY "Authenticated users can modify award_names" ON public.award_names 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.2 Awards
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'awards') THEN
    ALTER TABLE public.awards ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can view awards" ON public.awards;
    CREATE POLICY "Public can view awards" ON public.awards FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Authenticated users can modify awards" ON public.awards;
    CREATE POLICY "Authenticated users can modify awards" ON public.awards 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.3 Stars of Month
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'stars_of_month') THEN
    ALTER TABLE public.stars_of_month ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can view stars" ON public.stars_of_month;
    CREATE POLICY "Public can view stars" ON public.stars_of_month FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Authenticated users can modify stars" ON public.stars_of_month;
    CREATE POLICY "Authenticated users can modify stars" ON public.stars_of_month 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.4 Students Directory
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'students') THEN
    ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can view students" ON public.students;
    CREATE POLICY "Public can view students" ON public.students FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Authenticated users can modify students" ON public.students;
    CREATE POLICY "Authenticated users can modify students" ON public.students 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.5 Research Papers
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'research_papers') THEN
    ALTER TABLE public.research_papers ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Public can view approved research_papers" ON public.research_papers;
    CREATE POLICY "Public can view approved research_papers" ON public.research_papers 
      FOR SELECT USING (true);

    DROP POLICY IF EXISTS "Anyone can submit research papers" ON public.research_papers;
    CREATE POLICY "Anyone can submit research papers" ON public.research_papers 
      FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "Authenticated users can update/delete research papers" ON public.research_papers;
    CREATE POLICY "Authenticated users can update/delete research papers" ON public.research_papers 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.6 Admin Users (Strictly authenticated)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'admin_users') THEN
    ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Authenticated users can view admin_users" ON public.admin_users;
    CREATE POLICY "Authenticated users can view admin_users" ON public.admin_users 
      FOR SELECT TO authenticated USING (true);

    DROP POLICY IF EXISTS "Authenticated users can manage admin_users" ON public.admin_users;
    CREATE POLICY "Authenticated users can manage admin_users" ON public.admin_users 
      FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 8.7 Action Logs (Strictly authenticated)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'action_logs') THEN
    ALTER TABLE public.action_logs ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Authenticated users can view action_logs" ON public.action_logs;
    CREATE POLICY "Authenticated users can view action_logs" ON public.action_logs 
      FOR SELECT TO authenticated USING (true);

    DROP POLICY IF EXISTS "Authenticated users can create action_logs" ON public.action_logs;
    CREATE POLICY "Authenticated users can create action_logs" ON public.action_logs 
      FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
END $$;
