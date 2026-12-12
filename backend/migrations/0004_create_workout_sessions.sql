CREATE TABLE workout_sessions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workout_id       UUID NOT NULL REFERENCES workouts(id),
    duration_minutes INT NOT NULL CHECK (duration_minutes BETWEEN 1 AND 600),
    completed_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX workout_sessions_user_completed_idx
    ON workout_sessions (user_id, completed_at DESC);
