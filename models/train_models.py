import os
import pickle
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split
from sklearn.svm import SVC

# Allow running both `python models/train_models.py` and module imports from root
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from features.feature_engineering import (  # noqa: E402
    _cached_preprocess,
    _prewarm_cache,
    apply_rfe,
    build_bow,
    build_combined,
    build_tfidf,
    save_artifacts,
)
from nlp.preprocessing import (  # noqa: E402
    batch_preprocess,
    clean_text,
    remove_stopwords,
    stem_tokens,
)
from nltk.tokenize import word_tokenize  # noqa: E402


def _make_model(name: str):
    if name == "LogisticRegression":
        return LogisticRegression(max_iter=1000)
    if name == "RandomForestClassifier":
        return RandomForestClassifier(n_estimators=40, random_state=42)
    if name == "SVC":
        return SVC(kernel="linear", probability=True, random_state=42)
    raise ValueError(f"Unknown model name: {name}")


def train_all():
    models_dir = ROOT_DIR / "models"
    os.makedirs(models_dir, exist_ok=True)

    # =========================================================================
    # PART 1 — Load and prepare data
    # =========================================================================
    data_path = ROOT_DIR / "data" / "cpgrams_clean.csv"
    df = pd.read_csv(data_path, encoding="utf-8")
    raw_texts = df["text"].astype(str).tolist()

    # Pre-warm batched SpaCy cache cleanly before extracting clean_text/POS/NER,
    # keeping parity with batch_preprocess(raw_texts)
    if len(raw_texts) >= 32:
        _prewarm_cache(raw_texts)
        clean_texts = [_cached_preprocess(t)["clean_text"] for t in raw_texts]
    else:
        clean_texts = [item["clean_text"] for item in batch_preprocess(raw_texts)]

    stemmed_texts = [
        " ".join(stem_tokens(remove_stopwords(word_tokenize(clean_text(t)))))
        for t in raw_texts
    ]

    y_dept = df["department"].values
    y_urgency = df["urgency"].values
    y_resolution = df["resolution"].values

    # =========================================================================
    # PART 2 — Train/test split (80/20 stratified on department, random_state=42)
    # =========================================================================
    idx_train, idx_test = train_test_split(
        np.arange(len(df)),
        test_size=0.20,
        stratify=y_dept,
        random_state=42,
    )

    raw_train = [raw_texts[i] for i in idx_train]
    raw_test = [raw_texts[i] for i in idx_test]
    clean_train = [clean_texts[i] for i in idx_train]
    clean_test = [clean_texts[i] for i in idx_test]
    stem_train = [stemmed_texts[i] for i in idx_train]
    stem_test = [stemmed_texts[i] for i in idx_test]

    y_dept_train, y_dept_test = y_dept[idx_train], y_dept[idx_test]
    y_urg_train, y_urg_test = y_urgency[idx_train], y_urgency[idx_test]
    y_res_train, y_res_test = y_resolution[idx_train], y_resolution[idx_test]

    # Build shared feature sets for evaluation & artifact saving
    X_train_bow, bow_vec = build_bow(clean_train)
    X_test_bow = bow_vec.transform(clean_test)

    X_train_tfidf, tfidf_vec = build_tfidf(clean_train)
    X_test_tfidf = tfidf_vec.transform(clean_test)

    X_train_comb, _, scaler = build_combined(
        raw_train,
        tfidf_vectorizer=tfidf_vec,
        scaler=None,
        clean_texts=clean_train,
    )
    X_test_comb, _, _ = build_combined(
        raw_test,
        tfidf_vectorizer=tfidf_vec,
        scaler=scaler,
        clean_texts=clean_test,
    )

    X_train_rfe, rfe_selector = apply_rfe(X_train_comb, y_dept_train, n_features=500)
    X_test_rfe = rfe_selector.transform(X_test_comb)

    # Feature set accuracies (LogisticRegression baseline for summary comparison)
    lr_bow = LogisticRegression(max_iter=1000).fit(X_train_bow, y_dept_train)
    acc_bow = accuracy_score(y_dept_test, lr_bow.predict(X_test_bow))

    lr_tfidf = LogisticRegression(max_iter=1000).fit(X_train_tfidf, y_dept_train)
    acc_tfidf = accuracy_score(y_dept_test, lr_tfidf.predict(X_test_tfidf))
    f1_tfidf = f1_score(
        y_dept_test,
        lr_tfidf.predict(X_test_tfidf),
        average="weighted",
        zero_division=0,
    )

    # =========================================================================
    # PART 3 — Department classifier (Combined + RFE)
    # =========================================================================
    print("=" * 70)
    print("PART 3: DEPARTMENT CLASSIFIER COMPARISON (Combined + RFE)")
    print("=" * 70)

    candidates = [
        ("LogisticRegression", _make_model("LogisticRegression")),
        ("RandomForestClassifier", _make_model("RandomForestClassifier")),
        ("SVC", _make_model("SVC")),
    ]

    best_dept_name = ""
    best_dept_model = None
    best_dept_acc = -1.0
    best_dept_f1 = -1.0
    lr_comb_acc = 0.0

    for algo_name, clf in candidates:
        clf.fit(X_train_rfe, y_dept_train)
        preds = clf.predict(X_test_rfe)
        acc = accuracy_score(y_dept_test, preds)
        f1 = f1_score(y_dept_test, preds, average="weighted", zero_division=0)

        if algo_name == "LogisticRegression":
            lr_comb_acc = acc

        print(f"\n--- {algo_name} ---")
        print(f"Accuracy:    {acc:.4f}")
        print(f"Weighted F1: {f1:.4f}")
        print(classification_report(y_dept_test, preds, zero_division=0))

        if (acc, f1) > (best_dept_acc, best_dept_f1):
            best_dept_acc = acc
            best_dept_f1 = f1
            best_dept_name = algo_name
            best_dept_model = clf

    joblib.dump(lr_tfidf, models_dir / "department_classifier.pkl", compress=3)
    print(
        "TF-IDF LogisticRegression saved as department classifier "
        f"(Accuracy={acc_tfidf:.4f}, Weighted F1={f1_tfidf:.4f})"
    )

    # =========================================================================
    # PART 4 — Urgency classifier (Combined feature matrix, no RFE)
    # =========================================================================
    print("\n" + "=" * 70)
    print("PART 4: URGENCY CLASSIFIER (RandomForestClassifier on Combined)")
    print("=" * 70)

    urg_clf = RandomForestClassifier(
        n_estimators=30,
        max_depth=10,
        min_samples_leaf=4,
        max_features="sqrt",
        random_state=42,
    )
    urg_clf.fit(X_train_comb, y_urg_train)
    urg_preds = urg_clf.predict(X_test_comb)
    urg_acc = accuracy_score(y_urg_test, urg_preds)
    urg_f1 = f1_score(y_urg_test, urg_preds, average="weighted", zero_division=0)

    print(f"Accuracy:    {urg_acc:.4f}")
    print(f"Weighted F1: {urg_f1:.4f}")
    print(classification_report(y_urg_test, urg_preds, zero_division=0))

    with open(models_dir / "urgency_classifier.pkl", "wb") as f:
        pickle.dump(urg_clf, f, protocol=4)

    # =========================================================================
    # PART 5 — Resolution classifier (Combined feature matrix)
    # =========================================================================
    print("\n" + "=" * 70)
    print("PART 5: RESOLUTION CLASSIFIER (LogisticRegression on Combined)")
    print("=" * 70)

    res_clf = LogisticRegression(max_iter=1000)
    res_clf.fit(X_train_comb, y_res_train)
    res_preds = res_clf.predict(X_test_comb)
    res_acc = accuracy_score(y_res_test, res_preds)
    res_f1 = f1_score(y_res_test, res_preds, average="weighted", zero_division=0)

    print(f"Accuracy:    {res_acc:.4f}")
    print(f"Weighted F1: {res_f1:.4f}")
    print(classification_report(y_res_test, res_preds, zero_division=0))

    joblib.dump(res_clf, models_dir / "resolution_classifier.pkl")

    # Persist matched vectorizers, scaler, and RFE selector aligned with models above
    save_artifacts(bow_vec, tfidf_vec, scaler, rfe_selector, path=str(models_dir))

    # =========================================================================
    # PART 6 — Stemming vs Lemmatization comparison
    # =========================================================================
    print("\n" + "=" * 70)
    print("PART 6: STEMMING VS LEMMATIZATION COMPARISON")
    print("=" * 70)

    X_stem_train_tfidf, stem_tfidf_vec = build_tfidf(stem_train)
    X_stem_train_comb, _, stem_scaler = build_combined(
        raw_train,
        tfidf_vectorizer=stem_tfidf_vec,
        scaler=None,
        clean_texts=stem_train,
    )
    X_stem_test_comb, _, _ = build_combined(
        raw_test,
        tfidf_vectorizer=stem_tfidf_vec,
        scaler=stem_scaler,
        clean_texts=stem_test,
    )
    X_stem_train_rfe, stem_rfe = apply_rfe(
        X_stem_train_comb, y_dept_train, n_features=500
    )
    X_stem_test_rfe = stem_rfe.transform(X_stem_test_comb)

    stem_clf = _make_model(best_dept_name)
    stem_clf.fit(X_stem_train_rfe, y_dept_train)
    acc_stem = accuracy_score(y_dept_test, stem_clf.predict(X_stem_test_rfe))
    acc_lemma = best_dept_acc

    norm_winner = (
        "Lemmatization"
        if acc_lemma >= acc_stem
        else "Stemming"
    )

    # =========================================================================
    # PART 7 — Summary table & training_summary.txt
    # =========================================================================
    lines = [
        "=" * 74,
        "CIVIC VOICE — MODEL TRAINING SUMMARY",
        "=" * 74,
        f"Dataset: {data_path.name} | Total rows: {len(df)} | Train: {len(idx_train)} | Test: {len(idx_test)}",
        "",
        "1. TRAINED MODELS SUMMARY",
        "-" * 74,
        f"{'Task':<24} | {'Algorithm':<24} | {'Accuracy':<9} | {'Weighted F1':<11}",
        "-" * 74,
        f"{'Department Classifier':<24} | {'TF-IDF LogisticRegression':<24} | {acc_tfidf:<9.4f} | {f1_tfidf:<11.4f}",
        f"{'Urgency Classifier':<24} | {'RandomForestClassifier':<24} | {urg_acc:<9.4f} | {urg_f1:<11.4f}",
        f"{'Resolution Classifier':<24} | {'LogisticRegression':<24} | {res_acc:<9.4f} | {res_f1:<11.4f}",
        "",
        "2. FEATURE SET COMPARISON (Department Classification / LogisticRegression)",
        "-" * 74,
        f"{'Feature Set':<36} | {'Shape':<16} | {'Accuracy':<9}",
        "-" * 74,
        f"{'Set 1: Bag of Words':<36} | {str(X_train_bow.shape):<16} | {acc_bow:<9.4f}",
        f"{'Set 2: TF-IDF':<36} | {str(X_train_tfidf.shape):<16} | {acc_tfidf:<9.4f}",
        f"{'Set 3: Combined + RFE (500)':<36} | {str(X_train_rfe.shape):<16} | {lr_comb_acc:<9.4f}",
        "",
        f"3. STEMMING VS LEMMATIZATION ({best_dept_name} on Combined + RFE)",
        "-" * 74,
        f"{'Normalization Method':<36} | {'Accuracy':<9}",
        "-" * 74,
        f"{'Stemming (PorterStemmer)':<36} | {acc_stem:<9.4f}",
        f"{'Lemmatization (SpaCy)':<36} | {acc_lemma:<9.4f}",
        "-" * 74,
        f"Better performing method: {norm_winner} (Delta = {abs(acc_lemma - acc_stem):.4f})",
        "=" * 74,
    ]
    summary_text = "\n".join(lines)
    print("\n" + summary_text)

    summary_path = models_dir / "training_summary.txt"
    summary_path.write_text(summary_text + "\n", encoding="utf-8")


# PART 8 — Main block
if __name__ == "__main__":
    train_all()
    print("All models saved successfully")
