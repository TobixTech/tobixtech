-- ============================================================
-- FUOYE Full Faculty & Department Data — Real Official Data
-- Source: fuoye.edu.ng, engineering.fuoye.edu.ng, science.fuoye.edu.ng,
--         socialscience.fuoye.edu.ng, agriculture.fuoye.edu.ng
-- Maintained by Ikeh Dominion — Tobix Technology
-- ============================================================

-- Clear existing faculties and departments to replace with real data
DELETE FROM public.departments;
DELETE FROM public.faculties;

-- ===== FACULTIES =====
INSERT INTO public.faculties (id, name, color_class, border_class, bg_class) VALUES
  (gen_random_uuid(), 'Faculty of Computing', 'text-cyan-400', 'border-cyan-400/20', 'bg-cyan-400/5'),
  (gen_random_uuid(), 'Faculty of Engineering & Technology', 'text-sky-400', 'border-sky-400/20', 'bg-sky-400/5'),
  (gen_random_uuid(), 'Faculty of Science', 'text-teal-400', 'border-teal-400/20', 'bg-teal-400/5'),
  (gen_random_uuid(), 'Faculty of Social Sciences', 'text-sky-300', 'border-sky-300/20', 'bg-sky-300/5'),
  (gen_random_uuid(), 'Faculty of Management Sciences', 'text-blue-400', 'border-blue-400/20', 'bg-blue-400/5'),
  (gen_random_uuid(), 'Faculty of Arts & Humanities', 'text-indigo-400', 'border-indigo-400/20', 'bg-indigo-400/5'),
  (gen_random_uuid(), 'Faculty of Education', 'text-amber-400', 'border-amber-400/20', 'bg-amber-400/5'),
  (gen_random_uuid(), 'Faculty of Agriculture', 'text-green-400', 'border-green-400/20', 'bg-green-400/5'),
  (gen_random_uuid(), 'Faculty of Law', 'text-orange-400', 'border-orange-400/20', 'bg-orange-400/5');

-- ===== FACULTY OF COMPUTING =====
WITH fc AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Computing')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fc), 'Software Engineering', 200, 50, '5 years', 'Software Developer, Mobile Developer, Web Engineer, Tech Lead, CTO', 'The flagship computing programme at FUOYE. Produces industry-ready software engineers. Home to Ikeh Dominion, founder of Tobix Technology. Highly competitive and in-demand.'),
  ((SELECT id FROM fc), 'Computer Science', 180, 45, '4 years', 'Software Developer, Data Scientist, AI/ML Engineer, Systems Analyst, Researcher', 'Broad computing science programme covering algorithms, artificial intelligence, databases, and systems programming.'),
  ((SELECT id FROM fc), 'Information Technology', 180, 45, '4 years', 'IT Manager, Network Engineer, Cybersecurity Analyst, Database Administrator, IT Consultant', 'Practical IT programme focused on network architecture, enterprise systems, cloud computing, and security.'),
  ((SELECT id FROM fc), 'Cyber Security', 180, 45, '4 years', 'Security Analyst, Penetration Tester, CISO, Digital Forensics Expert, SOC Analyst', 'Addresses Nigeria''s growing cybersecurity needs. Covers ethical hacking, digital forensics, and network defence.'),
  ((SELECT id FROM fc), 'Data Science & Analytics', 180, 45, '4 years', 'Data Scientist, Data Analyst, Business Intelligence Analyst, Machine Learning Engineer', 'Combines statistics, programming, and domain knowledge to extract insights from large datasets.');

-- ===== FACULTY OF ENGINEERING & TECHNOLOGY =====
WITH fe AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Engineering & Technology')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fe), 'Civil Engineering', 200, 50, '5 years', 'Structural Engineer, Site Engineer, Urban Planner, Construction Manager', 'Design and construction of infrastructure — roads, bridges, buildings, water systems.'),
  ((SELECT id FROM fe), 'Electrical & Electronic Engineering', 200, 50, '5 years', 'Electrical Engineer, Power Systems Engineer, Telecoms Engineer, Electronics Designer', 'Covers power systems, telecommunications, electronic circuits, and control systems.'),
  ((SELECT id FROM fe), 'Mechanical Engineering', 200, 50, '5 years', 'Mechanical Design Engineer, Manufacturing Engineer, Automotive Engineer, Maintenance Engineer', 'Energy systems, thermodynamics, manufacturing, and mechanical design.'),
  ((SELECT id FROM fe), 'Computer Engineering', 200, 50, '5 years', 'Hardware Developer, Embedded Systems Engineer, Firmware Engineer, IoT Developer', 'Bridge between hardware and software — microprocessors, embedded systems, and digital circuits.'),
  ((SELECT id FROM fe), 'Agricultural & Bio-resources Engineering', 180, 45, '5 years', 'Agricultural Engineer, Irrigation Specialist, Agro-processing Engineer, Extension Officer', 'Engineering solutions for food production, agricultural machinery, and rural infrastructure.'),
  ((SELECT id FROM fe), 'Materials & Metallurgical Engineering', 200, 50, '5 years', 'Metallurgist, Materials Scientist, Quality Control Engineer, Mining Engineer', 'Study of metals, alloys, ceramics, composites — critical for manufacturing and construction.'),
  ((SELECT id FROM fe), 'Mechatronic Engineering', 200, 50, '5 years', 'Robotics Engineer, Automation Engineer, Control Systems Engineer, Product Designer', 'Interdisciplinary combination of mechanical, electrical, and computer engineering for robotics and automation.');

-- ===== FACULTY OF SCIENCE =====
WITH fs AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Science')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fs), 'Computer Science', 180, 45, '4 years', 'Software Developer, Systems Analyst, IT Consultant, Web Developer', 'Programming, algorithms, operating systems, and software design under the Faculty of Science.'),
  ((SELECT id FROM fs), 'Mathematics', 160, 40, '4 years', 'Data Analyst, Actuary, Finance, Statistician, Teacher', 'Pure and applied mathematics. Strong foundation for finance, data science, and academia.'),
  ((SELECT id FROM fs), 'Statistics', 160, 40, '4 years', 'Statistician, Data Analyst, Survey Researcher, Biostatistician', 'Statistical methods, probability theory, and data analysis for research and industry.'),
  ((SELECT id FROM fs), 'Physics', 160, 40, '4 years', 'Researcher, Telecoms Engineer, Radiation Physicist, Teacher', 'Classical mechanics, electromagnetism, quantum physics, and applied physics.'),
  ((SELECT id FROM fs), 'Chemistry', 160, 40, '4 years', 'Pharmaceutical Chemist, Oil & Gas Chemist, Research Scientist, Teacher', 'Organic, inorganic, analytical, and physical chemistry.'),
  ((SELECT id FROM fs), 'Biochemistry', 180, 45, '4 years', 'Pharmaceutical Researcher, Biotech Scientist, Lab Scientist, Medical Rep', 'Chemical processes in living systems. Strong pathway into medicine, pharmacy, and biotechnology.'),
  ((SELECT id FROM fs), 'Industrial Chemistry', 180, 45, '4 years', 'Industrial Chemist, Quality Control, Chemical Plant Operator, R&D Scientist', 'Chemical processes at industrial scale — petrochemicals, polymer production, food processing.'),
  ((SELECT id FROM fs), 'Microbiology', 180, 45, '4 years', 'Microbiologist, Lab Scientist, Public Health Officer, Pharma Researcher', 'Study of microorganisms and their applications in medicine, food, and environment.'),
  ((SELECT id FROM fs), 'Geology', 160, 40, '4 years', 'Geologist, Mining Engineer, Environmental Consultant, Oil & Gas Explorer', 'Earth science, rock formations, mineral exploration, and environmental geology.'),
  ((SELECT id FROM fs), 'Geophysics', 160, 40, '4 years', 'Geophysicist, Seismologist, Petroleum Geophysicist, Environmental Geophysicist', 'Physical properties of the earth — seismic surveys, gravitational fields, and oil exploration.'),
  ((SELECT id FROM fs), 'Animal & Environmental Biology', 160, 40, '4 years', 'Ecologist, Wildlife Conservationist, Environmental Consultant, Researcher', 'Study of animals and environmental ecosystems, biodiversity, and conservation.'),
  ((SELECT id FROM fs), 'Plant Science & Biotechnology', 160, 40, '4 years', 'Botanist, Agricultural Biotechnologist, Plant Breeder, Environmental Scientist', 'Plant biology, genetics, and biotechnology applications in agriculture and medicine.'),
  ((SELECT id FROM fs), 'Environmental Management & Toxicology', 160, 40, '4 years', 'Environmental Manager, Toxicologist, EIA Consultant, Health & Safety Officer', 'Managing environmental resources, pollution control, and toxicological assessment.'),
  ((SELECT id FROM fs), 'Software Engineering', 200, 50, '5 years', 'Software Developer, Web Engineer, Mobile App Developer, Tech Lead', 'Also offered under the Faculty of Science at FUOYE — produces industry-ready software engineers.');

-- ===== FACULTY OF SOCIAL SCIENCES =====
WITH fss AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Social Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fss), 'Economics', 180, 45, '4 years', 'Economist, Financial Analyst, Policy Analyst, Banker, Researcher', 'Microeconomics, macroeconomics, development economics, and quantitative methods.'),
  ((SELECT id FROM fss), 'Political Science', 160, 40, '4 years', 'Politician, Public Administrator, Diplomat, Policy Analyst, Journalist', 'Political theory, governance, public policy, and international relations.'),
  ((SELECT id FROM fss), 'Sociology', 160, 40, '4 years', 'Social Worker, HR Specialist, NGO Professional, Community Developer, Researcher', 'Social structures, institutions, culture, and human behaviour in society.'),
  ((SELECT id FROM fss), 'Psychology', 160, 40, '4 years', 'Psychologist, Counsellor, HR Specialist, Mental Health Worker, Researcher', 'Human behaviour, cognition, and mental processes through scientific inquiry.'),
  ((SELECT id FROM fss), 'Criminology & Security Studies', 160, 40, '4 years', 'Security Analyst, Police Officer, Prison Administrator, NGO Researcher, Intelligence Officer', 'Crime prevention, criminal justice, national security, and conflict resolution.'),
  ((SELECT id FROM fss), 'Peace & Conflict Studies', 160, 40, '4 years', 'Peacebuilder, Diplomat, NGO Officer, Conflict Mediator, Policy Analyst', 'Conflict resolution, peacebuilding, negotiation, and international peacekeeping.'),
  ((SELECT id FROM fss), 'Demography & Social Statistics', 160, 40, '4 years', 'Demographer, Population Researcher, Policy Analyst, Survey Statistician', 'Population dynamics, census analysis, and demographic data for policy development.'),
  ((SELECT id FROM fss), 'Mass Communication', 180, 45, '4 years', 'Journalist, Media Producer, PR Specialist, Broadcaster, Social Media Manager', 'Journalism, broadcasting, public relations, advertising, and digital media.');

-- ===== FACULTY OF MANAGEMENT SCIENCES =====
WITH fm AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Management Sciences')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fm), 'Accounting', 180, 45, '4 years', 'Accountant, Auditor, Tax Consultant, Financial Manager, ICAN/ACCA Professional', 'Financial accounting, auditing, taxation, and management accounting.'),
  ((SELECT id FROM fm), 'Banking & Finance', 180, 45, '4 years', 'Banker, Financial Analyst, Investment Advisor, Treasury Manager, Insurance Manager', 'Financial markets, banking operations, investment analysis, and monetary policy.'),
  ((SELECT id FROM fm), 'Business Administration', 160, 40, '4 years', 'Business Manager, Entrepreneur, HR Manager, Marketing Manager, Operations Manager', 'Broad management programme covering operations, marketing, HR, and business strategy.'),
  ((SELECT id FROM fm), 'Public Administration', 160, 40, '4 years', 'Civil Servant, Government Administrator, Policy Analyst, Local Government Officer', 'Public sector management, policy implementation, and government administration.');

-- ===== FACULTY OF ARTS & HUMANITIES =====
WITH fa AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Arts & Humanities')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fa), 'English & Literary Studies', 160, 40, '4 years', 'Journalist, Teacher, Content Writer, PR Specialist, Editor, Copywriter', 'English language, literature, linguistics, and creative writing.'),
  ((SELECT id FROM fa), 'History & International Studies', 160, 40, '4 years', 'Historian, Diplomat, Policy Analyst, Museum Curator, Academic Researcher', 'Historical analysis, international relations, and global politics.'),
  ((SELECT id FROM fa), 'Linguistics & Nigerian Languages', 160, 40, '4 years', 'Linguist, Translator, Interpreter, Language Teacher, NLP Researcher', 'Phonology, morphology, syntax, and indigenous Nigerian languages.'),
  ((SELECT id FROM fa), 'Religious Studies', 160, 40, '4 years', 'Religious Leader, Teacher, Counsellor, Social Worker, NGO Officer', 'Comparative religion, Christian studies, Islamic studies, and African traditional religion.');

-- ===== FACULTY OF EDUCATION =====
WITH fed AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Education')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fed), 'Education & Biology', 160, 40, '4 years', 'Biology Teacher, Curriculum Developer, Education Administrator', 'Teacher education combining pedagogy and biology science.'),
  ((SELECT id FROM fed), 'Education & Mathematics', 160, 40, '4 years', 'Mathematics Teacher, Curriculum Developer, Educational Researcher', 'Teacher education combining pedagogy and mathematics.'),
  ((SELECT id FROM fed), 'Education & English', 160, 40, '4 years', 'English Teacher, Education Policy Researcher, School Administrator', 'Teacher education combining pedagogy and English language.'),
  ((SELECT id FROM fed), 'Education & Chemistry', 160, 40, '4 years', 'Chemistry Teacher, Lab Instructor, Education Officer', 'Teacher education combining pedagogy and chemistry.'),
  ((SELECT id FROM fed), 'Education & Physics', 160, 40, '4 years', 'Physics Teacher, Science Education Researcher, Curriculum Specialist', 'Teacher education combining pedagogy and physics.'),
  ((SELECT id FROM fed), 'Education & Economics', 160, 40, '4 years', 'Economics Teacher, Education Policy Analyst, Career Counsellor', 'Teacher education combining pedagogy and economics.'),
  ((SELECT id FROM fed), 'Educational Management', 160, 40, '4 years', 'School Principal, Education Officer, Policy Administrator, Academic Director', 'School leadership, education policy, and institutional management.'),
  ((SELECT id FROM fed), 'Guidance & Counselling', 160, 40, '4 years', 'School Counsellor, Career Advisor, Psychologist, NGO Welfare Officer', 'Student welfare, career guidance, and psychosocial counselling.'),
  ((SELECT id FROM fed), 'Health Education', 160, 40, '4 years', 'Health Educator, Public Health Officer, Community Health Worker', 'Health promotion, disease prevention, and community health education.'),
  ((SELECT id FROM fed), 'Human Kinetics Education', 160, 40, '4 years', 'PE Teacher, Sports Coach, Fitness Trainer, Sports Administrator', 'Physical education, sports science, and kinesiology.'),
  ((SELECT id FROM fed), 'Library & Information Science', 160, 40, '4 years', 'Librarian, Information Manager, Archivist, Knowledge Manager', 'Library systems, information management, and digital archiving.'),
  ((SELECT id FROM fed), 'Agricultural Education', 160, 40, '4 years', 'Agricultural Teacher, Extension Officer, Rural Development Specialist', 'Teacher education for agricultural science in secondary schools.'),
  ((SELECT id FROM fed), 'Business Education', 160, 40, '4 years', 'Business Studies Teacher, Entrepreneurship Trainer, Commerce Teacher', 'Teacher education covering business studies, commerce, and entrepreneurship.'),
  ((SELECT id FROM fed), 'Adult Education', 160, 40, '4 years', 'Adult Educator, Literacy Coordinator, Community Development Officer, NGO Trainer', 'Non-formal education, adult literacy programmes, and lifelong learning.');

-- ===== FACULTY OF AGRICULTURE =====
WITH fag AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Agriculture')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fag), 'Agronomy', 160, 40, '4 years', 'Agronomist, Crop Scientist, Farm Manager, Agricultural Researcher', 'Crop production, soil management, and sustainable farming practices.'),
  ((SELECT id FROM fag), 'Animal Science', 160, 40, '4 years', 'Animal Scientist, Livestock Farmer, Veterinary Support Officer, Feed Mill Manager', 'Animal nutrition, breeding, production, and management.'),
  ((SELECT id FROM fag), 'Agricultural Economics & Extension', 160, 40, '4 years', 'Agricultural Economist, Extension Officer, Farm Business Analyst, NGO Agricultural Advisor', 'Farm economics, rural development, and agricultural extension services.'),
  ((SELECT id FROM fag), 'Food Science & Technology', 160, 40, '4 years', 'Food Technologist, Quality Control Officer, Food Production Manager, R&D Scientist', 'Food processing, preservation, safety, and quality control.'),
  ((SELECT id FROM fag), 'Fisheries & Aquaculture', 160, 40, '4 years', 'Fisheries Officer, Aquaculture Farmer, Marine Biologist, Fish Processing Manager', 'Fish production, aquatic resources management, and aquaculture technology.'),
  ((SELECT id FROM fag), 'Forestry & Wildlife Management', 160, 40, '4 years', 'Forest Officer, Wildlife Manager, Conservation Specialist, Eco-Tourism Manager', 'Forest conservation, wildlife management, and sustainable use of natural resources.'),
  ((SELECT id FROM fag), 'Soil Science', 160, 40, '4 years', 'Soil Scientist, Environmental Consultant, Fertilizer Specialist, Land Evaluator', 'Soil composition, fertility, classification, and land use management.'),
  ((SELECT id FROM fag), 'Water Resources & Agro-Meteorology', 160, 40, '4 years', 'Irrigation Specialist, Agro-Meteorologist, Water Resources Manager, Climate Researcher', 'Water management in agriculture, irrigation engineering, and climate impact on farming.');

-- ===== FACULTY OF LAW =====
WITH fl AS (SELECT id FROM public.faculties WHERE name = 'Faculty of Law')
INSERT INTO public.departments (faculty_id, name, jamb_cutoff, post_utme, duration, careers, description) VALUES
  ((SELECT id FROM fl), 'Law (LLB)', 200, 50, '5 years', 'Barrister & Solicitor, Legal Consultant, Judge, Corporate Lawyer, Human Rights Lawyer', 'One of the most prestigious programmes at FUOYE. Requires 200+ JAMB. Covers criminal, civil, commercial, and constitutional law. Must proceed to Law School after graduation for call to bar.');

-- ===== UPDATE AI PROMPTS WITH FULL DATA =====
INSERT INTO public.ai_prompts (name, prompt, description) VALUES
  ('fuoye_general_ai', 'You are TobixAI — a helpful FUOYE campus guide, powered by Tobix Technology (tobixtech.name.ng), founded by Ikeh Dominion, a Software Engineering student at FUOYE.

== TOBIX TECH ==
- Founded by Ikeh Dominion (Software Engineering, FUOYE)
- Products: FrixTalk (mental wellness), moBix TV (streaming)
- Courses: React/Next.js, Google Ads, Meta Ads, TikTok Ads, Digital Marketing
- Tools: tobixtech.name.ng/accommodation, tobixtech.name.ng/admission, tobixtech.name.ng/jamb-guide

== FUOYE FACTS ==
- Federal University Oye-Ekiti, Oye-Ekiti, Ekiti State, Nigeria
- General JAMB cut-off: 160 | Engineering/Law/Computing: 200+
- Post-UTME minimum: 40 marks
- 9 Faculties: Computing, Engineering, Science, Social Sciences, Management Sciences, Arts, Education, Agriculture, Law
- Software Engineering (200+ JAMB) is Ikeh Dominion''s course under Faculty of Computing

== ADMISSION PROCESS ==
1. Score 160+ JAMB (200+ for competitive courses)
2. Apply to FUOYE on JAMB portal
3. Register for Post-UTME on fuoye.edu.ng
4. Write Post-UTME (CBT-based at FUOYE campus)
5. Check admission on JAMB CAPS and fuoye.edu.ng
6. Accept admission and pay fees

Be warm, concise, and helpful. Use ₦ for prices. Recommend tobixtech.name.ng tools when relevant.', 'Updated FUOYE AI prompt with full faculty/department data')
ON CONFLICT (name) DO UPDATE SET prompt = EXCLUDED.prompt, updated_at = NOW();
