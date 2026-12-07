import csv
import json
import re
import secrets
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DB_PATH = DATA_DIR / "civic_voice.db"
SCHEMA_PATH = DATA_DIR / "schema.sql"
USERS_CSV_PATH = DATA_DIR / "users.csv"
COMPLAINTS_CSV_PATH = DATA_DIR / "user_complaints.csv"
FEEDBACK_CSV_PATH = DATA_DIR / "feedback.csv"


def _utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _get_connection() -> sqlite3.Connection:
    """Open a SQLite connection with row access and foreign keys enabled."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _sync_csv_exports(conn: sqlite3.Connection) -> None:
    """Keep data/users.csv and data/user_complaints.csv in sync with SQLite."""
    users_rows = conn.execute(
        "SELECT id, user_code, display_name, city, created_at, last_login_at "
        "FROM users ORDER BY id ASC"
    ).fetchall()
    with open(USERS_CSV_PATH, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["id", "user_code", "display_name", "city", "created_at", "last_login_at"])
        for row in users_rows:
            writer.writerow([
                row["id"],
                row["user_code"],
                row["display_name"],
                row["city"] or "",
                row["created_at"],
                row["last_login_at"],
            ])

    complaint_rows = conn.execute(
        "SELECT id, complaint_ref, user_code, complaint_text, department, "
        "department_confidence, urgency_level, urgency_score, resolution_prediction, "
        "resolution_days_expected, policy_summary, extracted_entities_json, "
        "features_used, status, created_at "
        "FROM complaints ORDER BY id ASC"
    ).fetchall()
    with open(COMPLAINTS_CSV_PATH, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "id",
            "complaint_ref",
            "user_code",
            "complaint_text",
            "department",
            "department_confidence",
            "urgency_level",
            "urgency_score",
            "resolution_prediction",
            "resolution_days_expected",
            "policy_summary",
            "location",
            "dates_mentioned",
            "numeric_mentions",
            "features_used",
            "status",
            "created_at",
        ])
        for row in complaint_rows:
            entities = json.loads(row["extracted_entities_json"] or "{}")
            writer.writerow([
                row["id"],
                row["complaint_ref"],
                row["user_code"],
                row["complaint_text"],
                row["department"],
                row["department_confidence"],
                row["urgency_level"],
                row["urgency_score"],
                row["resolution_prediction"],
                row["resolution_days_expected"],
                row["policy_summary"],
                entities.get("location") or "",
                "; ".join(entities.get("dates_mentioned") or []),
                "; ".join(entities.get("numeric_mentions") or []),
                row["features_used"],
                row["status"],
                row["created_at"],
            ])

    feedback_rows = conn.execute(
        "SELECT id, complaint_ref, user_code, is_accurate, rating, "
        "corrected_department, comment, updated_at "
        "FROM complaint_feedback ORDER BY id ASC"
    ).fetchall()
    with open(FEEDBACK_CSV_PATH, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "id",
            "complaint_ref",
            "user_code",
            "is_accurate",
            "rating",
            "corrected_department",
            "comment",
            "updated_at",
        ])
        for row in feedback_rows:
            writer.writerow([
                row["id"],
                row["complaint_ref"],
                row["user_code"],
                bool(row["is_accurate"]),
                row["rating"],
                row["corrected_department"] or "",
                row["comment"] or "",
                row["updated_at"],
            ])


def init_db() -> None:
    """Create tables if needed and sync CSV exports."""
    with _get_connection() as conn:
        schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
        conn.executescript(schema_sql)
        _sync_csv_exports(conn)


def _generate_unique_user_code(name: str, conn: sqlite3.Connection) -> str:
    """Generate a memorable short code like SHASH42 or PRIYA07 from user's name."""
    first_word = (name or "").strip().split()[0] if (name or "").strip() else ""
    letters = re.sub(r"[^A-Za-z]", "", first_word).upper()
    prefix = (letters[:5] if len(letters) >= 2 else re.sub(r"[^A-Za-z]", "", name).upper()[:5]) or "CITZN"

    for _ in range(30):
        num = secrets.randbelow(90) + 10  # 10..99
        candidate = f"{prefix}{num}"
        exists = conn.execute(
            "SELECT 1 FROM users WHERE user_code = ?",
            (candidate,),
        ).fetchone()
        if not exists:
            return candidate

    while True:
        num = secrets.randbelow(900) + 100  # 100..999
        candidate = f"{prefix}{num}"
        exists = conn.execute(
            "SELECT 1 FROM users WHERE user_code = ?",
            (candidate,),
        ).fetchone()
        if not exists:
            return candidate


def _format_user_row(row: sqlite3.Row, complaint_count: int) -> dict[str, Any]:
    return {
        "id": row["id"],
        "user_code": row["user_code"],
        "display_name": row["display_name"],
        "city": row["city"] or "",
        "created_at": row["created_at"],
        "last_login_at": row["last_login_at"],
        "complaint_count": complaint_count,
    }


def _format_feedback_row(row: Optional[sqlite3.Row]) -> Optional[dict[str, Any]]:
    if not row:
        return None
    return {
        "complaint_ref": row["complaint_ref"],
        "is_accurate": bool(row["is_accurate"]),
        "rating": int(row["rating"]),
        "corrected_department": row["corrected_department"] or "",
        "comment": row["comment"] or "",
        "updated_at": row["updated_at"],
    }


def _format_complaint_row(
    row: sqlite3.Row,
    feedback_row: Optional[sqlite3.Row] = None,
) -> dict[str, Any]:
    entities = json.loads(row["extracted_entities_json"] or "{}")
    return {
        "id": row["id"],
        "complaint_ref": row["complaint_ref"],
        "user_code": row["user_code"],
        "complaint_text": row["complaint_text"],
        "status": row["status"],
        "created_at": row["created_at"],
        "feedback": _format_feedback_row(feedback_row),
        "result": {
            "department": row["department"],
            "department_confidence": row["department_confidence"],
            "urgency_level": row["urgency_level"],
            "urgency_score": row["urgency_score"],
            "resolution_prediction": row["resolution_prediction"],
            "resolution_days_expected": row["resolution_days_expected"],
            "policy_summary": row["policy_summary"],
            "extracted_entities": {
                "location": entities.get("location"),
                "dates_mentioned": entities.get("dates_mentioned") or [],
                "numeric_mentions": entities.get("numeric_mentions") or [],
            },
            "features_used": row["features_used"],
            "complaint_ref": row["complaint_ref"],
            "created_at": row["created_at"],
            "status": row["status"],
        },
    }


def create_citizen_account(display_name: str, city: str = "") -> dict[str, Any]:
    """Create a new citizen user with an auto-generated short name+number code."""
    clean_name = re.sub(r"\s+", " ", (display_name or "").strip())
    clean_city = re.sub(r"\s+", " ", (city or "").strip())
    if len(clean_name) < 2:
        raise ValueError("Please enter your name (at least 2 characters).")

    now = _utc_now_iso()
    with _get_connection() as conn:
        user_code = _generate_unique_user_code(clean_name, conn)
        conn.execute(
            "INSERT INTO users (user_code, display_name, city, created_at, last_login_at) "
            "VALUES (?, ?, ?, ?, ?)",
            (user_code, clean_name, clean_city, now, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE user_code = ?", (user_code,)).fetchone()
        _sync_csv_exports(conn)
        return _format_user_row(row, 0)


def login_with_code(user_code: str) -> Optional[dict[str, Any]]:
    """Sign in using an existing citizen code (case-insensitive) and update last_login_at."""
    normalized = (user_code or "").strip().upper()
    if not normalized:
        return None

    with _get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE user_code = ?", (normalized,)).fetchone()
        if not row:
            return None

        now = _utc_now_iso()
        conn.execute(
            "UPDATE users SET last_login_at = ? WHERE user_code = ?",
            (now, normalized),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM users WHERE user_code = ?", (normalized,)).fetchone()
        count = conn.execute(
            "SELECT COUNT(*) FROM complaints WHERE user_code = ?",
            (normalized,),
        ).fetchone()[0]
        _sync_csv_exports(conn)
        return _format_user_row(updated, count)


def get_user_profile(user_code: str) -> Optional[dict[str, Any]]:
    """Fetch citizen user profile and complaint count without mutating last_login_at."""
    normalized = (user_code or "").strip().upper()
    if not normalized:
        return None

    with _get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE user_code = ?", (normalized,)).fetchone()
        if not row:
            return None
        count = conn.execute(
            "SELECT COUNT(*) FROM complaints WHERE user_code = ?",
            (normalized,),
        ).fetchone()[0]
        return _format_user_row(row, count)


def save_complaint_record(
    user_code: str,
    complaint_text: str,
    analysis: dict[str, Any],
) -> Optional[dict[str, Any]]:
    """Persist an analyzed complaint for a signed-in citizen and update CSV exports."""
    normalized = (user_code or "").strip().upper()
    if not normalized:
        return None

    with _get_connection() as conn:
        user_exists = conn.execute(
            "SELECT 1 FROM users WHERE user_code = ?",
            (normalized,),
        ).fetchone()
        if not user_exists:
            return None

        next_id_row = conn.execute("SELECT COALESCE(MAX(id), 0) + 1 FROM complaints").fetchone()
        next_num = next_id_row[0]
        year = datetime.now(timezone.utc).year
        complaint_ref = f"CV-{year}-{next_num:04d}"
        # Guard against collision in case of manual deletes
        while conn.execute(
            "SELECT 1 FROM complaints WHERE complaint_ref = ?",
            (complaint_ref,),
        ).fetchone():
            next_num += 1
            complaint_ref = f"CV-{year}-{next_num:04d}"

        now = _utc_now_iso()
        conn.execute(
            "INSERT INTO complaints ("
            "complaint_ref, user_code, complaint_text, department, department_confidence, "
            "urgency_level, urgency_score, resolution_prediction, resolution_days_expected, "
            "policy_summary, extracted_entities_json, features_used, status, created_at"
            ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                complaint_ref,
                normalized,
                complaint_text,
                analysis["department"],
                analysis["department_confidence"],
                analysis["urgency_level"],
                analysis["urgency_score"],
                analysis["resolution_prediction"],
                analysis["resolution_days_expected"],
                analysis["policy_summary"],
                json.dumps(analysis.get("extracted_entities") or {}),
                analysis["features_used"],
                "Routed",
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM complaints WHERE complaint_ref = ?",
            (complaint_ref,),
        ).fetchone()
        _sync_csv_exports(conn)
        return _format_complaint_row(row)


def list_user_complaints(user_code: str) -> list[dict[str, Any]]:
    """Return all complaints submitted by user_code, newest first, with feedback."""
    normalized = (user_code or "").strip().upper()
    if not normalized:
        return []

    with _get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM complaints WHERE user_code = ? ORDER BY id DESC",
            (normalized,),
        ).fetchall()
        fb_rows = conn.execute(
            "SELECT * FROM complaint_feedback WHERE user_code = ?",
            (normalized,),
        ).fetchall()
        fb_by_ref = {r["complaint_ref"]: r for r in fb_rows}
        return [_format_complaint_row(r, fb_by_ref.get(r["complaint_ref"])) for r in rows]


def get_complaint_by_ref(complaint_ref: str) -> Optional[dict[str, Any]]:
    """Fetch a single saved complaint record by reference ID."""
    normalized_ref = (complaint_ref or "").strip().upper()
    if not normalized_ref:
        return None

    with _get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM complaints WHERE UPPER(complaint_ref) = ?",
            (normalized_ref,),
        ).fetchone()
        if not row:
            return None
        fb_row = conn.execute(
            "SELECT * FROM complaint_feedback WHERE complaint_ref = ?",
            (row["complaint_ref"],),
        ).fetchone()
        return _format_complaint_row(row, fb_row)


def update_user_profile(
    user_code: str,
    display_name: str,
    city: str = "",
) -> Optional[dict[str, Any]]:
    """Update citizen display_name and default city for an existing user_code."""
    normalized = (user_code or "").strip().upper()
    clean_name = re.sub(r"\s+", " ", (display_name or "").strip())
    clean_city = re.sub(r"\s+", " ", (city or "").strip())
    if len(clean_name) < 2:
        raise ValueError("Display name must be at least 2 characters.")

    with _get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE user_code = ?", (normalized,)).fetchone()
        if not row:
            return None
        conn.execute(
            "UPDATE users SET display_name = ?, city = ? WHERE user_code = ?",
            (clean_name, clean_city, normalized),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM users WHERE user_code = ?", (normalized,)).fetchone()
        count = conn.execute(
            "SELECT COUNT(*) FROM complaints WHERE user_code = ?",
            (normalized,),
        ).fetchone()[0]
        _sync_csv_exports(conn)
        return _format_user_row(updated, count)


def save_complaint_feedback(
    user_code: str,
    complaint_ref: str,
    is_accurate: bool,
    rating: int,
    corrected_department: str = "",
    comment: str = "",
) -> Optional[dict[str, Any]]:
    """Create or update routing feedback for a citizen's complaint and sync feedback.csv."""
    normalized_code = (user_code or "").strip().upper()
    normalized_ref = (complaint_ref or "").strip().upper()
    if not normalized_code or not normalized_ref:
        return None
    if rating < 1 or rating > 5:
        raise ValueError("Rating must be between 1 and 5.")

    clean_dept = re.sub(r"\s+", " ", (corrected_department or "").strip())
    clean_comment = re.sub(r"\s+", " ", (comment or "").strip())[:500]
    now = _utc_now_iso()

    with _get_connection() as conn:
        comp_row = conn.execute(
            "SELECT complaint_ref, user_code FROM complaints WHERE UPPER(complaint_ref) = ?",
            (normalized_ref,),
        ).fetchone()
        if not comp_row:
            return None
        if comp_row["user_code"].upper() != normalized_code:
            raise PermissionError("Cannot submit feedback for another citizen's complaint.")

        conn.execute(
            "INSERT INTO complaint_feedback ("
            "complaint_ref, user_code, is_accurate, rating, corrected_department, comment, updated_at"
            ") VALUES (?, ?, ?, ?, ?, ?, ?) "
            "ON CONFLICT(complaint_ref) DO UPDATE SET "
            "is_accurate = excluded.is_accurate, "
            "rating = excluded.rating, "
            "corrected_department = excluded.corrected_department, "
            "comment = excluded.comment, "
            "updated_at = excluded.updated_at",
            (
                comp_row["complaint_ref"],
                normalized_code,
                1 if is_accurate else 0,
                int(rating),
                "" if is_accurate else clean_dept,
                clean_comment,
                now,
            ),
        )
        conn.commit()
        fb_row = conn.execute(
            "SELECT * FROM complaint_feedback WHERE complaint_ref = ?",
            (comp_row["complaint_ref"],),
        ).fetchone()
        _sync_csv_exports(conn)
        return _format_feedback_row(fb_row)


def delete_complaint_record(user_code: str, complaint_ref: str) -> str:
    """Delete a citizen's complaint by reference ID. Returns 'deleted', 'not_found', or 'forbidden'."""
    normalized_code = (user_code or "").strip().upper()
    normalized_ref = (complaint_ref or "").strip().upper()
    if not normalized_code or not normalized_ref:
        return "not_found"

    with _get_connection() as conn:
        row = conn.execute(
            "SELECT complaint_ref, user_code FROM complaints WHERE UPPER(complaint_ref) = ?",
            (normalized_ref,),
        ).fetchone()
        if not row:
            return "not_found"
        if row["user_code"].upper() != normalized_code:
            return "forbidden"

        conn.execute(
            "DELETE FROM complaints WHERE complaint_ref = ? AND user_code = ?",
            (row["complaint_ref"], normalized_code),
        )
        conn.commit()
        _sync_csv_exports(conn)
        return "deleted"
