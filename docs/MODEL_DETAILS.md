# Model Details

## Three Separate Models (`models/`)

| Model | Input Matrix | Output Classes | Saved File | Disk Size |
|-------|--------------|----------------|------------|-----------|
| Department Classifier | Combined + RFE (`500` features) | **97** ministries/departments | `models/department_classifier.pkl` | `11.96 MB` |
| Urgency Classifier | Combined (`5,014` features) | `Low`, `Medium`, `High`, `Critical` | `models/urgency_classifier.pkl` | `0.51 MB` |
| Resolution Classifier | Combined (`5,014` features) | `Fast`, `Medium`, `Slow` | `models/resolution_classifier.pkl` | `~0.12 MB` |

---

## Model 1 — Department Classifier
- **Production Configuration (`models/train_models.py`):** `RandomForestClassifier(n_estimators=40, random_state=42)`, saved with `joblib.dump(..., compress=3)` → **`11.96 MB` (`12,543,324` bytes)**.
- **80/20 Stratified Split (`n_test = 6,300`):** Accuracy = **`0.9840` (`98.40%`)**, Weighted F1 = **`0.9840`**.

### Honest No-Leak Split Validation (`models/retrain_department.py`)
To eliminate template overlap across train and test splits, unique `GRV` (original) and `SYN` (synthetic) complaints were separated *before* train-only balancing (`RandomForestClassifier(n_estimators=200)`):
- **Unseen natural-language test set (`12` core depts, `n = 880`):** Accuracy = **`0.9818`**, Weighted F1 = **`0.9823`**
- **Unseen unique synthetic test set (`85` depts, `n = 2,091`):** Accuracy = **`0.9440`**, Weighted F1 = **`0.9455`**
- **Combined unseen 97-class test set (`n = 2,971`):** Accuracy = **`0.9552`**, Weighted F1 = **`0.9553`**
- **Live 97-department single-sentence API probe (`tests/test_pipeline.py` Category 1):** Improved from `45/97 (46.39%)` → **`55/97 (56.70%)`**, `0` crashes.

---

## Model 2 — Urgency Classifier + Rule Override Layer
- **ML Configuration (`models/train_models.py`):**
  `RandomForestClassifier(n_estimators=30, max_depth=10, min_samples_leaf=4, max_features="sqrt", random_state=42)` saved via `pickle.dump(..., protocol=4)` → **`0.51 MB` (`536,650` bytes)**.
- **80/20 Test Set (`n_test = 6,300`):** Accuracy = **`0.8340` (`83.40%`)**, Weighted F1 = **`0.8014`**.
  - `Critical`: P `0.99` / R `0.81` / F1 `0.89` (`936`)
  - `High`: P `0.81` / R `1.00` / F1 `0.89` (`4161`)
  - `Low`: P `0.85` / R `0.45` / F1 `0.58` (`438`)
  - `Medium`: P `0.95` / R `0.19` / F1 `0.32` (`765`)
- **Emergency Keyword Override (`api/main.py` `_check_urgency_override`):** Runs *before* the ML model on `/analyze`:
  - `CRITICAL_URGENCY_KEYWORDS` (`death`, `died`, `gas leak`, `fire`, `flood`, `collapse`, `explosion`, `electrocuted`, `child in danger`, `emergency`, `hospital refusing emergency`, etc.) → forces `"Critical"` (`0.99`, `urgency_override=True`).
  - `HIGH_URGENCY_KEYWORDS` (`no income`, `60 days`, `90 days`, `6 months`, `1 year`, `elderly`, `senior citizen`, `disabled`, `widow`, `cancer patient`, `two/three/multiple accidents`, etc.) → forces `"High"` (`0.85`, `urgency_override=True`).

---

## Model 3 — Resolution Classifier
- **Algorithm:** `LogisticRegression(max_iter=1000)` on Combined feature matrix
- **80/20 Test Set (`n_test = 6,300`):** Accuracy = **`0.4811` (`48.11%`)**, Weighted F1 = **`0.4666`**
- **Mapped Windows (`resolution_map`):** `Fast` → `Expected in 3-7 days`, `Medium` → `Expected in 8-30 days`, `Slow` → `Expected in 30+ days`.

---

## Academic Comparison Studies (`models/training_summary.txt`)

### Stemming vs. Lemmatization (Combined + RFE `500`)
| Normalization Method | Accuracy |
|----------------------|----------|
| Stemming (`PorterStemmer`) | `0.9849` |
| Lemmatization (`SpaCy`) | **`0.9856`** *(selected, +0.0006)* |

### Feature Set Comparison (`LogisticRegression` Baseline)
| Feature Set | Train Shape | Accuracy |
|-------------|-------------|----------|
| Bag of Words (`CountVectorizer`) | `(25200, 5000)` | `0.9965` |
| TF-IDF (`TfidfVectorizer`) | `(25200, 5000)` | `0.9875` |
| Combined + RFE (`500` features) | `(25200, 500)` | `0.8605` *(RF-40: `0.9840`)* |
