CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tasks_status_check CHECK (status IN ('pending', 'in_progress', 'done'))
);

INSERT INTO users (username, email)
VALUES
    ('jdoe', 'jdoe@example.com'),
    ('asmith', 'asmith@example.com')
ON CONFLICT (username) DO NOTHING;

INSERT INTO tasks (title, status, user_id)
SELECT 'Prepare Docker infrastructure', 'in_progress', id
FROM users
WHERE username = 'jdoe'
ON CONFLICT DO NOTHING;

INSERT INTO tasks (title, status, user_id)
SELECT 'Validate PostgreSQL connection', 'pending', id
FROM users
WHERE username = 'asmith'
ON CONFLICT DO NOTHING;
