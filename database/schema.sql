DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS users;


CREATE TABLE users
(
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL

);

CREATE TABLE tasks
(
    task_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT UNIQUE NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    FOREIGN KEY (user_id) REFERENCES users(user_id)

);


INSERT INTO users (user_name, email)
VALUES ('Gasser Ahmed', 'shadowadel25@gmail.com'),
        ('Eyad Abdelhakim', 'eyad.abdelhakim@gmail.com'),
        ('Ali Abdelhamid', 'ali_abdelhamid99@gmail.com'),
        ('Yassin Mohamed', 'yassinmohamedpersonal@gmail.com');

INSERT INTO tasks (user_id, title, description, status)
VALUES (1, 'Review database schema', 'Check PK, FK, and seed rows in PR', 'done'),
        (2, 'Set up project repo', 'Initialize Git structure and branch rules', 'in_progress'),
        (3, 'Build login screen UI', 'Create form layout and validation', DEFAULT),
        (4, 'Prepare sprint report', 'Summarize completed tasks for the team', DEFAULT);


SELECT title FROM tasks WHERE status = 'todo' OR status = 'in_progress';

SELECT t.task_id, t.title, t.description, t.status, u.user_name
FROM tasks t
JOIN users u ON t.user_id = u.user_id
ORDER BY t.status ASC;

SELECT * FROM users;