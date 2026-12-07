import os
import re
import string
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from scipy.sparse import hstack
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.feature_selection import RFE
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler
from textblob import TextBlob

# Allow running both `python features/feature_engineering.py` and module imports from root
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from nlp.preprocessing import (  # noqa: E402
    STOPWORDS,
    clean_text,
    preprocess,
)

_PREPROCESS_CACHE: dict[str, dict] = {}


def _prewarm_cache(texts) -> None:
    """Batch-run SpaCy pipeline via nlp.pipe to populate cache rapidly on large corpora."""
    import spacy
    nlp = spacy.load("en_core_web_sm")

    missing = [str(t) for t in texts if str(t) not in _PREPROCESS_CACHE]
    # Deduplicate while preserving order
    unique_missing = list(dict.fromkeys(missing))
    if len(unique_missing) < 32:
        return

    cleaned_list = [clean_text(t) for t in unique_missing]
    clean_docs = nlp.pipe(cleaned_list, batch_size=256)
    raw_docs = nlp.pipe(unique_missing, batch_size=256)

    for raw_text, c_doc, r_doc in zip(unique_missing, clean_docs, raw_docs):
        lemma_tokens = [
            tok.lemma_
            for tok in c_doc
            if tok.text not in STOPWORDS and not tok.is_punct and len(tok.text) > 1
        ]
        pos_tags = [(tok.text, tok.pos_) for tok in c_doc]
        entities = {"location": [], "person": [], "org": [], "date": [], "numeric": []}
        for ent in r_doc.ents:
            if ent.label_ == "GPE":
                entities["location"].append(ent.text)
            elif ent.label_ == "PERSON":
                entities["person"].append(ent.text)
            elif ent.label_ == "ORG":
                entities["org"].append(ent.text)
            elif ent.label_ == "DATE":
                entities["date"].append(ent.text)
            elif ent.label_ == "CARDINAL":
                entities["numeric"].append(ent.text)

        _PREPROCESS_CACHE[raw_text] = {
            "clean_tokens": lemma_tokens,
            "pos_tags": pos_tags,
            "entities": entities,
            "clean_text": " ".join(lemma_tokens),
        }


def _cached_preprocess(text: str) -> dict:
    """Memoize SpaCy/NLTK preprocessing per text to avoid duplicate parses."""
    key = str(text)
    cached = _PREPROCESS_CACHE.get(key)
    if cached is None:
        cached = preprocess(key)
        _PREPROCESS_CACHE[key] = cached
    return cached


# PART 1 — Feature Set 1: Bag of Words
def build_bow(texts):
    vectorizer = CountVectorizer(max_features=5000, ngram_range=(1, 2), min_df=2)
    matrix = vectorizer.fit_transform(texts)
    return matrix, vectorizer


# PART 2 — Feature Set 2: TF-IDF
def build_tfidf(texts):
    vectorizer = TfidfVectorizer(
        max_features=5000,
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=2,
    )
    matrix = vectorizer.fit_transform(texts)
    return matrix, vectorizer


# PART 3 — POS distribution features
def get_pos_features(texts) -> pd.DataFrame:
    rows = []
    for text in texts:
        pos_tags = _cached_preprocess(text)["pos_tags"]
        total_tokens = max(1, len(pos_tags))
        noun_count = sum(1 for _, tag in pos_tags if tag == "NOUN")
        verb_count = sum(1 for _, tag in pos_tags if tag == "VERB")
        adj_count = sum(1 for _, tag in pos_tags if tag == "ADJ")
        rows.append(
            {
                "noun_count": noun_count,
                "verb_count": verb_count,
                "adj_count": adj_count,
                "noun_ratio": noun_count / total_tokens,
                "verb_ratio": verb_count / total_tokens,
            }
        )
    return pd.DataFrame(rows)


# PART 4 — NER flag features
def get_ner_features(texts) -> pd.DataFrame:
    rows = []
    for text in texts:
        entities = _cached_preprocess(text)["entities"]
        rows.append(
            {
                "has_location": 1 if len(entities["location"]) > 0 else 0,
                "has_person": 1 if len(entities["person"]) > 0 else 0,
                "has_org": 1 if len(entities["org"]) > 0 else 0,
                "has_date": 1 if len(entities["date"]) > 0 else 0,
            }
        )
    return pd.DataFrame(rows)


# PART 5 — Urgency signal features
def get_urgency_features(texts) -> pd.DataFrame:
    rows = []
    for text in texts:
        s = str(text)
        numeric_count = len(re.findall(r"\d+", s))
        sentences = [seg for seg in re.split(r"[.!?]+", s) if seg.strip()]
        sentence_count = max(1, len(sentences))
        word_count = len(s.split())
        avg_sentence_length = word_count / sentence_count
        punct_count = sum(1 for ch in s if ch in string.punctuation)
        punctuation_density = punct_count / max(1, len(s))
        sentiment_score = float(TextBlob(s).sentiment.polarity)
        rows.append(
            {
                "numeric_count": numeric_count,
                "sentence_count": sentence_count,
                "avg_sentence_length": avg_sentence_length,
                "punctuation_density": punctuation_density,
                "sentiment_score": sentiment_score,
            }
        )
    return pd.DataFrame(rows)


# PART 6 — Combined feature matrix
def build_combined(texts, tfidf_vectorizer=None, scaler=None, clean_texts=None):
    tfidf_input = clean_texts if clean_texts is not None else texts
    if tfidf_vectorizer is None:
        tfidf_matrix, tfidf_vectorizer = build_tfidf(tfidf_input)
    else:
        tfidf_matrix = tfidf_vectorizer.transform(tfidf_input)

    pos_df = get_pos_features(texts)
    ner_df = get_ner_features(texts)
    urgency_df = get_urgency_features(texts)

    numeric_df = pd.concat([pos_df, ner_df, urgency_df], axis=1)

    if scaler is None:
        scaler = MinMaxScaler()
        scaled_numeric = scaler.fit_transform(numeric_df.values)
    else:
        scaled_numeric = scaler.transform(numeric_df.values)

    combined_matrix = hstack([tfidf_matrix, scaled_numeric]).tocsr()
    return combined_matrix, tfidf_vectorizer, scaler


# PART 7 — RFE feature selection
def apply_rfe(X, y, n_features=500):
    estimator = LogisticRegression(max_iter=1000)
    target_features = min(n_features, X.shape[1])
    # Percentage step (15%) avoids thousands of sequential fits over 5,000+ sparse columns
    rfe_selector = RFE(
        estimator=estimator,
        n_features_to_select=target_features,
        step=0.15,
    )
    X_reduced = rfe_selector.fit_transform(X, y)
    return X_reduced, rfe_selector


# PART 9 — Save fitted objects
def save_artifacts(bow_vec, tfidf_vec, scaler, rfe, path="models/"):
    os.makedirs(path, exist_ok=True)
    joblib.dump(bow_vec, os.path.join(path, "bow_vectorizer.pkl"))
    joblib.dump(tfidf_vec, os.path.join(path, "tfidf_vectorizer.pkl"))
    joblib.dump(scaler, os.path.join(path, "scaler.pkl"))
    joblib.dump(rfe, os.path.join(path, "rfe_selector.pkl"))


# PART 8 — Feature comparison logger
def compare_feature_sets(df: pd.DataFrame, save_models: bool = False) -> dict:
    if "text" not in df.columns or "department" not in df.columns:
        raise ValueError("df must contain 'text' and 'department' columns.")

    raw_texts = df["text"].astype(str).tolist()
    labels = df["department"].values
    _prewarm_cache(raw_texts)
    clean_texts = [_cached_preprocess(t)["clean_text"] for t in raw_texts]

    idx_train, idx_test = train_test_split(
        np.arange(len(df)),
        test_size=0.20,
        stratify=labels,
        random_state=42,
    )

    raw_train = [raw_texts[i] for i in idx_train]
    raw_test = [raw_texts[i] for i in idx_test]
    clean_train = [clean_texts[i] for i in idx_train]
    clean_test = [clean_texts[i] for i in idx_test]
    y_train = labels[idx_train]
    y_test = labels[idx_test]

    # Set 1: BoW
    X_train_bow, bow_vec = build_bow(clean_train)
    X_test_bow = bow_vec.transform(clean_test)
    clf_bow = LogisticRegression(max_iter=1000)
    clf_bow.fit(X_train_bow, y_train)
    acc_bow = accuracy_score(y_test, clf_bow.predict(X_test_bow))

    # Set 2: TF-IDF
    X_train_tfidf, tfidf_vec = build_tfidf(clean_train)
    X_test_tfidf = tfidf_vec.transform(clean_test)
    clf_tfidf = LogisticRegression(max_iter=1000)
    clf_tfidf.fit(X_train_tfidf, y_train)
    acc_tfidf = accuracy_score(y_test, clf_tfidf.predict(X_test_tfidf))

    # Set 3: Combined (with RFE)
    X_train_comb, comb_tfidf_vec, scaler = build_combined(
        raw_train, tfidf_vectorizer=tfidf_vec, scaler=None, clean_texts=clean_train
    )
    X_test_comb, _, _ = build_combined(
        raw_test,
        tfidf_vectorizer=comb_tfidf_vec,
        scaler=scaler,
        clean_texts=clean_test,
    )
    X_train_rfe, rfe_selector = apply_rfe(X_train_comb, y_train, n_features=500)
    X_test_rfe = rfe_selector.transform(X_test_comb)

    clf_comb = LogisticRegression(max_iter=1000)
    clf_comb.fit(X_train_rfe, y_train)
    acc_comb = accuracy_score(y_test, clf_comb.predict(X_test_rfe))

    print("\n" + "=" * 62)
    print(f"{'Feature Set':<30} | {'Matrix Shape':<16} | {'Accuracy':<10}")
    print("-" * 62)
    print(f"{'Set 1: Bag of Words':<30} | {str(X_train_bow.shape):<16} | {acc_bow:.4f}")
    print(f"{'Set 2: TF-IDF':<30} | {str(X_train_tfidf.shape):<16} | {acc_tfidf:.4f}")
    print(f"{'Set 3: Combined (pre-RFE)':<30} | {str(X_train_comb.shape):<16} | -")
    print(f"{'Set 3: Combined + RFE':<30} | {str(X_train_rfe.shape):<16} | {acc_comb:.4f}")
    print("=" * 62)
    print(f"Features after RFE: {X_train_rfe.shape[1]}")

    if save_models:
        save_artifacts(bow_vec, tfidf_vec, scaler, rfe_selector, path="models/")

    return {
        "bow": float(acc_bow),
        "tfidf": float(acc_tfidf),
        "combined_rfe": float(acc_comb),
    }


# PART 10 — Main test block
if __name__ == "__main__":
    data_path = ROOT_DIR / "data" / "cpgrams_clean.csv"
    df = pd.read_csv(data_path, encoding="utf-8")
    print(f"Loaded {len(df)} rows from {data_path}")
    scores = compare_feature_sets(df, save_models=True)
    print("Accuracy scores:", scores)
