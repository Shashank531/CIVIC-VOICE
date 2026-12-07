# Civic Complaint Intelligence System — Master Context File
# PURPOSE: If session ends, paste this entire file to any new AI model and say:
# "I have completed [X step] of [Y phase] — give me the prompt for the next step"

---

## Project Name
Civic Complaint Intelligence System

## One Line
A citizen types a complaint in plain English and instantly gets the right
government department, urgency level, resolution time, and policy summary.

---

## Problem
Indian citizens file complaints on CPGRAMS but face a black box — no routing
transparency, no urgency signal, no policy info, no resolution timeline. Everything
is manual and slow.

## Solution
An intelligent web system that:
1. Reads complaint using NLP
2. Converts it to structured features using Feature Engineering
3. Runs three ML models on those features
4. Returns four outputs instantly to the citizen

## Four Outputs to Citizen
1. Department — which of the 93 central government bodies handles this
2. Urgency Level — Low / Medium / High / Critical (color coded)
3. Resolution Time — plain English like "Expected in 15-30 days"
4. Policy Summary — 2-3 lines of relevant government policy

---

## Primary User
Citizen — normal person filing a complaint, no technical knowledge assumed

## Future Scope (NOT built now)
Government Officer Dashboard

---

## Academic Context
- Courses: Feature Engineering + Natural Language Processing
- Program: BTech + MBA AI/ML — 3rd Year
- Team: 3 members
- Deadline: 15-25 days
- Dataset: CPGRAMS (pgportal.gov.in)

---

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React + Tailwind CSS |
| Backend | FastAPI (Python) |
| NLP | NLTK, SpaCy |
| ML/FE | Scikit-learn, TextBlob |
| Frontend Deploy | Vercel |
| Backend Deploy | Render |

---

## Folder Structure
```
civic-complaint-system/
├── data/
│   ├── cpgrams_clean.csv
│   └── policies/          (93 .txt files, one per department)
├── models/
│   ├── department_classifier.pkl
│   ├── urgency_classifier.pkl
│   └── resolution_classifier.pkl
├── nlp/
│   ├── preprocessing.py
│   └── policy_summarizer.py
├── features/
│   └── feature_engineering.py
├── api/
│   └── main.py
├── frontend/
│   └── (React app)
├── notebooks/
│   └── exploration.ipynb
├── requirements.txt
├── README.md
├── PROJECT_OVERVIEW.md
├── DATASET.md
├── NLP_PIPELINE.md
├── FEATURE_ENGINEERING.md
├── MODEL_DETAILS.md
├── API_DOCS.md
└── SETUP.md
```

---

## All 93 Central Government Ministries & Departments (Official CPGRAMS List)

### Ministries (54)
1. Ministry of Agriculture and Farmers Welfare
2. Ministry of AYUSH
3. Ministry of Chemicals and Fertilizers
4. Ministry of Civil Aviation
5. Ministry of Coal
6. Ministry of Commerce and Industry
7. Ministry of Communications
8. Ministry of Consumer Affairs, Food and Public Distribution
9. Ministry of Cooperation
10. Ministry of Culture
11. Ministry of Defence
12. Ministry of Development of North Eastern Region
13. Ministry of Earth Sciences
14. Ministry of Education
15. Ministry of Electronics and Information Technology
16. Ministry of Environment, Forest and Climate Change
17. Ministry of External Affairs
18. Ministry of Finance
19. Ministry of Fisheries, Animal Husbandry and Dairying
20. Ministry of Food Processing Industries
21. Ministry of Health and Family Welfare
22. Ministry of Heavy Industries
23. Ministry of Home Affairs
24. Ministry of Housing and Urban Affairs
25. Ministry of Information and Broadcasting
26. Ministry of Jal Shakti
27. Ministry of Labour and Employment
28. Ministry of Law and Justice
29. Ministry of Micro, Small and Medium Enterprises
30. Ministry of Mines
31. Ministry of New and Renewable Energy
32. Ministry of Panchayati Raj
33. Ministry of Parliamentary Affairs
34. Ministry of Petroleum and Natural Gas
35. Ministry of Ports, Shipping and Waterways
36. Ministry of Power
37. Ministry of Railways
38. Ministry of Road Transport and Highways
39. Ministry of Rural Development
40. Ministry of Science and Technology
41. Ministry of Skill Development and Entrepreneurship
42. Ministry of Social Justice and Empowerment
43. Ministry of Statistics and Programme Implementation
44. Ministry of Steel
45. Ministry of Textiles
46. Ministry of Tourism
47. Ministry of Tribal Affairs
48. Ministry of Women and Child Development
49. Ministry of Youth Affairs and Sports
50. Ministry of Personnel, Public Grievances and Pensions
51. Ministry of Minority Affairs
52. Ministry of Shipping
53. Ministry of Ayurveda (under AYUSH)
54. Ministry of Ports and Waterways

### Independent Departments under PMO (9)
55. Department of Atomic Energy
56. Department of Space
57. Department of Personnel and Training
58. Department of Pension and Pensioners Welfare
59. Department of Administrative Reforms and Public Grievances
60. Department of Official Language
61. Cabinet Secretariat
62. President's Secretariat
63. Prime Minister's Office

### Key Departments under Ministries (30)
64. Department of Agriculture, Cooperation and Farmers Welfare
65. Department of Agricultural Research and Education
66. Department of Animal Husbandry and Dairying
67. Department of Fisheries
68. Department of Pharmaceuticals
69. Department of Chemicals and Petrochemicals
70. Department of Fertilizers
71. Department of Posts
72. Department of Telecommunications
73. Department of Food and Public Distribution
74. Department of Consumer Affairs
75. Department of Higher Education
76. Department of School Education and Literacy
77. Department of Health and Family Welfare
78. National Security Council Secretariat
79. Department of Financial Services
80. Department of Economic Affairs
81. Department of Expenditure
82. Department of Revenue
83. Department of Investment and Public Asset Management
84. Department of Border Management
85. Department of Internal Security
86. Department of States
87. Department of Land Resources
88. Department of Rural Development
89. Department of Drinking Water and Sanitation
90. Department of Water Resources, River Development and Ganga Rejuvenation
91. Department of Legal Affairs
92. Department of Justice
93. NITI Aayog

---

## NLP Pipeline — preprocessing.py
- Tokenization (NLTK)
- Lowercasing + stopword removal
- Stemming using PorterStemmer (for comparison)
- Lemmatization using SpaCy (for comparison)
- POS tagging using SpaCy
- NER using SpaCy (GPE, PERSON, ORG, DATE, CARDINAL)
- Bigram + Trigram extraction using NLTK
- Returns: clean_tokens, stemmed_tokens, pos_tags, entities, bigrams, trigrams, clean_text
- Functions: preprocess(), compare_preprocessing(), batch_preprocess()

---

## Feature Engineering — feature_engineering.py
Three feature sets built and compared:

Set 1 — BoW: CountVectorizer, max_features=5000, ngram_range=(1,2), min_df=2
Set 2 — TF-IDF: TfidfVectorizer, max_features=5000, sublinear_tf=True, min_df=2
Set 3 — Combined:
  - TF-IDF vector (5000 features)
  - POS features: noun_count, verb_count, adj_count, noun_ratio, verb_ratio
  - NER flags: has_location, has_person, has_org, has_date
  - Urgency signals: numeric_count, sentence_count, avg_sentence_length,
    punctuation_density, sentiment_score
  - MinMax scaling on numeric features
  - RFE feature selection to top 500 features

Academic comparison: BoW vs TF-IDF vs Combined accuracy logged

---

## Models — train_models.py
Model 1 — Department Classifier
  - Compare: Logistic Regression, Random Forest, SVM
  - Input: Combined feature matrix
  - Output: 1 of 93 departments
  - Save: models/department_classifier.pkl

Model 2 — Urgency Classifier
  - Algorithm: Random Forest (n_estimators=100)
  - Input: Urgency signal features
  - Output: Low / Medium / High / Critical
  - Save: models/urgency_classifier.pkl

Model 3 — Resolution Classifier
  - Algorithm: Logistic Regression
  - Input: Combined feature matrix
  - Output: Fast (0-7 days) / Medium (8-30 days) / Slow (30+ days)
  - Save: models/resolution_classifier.pkl

Academic comparisons logged:
  - Stemming vs Lemmatization accuracy
  - BoW vs TF-IDF vs Combined accuracy

---

## Policy Summarizer — policy_summarizer.py
- 93 .txt policy files in data/policies/ (one per department)
- TF-IDF sentence scoring against complaint text
- Returns top 3 most relevant sentences
- Plain English output

---

## API Endpoints — api/main.py
POST /analyze
  Input:  { "complaint_text": "string" }
  Output: {
    "department": "string",
    "department_confidence": float,
    "urgency_level": "string",
    "urgency_score": float,
    "resolution_prediction": "string",
    "resolution_days_expected": "string",
    "policy_summary": "string",
    "extracted_entities": {
      "location": "string or null",
      "dates_mentioned": [],
      "numeric_mentions": []
    },
    "features_used": "string"
  }

GET /departments
  Output: { "departments": [ list of all 93 ] }

---

## Frontend Pages — React + Tailwind
Page 1 — Home
  - Hero section with simple tagline
  - Large textarea for complaint input
  - Submit button with loading state
  - Brief plain English explanation
  - Color: dark navy + white + orange accents

Page 2 — Results
  - Original complaint text shown
  - Department card (name + what they handle)
  - Urgency card (red=Critical, orange=High, yellow=Medium, green=Low)
  - Resolution time card (plain English)
  - Policy summary card (3 lines)
  - Extracted entities (location, dates, numbers)
  - "File Another Complaint" button

Page 3 — Departments
  - Grid of all 93 departments
  - Each card: name + what it handles

Page 4 — About
  - What system does
  - How it works (simple, no jargon)

---

## Dataset Labels

### Urgency Labels
| Label | Criteria |
|-------|----------|
| Critical | Contains death/accident/emergency keywords |
| High | Unresolved 30+ days or strong negative sentiment |
| Medium | Standard complaint, moderate sentiment |
| Low | Informational or minor complaint |

### Resolution Labels
| Label | Criteria |
|-------|----------|
| Fast | Resolved within 7 days |
| Medium | Resolved within 8-30 days |
| Slow | Resolved after 30 days or still pending |

---

## Master Build Tracker

### ⚙️ Phase 0 — Project Setup
- [ ] Create GitHub repository
- [ ] Create folder structure
- [ ] Set up Python virtual environment
- [ ] Install base Python dependencies
- [ ] Create React app with Tailwind
- [ ] Connect frontend and backend folders in repo

### 📊 Phase 1 — Data Preparation
- [ ] Download CPGRAMS dataset
- [ ] Explore and understand columns
- [ ] Clean nulls and duplicates
- [ ] Filter to English complaints only
- [ ] Create department label schema (93 departments)
- [ ] Create urgency labels
- [ ] Create resolution time labels
- [ ] Train/test split (80/20 stratified)
- [ ] Save clean CSV to data/cpgrams_clean.csv

### 🔤 Phase 2 — NLP Pipeline
- [ ] preprocessing.py — tokenization
- [ ] preprocessing.py — lowercasing + stopword removal
- [ ] preprocessing.py — stemming (PorterStemmer)
- [ ] preprocessing.py — lemmatization (SpaCy)
- [ ] preprocessing.py — POS tagging
- [ ] preprocessing.py — Named Entity Recognition
- [ ] preprocessing.py — bigram + trigram extraction
- [ ] preprocessing.py — batch_preprocess function
- [ ] preprocessing.py — compare_preprocessing function
- [ ] Test preprocessing on sample complaints

### 🔢 Phase 3 — Feature Engineering
- [ ] feature_engineering.py — Bag of Words
- [ ] feature_engineering.py — TF-IDF
- [ ] feature_engineering.py — POS distribution features
- [ ] feature_engineering.py — NER flag features
- [ ] feature_engineering.py — urgency signal features
- [ ] feature_engineering.py — combine all into one matrix
- [ ] feature_engineering.py — MinMax scaling
- [ ] feature_engineering.py — RFE feature selection
- [ ] feature_engineering.py — log all 3 feature set accuracies
- [ ] Test on cleaned dataset

### 🤖 Phase 4 — Model Training
- [ ] train_models.py — department classifier (LR, RF, SVM — compare)
- [ ] train_models.py — urgency classifier (RF)
- [ ] train_models.py — resolution classifier (LR)
- [ ] train_models.py — log stemming vs lemmatization comparison
- [ ] train_models.py — log BoW vs TF-IDF vs Combined comparison
- [ ] Save all models as .pkl files
- [ ] Test all models with sample inputs

### 📄 Phase 5 — Policy Summarizer
- [ ] Collect policy text for all 93 departments
- [ ] Save in data/policies/ as .txt files
- [ ] policy_summarizer.py — load policy texts
- [ ] policy_summarizer.py — TF-IDF sentence scorer
- [ ] policy_summarizer.py — return top 3 relevant sentences
- [ ] Test with sample complaint + department

### 🔌 Phase 6 — Backend API
- [ ] main.py — FastAPI setup with CORS
- [ ] main.py — load all 3 models at startup
- [ ] main.py — POST /analyze endpoint
- [ ] main.py — GET /departments endpoint
- [ ] main.py — error handling on all endpoints
- [ ] Test all endpoints with Postman

### 🌐 Phase 7 — Frontend Website
- [ ] Setup React + Tailwind
- [ ] Navbar with logo and project name
- [ ] Home page — hero section
- [ ] Home page — complaint input textarea
- [ ] Home page — submit button with loading state
- [ ] Results page — complaint text display
- [ ] Results page — Department card
- [ ] Results page — Urgency card (color coded)
- [ ] Results page — Resolution time card
- [ ] Results page — Policy summary card
- [ ] Results page — Extracted entities section
- [ ] Results page — File Another Complaint button
- [ ] Departments page — grid of all 93
- [ ] About page
- [ ] Connect all pages to FastAPI backend
- [ ] Error handling (empty input, API down)
- [ ] Mobile responsive

### 🧪 Phase 8 — Testing
- [ ] Test full pipeline end to end
- [ ] Test with 20+ different sample complaints
- [ ] Test edge cases (empty, very short, gibberish)
- [ ] Fix all bugs
- [ ] Final accuracy check on all 3 models

### 🚀 Phase 9 — Deployment
- [ ] Prepare backend for production
- [ ] Deploy FastAPI on Render
- [ ] Get live backend URL
- [ ] Update frontend API base URL to live backend
- [ ] Deploy React on Vercel
- [ ] Test full live website end to end

### 📝 Phase 10 — Documentation & Viva Prep
- [ ] Fill in all TBD values in MODEL_DETAILS.md
- [ ] Fill feature comparison table in FEATURE_ENGINEERING.md
- [ ] Write final project report
- [ ] Prepare 10 sample complaints for demo
- [ ] Prepare viva answers

---

## Rules for AI Reading This File
- Build one step at a time, give one prompt at a time
- Every prompt is meant to be pasted into Antigravity or Cursor
- Frontend: React + Tailwind only, no other UI library
- Backend: FastAPI only, no Flask or Django
- Do not use Streamlit anywhere
- Primary user is Citizen only
- Government dashboard is future scope — do not build it
- All 93 departments must be included
- Three separate ML models, not one
- Three feature sets compared: BoW, TF-IDF, Combined
- Stemming and Lemmatization both implemented and compared
- Deploy frontend on Vercel, backend on Render
- Give prompts one phase/step at a time, never dump everything at once
