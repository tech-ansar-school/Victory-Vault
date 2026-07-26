-- =====================================================================
-- VICTORY PORTAL — MIGRATION: Subcategories & Sections for Awards
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Add subcategories (text array) and has_sections flag to award_names
ALTER TABLE public.award_names
  ADD COLUMN IF NOT EXISTS subcategories text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS has_sections boolean DEFAULT false;

-- 2. Add subcategory tag and section label to individual awards
ALTER TABLE public.awards
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS section_label text;

-- 3. Verify columns were added
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('award_names', 'awards')
  AND column_name IN ('subcategories', 'has_sections', 'subcategory', 'section_label')
ORDER BY table_name, column_name;
