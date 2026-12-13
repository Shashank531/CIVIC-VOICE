# Viva Preparation & Live Demo Cheat Sheet

## 1. Ready-to-Demo Complaints (Open `/file` on the self-hosted app)

| # | Scenario | Paste-Ready Complaint | Expected Highlights |
|---|----------|----------------------|---------------------|
| 1 | **Urban Water (Context-Aware)** | `For the past 15 days residents of Kalyan Maharashtra have been facing irregular water supply. Municipal authorities are not responding.` | Dept: `Ministry of Jal Shakti` · Urgency: `High` · Policy mentions **AMRUT 2.0** |
| 2 | **Rural Water (Context-Aware)** | `Our village water supply tap connection under Jal Jeevan Mission has not worked for 2 months.` | Context: `rural` → **Jal Jeevan Mission** policy summary |
| 3 | **Critical Safety Override** | `A person died in a road accident due to a huge pothole on the national highway near Pune.` | Forces **`Critical` (`0.99`, `urgency_override: true`)** via `CRITICAL_URGENCY_KEYWORDS` |
| 4 | **Medical Emergency Override** | `My child is seriously ill and the government hospital is refusing emergency admission.` | Forces **`Critical` (`0.99`, `urgency_override: true`)** |
| 5 | **High Urgency (60+ Days)** | `The road has been dug up for work and left open for 60 days. Two accidents happened already.` | Forces **`High` (`0.85`, `urgency_override: true`)** |
| 6 | **Railways Refund** | `The train I booked on IRCTC was cancelled and I have not received my refund in 45 days.` | Dept: `Ministry of Railways` · Entities: `45 days` |
| 7 | **EPFO / Labour** | `My EPFO provident fund withdrawal Form 19 claim is stuck for 90 days in Mumbai.` | Dept: `Ministry of Labour and Employment` / High (`90 days`) · Location: `Mumbai` |
| 8 | **Hinglish Complaint** | `Yahan Patna mein bijli ka taar 2 weeks se khula pada hai aur koi officer sun nahi raha.` | Preserves Hindi keywords during stopword removal; extracts `Patna`, `2 weeks` |
| 9 | **Income Tax / Finance** | `My income tax refund for assessment year 2025-26 has not been processed by CPC.` | Dept: `Ministry of Finance` |
| 10 | **Low Urgency Info Request** | `I want to know the procedure for applying for a new ration card.` | Urgency: `Low` (ML predicted, `urgency_override: false`) |

---

## 2. Top Viva Questions & Concise Answers

### Q1. How do NLP and Feature Engineering work together instead of simple keyword lookup?
- **NLP (`nlp/preprocessing.py`):** Cleans text, tokenizes with NLTK, preserves Hindi words during stopword removal, lemmatizes with SpaCy (`_get_nlp()`), runs POS tagging, extracts NER entities (`GPE`, `DATE`, `CARDINAL`, `ORG`, `PERSON`), and generates n-grams.
- **Feature Engineering (`features/feature_engineering.py`):** Department routing uses the full `5,000`-feature sublinear TF-IDF matrix so rare local civic terms are preserved. Urgency and Resolution use the `5,014`-feature Combined matrix (`5,000` TF-IDF + `5` POS ratio features + `4` binary NER flags + `5` TextBlob/punctuation urgency signals, scaled with `MinMaxScaler`). `RFE` (`500` features) was tested as a comparison experiment only and is not deployed in production.

### Q2. Why compare Bag of Words vs. TF-IDF vs. Combined + RFE?
- Measured on the standard `80/20` split (`25,200` train / `6,300` test, `models/training_summary.txt`, `LogisticRegression` baseline unless noted):
  - **Bag of Words (`5,000`):** `0.9978`
  - **TF-IDF (`5,000`):** `0.9870` (full-vocabulary input used by the deployed Department model)
  - **Combined + RFE (`500`):** `0.8557` (`LogisticRegression`) and **`0.9798`** (`RandomForestClassifier`, 40 trees — historical comparison only, not deployed)

### Q3. Why did you choose Lemmatization over Stemming?
- Both were benchmarked on the historical Combined + RFE `500` feature set (`RandomForestClassifier`, standard 80/20 split, `models/train_models.py`):
  - **Stemming (`PorterStemmer`):** `0.9817`
  - **Lemmatization (`SpaCy`):** `0.9798` (`0.0019` lower in that historical RFE run, but chosen for production because it produces real dictionary root words—e.g. `"accidents"` → `"accident"` rather than `"accid"`—keeping POS and NER tags accurate).

### Q4. How did you detect and fix data leakage in evaluation?
- Initially, synthetic/augmented rows derived from the same base templates appeared in both train and test splits, inflating accuracy.
- In `models/retrain_department.py`, we deduplicated unique `GRV` (real CPGRAMS) and `SYN` texts **before** splitting (`80/20`) and applied augmentation only inside the training split.
- Current clean no-leak evaluation (`models/retrain_department.py`): **`0.9925`** on unseen natural-language `GRV` complaints (`n = 798`), **`0.9900`** on unseen unique synthetic (`n = 2,091`), and **`0.9907`** combined (`n = 2,889`). The separate live 97-class probe scores **`78/97 (80.41%)`**; 480 local-civic examples improve routing on municipal issue probes without a hardcoded department override.

### Q5. Why add a keyword override layer before the Urgency ML classifier?
- Training labels had class imbalance (`High: 21,285` vs `Critical: 4,477` vs `Medium: 3,687` vs `Low: 2,051` in current `data/cpgrams_clean.csv`; pre-480-civic snapshot was `20,998 / 4,563 / 3,705 / 2,234`), so rare real emergencies phrased differently (`"gas leak"`, `"died"`, `"hospital refusing emergency"`) risked being under-classified.
- `_check_urgency_override()` in `api/main.py` checks `CRITICAL_URGENCY_KEYWORDS` (`Critical`, `0.99`) and `HIGH_URGENCY_KEYWORDS` (`High`, `0.85`) *before* `urgency_classifier.pkl`, returning `urgency_override: true/false` for full transparency.

### Q6. Why add Urban/Rural context detection to Policy Summarization?
- TF-IDF sentence scoring over a single static policy paragraph returned **Jal Jeevan Mission** (rural) even for municipal city water complaints.
- `detect_context()` in `nlp/policy_summarizer.py` uses word-boundary regex (`\b...\b`, preventing `"gram"` inside `"CPGRAMS"` from false-matching) to switch `Ministry of Jal Shakti` urban complaints to **AMRUT 2.0** (`15-30 days`) while keeping **Jal Jeevan Mission** for rural villages.

### Q7. Why is the app self-hosted?
- The app needs the frontend, FastAPI, trained models, and persistent SQLite data together. The measured runtime was about **`462 MiB`**, with model-loading peaks around **`545–551 MiB`**, exceeding the Render Free memory limit observed during evaluation.
- Vercel served the static frontend but still needed a reachable API. Temporary tunnels worked briefly or rotated/failed; Oracle account verification requested a credit card, so no VM was created. Docker Compose is the current supported way to run the full app on a machine the user controls, with SQLite persisted in a volume.
- Self-hosting is not the same as a permanent public service: the host must remain online. A stable public URL still requires a suitably sized always-on host, persistent storage, and secure public networking. See [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) for details.

### Q8. How is user data stored and isolated?
- Browser stores only `user_code` in `localStorage`.
- Backend persists `users`, `complaints`, and `complaint_feedback` in SQLite (`data/civic_voice.db` with `ON DELETE CASCADE`) and auto-mirrors every change to `data/users.csv`, `data/user_complaints.csv`, and `data/feedback.csv`.
- Dashboard reads, feedback, deletes, and `/export/complaints.csv` strictly enforce `user_code` ownership (`403` otherwise).
