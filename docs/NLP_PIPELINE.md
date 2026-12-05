# NLP Pipeline Documentation

## File
nlp/preprocessing.py

## Purpose
Take raw citizen complaint text and convert it into clean structured
linguistic output that Feature Engineering can work with.

## Pipeline Stages

### Stage 1 — Tokenization
- Tool: NLTK word_tokenize
- Input:  "My street has no lights since 3 months"
- Output: ["My", "street", "has", "no", "lights", "since", "3", "months"]

### Stage 2 — Lowercasing
- Output: ["my", "street", "has", "no", "lights", "since", "3", "months"]

### Stage 3 — Stopword Removal
- Tool: NLTK stopwords corpus
- Output: ["street", "lights", "3", "months"]

### Stage 4 — Stemming
- Tool: NLTK PorterStemmer
- Example: "responding" → "respond", "accidents" → "accid"
- Run separately for academic comparison with lemmatization

### Stage 5 — Lemmatization
- Tool: SpaCy lemmatizer
- Example: "responding" → "respond", "accidents" → "accident"
- Run separately for academic comparison with stemming

### Stage 6 — Stemming vs Lemmatization Comparison
- Both run on the full dataset
- Classifier accuracy logged for each
- Better performing method used in final pipeline
- Results documented in MODEL_DETAILS.md

### Stage 7 — POS Tagging
- Tool: SpaCy POS tagger
- Run on original text before stopword removal
- Example: "street" → NN, "broken" → JJ, "reported" → VBD
- POS tag distributions become numeric features in FE pipeline

### Stage 8 — Named Entity Recognition
- Tool: SpaCy NER
- Entities extracted:
  - GPE — locations ("Mumbai", "Ward 5")
  - PERSON — names mentioned
  - ORG — government body names
  - DATE — timeframes mentioned
  - CARDINAL — numeric mentions
- NER outputs become binary flag features in FE pipeline

### Stage 9 — N-gram Extraction
- Tool: NLTK ngrams
- Bigrams and trigrams from clean tokens
- Example bigrams: "no water", "road broken", "not working"

## Functions

### preprocess(text)
Takes raw complaint string, returns dictionary:
- clean_tokens: cleaned lemmatized tokens
- stemmed_tokens: stemmed tokens
- pos_tags: list of (token, POS) tuples
- entities: dict with location, person, org, date, numeric lists
- bigrams: list of bigrams
- trigrams: list of trigrams
- clean_text: clean tokens joined as single string

### compare_preprocessing(text)
Runs both stemming and lemmatization on same text, returns both
outputs side by side for academic comparison

### batch_preprocess(texts)
Takes list of raw texts, returns list of preprocessed dictionaries
