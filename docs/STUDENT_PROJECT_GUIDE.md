# Civic Voice: Complete Student & Technical Guide to the Project

This guide explains **everything** about how **Civic Voice** was built—end to end, from raw datasets and text preprocessing to feature engineering, machine-learning training, artifact verification, live FastAPI inference, SQLite/CSV persistence, frontend-to-backend proxying, Docker deployment, and automated API testing.

It is written for a student or reviewer who wants every technical detail, file responsibility, hyperparameter, design decision, and limitation in one place without having to piece them together across the repository.

---

## 1. The Project in One Picture

**Civic Voice** is an NLP and Machine Learning civic-grievance routing and analysis prototype. A citizen submits a complaint in plain English or romanized Hinglish, and the system passes it through an inference pipeline answering four structured questions:

```text
Citizen Browser (React 19 + Vite, calls relative /api/*)
    |
    +--> Proxy Layer:
    |      - Local dev: Vite server.proxy (/api/* -> http://127.0.0.1:8000/*)
    |      - Docker prod: Nginx (/api/ -> http://api:8000/)
    |
    v
FastAPI Backend (api/main.py -> POST /analyze)
    |-- 1. Input check (min 10 chars) + Citizen Code check (SQLite users table)
    |-- 2. NLP preprocessing (nlp/preprocessing.py -> clean, NLTK tokenize,
    |      English-only stopwords retaining Hinglish, spaCy lemma + POS + NER)
    |
    +--> Department Path (Production):
    |      lemmatized text -> tfidf_vectorizer.pkl (5,000 cols)
    |      -> department_classifier.pkl (LogisticRegression) -> 1 of 97 Ministries
    |
    +--> Urgency & Resolution Path (Production):
    |      build_combined() -> 5,000 TF-IDF + 14 MinMaxScaler numeric cols
    |      = 5,014-feature CSR sparse matrix
    |      |-- Urgency: _check_urgency_override() runs FIRST
    |      |     (Critical kw -> 0.99 | High kw -> 0.85 | else RandomForestClassifier)
    |      +-- Resolution: resolution_classifier.pkl (LogisticRegression)
    |            -> Fast (3-7 days) / Medium (8-30 days) / Slow (30+ days)
    |
    |-- 3. Policy Summarizer (nlp/policy_summarizer.py):
    |      detect_context() (urban/rural regex) -> URBAN_POLICY_VARIANTS or
    |      top-3 TF-IDF cosine-similarity sentences from inline POLICY_DATA (97 depts)
    |
    +-- 4. Persistence (api/database.py):
           INSERT into SQLite data/civic_voice.db (users, complaints, complaint_feedback)
           + immediate _sync_csv_exports() -> data/users.csv, user_complaints.csv, feedback.csv
```

> **Crucial architectural point:** The three ML tasks are **three separate scikit-learn models**, and they do **not** take the same input matrix.
> - **Department** uses the **full 5,000-column TF-IDF** vector (`LogisticRegression`).
> - **Urgency** and **Resolution** use the **5,014-column Combined** matrix (`RandomForestClassifier` and `LogisticRegression` respectively).
> - **RFE (`5,014 -> 500`)** was tested purely as an offline feature-selection experiment and is **not** loaded or used in live `/analyze` predictions.

---

## 2. What Problem Is the Project Solving?

A citizen filing a grievance on a public portal faces a black box:

> *"In Kalyan, people keep putting up unauthorized banners on municipal poles and blocking the footpath."*

A human immediately recognizes this as an urban municipal violation requiring action. A raw ML model cannot read unstructured strings directly. Civic Voice converts raw text into numerical representations to estimate:

1. **Department Routing:** Which of **97** Government of India Central Ministries and Departments best owns the complaint (`department` + `department_confidence`).
2. **Urgency Tier:** Whether the complaint reads as `Critical`, `High`, `Medium`, or `Low` (`urgency_level`, `urgency_score`, `urgency_override`).
3. **Resolution Bucket:** Whether its learned turnaround category is `Fast` (`Expected in 3-7 days`), `Medium` (`Expected in 8-30 days`), or `Slow` (`Expected in 30+ days`).
4. **Actionable Policy Context:** Relevant stored policy guidance tailored to urban vs. rural phrasing where applicable (`policy_summary`).

### Central vs. Local Municipal Scope

The 97 output classes come from central ministries and departments, not thousands of individual municipal corporations or gram panchayats. Local civic issues (garbage collection, blocked drains, streetlights, potholes, unauthorized hoardings, illegal construction) are therefore mapped during training to the closest central class—typically **Ministry of Housing and Urban Affairs**—rather than adding hardcoded post-prediction routing overrides. Civic Voice is a **prototype decision-support tool**, not an official government filing portal.

---

## 3. Dataset: Sources, Construction, Balancing & Label Provenance

### 3.1 Source Files and Schema (`data/`)

| File | Contents | Documented & Observed Scale |
|---|---|---|
| `data/cpgrams_raw.csv` | Real citizen grievances from CPGRAMS (`pgportal.gov.in`) across `12` core ministries | Pre-expansion base in project docs: `4,396` unique `GRV` texts; current on-disk `cpgrams_raw.csv` holds `3,110` rows, and `cpgrams_clean.csv` retains `3,986` unique `GRV` rows |
| `data/synthetic_complaints.csv` | Template-generated grievances generated by `data/generate_synthetic.py` across all `97` departments | `15,030` unique generated texts, including `480` local-civic examples (`SYN_LOCAL_0001`–`0480`) mapped to Housing and Urban Affairs |
| `data/cpgrams_clean.csv` | Final merged, deduplicated, and class-balanced training table | `31,500` total rows × `5` columns across all `97` departments (`16,455` unique complaint texts due to oversampling repeats) |

**Exact columns in `data/cpgrams_clean.csv`:**
1. `grievance_id` — Origin prefix (`GRV...` for real CPGRAMS complaints, `SYN_...` for synthetic department rows, `SYN_LOCAL_...` for the 480 local-civic Housing/Urban rows).
2. `text` — Complaint string.
3. `department` — Target ministry/department name (97 unique strings).
4. `urgency` — Target tier (`Critical`, `High`, `Medium`, `Low`).
5. `resolution` — Target pace bucket (`Fast`, `Medium`, `Slow`).

> **Reproduction nuance (`data/generate_synthetic.py`):** Notice that `generate_synthetic.py` reads an **existing** `data/cpgrams_clean.csv` (if present on disk) to preserve real `GRV` rows before merging `all_syn` and rebalancing—it does **not** directly read `data/cpgrams_raw.csv`. All CSVs under `data/` are excluded from Git tracking via `.gitignore`.

### 3.2 How Synthetic Complaints Are Built (`data/generate_synthetic.py`)

With `random.seed(42)` and `target_per_dept = 150`:
- `DEPARTMENT_TEMPLATES` stores curated civic issue subcategories per department.
- `build_complaint_text(subcat)` randomly combines five parts: a `PREFIXES` opening, a `BODY_TEMPLATES` sentence frame containing `{location}`, `{subcat}`, and `{time_expr}`, plus `LOCATION_SAMPLES`, `TIME_EXPRESSIONS`, and `SUFFIXES`.
- Global `seen_texts` tracking prevents generating exact duplicate strings.
- `LOCAL_CIVIC_TRAINING_EXAMPLES` supplies municipal topics (garbage dumping, blocked drains, broken footpaths, unauthorized banners/hoardings, stray dogs, park encroachment, non-working streetlights, illegal construction) up to `LOCAL_CIVIC_TRAINING_TARGET = 480` rows labeled `Ministry of Housing and Urban Affairs`.

### 3.3 Deduplication and 3-Tier Balancing Rule

Before balancing, `generate_synthetic.py` drops duplicate `text` rows (`drop_duplicates(subset=["text"])`). Then `balance_dataset()` enforces three department-size tiers with `random_state=42`:
- **Fewer than 300 rows:** Oversample *with replacement* (`replace=True`) up to `300`.
- **300 to 500 rows:** Keep unchanged.
- **More than 500 rows:** Randomly downsample to `500`.

Shuffling yields `31,500` total rows from `16,455` unique texts (`15,045` rows are exact repeats from `<300 -> 300` oversampling). **Oversampling equalizes department counts without adding new linguistic phrasing.**

### 3.4 Target Label Assignment (Critical Transparency)

1. **Department (`department`):** Reliable — taken directly from the original CPGRAMS record or the generating template's department key.
2. **Urgency (`urgency`):** Heuristic keyword rule in `add_urgency_label(text)` — **not human-annotated**:
   - **Critical** if lowercase text matches any of: `death`, `died`, `accident`, `emergency`, `attack`, `fire`, `flood`, `dangerous`, `urgent`, `life`, `threat`, `rape`, `murder`, `fatal`, `suicide`, `radiation`.
   - Else **High** if text matches any of: `pending`, `delayed`, `not working`, `no response`, `ignored`, `waiting`, `unresolved`, `repeated`, `harassment`, `corruption`, `fraud`, `scam`, `bribe`, `weeks`, `months`, `overcharging`, `misappropriated`, `encroachment`, `frozen`.
   - Else **Medium** if text matches any of: `problem`, `issue`, `request`, `please`, `help`, `complaint`, `refund`, `wrong`, `inform`, `regarding`, `dikkat`, `shikayat`, `pareshaan`.
   - Else **Low**.
   - **Class distribution in `data/cpgrams_clean.csv`:**
     - Pre-480-civic baseline snapshot: `High` `20,998` (`66.7%`), `Critical` `4,563` (`14.5%`), `Medium` `3,705` (`11.8%`), `Low` `2,234` (`7.1%`).
     - Current on-disk CSV (`31,500` rows post-480-civic): `High` `21,285` (`67.6%`), `Critical` `4,477` (`14.2%`), `Medium` `3,687` (`11.7%`), `Low` `2,051` (`6.5%`).
3. **Resolution (`resolution`):** Synthetic pseudo-random assignment in `add_resolution_label(index)` (`random.Random(index).random()`): `< 0.3` → `Fast`, `< 0.7` → `Medium`, else `Slow` (`30% / 40% / 30%`).
   - Current on-disk CSV distribution: `Medium` `12,757`, `Fast` `9,567`, `Slow` `9,176` (pre-480 baseline: `12,898 / 9,435 / 9,167`).

> **Why this matters:** A high score against rule-generated or seeded labels proves the classifier learned the **labeling rule or class prior**, *not* human caseworker urgency judgment or real government turnaround speed.

---

## 4. NLP Preprocessing Pipeline (`nlp/preprocessing.py`)

### 4.1 Startup Optimization & Lazy Loading

- **Conditional NLTK check:** Loops over `(('tokenizers/punkt',), 'punkt')`, `(('corpora/stopwords',), 'stopwords')`, `(('corpora/wordnet', 'corpora/wordnet.zip'), 'wordnet')`, `(('taggers/averaged_perceptron_tagger', 'taggers/averaged_perceptron_tagger_eng'), 'averaged_perceptron_tagger')`, and `(('tokenizers/punkt_tab',), 'punkt_tab')`. It calls `nltk.data.find(...)` first and downloads only if missing, preventing redundant startup delays.
- **Lazy-cached spaCy (`_get_nlp()`):** Module global `_nlp = None` defers `spacy.load("en_core_web_sm")` until the first actual NLP call so FastAPI boots cleanly without blocking module import.
- **Training-time batch acceleration (`_prewarm_cache()` in `features/feature_engineering.py`):** On batches of `>= 32` texts, deduplicates strings and runs `nlp.pipe(..., batch_size=256)` over cleaned and raw texts, populating `_PREPROCESS_CACHE` so duplicated/oversampled training rows are parsed once instead of repeatedly.

### 4.2 Stage-by-Stage Execution inside `preprocess(text)`

| Stage | Function | What It Does | Output Key |
|---|---|---|---|
| 1. Clean | `clean_text(text)` | Lowercases, collapses `\s+` to single spaces, strips ends | `cleaned` (intermediate) |
| 2. Tokenize | `nltk.tokenize.word_tokenize(cleaned)` | Word/punctuation token splitting | `tokens` (intermediate) |
| 3. Stopwords | `remove_stopwords(tokens)` | Removes `STOPWORDS = set(stopwords.words('english'))`, punctuation, and 1-char tokens | `filtered_tokens` (used for stemming branch) |
| 4. Lemmatize **[Prod]** | `lemmatize_text(cleaned)` | Runs spaCy `en_core_web_sm` on `cleaned`; keeps `token.lemma_` when `token.text not in STOPWORDS`, `not token.is_punct`, and `len(token.text) > 1` | `clean_tokens` & space-joined `clean_text` |
| 5. Stem *(Comparison)* | `stem_tokens(filtered_tokens)` | Applies `PorterStemmer` to stopword-filtered tokens | `stemmed_tokens` |
| 6. POS Tag | `get_pos_tags(cleaned)` | Returns `[(token.text, token.pos_), ...]` from spaCy | `pos_tags` |
| 7. NER | `get_entities(text)` *(runs on raw case-preserved `text`)* | Maps `GPE`→`location`, `PERSON`→`person`, `ORG`→`org`, `DATE`→`date`, `CARDINAL`→`numeric` | `entities` dict |
| 8. N-grams | `get_ngrams(lemma_tokens, n)` | Builds 2-word and 3-word sequences via `nltk.ngrams` | `bigrams`, `trigrams` |

*Notice an important detail in lines 126–135 of `nlp/preprocessing.py`:* `lemmatize_text()` and `get_pos_tags()` run on lowercased `cleaned`, whereas `get_entities()` runs on the **original-cased `text`** so capitalized names (`Kalyan`, `EPFO`, `Mumbai`) still trigger spaCy's named-entity recognizer! Meanwhile, `CountVectorizer` and `TfidfVectorizer` independently generate unigrams + bigrams (`ngram_range=(1, 2)`) directly from the space-joined `clean_text` string.

### 4.3 Worked Example

- **Raw input:** `"My street in Pune has no lights since 3 months and PWD is not responding!"`
- **Lemmatized `clean_text`:** `"street pune light since month pwd respond"` (`lights`→`light`, `months`→`month`, `responding`→`respond`; `"street"`, `"pune"`, `"pwd"` retained).
- **Stemming contrast (`PorterStemmer`):** chops endings (`"respond"` vs. suffixes on longer words), tested only in the historical normalization comparison—spaCy lemmatization runs in production because it preserves valid dictionary forms needed alongside POS/NER.

### 4.4 Hinglish Support: Capability & Honest Limit

Because `STOPWORDS` only filters English words, romanized Hindi terms such as `bijli`, `paani`, `sadak`, `nahi`, `kachra`, `gaddha`, and `shikayat` pass unstripped into TF-IDF and help route code-mixed grievances. However, `en_core_web_sm` is strictly an **English** model: lemmatization, POS tagging, and NER recall degrade on Devanagari script or heavily code-mixed syntax, so Civic Voice must be described as **English + romanized Hinglish-tolerant**, not full multilingual NLP.

---

## 5. Feature Engineering (`features/feature_engineering.py`)

`features/feature_engineering.py` implements three sparse feature representations plus an offline dimensionality-reduction experiment.

### 5.1 Representation 1: Bag of Words (`build_bow`) — *Standalone Experiment*
- Uses `CountVectorizer(max_features=5000, ngram_range=(1, 2), min_df=2)` fitted on `clean_text`.
- Counts unigrams and bigrams occurring in at least 2 documents; capped at top 5,000 terms.
- Saved as `models/bow_vectorizer.pkl` and loaded at API startup, **never concatenated with TF-IDF** and **not called during live `/analyze` inference**.

### 5.2 Representation 2: TF-IDF (`build_tfidf`) — *Production: Department*
- Uses `TfidfVectorizer(max_features=5000, ngram_range=(1, 2), sublinear_tf=True, min_df=2)`.
- `sublinear_tf=True` replaces raw term frequency $tf$ with $1 + \log(tf)$ so repeated filler words do not overpower rare ministry-specific terms (e.g., `epfo`, `panchayat`, `pension`, `dgca`).
- Saved as `models/tfidf_vectorizer.pkl` (`5,000` columns). **This full 5,000-column matrix is the exact live input to `department_classifier.pkl`.**

### 5.3 Representation 3: Combined Matrix (`build_combined`) — *Production: Urgency & Resolution*
Concatenates the `5,000` TF-IDF columns with **`14` engineered numeric features** scaled to `[0, 1]` using `MinMaxScaler` via `scipy.sparse.hstack([tfidf_matrix, scaled_numeric]).tocsr()` → **`5,014` features total**.

Why scale *before* `hstack`? Counts like `avg_sentence_length` (`15.0`) or `numeric_count` (`4`) are orders of magnitude larger than TF-IDF weights (`0.0`–`1.0`); `MinMaxScaler` puts all 14 numeric columns on `[0, 1]` so they do not swamp sparse text weights.

| Group | Feature Name | Formula / Extraction Rule (`features/feature_engineering.py`) | Count |
|---|---|---|---|
| **POS (`get_pos_features`)** | `noun_count`, `verb_count`, `adj_count` | Counts of spaCy tags `NOUN`, `VERB`, `ADJ` in `pos_tags` | 3 |
| | `noun_ratio`, `verb_ratio` | `noun_count / max(1, len(pos_tags))` and `verb_count / max(1, len(pos_tags))` | 2 |
| **NER Binary (`get_ner_features`)** | `has_location`, `has_person`, `has_org`, `has_date` | `1` if `len(entities[key]) > 0` else `0` (mapped from `GPE`, `PERSON`, `ORG`, `DATE`) | 4 |
| **Urgency / Style (`get_urgency_features`)** | `numeric_count` | `len(re.findall(r"\d+", text))` (numbers like `"60 days"`, `"2 accidents"`) | 1 |
| | `sentence_count` | `max(1, len([seg for seg in re.split(r"[.!?]+", text) if seg.strip()]))` | 1 |
| | `avg_sentence_length` | `len(text.split()) / sentence_count` | 1 |
| | `punctuation_density` | `sum(1 for ch in text if ch in string.punctuation) / max(1, len(text))` | 1 |
| | `sentiment_score` | `float(TextBlob(text).sentiment.polarity)` in `[-1.0, +1.0]` | 1 |
| **Total Engineered Numeric Columns** | | | **14** |

> *Clarification on numeric NER:* `preprocess()` extracts `CARDINAL` entities into `entities["numeric"]` for UI display (`extracted_entities.numeric_mentions` in `/analyze`), whereas the 4 NER flags in the `5,014` ML matrix check only `location`, `person`, `org`, and `date`, and digit volume enters via `numeric_count`.

### 5.4 Representation 4: RFE Reduction (`apply_rfe`) — *Rejected Offline Experiment*
- Runs `RFE(estimator=LogisticRegression(max_iter=1000), n_features_to_select=500, step=0.15)` over the `5,014`-column Combined matrix.
- Eliminates 15% of weakest-weighted columns per iteration instead of 1 column at a time across 5,014 dimensions.
- **Rejected for production** because dropping 4,514 columns stripped rare-but-decisive department vocabulary needed to separate 97 ministries (`LogisticRegression` accuracy dropped from `98.70%` on full TF-IDF to `85.57%` on Combined + RFE).

---

## 6. Training Pipelines, Saved `.pkl` Artifacts & Verification

The repo contains **two** training scripts for clear historical/methodological reasons:

| Aspect | `models/train_models.py` (Full Pipeline Run) | `models/retrain_department.py` (Targeted Clean Department Run) |
|---|---|---|
| **Purpose** | Runs full 3-task training + feature-set / stemming comparisons + writes `training_summary.txt` | Retrains **only** `department_classifier.pkl` after adding the 480 local-civic rows, eliminating oversampling leakage |
| **Data Split** | `train_test_split(..., test_size=0.20, stratify=y_dept, random_state=42)` on balanced `cpgrams_clean.csv` (`25,200` train / `6,300` test) | Separates unique `GRV` vs. unique `SYN_` *before* balancing; holds out `798` unseen `GRV` (`12` core depts) + `2,091` unseen `SYN` (`85` depts) = **`2,889` test rows**, asserts zero `test_texts` overlap, then runs `_balance_training_split()` on train only |
| **Department Artifact** | Fits `lr_tfidf` (`LogisticRegression(max_iter=1000)`) on full 5,000-feat TF-IDF, dumps with `compress=3` (plus compares LogReg, RF-40, Linear SVC on RFE-500) | Reuses existing `tfidf_vectorizer.pkl`, fits `LogisticRegression(max_iter=1000)` on full 5,000-feat TF-IDF, overwrites `department_classifier.pkl` with `joblib.dump(...)` (default `compress=0`) |
| **Urgency & Resolution** | Trains Urgency (`RandomForestClassifier(n_estimators=30, max_depth=10, min_samples_leaf=4, max_features="sqrt", random_state=42)`) & Resolution (`LogisticRegression(max_iter=1000)`) on Combined (`5,014`) | Untouched — live Urgency & Resolution artifacts still come from `train_models.py` |

### Exact `.pkl` Artifacts on Disk (`models/`)

| Artifact | Saved Object | Exact Disk Size | How Saved | Live `/analyze` Status |
|---|---|---|---|---|
| `department_classifier.pkl` | `LogisticRegression(max_iter=1000)`, `97` classes, `n_features_in_ = 5000` | `3.71 MB` (`3,885,183 B`) | `joblib.dump` (`compress=0` from `retrain_department.py`) | **Active** — receives full `tfidf_vectorizer.transform([clean_text])` |
| `urgency_classifier.pkl` | `RandomForestClassifier` (`30` trees, `max_depth=10`, `min_samples_leaf=4`, `sqrt`), `4` classes, `n_features_in_ = 5014` | `0.56 MB` (`582,745 B`) | `pickle.dump(..., protocol=4)` | **Active** (fallback when no Critical/High keyword override matches) |
| `resolution_classifier.pkl` | `LogisticRegression(max_iter=1000)`, `3` classes, `n_features_in_ = 5014` | `0.12 MB` (`121,375 B`) | `joblib.dump` (`compress=0`) | **Active** — receives `5,014` Combined matrix |
| `tfidf_vectorizer.pkl` | `TfidfVectorizer(max_features=5000, ngram_range=(1,2), sublinear_tf=True, min_df=2)` | `0.20 MB` (`208,886 B`) | `joblib.dump` (`compress=0`) | **Active** — used both standalone and inside `build_combined()` |
| `scaler.pkl` | `MinMaxScaler()` (`14` numeric columns) | `1,223 B` (`~0.001 MB`) | `joblib.dump` (`compress=0`) | **Active** — used inside `build_combined()` |
| `bow_vectorizer.pkl` | `CountVectorizer(max_features=5000, ngram_range=(1,2), min_df=2)` | `0.16 MB` (`168,535 B`) | `joblib.dump` (`compress=0`) | Loaded at API startup in `api/main.py`, **unused** in `/analyze` (kept for BoW benchmark) |
| `rfe_selector.pkl` | `RFE(LogisticRegression(max_iter=1000), n_features_to_select=500, step=0.15)` | `0.42 MB` (`438,800 B`) | `joblib.dump` (`compress=0`) | **Not loaded** by API; experimental artifact only (`5,014 -> 500`) |

### Direct Model-Dimension Verification & Security Note

Direct inspection of the saved artifacts confirms:
- `len(tfidf_vectorizer.vocabulary_) == 5000`
- `department_classifier.n_features_in_ == 5000` (proving Department uses full TF-IDF, **not** RFE's 500 columns)
- `rfe_selector.support_` has length `5,014` and `rfe_selector.n_features_ == 500`
- `urgency_classifier.n_features_in_ == 5014` and `resolution_classifier.n_features_in_ == 5014`
- **scikit-learn version note:** Artifacts record scikit-learn `1.9.1`, whereas local environment runs may use `1.9.0`, raising `InconsistentVersionWarning` on load. Align versions if retraining for production stability. Never load untrusted `.pkl` files because Python pickle deserialization can execute arbitrary code.

---

## 7. Evaluation Results, Per-Class Breakdown & All Caveats

> **Evaluation Labeling Rule:** Never compare percentages across different splits without stating their exact setup (`no-leak unseen split` vs. `standard 80/20 split` vs. `97-class OOD probe` vs. `historical RF-40`).

### 7.1 Deployed Production Model Scores

| Model | Features | Evaluation Setup | Accuracy | Weighted F1 |
|---|---|---|---|---|
| **Department (`97` classes)** | Full TF-IDF (`5,000`) | **Clean No-Leak Split (`n = 2,889` combined)** (`798` `GRV` = `99.25%` / `0.9921` F1; `2,091` `SYN` = `99.00%` / `0.9899` F1) | **`99.07%`** | **`0.9905`** |
| **Department OOD Probe** | Full TF-IDF (`5,000`) | **Live 97-Department Hand-Crafted Probe** (`tests/test_pipeline.py` Category 1, `n = 97`) | **`80.41%` (`78/97`)** | — |
| **Urgency (`4` classes)** | Combined (`5,014`) | **Standard Stratified 80/20 Split (`n_test = 6,300`)** | **`82.24%`** | **`0.7819`** |
| **Resolution (`3` classes)** | Combined (`5,014`) | **Standard Stratified 80/20 Split (`n_test = 6,300`)** | **`48.06%`** | **`0.4726`** |

### 7.2 Why Urgency Needs the Keyword Override Layer (`_check_urgency_override`)

Look at the per-class breakdown of `urgency_classifier.pkl` on the `6,300`-row standard 80/20 test set:

| Urgency Class | Precision (80/20) | Recall (80/20) | F1 (80/20) | Support | Why |
|---|---:|---:|---:|---:|---|
| **Critical** | `1.00` | `0.79` | `0.89` | `941` | Strong when triggered, misses 21% of subtle emergencies without rules |
| **High** | `0.79` | `1.00` | `0.88` | `4,163` | Dominates 66.7%–67.6% of training rows; pulls Medium/Low complaints into High |
| **Low** | `0.88` | `0.42` | `0.57` | `446` | Majority of routine requests get pushed into High |
| **Medium** | `0.96` | **`0.12`** | `0.22` | `750` | Only 12% recall — headline `82.24%` hides severe imbalance |

To protect life-safety cases from ML miss-classification, `api/main.py` runs `_check_urgency_override(raw_text, clean_text)` *before* `urgency_classifier.predict()`:
- **`CRITICAL_URGENCY_KEYWORDS` (`21` phrases -> forces `Critical`, score `0.99`, `urgency_override: true`):**
  `death`, `died`, `dead`, `killed`, `murder`, `suicide`, `accident fatality`, `gas leak`, `fire`, `flood`, `collapse`, `explosion`, `electrocuted`, `child in danger`, `emergency`, `life threatening`, `critical condition`, `no pulse`, `unconscious`, `bleeding heavily`, `hospital refusing emergency`.
- **`HIGH_URGENCY_KEYWORDS` (`17` phrases -> forces `High`, score `0.85`, `urgency_override: true`):**
  `no income`, `60 days`, `90 days`, `6 months`, `1 year`, `elderly`, `senior citizen`, `disabled`, `widow`, `cancer patient`, `serious illness`, `no electricity 15 days`, `no water 15 days`, `accident happened`, `multiple accidents`, `three accidents`, `two accidents`.
- Otherwise, `urgency_classifier.predict_proba()` supplies `max(probs)` (`urgency_override: false`).

### 7.3 Resolution Limitation & Map (`resolution_map`)
- **Classes → Human labels:** `Fast` → `Expected in 3-7 days`, `Medium` → `Expected in 8-30 days`, `Slow` → `Expected in 30+ days`.
- **`48.06%` / `0.4726` F1** is only marginally above the `~40%` majority-class baseline (`Medium`) because actual turnaround depends on officer staffing, field inspections, budgets, and department backlogs—signals absent from complaint text—and training targets were pseudo-randomly seeded (`30/40/30`).

### 7.4 Offline Feature-Set & Normalization Experiments *(Not Current Production Accuracy)*

| Experiment (Standard 80/20 Split, `n_test = 6,300`) | Accuracy | Status / Takeaway |
|---|---:|---|
| BoW (`5,000`) + `LogisticRegression` | `99.78%` | Standalone experiment; strong on overlapping standard split, un-deduplicated |
| Full TF-IDF (`5,000`) + `LogisticRegression` **[Prod Architecture]** | `98.70%` | Outperformed RFE (`98.70%` vs `85.57%`) because rare vocabulary stayed intact |
| Combined + RFE (`500`) + `LogisticRegression` | `85.57%` | Dropped 4,514 features via RFE; hurt 97-class linear separation |
| Combined + RFE (`500`) + `RandomForestClassifier` (`40` trees) | `97.98%` | Historical comparison inside `train_models.py` |
| Historical Stemming (`PorterStemmer`, Combined + RFE + RF-40) | `98.17%` | `+0.19%` over spaCy Lemmatization (`97.98%`) in legacy setup; Lemmatization retained in production for valid POS/NER roots |

*(Historical archive note: the early Phase 4 `11.96 MB` 40-tree RF Department model scored `98.40%` on standard split and `432/500 = 86.40%` on an earlier 500-query audit, with `45/97 = 46.39%` OOD probe accuracy—completely superseded by the current `3.71 MB` TF-IDF Logistic Regression scoring `99.07%` no-leak and `78/97 = 80.41%` OOD.)*

---

## 8. Live Inference Walkthrough & Full FastAPI Reference (`api/main.py`)

### 8.1 Step-by-Step Trace of `POST /analyze`

1. Trim `complaint_text`; return `HTTP 400 ("Complaint text too short")` if `len < 10`.
2. Normalize `user_code` uppercase; verify existence in SQLite via `get_user_profile(user_code)` or return `HTTP 401`.
3. Call `preprocess(complaint_text)` → extract `clean_text` and raw-case `entities`.
4. Run `_check_urgency_override(complaint_text, clean_text)`.
5. Call `build_combined([complaint_text], tfidf_vectorizer=tfidf_vectorizer, scaler=scaler, clean_texts=[clean_text])` → `combined_matrix` (`5,014` cols), and `tfidf_vectorizer.transform([clean_text])` → `department_matrix` (`5,000` cols).
6. Run `department_classifier.predict()` + `max(predict_proba())` (rounded to 4 decimals).
7. Use override `Critical (0.99)` / `High (0.85)` if matched, else `urgency_classifier.predict()` + `max(predict_proba())`.
8. Run `resolution_classifier.predict(combined_matrix)` and look up `resolution_map`.
9. Call `summarize_policy(dept_pred, complaint_text=complaint_text)`.
10. Save via `save_complaint_record(...)` to SQLite (`data/civic_voice.db`) + auto-sync CSVs, returning generated `complaint_ref` (`"CV-YYYY-NNNN"`), `created_at`, `saved: true`, and `AnalyzeResponse` JSON.

### 8.2 Complete API Endpoints (`11` Routes)

| Method & Path | Purpose | Key Rules / Response |
|---|---|---|
| `GET /health` | Readiness & model check | Returns `status: "ok"`, `departments_supported: 97`, classifier names (`LogisticRegression`, `RandomForestClassifier`, `LogisticRegression`) |
| `GET /departments` | Department list | Sorted union of `POLICY_DATA.keys()` + `department_classifier.classes_` (`97` items) |
| `POST /auth/login` | Sign in or register | `mode: "new"` generates short code (`SHASH42`); `mode: "code"` returns profile or `404` |
| `GET /auth/me/{user_code}` | Fetch citizen profile | Returns profile + `complaint_count` without updating `last_login_at` |
| `PUT /auth/profile/{user_code}` | Update name/city | Updates `users` row and re-syncs `data/users.csv` |
| `POST /analyze` | Full NLP + ML triage | Validates length (`>= 10`) & `user_code` (`401`), runs models + policy + DB save |
| `GET /complaints/user/{user_code}` | User dashboard feed | Returns newest-first complaints, attached feedback, urgency counts, top departments |
| `GET /complaints/detail/{complaint_ref}?user_code=...` | Single complaint view | Enforces `user_code` ownership (`401` missing / `403` mismatch / `404` missing) |
| `POST /complaints/{complaint_ref}/feedback` | Submit routing feedback | Stores `is_accurate`, `rating` (`1-5`), `corrected_department`, `comment` (logged for future audit, not auto-retrained yet) |
| `DELETE /complaints/{complaint_ref}?user_code=...` | Delete complaint | Ownership-checked; cascades to `complaint_feedback` and re-syncs CSVs |
| `GET /export/complaints.csv?user_code=...` | Download per-user CSV | Streams `complaints_{USER_CODE}.csv` filtered strictly to that user (`StreamingResponse`) |

---

## 9. Database Schema, Identity & CSV Auto-Sync (`data/schema.sql`, `api/database.py`)

`init_db()` creates `data/civic_voice.db` from `data/schema.sql` with `PRAGMA foreign_keys = ON;` and indexes on `user_code` + timestamps:

1. **`users`:** `id`, `user_code` (`UNIQUE`), `display_name`, `city`, `created_at`, `last_login_at`.
   - **Code generation (`_generate_unique_user_code`):** Takes up to 5 uppercase letters from the first word of the user's name (fallback `"CITZN"`) + a cryptographically random 2-digit number (`10–99` via `secrets.randbelow`), or 3-digit if exhausted. Deliberately **passwordless** for zero-friction hackathon/civic demo login; ownership (`403`) separates per-user dashboards.
2. **`complaints`:** `id`, `complaint_ref` (`"CV-YYYY-NNNN"`, `UNIQUE`), `user_code` (FK `ON DELETE CASCADE`), `complaint_text`, `department`, `department_confidence`, `urgency_level`, `urgency_score`, `resolution_prediction`, `resolution_days_expected`, `policy_summary`, `extracted_entities_json`, `features_used`, `status` (default `'Routed'`), `created_at`.
3. **`complaint_feedback`:** `id`, `complaint_ref` (`UNIQUE` FK `ON DELETE CASCADE`), `user_code` (FK `ON DELETE CASCADE`), `is_accurate` (`INTEGER` bool), `rating`, `corrected_department`, `comment`, `updated_at`.

### Live CSV Auto-Sync (`_sync_csv_exports`)
Every create, update, feedback submission, and deletion immediately exports sorted SQLite tables to **`data/users.csv`**, **`data/user_complaints.csv`** (expanding JSON `location`, `dates_mentioned`, `numeric_mentions` into readable columns), and **`data/feedback.csv`**. Because `data/*.db` and runtime CSVs contain citizen submission records, `.gitignore` excludes them from Git.

---

## 10. Context-Aware Policy Summarizer (`nlp/policy_summarizer.py`)

Civic Voice does **not** scrape or query live external government APIs. Instead:
1. `POLICY_DATA` stores curated multi-sentence policy descriptions inline for all **97** departments.
2. `detect_context(complaint_text)` runs **word-boundary regex (`\b...\b`)**—avoiding false substring matches like `"gram"` inside `"CPGRAMS"`—over:
   - `URBAN_INDICATORS` (`25` terms: `city`, `municipal`, `corporation`, `nagar`, `ward`, `metro`, `urban`, `town`, `colony`, `apartment`, `society`, `building`, `flat`, `sector`, `phase`, `layout`, `nagar nigam`, `nagar palika`, `bmc`, `bbmp`, `mcgm`, `kdmc`, `pcmc`, `nmmc`, `ghmc`).
   - `RURAL_INDICATORS` (`12` terms: `village`, `gaon`, `gram`, `panchayat`, `taluka`, `block`, `tehsil`, `mandal`, `rural`, `farm`, `khet`, `kheti`).
3. `URBAN_POLICY_VARIANTS` overrides `POLICY_DATA` when context applies:
   - `Ministry of Jal Shakti`: `"urban"` → **AMRUT 2.0** (`15-30 days`), `"rural"` → **Jal Jeevan Mission** (`30-60 days`).
   - `Ministry of Housing and Urban Affairs`: `"urban"` → **AMRUT 2.0 & Smart Cities Mission** (`15-30 days`); `"rural"` falls back to general `POLICY_DATA`.
   - `Ministry of Rural Development`: `"rural"` → **PMGSY / MGNREGA / PMAY-G** (`30-45 days`); `"urban"` falls back to general `POLICY_DATA`.
4. Otherwise, `summarize_policy()` splits `POLICY_DATA[department]` via `tokenize_sentences()`, fits a temporary `TfidfVectorizer` on `[complaint_text] + sentences`, computes `cosine_similarity`, and returns the **top 3 sentences** via `np.argsort(-similarities)[:3]`.

---

## 11. Frontend Routes, API Client & Deployment Wiring

Even though the ML logic runs in Python, a full-stack reviewer may ask how React connects to FastAPI without hardcoded localhost URLs:

- **All 8 React Router Routes (`src/App.tsx`):** `/` (Landing / Interactive Story + `TryItSection`), `/sign-in`, `/file`, `/results`, `/dashboard`, `/departments`, `/analytics` (interactive Three.js 3D benchmarks + charts synced to current verified metrics), `/about` — wrapped in `ThemeProvider`, `AuthProvider`, `BackgroundAudioControl`, and global `<CustomCursor />`.
- **Unified API Client (`src/lib/api.ts`):** Reads `API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "")` and exports `analyzeComplaint`, `createCitizenCode`, `loginWithCitizenCode`, `fetchCitizenProfile`, `updateCitizenProfile`, `getUserComplaints`, `getComplaintByRef`, `submitComplaintFeedback`, `deleteComplaint`, `checkBackendHealth`, and `getDepartments`.
- **Local Development (`vite.config.ts`):** Vite proxies `/api/*` → `http://127.0.0.1:8000/*` while stripping the `/api` prefix.
- **Docker Compose Production (`compose.yaml`, `Dockerfile`, `Dockerfile.web`, `nginx.conf`):**
  - `api` container (`python:3.11-slim`): pre-installs `requirements.txt`, downloads `en_core_web_sm` and the 5 NLTK datasets to `/usr/local/share/nltk_data`, runs `uvicorn api.main:app --host 0.0.0.0 --port ${PORT:-7860}` (`compose.yaml` sets `PORT=8000` with a `120s` start-period `/health` check and mounts persistent volume `civic_voice_data:/app/data`).
  - `web` container (`node:22-alpine` build with `VITE_API_URL=/api` → `nginx:alpine` serving static assets on port `80`, mapped to host `8080`, proxying `/api/` → `http://api:8000/`).

---

## 12. Automated End-to-End API Audit (`tests/test_pipeline.py`)

Running `python tests/test_pipeline.py` against a live backend signs in via a temporary Citizen Code (`TESTP85` in the recorded log) and executes **`149` real `POST /analyze` requests** across **7 test categories** (saved in `tests/test_results.txt`):

| Category | Cases | Latest Verified Result | Purpose |
|---|---:|---|---|
| **1. 97-Dept OOD Probes** | 97 | **`78/97 (80.41%)`** | One unseen hand-crafted complaint per trained department |
| **2. Urgency Coverage** | 12 | `3 Critical`, `9 High` (`6/12` exact match) | Proves Critical/High override works + documents High-bias on Medium/Low |
| **3. Hinglish / Code-Mixed** | 8 | **`8/8`** valid HTTP 200 | Checks romanized Hindi complaints (`pension 3 mahine se`, `bijli`, `gaddha`) |
| **4. Short Inputs** | 10 | **`10/10`** cleanly handled (`9` HTTP `200`, `1` HTTP `400` for `'no water'` <10 chars) | Verifies minimum-length validation & short-phrase stability |
| **5. Edge / Security** | 10 | **`10/10`** survived (`4` rejected cleanly HTTP `400`; `6` HTTP `200` incl. 500-word, SQLi `"'; DROP TABLE complaints; --"`, XSS `<script>...`, + SQLite integrity confirmed) | Confirms parameterized SQLite safety & crash resilience |
| **6. Foreign Languages** | 5 | **`5/5`** survived HTTP 200 | Ensures Spanish/French/German/Chinese/Arabic never crash FastAPI |
| **7. Ambiguous** | 7 | **`7/7`** valid HTTP 200 | Tests vague complaints (`"I want justice."`) gracefully |
| **Total API Crashes (`500` / connection errors)** | **149** | **`0` API crashes** | Full pipeline stability verified |

---

## 13. Companion Reports, Commands, Limitations & Complete File Map

### Generated Technical Reports (`reports/`)
All three Capstone reports embed pure Times New Roman (`TimesNewRomanPS*`) fonts with Cover Page 1 (`Civic Voice`, D. Y. Patil University lockup, authors, December 15, 2026) and zero unverified claims:
- `reports/CIVIC_VOICE_Feature_Engineering_Dataset_Report.pdf` (4 pages total: Cover + 3-page report)
- `reports/CIVIC_VOICE_NLP_Pipeline_Dataset_Report.pdf` (4 pages total: Cover + 3-page report)
- `reports/CIVIC_VOICE_Complete_Project_Report.pdf` (5 pages total: Cover + 4-page summary report)

### Common Commands (Repository Root)

```powershell
# 1. Start FastAPI backend locally
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000

# 2. Start Vite frontend dev server (separate terminal)
npm run dev

# 3. Run 149-case live API pipeline audit (requires running API)
python tests\test_pipeline.py

# 4. Regenerate synthetic + balanced training CSVs (backs up existing cpgrams_clean.csv first!)
python data\generate_synthetic.py

# 5. Full offline training (rebuilds all 3 models + vectorizers + scaler + RFE + summary)
python models\train_models.py

# 6. Clean no-leak Department-only retrain
python models\retrain_department.py
```

### Complete Consolidated Limitations

1. **Decision support only:** Predictions recommend a routing target and do not submit grievances to PGPORTAL/CPGRAMS or guarantee legal jurisdiction.
2. **Synthetic & templated phrasing:** `15,030` synthetic examples expand 12 ministries to 97, but templated structures remain more uniform than real citizen prose.
3. **Rule-derived Urgency & seeded Resolution:** Training labels come from keyword rules and seeded `30/40/30` draws—not human triage audits or real resolution timestamps.
4. **Urgency High-class skew:** Headline `82.24%` (standard 80/20) hides `0.12` Medium recall and `0.42` Low recall; trivial complaints frequently classify as `High`.
5. **Evaluation-setup differences:** `99.07%` comes from the deduplicated `n = 2,889` no-leak holdout; the hand-crafted 97-class OOD probe scores `80.41%` (`78/97`).
6. **Partial Hinglish NLP:** Romanized Hindi tokens survive stopword filtering, while spaCy's `en_core_web_sm` remains English-only for lemmatization, POS, and NER.
7. **Passwordless Citizen Code & static feedback loop:** User feedback (`rating`, `corrected_department`) is stored in SQLite and `feedback.csv` for audit, not automatically fed into online model retraining.
8. **Static policy store:** `POLICY_DATA` and `URBAN_POLICY_VARIANTS` reflect curated project text, not a live statutory feed.

### Complete File Responsibility Map

| Path | Role | Runs Offline or Live |
|---|---|---|
| [`../data/generate_synthetic.py`](../data/generate_synthetic.py) | Generates `15,030` synthetic + `480` local-civic rows, applies rule urgency & seeded resolution labels, deduplicates, and balances (`<300` / `>500`) | Offline only |
| [`../data/schema.sql`](../data/schema.sql) | Defines SQLite `users`, `complaints`, `complaint_feedback` tables & indexes | Live DB initialization |
| [`../nlp/preprocessing.py`](../nlp/preprocessing.py) | Conditional NLTK bootstrap, lazy `_get_nlp()`, clean, tokenize, English-only stopwords, spaCy lemma, Porter stem, POS, NER, n-grams | Both (imported) |
| [`../nlp/policy_summarizer.py`](../nlp/policy_summarizer.py) | 97-dept inline `POLICY_DATA`, word-boundary `detect_context()`, `URBAN_POLICY_VARIANTS`, TF-IDF cosine top-3 sentence extractor | Live `/analyze` |
| [`../features/feature_engineering.py`](../features/feature_engineering.py) | Batched `_prewarm_cache()`, `build_bow()`, `build_tfidf()`, `get_pos_features()`, `get_ner_features()`, `get_urgency_features()`, `MinMaxScaler` + sparse `hstack`, `apply_rfe()` | Both (imported) |
| [`../models/train_models.py`](../models/train_models.py) | Full 80/20 pipeline, feature & stemming benchmarks, Urgency RF-30, Resolution LR, writes `.pkl` artifacts + `training_summary.txt` | Offline only |
| [`../models/retrain_department.py`](../models/retrain_department.py) | Deduplicated no-leak train/test split, train-only balancing, fits TF-IDF `LogisticRegression`, updates `department_classifier.pkl` | Offline only |
| [`../api/main.py`](../api/main.py) | FastAPI app, startup artifact load, `_check_urgency_override()`, 11 REST/CSV endpoints, CORS | Live server |
| [`../api/database.py`](../api/database.py) | SQLite connection (`PRAGMA foreign_keys = ON`), Citizen Code generation, CRUD, `_sync_csv_exports()` | Live server |
| [`../tests/test_pipeline.py`](../tests/test_pipeline.py) | 149-complaint 7-category live API verification script writing `tests/test_results.txt` | Live verification |
| [`../src/App.tsx`](../src/App.tsx) & [`../src/lib/api.ts`](../src/lib/api.ts) | 8 frontend routes (`/` .. `/analytics`, `/about`) & typed `/api` fetch client | Live frontend |
| [`../vite.config.ts`](../vite.config.ts), [`../nginx.conf`](../nginx.conf), [`../compose.yaml`](../compose.yaml) | Dev `/api` proxy (Vite) & prod reverse-proxy + containers (Nginx + FastAPI + volume) | Build / Hosting |

### Further Reading
- Dataset counts & DB tables: [`DATASET.md`](./DATASET.md)
- Model scores, caveats & historical runs: [`MODEL_DETAILS.md`](./MODEL_DETAILS.md)
- Feature matrix math & comparisons: [`FEATURE_ENGINEERING.md`](./FEATURE_ENGINEERING.md)
- Preprocessing & policy rules: [`NLP_PIPELINE.md`](./NLP_PIPELINE.md)
- REST endpoint schemas: [`API_DOCS.md`](./API_DOCS.md)
- Local & Docker setup: [`SETUP.md`](./SETUP.md)
- Viva Q&A sheet: [`VIVA_PREP.md`](./VIVA_PREP.md)
