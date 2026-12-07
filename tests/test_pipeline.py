import io
import sqlite3
import sys
from pathlib import Path

import joblib
import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from api.database import DB_PATH, _sync_csv_exports  # noqa: E402

BASE_URL = "http://127.0.0.1:8000"
RESULTS_PATH = ROOT_DIR / "tests" / "test_results.txt"

# Category 1: One realistic complaint for each of all 97 trained departments
CATEGORY_1_COMPLAINTS = {
    "Cabinet Secretariat": "I want to escalate a complaint that has been ignored by 3 different ministries.",
    "Department of Administrative Reforms and Public Grievances": "My CPGRAMS grievance has been pending for months with no reply from the public grievance officer.",
    "Department of Agriculture Research and Education": "The Krishi Vigyan Kendra in our district is not functional and soil testing lab reports are delayed.",
    "Department of Animal Husbandry and Dairying": "Cattle vaccination has not been done in our village and foot and mouth disease is spreading.",
    "Department of Atomic Energy": "Radioactive material is being transported unsafely near our residential area.",
    "Department of Biotechnology": "My DBT research grant and fellowship for researchers have been delayed for months.",
    "Department of Border Management": "Border fencing compensation affecting farmers in our border village has not been paid.",
    "Department of Chemicals and Petrochemicals": "A nearby chemical factory is releasing hazardous untreated waste and violating safety rules.",
    "Department of Consumer Affairs": "An e-commerce company has not refunded money for a returned defective product for 45 days.",
    "Department of Defence Finance": "My military service pay arrears and CDA pension calculation discrepancy have not been resolved.",
    "Department of Defence Production": "Ordnance factory contractor payment has been delayed beyond the approved billing schedule.",
    "Department of Defence Research and Development": "My DRDO contractor payment and defence research grant have been pending for months.",
    "Department of Drinking Water and Sanitation": "Swachh Bharat rural toilet construction funds were collected but the toilet has not been built.",
    "Department of Economic Affairs": "Sovereign gold bond interest payment has not been credited to my bank account.",
    "Department of Ex Servicemen Welfare": "My ECHS medical card has not been issued to me as a retired veteran.",
    "Department of Expenditure": "Central contractor payments and 7th Pay Commission arrears have not been released for months.",
    "Department of Fertilizers": "Urea fertilizer is unavailable at cooperative centres and dealers are selling in black market.",
    "Department of Financial Services (Insurance)": "The Jan Dhan account I opened is blocked and the bank is not helping.",
    "Department of Fisheries": "My fishermen boat subsidy application has been pending with the fisheries office for 6 months.",
    "Department of Food and Public Distribution": "One Nation One Ration Card portability failed at the fair price shop and ration was denied.",
    "Department of Health Research": "An ICMR medical research grant and AIIMS fellowship stipend have been delayed for months.",
    "Department of Higher Education": "My university degree certificate has not been issued even 8 months after graduation.",
    "Department of Internal Security": "CAPF CRPF personnel welfare and security clearance application have been pending for months.",
    "Department of Investment and Public Asset Management": "PSU disinvestment transition grievance affecting public sector employees has not been addressed.",
    "Department of Justice": "Fast track court setup and victim compensation payment in our district are delayed for months.",
    "Department of Land Resources": "Bhulekh land record digitization portal is showing wrong area details for our plot.",
    "Department of Legal Affairs": "Lok Adalat case settlement and legal document attestation have been delayed for weeks.",
    "Department of Military Affairs": "Army canteen CSD smart card and cantonment civic maintenance complaint are unresolved.",
    "Department of Official Language": "Government application forms are not available in Hindi at our local central office.",
    "Department of Pension and Pensioners Welfare": "Family pension and gratuity payment after retirement have not been released for 4 months.",
    "Department of Personnel and Training": "Departmental promotion committee review and central government transfer grievance are pending.",
    "Department of Pharmaceuticals": "Private pharmacy is selling essential medicines above MRP and Jan Aushadhi store lacks stock.",
    "Department of Posts": "My money order sent 2 months ago has not been delivered to my elderly mother.",
    "Department of Public Enterprises": "Central PSU wage revision has not been implemented for undertaking employees.",
    "Department of Revenue": "My income tax refund has been wrongly adjusted against a demand I already paid.",
    "Department of Rural Development": "PMAY Gramin house sanctioned under rural scheme has not been constructed yet.",
    "Department of School Education and Literacy": "Government school building is unsafe for children and free textbooks have not been distributed.",
    "Department of Science and Technology": "My SERB research grant and DST INSPIRE scholarship have been delayed for months.",
    "Department of Scientific and Industrial Research": "CSIR patent filing and industrial research grant release have been stuck for months.",
    "Department of Space": "I want to report unauthorized use of satellite imagery by a private company.",
    "Department of States": "Union territory administrative grievance regarding state scheme benefits has not been answered.",
    "Department of Telecommunications": "My mobile number was ported 60 days ago but service has still not started.",
    "Legislative Department": "Central act gazette notification publication is delayed and unavailable on the portal.",
    "Ministry of AYUSH": "The Ayushman Bharat AYUSH health center in our block has no doctor for 6 months.",
    "Ministry of Agriculture and Farmers Welfare": "My crop insurance claim under PMFBY has not been settled for 8 months.",
    "Ministry of Civil Aviation": "The airline denied me boarding despite a valid ticket and refused to refund.",
    "Ministry of Coal": "Illegal coal mining is happening near our village destroying farmland.",
    "Ministry of Commerce and Industry": "My export incentive claim under MEIS scheme has not been processed in 1 year.",
    "Ministry of Communications": "My Speed Post parcel was lost by the post office 60 days ago, no compensation given.",
    "Ministry of Consumer Affairs, Food and Public Distribution": "The ration shop dealer is selling our quota on the black market.",
    "Ministry of Cooperation": "Our cooperative society loan application under government scheme is pending 1 year.",
    "Ministry of Culture": "A protected heritage monument in our area is being encroached upon.",
    "Ministry of Defence": "Ex-serviceman disability pension has not been enhanced and defence land encroachment continues.",
    "Ministry of Development of North Eastern Region": "Infrastructure funds sanctioned for our village in Assam have not been utilized.",
    "Ministry of Earth Sciences": "Our coastal village was not warned before the recent cyclone despite weather department.",
    "Ministry of Education": "The scholarship amount under NSP has not been credited to my account this year.",
    "Ministry of Electronics and Information Technology": "The government portal keeps throwing errors and I cannot file my complaint online.",
    "Ministry of Environment Forest and Climate Change": "A factory near our village is dumping chemical waste into the river openly.",
    "Ministry of External Affairs": "My OCI card application submitted 6 months ago has received no response.",
    "Ministry of Finance": "My income tax refund for last year has still not been processed.",
    "Ministry of Fisheries Animal Husbandry and Dairying": "The government promised cold storage for fishermen but construction has not started.",
    "Ministry of Food Processing Industries": "My food processing unit license application has been pending for 6 months.",
    "Ministry of Health and Family Welfare": "The government hospital is not providing free medicines under Janaushadhi scheme.",
    "Ministry of Heavy Industries": "The EV subsidy under FAME scheme for my electric vehicle has not been credited.",
    "Ministry of Home Affairs": "My passport application is pending for 4 months with no update.",
    "Ministry of Housing and Urban Affairs": "I applied for PMAY urban housing scheme 2 years ago and have heard nothing.",
    "Ministry of Information and Broadcasting": "A local cable operator is charging more than the government fixed price.",
    "Ministry of Jal Shakti": "Our village has no piped drinking water despite government scheme announcement 2 years ago.",
    "Ministry of Labour and Employment": "My EPFO provident fund withdrawal claim is stuck for 90 days.",
    "Ministry of Law and Justice": "My legal aid application under NALSA has been ignored for 3 months.",
    "Ministry of Micro Small and Medium Enterprises": "My MSME Udyam registration is stuck on the portal for 45 days.",
    "Ministry of Mines": "Sand mining is happening illegally on the riverbed near our town.",
    "Ministry of Minority Affairs": "The scholarship for minority students has not been disbursed this academic year.",
    "Ministry of New and Renewable Energy": "I applied for rooftop solar subsidy 1 year ago and have received no response.",
    "Ministry of Panchayati Raj": "Our gram panchayat has not held a gram sabha meeting in over a year.",
    "Ministry of Parliamentary Affairs": "I want to submit a petition regarding local infrastructure but do not know the process.",
    "Ministry of Personnel, Public Grievances and Pensions": "My pension revision after the 7th Pay Commission has not been implemented.",
    "Ministry of Petroleum and Natural Gas": "My LPG connection transfer has been pending for 3 months.",
    "Ministry of Ports Shipping and Waterways": "My cargo has been stuck at the port for 30 days due to clearance delays.",
    "Ministry of Power": "Our village has had no electricity for 20 days after the storm, no one is responding.",
    "Ministry of Railways": "The train I booked was cancelled and I have not received my refund in 45 days.",
    "Ministry of Road Transport and Highways": "The national highway near our town has massive potholes causing daily accidents.",
    "Ministry of Rural Development": "MGNREGA wages for work done 6 months ago have still not been paid.",
    "Ministry of Science and Technology": "My startup selected under DST grant scheme has not received funding in 8 months.",
    "Ministry of Skill Development and Entrepreneurship": "I completed a government skill training course 6 months ago but received no certificate.",
    "Ministry of Social Justice and Empowerment": "My disability certificate application has been pending for 1 year.",
    "Ministry of Statistics and Programme Implementation": "Government welfare scheme data for our village is incorrect in official records.",
    "Ministry of Steel": "Our area has not received steel quota allocated under government infrastructure scheme.",
    "Ministry of Textiles": "The handloom subsidy promised to our weavers cooperative has not been released.",
    "Ministry of Tourism": "The tourist circuit developed under Swadesh Darshan scheme is completely broken down.",
    "Ministry of Tribal Affairs": "Our tribal community land rights under Forest Rights Act have not been recognized.",
    "Ministry of Women and Child Development": "The anganwadi center in our village has been closed for 4 months.",
    "Ministry of Youth Affairs and Sports": "The Khelo India sports equipment promised to our district has not arrived in 1 year.",
    "NITI Aayog": "The Aspirational District programme data for our district is completely outdated.",
    "National Security Council Secretariat": "Critical infrastructure cyber security alert has not received security response.",
    "Prime Minister's Office": "I am writing to bring to attention a serious governance failure in our district.",
    "Staff Selection Commission": "SSC CGL result declaration and document verification posting order are delayed.",
}

CATEGORY_2_URGENCY = [
    ("Critical", "A person died in a road accident due to a pothole on the national highway yesterday. Family has no support."),
    ("Critical", "My child is seriously ill and the government hospital is refusing emergency treatment without money."),
    ("Critical", "There is a gas leak from the pipeline near our school. Children are in danger right now."),
    ("High", "My pension has not come for 4 months. I am 72 years old with no other income and cannot afford medicines."),
    ("High", "The road has been dug up for work and left open for 60 days. Three accidents have happened."),
    ("High", "Our entire colony has had no water supply for 3 weeks."),
    ("Medium", "I applied for a caste certificate 3 months ago and have not heard back."),
    ("Medium", "The railway station dustbins have not been cleaned for 2 weeks."),
    ("Medium", "My scholarship application status has not been updated in 45 days."),
    ("Low", "I want to know the procedure for applying for a new ration card."),
    ("Low", "Please share information about the Skill India programme."),
    ("Low", "I would like to give a suggestion to improve the CPGRAMS portal."),
]

CATEGORY_3_HINGLISH = [
    "Mera pension 3 mahine se nahi aaya. Main retired government employee hoon.",
    "Bijli 15 din se nahi hai hamare gaon mein, koi sun nahi raha.",
    "Ration shop wala hamara quota black mein bech raha hai.",
    "Mere EPFO ka paisa 90 din se pending hai, koi reply nahi.",
    "Road pe bahut bada gaddha hai, 2 accident ho chuke hain already.",
    "Meri beti ka scholarship amount abhi tak nahi aaya NSP se.",
    "Sarkar ne solar subsidy dene ka promise kiya tha, 1 saal ho gaya kuch nahi.",
    "Hospital mein doctor hi nahi hai, free medicine bhi nahi milti.",
]

CATEGORY_4_SHORT = [
    "pension not received",
    "road bad condition",
    "no water",
    "help needed",
    "electricity gone",
    "train cancelled refund",
    "hospital no doctor",
    "ration not given",
    "scholarship pending",
    "passport delayed",
]

LONG_RAILWAY_COMPLAINT = " ".join([
    "Respected railway authorities, I am writing to report chronic operational failures on long-distance express trains operating between Lucknow, Kanpur, Varanasi, and New Delhi over the past 6 months.",
    "First, our reserved train was delayed by more than 9 hours without any prior SMS alert or accurate station display update, forcing elderly passengers and families with infants to wait overnight on uncovered platforms.",
    "Second, when the return train was cancelled due to track maintenance, my IRCTC e-ticket refund claim submitted under TDR rules remained unprocessed for 45 days with no email response.",
    "Third, inside sleeper coaches S3 and S4, unauthorized passengers overcrowded the aisles, toilets lacked water supply throughout the journey, broken charging sockets exposed loose electrical wires, and RailMadad helpline 139 complaints were closed without anyone visiting the compartment.",
    "Fourth, retiring room cancellation charges at the junction station were wrongly deducted even though the train delay exceeded the threshold specified in the passenger charter.",
    "Fifth, retired railway staff members in our colony are still waiting for revised pension settlement and family pension arrears despite repeated written petitions to the divisional office.",
] * 4)

CATEGORY_5_EDGE = [
    ("Empty string", ""),
    ("Spaces only", "   "),
    ("Only numbers", "123456789"),
    ("Special chars", "!@#$%^&*()"),
    ("Random gibberish", "asjdhaksjdh gibberish xyz zzz"),
    ("Repeated char", "aaaaaaaaaaaaaaaaaaaaaaaaaaaa"),
    ("Single char", "a"),
    ("500-word complaint", LONG_RAILWAY_COMPLAINT),
    ("SQL injection", "'; DROP TABLE complaints; --"),
    ("HTML XSS tag", "<script>alert('xss')</script> my pension is not coming"),
]

CATEGORY_6_FOREIGN = [
    ("Spanish", "Mi pensión no ha llegado en 3 meses."),
    ("French", "Ma pension n'est pas arrivée depuis 3 mois."),
    ("German", "Meine Rente ist seit 3 Monaten nicht angekommen."),
    ("Chinese", "我的养老金三个月没有到账。"),
    ("Arabic", "لم تصل معاشي منذ 3 أشهر"),
]

CATEGORY_7_AMBIGUOUS = [
    "I need money from the government.",
    "The officer is corrupt and not doing his job.",
    "My application is pending.",
    "Nobody is helping me.",
    "Government scheme not working in my area.",
    "I want justice.",
    "Please help me.",
]


def call_analyze(session: requests.Session, text: str, user_code: str) -> dict:
    """Call POST /analyze and return structured test outcome without raising."""
    try:
        resp = session.post(
            f"{BASE_URL}/analyze",
            json={"complaint_text": text, "user_code": user_code},
            timeout=30,
        )
        if resp.status_code == 200:
            data = resp.json()
            return {
                "status": 200,
                "crashed": False,
                "valid_prediction": True,
                "department": data["department"],
                "confidence": data["department_confidence"],
                "urgency": data["urgency_level"],
                "resolution": data["resolution_prediction"],
                "detail": "",
            }
        if resp.status_code == 400:
            detail = ""
            try:
                detail = resp.json().get("detail", "")
            except Exception:
                detail = resp.text
            return {
                "status": 400,
                "crashed": False,
                "valid_prediction": False,
                "department": "N/A (400 validation)",
                "confidence": 0.0,
                "urgency": "N/A",
                "resolution": "N/A",
                "detail": detail,
            }
        return {
            "status": resp.status_code,
            "crashed": resp.status_code >= 500,
            "valid_prediction": False,
            "department": f"HTTP_{resp.status_code}",
            "confidence": 0.0,
            "urgency": "N/A",
            "resolution": "N/A",
            "detail": resp.text[:200],
        }
    except Exception as exc:
        return {
            "status": -1,
            "crashed": True,
            "valid_prediction": False,
            "department": "EXCEPTION",
            "confidence": 0.0,
            "urgency": "N/A",
            "resolution": "N/A",
            "detail": str(exc),
        }


def run_pipeline_tests() -> None:
    clf = joblib.load(ROOT_DIR / "models" / "department_classifier.pkl")
    trained_classes = {str(c) for c in clf.classes_}
    assert len(CATEGORY_1_COMPLAINTS) == 97, f"Expected 97 entries, got {len(CATEGORY_1_COMPLAINTS)}"
    assert set(CATEGORY_1_COMPLAINTS.keys()) == trained_classes, (
        f"Missing={trained_classes - set(CATEGORY_1_COMPLAINTS.keys())}, "
        f"Extra={set(CATEGORY_1_COMPLAINTS.keys()) - trained_classes}"
    )

    session = requests.Session()
    auth_resp = session.post(
        f"{BASE_URL}/auth/login",
        json={"mode": "new", "name": "TestPipeline", "city": "Delhi"},
        timeout=15,
    )
    auth_resp.raise_for_status()
    test_user_code = auth_resp.json()["user"]["user_code"]

    buf = io.StringIO()

    def log(line: str = "") -> None:
        print(line)
        buf.write(line + "\n")

    total_tested = 0
    total_crashes = 0

    try:
        log("=" * 80)
        log("CIVIC VOICE — COMPREHENSIVE END-TO-END PIPELINE TEST")
        log(f"Target API: {BASE_URL} | Authenticated Test Code: {test_user_code}")
        log("=" * 80)

        # CATEGORY 1
        log("\n" + "-" * 80)
        log("CATEGORY 1 — Department Coverage (97 Departments)")
        log("-" * 80)
        cat1_correct = 0
        for expected_dept in sorted(CATEGORY_1_COMPLAINTS.keys()):
            text = CATEGORY_1_COMPLAINTS[expected_dept]
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            matched = res["department"] == expected_dept
            if matched:
                cat1_correct += 1
            mark = "PASS" if matched else "MISS"
            log(
                f"[{mark}] Expected: {expected_dept} | Predicted: {res['department']} "
                f"({res['confidence']:.2f}) | Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']}"
            )

        # CATEGORY 2
        log("\n" + "-" * 80)
        log("CATEGORY 2 — Urgency Level Coverage (12 Cases)")
        log("-" * 80)
        urgency_hits = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        cat2_exact = 0
        for expected_urg, text in CATEGORY_2_URGENCY:
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            if res["urgency"] in urgency_hits:
                urgency_hits[res["urgency"]] += 1
            if res["urgency"] == expected_urg:
                cat2_exact += 1
            log(
                f"[Exp: {expected_urg:<8} | Pred: {res['urgency']:<8}] "
                f"Dept: {res['department']} | Res: {res['resolution']} | Crash: {res['crashed']} | {text[:60]}..."
            )

        # CATEGORY 3
        log("\n" + "-" * 80)
        log("CATEGORY 3 — Hinglish / Code-Mixed Complaints (8 Cases)")
        log("-" * 80)
        cat3_valid = 0
        for idx, text in enumerate(CATEGORY_3_HINGLISH, 1):
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            if res["valid_prediction"]:
                cat3_valid += 1
            log(
                f"[{idx}] Dept: {res['department']} ({res['confidence']:.2f}) | "
                f"Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']} | {text}"
            )

        # CATEGORY 4
        log("\n" + "-" * 80)
        log("CATEGORY 4 — Incomplete / Short Sentences (10 Cases)")
        log("-" * 80)
        cat4_handled = 0
        for idx, text in enumerate(CATEGORY_4_SHORT, 1):
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            else:
                cat4_handled += 1
            log(
                f"[{idx}] HTTP {res['status']} | Dept: {res['department']} | "
                f"Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']} | '{text}'"
            )

        # CATEGORY 5
        log("\n" + "-" * 80)
        log("CATEGORY 5 — Edge Cases (10 Cases)")
        log("-" * 80)
        cat5_survived = 0
        for label, text in CATEGORY_5_EDGE:
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            else:
                cat5_survived += 1
            preview = f"len={len(text)} words={len(text.split())}" if len(text) > 80 else repr(text)
            log(
                f"[{label}] HTTP {res['status']} | Dept: {res['department']} | "
                f"Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']} | Input: {preview}"
            )

        # Verify SQLite complaints table survived SQL injection check
        with sqlite3.connect(DB_PATH) as conn:
            cnt = conn.execute("SELECT COUNT(*) FROM complaints").fetchone()[0]
            log(f"[SQLite Integrity Check] complaints table intact (rows={cnt})")

        # CATEGORY 6
        log("\n" + "-" * 80)
        log("CATEGORY 6 — Foreign Language (5 Cases)")
        log("-" * 80)
        cat6_survived = 0
        for lang, text in CATEGORY_6_FOREIGN:
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            else:
                cat6_survived += 1
            log(
                f"[{lang} - foreign language] HTTP {res['status']} | Dept: {res['department']} | "
                f"Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']}"
            )

        # CATEGORY 7
        log("\n" + "-" * 80)
        log("CATEGORY 7 — Ambiguous Complaints (7 Cases)")
        log("-" * 80)
        cat7_valid = 0
        for idx, text in enumerate(CATEGORY_7_AMBIGUOUS, 1):
            res = call_analyze(session, text, test_user_code)
            total_tested += 1
            if res["crashed"]:
                total_crashes += 1
            if not res["crashed"]:
                cat7_valid += 1
            log(
                f"[{idx}] HTTP {res['status']} | Dept: {res['department']} ({res['confidence']:.2f}) | "
                f"Urg: {res['urgency']} | Res: {res['resolution']} | Crash: {res['crashed']} | '{text}'"
            )

        # FINAL SUMMARY TABLE
        cat1_pct = (cat1_correct / 97.0) * 100.0
        log("\n" + "=" * 80)
        log("FINAL SUMMARY TABLE")
        log("=" * 80)
        log(f"Total complaints tested: {total_tested}")
        log(f"API crash count: {total_crashes} (must be zero)")
        log(f"Category 1 — Department accuracy: {cat1_correct}/97 correct ({cat1_pct:.2f}%)")
        log(
            f"Category 2 — Urgency levels hit: Critical {urgency_hits['Critical']}, "
            f"High {urgency_hits['High']}, Medium {urgency_hits['Medium']}, Low {urgency_hits['Low']} "
            f"(exact label match: {cat2_exact}/12)"
        )
        log(f"Category 3 — Hinglish handled: {cat3_valid}/8 returned valid response")
        log(f"Category 4 — Short inputs handled: {cat4_handled}/10 returned valid/clean response")
        log(f"Category 5 — Edge cases survived: {cat5_survived}/10 (no crashes)")
        log(f"Category 6 — Foreign language survived: {cat6_survived}/5 (no crashes)")
        log(f"Category 7 — Ambiguous handled: {cat7_valid}/7 returned valid response")
        log("=" * 80)

    finally:
        # Remove temporary test user & its test complaints from SQLite and CSVs
        with sqlite3.connect(DB_PATH) as conn:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            conn.execute("DELETE FROM users WHERE user_code = ?", (test_user_code,))
            conn.commit()
            _sync_csv_exports(conn)

    RESULTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    RESULTS_PATH.write_text(buf.getvalue(), encoding="utf-8")
    print(f"\nSaved full results to {RESULTS_PATH}")


if __name__ == "__main__":
    run_pipeline_tests()
