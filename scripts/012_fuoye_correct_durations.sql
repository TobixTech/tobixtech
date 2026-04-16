-- 012_fuoye_correct_durations.sql
-- Fix programme durations using NUC standards + FUOYE portal data
-- Source: ecampus.fuoye.edu.ng/putme/cutoff (official 2025/2026)
-- Key corrections:
--   Software Engineering: 5 → 4 years (B.Sc., confirmed by user + NUC)
--   Doctor of Pharmacy: programme name corrected, 5 years (Pharm.D)
--   Architecture: 6 → 5 years (B.Arch, NUC standard)
--   All B.Sc. Computing (non-Engineering): 4 years
--   Engineering programmes: remain 5 years (NUC standard for all Engineering)
--   Medicine and Surgery: remains 6 years (MBBS)
--   Law: remains 5 years (LLB)
--   Education: all 4 years (B.Ed.)

-- ============================================================
-- FACULTY OF COMPUTING (all B.Sc. = 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'software engineering',
  'cyber security',
  'data science and analytic',
  'data science and analytics'
);

-- ============================================================
-- FACULTY OF ENGINEERING (all 5 years — NUC standard)
-- ============================================================
UPDATE departments SET duration = 5
WHERE LOWER(name) IN (
  'civil engineering',
  'computer engineering',
  'electrical and electronics engineering',
  'mechanical engineering',
  'mechatronics engineering',
  'agricultural engineering',
  'materials and metallurgical engineering'
);

-- ============================================================
-- FACULTY OF COMPUTER AND INFORMATION ENGINEERING (5 years)
-- ============================================================
UPDATE departments SET duration = 5
WHERE LOWER(name) IN (
  'system engineering',
  'information and communication engineering'
);

-- ============================================================
-- FACULTY OF SCIENCE (all B.Sc. = 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'computer science',
  'biochemistry',
  'microbiology',
  'chemistry',
  'industrial chemistry',
  'mathematics',
  'statistics',
  'physics',
  'geology',
  'geophysics',
  'animal and environmental biology',
  'plant science and biotechnology',
  'environmental management and toxicology'
);

-- ============================================================
-- FACULTY OF BASIC MEDICAL SCIENCES (all B.Sc. = 4 years)
-- (Nursing is 4 years B.Sc. Nursing, MLS is 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'anatomy',
  'physiology',
  'medical laboratory science',
  'nursing',
  'nursing science',
  'radiography and radiation science'
);

-- ============================================================
-- FACULTY OF MEDICINE (MBBS = 6 years — confirmed)
-- ============================================================
UPDATE departments SET duration = 6
WHERE LOWER(name) IN (
  'medicine and surgery'
);

-- ============================================================
-- FACULTY OF PHARMACY (Pharm.D = 5 years; fix name to "Doctor of Pharmacy")
-- ============================================================
UPDATE departments SET duration = 5, name = 'Doctor of Pharmacy (Pharm.D)'
WHERE LOWER(name) IN (
  'pharmacy',
  'doctor of pharmacy'
);

-- ============================================================
-- FACULTY OF LAW (LLB = 5 years)
-- ============================================================
UPDATE departments SET duration = 5
WHERE LOWER(name) = 'law';

-- ============================================================
-- FACULTY OF ARTS (all B.A. = 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'english and literary studies',
  'history and international studies',
  'linguistics and languages',
  'theatre and media arts',
  'philosophy',
  'religious studies'
);

-- ============================================================
-- FACULTY OF SOCIAL SCIENCES (all B.Sc. = 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'criminology and security studies',
  'demography and social statistics',
  'economics and development studies',
  'peace and conflict studies',
  'political science',
  'psychology',
  'sociology'
);

-- ============================================================
-- FACULTY OF COMMUNICATION AND MEDIA STUDIES (all 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'mass communication',
  'broadcasting',
  'public relations',
  'journalism'
);

-- ============================================================
-- FACULTY OF MANAGEMENT SCIENCES (all 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'accounting',
  'finance',
  'business administration',
  'public administration'
);

-- ============================================================
-- FACULTY OF AGRICULTURE (all 4 years — B.Agric)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'agricultural economics and extension',
  'animal production and health',
  'crop science and horticulture',
  'fisheries and aquaculture',
  'food science and technology',
  'hospitality and tourism management',
  'soil science and land resources management',
  'water resources management and agrometeorology',
  'crop production and soil science',
  'animal production and aquaculture'
);

-- ============================================================
-- FACULTY OF ENVIRONMENTAL DESIGN AND MANAGEMENT
-- Architecture = 5 years (B.Arch, NUC), rest = 4 years
-- ============================================================
UPDATE departments SET duration = 5
WHERE LOWER(name) = 'architecture';

UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'building',
  'estate management',
  'quantity surveying',
  'surveying and geoinformatics',
  'urban and regional planning',
  'urban and regional planing'
);

-- ============================================================
-- FACULTY OF EDUCATION (all B.Ed. = 4 years)
-- ============================================================
UPDATE departments SET duration = 4
WHERE LOWER(name) IN (
  'agricultural education',
  'biology education',
  'chemistry education',
  'mathematics education',
  'physics education',
  'educational technology',
  'business education',
  'educational management',
  'economics education',
  'english language education',
  'library and information science',
  'human kinetics',
  'guidance and counselling',
  'adult education',
  'health education',
  'primary education'
);

-- Verify corrections
SELECT f.name AS faculty, d.name AS department, d.jamb_cutoff, d.post_utme AS screening, d.duration
FROM departments d
JOIN faculties f ON f.id = d.faculty_id
ORDER BY f.name, d.name;
