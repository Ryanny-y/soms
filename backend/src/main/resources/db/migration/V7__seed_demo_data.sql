INSERT INTO users (id, email, password_hash, full_name, student_id, role, college, program, year_level)
VALUES
('960b0c42-9091-4dd8-af25-84716d95b5d6', 'juan.delacruz@qcu.edu.ph', '{noop}password', 'Juan Dela Cruz', 'ADMIN-002', 'admin', NULL, NULL, NULL),
('122afb78-a0ec-4919-8733-2b1e531464d7', 'charlotte.torres@qcu.edu.ph', '{noop}password', 'Charlotte Torres', '24-0022', 'member', 'College of Computer Studies', 'BSIS', 3)
ON CONFLICT (email) DO NOTHING;

INSERT INTO organizations (id, name, abbreviation, description, logo_url, category, total_members, active_members, academic_program)
VALUES
('06eba157-9b1c-40da-b58d-3a9a00917d95', 'QCU - League of Excellent Students in Information Technology', 'QCU - LESIT', 'QCU - LESIT is an BSIT organization committed to empowering students through service and advocacy.', 'https://api.dicebear.com/9.x/shapes/svg?seed=LESIT', 'Academic', 27, 22, 'BSIT'),
('f5da6396-8709-42ed-b2b2-c1b1bf48dd1c', 'AWS Cloud Club - QCU', 'AWSCC - QCU', 'The AWS Cloud Club - QCU is a pioneering student organization that builds cloud computing skills.', 'https://api.dicebear.com/9.x/shapes/svg?seed=AWSCC', 'Special Interest', 15, 12, NULL),
('b3eca532-246b-47eb-adef-ba4d8c6565fa', 'Junior Philippine Computer Society - QCU', 'JPCS - QCU', 'The JPCS QCU supports Computer Science students by making learning programming enjoyable.', 'https://api.dicebear.com/9.x/shapes/svg?seed=JPCS', 'Academic', 8, 8, 'BSCS'),
('42fdc29e-1c38-4b06-b6fe-d770af1db163', 'QCU - Synergy of Young Visionary Students of Information Systems', 'QCU - SYVSIS', 'QCU - SYVSIS empowers students to innovate, collaborate, and grow as future IS leaders.', 'https://api.dicebear.com/9.x/shapes/svg?seed=SYVSIS', 'Academic', 7, 7, 'BSIS'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Creative Student Society', 'CSS', 'No organization description provided yet.', 'https://api.dicebear.com/9.x/shapes/svg?seed=CSS', 'Sports/Recreation', 1, 1, NULL)
ON CONFLICT (id) DO NOTHING;
