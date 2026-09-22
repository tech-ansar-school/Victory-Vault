-- ==============================================================================
-- MIGRATION: Remove Citation / Description from Awards and Stars
-- Run this in the Supabase SQL Editor to clean and remove citation columns.
-- ==============================================================================

-- 1. Clear any existing citation text from awards
UPDATE public.awards
SET citation = NULL
WHERE citation IS NOT NULL;

-- 2. Clear any existing citation text from stars_of_month
UPDATE public.stars_of_month
SET citation = NULL
WHERE citation IS NOT NULL;

-- 3. Drop the citation columns if you wish to permanently remove them from the schema
ALTER TABLE public.awards DROP COLUMN IF EXISTS citation;
ALTER TABLE public.stars_of_month DROP COLUMN IF EXISTS citation;
