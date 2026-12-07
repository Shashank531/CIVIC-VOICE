import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import train_test_split

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from features.feature_engineering import (  # noqa: E402
    _cached_preprocess,
    _prewarm_cache,
    build_combined,
)


def _balance_training_split(train_df: pd.DataFrame) -> pd.DataFrame:
    """Augment/balance ONLY the training portion (undersample >500 to 500, oversample <300 to 300)."""
    parts = []
    for dept in sorted(train_df["department"].unique()):
        sub = train_df[train_df["department"] == dept]
        n = len(sub)
        if n < 300:
            parts.append(sub.sample(n=300, replace=True, random_state=42))
        elif n > 500:
            parts.append(sub.sample(n=500, random_state=42))
        else:
            parts.append(sub)
    balanced = pd.concat(parts, ignore_index=True)
    return balanced.sample(frac=1, random_state=42).reset_index(drop=True)


def retrain_department_clean():
    data_path = ROOT_DIR / "data" / "cpgrams_clean.csv"
    models_dir = ROOT_DIR / "models"

    df = pd.read_csv(data_path, encoding="utf-8")
    is_syn = df["grievance_id"].astype(str).str.startswith("SYN_")

    # Step 1: Separate unique original (GRV...) vs unique synthetic (SYN_) BEFORE any oversampling
    orig_df = (
        df[~is_syn]
        .drop_duplicates(subset=["text"])
        .reset_index(drop=True)
    )
    syn_unique = (
        df[is_syn]
        .drop_duplicates(subset=["text"])
        .reset_index(drop=True)
    )

    # 80/20 stratified split on ORIGINAL natural-language complaints ONLY
    orig_train_idx, orig_test_idx = train_test_split(
        np.arange(len(orig_df)),
        test_size=0.20,
        stratify=orig_df["department"].values,
        random_state=42,
    )
    orig_train = orig_df.iloc[orig_train_idx].copy()
    orig_test = orig_df.iloc[orig_test_idx].copy()

    # For the remaining 85 synthetic-only departments, also split unique texts 80/20 BEFORE oversampling
    orig_depts = set(orig_df["department"].unique())
    syn_extra = syn_unique[~syn_unique["department"].isin(orig_depts)].reset_index(drop=True)
    syn_core_train = syn_unique[syn_unique["department"].isin(orig_depts)].copy()

    syn_train_idx, syn_test_idx = train_test_split(
        np.arange(len(syn_extra)),
        test_size=0.20,
        stratify=syn_extra["department"].values,
        random_state=42,
    )
    syn_extra_train = syn_extra.iloc[syn_train_idx].copy()
    syn_extra_test = syn_extra.iloc[syn_test_idx].copy()

    # Guarantee zero text overlap between any test row and training rows
    test_texts = set(orig_test["text"]).union(set(syn_extra_test["text"]))
    raw_train = pd.concat([orig_train, syn_core_train, syn_extra_train], ignore_index=True)
    raw_train = raw_train[~raw_train["text"].isin(test_texts)].reset_index(drop=True)

    # Augment (balance/oversample) ONLY the training split
    train_balanced = _balance_training_split(raw_train)

    print("=" * 74)
    print("CIVIC VOICE — CLEAN NO-LEAK DEPARTMENT RETRAINING")
    print("=" * 74)
    print(f"Unique original (GRV) complaints: {len(orig_df)} ({orig_df['department'].nunique()} depts)")
    print(f"Natural-language test set (unseen orig_test): {len(orig_test)} rows")
    print(f"Unseen unique synthetic test set (85 depts):  {len(syn_extra_test)} rows")
    print(f"Training rows before balancing:               {len(raw_train)} rows")
    print(f"Training rows after train-only augmentation:  {len(train_balanced)} rows ({train_balanced['department'].nunique()} depts)")

    # Load existing shared vectorizers/scaler/RFE untouched so urgency & resolution models stay 100% compatible
    tfidf_vec = joblib.load(models_dir / "tfidf_vectorizer.pkl")
    scaler = joblib.load(models_dir / "scaler.pkl")
    rfe_selector = joblib.load(models_dir / "rfe_selector.pkl")

    all_texts = (
        train_balanced["text"].astype(str).tolist()
        + orig_test["text"].astype(str).tolist()
        + syn_extra_test["text"].astype(str).tolist()
    )
    _prewarm_cache(all_texts)

    def featurize(frame: pd.DataFrame):
        raw_t = frame["text"].astype(str).tolist()
        clean_t = [_cached_preprocess(t)["clean_text"] for t in raw_t]
        comb, _, _ = build_combined(
            raw_t,
            tfidf_vectorizer=tfidf_vec,
            scaler=scaler,
            clean_texts=clean_t,
        )
        return rfe_selector.transform(comb)

    X_train_rfe = featurize(train_balanced)
    y_train = train_balanced["department"].values

    X_orig_test_rfe = featurize(orig_test)
    y_orig_test = orig_test["department"].values

    X_syn_test_rfe = featurize(syn_extra_test)
    y_syn_test = syn_extra_test["department"].values

    clf = RandomForestClassifier(
        n_estimators=200,
        class_weight="balanced_subsample",
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train_rfe, y_train)

    orig_preds = clf.predict(X_orig_test_rfe)
    orig_acc = accuracy_score(y_orig_test, orig_preds)
    orig_f1 = f1_score(y_orig_test, orig_preds, average="weighted", zero_division=0)

    syn_preds = clf.predict(X_syn_test_rfe)
    syn_acc = accuracy_score(y_syn_test, syn_preds)
    syn_f1 = f1_score(y_syn_test, syn_preds, average="weighted", zero_division=0)

    combined_preds = np.concatenate([orig_preds, syn_preds])
    combined_true = np.concatenate([y_orig_test, y_syn_test])
    overall_acc = accuracy_score(combined_true, combined_preds)
    overall_f1 = f1_score(combined_true, combined_preds, average="weighted", zero_division=0)

    print("\n" + "-" * 74)
    print("HONEST NO-LEAK EVALUATION RESULTS (RandomForestClassifier)")
    print("-" * 74)
    print(f"Natural-language only test set (12 orig depts, n={len(orig_test)}): Accuracy = {orig_acc:.4f} | Weighted F1 = {orig_f1:.4f}")
    print(f"Unseen unique synthetic test set (85 depts, n={len(syn_extra_test)}):     Accuracy = {syn_acc:.4f} | Weighted F1 = {syn_f1:.4f}")
    print(f"Combined unseen 97-class test set (n={len(combined_true)}):              Accuracy = {overall_acc:.4f} | Weighted F1 = {overall_f1:.4f}")
    print("\nNatural-language test set classification report:")
    print(classification_report(y_orig_test, orig_preds, zero_division=0))

    out_path = models_dir / "department_classifier.pkl"
    joblib.dump(clf, out_path)
    print(f"Saved clean-split RandomForestClassifier to {out_path} ({len(clf.classes_)} classes)")


if __name__ == "__main__":
    retrain_department_clean()
