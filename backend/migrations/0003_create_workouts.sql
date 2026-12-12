CREATE TABLE workouts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title       TEXT NOT NULL,
    description TEXT NOT NULL,
    level       TEXT NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced'))
);

CREATE TABLE exercises (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_id       UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
    position         INT NOT NULL,
    UNIQUE (workout_id, position)
);

-- Seed data (from the original prototype mocks) with fixed ids.
INSERT INTO workouts (id, title, description, level) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Morning Mobility Flow',
     'A gentle routine designed to activate joints and improve flexibility at the start of the day.',
     'beginner'),
    ('a0000000-0000-0000-0000-000000000002', 'Core Strength Builder',
     'Focused abdominal and lower back exercises to enhance posture and stability.',
     'intermediate'),
    ('a0000000-0000-0000-0000-000000000003', 'High-Intensity Cardio',
     'A dynamic session to boost endurance, burn calories, and elevate heart rate.',
     'advanced');

INSERT INTO exercises (workout_id, name, duration_minutes, position) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Neck Rolls', 3, 1),
    ('a0000000-0000-0000-0000-000000000001', 'Shoulder Circles', 5, 2),
    ('a0000000-0000-0000-0000-000000000001', 'Hip Openers', 6, 3),
    ('a0000000-0000-0000-0000-000000000001', 'Light Stretching', 6, 4),
    ('a0000000-0000-0000-0000-000000000002', 'Plank Hold', 10, 1),
    ('a0000000-0000-0000-0000-000000000002', 'Russian Twists', 8, 2),
    ('a0000000-0000-0000-0000-000000000002', 'Leg Raises', 9, 3),
    ('a0000000-0000-0000-0000-000000000002', 'Superman Hold', 8, 4),
    ('a0000000-0000-0000-0000-000000000003', 'Jump Squats', 8, 1),
    ('a0000000-0000-0000-0000-000000000003', 'Burpees', 10, 2),
    ('a0000000-0000-0000-0000-000000000003', 'Mountain Climbers', 6, 3),
    ('a0000000-0000-0000-0000-000000000003', 'Sprint Intervals', 6, 4);
