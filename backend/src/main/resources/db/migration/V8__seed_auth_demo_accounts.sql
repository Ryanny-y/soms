INSERT INTO users (
    id,
    email,
    password_hash,
    full_name,
    student_id,
    role,
    college,
    program,
    year_level,
    is_active
)
VALUES
(
    '00000000-0000-0000-0000-000000000001',
    'admin',
    '{noop}admin123',
    'Organization Admin',
    'ADMIN-DEMO',
    'admin',
    NULL,
    NULL,
    NULL,
    true
),
(
    '00000000-0000-0000-0000-000000000002',
    'member',
    '{noop}member123',
    'Organization Member',
    'MEMBER-DEMO',
    'member',
    'College of Computer Studies',
    'BSIS',
    3,
    true
)
ON CONFLICT (email) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    student_id = EXCLUDED.student_id,
    role = EXCLUDED.role,
    college = EXCLUDED.college,
    program = EXCLUDED.program,
    year_level = EXCLUDED.year_level,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();
