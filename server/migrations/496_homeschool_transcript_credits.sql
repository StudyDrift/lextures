-- C8 (DESIGN_TODO): parent-set credits per course on the homeschool transcript.
-- Expand-only: new table. A course with no row prints with blank credits instead of a guessed 1.00.

CREATE TABLE IF NOT EXISTS "user".homeschool_transcript_credits (
    parent_user_id   UUID NOT NULL REFERENCES "user".users(id) ON DELETE CASCADE,
    student_user_id  UUID NOT NULL REFERENCES "user".users(id) ON DELETE CASCADE,
    course_id        UUID NOT NULL REFERENCES course.courses(id) ON DELETE CASCADE,
    credits          NUMERIC(4, 2) NOT NULL
        CHECK (credits >= 0 AND credits <= 10),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (parent_user_id, student_user_id, course_id)
);

COMMENT ON TABLE "user".homeschool_transcript_credits IS
    'C8: credits a parent assigned to a learner''s course for the year-end homeschool transcript.';
