# Dataset Documentation

## Sources
1. **CPGRAMS Base Corpus (`data/cpgrams_raw.csv`):** Centralized Public Grievance Redress and Monitoring System (Government of India — `pgportal.gov.in`) real citizen grievances covering 12 core ministries (documented pre-expansion base: `4,396` unique `GRV` complaints; current on-disk `data/cpgrams_raw.csv` holds `3,110` rows and `data/cpgrams_clean.csv` retains `3,986` unique `GRV` rows).
2. **Expanded 97-Department Dataset (`data/synthetic_complaints.csv` via `data/generate_synthetic.py`):** Synthetic + template-varied complaints covering the full set of **97** Central Ministries & Departments (`15,030` unique synthetic texts), including 480 varied local-civic examples labeled to Housing and Urban Affairs.

## Final Cleaned Training Dataset (`data/cpgrams_clean.csv`)
- **Shape:** `31,500` rows × `5` columns (`16,455` unique complaint texts)
- **Columns:** `grievance_id`, `text`, `department`, `urgency`, `resolution`
- **Departments Covered:** **97** distinct Central Ministries & Departments

## Label Distributions (`data/cpgrams_clean.csv`)

### Urgency Labels (4 classes)
| Label | Count | Criteria |
|-------|-------|----------|
| `High` | `21,285` | Extended delays (`30+`/`60`/`90 days`, `6 months`, `1 year`), vulnerable citizens, strong negative urgency |
| `Critical` | `4,477` | Life-safety / emergency complaints (backed at inference by `CRITICAL_URGENCY_KEYWORDS` override) |
| `Medium` | `3,687` | Standard service-delivery delay or administrative grievance |
| `Low` | `2,051` | General information request, suggestion, or routine inquiry |

### Resolution Time Labels (3 classes)
| Label | Count | Expected Window (`resolution_map`) |
|-------|-------|-------------------------------------|
| `Medium` | `12,757` | `Expected in 8-30 days` |
| `Fast` | `9,567` | `Expected in 3-7 days` |
| `Slow` | `9,176` | `Expected in 30+ days` |

## Train / Test Evaluation Splits
- **Standard Pipeline (`models/train_models.py`):** `80%` Training (`25,200` rows) / `20%` Testing (`6,300` rows), stratified on `department` (`random_state=42`).
- **Clean No-Leak Validation (`models/retrain_department.py`):** Deduplicates unique `GRV` and `SYN` texts *before* augmentation/oversampling:
  - Unseen natural-language test set (`orig_test`): `798` rows (12 core ministries)
  - Unseen unique synthetic test set (`syn_extra_test`): `2,091` rows (85 expanded departments)
  - Combined unseen test set: `2,889` rows

## Runtime Application Database (`data/civic_voice.db`)
- Initialized from `data/schema.sql` (`PRAGMA foreign_keys = ON`) with 3 relational tables:
  1. `users` (`user_code` UNIQUE, `display_name`, `city`, `created_at`, `last_login_at`)
  2. `complaints` (`complaint_ref` `"CV-YYYY-NNNN"`, `user_code` FK `ON DELETE CASCADE`, `complaint_text`, model predictions, `extracted_entities_json`, `status`, `created_at`)
  3. `complaint_feedback` (`complaint_ref` UNIQUE FK `ON DELETE CASCADE`, `user_code` FK `ON DELETE CASCADE`, `is_accurate`, `rating`, `corrected_department`, `comment`, `updated_at`)
- **Live CSV Auto-Sync (`_sync_csv_exports` in `api/database.py`):** Every write automatically updates `data/users.csv`, `data/user_complaints.csv`, and `data/feedback.csv`.
