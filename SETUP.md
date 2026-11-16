# Setup Instructions

## Prerequisites
- Python 3.9+
- Node.js 18+
- Git

## Step 1 — Clone the Repository
```bash
git clone https://github.com/yourrepo/civic-complaint-system.git
cd civic-complaint-system
```

## Step 2 — Set Up Python Environment
```bash
python -m venv venv
source venv/bin/activate  # Mac/Linux
venv\Scripts\activate     # Windows

pip install -r requirements.txt
```

## Step 3 — Download NLP Models
```bash
python -m nltk.downloader stopwords punkt wordnet
python -m spacy download en_core_web_sm
```

## Step 4 — Prepare Dataset
```bash
# Place CPGRAMS dataset CSV in data/ folder
# Then run:
python data/prepare_dataset.py
```

## Step 5 — Train Models
```bash
python features/feature_engineering.py
python models/train_models.py
```

## Step 6 — Start Backend
```bash
cd api
uvicorn main:app --reload
# API runs at http://localhost:8000
```

## Step 7 — Start Frontend
```bash
cd frontend
npm install
npm run dev
# Website runs at http://localhost:5173
```

## Requirements.txt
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
