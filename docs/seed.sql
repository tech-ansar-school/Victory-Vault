-- =====================================================================
-- VICTORY PORTAL - Demo Data Seed
-- Execute this file in your Supabase SQL Editor after running SCHEMA.sql
-- =====================================================================

-- 1. Insert Categories
INSERT INTO public.award_categories (id, name, description, color) VALUES
('c1000000-0000-0000-0000-000000000001', 'Arts', 'Painting, sketching, performing arts and related contests.', '#c9a84c'),
('c2000000-0000-0000-0000-000000000002', 'Science', 'Innovation, research projects and the science fair.', '#2dd4a8'),
('c3000000-0000-0000-0000-000000000003', 'Sports', 'Track, field, team events and athletics meets.', '#ff6b6b'),
('c4000000-0000-0000-0000-000000000004', 'Academics', 'Spell bee, quiz, debate and academic distinctions.', '#6c5ce7'),
('c5000000-0000-0000-0000-000000000005', 'Miscellaneous', 'One-off and special recognitions.', '#94a3b8')
ON CONFLICT (name) DO NOTHING;

-- 2. Insert Awards
-- (Using the static uuids from above for category_id)
INSERT INTO public.awards (id, category_id, title, prize, recipient_name, division, award_date, citation, photo_url, published) VALUES
(gen_random_uuid(), 'c1000000-0000-0000-0000-000000000001', 'Annual Art Competition', '1st Prize', 'Aarav Mehta', 'Class V', '2026-03-12', 'Vivid use of colour and composition.', 'https://i.pravatar.cc/400?img=12', true),
(gen_random_uuid(), 'c1000000-0000-0000-0000-000000000001', 'Annual Art Competition', '2nd Prize', 'Ishita Rao', 'Class VII', '2026-03-12', 'Striking pencil portraiture.', 'https://i.pravatar.cc/400?img=47', true),
(gen_random_uuid(), 'c2000000-0000-0000-0000-000000000002', 'Regional Science Fair', '1st Prize', 'Kabir Nair', 'Class IX', '2026-02-20', 'Solar-powered water purifier prototype.', 'https://i.pravatar.cc/400?img=33', true),
(gen_random_uuid(), 'c3000000-0000-0000-0000-000000000003', 'Inter-school Athletics', 'Gold Medal', 'Meera Joshi', 'Class XI', '2026-01-30', '100m sprint - 12.4s.', 'https://i.pravatar.cc/400?img=20', true),
(gen_random_uuid(), 'c4000000-0000-0000-0000-000000000004', 'Spell Bee Championship', '1st Prize', 'Rhea Kapoor', 'Class III', '2026-04-05', 'Perfect score across 6 rounds.', 'https://i.pravatar.cc/400?img=49', true),
(gen_random_uuid(), 'c2000000-0000-0000-0000-000000000002', 'Regional Science Fair', 'Special Mention', 'Vihaan Shah', 'Class X', '2026-02-20', 'AI-based crop disease detector.', 'https://i.pravatar.cc/400?img=15', true);

-- 3. Insert Stars of the Month
INSERT INTO public.stars_of_month (id, division, month, student_name, citation, photo_url) VALUES
(gen_random_uuid(), 'Pre-KG', '2026-04-01', 'Anaya Sharma', 'Brightest smile and best classroom helper.', 'https://i.pravatar.cc/400?img=5'),
(gen_random_uuid(), 'Class III', '2026-04-01', 'Rhea Kapoor', 'Outstanding spelling champion and kind classmate.', 'https://i.pravatar.cc/400?img=49'),
(gen_random_uuid(), 'Class VII', '2026-04-01', 'Ishita Rao', 'Exceptional artistic talent and leadership.', 'https://i.pravatar.cc/400?img=47'),
(gen_random_uuid(), 'Class XI', '2026-04-01', 'Meera Joshi', 'Athletic excellence and team spirit.', 'https://i.pravatar.cc/400?img=20'),
(gen_random_uuid(), 'Class X', '2026-03-01', 'Vihaan Shah', 'Innovation in science and consistent academics.', 'https://i.pravatar.cc/400?img=15')
ON CONFLICT (division, month) DO NOTHING;

-- 4. Insert Research Papers
INSERT INTO public.research_papers (id, author_name, title, abstract, subject, status, paper_date) VALUES
(gen_random_uuid(), 'Dr. Sunita Iyer', 'Adaptive Learning Pathways in Middle-School Mathematics', 'An empirical study on personalised learning sequences and student outcomes across two academic years.', 'Mathematics', 'approved', '2026-03-22'),
(gen_random_uuid(), 'Mr. Rajesh Menon', 'Project-Based Pedagogy in K-12 Science Education', 'How inquiry-led projects shift student engagement and retention compared to lecture-based instruction.', 'Science', 'approved', '2026-02-15'),
(gen_random_uuid(), 'Ms. Priya Varghese', 'Multilingual Storytelling in Early Childhood Classrooms', 'A practitioner study of bilingual narrative practices in Pre-KG to Class II.', 'Humanities', 'approved', '2026-01-08'),
(gen_random_uuid(), 'Dr. Anil Kumar', 'Mindfulness Interventions for Adolescent Stress', 'Pilot programme outcomes across Classes IX–XII over one term.', 'Wellbeing', 'pending', '2026-04-02');
