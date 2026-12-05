# Model Details

## Three Separate Models

| Model | Input | Output | File |
|-------|-------|--------|------|
| Department Classifier | Combined Feature Matrix | 1 of 93 departments | department_classifier.pkl |
| Urgency Classifier | Urgency Signal Features | Low/Medium/High/Critical | urgency_classifier.pkl |
| Resolution Classifier | Combined Feature Matrix | Fast/Medium/Slow | resolution_classifier.pkl |

---

## Model 1 — Department Classifier

### Algorithms Compared
| Algorithm | Accuracy | F1 Score |
|-----------|----------|----------|
| Logistic Regression | TBD | TBD |
| Random Forest | TBD | TBD |
| SVM Linear Kernel | TBD | TBD |

### Final Model
- Algorithm: TBD after comparison
- 93 output classes
- Saved as: models/department_classifier.pkl

---

## Model 2 — Urgency Classifier
- Algorithm: Random Forest (n_estimators=100)
- Input: Urgency Signal Features (Component D)
- Output: Low / Medium / High / Critical
- Saved as: models/urgency_classifier.pkl

---

## Model 3 — Resolution Classifier
- Algorithm: Logistic Regression
- Input: Combined Feature Matrix
- Output: Fast / Medium / Slow
- Saved as: models/resolution_classifier.pkl

---

## Academic Comparison Studies

### Stemming vs Lemmatization
| Preprocessing | Department Accuracy |
|---------------|---------------------|
| No preprocessing | TBD |
| Stemming (PorterStemmer) | TBD |
| Lemmatization (SpaCy) | TBD |

### Feature Set Comparison
| Feature Set | Department Accuracy | Urgency Accuracy |
|-------------|---------------------|------------------|
| BoW | TBD | TBD |
| TF-IDF | TBD | TBD |
| Combined | TBD | TBD |

All TBD values filled after training is complete.

---

## Evaluation Metrics
- Accuracy
- Precision, Recall, F1 Score (weighted)
- Confusion Matrix
- Classification Report
