import re
import string
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import PorterStemmer
from nltk import ngrams as nltk_ngrams

# Ensure required NLTK data is available without unnecessary network calls
for _nltk_res_candidates, _nltk_pkg in (
    (('tokenizers/punkt',), 'punkt'),
    (('corpora/stopwords',), 'stopwords'),
    (('corpora/wordnet', 'corpora/wordnet.zip'), 'wordnet'),
    (('taggers/averaged_perceptron_tagger', 'taggers/averaged_perceptron_tagger_eng'), 'averaged_perceptron_tagger'),
    (('tokenizers/punkt_tab',), 'punkt_tab'),
):
    for _cand in _nltk_res_candidates:
        try:
            nltk.data.find(_cand)
            break
        except LookupError:
            continue
    else:
        nltk.download(_nltk_pkg, quiet=True)

# Initialize stemmer
stemmer = PorterStemmer()

# English stopwords only (keep Hindi words as they carry meaning)
STOPWORDS = set(stopwords.words('english'))

_nlp = None


def _get_nlp():
    """Lazy-load and cache the SpaCy model on first request."""
    global _nlp
    if _nlp is None:
        import spacy
        _nlp = spacy.load("en_core_web_sm")
    return _nlp


def clean_text(text: str) -> str:
    """Basic cleaning — lowercase, remove extra spaces"""
    text = str(text).lower()
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    return text


def remove_stopwords(tokens: list) -> list:
    """Remove English stopwords, keep punctuation-free tokens"""
    return [t for t in tokens if t not in STOPWORDS
            and t not in string.punctuation
            and len(t) > 1]


def stem_tokens(tokens: list) -> list:
    """Apply Porter Stemmer to each token"""
    return [stemmer.stem(t) for t in tokens]


def lemmatize_text(text: str) -> list:
    """Apply SpaCy lemmatization, return lemmatized tokens"""
    nlp = _get_nlp()
    doc = nlp(text)
    return [token.lemma_ for token in doc
            if token.text not in STOPWORDS
            and not token.is_punct
            and len(token.text) > 1]


def get_pos_tags(text: str) -> list:
    """Return list of (token, POS tag) tuples using SpaCy"""
    nlp = _get_nlp()
    doc = nlp(text)
    return [(token.text, token.pos_) for token in doc]


def get_entities(text: str) -> dict:
    """Extract named entities using SpaCy NER"""
    nlp = _get_nlp()
    doc = nlp(text)
    entities = {
        'location': [],
        'person': [],
        'org': [],
        'date': [],
        'numeric': []
    }
    for ent in doc.ents:
        if ent.label_ == 'GPE':
            entities['location'].append(ent.text)
        elif ent.label_ == 'PERSON':
            entities['person'].append(ent.text)
        elif ent.label_ == 'ORG':
            entities['org'].append(ent.text)
        elif ent.label_ == 'DATE':
            entities['date'].append(ent.text)
        elif ent.label_ == 'CARDINAL':
            entities['numeric'].append(ent.text)
    return entities


def get_ngrams(tokens: list, n: int) -> list:
    """Return list of n-grams as strings"""
    return [' '.join(gram) for gram in nltk_ngrams(tokens, n)]


def preprocess(text: str) -> dict:
    """
    Full preprocessing pipeline.
    Returns dict with all linguistic features.
    """
    # Clean
    cleaned = clean_text(text)

    # Tokenize
    tokens = word_tokenize(cleaned)

    # Remove stopwords
    filtered_tokens = remove_stopwords(tokens)

    # Lemmatize (used in final pipeline)
    lemma_tokens = lemmatize_text(cleaned)

    # Stem (for comparison study)
    stemmed_tokens = stem_tokens(filtered_tokens)

    # POS tags
    pos_tags = get_pos_tags(cleaned)

    # Named entities
    entities = get_entities(text)

    # N-grams from lemmatized tokens
    bigrams = get_ngrams(lemma_tokens, 2)
    trigrams = get_ngrams(lemma_tokens, 3)

    # Clean text string for vectorizers
    clean_text_str = ' '.join(lemma_tokens)

    return {
        'clean_tokens': lemma_tokens,
        'stemmed_tokens': stemmed_tokens,
        'pos_tags': pos_tags,
        'entities': entities,
        'bigrams': bigrams,
        'trigrams': trigrams,
        'clean_text': clean_text_str
    }


def compare_preprocessing(text: str) -> dict:
    """
    Run both stemming and lemmatization on same text.
    Returns both outputs for academic comparison.
    """
    cleaned = clean_text(text)
    tokens = word_tokenize(cleaned)
    filtered = remove_stopwords(tokens)

    stemmed = stem_tokens(filtered)
    lemmatized = lemmatize_text(cleaned)

    return {
        'original': text,
        'stemmed_tokens': stemmed,
        'stemmed_text': ' '.join(stemmed),
        'lemmatized_tokens': lemmatized,
        'lemmatized_text': ' '.join(lemmatized)
    }


def batch_preprocess(texts: list) -> list:
    """
    Process a list of raw texts.
    Returns list of preprocessed dicts.
    """
    return [preprocess(text) for text in texts]


if __name__ == '__main__':
    # Test with sample Indian civic complaints
    test_complaints = [
        "My street has no lights since 3 months and 2 accidents have happened already, nobody from PWD is responding",
        "Dear officer, सड़क पर बिना बैरिकेड के गड्ढा खोदा गया है Varanasi में, raat mein accident ka khatra hai.",
        "Namaste sir, पानी की सप्लाई बंद है Bhopal में, kripya jald samadhan karein."
    ]

    print("=" * 60)
    print("PREPROCESSING PIPELINE TEST")
    print("=" * 60)

    for i, complaint in enumerate(test_complaints):
        print(f"\n--- Complaint {i+1} ---")
        print(f"Original: {complaint}")
        result = preprocess(complaint)
        print(f"Clean tokens: {result['clean_tokens']}")
        print(f"Stemmed tokens: {result['stemmed_tokens']}")
        print(f"POS tags: {result['pos_tags'][:5]}...")
        print(f"Entities: {result['entities']}")
        print(f"Bigrams: {result['bigrams'][:3]}")
        print(f"Clean text: {result['clean_text']}")

    print("\n" + "=" * 60)
    print("STEMMING VS LEMMATIZATION COMPARISON")
    print("=" * 60)

    comparison = compare_preprocessing(test_complaints[0])
    print(f"Original: {comparison['original']}")
    print(f"Stemmed:  {comparison['stemmed_text']}")
    print(f"Lemmatized: {comparison['lemmatized_text']}")

    print("\n" + "=" * 60)
    print("BATCH PREPROCESSING TEST (3 complaints)")
    print("=" * 60)
    results = batch_preprocess(test_complaints)
    print(f"Processed {len(results)} complaints successfully")
    print("All keys present:", list(results[0].keys()))
