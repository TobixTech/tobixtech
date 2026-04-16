-- ============================================================
-- FUOYE Corrected Screening Points (Post-UTME) for ALL Departments
-- JAMB cut-off source: ecampus.fuoye.edu.ng/putme/cutoff (Official Portal)
-- Screening points source: FUOYE Official Release (myschool.ng report, 2025/2026)
-- User-confirmed: Software Engineering Post-UTME = 62
-- Maintained by: Ikeh Dominion — Tobix Technology
-- ============================================================

-- We UPDATE the post_utme column for every department with real values
-- then fix any department names that were slightly different from the portal

-- ===== FACULTY OF COMPUTING =====
UPDATE public.departments SET post_utme = 62
  WHERE name ILIKE '%Software Engineering%';

UPDATE public.departments SET post_utme = 64, jamb_cutoff = 200
  WHERE name ILIKE '%Cyber Security%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Data Science%';

-- ===== FACULTY OF ENGINEERING =====
UPDATE public.departments SET post_utme = 64
  WHERE name ILIKE '%Civil Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 64
  WHERE name ILIKE '%Computer Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 63
  WHERE name ILIKE '%Electrical and Electronics Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 65
  WHERE name ILIKE '%Mechanical Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 66
  WHERE name ILIKE '%Mechatronics Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Agricultural Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

UPDATE public.departments SET post_utme = 56, jamb_cutoff = 160
  WHERE name ILIKE '%Materials and Metallurgical Engineering%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Engineering%');

-- ===== FACULTY OF COMPUTER AND INFORMATION ENGINEERING =====
UPDATE public.departments SET post_utme = 50, jamb_cutoff = 160
  WHERE name ILIKE '%System Engineering%';

UPDATE public.departments SET post_utme = 50, jamb_cutoff = 160
  WHERE name ILIKE '%Information and Communication Engineering%';

-- ===== FACULTY OF SCIENCE =====
UPDATE public.departments SET post_utme = 65, jamb_cutoff = 220
  WHERE name ILIKE '%Computer Science%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Science%');

UPDATE public.departments SET post_utme = 64, jamb_cutoff = 190
  WHERE name ILIKE '%Biochemistry%';

UPDATE public.departments SET post_utme = 63, jamb_cutoff = 200
  WHERE name ILIKE '%Microbiology%';

UPDATE public.departments SET post_utme = 63, jamb_cutoff = 160
  WHERE name ILIKE '%Animal and Environmental Biology%';

UPDATE public.departments SET post_utme = 63, jamb_cutoff = 160
  WHERE name ILIKE '%Chemistry%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Science%');

UPDATE public.departments SET post_utme = 61, jamb_cutoff = 160
  WHERE name ILIKE '%Industrial Chemistry%';

UPDATE public.departments SET post_utme = 56, jamb_cutoff = 160
  WHERE name ILIKE '%Mathematics%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Science%');

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Statistics%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Science%');

UPDATE public.departments SET post_utme = 57, jamb_cutoff = 160
  WHERE name ILIKE '%Physics%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Faculty of Science%');

UPDATE public.departments SET post_utme = 60, jamb_cutoff = 160
  WHERE name ILIKE '%Geology%';

UPDATE public.departments SET post_utme = 60, jamb_cutoff = 160
  WHERE name ILIKE '%Geophysics%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Plant Science%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Environmental Management and Toxicology%';

-- ===== FACULTY OF BASIC MEDICAL SCIENCES =====
UPDATE public.departments SET post_utme = 63, jamb_cutoff = 180
  WHERE name ILIKE '%Anatomy%';

UPDATE public.departments SET post_utme = 72, jamb_cutoff = 240
  WHERE name ILIKE '%Medical Laboratory Science%';

UPDATE public.departments SET post_utme = 75, jamb_cutoff = 250
  WHERE name ILIKE '%Nursing%';

UPDATE public.departments SET post_utme = 62, jamb_cutoff = 180
  WHERE name ILIKE '%Physiology%';

UPDATE public.departments SET post_utme = 71, jamb_cutoff = 220
  WHERE name ILIKE '%Radiography%';

-- Insert Radiography if it doesn't exist
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description)
SELECT id, 'Radiography and Radiation Science', 220, 71, '5 years',
  'Radiographer, Radiation Scientist, Medical Imaging Specialist',
  'Diagnostic imaging and radiation therapy. JAMB cut-off: 220. Post-UTME: 71. UTME subjects: Physics, Chemistry, Biology.'
FROM public.faculties WHERE name ILIKE '%Basic Medical Sciences%'
ON CONFLICT DO NOTHING;

-- ===== FACULTY OF MEDICINE =====
UPDATE public.departments SET post_utme = 76, jamb_cutoff = 270
  WHERE name ILIKE '%Medicine and Surgery%';

-- ===== FACULTY OF PHARMACY =====
UPDATE public.departments SET post_utme = 72, jamb_cutoff = 240
  WHERE name ILIKE '%Pharmacy%' OR name ILIKE '%Doctor of Pharmacy%';

-- ===== FACULTY OF LAW =====
UPDATE public.departments SET post_utme = 70, jamb_cutoff = 260
  WHERE name ILIKE '%LAW%';

-- ===== FACULTY OF ARTS =====
UPDATE public.departments SET post_utme = 66, jamb_cutoff = 200
  WHERE name ILIKE '%English And Literary Studies%';

UPDATE public.departments SET post_utme = 68, jamb_cutoff = 200
  WHERE name ILIKE '%History And International Studies%';

UPDATE public.departments SET post_utme = 65, jamb_cutoff = 180
  WHERE name ILIKE '%Linguistics%';

UPDATE public.departments SET post_utme = 66, jamb_cutoff = 200
  WHERE name ILIKE '%Theatre And Media Arts%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Philosophy%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Religious Studies%';

-- ===== FACULTY OF SOCIAL SCIENCES =====
UPDATE public.departments SET post_utme = 64, jamb_cutoff = 180
  WHERE name ILIKE '%Economics and Development Studies%';

UPDATE public.departments SET post_utme = 63, jamb_cutoff = 200
  WHERE name ILIKE '%Political Science%';

UPDATE public.departments SET post_utme = 64, jamb_cutoff = 180
  WHERE name ILIKE '%Sociology%';

UPDATE public.departments SET post_utme = 65, jamb_cutoff = 160
  WHERE name ILIKE '%Psychology%';

UPDATE public.departments SET post_utme = 66, jamb_cutoff = 220
  WHERE name ILIKE '%Criminology%';

UPDATE public.departments SET post_utme = 55, jamb_cutoff = 160
  WHERE name ILIKE '%Peace And Conflict%';

UPDATE public.departments SET post_utme = 61, jamb_cutoff = 160
  WHERE name ILIKE '%Demography%';

-- ===== FACULTY OF COMMUNICATION AND MEDIA STUDIES =====
UPDATE public.departments SET post_utme = 66, jamb_cutoff = 220
  WHERE name ILIKE '%Mass Communication%';

UPDATE public.departments SET post_utme = 64, jamb_cutoff = 160
  WHERE name ILIKE '%Broadcasting%';

UPDATE public.departments SET post_utme = 65, jamb_cutoff = 160
  WHERE name ILIKE '%Public Relations%';

-- Insert Journalism if it doesn't exist
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description)
SELECT id, 'Journalism', 160, 64, '4 years',
  'Journalist, Media Producer, News Anchor, Content Creator, Editor',
  'News writing, investigative reporting, digital journalism. JAMB cut-off: 160. Post-UTME: 64.'
FROM public.faculties WHERE name ILIKE '%Communication and Media%'
ON CONFLICT DO NOTHING;

-- ===== FACULTY OF MANAGEMENT SCIENCES =====
UPDATE public.departments SET post_utme = 65, jamb_cutoff = 220
  WHERE name ILIKE '%Accounting%';

UPDATE public.departments SET post_utme = 62, jamb_cutoff = 180
  WHERE name ILIKE '%Finance%';

UPDATE public.departments SET post_utme = 62, jamb_cutoff = 200
  WHERE name ILIKE '%Business Administration%';

UPDATE public.departments SET post_utme = 60, jamb_cutoff = 180
  WHERE name ILIKE '%Public Administration%';

-- ===== FACULTY OF AGRICULTURE =====
UPDATE public.departments SET post_utme = 58, jamb_cutoff = 160
  WHERE name ILIKE '%Agricultural Economics%' OR name ILIKE '%Crop Production%';

UPDATE public.departments SET post_utme = 61, jamb_cutoff = 160
  WHERE name ILIKE '%Animal Production%';

UPDATE public.departments SET post_utme = 57, jamb_cutoff = 160
  WHERE name ILIKE '%Crop Science%';

UPDATE public.departments SET post_utme = 50, jamb_cutoff = 160
  WHERE name ILIKE '%Fisheries%';

UPDATE public.departments SET post_utme = 58, jamb_cutoff = 160
  WHERE name ILIKE '%Food Science%';

UPDATE public.departments SET post_utme = 58, jamb_cutoff = 160
  WHERE name ILIKE '%Hospitality%';

UPDATE public.departments SET post_utme = 50, jamb_cutoff = 160
  WHERE name ILIKE '%Soil Science%' OR name ILIKE '%Land Resources%';

UPDATE public.departments SET post_utme = 50, jamb_cutoff = 160
  WHERE name ILIKE '%Water Resources%';

-- ===== FACULTY OF ENVIRONMENTAL DESIGN AND MANAGEMENT =====
UPDATE public.departments SET post_utme = 66, jamb_cutoff = 180
  WHERE name ILIKE '%Architecture%';

UPDATE public.departments SET post_utme = 58, jamb_cutoff = 160
  WHERE name ILIKE '%Building%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Environmental%');

UPDATE public.departments SET post_utme = 58, jamb_cutoff = 160
  WHERE name ILIKE '%Estate Management%';

UPDATE public.departments SET post_utme = 61, jamb_cutoff = 160
  WHERE name ILIKE '%Quantity Surveying%';

UPDATE public.departments SET post_utme = 57, jamb_cutoff = 160
  WHERE name ILIKE '%Surveying and Geoinformatics%';

UPDATE public.departments SET post_utme = 59, jamb_cutoff = 160
  WHERE name ILIKE '%Urban and Regional%';

-- ===== FACULTY OF EDUCATION =====
-- All Education programmes: Post-UTME 55-65 range, JAMB 160
UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Biology Education%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Education%');

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Chemistry Education%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Education%');

UPDATE public.departments SET post_utme = 56
  WHERE name ILIKE '%Mathematics Education%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Education%');

UPDATE public.departments SET post_utme = 54
  WHERE name ILIKE '%Physics Education%'
    AND faculty_id IN (SELECT id FROM public.faculties WHERE name ILIKE '%Education%');

UPDATE public.departments SET post_utme = 59
  WHERE name ILIKE '%Guidance And Counselling%';

UPDATE public.departments SET post_utme = 65
  WHERE name ILIKE '%Library And Information Science%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Health Education%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Human Kinetics%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Business Education%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Agricultural Education%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Educational Management%' OR name ILIKE '%Educational Technology%';

UPDATE public.departments SET post_utme = 55
  WHERE name ILIKE '%Economics Education%' OR name ILIKE '%English Language Education%'
     OR name ILIKE '%Primary Education%' OR name ILIKE '%Adult Education%';
