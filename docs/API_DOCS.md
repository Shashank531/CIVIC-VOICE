# API Documentation

## Base URL
http://localhost:8000

---

## POST /analyze
Takes a citizen complaint and returns full intelligence output.

### Request Body
```json
{
  "complaint_text": "My street has no lights since 3 months and 2 accidents have happened already"
}
```

### Response
```json
{
  "department": "Ministry of Road Transport and Highways",
  "department_confidence": 0.87,
  "urgency_level": "High",
  "urgency_score": 0.82,
  "resolution_prediction": "Medium",
  "resolution_days_expected": "15-30 days",
  "policy_summary": "As per Ministry of Road Transport guidelines, street lighting on national highways falls under PWD jurisdiction. Complaints must be acknowledged within 3 working days and resolved within 30 days under the Citizens Charter.",
  "extracted_entities": {
    "location": null,
    "dates_mentioned": ["3 months"],
    "numeric_mentions": ["3", "2"]
  },
  "features_used": "Combined (TF-IDF + POS + NER + Urgency)"
}
```

### Status Codes
- 200: Success
- 400: Empty or invalid complaint text
- 500: Internal server error

---

## GET /departments
Returns all 93 departments the system routes to.

### Response
```json
{
  "departments": [
    "Ministry of Agriculture and Farmers Welfare",
    "Ministry of AYUSH",
    "..."
  ]
}
```

---

## Running the API
```bash
cd api
uvicorn main:app --reload
# Runs at http://localhost:8000
```

## Testing
```bash
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"complaint_text": "No water supply in my area for 5 days"}'
```
