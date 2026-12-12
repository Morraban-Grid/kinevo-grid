CREATE TABLE nutrition_plans (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL
);

CREATE TABLE nutrition_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id     UUID NOT NULL REFERENCES nutrition_plans(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    description TEXT NOT NULL,
    calories    INT NOT NULL CHECK (calories >= 0),
    goal        TEXT NOT NULL CHECK (goal IN ('energy', 'muscle', 'weight-loss', 'balance')),
    position    INT NOT NULL,
    UNIQUE (plan_id, position)
);

-- Seed data (from the original prototype mocks) with fixed ids.
INSERT INTO nutrition_plans (id, name) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'Balanced Day'),
    ('b0000000-0000-0000-0000-000000000002', 'Light Day');

INSERT INTO nutrition_items (plan_id, title, description, calories, goal, position) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'Protein Oat Bowl',
     'Oats with almond milk, banana slices, chia seeds, and a scoop of plant-based protein.',
     420, 'muscle', 1),
    ('b0000000-0000-0000-0000-000000000001', 'Grilled Chicken Salad',
     'Mixed greens with grilled chicken, avocado, cherry tomatoes, and olive oil dressing.',
     510, 'balance', 2),
    ('b0000000-0000-0000-0000-000000000001', 'Green Energy Smoothie',
     'Spinach, pineapple, mango, coconut water, and a touch of fresh ginger.',
     280, 'energy', 3),
    ('b0000000-0000-0000-0000-000000000002', 'Light Veggie Wrap',
     'Whole-grain wrap filled with hummus, roasted vegetables, and fresh greens.',
     350, 'weight-loss', 1),
    ('b0000000-0000-0000-0000-000000000002', 'Greek Yogurt Berry Cup',
     'Plain Greek yogurt with mixed berries and a drizzle of honey.',
     180, 'weight-loss', 2);
