# NLP Pipeline Documentation

## Preprocessing (`nlp/preprocessing.py`)

### Purpose
Convert raw citizen complaint text (English and code-mixed Hinglish) into clean tokens, POS tags, named entities, and n-grams for Feature Engineering and entity display.

### Startup & Memory Optimization
- **Conditional NLTK check:** Checks `nltk.data.find(...)` for `punkt`, `stopwords`, `wordnet` (`wordnet.zip`), `averaged_perceptron_tagger` (`averaged_perceptron_tagger_eng`), and `punkt_tab` before calling `nltk.download(..., quiet=True)` — prevents redundant network calls at startup.
- **Lazy-cached SpaCy loading (`_get_nlp()`):** Module-level `_nlp = None` loads `spacy.load("en_core_web_sm")` once on the first NLP request instead of during FastAPI import.

### Pipeline Stages
1. **Cleaning & Lowercasing (`clean_text`):** Normalizes whitespace and lowercases text.
2. **Tokenization (`word_tokenize`):** Splits cleaned text with NLTK.
3. **Stopword Removal (`remove_stopwords`):** Removes English NLTK stopwords and punctuation while preserving Hindi/Hinglish tokens (`nahi`, `paani`, `sadak`, etc.).
4. **Stemming (`stem_tokens`):** Applies `PorterStemmer` (used for academic normalization comparison).
5. **Lemmatization (`lemmatize_text`):** Applies SpaCy lemmatization via `_get_nlp()` (used in the production pipeline).
6. **POS Tagging (`get_pos_tags`):** Extracts `(token, pos_)` pairs via SpaCy.
7. **Named Entity Recognition (`get_entities`):** Extracts `GPE` (`location`), `PERSON` (`person`), `ORG` (`org`), `DATE` (`date`), and `CARDINAL` (`numeric`).
8. **N-gram Extraction (`get_ngrams`):** Builds bigrams and trigrams from lemmatized tokens.

### Functions
- `preprocess(text)` → dict (`clean_tokens`, `stemmed_tokens`, `pos_tags`, `entities`, `bigrams`, `trigrams`, `clean_text`)
- `compare_preprocessing(text)` → side-by-side stemmed vs lemmatized outputs
- `batch_preprocess(texts)` → batch wrapper over `preprocess()`

---

## Context-Aware Policy Summarizer (`nlp/policy_summarizer.py`)

### Coverage
- `POLICY_DATA`: **97** department entries matching every class in `department_classifier.pkl`.

### Urban vs. Rural Context Awareness
- `URBAN_INDICATORS` (`city`, `municipal`, `corporation`, `nagar`, `ward`, `metro`, `urban`, `town`, `colony`, `apartment`, `bmc`, `bbmp`, `kdmc`, etc.) and `RURAL_INDICATORS` (`village`, `gaon`, `gram`, `panchayat`, `taluka`, `block`, `tehsil`, `mandal`, `rural`, `farm`, `khet`, `kheti`).
- `detect_context(complaint_text)` uses word-boundary regex (`\b...\b`, avoiding substring false positives like `"gram"` in `"CPGRAMS"`) to return `"urban"`, `"rural"`, or `"general"`.
- `URBAN_POLICY_VARIANTS`:
  - `Ministry of Jal Shakti`: `"urban"` → **AMRUT 2.0** (`15-30 days`), `"rural"` → **Jal Jeevan Mission** (`30-60 days`).
  - `Ministry of Housing and Urban Affairs`: `"urban"` → **AMRUT 2.0 & Smart Cities Mission** (`15-30 days`).
  - `Ministry of Rural Development`: `"rural"` → **PMGSY / MGNREGA / PMAY-G** (`30-45 days`).
- `summarize_policy(department, complaint_text="")`: Checks `URBAN_POLICY_VARIANTS` first; otherwise splits `POLICY_DATA[department]` with `tokenize_sentences()` and returns the top 3 TF-IDF cosine-similarity sentences.
- `batch_summarize(complaints, departments)`: Batch summarization helper.
