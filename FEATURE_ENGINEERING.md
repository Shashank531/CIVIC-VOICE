# Feature Engineering Documentation

## Overview
Three feature sets are built and compared:
1. Bag of Words (BoW)
2. TF-IDF
3. Combined (TF-IDF + POS features + NER flags + Urgency features)

The comparison of these three sets is a core academic 
contribution of this project.

## Feature Set 1 — Bag of Words

### Method
- CountVectorizer from Scikit-learn
- Vocabulary built from training set
- Each complaint becomes a word frequency vector

### Parameters
- max_features: 5000
- ngram_range: (1, 2) — unigrams and bigrams
- min_df: 2 — ignore words appearing in fewer than 2 documents

### Output
- Sparse matrix of shape (n_complaints, 5000)

---

## Feature Set 2 — TF-IDF

### Method
- TfidfVectorizer from Scikit-learn
- Term Frequency × Inverse Document Frequency weighting
- Rare but important words get higher weight

### Parameters
- max_features: 5000
- ngram_range: (1, 2)
- sublinear_tf: True — apply log normalization to TF
- min_df: 2

### Output
- Sparse matrix of shape (n_complaints, 5000)

---

## Feature Set 3 — Combined Feature Matrix

### Component A: TF-IDF Vector (5000 features)
- Same as Feature Set 2

### Component B: POS Distribution Features (5 features)
| Feature | Description |
|---------|-------------|
| noun_count | Number of nouns in complaint |
| verb_count | Number of verbs in complaint |
| adj_count | Number of adjectives in complaint |
| noun_ratio | noun_count / total_tokens |
| verb_ratio | verb_count / total_tokens |

### Component C: NER Flag Features (4 features)
| Feature | Description |
|---------|-------------|
| has_location | 1 if GPE entity found, else 0 |
| has_person | 1 if PERSON entity found, else 0 |
| has_org | 1 if ORG entity found, else 0 |
| has_date | 1 if DATE entity found, else 0 |

### Component D: Urgency Signal Features (5 features)
| Feature | Description |
|---------|-------------|
| numeric_count | Count of numbers in complaint |
| sentence_count | Number of sentences |
| avg_sentence_length | Average words per sentence |
| punctuation_density | Punctuation marks / total chars |
| sentiment_score | Polarity score from TextBlob |

### Scaling
- All numeric features (Components B, C, D) normalized 
  using MinMaxScaler
- TF-IDF features already normalized inherently

### Feature Selection
- Recursive Feature Elimination (RFE) applied on Combined set
- Reduces feature set to top 500 most discriminative features
- Stepwise selection also tested and compared
- Results logged in MODEL_DETAILS.md

### Output
- Dense matrix of shape (n_complaints, ~514 after RFE)

---

## Feature Comparison Study

| Feature Set | Department Accuracy | Urgency Accuracy | Notes |
|-------------|--------------------|--------------------|-------|
| BoW | TBD | TBD | Baseline |
| TF-IDF | TBD | TBD | Weighted |
| Combined | TBD | TBD | Full pipeline |

Results filled in after model training.

## File
features/feature_engineering.py