"""
500-Statement Live End-to-End Benchmark against http://127.0.0.1:8000/analyze.

Composition (500 statements total, zero overlap with training split):
  - Bucket A (250): Held-out unseen original CPGRAMS (GRV) complaints from 20% test split
  - Bucket B (150): Held-out unseen unique synthetic (SYN) complaints from 20% test split
  - Bucket C  (97): Hand-crafted single-sentence OOD probe across all 97 departments
  - Bucket D   (3): Context-aware policy (AMRUT 2.0 / Jal Jeevan Mission) & emergency override

Records Expected vs Predicted output for department, urgency, resolution, policy context,
latency, and crash count, then cleans up its temporary citizen account from SQLite.
"""

import sqlite3
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import requests
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from api.database import DB_PATH, _sync_csv_exports  # noqa: E402
from tests.test_pipeline import CATEGORY_1_COMPLAINTS  # noqa: E402

BASE_URL = "http://127.0.0.1:8000"
RESULTS_PATH = ROOT_DIR / "tests" / "test_results_500.txt"


def build_500_cases() -> list[dict]:
    df = pd.read_csv(ROOT_DIR / "data" / "cpgrams_clean.csv", encoding="utf-8")
    y_dept = df["department"].values

    idx_train, idx_test = train_test_split(
        np.arange(len(df)),
        test_size=0.20,
        stratify=y_dept,
        random_state=42,
    )

    train_texts = set(df.iloc[idx_train]["text"].astype(str).tolist())
    test_df = df.iloc[idx_test].copy()
    test_df["text_str"] = test_df["text"].astype(str)
    # Keep strictly unseen test rows whose text never appeared in train_texts
    unseen_test = test_df[~test_df["text_str"].isin(train_texts)].drop_duplicates(
        subset=["text_str"]
    )

    grv_unseen = unseen_test[
        unseen_test["grievance_id"].astype(str).str.startswith("GRV")
    ]
    syn_unseen = unseen_test[
        unseen_test["grievance_id"].astype(str).str.startswith("SYN")
    ]

    grv_sample = grv_unseen.sample(n=min(250, len(grv_unseen)), random_state=42)
    syn_needed = 400 - len(grv_sample)
    syn_sample = syn_unseen.sample(n=syn_needed, random_state=42)

    cases: list[dict] = []

    for _, row in grv_sample.iterrows():
        cases.append(
            {
                "bucket": "Held-Out Original (GRV)",
                "text": str(row["text"]),
                "exp_dept": str(row["department"]),
                "exp_urg": str(row["urgency"]),
                "exp_res": str(row["resolution"]),
                "exp_policy_kw": None,
                "exp_override": None,
            }
        )

    for _, row in syn_sample.iterrows():
        cases.append(
            {
                "bucket": "Held-Out Synthetic (SYN)",
                "text": str(row["text"]),
                "exp_dept": str(row["department"]),
                "exp_urg": str(row["urgency"]),
                "exp_res": str(row["resolution"]),
                "exp_policy_kw": None,
                "exp_override": None,
            }
        )

    for dept in sorted(CATEGORY_1_COMPLAINTS.keys()):
        cases.append(
            {
                "bucket": "97-Dept OOD Probe",
                "text": CATEGORY_1_COMPLAINTS[dept],
                "exp_dept": dept,
                "exp_urg": None,
                "exp_res": None,
                "exp_policy_kw": None,
                "exp_override": None,
            }
        )

    cases.extend(
        [
            {
                "bucket": "Context & Override",
                "text": "For the past 15 days residents of Kalyan Maharashtra have been facing irregular water supply. Municipal authorities are not responding.",
                "exp_dept": "Ministry of Jal Shakti",
                "exp_urg": None,
                "exp_res": None,
                "exp_policy_kw": "AMRUT 2.0",
                "exp_override": None,
            },
            {
                "bucket": "Context & Override",
                "text": "Our village has had no piped drinking water for 2 months despite Jal Jeevan Mission promise by gram panchayat.",
                "exp_dept": "Ministry of Jal Shakti",
                "exp_urg": "High",
                "exp_res": None,
                "exp_policy_kw": None,
                "exp_override": True,
            },
            {
                "bucket": "Context & Override",
                "text": "There is a gas leak and explosion near our school and two children died after collapse.",
                "exp_dept": "Ministry of Petroleum and Natural Gas",
                "exp_urg": "Critical",
                "exp_res": None,
                "exp_policy_kw": None,
                "exp_override": True,
            },
        ]
    )

    assert len(cases) == 500, f"Expected 500 cases, got {len(cases)}"
    return cases


def main() -> int:
    cases = build_500_cases()
    session = requests.Session()

    health = session.get(f"{BASE_URL}/health", timeout=15)
    health.raise_for_status()

    login_res = session.post(
        f"{BASE_URL}/auth/login",
        json={"mode": "new", "name": "Bench500", "city": "Delhi"},
        timeout=15,
    )
    login_res.raise_for_status()
    user_code = login_res.json()["user"]["user_code"]

    records: list[dict] = []
    crashes = 0
    latencies_ms: list[float] = []

    try:
        for idx, case in enumerate(cases, 1):
            t0 = time.perf_counter()
            try:
                res = session.post(
                    f"{BASE_URL}/analyze",
                    json={"complaint_text": case["text"], "user_code": user_code},
                    timeout=30,
                )
                elapsed = (time.perf_counter() - t0) * 1000.0
                latencies_ms.append(elapsed)
                if res.status_code != 200:
                    crashes += 1
                    records.append({**case, "status": res.status_code, "pred_dept": "ERR", "pred_urg": "ERR", "pred_res": "ERR", "urg_override": False, "policy_ok": False})
                    continue

                d = res.json()
                policy_ok = (
                    case["exp_policy_kw"] in d["policy_summary"]
                    if case["exp_policy_kw"]
                    else True
                )
                records.append(
                    {
                        **case,
                        "status": 200,
                        "pred_dept": d["department"],
                        "dept_conf": d["department_confidence"],
                        "pred_urg": d["urgency_level"],
                        "urg_score": d["urgency_score"],
                        "urg_override": d["urgency_override"],
                        "pred_res": d["resolution_prediction"],
                        "policy_ok": policy_ok,
                    }
                )
            except Exception as exc:
                crashes += 1
                records.append({**case, "status": f"EXC:{exc}", "pred_dept": "ERR", "pred_urg": "ERR", "pred_res": "ERR", "urg_override": False, "policy_ok": False})

            if idx % 100 == 0:
                print(f"Progress: {idx}/500 completed (crashes={crashes})", flush=True)
    finally:
        with sqlite3.connect(DB_PATH) as conn:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            conn.execute("DELETE FROM users WHERE user_code = ?", (user_code,))
            conn.commit()
            _sync_csv_exports(conn)

    # Metrics calculation
    ok_rows = [r for r in records if r["status"] == 200]
    dept_y_true = [r["exp_dept"] for r in ok_rows]
    dept_y_pred = [r["pred_dept"] for r in ok_rows]
    dept_acc_all = accuracy_score(dept_y_true, dept_y_pred)
    dept_f1_all = f1_score(dept_y_true, dept_y_pred, average="weighted", zero_division=0)

    def bucket_stats(name: str):
        sub = [r for r in ok_rows if r["bucket"] == name]
        hits = sum(1 for r in sub if r["pred_dept"] == r["exp_dept"])
        return hits, len(sub), (hits / len(sub) * 100.0 if sub else 0.0)

    grv_h, grv_n, grv_pct = bucket_stats("Held-Out Original (GRV)")
    syn_h, syn_n, syn_pct = bucket_stats("Held-Out Synthetic (SYN)")
    ood_h, ood_n, ood_pct = bucket_stats("97-Dept OOD Probe")
    ctx_h, ctx_n, ctx_pct = bucket_stats("Context & Override")

    urg_rows = [r for r in ok_rows if r["exp_urg"] is not None]
    urg_hits = sum(1 for r in urg_rows if r["pred_urg"] == r["exp_urg"])
    urg_acc = urg_hits / len(urg_rows) if urg_rows else 0.0

    res_rows = [r for r in ok_rows if r["exp_res"] is not None]
    res_hits = sum(1 for r in res_rows if r["pred_res"] == r["exp_res"])
    res_acc = res_hits / len(res_rows) if res_rows else 0.0

    override_rows = [r for r in ok_rows if r["exp_override"] is not None]
    override_hits = sum(
        1
        for r in override_rows
        if r["urg_override"] == r["exp_override"] and r["pred_urg"] == r["exp_urg"]
    )
    policy_rows = [r for r in ok_rows if r["exp_policy_kw"] is not None]
    policy_hits = sum(1 for r in policy_rows if r["policy_ok"])

    avg_ms = sum(latencies_ms) / len(latencies_ms) if latencies_ms else 0.0
    p95_ms = float(np.percentile(latencies_ms, 95)) if latencies_ms else 0.0

    lines = [
        "=" * 84,
        "CIVIC VOICE — 500-STATEMENT LIVE END-TO-END BENCHMARK",
        "=" * 84,
        f"Total Statements Tested:         {len(records)} / 500",
        f"HTTP 200 Successes / Crashes:    {len(ok_rows)} OK | {crashes} crashes",
        f"Overall Department Accuracy:     {sum(a == b for a, b in zip(dept_y_true, dept_y_pred))}/500 ({dept_acc_all * 100:.2f}%) | Weighted F1: {dept_f1_all:.4f}",
        f"  - Held-Out Original (GRV):     {grv_h}/{grv_n} ({grv_pct:.2f}%)",
        f"  - Held-Out Unique Syn (SYN):   {syn_h}/{syn_n} ({syn_pct:.2f}%)",
        f"  - 97-Dept Hand-Crafted OOD:    {ood_h}/{ood_n} ({ood_pct:.2f}%)",
        f"  - Context & Override Dept:     {ctx_h}/{ctx_n} ({ctx_pct:.2f}%)",
        f"Urgency Match (labeled n={len(urg_rows)}): {urg_hits}/{len(urg_rows)} ({urg_acc * 100:.2f}%)",
        f"Resolution Match (n={len(res_rows)}):     {res_hits}/{len(res_rows)} ({res_acc * 100:.2f}%)",
        f"Emergency Override Exact Match:  {override_hits}/{len(override_rows)}",
        f"Urban AMRUT 2.0 Context Match:   {policy_hits}/{len(policy_rows)}",
        f"Latency per /analyze request:    avg={avg_ms:.1f} ms | p95={p95_ms:.1f} ms",
        "=" * 84,
        "",
        "SAMPLE EXPECTED VS PREDICTED (First 20 + First 15 Misses):",
    ]

    for i, r in enumerate(ok_rows[:20], 1):
        tag = "PASS" if r["pred_dept"] == r["exp_dept"] else "MISS"
        lines.append(
            f"[{i:03d}][{tag}][{r['bucket']}] Exp: {r['exp_dept']} | Got: {r['pred_dept']} ({r['dept_conf']:.2f}) | Urg Exp/Got: {r['exp_urg']}/{r['pred_urg']}"
        )

    misses = [r for r in ok_rows if r["pred_dept"] != r["exp_dept"]][:15]
    lines.append("\nSAMPLE DEPARTMENT MISSES (up to 15):")
    for r in misses:
        lines.append(
            f"[MISS][{r['bucket']}] Exp: {r['exp_dept']} | Got: {r['pred_dept']} ({r['dept_conf']:.2f}) | Text: {r['text'][:75]}"
        )

    report = "\n".join(lines)
    RESULTS_PATH.write_text(report + "\n", encoding="utf-8")
    print("\n" + report)
    return 0 if crashes == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
