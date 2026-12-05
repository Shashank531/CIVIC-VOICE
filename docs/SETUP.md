# Setup Instructions

## Prerequisites
- Python 3.9+
- Node.js 18+
- Git

## Step 1 — Clone Repository
```bash
git clone https://github.com/yourrepo/civic-complaint-system.git
cd civic-complaint-system
```

## Step 2 — Python Environment
```bash
python -m venv venv
source venv/bin/activate       # Mac/Linux
venv\Scripts\activate          # Windows
pip install -r requirements.txt
```

## Step 3 — Download NLP Models
```bash
python -m nltk.downloader stopwords punkt wordnet averaged_perceptron_tagger
python -m spacy download en_core_web_sm
```

## Step 4 — Prepare Dataset
```bash
# Place CPGRAMS CSV in data/ as cpgrams_raw.csv
python data/prepare_dataset.py
# Outputs: data/cpgrams_clean.csv
```

## Step 5 — Train Models
```bash
python features/feature_engineering.py
python models/train_models.py
# Outputs: models/*.pkl files
```

## Step 6 — Start Backend
```bash
cd api
uvicorn main:app --reload
# Runs at http://localhost:8000
```

## Step 7 — Start Frontend
```bash
cd frontend
npm install
npm run dev
# Runs at http://localhost:5173
```

## requirements.txt
```
fastapi
uvicorn
scikit-learn
nltk
spacy
pandas
numpy
textblob
joblib
python-multipart
```

## Common Issues

### SpaCy model not found
```bash
python -m spacy download en_core_web_sm
```

### NLTK data missing
```bash
python -c "import nltk; nltk.download('all')"
```

### Port already in use
```bash
uvicorn main:app --reload --port 8001
```
