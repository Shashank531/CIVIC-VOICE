# Model Details

## Overview
Three separate classifiers are trained and served:

| Model | Input | Output |
|-------|-------|--------|
| Department Classifier | Combined Feature Matrix | Department label (10 classes) |
| Urgency Classifier | Urgency Feature Set | Low / Medium / High / Critical |
| Resolution Classifier | Combined Feature Matrix | Fast / Medium / Slow |

---

## Model 1 — Department Classifier

### Algorithm Comparison
Three algorithms trained and compared:

| Algorithm | Accuracy | F1 Score | Notes |
|-----------|----------|----------|-------|
| Logistic Regression | TBD | TBD | Baseline |
| Random Forest | TBD | TBD | Ensemble |
| SVM (Linear Kernel) | TBD | TBD | Best for text |

### Final Model
- Algorithm: TBD after comparison
- Feature Set: Combined (TF-IDF + POS + NER + Urgency)
- Saved as: models/department_classifier.pkl

---

## Model 2 — Urgency Classifier

### Algorithm
- Random Forest Classifier
- n_estimators: 100
- Feature Set: Urgency Signal Features (Component D)

### Output Classes
- 0: Low
- 1: Medium
- 2: High
- 3: Critical

### Saved as: models/urgency_classifier.pkl

---

## Model 3 — Resolution Time Classifier

### Algorithm
- Logistic Regression
- Feature Set: Combined Feature Matrix
- Multi-class: Fast / Medium / Slow

### Saved as: models/resolution_classifier.pkl

---

## Stemming vs Lemmatization Comparison

| Preprocessing | Department Accuracy | Notes |
|---------------|---------------------|-------|
| Stemming | TBD | PorterStemmer |
| Lemmatization | TBD | SpaCy |
| None | TBD | Baseline |

Final pipeline uses whichever performs better.

---

## Feature Set Comparison

| Feature Set | Department Accuracy | Urgency Accuracy |
|-------------|---------------------|------------------|
| BoW | TBD | TBD |
| TF-IDF | TBD | TBD |
| Combined | TBD | TBD |

---

## Evaluation Metrics Used
- Accuracy
- Precision, Recall, F1 Score (weighted)
- Confusion Matrix
- Classification Report

All results logged in notebooks/exploration.ipynb