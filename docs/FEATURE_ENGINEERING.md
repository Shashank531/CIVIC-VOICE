# Feature Engineering Documentation

## File
`features/feature_engineering.py`

## Purpose
Transform preprocessed text and linguistic metadata into numerical matrices for scikit-learn classifiers.

## Feature Sets Built & Compared

### Feature Set 1 — Bag of Words (`build_bow`)
- `CountVectorizer(max_features=5000, ngram_range=(1, 2), min_df=2)`
- Train shape: `(25200, 5000)`

### Feature Set 2 — TF-IDF (`build_tfidf`)
- `TfidfVectorizer(max_features=5000, ngram_range=(1, 2), sublinear_tf=True, min_df=2)`
- Train shape: `(25200, 5000)`

### Feature Set 3 — Combined + RFE (`build_combined` + `apply_rfe`)
1. **Component A:** TF-IDF vector (`5,000` features)
2. **Component B — POS Distribution (`get_pos_features`, 5 features):** `noun_count`, `verb_count`, `adj_count`, `noun_ratio`, `verb_ratio`
3. **Component C — NER Flags (`get_ner_features`, 4 features):** `has_location`, `has_person`, `has_org`, `has_date`
4. **Component D — Urgency Signals (`get_urgency_features`, 5 features):** `numeric_count`, `sentence_count`, `avg_sentence_length`, `punctuation_density`, `sentiment_score` (TextBlob)
5. **Scaling:** `MinMaxScaler` fit on numeric features B–D
6. **Feature Selection (`RFE`):** `LogisticRegression`-guided RFE reduces the combined matrix to the **top 500** features for comparison experiments (`(25200, 500)`). Production department routing uses the full TF-IDF matrix, preserving useful vocabulary such as local civic terms.
7. **Batch Optimization (`_prewarm_cache`):** Uses `nlp.pipe(..., batch_size=256)` for large corpora during training/evaluation.

---

## Feature Set Comparison Study (`models/training_summary.txt`, standard stratified 80/20 split, `n_test = 6,300`)

| Feature Set | Train Shape | Department Accuracy (`LogisticRegression`) | Department Accuracy (`RandomForestClassifier`, 40 trees) | Notes |
|-------------|-------------|--------------------------------------------|----------------------------------------------------------|-------|
| Set 1: Bag of Words | `(25200, 5000)` | `0.9978` | — | High-dimensional sparse word counts |
| Set 2: TF-IDF | `(25200, 5000)` | `0.9870` | — | Production department input; sublinear TF-weighted unigrams + bigrams |
| Set 3: Combined + RFE (`500`) | `(25200, 500)` | `0.8557` | **`0.9798`** *(40-tree comparison)* | Compact comparison pipeline + linguistic signals |
