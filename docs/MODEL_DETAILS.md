# Model Details

## Three Separate Models (`models/`)

| Model | Input Matrix | Output Classes | Saved File | Disk Size |
|-------|--------------|----------------|------------|-----------|
| Department Classifier | Full TF-IDF (`5,000` features) | **97** ministries/departments | `models/department_classifier.pkl` | `3.71 MB` |
| Urgency Classifier | Combined (`5,014` features) | `Low`, `Medium`, `High`, `Critical` | `models/urgency_classifier.pkl` | `0.56 MB` |
| Resolution Classifier | Combined (`5,014` features) | `Fast`, `Medium`, `Slow` | `models/resolution_classifier.pkl` | `~0.12 MB` |

---

## Model 1 — Department Classifier
- **Production Configuration:** `LogisticRegression(max_iter=1000)` on the full TF-IDF vocabulary. This keeps local civic terms available to the classifier instead of dropping them during RFE feature selection.
- **Artifact:** `models/department_classifier.pkl` → **`3.71 MB`**.

### Honest No-Leak Split Validation (`models/retrain_department.py`)
To eliminate template overlap across train and test splits, unique `GRV` (original) and `SYN` (synthetic) complaints are separated *before* train-only balancing:
- **Unseen natural-language test set (`12` core depts, `n = 798`):** Accuracy = **`0.9925`**, Weighted F1 = **`0.9921`**
- **Unseen unique synthetic test set (`85` depts, `n = 2,091`):** Accuracy = **`0.9900`**, Weighted F1 = **`0.9899`**
- **Combined unseen 97-class test set (`n = 2,889`):** Accuracy = **`0.9907`**, Weighted F1 = **`0.9905`**
- The synthetic corpus includes 480 varied local civic examples (unauthorized signage, garbage collection, drainage, streetlights, local roads, parks, building violations, and footpath encroachment) labeled to the closest central urban-affairs department. The Kalyan Hinglish banner complaint and the municipal footpath, waste collection, park, and building-violation probes route to Housing and Urban Affairs.

---

## Model 2 — Urgency Classifier + Rule Override Layer
- **ML Configuration (`models/train_models.py`):**
  `RandomForestClassifier(n_estimators=30, max_depth=10, min_samples_leaf=4, max_features="sqrt", random_state=42)` saved via `pickle.dump(..., protocol=4)` → **`0.56 MB` (`582,745` bytes)**.
- **80/20 Test Set (`n_test = 6,300`):** Accuracy = **`0.8224` (`82.24%`)**, Weighted F1 = **`0.7819`**.
  These metrics are from the prior full-pipeline run; the urgency model was not changed during the targeted department retrain.
  - `Critical`: P `1.00` / R `0.79` / F1 `0.89` (`941`)
  - `High`: P `0.79` / R `1.00` / F1 `0.88` (`4163`)
  - `Low`: P `0.88` / R `0.42` / F1 `0.57` (`446`)
  - `Medium`: P `0.96` / R `0.12` / F1 `0.22` (`750`)
- **Emergency Keyword Override (`api/main.py` `_check_urgency_override`):** Runs *before* the ML model on `/analyze`:
  - `CRITICAL_URGENCY_KEYWORDS` (`death`, `died`, `gas leak`, `fire`, `flood`, `collapse`, `explosion`, `electrocuted`, `child in danger`, `emergency`, `hospital refusing emergency`, etc.) → forces `"Critical"` (`0.99`, `urgency_override=True`).
  - `HIGH_URGENCY_KEYWORDS` (`no income`, `60 days`, `90 days`, `6 months`, `1 year`, `elderly`, `senior citizen`, `disabled`, `widow`, `cancer patient`, `two/three/multiple accidents`, etc.) → forces `"High"` (`0.85`, `urgency_override=True`).

---

## Model 3 — Resolution Classifier
- **Algorithm:** `LogisticRegression(max_iter=1000)` on Combined feature matrix
- **80/20 Test Set (`n_test = 6,300`):** Accuracy = **`0.4806` (`48.06%`)**, Weighted F1 = **`0.4726`**
  These metrics are from the prior full-pipeline run; the resolution model was not changed during the targeted department retrain.
- **Mapped Windows (`resolution_map`):** `Fast` → `Expected in 3-7 days`, `Medium` → `Expected in 8-30 days`, `Slow` → `Expected in 30+ days`.

---

## Academic Comparison Studies (`models/training_summary.txt`, standard 80/20 split, `n_test = 6,300`)

### Stemming vs. Lemmatization (Combined + RFE `500`, historical RF-40 comparison on standard 80/20 split)
| Normalization Method | Accuracy (80/20 split) |
|----------------------|------------------------|
| Stemming (`PorterStemmer`) | `0.9817` |
| Lemmatization (`SpaCy`) | **`0.9798`** |

### Feature Set Comparison (`LogisticRegression` Baseline, standard 80/20 split, `n_test = 6,300`)
| Feature Set | Train Shape | Accuracy (80/20 split) |
|-------------|-------------|------------------------|
| Bag of Words (`CountVectorizer`) | `(25200, 5000)` | `0.9978` |
| TF-IDF (`TfidfVectorizer`) | `(25200, 5000)` | `0.9870` |
| Combined + RFE (`500` features) | `(25200, 500)` | `0.8557` *(RF-40 comparison: `0.9798`)* |

---

## Historical 500-Statement Live Benchmark (`tests/test_500.py`)
The following historical benchmark used the previous `11.96 MB` RF-40 department model; it is not a score for the current TF-IDF Logistic Regression model:
- **HTTP Success / Crashes:** **`500 / 500` HTTP `200`** (`0` crashes) · Latency: `avg = 173.2 ms`, `p95 = 261.7 ms`
- **Overall Department Match:** **`432 / 500 (86.40%)`**, Weighted F1 = **`0.8520`**
  - Held-Out Original CPGRAMS (`GRV`, `n = 250`): **`242 / 250 (96.80%)`**
  - Held-Out Unique Synthetic (`SYN`, `n = 150`): **`144 / 150 (96.00%)`**
  - 97-Dept Hand-Crafted OOD Probes (`n = 97`): **`45 / 97 (46.39%)`**
  - Context & Override Sanity (`n = 3`): Urban AMRUT 2.0 **`1/1`**, Emergency Critical `0.99` **`1/2`** (`"gas leak and explosion ... died"` hit `Critical`; `"2 months"` was outside `HIGH_URGENCY_KEYWORDS`)
- **Urgency Match (`labeled n = 402`):** **`289 / 402 (71.89%)`**
- **Resolution Window Match (`n = 400`):** **`164 / 400 (41.00%)`**
