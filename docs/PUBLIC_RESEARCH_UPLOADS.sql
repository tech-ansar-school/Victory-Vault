-- =====================================================================
-- RESEARCH UPLOADS (Public)
-- =====================================================================
-- Adds the `author_email` column to `research_papers` to support SMTP 
-- notifications for the public upload flow.
-- Also allows anonymous (public) users to insert pending papers.
-- =====================================================================

-- 1. Add author_email column for SMTP mapping
ALTER TABLE public.research_papers
ADD COLUMN IF NOT EXISTS author_email text;

-- 2. Allow public unauthenticated uploads
-- The existing policy "teachers submit papers" requires authenticated teachers.
-- We are adding an additional policy to allow public inserts of 'pending' papers.
CREATE POLICY "allow public uploads" ON public.research_papers
  FOR INSERT 
  WITH CHECK (status = 'pending');
