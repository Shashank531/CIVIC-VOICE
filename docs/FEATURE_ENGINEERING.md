# Feature Engineering Documentation

## File
features/feature_engineering.py

## Purpose
Convert what NLP understood from the complaint into structured
numbers that machine learning models can work with.

## Three Feature Sets (All Built and Compared)

---

### Feature Set 1 — Bag of Words
- Tool: CountVectorizer (Scikit-learn)
- max_features: 5000
- ngram_range: (1, 2)
- min_df: 2
- Output: Sparse matrix of shape (n_complaints, 5000)

---

### Feature Set 2 — TF-IDF
- Tool: TfidfVectorizer (Scikit-learn)
- max_features: 5000
- ngram_range: (1, 2)
- sublinear_tf: True
- min_df: 2
- Output: Sparse matrix of shape (n_complaints, 5000)

---

### Feature Set 3 — Combined

#### Component A: TF-IDF Vector (5000 features)

#### Component B: POS Distribution Features (5 features)
| Feature | Description |
|---------|-------------|
| noun_count | Number of nouns in complaint |
| verb_count | Number of verbs in complaint |
| adj_count | Number of adjectives in complaint |
| noun_ratio | noun_count / total_tokens |
| verb_ratio | verb_count / total_tokens |

#### Component C: NER Flag Features (4 features)
| Feature | Description |
|---------|-------------|
| has_location | 1 if GPE entity found else 0 |
| has_person | 1 if PERSON entity found else 0 |
| has_org | 1 if ORG entity found else 0 |
| has_date | 1 if DATE entity found else 0 |

#### Component D: Urgency Signal Features (5 features)
| Feature | Description |
|---------|-------------|
| numeric_count | Count of numbers in complaint |
| sentence_count | Number of sentences |
| avg_sentence_length | Average words per sentence |
| punctuation_density | Punctuation marks / total characters |
| sentiment_score | Polarity score from TextBlob |

#### Scaling
- All numeric features (B, C, D) normalized using MinMaxScaler
- TF-IDF already normalized inherently

#### Feature Selection
- RFE applied on Combined set
- Reduces to top 500 most discriminative features
- Stepwise selection also tested and compared

---

## Academic Feature Comparison Study

| Feature Set | Department Accuracy | Urgency Accuracy | Notes |
|-------------|---------------------|------------------|-------|
| BoW | TBD | TBD | Baseline |
| TF-IDF | TBD | TBD | Weighted |
| Combined | TBD | TBD | Full pipeline |

Results filled after model training.
