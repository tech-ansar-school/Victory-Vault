-- =====================================================================
-- VICTORY PORTAL - MASSIVE SEED DATA FOR AWARDS
-- Run this in your Supabase SQL Editor
-- =====================================================================

-- 1. Insert 10 Sample Students
insert into public.students (name, division, section) values
('Aarav Patel', 'Class V', 'A'),
('Zara Khan', 'Class V', 'B'),
('Liam Smith', 'Class VI', 'A'),
('Sophia Garcia', 'Class VI', 'C'),
('Omar Hassan', 'Class VII', 'B'),
('Mia Wong', 'Class VIII', 'A'),
('Ethan Tremblay', 'Class IX', 'A'),
('Isabella Rossi', 'Class X', 'C'),
('Noah Kim', 'Class XI', 'A'),
('Amelia Silva', 'Class XII', 'B')
on conflict do nothing;

-- 2. Insert 5 Award Names
insert into public.award_names (name, description, color) values 
('Arts Fest 2026', 'Annual school arts and cultural competition', '#f59e0b'),
('Sports Day 2026', 'Athletics and sports championships', '#3b82f6'),
('Science Fair 2026', 'Innovative science projects', '#10b981'),
('Math Olympiad 2026', 'National level mathematics competition', '#8b5cf6'),
('Literature Festival 2026', 'Debate, poetry, and essay writing', '#ec4899')
on conflict do nothing;

-- 3. Insert 30 Awards (dynamically linking students and award names)
-- We use a DO block to generate the awards safely.
DO $$
DECLARE
  arts_id uuid;
  sports_id uuid;
  science_id uuid;
  math_id uuid;
  lit_id uuid;
  
  aarav_id uuid;
  zara_id uuid;
  liam_id uuid;
  sophia_id uuid;
  omar_id uuid;
  mia_id uuid;
  ethan_id uuid;
  isa_id uuid;
  noah_id uuid;
  amelia_id uuid;
BEGIN
  -- Get Award Name IDs
  select id into arts_id from public.award_names where name = 'Arts Fest 2026' limit 1;
  select id into sports_id from public.award_names where name = 'Sports Day 2026' limit 1;
  select id into science_id from public.award_names where name = 'Science Fair 2026' limit 1;
  select id into math_id from public.award_names where name = 'Math Olympiad 2026' limit 1;
  select id into lit_id from public.award_names where name = 'Literature Festival 2026' limit 1;

  -- Get Student IDs
  select id into aarav_id from public.students where name = 'Aarav Patel' limit 1;
  select id into zara_id from public.students where name = 'Zara Khan' limit 1;
  select id into liam_id from public.students where name = 'Liam Smith' limit 1;
  select id into sophia_id from public.students where name = 'Sophia Garcia' limit 1;
  select id into omar_id from public.students where name = 'Omar Hassan' limit 1;
  select id into mia_id from public.students where name = 'Mia Wong' limit 1;
  select id into ethan_id from public.students where name = 'Ethan Tremblay' limit 1;
  select id into isa_id from public.students where name = 'Isabella Rossi' limit 1;
  select id into noah_id from public.students where name = 'Noah Kim' limit 1;
  select id into amelia_id from public.students where name = 'Amelia Silva' limit 1;

  -- Insert Awards
  insert into public.awards (award_name_id, prize, recipient_name, division, section, student_id, award_date, citation) values
  
  -- Arts Fest
  (arts_id, '1st Prize', 'Aarav Patel', 'Class V', 'A', aarav_id, '2026-06-01', 'First place in Oil Painting.'),
  (arts_id, '2nd Prize', 'Zara Khan', 'Class V', 'B', zara_id, '2026-06-01', 'Second place in Watercolor Painting.'),
  (arts_id, '1st Prize', 'Liam Smith', 'Class VI', 'A', liam_id, '2026-06-01', 'First place in Clay Modeling.'),
  (arts_id, '3rd Prize', 'Omar Hassan', 'Class VII', 'B', omar_id, '2026-06-01', 'Third place in Pencil Sketching.'),
  (arts_id, '1st Prize', 'Isabella Rossi', 'Class X', 'C', isa_id, '2026-06-01', 'Outstanding performance in Solo Dance.'),
  (arts_id, '2nd Prize', 'Amelia Silva', 'Class XII', 'B', amelia_id, '2026-06-01', 'Runner up in Classical Singing.'),

  -- Sports Day
  (sports_id, 'Gold Medal', 'Zara Khan', 'Class V', 'B', zara_id, '2026-06-05', 'Winner of 100m Sprint.'),
  (sports_id, 'Silver Medal', 'Aarav Patel', 'Class V', 'A', aarav_id, '2026-06-05', 'Runner up in 100m Sprint.'),
  (sports_id, 'Gold Medal', 'Sophia Garcia', 'Class VI', 'C', sophia_id, '2026-06-05', 'Winner of Long Jump.'),
  (sports_id, 'Bronze Medal', 'Mia Wong', 'Class VIII', 'A', mia_id, '2026-06-05', 'Third place in High Jump.'),
  (sports_id, 'Gold Medal', 'Ethan Tremblay', 'Class IX', 'A', ethan_id, '2026-06-05', 'Captain of the winning Relay Team.'),
  (sports_id, 'Silver Medal', 'Noah Kim', 'Class XI', 'A', noah_id, '2026-06-05', 'Runner up in 400m Race.'),
  (sports_id, 'Gold Medal', 'Amelia Silva', 'Class XII', 'B', amelia_id, '2026-06-05', 'Winner of Shot Put.'),

  -- Science Fair
  (science_id, '1st Prize', 'Omar Hassan', 'Class VII', 'B', omar_id, '2026-06-10', 'First place for Renewable Energy Model.'),
  (science_id, '2nd Prize', 'Liam Smith', 'Class VI', 'A', liam_id, '2026-06-10', 'Second place for Volcano Eruption Model.'),
  (science_id, '1st Prize', 'Mia Wong', 'Class VIII', 'A', mia_id, '2026-06-10', 'First place for AI Chatbot Demo.'),
  (science_id, '3rd Prize', 'Ethan Tremblay', 'Class IX', 'A', ethan_id, '2026-06-10', 'Third place for Water Filtration System.'),
  (science_id, 'Special Mention', 'Noah Kim', 'Class XI', 'A', noah_id, '2026-06-10', 'Special mention for Quantum Computing presentation.'),
  
  -- Math Olympiad
  (math_id, 'Gold Medal', 'Sophia Garcia', 'Class VI', 'C', sophia_id, '2026-06-12', 'Perfect score in Junior Math Olympiad.'),
  (math_id, 'Silver Medal', 'Aarav Patel', 'Class V', 'A', aarav_id, '2026-06-12', 'Runner up in Junior Math Olympiad.'),
  (math_id, 'Gold Medal', 'Isabella Rossi', 'Class X', 'C', isa_id, '2026-06-12', 'First place in Senior Math Olympiad.'),
  (math_id, 'Bronze Medal', 'Amelia Silva', 'Class XII', 'B', amelia_id, '2026-06-12', 'Third place in Advanced Math Olympiad.'),
  (math_id, 'Special Mention', 'Mia Wong', 'Class VIII', 'A', mia_id, '2026-06-12', 'Fastest mental math calculations.'),

  -- Literature Festival
  (lit_id, '1st Prize', 'Noah Kim', 'Class XI', 'A', noah_id, '2026-06-14', 'First place in English Debate.'),
  (lit_id, '2nd Prize', 'Isabella Rossi', 'Class X', 'C', isa_id, '2026-06-14', 'Second place in English Debate.'),
  (lit_id, '1st Prize', 'Ethan Tremblay', 'Class IX', 'A', ethan_id, '2026-06-14', 'First place in Poetry Writing.'),
  (lit_id, '3rd Prize', 'Zara Khan', 'Class V', 'B', zara_id, '2026-06-14', 'Third place in Storytelling.'),
  (lit_id, 'Honourable Mention', 'Omar Hassan', 'Class VII', 'B', omar_id, '2026-06-14', 'Honourable mention for Essay Writing.');
  
END $$;
