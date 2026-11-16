# API Documentation

## Base URL
http://localhost:8000

## Endpoints

---

### POST /analyze

Analyzes a citizen complaint and returns full intelligence output.

**Request Body**
```json
{
  "complaint_text": "My street has no lights since 3 months and 2 accidents have happened already"
}
```

**Response**
```json
{
  "department": "Public Works Department",
  "department_confidence": 0.87,
  "urgency_level": "High",
  "urgency_score": 0.82,
  "resolution_prediction": "Medium",
  "resolution_days_expected": "15-30 days",
  "policy_summary": "As per PWD guidelines, street lighting maintenance falls under municipal jurisdiction. Complaints must be acknowledged within 3 working days and resolved within 30 days under the Citizens Charter 2023.",
  "extracted_entities": {
    "location": null,
    "dates_mentioned": ["3 months"],
    "numeric_mentions": ["3", "2"]
  },
  "features_used": "Combined (TF-IDF + POS + NER + Urgency)"
}
```

**Status Codes**
- 200: Success
- 400: Empty or invalid complaint text
- 500: Internal server error

---

### GET /departments

Returns list of all departments the system can route to.

**Response**
```json
{
  "departments": [
    "Public Works Department",
    "Municipal Corporation",
    "Water Supply Board",
    "Electricity Department",
    "Police / Law & Order",
    "Transport Department",
    "Health Department",
    "Education Department",
    "Revenue Department",
    "Consumer Affairs"
  ]
}
```

---

### GET /stats

Returns dataset and model statistics for dashboard display.

**Response**
```json
{
  "total_complaints_trained_on": 50000,
  "department_distribution": {
    "Public Works Department": 12000,
    "Municipal Corporation": 9500
  },
  "model_accuracies": {
    "department_classifier": 0.84,
    "urgency_classifier": 0.79,
    "resolution_classifier": 0.76
  },
  "feature_comparison": {
    "bow_accuracy": 0.76,
    "tfidf_accuracy": 0.81,
    "combined_accuracy": 0.84
  }
}
```

---

## Running the API
```bash
cd api
uvicorn main:app --reload
```

## Testing
Use Postman or curl:
```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"complaint_text": "No water supply in my area for 5 days"}'
```