# NLP Pipeline Documentation

## Overview
Raw complaint text goes through a multi-stage NLP pipeline 
before feature engineering is applied.

## Pipeline Stages

### Stage 1 — Tokenization
- Split raw text into individual tokens
- Tool: NLTK word_tokenize
- Example:
  - Input: "My street has no lights since 3 months"
  - Output: ["My", "street", "has", "no", "lights", "since", "3", "months"]

### Stage 2 — Lowercasing
- Convert all tokens to lowercase
- Output: ["my", "street", "has", "no", "lights", "since", "3", "months"]

### Stage 3 — Stopword Removal
- Remove common words that carry no meaning
- Tool: NLTK stopwords corpus
- Output: ["street", "lights", "3", "months"]

### Stage 4 — Stemming
- Reduce words to their root form
- Tool: NLTK PorterStemmer
- Example: "responding" → "respond", "accidents" → "accid"

### Stage 5 — Lemmatization
- Reduce words to their dictionary base form
- Tool: SpaCy lemmatizer
- Example: "responding" → "respond", "accidents" → "accident"

### Stage 6 — Stemming vs Lemmatization Comparison
- Both are run separately on the full dataset
- Classifier accuracy is logged for each
- Better performing method is used in final pipeline
- Results documented in MODEL_DETAILS.md

### Stage 7 — POS Tagging
- Tag each token with its Part of Speech
- Tool: SpaCy POS tagger
- Example:
  - "street" → NN (Noun)
  - "broken" → JJ (Adjective)
  - "reported" → VBD (Verb, past tense)
- POS distributions become features in Stage 2 of FE pipeline

### Stage 8 — Named Entity Recognition
- Extract named entities from complaint text
- Tool: SpaCy NER
- Entity types extracted:
  - GPE (Location) — "Mumbai", "Ward 5"
  - PERSON — complainant or official names
  - ORG — government body names
  - DATE — mentioned timeframes
  - CARDINAL — numeric mentions
- NER outputs become binary flags in FE pipeline

### Stage 9 — N-gram Extraction
- Extract bigrams and trigrams from cleaned tokens
- Tool: NLTK ngrams
- Example bigrams: "no water", "road broken", "not working"
- Used in BoW and TF-IDF feature matrices

## Output of NLP Pipeline
For each complaint, the pipeline outputs:
- clean_tokens: list of cleaned lemmatized tokens
- pos_tags: list of (token, POS) tuples
- entities: dict of entity type → entity value
- ngrams: list of bigrams and trigrams
- clean_text: single string of clean tokens joined

## File
nlp/preprocessing.py