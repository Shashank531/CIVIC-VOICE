-- Civic Voice Citizen Portal Schema (SQLite)

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_code TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    city TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    last_login_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_ref TEXT NOT NULL UNIQUE,
    user_code TEXT NOT NULL,
    complaint_text TEXT NOT NULL,
    department TEXT NOT NULL,
    department_confidence REAL NOT NULL,
    urgency_level TEXT NOT NULL,
    urgency_score REAL NOT NULL,
    resolution_prediction TEXT NOT NULL,
    resolution_days_expected TEXT NOT NULL,
    policy_summary TEXT NOT NULL,
    extracted_entities_json TEXT NOT NULL,
    features_used TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Routed',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_code) REFERENCES users(user_code) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_complaints_user_code
    ON complaints(user_code, created_at DESC);

CREATE TABLE IF NOT EXISTS complaint_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_ref TEXT NOT NULL UNIQUE,
    user_code TEXT NOT NULL,
    is_accurate INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    corrected_department TEXT DEFAULT '',
    comment TEXT DEFAULT '',
    updated_at TEXT NOT NULL,
    FOREIGN KEY (complaint_ref) REFERENCES complaints(complaint_ref) ON DELETE CASCADE,
    FOREIGN KEY (user_code) REFERENCES users(user_code) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_feedback_user_code
    ON complaint_feedback(user_code, updated_at DESC);
