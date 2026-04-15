-- ============================================================
-- FUOYE Corrected Cut-off Marks & Department Data
-- Source: ecampus.fuoye.edu.ng/putme/cutoff (Official Portal)
-- Session: 2025/2026 Admission Screening
-- Maintained by: Ikeh Dominion — Tobix Technology
-- ============================================================

-- Clear and rebuild all faculties and departments from real portal data
DELETE FROM public.departments;
DELETE FROM public.faculties;

-- ===== FACULTIES (real names as listed on FUOYE portal) =====
INSERT INTO public.faculties (id, name, color_class, border_class, bg_class) VALUES
  (gen_random_uuid(), 'Faculty of Computing', 'text-cyan-400', 'border-cyan-400/20', 'bg-cyan-400/5'),
  (gen_random_uuid(), 'Faculty of Engineering', 'text-sky-400', 'border-sky-400/20', 'bg-sky-400/5'),
  (gen_random_uuid(), 'Faculty of Science', 'text-teal-400', 'border-teal-400/20', 'bg-teal-400/5'),
  (gen_random_uuid(), 'Faculty of Social Sciences', 'text-sky-300', 'border-sky-300/20', 'bg-sky-300/5'),
  (gen_random_uuid(), 'Faculty of Management Sciences', 'text-blue-400', 'border-blue-400/20', 'bg-blue-400/5'),
  (gen_random_uuid(), 'Faculty of Arts', 'text-indigo-400', 'border-indigo-400/20', 'bg-indigo-400/5'),
  (gen_random_uuid(), 'Faculty of Education', 'text-amber-400', 'border-amber-400/20', 'bg-amber-400/5'),
  (gen_random_uuid(), 'Faculty of Agriculture', 'text-green-400', 'border-green-400/20', 'bg-green-400/5'),
  (gen_random_uuid(), 'Faculty of Law', 'text-orange-400', 'border-orange-400/20', 'bg-orange-400/5'),
  (gen_random_uuid(), 'Faculty of Basic Medical Sciences', 'text-rose-400', 'border-rose-400/20', 'bg-rose-400/5'),
  (gen_random_uuid(), 'Faculty of Medicine', 'text-red-400', 'border-red-400/20', 'bg-red-400/5'),
  (gen_random_uuid(), 'Faculty of Pharmacy', 'text-pink-400', 'border-pink-400/20', 'bg-pink-400/5'),
  (gen_random_uuid(), 'Faculty of Communication and Media Studies', 'text-violet-400', 'border-violet-400/20', 'bg-violet-400/5'),
  (gen_random_uuid(), 'Faculty of Computer and Information Engineering', 'text-cyan-300', 'border-cyan-300/20', 'bg-cyan-300/5'),
  (gen_random_uuid(), 'Faculty of Environmental Design and Management', 'text-lime-400', 'border-lime-400/20', 'bg-lime-400/5');

-- ===== FACULTY OF COMPUTING =====
WITH fc AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Computing')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fc), 'Software Engineering', 180, 45, '5 years',
   'Software Developer, Mobile Developer, Web Engineer, Tech Lead, CTO',
   'The flagship computing programme at FUOYE. JAMB cut-off: 180. Produces industry-ready software engineers. Home to Ikeh Dominion, founder of Tobix Technology. UTME subjects: Physics (Major), Mathematics, Chemistry, Biology.'),
  ((SELECT id FROM fc), 'Cyber Security', 200, 50, '4 years',
   'Security Analyst, Penetration Tester, CISO, Digital Forensics Expert, SOC Analyst',
   'Addresses Nigeria''s growing cybersecurity needs. JAMB cut-off: 200. Covers ethical hacking, digital forensics, and network defence. UTME subjects: Physics (Major), Mathematics, Chemistry, Biology.'),
  ((SELECT id FROM fc), 'Data Science And Analytics', 160, 40, '4 years',
   'Data Scientist, Data Analyst, Business Intelligence Analyst, Machine Learning Engineer',
   'Combines statistics, programming, and domain knowledge to extract insights from large datasets. JAMB cut-off: 160. UTME subjects: Mathematics, Physics, Chemistry.');

-- ===== FACULTY OF ENGINEERING =====
WITH fe AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Engineering')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fe), 'Civil Engineering', 200, 50, '5 years',
   'Structural Engineer, Site Engineer, Urban Planner, Construction Manager',
   'Design and construction of infrastructure — roads, bridges, buildings, water systems. JAMB cut-off: 200. UTME subjects: Mathematics, Chemistry, Physics.'),
  ((SELECT id FROM fe), 'Computer Engineering', 200, 50, '5 years',
   'Hardware Developer, Embedded Systems Engineer, Firmware Engineer, IoT Developer',
   'Bridge between hardware and software — microprocessors, embedded systems, and digital circuits. JAMB cut-off: 200.'),
  ((SELECT id FROM fe), 'Electrical and Electronics Engineering', 200, 50, '5 years',
   'Electrical Engineer, Power Systems Engineer, Telecoms Engineer, Electronics Designer',
   'Covers power systems, telecommunications, electronic circuits, and control systems. JAMB cut-off: 200.'),
  ((SELECT id FROM fe), 'Mechanical Engineering', 200, 50, '5 years',
   'Mechanical Design Engineer, Manufacturing Engineer, Automotive Engineer, Maintenance Engineer',
   'Energy systems, thermodynamics, manufacturing, and mechanical design. JAMB cut-off: 200.'),
  ((SELECT id FROM fe), 'Mechatronics Engineering', 200, 50, '5 years',
   'Robotics Engineer, Automation Engineer, Control Systems Engineer, Product Designer',
   'Interdisciplinary combination of mechanical, electrical, and computer engineering. JAMB cut-off: 200.'),
  ((SELECT id FROM fe), 'Agricultural Engineering', 160, 40, '5 years',
   'Agricultural Engineer, Irrigation Specialist, Agro-processing Engineer, Extension Officer',
   'Engineering solutions for food production, agricultural machinery, and rural infrastructure. JAMB cut-off: 160.'),
  ((SELECT id FROM fe), 'Materials and Metallurgical Engineering', 160, 40, '5 years',
   'Metallurgist, Materials Scientist, Quality Control Engineer, Mining Engineer',
   'Study of metals, alloys, ceramics, composites — critical for manufacturing and construction. JAMB cut-off: 160.');

-- ===== FACULTY OF COMPUTER AND INFORMATION ENGINEERING =====
WITH fcie AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Computer and Information Engineering')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fcie), 'System Engineering', 160, 40, '5 years',
   'Systems Engineer, Network Engineer, IT Infrastructure Manager, Automation Engineer',
   'Covers integrated engineering of complex systems. JAMB cut-off: 160. UTME subjects: Physics (Major), Mathematics, Chemistry, Biology.'),
  ((SELECT id FROM fcie), 'Information and Communication Engineering', 160, 40, '5 years',
   'Telecoms Engineer, Network Designer, ICT Consultant, Signal Processing Engineer',
   'Focuses on communication systems, networking, and signal transmission. JAMB cut-off: 160.');

-- ===== FACULTY OF SCIENCE =====
WITH fs AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Science')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fs), 'Computer Science', 220, 55, '4 years',
   'Software Developer, Data Scientist, AI/ML Engineer, Systems Analyst, Researcher',
   'Broad computing science programme under the Faculty of Science. JAMB cut-off: 220. UTME subjects: Mathematics, Physics, Chemistry.'),
  ((SELECT id FROM fs), 'Mathematics', 160, 40, '4 years',
   'Data Analyst, Actuary, Finance, Statistician, Teacher',
   'Pure and applied mathematics. Strong foundation for finance, data science, and academia. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Statistics', 160, 40, '4 years',
   'Statistician, Data Analyst, Survey Researcher, Biostatistician',
   'Statistical methods, probability theory, and data analysis for research and industry. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Physics', 160, 40, '4 years',
   'Researcher, Telecoms Engineer, Radiation Physicist, Teacher',
   'Classical mechanics, electromagnetism, quantum physics, and applied physics. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Chemistry', 160, 40, '4 years',
   'Pharmaceutical Chemist, Oil & Gas Chemist, Research Scientist, Teacher',
   'Organic, inorganic, analytical, and physical chemistry. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Biochemistry', 190, 48, '4 years',
   'Pharmaceutical Researcher, Biotech Scientist, Lab Scientist, Medical Rep',
   'Chemical processes in living systems. JAMB cut-off: 190. Strong pathway into medicine, pharmacy, and biotechnology.'),
  ((SELECT id FROM fs), 'Industrial Chemistry', 160, 40, '4 years',
   'Industrial Chemist, Quality Control, Chemical Plant Operator, R&D Scientist',
   'Chemical processes at industrial scale — petrochemicals, polymer production, food processing. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Microbiology', 200, 50, '4 years',
   'Microbiologist, Lab Scientist, Public Health Officer, Pharma Researcher',
   'Study of microorganisms and their applications in medicine, food, and environment. JAMB cut-off: 200.'),
  ((SELECT id FROM fs), 'Geology', 160, 40, '4 years',
   'Geologist, Mining Engineer, Environmental Consultant, Oil & Gas Explorer',
   'Earth science, rock formations, mineral exploration, and environmental geology. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Geophysics', 160, 40, '4 years',
   'Geophysicist, Seismologist, Petroleum Geophysicist, Environmental Geophysicist',
   'Physical properties of the earth — seismic surveys, gravitational fields, and oil exploration. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Animal and Environmental Biology', 160, 40, '4 years',
   'Ecologist, Wildlife Conservationist, Environmental Consultant, Researcher',
   'Study of animals and environmental ecosystems, biodiversity, and conservation. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Plant Science And Biotechnology', 160, 40, '4 years',
   'Botanist, Agricultural Biotechnologist, Plant Breeder, Environmental Scientist',
   'Plant biology, genetics, and biotechnology applications in agriculture and medicine. JAMB cut-off: 160.'),
  ((SELECT id FROM fs), 'Environmental Management and Toxicology', 160, 40, '4 years',
   'Environmental Manager, Toxicologist, EIA Consultant, Health & Safety Officer',
   'Managing environmental resources, pollution control, and toxicological assessment. JAMB cut-off: 160.');

-- ===== FACULTY OF SOCIAL SCIENCES =====
WITH fss AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Social Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fss), 'Economics and Development Studies', 180, 45, '4 years',
   'Economist, Financial Analyst, Policy Analyst, Banker, Researcher',
   'Microeconomics, macroeconomics, development economics, and quantitative methods. JAMB cut-off: 180.'),
  ((SELECT id FROM fss), 'Political Science', 200, 50, '4 years',
   'Politician, Public Administrator, Diplomat, Policy Analyst, Journalist',
   'Political theory, governance, public policy, and international relations. JAMB cut-off: 200.'),
  ((SELECT id FROM fss), 'Sociology', 180, 45, '4 years',
   'Social Worker, HR Specialist, NGO Professional, Community Developer, Researcher',
   'Social structures, institutions, culture, and human behaviour in society. JAMB cut-off: 180.'),
  ((SELECT id FROM fss), 'Psychology', 160, 40, '4 years',
   'Psychologist, Counsellor, HR Specialist, Mental Health Worker, Researcher',
   'Human behaviour, cognition, and mental processes through scientific inquiry. JAMB cut-off: 160.'),
  ((SELECT id FROM fss), 'Criminology and Security Studies', 220, 55, '4 years',
   'Security Analyst, Police Officer, Prison Administrator, NGO Researcher, Intelligence Officer',
   'Crime prevention, criminal justice, national security, and conflict resolution. JAMB cut-off: 220.'),
  ((SELECT id FROM fss), 'Peace And Conflict Studies', 160, 40, '4 years',
   'Peacebuilder, Diplomat, NGO Officer, Conflict Mediator, Policy Analyst',
   'Conflict resolution, peacebuilding, negotiation, and international peacekeeping. JAMB cut-off: 160.'),
  ((SELECT id FROM fss), 'Demography and Social Statistics', 160, 40, '4 years',
   'Demographer, Population Researcher, Policy Analyst, Survey Statistician',
   'Population dynamics, census analysis, and demographic data for policy development. JAMB cut-off: 160.');

-- ===== FACULTY OF COMMUNICATION AND MEDIA STUDIES =====
WITH fcms AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Communication and Media Studies')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fcms), 'Mass Communication', 220, 55, '4 years',
   'Journalist, Media Producer, PR Specialist, Broadcaster, Social Media Manager',
   'Journalism, broadcasting, public relations, advertising, and digital media. JAMB cut-off: 220. UTME subjects: Literature in English (Major), Government, Commerce, Economics.'),
  ((SELECT id FROM fcms), 'Broadcasting', 160, 40, '4 years',
   'Broadcaster, TV/Radio Presenter, Media Producer, Podcast Host',
   'Television and radio production, digital broadcasting, and media communication. JAMB cut-off: 160.'),
  ((SELECT id FROM fcms), 'Public Relations', 160, 40, '4 years',
   'PR Specialist, Brand Manager, Corporate Communications Officer, Media Liaison',
   'Managing public perception, corporate communications, and stakeholder relations. JAMB cut-off: 160.');

-- ===== FACULTY OF MANAGEMENT SCIENCES =====
WITH fm AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Management Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fm), 'Accounting', 220, 55, '4 years',
   'Accountant, Auditor, Tax Consultant, Financial Manager, ICAN/ACCA Professional',
   'Financial accounting, auditing, taxation, and management accounting. JAMB cut-off: 220. Note: This is higher than many departments.'),
  ((SELECT id FROM fm), 'Finance', 180, 45, '4 years',
   'Banker, Financial Analyst, Investment Advisor, Treasury Manager',
   'Financial markets, banking operations, investment analysis, and monetary policy. JAMB cut-off: 180.'),
  ((SELECT id FROM fm), 'Business Administration', 200, 50, '4 years',
   'Business Manager, Entrepreneur, HR Manager, Marketing Manager, Operations Manager',
   'Broad management programme covering operations, marketing, HR, and business strategy. JAMB cut-off: 200.'),
  ((SELECT id FROM fm), 'Public Administration', 180, 45, '4 years',
   'Civil Servant, Government Administrator, Policy Analyst, Local Government Officer',
   'Public sector management, policy implementation, and government administration. JAMB cut-off: 180.');

-- ===== FACULTY OF ARTS =====
WITH fa AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Arts')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fa), 'English And Literary Studies', 200, 50, '4 years',
   'Journalist, Teacher, Content Writer, PR Specialist, Editor, Copywriter',
   'English language, literature, linguistics, and creative writing. JAMB cut-off: 200. UTME subjects: Literature in English (Major).'),
  ((SELECT id FROM fa), 'History And International Studies', 200, 50, '4 years',
   'Historian, Diplomat, Policy Analyst, Museum Curator, Academic Researcher',
   'Historical analysis, international relations, and global politics. JAMB cut-off: 200.'),
  ((SELECT id FROM fa), 'Linguistics and Languages', 180, 45, '4 years',
   'Linguist, Translator, Interpreter, Language Teacher, NLP Researcher',
   'Phonology, morphology, syntax, and indigenous Nigerian languages. JAMB cut-off: 180.'),
  ((SELECT id FROM fa), 'Theatre And Media Arts', 200, 50, '4 years',
   'Actor, Theatre Director, Media Artist, Drama Teacher, Film Producer',
   'Performing arts, theatre production, and media arts. JAMB cut-off: 200.'),
  ((SELECT id FROM fa), 'Philosophy', 160, 40, '4 years',
   'Philosopher, Ethicist, Policy Analyst, Lawyer, Academic Researcher',
   'Logic, ethics, metaphysics, and critical thinking. JAMB cut-off: 160.'),
  ((SELECT id FROM fa), 'Religious Studies', 160, 40, '4 years',
   'Religious Leader, Teacher, Counsellor, Social Worker, NGO Officer',
   'Comparative religion, Christian studies, Islamic studies, and African traditional religion. JAMB cut-off: 160.');

-- ===== FACULTY OF EDUCATION =====
WITH fed AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Education')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fed), 'Biology Education', 160, 40, '4 years', 'Biology Teacher, Curriculum Developer, Education Administrator', 'Teacher education combining pedagogy and biology science. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Mathematics Education', 160, 40, '4 years', 'Mathematics Teacher, Curriculum Developer, Educational Researcher', 'Teacher education combining pedagogy and mathematics. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'English Language Education', 160, 40, '4 years', 'English Teacher, Education Policy Researcher, School Administrator', 'Teacher education combining pedagogy and English language. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Chemistry Education', 160, 40, '4 years', 'Chemistry Teacher, Lab Instructor, Education Officer', 'Teacher education combining pedagogy and chemistry. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Physics Education', 160, 40, '4 years', 'Physics Teacher, Science Education Researcher, Curriculum Specialist', 'Teacher education combining pedagogy and physics. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Economics Education', 160, 40, '4 years', 'Economics Teacher, Education Policy Analyst, Career Counsellor', 'Teacher education combining pedagogy and economics. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Educational Management', 160, 40, '4 years', 'School Principal, Education Officer, Policy Administrator, Academic Director', 'School leadership, education policy, and institutional management. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Guidance And Counselling', 160, 40, '4 years', 'School Counsellor, Career Advisor, Psychologist, NGO Welfare Officer', 'Student welfare, career guidance, and psychosocial counselling. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Health Education', 160, 40, '4 years', 'Health Educator, Public Health Officer, Community Health Worker', 'Health promotion, disease prevention, and community health education. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Human Kinetics', 160, 40, '4 years', 'PE Teacher, Sports Coach, Fitness Trainer, Sports Administrator', 'Physical education, sports science, and kinesiology. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Library And Information Science', 160, 40, '4 years', 'Librarian, Information Manager, Archivist, Knowledge Manager', 'Library systems, information management, and digital archiving. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Agricultural Education', 160, 40, '4 years', 'Agricultural Teacher, Extension Officer, Rural Development Specialist', 'Teacher education for agricultural science in secondary schools. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Business Education', 160, 40, '4 years', 'Business Studies Teacher, Entrepreneurship Trainer, Commerce Teacher', 'Teacher education covering business studies, commerce, and entrepreneurship. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Adult Education', 160, 40, '4 years', 'Adult Educator, Literacy Coordinator, Community Development Officer, NGO Trainer', 'Non-formal education, adult literacy programmes, and lifelong learning. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Educational Technology', 160, 40, '4 years', 'EdTech Specialist, Instructional Designer, E-learning Developer, Curriculum Developer', 'Integration of technology in teaching and learning. JAMB cut-off: 160.'),
  ((SELECT id FROM fed), 'Primary Education', 160, 40, '4 years', 'Primary School Teacher, Early Childhood Educator, Curriculum Developer', 'Teaching methodology and content for primary school education. JAMB cut-off: 160.');

-- ===== FACULTY OF AGRICULTURE =====
WITH fag AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Agriculture')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fag), 'Agricultural Economics And Extension', 160, 40, '4 years', 'Agricultural Economist, Extension Officer, Farm Business Analyst, NGO Agricultural Advisor', 'Farm economics, rural development, and agricultural extension services. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Animal Production And Health', 160, 40, '4 years', 'Animal Scientist, Livestock Farmer, Veterinary Support Officer, Feed Mill Manager', 'Animal nutrition, breeding, production, and management. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Crop Science and Horticulture', 160, 40, '4 years', 'Agronomist, Crop Scientist, Farm Manager, Agricultural Researcher', 'Crop production, soil management, and sustainable farming practices. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Food Science And Technology', 180, 45, '4 years', 'Food Technologist, Quality Control Officer, Food Production Manager, R&D Scientist', 'Food processing, preservation, safety, and quality control. JAMB cut-off: 180.'),
  ((SELECT id FROM fag), 'Fisheries And Aquaculture', 160, 40, '4 years', 'Fisheries Officer, Aquaculture Farmer, Marine Biologist, Fish Processing Manager', 'Fish production, aquatic resources management, and aquaculture technology. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Hospitality And Tourism Management', 160, 40, '4 years', 'Hotel Manager, Tourism Officer, Event Planner, Catering Manager', 'Hotel management, tourism planning, and catering operations. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Soil Science And Land Resources Management', 160, 40, '4 years', 'Soil Scientist, Environmental Consultant, Fertilizer Specialist, Land Evaluator', 'Soil composition, fertility, classification, and land use management. JAMB cut-off: 160.'),
  ((SELECT id FROM fag), 'Water Resources Management And Agrometeorology', 160, 40, '4 years', 'Irrigation Specialist, Agro-Meteorologist, Water Resources Manager, Climate Researcher', 'Water management in agriculture, irrigation engineering, and climate impact on farming. JAMB cut-off: 160.');

-- ===== FACULTY OF LAW =====
WITH fl AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Law')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fl), 'Law (LLB)', 260, 65, '5 years',
   'Barrister & Solicitor, Legal Consultant, Judge, Corporate Lawyer, Human Rights Lawyer',
   'The most competitive programme at FUOYE. JAMB cut-off: 260 — the highest on campus. Covers criminal, civil, commercial, and constitutional law. Must proceed to Law School after graduation. UTME subjects: Literature in English (Major), Government, Yoruba/Igbo/Hausa.');

-- ===== FACULTY OF BASIC MEDICAL SCIENCES =====
WITH fbms AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Basic Medical Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fbms), 'Anatomy', 180, 45, '4 years', 'Anatomist, Medical Researcher, Lab Scientist, Anatomy Lecturer', 'Study of the structure of the human body. JAMB cut-off: 180. UTME subjects: Physics, Chemistry, Biology.'),
  ((SELECT id FROM fbms), 'Medical Laboratory Science', 240, 60, '4 years', 'Medical Lab Scientist, Clinical Lab Analyst, Lab Manager, Biomedical Researcher', 'Laboratory diagnosis of diseases. JAMB cut-off: 240. Highly competitive.'),
  ((SELECT id FROM fbms), 'Nursing', 250, 63, '4 years', 'Registered Nurse, Midwife, ICU Nurse, Community Health Nurse, Nursing Officer', 'Clinical nursing practice, patient care, and healthcare delivery. JAMB cut-off: 250. Second highest on campus.'),
  ((SELECT id FROM fbms), 'Physiology', 180, 45, '4 years', 'Physiologist, Biomedical Researcher, Exercise Physiologist, Academic Researcher', 'Study of body function and physiological processes. JAMB cut-off: 180.'),
  ((SELECT id FROM fbms), 'Radiography and Radiation Science', 220, 55, '4 years', 'Radiographer, Radiologist, Medical Imaging Specialist, Nuclear Medicine Technologist', 'Medical imaging, radiation therapy, and diagnostic radiology. JAMB cut-off: 220.');

-- ===== FACULTY OF MEDICINE =====
WITH fmed AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Medicine')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fmed), 'Medicine and Surgery', 270, 68, '6 years',
   'Medical Doctor, Surgeon, Physician, Specialist Consultant, Researcher',
   'The highest JAMB cut-off at FUOYE: 270. Training in clinical medicine, surgery, and patient care across all major specialties. Highly competitive and demanding. 6-year programme plus house job.');

-- ===== FACULTY OF PHARMACY =====
WITH fph AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Pharmacy')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fph), 'Doctor of Pharmacy', 240, 60, '5 years',
   'Pharmacist, Clinical Pharmacist, Drug Researcher, Hospital Pharmacist, Pharmaceutical Scientist',
   'Advanced pharmacy programme (PharmD). JAMB cut-off: 240. Covers drug discovery, clinical pharmacology, pharmaceutical chemistry, and patient pharmaceutical care.');

-- ===== FACULTY OF ENVIRONMENTAL DESIGN AND MANAGEMENT =====
WITH fedm AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Environmental Design and Management')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fedm), 'Architecture', 180, 45, '5 years', 'Architect, Urban Designer, Structural Consultant, Interior Architect', 'Design of buildings and built environments. JAMB cut-off: 180. UTME subjects: Physics, Mathematics.'),
  ((SELECT id FROM fedm), 'Building', 160, 40, '5 years', 'Building Engineer, Construction Manager, Site Engineer, Quantity Estimator', 'Construction technology, building management, and project supervision. JAMB cut-off: 160.'),
  ((SELECT id FROM fedm), 'Estate Management', 160, 40, '4 years', 'Estate Surveyor, Property Manager, Real Estate Developer, Land Economist', 'Real estate development, property valuation, and land management. JAMB cut-off: 160.'),
  ((SELECT id FROM fedm), 'Quantity Surveying', 160, 40, '5 years', 'Quantity Surveyor, Cost Estimator, Procurement Officer, Project Manager', 'Construction cost planning, contract management, and project economics. JAMB cut-off: 160.'),
  ((SELECT id FROM fedm), 'Surveying and Geoinformatics', 160, 40, '5 years', 'Land Surveyor, GIS Analyst, Cartographer, Remote Sensing Specialist', 'Spatial data collection, geographic information systems, and land mapping. JAMB cut-off: 160.'),
  ((SELECT id FROM fedm), 'Urban and Regional Planning', 160, 40, '4 years', 'Urban Planner, Regional Developer, Town Planner, GIS Consultant', 'City planning, land use management, and regional development. JAMB cut-off: 160.');
