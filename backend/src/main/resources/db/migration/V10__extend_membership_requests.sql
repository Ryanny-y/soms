ALTER TABLE memberships
    ADD COLUMN IF NOT EXISTS request_message TEXT,
    ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS review_note TEXT;

UPDATE memberships
SET status = LOWER(status)
WHERE status IS NOT NULL;
