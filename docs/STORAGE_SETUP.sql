-- =============================================================
-- SUPABASE STORAGE SETUP
-- One public bucket "media" for photos and research PDFs.
--   images/       photos uploaded by staff
--   papers/       PDFs uploaded by staff
--   submissions/  PDFs sent through the public research form
-- Files are readable by anyone through their public URL.
-- Requires public.is_staff() from SECURE_ADMIN_POLICIES.sql.
-- Safe to run more than once.
-- =============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media', 'media', true, 26214400, -- 25 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Staff can upload media" ON storage.objects;
CREATE POLICY "Staff can upload media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media' AND public.is_staff());

DROP POLICY IF EXISTS "Staff can update media" ON storage.objects;
CREATE POLICY "Staff can update media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'media' AND public.is_staff())
  WITH CHECK (bucket_id = 'media' AND public.is_staff());

DROP POLICY IF EXISTS "Staff can delete media" ON storage.objects;
CREATE POLICY "Staff can delete media" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'media' AND public.is_staff());

-- Public research form: anyone may add a PDF under submissions/ (no overwrite, no delete).
DROP POLICY IF EXISTS "Public can submit research PDFs" ON storage.objects;
CREATE POLICY "Public can submit research PDFs" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'submissions'
    AND lower(storage.extension(name)) = 'pdf'
  );
