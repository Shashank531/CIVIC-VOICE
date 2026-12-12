# Civic Voice: Student Guide to the Project

This guide explains how the project was built and how a complaint travels through
its NLP and machine-learning pipeline. It is written for a student who wants to
understand the code and the decisions behind it, not just run the application.

The focus is the dataset, NLP, feature engineering, training, model evaluation,
prediction flow, and the connection between the frontend and backend. The user
interface itself is outside the scope of this guide.

## 1. The project in one picture

Civic Voice is a complaint-routing and analysis prototype. A citizen writes a
complaint in English or Hinglish. The system turns that text into machine-readable
features and asks three separate classifiers three different questions:

```text
Complaint text
    |
    +--> NLP preprocessing
            |
            +--> Department path: TF-IDF --> Logistic Regression --> 1 of 97 departments
            |
            +--> Combined path: TF-IDF + POS + NER + urgency signals
                    |--> Random Forest --> urgency class
                    +--> Logistic Regression --> resolution-speed class
    |
    +--> urgency keyword safety rules (can override the urgency model)
    +--> policy summary selected for the predicted department and context
    +--> structured result returned and complaint saved
```

The three classifiers are not one large model, and they do not all use the same
input features. The department model uses the full TF-IDF vector. Urgency and
resolution use the combined feature vector. RFE is a feature-selection experiment,
not part of the production department prediction path.

## 2. What problem is the project trying to solve?

A complaint contains useful information, but it arrives as ordinary language.
For example:

> “In Kalyan, people keep putting up unauthorized banners on municipal poles and
> blocking the footpath.”

A person can understand that this is a local civic issue. A machine-learning model
cannot directly understand the sentence as a person does. The project converts
language into numbers, then uses patterns learned from labeled examples to estimate:

1. Which of 97 central ministries/departments is the closest routing destination.
2. Whether the complaint appears Low, Medium, High, or Critical urgency.
3. Whether its learned resolution bucket is Fast, Medium, or Slow.
4. Which stored policy sentences or context-specific guidance may be relevant.

The 97 classes are central departments. They do not include every municipal
corporation or local ward office. Local complaints such as garbage collection or
unauthorized hoardings are therefore trained toward the closest central class,
usually Housing and Urban Affairs. This is a prototype recommendation, not an
official government assignment or direct filing with a municipal body.

## 3. Dataset: what it contains and how it was made

### Sources and final files

The project uses a mixture of a real complaint corpus and generated training
examples:

| Dataset | What it contains |
|---|---|
| `data/cpgrams_raw.csv` | The CPGRAMS base corpus: 4,396 unique real complaints across 12 core departments. |
| `data/synthetic_complaints.csv` | 15,030 unique generated examples covering all 97 departments, including 480 local-civic examples labeled to Housing and Urban Affairs. |
| `data/cpgrams_clean.csv` | The final balanced training table: 31,500 rows, 5 columns, 97 departments, and 16,455 unique complaint texts. |

The final row count is not the sum of the two source counts. The data-generation
script combines available rows, removes duplicate complaint text, and then
balances department counts. Some rows are repeated during oversampling, so the
31,500 rows contain 16,455 unique texts.

The columns in `cpgrams_clean.csv` are:

- `grievance_id`: identifies a real or synthetic row (`GRV...`, `SYN...`, or
  `SYN_LOCAL...`).
- `text`: complaint text.
- `department`: target class for department routing.
- `urgency`: target class for urgency classification.
- `resolution`: target class for the resolution-speed classifier.

The CSV datasets are local project data and are ignored by Git. A fresh clone may
not contain these CSV files, so retraining requires obtaining or creating the
expected data locally. The saved model artifacts are separate files under
`models/`.

One reproduction detail is easy to miss: `data/generate_synthetic.py` reads an
existing `data/cpgrams_clean.csv` when present, appends the synthetic rows, then
deduplicates and balances. It does not import `cpgrams_raw.csv` itself. The raw
CPGRAMS-to-clean conversion is therefore an earlier data-preparation step, and
the raw/clean CSVs must be available locally to reproduce the complete dataset.

### How generated complaints are produced

`data/generate_synthetic.py` defines example complaint subcategories for the
departments. It creates varied text by combining a subcategory with a complaint
opening, a location, a time phrase, a sentence template, and a closing. This
creates different wordings around department-related topics.

The same generator adds 480 local civic examples, such as unauthorized banners,
garbage collection, drainage, streetlights, roads, parks, illegal building work,
and footpath encroachment. These are labeled as the closest available central
department, Housing and Urban Affairs.

### Deduplication and balancing

The generator removes duplicate text before balancing. Its balancing rule is:

- Fewer than 300 rows for a department: sample with replacement until it has 300.
- More than 500 rows: randomly sample down to 500.
- Between 300 and 500 rows: keep the current number.

Sampling with replacement means the same text can appear multiple times in the
final CSV. This makes the department classes less uneven, but it does not create
new linguistic variety; repeated rows are still repetitions.

### How target labels are assigned—and why that matters

The department label is assigned by the source or by the synthetic subcategory
used to generate the example. For synthetic rows, the generator also creates:

- **Urgency:** keyword rules check for Critical terms first, then High, then
  Medium; anything not matched becomes Low. Examples of the words checked include
  emergency, accident, pending, delayed, ignored, and request. This is a simple
  rule-based labeling recipe, not a human assessment of every generated example.
- **Resolution:** a seeded pseudo-random choice assigns Fast, Medium, or Slow in
  an intended 30% / 40% / 30% ratio. It is not derived from an observed
  government resolution time for that complaint.

These are important limitations. A classifier learns to reproduce patterns in
its labels. If synthetic urgency labels are noisy or resolution labels do not
reflect real outcomes, a good score against those labels does not prove that the
system understands real-world urgency or can forecast actual resolution times.

## 4. NLP: preparing language for the models

The main preprocessing code is in `nlp/preprocessing.py`. NLP means Natural
Language Processing: techniques for preparing and extracting information from
human language.

For a complaint, the pipeline broadly does this:

1. **Clean:** convert to lowercase and normalize extra whitespace.
2. **Tokenize:** split text into tokens (roughly, word-sized pieces) with NLTK.
3. **Remove stopwords and punctuation:** remove common English words that often
   add little routing value, while retaining useful non-English/Hinglish tokens.
4. **Lemmatize:** use spaCy's English model to reduce words to dictionary forms;
   for example, “banners” can become “banner”. This is the production text
   normalization used for TF-IDF.
5. **Tag parts of speech (POS):** spaCy labels tokens as nouns, verbs,
   adjectives, and other grammatical types.
6. **Recognize named entities (NER):** spaCy looks for locations (`GPE`), people,
   organizations, dates, and cardinal numbers.
7. **Build n-grams:** the preprocessing helper can create two- and three-word
   sequences. The main vectorizers independently build unigram and bigram
   features from the cleaned text.

Porter stemming is also implemented. Stemming crudely chops word endings;
lemmatization aims to return a dictionary form. Stemming appears in a historical
comparison experiment, not as the production normalization path.

### Hinglish support: useful but limited

The pipeline removes English stopwords rather than deleting every word outside
English, so words such as “paani”, “sadak”, or “nahi” can remain in the text.
However, the configured spaCy model is `en_core_web_sm`, an English model. This
does not amount to full Hindi or multilingual NLP: tokenization, lemmatization,
POS tags, and entity recognition can be weaker on Hindi script and code-mixed
sentences. The project has examples and probes for Hinglish, but it should not be
described as a fully multilingual system.

## 5. Feature engineering: turning text into numbers

Feature engineering means choosing measurable properties that a model can use.
The implementations are in `features/feature_engineering.py`.

### A. Bag of Words (BoW)

`CountVectorizer` counts words and two-word phrases in the complaint:

- Maximum vocabulary: 5,000 features.
- N-gram range: 1–2 (single words and two-word phrases).
- Terms must appear in at least two documents (`min_df=2`).

The result is a sparse count vector. “Sparse” means most vocabulary terms are
absent from any one complaint, so most entries are zero. BoW is an alternative
feature-set experiment; it is not concatenated with TF-IDF in the deployed
prediction pipeline.

### B. TF-IDF

`TfidfVectorizer` uses the same maximum of 5,000 unigram/bigram features and
`min_df=2`, with sublinear term-frequency scaling. TF-IDF gives a term more
importance when it is useful in a complaint but not common in every document.
The fitted vocabulary converts each complaint into a sparse numeric vector.

This is the production input for the Department classifier. It was kept at full
vocabulary size so local civic terms are not discarded by feature selection.

### C. The combined feature vector

Urgency and resolution use TF-IDF together with 14 numeric signals:

- **5 POS features:** noun count, verb count, adjective count, noun ratio, and
  verb ratio.
- **4 NER flags:** whether a location, person, organization, or date was found.
- **5 urgency/style features:** digit count, sentence count, average sentence
  length, punctuation density, and TextBlob sentiment polarity.

The 5,000 text features plus 14 numeric values make a 5,014-feature combined
matrix. The numeric features are scaled with `MinMaxScaler`, then joined to the
sparse TF-IDF matrix with SciPy's sparse `hstack`.

NER also recognizes numeric entities internally, but the four NER flags above
are the values included in this combined model matrix. Digit count is separately
computed as an urgency signal. The API response displays selected extracted
entities, including location, dates, and numbers.

### D. RFE: a comparison experiment

RFE means Recursive Feature Elimination. It repeatedly fits an estimator and
removes lower-ranked features until the requested number remains. Here the
experiment uses a Logistic Regression estimator, removes features in 15% steps,
and selects 500 from the 5,014 combined features.

RFE is useful for studying compression and feature selection. It is **not** how
the current production Department model is fed: Department uses the full TF-IDF
vector. Urgency and Resolution use the combined 5,014 features without that
500-feature RFE reduction.

## 6. Training: how the saved models were made

The main full training script is `models/train_models.py`. Its broad sequence is:

1. Read `data/cpgrams_clean.csv`.
2. Preprocess the complaint text; batch processing and a cache help avoid
   repeatedly running spaCy on the same text.
3. Split rows into 80% training and 20% test sets, stratifying by department
   with `random_state=42` (25,200 training rows and 6,300 test rows).
4. Fit vectorizers and the numeric scaler on training rows, then transform the
   test rows with those fitted objects.
5. Compare feature sets and algorithms.
6. Fit each task's production classifier.
7. Save the classifiers, vectorizers, scaler, and RFE selector into `models/`;
   save reported metrics to `models/training_summary.txt`.

### Which algorithms are used?

| Task | Production algorithm | Production input |
|---|---|---|
| Department (97 classes) | `LogisticRegression(max_iter=1000)` | Full 5,000-feature TF-IDF |
| Urgency (4 classes) | `RandomForestClassifier` with 30 trees, `max_depth=10`, `min_samples_leaf=4`, `max_features="sqrt"` | Combined 5,014 features |
| Resolution (3 classes) | `LogisticRegression(max_iter=1000)` | Combined 5,014 features |

In the Department feature-selection comparison, the script also tries Logistic
Regression, a 40-tree Random Forest, and a linear SVC on the RFE-reduced matrix.
Those are comparison experiments. The artifact saved for Department production
is Logistic Regression trained on full TF-IDF.

### What the `.pkl` files are

After training, the project serializes fitted Python objects into files so the
backend can reuse them later without repeating training. A `.pkl` file is a
saved object, not the training dataset and not Python source code. Depending on
the object, it can contain learned classifier weights/trees, the TF-IDF
vocabulary and IDF weights, numeric scaling values, or the RFE selection mask.
The files live under `models/`.

| Artifact | What is saved | How it is written | Used by live `/analyze`? |
|---|---|---|---|
| `department_classifier.pkl` | Fitted Department Logistic Regression | Full `train_models.py` uses `joblib.dump(..., compress=3)`. `retrain_department.py` overwrites it with `joblib.dump(...)` and no compression argument, which means Joblib's default `compress=0`. | Yes. Predicts a department from the TF-IDF vector. |
| `urgency_classifier.pkl` | Fitted Urgency Random Forest | Standard-library `pickle.dump(..., protocol=4)`; no compression is requested. | Yes, when no Critical/High keyword override fires. |
| `resolution_classifier.pkl` | Fitted Resolution Logistic Regression | `joblib.dump(...)` with its default `compress=0`. | Yes. |
| `tfidf_vectorizer.pkl` | Fitted TF-IDF vocabulary and term weights | `joblib.dump(...)`, default `compress=0`. | Yes. It must be the same fitted vectorizer used to train the classifiers. |
| `scaler.pkl` | Fitted `MinMaxScaler` values for the numeric features | `joblib.dump(...)`, default `compress=0`. | Yes, to scale the live numeric features in the same way as training. |
| `bow_vectorizer.pkl` | Fitted Bag-of-Words vocabulary | `joblib.dump(...)`, default `compress=0`. | The API currently loads it at startup, but `/analyze` does not use it; it is retained for the BoW experiment. |
| `rfe_selector.pkl` | Fitted RFE feature selector from the comparison experiment | `joblib.dump(...)`, default `compress=0`. | No. RFE is not in the current production prediction path. |

This explains the compression detail: **only the Department save in the full
training script explicitly requests compression level 3**. The targeted
Department retrainer writes the same filename without a compression argument,
so it can replace the compressed copy with an uncompressed one. The Urgency,
Resolution, vectorizer, scaler, and selector saves also do not request
compression. Compression changes storage size and load work, not the model's
learned accuracy.

### Verify the Department model's input size

The saved artifacts in the current workspace were checked directly:

| Check | Result |
|---|---:|
| TF-IDF vocabulary size | 5,000 |
| RFE input width (`len(rfe_selector.support_)`) | 5,014 |
| RFE output width (`rfe_selector.n_features_`) | 500 |
| Department classifier input (`n_features_in_`) | 5,000 |

Because the Department classifier expects 5,000 columns, matching the TF-IDF
vectorizer and not RFE's 500-column output, this confirms the current saved
Department artifact is trained for full TF-IDF input. The RFE selector expects
the different 5,014-column combined matrix and is not the Department
classifier's serving input.

The check also raised scikit-learn's `InconsistentVersionWarning`: the saved
objects record scikit-learn 1.9.1, while the current Python environment is
scikit-learn 1.9.0. They loaded and exposed the expected dimensions, but the
warning means cross-version loading is not guaranteed to preserve behavior.
For reproducible training and serving, align the scikit-learn version with the
one used to create the artifacts, then run prediction checks after loading.

The backend calls `joblib.load()` on the saved classifiers and required feature
objects when it starts. In particular, it can load the Urgency artifact even
though that file was written with Python's `pickle.dump`. A complaint then uses
those already-fitted objects. It does not fit a new vocabulary or scaler from
that one complaint: changing the vectorizer or scaler independently could make
the live feature columns disagree with what the classifiers learned. A full
training run saves the related artifacts together; the Department-only
retraining script reuses the existing TF-IDF vectorizer and only replaces the
Department classifier.

Only load `.pkl` files produced by this project or another source you trust.
Python pickle-based formats can execute code while being loaded, and saved
scikit-learn objects may also require compatible Python/scikit-learn versions.

### A plain-language idea of each algorithm

- **Logistic Regression:** learns weights that indicate which input features
  support each class. For Department, it scores the 97 department labels and
  returns the highest-scoring one.
- **Random Forest:** trains a collection of decision trees. The trees make
  predictions from feature combinations and the forest combines their votes.
- **SVC:** a Support Vector Classifier; it was tried in a Department comparison,
  not selected as the current deployed model.

### Standard split versus no-leak Department evaluation

The full training script uses a row-level 80/20 split after loading the already
balanced CSV. Since balancing can duplicate texts, exact duplicates may land on
both sides of this split. That can make a standard result optimistic for new,
unseen wording.

The targeted Department script, `models/retrain_department.py`, adds a more
careful evaluation: it deduplicates texts before splitting; holds out unique
natural-language examples for the 12 core departments; holds out unique
synthetic examples for the other 85 departments; and balances only training
rows. In the latest documented run, the combined test has 2,889 examples:

- Natural-language holdout: 798 examples, 99.25% accuracy, 0.9921 weighted F1.
- Synthetic holdout: 2,091 examples, 99.00% accuracy, 0.9899 weighted F1.
- Combined: 99.07% accuracy, 0.9905 weighted F1.

This avoids exact-text overlap, but generated examples still share broad
sentence-template styles. Therefore, 99.07% should not be interpreted as a
guarantee of 99% accuracy on arbitrary real complaints.

## 7. Results: what the reported scores mean

Accuracy is the share of predictions that exactly match their reference labels.
Weighted F1 combines precision and recall for each class, then weights the class
scores by how many examples it has. Weighted F1 gives more context than accuracy
when the classes are uneven.

### Latest Department result

The current Department artifact has a documented **99.07% accuracy and 0.9905
weighted F1 on the 2,889-example no-leak validation**. A separate hand-crafted
97-department probe got **78/97 correct (80.41%)**. These measure different
things: the validation examples come from the dataset split; the hand-crafted
probe tests a broader set of manually written phrasings.

The local-civic examples were added to teach the model common municipal wording.
In direct probes, Kalyan unauthorized banners and municipal footpath,
garbage, drainage, streetlight, local-road, park, and building complaints routed
to Housing and Urban Affairs. Water supply and rural-housing controls continued
to route to Jal Shakti and Rural Development respectively.

### Urgency result and known weakness

The documented prior full-run Urgency result is **82.24% accuracy and 0.7819
weighted F1** on a 6,300-row standard test split. Its per-class report shows why
the headline accuracy is not equally reliable for each class:

| Class | Precision | Recall | F1 |
|---|---:|---:|---:|
| Critical | 1.00 | 0.79 | 0.89 |
| High | 0.79 | 1.00 | 0.88 |
| Low | 0.88 | 0.42 | 0.57 |
| Medium | 0.96 | 0.12 | 0.22 |

The current balanced-by-department dataset still has a strongly skewed urgency
distribution: High 21,285 rows (67.6%), Critical 4,477 (14.2%), Medium 3,687
(11.7%), and Low 2,051 (6.5%). This helps explain why routine requests can be
predicted High. The urgency model was not retrained during the recent
Department-only retrain; its published score is from the prior full run.

At prediction time, keyword rules check for specified Critical and High phrases
before the ML urgency model. A matching Critical phrase forces Critical with
score 0.99; a matching High phrase forces High with score 0.85. If neither rule
matches, the Random Forest predicts. The returned confidence is the largest
model probability when the ML path is used; override paths return their fixed
configured scores. Neither type of score is a guarantee that the prediction is
correct or a calibration that has been independently verified.

### Resolution result and limitation

The documented prior full-run Resolution result is **48.06% accuracy and 0.4726
weighted F1** on a 6,300-row standard test split. The output class maps to
Fast (3–7 days), Medium (8–30 days), or Slow (30+ days).

These are estimated buckets, not promises. Real resolution time depends on
things the complaint text cannot reveal, such as staff, budget, state/local
processes, evidence, and workload. In addition, synthetic training examples are
given seeded bucket labels rather than verified real resolution times, so this
score is not proof of operational forecasting ability.

### Feature-set and normalization comparisons

The documented standard-split Department feature comparison reports:

| Experiment | Accuracy |
|---|---:|
| BoW + Logistic Regression | 99.78% |
| TF-IDF + Logistic Regression | 98.70% |
| Combined + RFE + Logistic Regression | 85.57% |
| Combined + RFE + Random Forest (separate comparison) | 97.98% |

The historical stemming-versus-lemmatization experiment reported 98.17% for
Porter stemming and 97.98% for spaCy lemmatization in a Combined+RFE model
comparison. These are comparison numbers, not the current clean no-leak
Department result.

Do not put these scores on one chart without labeling their different feature
sets, algorithms, and evaluation setups. In particular, do not claim that the
99.07% no-leak result is the same experiment as the feature-set comparisons.

## 8. From a new complaint to a result

Here is the actual inference sequence in everyday terms:

1. The frontend sends the complaint text and Citizen Code to the backend as JSON.
2. The backend checks that the complaint is long enough and that the Citizen
   Code belongs to a known user.
3. NLP cleans and lemmatizes the text and extracts entities/POS information.
4. The TF-IDF vectorizer converts the cleaned text using the same fitted
   vocabulary used in training.
5. The Department Logistic Regression predicts one department and returns its
   highest class probability as the department confidence.
6. The system builds the combined vector. Critical/High keyword rules are
   checked; if neither triggers, the urgency Random Forest predicts the level.
7. The Resolution Logistic Regression predicts Fast, Medium, or Slow, which is
   mapped to a rough date range.
8. The policy summarizer uses the predicted department and complaint context to
   choose relevant stored policy guidance.
9. The result is saved to SQLite and returned as structured JSON.

Example request shape:

```json
{
  "complaint_text": "The municipal drain has been blocked in our ward for a week.",
  "user_code": "CITIZEN_CODE"
}
```

The response contains the predicted department and confidence, urgency and
score/override flag, resolution bucket/window, policy summary, selected
entities, and a complaint reference when saving succeeds.

## 9. Policy summaries: where they come from

`nlp/policy_summarizer.py` contains policy text for the 97 departments. It is
not a live search of government websites. For general cases, the code splits a
department's stored policy text into sentences, compares the complaint and
sentences with TF-IDF, and returns the top matching sentences.

Some water/housing cases have context-specific responses. For example, an urban
water complaint can receive AMRUT 2.0 guidance; a rural water complaint can
receive Jal Jeevan Mission guidance. The context detector looks for configured
urban and rural words. Treat these summaries as stored guidance, not legal advice
or a real-time official policy check.

## 10. How the frontend reaches the backend

The frontend details are outside this guide, but the connection is simple:

- `src/lib/api.ts` defines `API_BASE_URL` as `VITE_API_URL` if configured,
  otherwise `/api`. Its functions use `fetch()` to send JSON requests, for
  example to `/api/analyze`.
- During local development, `vite.config.ts` proxies `/api/...` to
  `http://127.0.0.1:8000/...` and removes the `/api` prefix. The browser talks to
  Vite; Vite forwards the request to FastAPI.
- In Docker Compose, the web container runs Nginx. `nginx.conf` forwards
  `/api/` requests to the `api` container on port 8000. Compose waits for the
  API health check before starting the web service.

This is why frontend code can call a relative `/api` URL without hard-coding the
backend container address.

## 11. How the project was put together, step by step

1. **Define the task:** predict a department, urgency, and resolution bucket from
   complaint text; provide useful policy context.
2. **Collect the base examples:** use the CPGRAMS corpus available locally for
   the 12 core departments.
3. **Expand department coverage:** generate examples for the full set of 97
   central classes and add local civic examples for the closest available
   department.
4. **Prepare the dataset:** merge, deduplicate, label/retain task targets, and
   balance department row counts.
5. **Build NLP and feature functions:** clean/lemmatize text, extract POS/NER,
   create BoW/TF-IDF/combined matrices.
6. **Run comparisons:** evaluate feature representations and algorithms,
   including RFE; keep the saved production path separate from experiments.
7. **Train and save the task models:** Department Logistic Regression on full
   TF-IDF; Urgency Random Forest and Resolution Logistic Regression on combined
   features.
8. **Improve local civic routing:** add representative municipal examples to
   the existing generator and use the targeted Department retraining workflow,
   rather than adding a complaint-specific routing override.
9. **Connect predictions to the application:** frontend sends the complaint to
   FastAPI; the backend runs preprocessing/models/policy selection and saves the
   result.
10. **Test and document:** run model evaluation and the end-to-end API audit;
    record scores and known weaknesses.

This is the project workflow visible in the repository. It is not a claim that
every model or label was developed from a fully audited official dataset.

## 12. Useful commands

Run local setup and start commands from the repository root; the complete
instructions are in [SETUP.md](./SETUP.md).

```powershell
# Generate/update the synthetic and cleaned training CSVs
python data\generate_synthetic.py

# Full training pipeline (rebuilds the department, urgency, and resolution models)
python models\train_models.py

# Targeted clean-split Department retraining only
python models\retrain_department.py

# End-to-end API audit; the API must already be running
python tests\test_pipeline.py
```

The CSVs are ignored by Git, and the generation script updates the local training
CSV files. Keep a backup of any local data you need before regenerating them.
Full model training can take a while because spaCy preprocessing and feature
engineering run over tens of thousands of rows.

## 13. Important project limitations

- **Decision support, not official routing:** predictions do not submit a case
  to a government office or guarantee that the predicted department has
  jurisdiction.
- **Synthetic examples:** generated wording improves coverage, but can be
  repetitive and does not replace diverse, verified citizen complaints.
- **Label quality:** synthetic urgency is keyword-labeled and synthetic
  resolution buckets are assigned rather than taken from actual outcomes.
- **Imbalanced urgency:** High is common; Low and especially Medium performance
  need improvement. A routine website typo being predicted High is a known
  example of this problem.
- **Evaluation gaps:** the 99.07% Department no-leak score is encouraging but
  coexists with an 80.41% hand-crafted probe. Neither number guarantees
  performance on every unseen real complaint.
- **Repeated rows and templates:** the standard split is row-level on an
  already-balanced table. The targeted Department script removes exact-text
  overlap, but shared synthetic writing styles may still make its test set
  easier than truly novel real-world phrasing.
- **Language coverage:** preserving Hinglish words is not the same as robust
  Hindi or multilingual NLP.
- **Confidence and resolution time:** model probabilities and predicted time
  buckets are estimates; they are not verified certainty or service guarantees.
- **Policy content:** summaries use stored project text and simple context
  rules, not a live authoritative policy database.

## 14. Small glossary

- **Corpus:** the complete collection of complaint examples used for training or
  evaluation.
- **Label/target:** the expected answer attached to an example, such as its
  department or urgency.
- **Token:** a word-like piece produced when text is split.
- **Lemmatization:** reducing related word forms to a dictionary form.
- **Feature:** a measurable numeric input given to a model.
- **Vector:** an ordered list of feature values representing one complaint.
- **Sparse matrix:** a matrix where most values are zero, useful for word
  vocabularies.
- **Training:** fitting model parameters from examples and their labels.
- **Inference:** using a trained model to predict for a new complaint.
- **Overfitting/data leakage:** evaluation becomes too easy because training
  data contains duplicates or patterns too similar to test data.
- **Accuracy:** fraction of all predictions that match labels.
- **Precision:** when the model predicts a class, how often it is correct.
- **Recall:** of all examples belonging to a class, how many the model finds.
- **F1:** a combined measure of precision and recall.
- **OOD:** out-of-distribution; examples phrased differently from the training
  data or outside its familiar patterns.

## 15. Main Python files: what runs, and when

It helps to separate **offline training** from **live prediction**:

- Training scripts are run manually when preparing data or rebuilding model files.
- The live backend is started with Uvicorn. Uvicorn imports `api/main.py`; that
  module loads the saved model files when the API starts.
- When a citizen submits a complaint, the API calls preprocessing and feature
  functions for that request. It does **not** retrain the models on the
  citizen's complaint.

### Offline preparation and training

| File | What it does | When it runs |
|---|---|---|
| [`../data/generate_synthetic.py`](../data/generate_synthetic.py) | Creates missing synthetic department/local-civic examples, assigns synthetic urgency and resolution labels, merges with an existing cleaned dataset, removes duplicate text, and balances department counts. | Run manually when rebuilding/updating local training CSVs. It does not train a classifier. |
| [`../nlp/preprocessing.py`](../nlp/preprocessing.py) | Cleans and tokenizes text, removes English stopwords while retaining Hinglish/Hindi terms, lemmatizes, and extracts POS tags, entities, and n-grams. | Imported by training and API code; not normally launched as a standalone application. |
| [`../features/feature_engineering.py`](../features/feature_engineering.py) | Builds BoW, TF-IDF, POS/NER/urgency numeric features, combined sparse matrices, scaling, and the RFE experiment. | Imported by both training scripts and the API so training and live requests use matching feature logic. |
| [`../models/train_models.py`](../models/train_models.py) | Runs the full training/evaluation workflow for Department, Urgency, and Resolution; saves the classifier and fitted feature-processing artifacts under `models/`. | Run manually to retrain all three models. |
| [`../models/retrain_department.py`](../models/retrain_department.py) | Performs the Department-specific unique-text split, balances only its training portion, evaluates Logistic Regression on full TF-IDF, and replaces the Department classifier artifact. | Run manually for the targeted Department retrain; it does not retrain Urgency or Resolution. |

### Live application and per-complaint prediction

Start the backend from the repository root with the command in
[`SETUP.md`](./SETUP.md):

```powershell
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

The important runtime files then work together like this:

1. **[`../api/main.py`](../api/main.py) starts the FastAPI application.** At
   startup it initializes the database and loads the saved Department,
   Urgency, and Resolution models, the TF-IDF and BoW vectorizers, and the
   numeric scaler. The RFE selector is not loaded. The training scripts are not
   run at this point.
2. **For each submitted complaint, its `/analyze` endpoint runs the prediction
   sequence.** It calls `preprocess()` from
   [`../nlp/preprocessing.py`](../nlp/preprocessing.py), then calls
   `build_combined()` from
   [`../features/feature_engineering.py`](../features/feature_engineering.py).
   The Department model receives TF-IDF; Urgency and Resolution receive the
   combined matrix. The urgency keyword override is checked before the urgency
   model.
3. **[`../nlp/policy_summarizer.py`](../nlp/policy_summarizer.py)** selects the
   stored policy summary using the predicted department and complaint context.
4. **[`../api/database.py`](../api/database.py)** handles SQLite user,
   complaint, and feedback records, and synchronizes the configured CSV exports.
   `api/main.py` calls it to save the completed analysis before returning the
   response.

So the main file to follow for “what happens when I submit a complaint?” is
`api/main.py`; the NLP, feature, policy, and database files provide functions it
calls. The main file to follow for “how are the models rebuilt?” is
`models/train_models.py` (or `models/retrain_department.py` for Department
only).

[`../tests/test_pipeline.py`](../tests/test_pipeline.py) is an API audit script,
not the server and not a model-training script. It sends test complaints to a
running backend, so start the API before running it.

### More documentation

- Dataset notes: [`DATASET.md`](./DATASET.md)
- Model results and caveats: [`MODEL_DETAILS.md`](./MODEL_DETAILS.md)
- NLP details: [`NLP_PIPELINE.md`](./NLP_PIPELINE.md)
- Local running instructions: [`SETUP.md`](./SETUP.md)
