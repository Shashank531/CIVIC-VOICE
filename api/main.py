import csv
import io
import os
import sys
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import pandas as pd
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from api.database import (  # noqa: E402
    create_citizen_account,
    delete_complaint_record,
    get_complaint_by_ref,
    get_user_profile,
    init_db,
    list_user_complaints,
    login_with_code,
    save_complaint_feedback,
    save_complaint_record,
    update_user_profile,
)
from features.feature_engineering import (  # noqa: E402
    build_combined,
    get_ner_features,
    get_pos_features,
    get_urgency_features,
)
from nlp.policy_summarizer import POLICY_DATA, summarize_policy  # noqa: E402
from nlp.preprocessing import batch_preprocess, preprocess  # noqa: E402

# PART 1 — App setup
app = FastAPI(title="Civic Complaint Intelligence System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

# PART 2 — Load models at startup (module level)
MODELS_DIR = ROOT_DIR / "models"
department_classifier = joblib.load(MODELS_DIR / "department_classifier.pkl")
urgency_classifier = joblib.load(MODELS_DIR / "urgency_classifier.pkl")
resolution_classifier = joblib.load(MODELS_DIR / "resolution_classifier.pkl")
tfidf_vectorizer = joblib.load(MODELS_DIR / "tfidf_vectorizer.pkl")
bow_vectorizer = joblib.load(MODELS_DIR / "bow_vectorizer.pkl")
scaler = joblib.load(MODELS_DIR / "scaler.pkl")
rfe_selector = joblib.load(MODELS_DIR / "rfe_selector.pkl")


# PART 3 — Pydantic models
class ComplaintRequest(BaseModel):
    complaint_text: str
    user_code: str


class AnalyzeResponse(BaseModel):
    department: str
    department_confidence: float
    urgency_level: str
    urgency_score: float
    urgency_override: bool = False
    resolution_prediction: str
    resolution_days_expected: str
    policy_summary: str
    extracted_entities: dict
    features_used: str
    complaint_ref: Optional[str] = None
    created_at: Optional[str] = None
    saved: bool = False


class AuthLoginRequest(BaseModel):
    mode: str = "code"  # "new" or "code"
    name: Optional[str] = None
    city: Optional[str] = ""
    user_code: Optional[str] = None


class ProfileUpdateRequest(BaseModel):
    display_name: str
    city: Optional[str] = ""


class FeedbackRequest(BaseModel):
    user_code: str
    is_accurate: bool
    rating: int
    corrected_department: Optional[str] = ""
    comment: Optional[str] = ""


# PART 4 — Resolution days mapping & Urgency keyword override layer
resolution_map = {
    "Fast": "Expected in 3-7 days",
    "Medium": "Expected in 8-30 days",
    "Slow": "Expected in 30+ days",
}

CRITICAL_URGENCY_KEYWORDS = [
    "death",
    "died",
    "dead",
    "killed",
    "murder",
    "suicide",
    "accident fatality",
    "gas leak",
    "fire",
    "flood",
    "collapse",
    "explosion",
    "electrocuted",
    "child in danger",
    "emergency",
    "life threatening",
    "critical condition",
    "no pulse",
    "unconscious",
    "bleeding heavily",
    "hospital refusing emergency",
]

HIGH_URGENCY_KEYWORDS = [
    "no income",
    "60 days",
    "90 days",
    "6 months",
    "1 year",
    "elderly",
    "senior citizen",
    "disabled",
    "widow",
    "cancer patient",
    "serious illness",
    "no electricity 15 days",
    "no water 15 days",
    "accident happened",
    "multiple accidents",
    "three accidents",
    "two accidents",
]


def _check_urgency_override(raw_text: str, clean_text: str):
    """Check CRITICAL then HIGH emergency keywords before ML urgency model."""
    haystack = f"{raw_text.lower()} {clean_text.lower()}"
    if any(kw in haystack for kw in CRITICAL_URGENCY_KEYWORDS):
        return "Critical", 0.99, True
    if any(kw in haystack for kw in HIGH_URGENCY_KEYWORDS):
        return "High", 0.85, True
    return None, None, False


# PART 5 & PART 8 — POST /analyze endpoint
@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_complaint(request: ComplaintRequest):
    try:
        complaint_text = (request.complaint_text or "").strip()
        if len(complaint_text) < 10:
            raise HTTPException(status_code=400, detail="Complaint text too short")

        user_code = (request.user_code or "").strip().upper()
        if not user_code or not get_user_profile(user_code):
            raise HTTPException(
                status_code=401,
                detail="Please sign in with your Citizen Code before filing a complaint.",
            )

        prep = preprocess(complaint_text)
        clean_text = prep["clean_text"]
        raw_entities = prep["entities"]

        # Urgency rule override check BEFORE ML model runs urgency prediction
        override_level, override_score, urgency_override = _check_urgency_override(
            complaint_text, clean_text
        )

        # Build combined feature matrix (TF-IDF + POS + NER + urgency) using fitted vectorizer & scaler
        combined_matrix, _, _ = build_combined(
            [complaint_text],
            tfidf_vectorizer=tfidf_vectorizer,
            scaler=scaler,
            clean_texts=[clean_text],
        )
        reduced_matrix = rfe_selector.transform(combined_matrix)

        # Department prediction + confidence
        dept_pred = str(department_classifier.predict(reduced_matrix)[0])
        if hasattr(department_classifier, "predict_proba"):
            dept_probs = department_classifier.predict_proba(reduced_matrix)[0]
            dept_conf = round(float(np.max(dept_probs)), 4)
        else:
            dept_conf = 1.0

        # Urgency prediction (use rule override if triggered, else ML model)
        if urgency_override and override_level is not None and override_score is not None:
            urg_pred = override_level
            urg_score = override_score
        else:
            urg_pred = str(urgency_classifier.predict(combined_matrix)[0])
            if hasattr(urgency_classifier, "predict_proba"):
                urg_probs = urgency_classifier.predict_proba(combined_matrix)[0]
                urg_score = round(float(np.max(urg_probs)), 4)
            else:
                urg_score = 1.0

        # Resolution prediction + expected timeframe mapping
        res_pred = str(resolution_classifier.predict(combined_matrix)[0])
        res_days = resolution_map.get(res_pred, "Expected in 8-30 days")

        # Extractive policy summary
        policy_summary = summarize_policy(dept_pred, complaint_text=complaint_text)

        extracted_entities = {
            "location": ", ".join(raw_entities["location"])
            if raw_entities["location"]
            else None,
            "dates_mentioned": raw_entities["date"],
            "numeric_mentions": raw_entities["numeric"],
        }

        features_used = "TF-IDF (1-2 ngrams) + POS + NER + Urgency Signals -> RFE (500 features)"
        saved_row = save_complaint_record(
            user_code=user_code,
            complaint_text=complaint_text,
            analysis={
                "department": dept_pred,
                "department_confidence": dept_conf,
                "urgency_level": urg_pred,
                "urgency_score": urg_score,
                "resolution_prediction": res_pred,
                "resolution_days_expected": res_days,
                "policy_summary": policy_summary,
                "extracted_entities": extracted_entities,
                "features_used": features_used,
            },
        )
        if not saved_row:
            raise HTTPException(
                status_code=500,
                detail="Failed to save complaint to database.",
            )

        complaint_ref = saved_row["complaint_ref"]
        created_at = saved_row["created_at"]
        saved = True

        return AnalyzeResponse(
            department=dept_pred,
            department_confidence=dept_conf,
            urgency_level=urg_pred,
            urgency_score=urg_score,
            urgency_override=urgency_override,
            resolution_prediction=res_pred,
            resolution_days_expected=res_days,
            policy_summary=policy_summary,
            extracted_entities=extracted_entities,
            features_used=features_used,
            complaint_ref=complaint_ref,
            created_at=created_at,
            saved=saved,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


# Citizen Simple Auth & Dashboard Endpoints
@app.post("/auth/login")
async def auth_login(request: AuthLoginRequest):
    mode = (request.mode or "code").strip().lower()
    if mode == "new":
        try:
            user = create_citizen_account(request.name or "", request.city or "")
            return {"user": user, "is_new": True}
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    user = login_with_code(request.user_code or "")
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Citizen code not found. Double-check your code or create a new one.",
        )
    return {"user": user, "is_new": False}


@app.get("/auth/me/{user_code}")
async def auth_me(user_code: str):
    user = get_user_profile(user_code)
    if not user:
        raise HTTPException(status_code=404, detail="Citizen code not found")
    return {"user": user}


@app.put("/auth/profile/{user_code}")
async def update_profile(user_code: str, request: ProfileUpdateRequest):
    try:
        updated = update_user_profile(
            user_code=user_code,
            display_name=request.display_name,
            city=request.city or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if not updated:
        raise HTTPException(status_code=404, detail="Citizen code not found")
    return {"user": updated}


@app.get("/complaints/user/{user_code}")
async def get_user_complaints(user_code: str):
    user = get_user_profile(user_code)
    if not user:
        raise HTTPException(status_code=404, detail="Citizen code not found")

    items = list_user_complaints(user_code)
    urgency_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    dept_counts: dict[str, int] = {}
    feedback_count = 0
    for item in items:
        urg = item["result"]["urgency_level"]
        if urg in urgency_counts:
            urgency_counts[urg] += 1
        dept = item["result"]["department"]
        dept_counts[dept] = dept_counts.get(dept, 0) + 1
        if item.get("feedback"):
            feedback_count += 1

    top_departments = [
        {"department": dept, "count": cnt}
        for dept, cnt in sorted(dept_counts.items(), key=lambda kv: (-kv[1], kv[0]))
    ]

    return {
        "user": user,
        "complaints": items,
        "summary": {
            "total": len(items),
            "departments_count": len(dept_counts),
            "feedback_count": feedback_count,
            "by_urgency": urgency_counts,
            "top_departments": top_departments,
        },
    }


@app.post("/complaints/{complaint_ref}/feedback")
async def submit_complaint_feedback(complaint_ref: str, request: FeedbackRequest):
    normalized_code = (request.user_code or "").strip().upper()
    if not normalized_code or not get_user_profile(normalized_code):
        raise HTTPException(status_code=401, detail="Citizen code required")

    try:
        fb = save_complaint_feedback(
            user_code=normalized_code,
            complaint_ref=complaint_ref,
            is_accurate=request.is_accurate,
            rating=request.rating,
            corrected_department=request.corrected_department or "",
            comment=request.comment or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

    if not fb:
        raise HTTPException(status_code=404, detail="Complaint record not found")
    return {"feedback": fb}


@app.delete("/complaints/{complaint_ref}")
async def delete_complaint(complaint_ref: str, user_code: Optional[str] = None):
    normalized_code = (user_code or "").strip().upper()
    if not normalized_code or not get_user_profile(normalized_code):
        raise HTTPException(status_code=401, detail="Citizen code required")

    outcome = delete_complaint_record(normalized_code, complaint_ref)
    if outcome == "not_found":
        raise HTTPException(status_code=404, detail="Complaint record not found")
    if outcome == "forbidden":
        raise HTTPException(status_code=403, detail="Access denied for this complaint")
    return {"deleted": True, "complaint_ref": complaint_ref.strip().upper()}


@app.get("/complaints/detail/{complaint_ref}")
async def get_complaint_detail(complaint_ref: str, user_code: Optional[str] = None):
    normalized_code = (user_code or "").strip().upper()
    if not normalized_code or not get_user_profile(normalized_code):
        raise HTTPException(status_code=401, detail="Citizen code required")

    record = get_complaint_by_ref(complaint_ref)
    if not record:
        raise HTTPException(status_code=404, detail="Complaint record not found")
    if record["user_code"].upper() != normalized_code:
        raise HTTPException(status_code=403, detail="Access denied for this complaint")
    return record


@app.get("/export/complaints.csv")
async def export_complaints_csv(user_code: Optional[str] = None):
    normalized_code = (user_code or "").strip().upper()
    if not normalized_code or not get_user_profile(normalized_code):
        raise HTTPException(status_code=401, detail="Citizen code required to export CSV")

    items = list_user_complaints(normalized_code)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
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
        "status",
        "created_at",
    ])
    for item in items:
        res = item["result"]
        ent = res.get("extracted_entities") or {}
        writer.writerow([
            item["complaint_ref"],
            item["user_code"],
            item["complaint_text"],
            res["department"],
            res["department_confidence"],
            res["urgency_level"],
            res["urgency_score"],
            res["resolution_prediction"],
            res["resolution_days_expected"],
            res["policy_summary"],
            ent.get("location") or "",
            "; ".join(ent.get("dates_mentioned") or []),
            "; ".join(ent.get("numeric_mentions") or []),
            item["status"],
            item["created_at"],
        ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="complaints_{normalized_code}.csv"'
        },
    )


# PART 6 — GET /departments endpoint
@app.get("/departments")
async def get_departments():
    model_classes = [str(c) for c in getattr(department_classifier, "classes_", [])]
    all_departments = sorted(set(list(POLICY_DATA.keys()) + model_classes))
    return {"departments": all_departments}


# PART 7 — GET /health endpoint
@app.get("/health")
async def health_check():
    dept_classes = len(getattr(department_classifier, "classes_", []))
    return {
        "status": "ok",
        "message": "Civic Complaint Intelligence System is running",
        "departments_supported": dept_classes,
        "models": {
            "department": type(department_classifier).__name__,
            "urgency": type(urgency_classifier).__name__,
            "resolution": type(resolution_classifier).__name__,
        },
    }


# PART 9 — Main block
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    uvicorn.run("api.main:app", host="0.0.0.0", port=port)
