import os
import re

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

URBAN_INDICATORS = {
    "city", "municipal", "corporation", "nagar", "ward", "metro",
    "urban", "town", "colony", "apartment", "society", "building",
    "flat", "sector", "phase", "layout", "nagar nigam", "nagar palika",
    "bmc", "bbmp", "mcgm", "kdmc", "pcmc", "nmmc", "ghmc",
}

RURAL_INDICATORS = {
    "village", "gaon", "gram", "panchayat", "taluka", "block",
    "tehsil", "mandal", "rural", "farm", "khet", "kheti",
}

URBAN_POLICY_VARIANTS = {
    "Ministry of Jal Shakti": {
        "urban": (
            "The Ministry of Jal Shakti oversees urban water supply "
            "through the AMRUT 2.0 mission, which targets all cities "
            "and towns with piped water coverage. Municipal bodies are "
            "responsible for last-mile water distribution within city "
            "limits. Citizens can escalate unresolved water supply "
            "complaints to the State Urban Development Department. "
            "Expected resolution for municipal water complaints: 15-30 days."
        ),
        "rural": (
            "The Ministry of Jal Shakti implements the Jal Jeevan Mission "
            "to provide tap water connections to every rural household by 2024. "
            "Gram Panchayats are responsible for local water supply maintenance. "
            "Citizens can approach the District Water and Sanitation Mission "
            "for unresolved complaints. Expected resolution: 30-60 days."
        ),
    },
    "Ministry of Housing and Urban Affairs": {
        "urban": (
            "The Ministry of Housing and Urban Affairs implements AMRUT 2.0 "
            "and Smart Cities Mission for urban infrastructure. Municipal "
            "corporations handle local civic complaints within their jurisdiction. "
            "Citizens should first file with the municipal body before "
            "escalating to the ministry. Expected resolution: 15-30 days."
        ),
        "rural": None,  # falls back to general POLICY_DATA
    },
    "Ministry of Rural Development": {
        "rural": (
            "The Ministry of Rural Development implements PMGSY for rural roads, "
            "MGNREGA for rural employment, and PMAY-G for rural housing. "
            "Gram Panchayats and Block Development Officers handle ground-level "
            "implementation. Citizens should approach the BDO for local issues. "
            "Expected resolution: 30-45 days."
        ),
        "urban": None,  # falls back to general POLICY_DATA
    },
}


def detect_context(complaint_text: str) -> str:
    """Detect whether complaint text indicates an urban, rural, or general context."""
    text_lower = str(complaint_text).lower()
    if any(re.search(rf"\b{re.escape(word)}\b", text_lower) for word in URBAN_INDICATORS):
        return "urban"
    if any(re.search(rf"\b{re.escape(word)}\b", text_lower) for word in RURAL_INDICATORS):
        return "rural"
    return "general"


# PART 1 — Policy data
POLICY_DATA = {
    "Ministry of Labour and Employment": """
        The Ministry of Labour and Employment is responsible for protection and safeguarding the interests of workers.
        All employment grievances must be resolved within 30 days under the Citizens Charter.
        EPF and ESI complaints are handled by EPFO and ESIC respectively under this ministry.
        Workers can file complaints regarding wages, working conditions, and employment benefits.
        The ministry operates through regional labour offices across all states and union territories.
        Grievances related to PF withdrawal must be resolved within 20 working days.
        The ministry ensures implementation of all labour laws including Minimum Wages Act and Payment of Wages Act.
    """,
    "Ministry of Housing and Urban Affairs": """
        The Ministry of Housing and Urban Affairs oversees urban development and housing schemes across India.
        Complaints related to sanitation, garbage collection, and municipal services fall under this ministry.
        The Swachh Bharat Mission is implemented through this ministry for cleanliness drives.
        Municipal certificate complaints must be resolved within 15 working days.
        The ministry coordinates with urban local bodies for infrastructure development.
        Housing complaints under PMAY scheme must be addressed within 30 days.
        Sanitation and waste management grievances are routed to respective municipal corporations.
    """,
    "Ministry of Rural Development": """
        The Ministry of Rural Development handles land records, rural infrastructure and rural welfare schemes.
        Land record disputes must be referred to the district revenue officer within 7 working days.
        The ministry implements MGNREGA, PMGSY and other rural development programs.
        Complaints regarding patta land and revenue records are handled by state revenue departments under this ministry.
        Rural road complaints are addressed under the Pradhan Mantri Gram Sadak Yojana.
        All grievances must be acknowledged within 3 working days and resolved within 30 days.
        The ministry operates through district rural development agencies across all states.
    """,
    "Ministry of Personnel, Public Grievances and Pensions": """
        The Ministry of Personnel handles corruption complaints, service matters and public grievances.
        Corruption complaints can be filed with the Central Vigilance Commission under this ministry.
        All public grievances filed on CPGRAMS must be resolved within 30 days.
        Bribery complaints against government employees are investigated by the CVC.
        The ministry ensures accountability and transparency in government functioning.
        Whistleblower complaints are protected under the Whistle Blowers Protection Act.
        Service matter grievances of central government employees are handled through this ministry.
    """,
    "Ministry of Education": """
        The Ministry of Education is responsible for school and higher education policy in India.
        Scholarship grievances must be resolved within 30 days of filing.
        Complaints regarding government schools including teacher absence and infrastructure fall under state education departments coordinated by this ministry.
        The Right to Education Act guarantees free and compulsory education for children aged 6 to 14.
        Mid-day meal complaints must be addressed within 15 working days.
        The ministry operates through CBSE, NVS and KVS for central schools.
        Educational certificate complaints are handled by respective boards within 30 days.
    """,
    "Ministry of Home Affairs": """
        The Ministry of Home Affairs is responsible for internal security, police and law and order.
        Police complaints can be filed with the State Police Complaints Authority.
        All FIR registration complaints must be addressed within 24 hours.
        The ministry coordinates between central and state law enforcement agencies.
        Complaints of police misconduct are investigated by the internal affairs department.
        Eve teasing and women safety complaints are given highest priority under Mission Shakti.
        The ministry oversees implementation of all central laws related to public order and safety.
    """,
    "Ministry of Finance": """
        The Ministry of Finance oversees banking, insurance and financial services in India.
        Banking complaints can be filed with the Banking Ombudsman under RBI.
        KYC related complaints must be resolved by banks within 30 days.
        Insurance grievances are handled by the Insurance Ombudsman under IRDAI.
        Income tax grievances are addressed through the Aayakar Sampark Kendra.
        The ministry ensures financial inclusion through schemes like Jan Dhan Yojana.
        All banking complaints must be acknowledged within 3 working days and resolved within 30 days.
    """,
    "Ministry of Health and Family Welfare": """
        The Ministry of Health and Family Welfare oversees public healthcare across India.
        Complaints regarding government hospitals must be addressed within 15 working days.
        The ministry implements Ayushman Bharat for health insurance coverage.
        Drug quality complaints are handled by the Central Drugs Standard Control Organisation.
        Medical negligence complaints are investigated by the State Medical Council.
        The ministry operates through AIIMS and central government hospitals directly.
        Healthcare grievances under CGHS must be resolved within 7 working days.
    """,
    "Ministry of Jal Shakti": """
        The Ministry of Jal Shakti is responsible for water supply and sanitation across India.
        Water supply complaints must be resolved within 7 working days under the Citizens Charter.
        The ministry implements the Jal Jeevan Mission for tap water connection to every household.
        Illegal water connections must be investigated and reported within 15 days.
        Water quality complaints are referred to the Central Pollution Control Board.
        The ministry coordinates with state water boards for urban and rural water supply.
        Pipeline repair complaints must be attended to within 48 hours in urban areas.
    """,
    "Ministry of Consumer Affairs, Food and Public Distribution": """
        The Ministry of Consumer Affairs handles ration, food distribution and consumer protection.
        Ration card complaints must be resolved within 30 days by the state food department.
        The National Consumer Helpline 1800-11-4000 handles consumer grievances.
        PDS distribution complaints are addressed through district supply officers.
        The ministry ensures implementation of the National Food Security Act.
        Consumer forum complaints must be acknowledged within 21 days.
        Ration shop timing and availability complaints are handled by state civil supplies departments.
    """,
    "Ministry of Power": """
        The Ministry of Power oversees electricity supply and distribution across India.
        Electricity complaints must be resolved within 48 hours for urban areas under the Citizens Charter.
        Power outage complaints of more than 4 hours must be compensated under state electricity regulations.
        Loose wire and electrical hazard complaints are treated as emergency and addressed within 2 hours.
        New electricity connection applications must be processed within 7 working days.
        The ministry coordinates with state electricity boards and DISCOMs.
        Billing disputes must be resolved within 30 days of complaint filing.
    """,
    "Ministry of Road Transport and Highways": """
        The Ministry of Road Transport and Highways oversees national highways and road infrastructure.
        Road pothole complaints on national highways must be resolved within 15 days.
        The ministry implements the Bharatmala project for highway development.
        Road accident blackspot complaints are given priority and addressed within 7 days.
        Encroachment on road dividers and road safety complaints are handled by NHAI.
        Vehicle registration and driving licence complaints are addressed by state RTOs.
        Road repair complaints on state roads are handled by PWD of respective states.
    """,
    "Cabinet Secretariat": """
        The Cabinet Secretariat coordinates inter-ministerial policy execution and monitors high-level national governance decisions across central ministries.
        Grievances involving deadlocks between two or more central ministries are reviewed through designated nodal officers within 30 days.
        Citizens can escalate unresolved inter-departmental coordination issues using their CPGRAMS registration reference number.
        Secretariat administrative and service matters are processed in accordance with central civil service conduct and grievance rules.
        Every registered petition receives a status acknowledgment and an official closure report once coordinated action is completed.
    """,
    "Department of Administrative Reforms and Public Grievances": """
        DARPG is the nodal central agency overseeing the CPGRAMS public grievance portal and Citizens Charter standards across government departments.
        Every grievance submitted on CPGRAMS must be acknowledged promptly and resolved within a maximum standard timeline of 21 to 30 days.
        Complaints regarding non-responsive Public Grievance Officers or Citizens Charter violations are monitored directly by senior review officers.
        RTI response delays and e-Governance portal failures affecting service delivery are escalated to the respective department nodal unit.
        If a citizen is dissatisfied with grievance closure without proper action, they can submit an appeal for supervisory review.
    """,
    "Department of Agriculture Research and Education": """
        DARE coordinates agricultural research, crop improvement programmes, and farmer extension services through ICAR institutes and Krishi Vigyan Kendras.
        Complaints regarding seed quality, soil testing laboratory delays, and pending KVK advisory visits must be addressed within 15 working days.
        Admissions, examination disputes, and fellowship grievances across central agricultural universities are reviewed by university grievance cells within 30 days.
        Farm mechanization scheme delays and research grant disbursements are monitored by designated ICAR programme divisions.
        Citizens and researchers can escalate unresolved institute complaints through the ICAR nodal public grievance officer.
    """,
    "Department of Animal Husbandry and Dairying": """
        This department oversees livestock vaccination campaigns, government veterinary dispensaries, dairy development schemes, and animal disease control.
        Urgent reports of livestock disease outbreaks, foot-and-mouth spread, or vaccination shortages must be acted on by district veterinary teams within 48 hours.
        Absent veterinary doctors and adulterated animal feed complaints are inspected by state animal husbandry authorities within 7 working days.
        Dairy farmer subsidy delays, goat and sheep breeding scheme claims, and cattle insurance disputes are settled within 30 days.
        Citizens can contact district veterinary officers or file CPGRAMS grievances for tracking livestock scheme benefits.
    """,
    "Department of Atomic Energy": """
        The Department of Atomic Energy regulates nuclear facility safety, radiation monitoring, and BARC or DAE research and residential establishments.
        Any local complaint regarding radiation monitoring devices, environmental safety, or nuclear plant water impact is inspected urgently by regulatory safety teams.
        Pending vendor payments, contractor billing, and BARC medical or housing colony maintenance issues are resolved through DAE offices within 30 days.
        Employee pension and service grievances under DAE units are tracked to time-bound settlement with administrative accounts divisions.
        Independent radiological safety protocols require written verification and public safety assurance on all safety-related petitions.
    """,
    "Department of Biotechnology": """
        DBT administers life-science research funding, DBT and BIRAC startup grants, researcher fellowships, and statutory biosafety clearances.
        Scholarship, PhD fellowship, and approved research grant release delays are reviewed by the concerned programme division within 21 working days.
        Complaints concerning biotechnology park facilities, bioinformatics infrastructure, or bio-pharma clusters are handled within 30 days.
        Biosafety and genetic engineering regulatory complaints are examined by statutory review committees under published safety rules.
        Startup incubators and researchers receive formal status updates through DBT and BIRAC grievance nodal officers.
    """,
    "Department of Border Management": """
        The Department of Border Management coordinates Border Area Development Programmes, border fencing compensation, and border village infrastructure.
        Land acquisition and agricultural access compensation claims arising from border fencing are verified with district magistrates within 30 days.
        Resident identity document bottlenecks and essential civic infrastructure complaints in border blocks receive priority administrative review.
        Trade restriction queries and cross-border river water concerns are coordinated with home, revenue, and external affairs desks.
        Border security grievance complaints involving civilian movement are reviewed jointly with force sector headquarters.
    """,
    "Department of Chemicals and Petrochemicals": """
        This department oversees chemical manufacturing compliance, petrochemical units, plastic waste management norms, and hazardous chemical handling.
        Factory chemical pollution, untreated discharge, and unsafe chemical transport complaints are referred immediately to pollution and safety inspectors.
        Import licensing delays and regulatory compliance disputes are resolved through the department's online portal within 21 working days.
        Complaints about petroleum or chemical adulteration in industrial supply chains are tested and investigated within 15 working days.
        Citizens affected by industrial chemical hazards are entitled to timely inspection reports and corrective enforcement updates.
    """,
    "Department of Consumer Affairs": """
        The Department of Consumer Affairs protects buyer rights under the Consumer Protection Act against unfair trade, overcharging, and defective goods.
        Citizens can file complaints on e-commerce refund failures, misleading advertisements, or faulty products via the National Consumer Helpline (1915).
        Complaints involving weights and measures violations, real estate builder fraud, or service overcharging are referred to Legal Metrology and Consumer Commissions.
        Registered consumer grievances must receive acknowledgment within 48 hours and a documented response from the company within 30 days.
        Helpline and consumer forum bottlenecks can be escalated directly through CPGRAMS for supervisory action.
    """,
    "Department of Defence Finance": """
        Defence Finance manages military and defence civilian pensions, CDA accounts, military service pay arrears, and contractor bill settlements.
        Pension calculation errors, SPARSH discrepancies, and delayed defence family pensions are verified by PCDA (Pensions) within 30 days.
        Medical reimbursement claims, leave encashment dues, and military service pay arrears are processed under audited defence accounts timelines.
        Financial irregularity complaints involving defence establishments are referred to internal defence audit and vigilance authorities.
        Veterans and defence staff can track settlement progress using their PPO number or grievance reference ID.
    """,
    "Department of Defence Production": """
        The Department of Defence Production oversees Ordnance Factories, Defence Public Sector Undertakings, and Make in India defence manufacturing.
        Delayed payments to defence MSMEs and suppliers are tracked with the concerned DPSU finance division for resolution within 30 days.
        Safety violations at ordnance depots or manufacturing plants trigger mandatory factory safety inspections and compliance orders.
        Worker service grievances, DRDO technology transfer bottlenecks, and licensing delays are handled by nodal officers within 21 to 30 days.
        Citizens and vendors receive written status updates on every manufacturing or supply chain grievance registered on CPGRAMS.
    """,
    "Department of Defence Research and Development": """
        This department supervises DRDO laboratories, strategic technology development projects, research grants, and contractor engagements.
        Pending contractor payments and academic research grant releases are reviewed by DRDO finance and programme directorates within 30 days.
        DRDO scientist service matters and recruitment process complaints are handled by personnel grievance cells within 21 working days.
        Laboratory safety violations and environmental concerns near R&D centres are investigated immediately by internal safety boards.
        Every complainant is entitled to a transparent status response from the concerned laboratory directorate.
    """,
    "Department of Drinking Water and Sanitation": """
        This department implements the Jal Jeevan Mission for rural tap water connections and Swachh Bharat Mission (Gramin) for sanitation.
        Contaminated piped water, broken handpumps, and leaking rural water supply lines must be inspected by engineering teams within 7 working days.
        Complaints about pending household tap connections or unpaid toilet construction incentives are verified by district missions within 30 days.
        Allegations of fund misuse in village sanitation works or open-defecation noncompliance trigger district social audits within 15 working days.
        Water quality testing results must be shared with affected village households to ensure safe drinking water standards.
    """,
    "Department of Economic Affairs": """
        The Department of Economic Affairs handles Sovereign Gold Bonds, infrastructure public-private partnerships, and capital market policy coordination.
        Missing Sovereign Gold Bond interest credits or delayed maturity payments are reconciled with RBI and issuing banks within 15 working days.
        Land acquisition compensation disputes and environmental concerns tied to PPP infrastructure projects are referred to project authorities within 30 days.
        Capital market regulatory grievances and economic zone local impact complaints are routed to SEBI and nodal project cells.
        Citizens receive clear settlement timelines and reference tracking for every financial or infrastructure complaint.
    """,
    "Department of Ex Servicemen Welfare": """
        DESW administers the Ex-Servicemen Contributory Health Scheme (ECHS), Kendriya Sainik Board welfare funds, and veteran resettlement programmes.
        ECHS smart card issuance delays and denials of treatment at empanelled hospitals are prioritized by regional ECHS centres within 15 working days.
        Unexplained stoppage of veteran pensions, war widow pensions, and gallantry award allowances are coordinated with SPARSH within 30 days.
        Zila Sainik Board grievances regarding resettlement training and veteran employment quotas are reviewed by state Sainik Welfare boards.
        Families of deceased service personnel receive priority assistance for pension restoration and welfare entitlements.
    """,
    "Department of Expenditure": """
        The Department of Expenditure governs central sector fund releases, 7th Pay Commission arrear rules, and central contractor payment norms.
        Delayed central assistance to state schemes and unpaid government contractor bills are reviewed with Financial Advisers within 30 days.
        Pay revision implementation delays and arrear miscalculations are settled through departmental Pay and Accounts Offices.
        Contingency fund misuse and public expenditure irregularity complaints are examined by Chief Controller of Accounts vigilance units.
        Complainants receive official accounting status updates once fund release verification is completed.
    """,
    "Department of Fertilizers": """
        This department monitors national urea availability, nutrient-based fertilizer subsidies, and Direct Benefit Transfer (DBT) settlements.
        Complaints of black-marketing, hoarding, or unavailability of neem-coated urea are inspected by state enforcement squads within 7 working days.
        Subsidy non-credit to farmers or retailers under DBT and poor fertilizer quality complaints are tested and resolved within 21 working days.
        Fertilizer dealers charging above the statutory MRP face license suspension and recovery action under the Essential Commodities Act.
        Farmers can verify distributor allocations and file quality complaints directly through district agriculture offices or CPGRAMS.
    """,
    "Department of Financial Services (Insurance)": """
        DFS oversees public sector insurance companies as well as social security schemes including PMJJBY and PMSBY.
        Unjust rejections of life, vehicle, or cashless health insurance claims can be escalated through the Insurance Ombudsman within 30 days.
        PMJJBY and PMSBY accidental or life claim delays are tracked directly with bank branches and insurer nodal officers within 15 working days.
        Complaints against insurance agents for mis-selling, fraud, or wrong policy surrender values are investigated by insurer grievance cells.
        Citizens are entitled to a written explanation and itemized settlement calculation on every disputed policy claim.
    """,
    "Department of Fisheries": """
        The Department of Fisheries implements Pradhan Mantri Matsya Sampada Yojana, vessel registration, and inland and marine fisher welfare schemes.
        Accidental death compensation claims and fishermen boat subsidy applications are processed through state fisheries offices within 30 days.
        Prawn, shrimp, and fish disease outbreaks or poor quality fish-seed complaints receive rapid extension support within 10 working days.
        Fishing vessel licenses, insurance enrollment issues, and fish-market auction corruption reports are audited within 21 working days.
        Registered fish farmers and boat owners receive transparent eligibility status through state nodal fisheries officers.
    """,
    "Department of Food and Public Distribution": """
        This department manages Food Corporation of India (FCI) grain storage, One Nation One Ration Card portability, and Public Distribution System policy.
        Denial of subsidized grain, dealer black-marketing, or poor PDS food quality complaints must be verified by supply officers within 7 working days.
        New ration card applications, wrongful member deletions, and One Nation One Ration Card technical blocks must be resolved within 30 days.
        Reports of grain spoilage at FCI godowns or essential commodity hoarding are inspected immediately by enforcement teams.
        Beneficiaries are entitled to full monthly ration quotas at notified fair price rates with digital biometric receipts.
    """,
    "Department of Health Research": """
        DHR coordinates ICMR biomedical research grants, clinical trial oversight, AIIMS research fellowships, and public health laboratories.
        Reports of clinical trial or drug trial safety violations are reviewed urgently by ethics boards and national medical regulators.
        Pending ICMR research grants and AIIMS research fellowship stipends are reviewed by finance divisions within 21 working days.
        Medical device quality concerns and public health data access requests from researchers are answered within 30 days.
        Research institutes under DHR must provide formal grievance acknowledgment and resolution timelines to all applicants.
    """,
    "Department of Higher Education": """
        This department oversees UGC, AICTE, NTA entrance exams, central universities, and national higher-education fellowships.
        Delayed degree certificates, pending fee refunds after withdrawal, and UGC scholarship arrears must be resolved via UGC e-Samadhaan within 30 days.
        NTA exam centre technical glitches, unfair deemed-university fee hikes, and PhD thesis evaluation delays are escalated to regulatory councils within 15 working days.
        College disaffiliation disputes affecting enrolled students are reviewed to protect academic continuity and examination rights.
        Students receive trackable reference IDs for every academic or administrative complaint filed against central institutions.
    """,
    "Department of Internal Security": """
        The Department of Internal Security coordinates Central Armed Police Forces (CRPF, BSF, CISF, ITBP, SSB) administration and internal security schemes.
        Serving personnel welfare, transfer, and CAPF pension complaints are processed by force headquarters grievance cells within 30 days.
        Pending security clearances for public roles or infrastructure projects are reviewed with intelligence and police vetting units within 21 working days.
        Civic and security scheme complaints from Left Wing Extremism affected districts are coordinated directly with state home departments.
        Every personnel or citizen petition is handled under strict confidentiality with formal status updates.
    """,
    "Department of Investment and Public Asset Management": """
        DIPAM manages central public sector disinvestment transactions, government equity holdings, and public asset monetization policies.
        Employee service protection and union grievances arising from PSU strategic disinvestment are reviewed with the parent ministry within 30 days.
        Government land allotment irregularities and public property encroachment or asset misuse claims are referred to vigilance authorities within 15 working days.
        Citizen service quality issues following privatization are coordinated with the concerned sector regulator.
        Stakeholders receive documented responses regarding public asset protection and employee transition safeguards.
    """,
    "Department of Justice": """
        The Department of Justice supports judicial infrastructure, Fast Track Courts, free legal aid via NALSA, and crime-victim compensation schemes.
        Applications from eligible citizens denied free legal aid are routed to District Legal Services Authorities and Tele-Law within 7 working days.
        Delays in victim compensation, witness protection implementation, or dysfunctional legal aid clinics are escalated to state home desks within 30 days.
        Complaints against court-appointed legal aid advocates are reviewed by respective Legal Services Authorities for disciplinary replacement.
        Citizens can access free pre-litigation legal advice regardless of income through NALSA helpline 15100.
    """,
    "Department of Land Resources": """
        This department implements Digital India Land Records Modernization (DILRMP), Bhulekh digitization, and watershed development schemes.
        Clerical digitization errors on Bhulekh portals and land record mismatches are referred to district revenue authorities within 15 working days.
        Common grazing land encroachments, soil conservation failures, and land ceiling violations are verified by tehsil teams within 30 days.
        Pending watershed and degraded-land restoration benefits are reviewed through state nodal land resource agencies.
        Landholders are entitled to certified corrected digital extracts once revenue verification is complete.
    """,
    "Department of Legal Affairs": """
        The Department of Legal Affairs handles central government litigation, Lok Adalat coordination, notary attestation, and government counsel conduct.
        Delays in legal document attestation or apostille verification and Lok Adalat case scheduling are addressed within 21 working days.
        Allegations of government counsel misconduct, bribery by law officers, or neglected public-interest defence are referred to departmental vigilance.
        Government contract arbitration delays are tracked with appointed legal nodal officers for procedural compliance within 30 days.
        Citizens denied legal representation assistance in central matters receive written guidance on appropriate forums.
    """,
    "Department of Military Affairs": """
        DMA coordinates tri-service Armed Forces policy, Agnipath and recruitment rallies, military hospitals, cantonments, and CSD canteens.
        Army hospital service lapses and CSD canteen stock or billing complaints are reviewed by local station commanders within 15 working days.
        Military cantonment land encroachments, Agnipath scheme queries, and recruitment rally irregularities are investigated within 30 days.
        Army school admission grievances and regimental family welfare requests are routed through command welfare cells.
        Service members and families receive timely station-level updates on welfare and administrative petitions.
    """,
    "Department of Official Language": """
        This department monitors compliance with the Official Languages Act and Rajbhasha implementation across central government offices and PSUs.
        Complaints that essential public forms, circulars, or Hindi translations are missing in central offices must be addressed within 21 working days.
        Queries regarding unfilled Hindi officer posts, official language awards, and regional language accessibility in central portals are reviewed within 30 days.
        Regional offices are required to provide bilingual citizen-facing notices and accept public petitions in Hindi or English.
        Escalated Rajbhasha violations are tracked by Town Official Language Implementation Committees.
    """,
    "Department of Pension and Pensioners Welfare": """
        DoPPW is the nodal department for central civil pension policy, family pension, gratuity, DCRG, and the Bhavishya retirement tracking system.
        Non-initiation of pension after retirement and delayed release of family pension following an employee's death must be resolved within 30 days.
        Pension calculation discrepancies, missing arrears, unpaid GPF balances, and delayed gratuity/DCRG are audited via CPENGRAMS.
        Departments must process retirement papers through Bhavishya well ahead of superannuation to prevent post-retirement hardship.
        Senior pensioners receive priority follow-up until verified credit appears in their disbursing bank account.
    """,
    "Department of Personnel and Training": """
        DoPT frames civil service recruitment policy, UPSC and SSC rules, reservation safeguards, and central staffing transfer norms.
        Departmental promotion committee (DPC) delays, service record errors, and unfair transfer grievances are reviewed within 30 days.
        Complaints of reservation noncompliance in central jobs or recruitment process irregularities are coordinated with cadre controlling authorities.
        IAS and IPS training grievances and UPSC/SSC administrative policy petitions receive formal examination within 21 working days.
        Every central government employee or applicant is entitled to a reasoned written reply under DoPT grievance norms.
    """,
    "Department of Pharmaceuticals": """
        This department regulates NPPA ceiling prices on essential medicines, Pradhan Mantri Bhartiya Janaushadhi Kendras, and pharmaceutical supply standards.
        Hospitals or pharmacies charging above notified MRP for controlled drugs face NPPA inspection and overcharge recovery within 15 working days.
        Reports of spurious or poor-quality generic medicines are tested urgently with CDSCO and state drug controllers.
        Stock shortages at Jan Aushadhi Kendras, pharmacy license fraud, and medical device overpricing complaints are addressed within 21 days.
        Citizens can also report medicine pricing violations directly through the Pharma Sahi Daam portal or helpline.
    """,
    "Department of Posts": """
        India Post provides registered mail, Speed Post delivery, Money Orders, Post Office Savings Bank (POSB), IPPB banking, and Postal Life Insurance.
        Lost Speed Post parcels, undelivered registered letters, and pending Money Orders are investigated through India Post tracking within 15 working days.
        Failed India Post Payments Bank transactions, un-updated savings passbooks, and PLI claim delays must be settled within 30 days.
        Complaints of rude staff behaviour or counter refusal at local post offices are reviewed by Postal Circle Superintendents within 15 days.
        Customers receive a formal complaint ticket number and compensation assessment if insured mail is lost in transit.
    """,
    "Department of Public Enterprises": """
        DPE formulates corporate governance, wage revision, board appointment, and transparency policies for Central Public Sector Enterprises (CPSEs).
        Pending PSU wage revisions, employee welfare rights disputes, and minority shareholder grievances are reviewed with the parent ministry within 30 days.
        Complaints regarding CPSE corporate governance lapses or board appointment irregularities are referred to vigilance desks.
        Undertaking transparency and privatization transition grievances receive formal examination under published DPE guidelines.
        Employees and stakeholders receive written clarification of applicable enterprise policy norms.
    """,
    "Department of Revenue": """
        The Department of Revenue administers Income Tax (CBDT), GST and Customs (CBIC), and PAN-Aadhaar linking compliance.
        Delayed ITR processing, wrongful tax demand notices, pending GST refunds, and PAN-Aadhaar issues are handled via e-Nivaran within 30 days.
        Complaints of customs overcharging at airports and tax evasion reports are investigated by CBIC and CBDT enforcement wings within 21 working days.
        Allegations of tax or customs officers demanding bribes are escalated immediately to Central Vigilance and internal vigilance units.
        Taxpayers are entitled to automated interest adjustments on verified delayed income tax or GST refunds.
    """,
    "Department of Rural Development": """
        This department executes MGNREGA guaranteed rural wage employment, PMAY-Gramin rural housing, NSAP pensions, and PMGSY rural roads.
        Pending MGNREGA work allocation or unpaid wages must be cleared within 15 days along with statutory delay compensation.
        PMAY-Gramin house sanction delays, BPL survey exclusions, and unpaid NSAP elderly or widow pensions are verified within 30 days.
        Misappropriation of Gram Panchayat or DRDA funds and substandard rural road work trigger social audits and vigilance inquiry.
        Rural beneficiaries can track household payments and housing installments transparently on state rural portals.
    """,
    "Department of School Education and Literacy": """
        This department administers Samagra Shiksha, PM POSHAN mid-day meals, RTE admissions, school safety, and free textbook distribution.
        Unsafe school buildings and poor mid-day meal quality complaints are prioritized for district education inspection within 7 working days.
        RTE 25% admission denials by private schools, teacher shortages from transfers, and missing textbooks must be resolved within 30 days.
        Scholarship release delays and Samagra Shiksha fund misuse complaints are investigated by state education directorates.
        Students and parents receive school-level redressal updates through district basic education officers.
    """,
    "Department of Science and Technology": """
        DST administers SERB research grants, INSPIRE scholarships, women-scientist fellowships, technology incubators, and science innovation programmes.
        Delays in DST INSPIRE scholarship credits or approved SERB research grants are reviewed by programme divisions within 21 working days.
        Complaints regarding science city projects, TIFAC technology transfers, and incubation grants are resolved within 30 days.
        National science academy and grant transparency petitions receive formal replies from nodal programme officers.
        Scholars and startups can track disbursement stages directly with their sanctioned project reference ID.
    """,
    "Department of Scientific and Industrial Research": """
        DSIR oversees CSIR national laboratories, industrial research grants, CSIR patent facilitation, and Technology Development Board support.
        Delayed patent filing reviews, industrial research grant releases, and CSIR employee service complaints are handled within 30 days.
        Equipment procurement bottlenecks and technology licensing disputes at national laboratories are reviewed by respective CSIR lab directors.
        Spin-off enterprise and Technology Development Board complaints are addressed by designated DSIR nodal officers within 21 working days.
        Researchers and industry partners receive clear written timelines on technical and administrative submissions.
    """,
    "Department of Space": """
        The Department of Space manages ISRO centres, IN-SPACe private space authorizations, NSIL commercial launches, and national remote sensing data.
        ISRO vendor payment delays and employee service grievances are settled by departmental accounts and personnel divisions within 30 days.
        Researcher complaints regarding delayed satellite or geographic remote sensing data access are reviewed by NRSC nodal desks within 15 working days.
        Space startup incubation and IN-SPACe licensing queries are processed under published single-window space policy timelines.
        Commercial launch and satellite communication partners receive formal status tracking on every filed petition.
    """,
    "Department of States": """
        The Department of States coordinates centre-state relations, Union Territory administration, and inter-state reorganisation matters.
        Civic and administrative complaints falling under Union Territory governance are routed to UT Chief Secretaries for 30-day resolution.
        Inter-state boundary disputes, state reorganisation claims, and concurrent-subject grievances are documented for ministerial council review.
        Special category state scheme petitions and centre-state implementation queries receive reasoned policy clarifications within 30 days.
        Citizens receive official routing confirmation whenever state-subject grievances are forwarded to respective state governments.
    """,
    "Department of Telecommunications": """
        DoT regulates telecom service providers, mobile number portability (MNP), broadband speeds, DND spam enforcement, and tower EMF radiation norms.
        Rejected MNP requests, dead landlines, slow broadband speeds, and uncredited recharges must be resolved by operator appellate desks within 15 working days.
        Persistent spam calls despite DND registration and prepaid billing disputes are penalized under TRAI consumer regulations.
        Citizen complaints regarding mobile tower radiation safety are verified through field EMF measurements by TERM units within 30 days.
        Subscribers can escalate unresolved telecom disputes via CPGRAMS or TRAI consumer portals with their docket number.
    """,
    "Legislative Department": """
        The Legislative Department drafts central parliamentary legislation, publishes official gazette notifications, and reviews statutory ordinances.
        Complaints regarding delayed gazette notifications or missing central act amendment updates are clarified within 21 working days.
        Public requests regarding legislative drafting transparency and Law Commission recommendation tracking are answered within 30 days.
        Statutory body procedural queries connected to central legislation are routed to designated legislative counsel desks.
        Citizens receive exact official gazette references and publication status in response to their petitions.
    """,
    "Ministry of AYUSH": """
        The Ministry of AYUSH oversees Ayurveda, Yoga, Unani, Siddha, and Homeopathy hospitals, dispensaries, education, and herbal drug quality.
        Medicine stockouts, closed government homeopathy dispensaries, and hospital staff misbehaviour are inspected within 15 working days.
        Complaints of fake AYUSH practitioners, yoga certification fee fraud, and spurious ayurvedic drugs are referred to drug controllers and police.
        Health insurance rejections for valid AYUSH or naturopathy treatments at approved clinics are coordinated with IRDAI norms within 30 days.
        Patients can verify licensed practitioners and safe certified formulations through official AYUSH state councils.
    """,
    "Ministry of Agriculture and Farmers Welfare": """
        This ministry administers PM-KISAN income transfers, Pradhan Mantri Fasal Bima Yojana (PMFBY) crop insurance, KCC loans, and seed and fertilizer supply.
        Stopped PM-KISAN installments and wrong-account credits are rectified through Aadhaar-NPCI verification and state nodal officers within 15 working days.
        Delayed PMFBY crop insurance claims after floods or drought and KCC loan rejections are audited with insurers and banks within 30 days.
        Reports of poor-quality seeds, fertilizer unavailability at cooperative shops, and missed extension visits are investigated within 10 working days.
        Farmers receive SMS and portal tracking updates from claim registration through direct bank settlement.
    """,
    "Ministry of Civil Aviation": """
        The Ministry of Civil Aviation regulates domestic and international airlines, airports, DGCA passenger charters, and helicopter services.
        Refused refunds for cancelled flights, lost baggage compensation, and denied boarding claims are escalated to airlines via AirSewa within 15 working days.
        Airport security misbehaviour, unannounced long delays without assistance, and fare-gouging complaints are reviewed by DGCA within 21 working days.
        Stranded regional helicopter service complaints and unresolved airline disputes receive binding regulatory follow-up within 30 days.
        Passengers are entitled to statutory compensation and written airline responses under the DGCA Passenger Charter.
    """,
    "Ministry of Coal": """
        The Ministry of Coal supervises Coal India subsidiaries, mine safety standards, coal supply to power plants, and coal-belt environmental compliance.
        Mine safety violations, missing worker protective gear, and illegal coal mining complaints trigger urgent DGMS and district inspections within 7 days.
        Pending land acquisition compensation for coal mines and village respiratory complaints from coal dust are reviewed within 30 days.
        Environmental clearance violations and power-plant coal shortage petitions are monitored directly with subsidiary boards.
        Affected villagers and mine workers receive formal inspection findings and rehabilitation status reports.
    """,
    "Ministry of Commerce and Industry": """
        This ministry manages DGFT foreign trade incentives, Startup India recognition, DPIIT patents and trademarks, and Special Economic Zones.
        Delayed export incentives, stuck trademark or patent applications, and slow Startup India approvals are tracked on IP India and DGFT portals within 30 days.
        Complaints of unfair customs duty charges, BIS quality certification delays, and SEZ unit grievances are reviewed within 21 working days.
        FDI approval bottlenecks and industrial trade facilitation issues are resolved through designated DPIIT nodal desks.
        Exporters and founders receive milestone updates and reasoned examination notices online.
    """,
    "Ministry of Communications": """
        The Ministry of Communications coordinates postal services under India Post and telecom regulation under DoT and TRAI.
        Mobile number portability blocks, deactivated SIM cards, broadband billing errors, and dead landlines must be addressed within 15 working days.
        Unsolicited spam calls despite DND registration and poor mobile data coverage complaints are audited against operator quality norms.
        Undelivered registered post articles and postal service delays are investigated by circle postal supervisors within 15 to 30 days.
        Citizens are entitled to itemized billing reversals and formal closure reports for verified service failures.
    """,
    "Ministry of Cooperation": """
        The Ministry of Cooperation regulates Multi-State Cooperative Societies, PACS credit cooperatives, dairy cooperatives, and cooperative housing norms.
        Fund misappropriation and election fraud in registered cooperative societies are investigated by the Central Registrar within 30 days.
        Unpaid dues from sugar cooperative factories, delayed dairy member payments, and blocked PACS credit loans are escalated to state registrars.
        Multi-state cooperative registration delays and housing society maintenance disputes are resolved under statutory cooperative rules within 30 days.
        Society members have the right to transparent audit inspection and timely general-body grievance redressal.
    """,
    "Ministry of Culture": """
        The Ministry of Culture oversees Archaeological Survey of India (ASI) monuments, national museums, and artist grants under central academies.
        Damage to cultural heritage sites, ASI monument encroachment, and missing museum artifacts trigger urgent site inspection within 7 working days.
        Unpaid artist grants from Sangeet Natak Akademi and Lalit Kala Akademi scholarships are reviewed with academy accounts within 21 working days.
        Cultural event fund misuse and organization registration issues are investigated by ministerial vigilance units within 30 days.
        Every heritage preservation and grant petition receives an official status verification report.
    """,
    "Ministry of Defence": """
        The Ministry of Defence supervises the Armed Forces, veteran healthcare via ECHS, defence pensions, recruitment integrity, and defence estates.
        Stopped war widow pensions, unenhanced disability pensions, and non-working ECHS hospital cards are resolved on priority within 21 working days.
        Complaints regarding Canteen Smart Cards, defence colony civic maintenance, and defence land encroachment are handled within 30 days.
        Allegations of corruption in military recruitment processes are referred directly to central defence vigilance for strict inquiry.
        Veterans and service families receive tracking support through Zila Sainik Boards and SPARSH grievance cells.
    """,
    "Ministry of Development of North Eastern Region": """
        MDoNER coordinates North Eastern Council (NEC) projects, regional infrastructure funds, Act East connectivity, and North East student schemes.
        Stalled connectivity projects, unreleased DONER scheme funds, and delayed NEC infrastructure works are reviewed with state planning desks within 30 days.
        Complaints regarding missing North East regional scholarships and special development packages are settled within 21 working days.
        Project implementation bottlenecks across the eight North Eastern states are monitored through dedicated state nodal officers.
        Citizens receive transparent project progress timelines and fund-utilization updates.
    """,
    "Ministry of Earth Sciences": """
        MoES operates India Meteorological Department (IMD) weather forecasts, seismic monitoring, flood advisories, and INCOIS cyclone and tsunami warnings.
        Complaints of non-functional earthquake monitoring stations, faulty tsunami sirens, or missing district flood warnings receive immediate technical inspection.
        Inaccurate IMD forecasts, unorganized cyclone evacuation coordination, and fishermen ocean-survey impacts are reviewed within 15 working days.
        Researcher requests for climate and oceanographic datasets are answered by IMD and INCOIS data centres within 21 working days.
        Early-warning system reliability reports are issued promptly when district safety alerts are reported missing.
    """,
    "Ministry of Electronics and Information Technology": """
        MeitY manages DigiLocker, UMANG e-governance services, Aadhaar/UIDAI authentication, Common Service Centres (CSCs), and cyber safety portals.
        Inaccessible DigiLocker records, UMANG app errors, and Aadhaar OTP delivery failures are resolved by technical support teams within 7 to 15 working days.
        Digital payment failures on government portals and fraudulent overcharging by CSC operators are audited for refund within 21 working days.
        Unregistered cyber crime reports and inaccessible public websites are escalated to CERT-In and state cyber cells within 7 days.
        Citizens receive secure ticket numbers to monitor portal restoration or digital refund clearance.
    """,
    "Ministry of Environment Forest and Climate Change": """
        MoEFCC enforces environmental clearances, industrial pollution standards, forest conservation, plastic waste rules, and wildlife protection.
        Complaints of factories dumping untreated effluent into rivers, hazardous air emissions, or illegal forest tree-cutting require inspection within 7 days.
        Groundwater contamination, excessive factory noise, and open plastic waste burning are investigated by State Pollution Control Boards within 15 days.
        Violations of environmental clearance conditions and wildlife sanctuary encroachments trigger statutory show-cause and penalty proceedings within 30 days.
        Affected communities are entitled to inspect compliance test findings and closure directions.
    """,
    "Ministry of External Affairs": """
        MEA oversees Passport Seva Kendras (PSKs), police verification coordination, name/detail corrections, and overseas consular support.
        Delayed passport applications, unexplained holds, and unresponsive Regional Passport Offices are escalated to RPO nodal officers within 15 working days.
        Pending police verification beyond normal timelines and undelivered dispatched passports are coordinated with state police and India Post within 21 days.
        Complaints about extra unprescribed document demands or unavailable PSK appointments are reviewed by the Passport Seva grievance cell.
        Applicants can track real-time file movement using their passport file number and CPGRAMS reference.
    """,
    "Ministry of Fisheries Animal Husbandry and Dairying": """
        This ministry promotes livestock health, dairy cooperatives, fishermen welfare schemes, and poultry and aquaculture disease management.
        Cattle or poultry disease outbreaks and cancelled vaccination camps receive rapid veterinary team intervention within 48 hours.
        Delayed dairy cooperative milk payments to farmers, pending animal husbandry loans, and fishermen boat subsidies are reviewed within 30 days.
        Unissued fish-processing licenses and fish-market auction corruption allegations are investigated within 21 working days.
        Farmers and fishers receive direct district-level status updates until scheme benefits or licenses are released.
    """,
    "Ministry of Food Processing Industries": """
        MoFPI implements Pradhan Mantri Kisan Sampada Yojana, PLI food incentives, mega food parks, cold-chain subsidies, and food-safety coordination.
        Cold storage subsidy delays, rejected PLI food applications, and stalled food park grievances are reviewed by scheme divisions within 30 days.
        Food adulteration, FSSAI licensing delays, and poor mega food park construction complaints are inspected with food safety officers within 15 working days.
        Approved food processing units receive structured milestone feedback on grant disbursements and compliance checks.
        Citizens reporting unsafe commercial food practices are protected under confidential whistleblower and safety inspection rules.
    """,
    "Ministry of Heavy Industries": """
        The Ministry of Heavy Industries manages FAME electric-vehicle subsidies, automotive testing standards, capital goods schemes, and heavy PSUs.
        Unreceived FAME EV incentives and dealer subsidy disputes are verified on the EV scheme portal within 30 days.
        Heavy machinery import licensing delays, automobile testing complaints, and capital goods scheme queries are processed within 21 working days.
        Pollution complaints and employee welfare disputes at heavy industry PSUs are coordinated with statutory boards and plant managements.
        Buyers and manufacturers receive written verification of EV subsidy eligibility and disbursement dates.
    """,
    "Ministry of Information and Broadcasting": """
        MIB regulates cable and DTH operators, public broadcasting, film certification (CBFC), advertising standards, and OTT platform compliance.
        Cable or DTH overcharging and service fraud complaints are forwarded to operator nodal officers and TRAI monitors for 15-day resolution.
        Misleading advertisements, fake news broadcasts, radio interference, and OTT content violations are examined under programme codes within 30 days.
        Film certification delays and press-freedom administrative grievances are reviewed by statutory appellate and Press Council channels.
        Consumers receive formal compliance decisions and billing adjustment directives where overcharging is verified.
    """,
    "Ministry of Law and Justice": """
        The Ministry of Law and Justice oversees legal aid access (NALSA), judicial facilitation, Lokayukta coordination, and public prosecutor conduct.
        Poor litigants denied legal aid or facing Legal Services Authority non-response receive immediate Tele-Law and DLSA support within 7 working days.
        Delayed court fee refunds, non-transfer of cases despite orders, and document attestation bottlenecks are reviewed within 30 days.
        Complaints of public prosecutor misconduct or Lokayukta non-investigation are escalated to state judicial and vigilance authorities.
        Eligible citizens are guaranteed free representation and status transparency across legal aid clinics.
    """,
    "Ministry of Micro Small and Medium Enterprises": """
        The Ministry of MSME runs Udyam registration, PMEGP self-employment loans, KVIC support, and the MSME Samadhaan delayed-payment portal.
        Delayed government tender or buyer payments to registered MSMEs can be escalated on MSME Samadhaan for statutory 45-day interest recovery.
        Missing Udyam certificates, unfair KVIC loan rejections, and technology upgradation fund delays are addressed by MSME-DFO offices within 21 working days.
        Reports of PMEGP fraud and unimplemented cluster development schemes are investigated by nodal vigilance officers within 30 days.
        Small enterprises receive automated docket tracking through Champions and Samadhaan portals.
    """,
    "Ministry of Mines": """
        The Ministry of Mines regulates non-coal mineral leases, quarry safety, local royalty sharing, and enforcement against illegal river sand mining.
        Complaints of illegal sand mining or unsafe stone-quarry blasting damaging houses must be inspected immediately by district mining squads.
        Village mining dust pollution, grabbed mineral lands, and uncompensated environmental damage are reviewed with the Indian Bureau of Mines within 30 days.
        Mine safety standard violations and unpaid district mineral foundation (DMF) community royalties trigger regulatory audits within 21 working days.
        Affected villagers receive written inspection reports and safety halt orders when hazards are confirmed.
    """,
    "Ministry of Minority Affairs": """
        This ministry administers pre-matric and post-matric minority scholarships, Maulana Azad fellowships, PMJVK infrastructure, Waqf oversight, and Haj services.
        Wrongful scholarship rejections and unpaid fellowship disbursements are verified on the National Scholarship Portal within 30 days.
        Waqf property encroachment complaints and religious discrimination petitions are escalated to State Waqf Boards and commissions within 21 working days.
        Haj pilgrimage application errors and PMJVK community project complaints are resolved through dedicated facilitation cells within 15 days.
        Students and applicants receive clear rejection reasons or direct bank transfer updates.
    """,
    "Ministry of New and Renewable Energy": """
        MNRE implements rooftop solar subsidies, PM-KUSUM agricultural solar pumps, wind energy land compensation, and EV charging guidelines.
        Approved solar panel subsidies not credited and delayed rooftop solar net-metering approvals are coordinated with DISCOMs within 21 working days.
        Solar vendor fraud, uncommissioned paid plants, and non-installed PM-KUSUM pumps are investigated by state nodal agencies within 30 days.
        Wind project land compensation disputes and faulty public EV charging stations are addressed through renewable energy cells.
        Consumers receive inspection confirmation and subsidy release schedules on verified installations.
    """,
    "Ministry of Panchayati Raj": """
        This ministry oversees Gram Panchayat governance, e-GramSwaraj fund transparency, local development works, and village-level accountability.
        Gram Panchayat fund misappropriation, corruption by local representatives, and poor village road quality trigger district social audits within 15 to 30 days.
        Complaints of chronic absenteeism at panchayat offices, stalled village water tanks, or missing MGNREGA work are escalated to Block Development Officers.
        Gram Panchayat election process irregularities are forwarded promptly to State Election Commissions for statutory review.
        Villagers have the right to inspect public expenditure records and work estimates on e-GramSwaraj.
    """,
    "Ministry of Parliamentary Affairs": """
        The Ministry of Parliamentary Affairs coordinates parliamentary assurances, petitions, MP constituency grievance follow-ups, and legislative business.
        Unanswered parliamentary petitions and pending ministerial assurances are tracked with the concerned central ministry within 30 days.
        Complaints about unorganized grievance redressal camps or MP constituency scheme coordination are routed to designated nodal desks.
        Inter-state boundary and legislative procedural queries receive official status clarification within 21 working days.
        Petitioners receive formal reference numbers confirming forwarding to the competent parliamentary or executive committee.
    """,
    "Ministry of Petroleum and Natural Gas": """
        MoPNG regulates IOCL, BPCL, and HPCL LPG distribution, Ujjwala (PMUY) connections, DBTL fuel subsidies, and petrol pump accuracy.
        Leaking LPG cylinders and gas safety defects receive emergency mechanic replacement response within hours of complaint.
        Undelivered booked cylinders, distributor overcharging, and petrol pump short-measurement complaints are inspected within 7 to 15 working days.
        Pending Ujjwala (PMUY) connections, missing LPG subsidies, and sparse CNG station queries are settled by oil marketing companies within 30 days.
        Customers can also raise immediate safety or billing escalations on the 1906 LPG emergency helpline.
    """,
    "Ministry of Ports Shipping and Waterways": """
        This ministry manages major port clearances, inland waterways, ferry safety, coastal shipping, fishing vessel permits, and seafarer documents.
        Corrupt bribe demands at ports, cargo clearance delays, and port pollution complaints are handled by port vigilance cells within 15 working days.
        Cancelled ferry services stranding passengers and coastal shipping disputes are addressed by inland waterway and maritime regulators within 21 days.
        Delayed seafarer documents and pending fishing vessel licenses are processed through Directorate General of Shipping within 30 days.
        Operators and travellers receive documented clearance updates and refund remedies where services fail.
    """,
    "Ministry of Railways": """
        Indian Railways manages IRCTC train ticket refunds, train punctuality, sleeper-coach overcrowding, RailMadad (139), and railway staff pensions.
        On-board safety hazards, coach overcrowding disturbances, and emergency complaints raised on RailMadad (139) are acted on at the next major station.
        Pending refunds for cancelled tickets or retiring-room bookings are settled to the original payment source within 7 to 15 working days.
        Complaints regarding persistent train delays, ticketing bribery, land encroachment, and retired railway employee pensions are resolved within 30 days.
        Passengers can track live resolution status using their PNR or RailMadad complaint number.
    """,
    "Ministry of Science and Technology": """
        This ministry oversees DST, DBT, and CSIR scientific funding, doctoral fellowships, research institution equipment procurement, and startup incubation.
        Delayed PhD scholarships, research grant disbursements, and startup incubation funds are reviewed by funding divisions within 21 working days.
        Complaints about CSIR patent delays, imported scientific equipment clearance, and lab procurement rules are addressed within 30 days.
        National science award and grant-cut transparency petitions receive reasoned examination from departmental nodal officers.
        Scholars and institutions receive milestone updates tied to their fellowship or project reference ID.
    """,
    "Ministry of Skill Development and Entrepreneurship": """
        MSDE administers Pradhan Mantri Kaushal Vikas Yojana (PMKVY), ITI admissions, apprenticeship stipends, and entrepreneurship MUDRA facilitation.
        Sudden closures of skill training centres, unissued PMKVY certificates, and unpaid trainee stipends are audited by NSDC within 21 working days.
        Poor training quality, non-transparent ITI admissions, and Skill India portal errors are escalated to state skill directorates within 15 to 30 days.
        Missing placement support after certified training completion and skill enterprise loan hurdles receive follow-up from district skill committees.
        Candidates receive verified digital certificate downloads and stipend settlement updates.
    """,
    "Ministry of Social Justice and Empowerment": """
        This ministry oversees SC, ST, and OBC post-matric scholarships, UDID disability certificates, elderly pensions, and anti-discrimination safeguards.
        Delayed caste and disability (UDID) certificates and pending post-matric scholarships must be processed by district welfare offices within 30 days.
        Missed monthly elderly pensions and incorrect scholarship disbursements are prioritized for bank-account verification within 15 working days.
        Complaints of workplace or government-office discrimination and denied reservation benefits trigger statutory inquiry within 21 days.
        Beneficiaries receive transparent portal tracking for both welfare grants and certification requests.
    """,
    "Ministry of Statistics and Programme Implementation": """
        MoSPI manages MPLADS constituency development funds, National Sample Surveys (NSO), Economic Census data, and central project monitoring.
        Allegations of MPLADS fund misuse or stalled constituency projects are audited directly with District Collectors within 30 days.
        Complaints of field enumerator harassment, survey inconvenience, or census data errors are reviewed by NSO regional heads within 15 working days.
        Wrong scheme-monitoring figures reported on central dashboards are verified and corrected within 21 working days.
        Citizens receive official project-utilization verification reports on MPLADS petitions.
    """,
    "Ministry of Steel": """
        The Ministry of Steel supervises SAIL, RINL, steel plant industrial safety, worker compensation, and environmental compliance in public steelworks.
        Plant safety accidents and industrial air or effluent violations trigger joint inspections with pollution and factory safety boards within 7 working days.
        Unpaid worker wages, SAIL service grievances, and RINL employee pension delays are settled with PSU HR divisions within 30 days.
        Land displacement compensation disputes and government steel supplier quality complaints are reviewed within 21 to 30 days.
        Workers and nearby residents receive documented safety and compensation closure updates.
    """,
    "Ministry of Textiles": """
        This ministry supports handloom weaver subsidies, powerloom worker welfare, silk and jute boards, Khadi units, and textile exports.
        Delayed handloom subsidies, unpaid powerloom worker wages, and rejected PMEGP textile loans are resolved by Textile Commissioner offices within 30 days.
        Untransparent textile park allotments and uncredited textile export incentives are audited by departmental trade cells within 21 working days.
        Khadi village industry and jute mill welfare complaints are routed to respective statutory boards for timely relief.
        Artisans and weavers can track subsidy claims directly via regional handloom facilitation centres.
    """,
    "Ministry of Tourism": """
        The Ministry of Tourism monitors tourist monument upkeep, PRASHAD pilgrim facilities, approved hotels, and adventure tourism safety.
        Tourist guide fraud, hotel overcharging, and adventure safety violations are investigated by regional tourism offices within 15 working days.
        Inadequate pilgrim facilities, poor site maintenance, and heritage site encroachments are inspected with state tourism departments within 21 days.
        Misuse of tourism scheme funds and stalled approved projects are audited within 30 days.
        Travellers receive official grievance acknowledgments and action updates through Incredible India helpline channels.
    """,
    "Ministry of Tribal Affairs": """
        This ministry safeguards Forest Rights Act (FRA) land titles, tribal scholarships, Eklavya Model Residential Schools, and tribal hostel welfare.
        Encroachment on tribal land or displacement from forest land without compensation is escalated immediately to District Collectors and ST Commissions.
        Unissued forest rights certificates and withheld tribal scholarships must be verified and processed within 30 days.
        Poor conditions in tribal welfare hostels, unfair Eklavya school admissions, and inactive Van Dhan Kendras are inspected within 15 working days.
        Tribal families receive dedicated district tribal welfare support until rights or scholarships are restored.
    """,
    "Ministry of Women and Child Development": """
        MWCD operates Sakhi One Stop Centres, Childline (1098), Women Helpline (181), Anganwadi/POSHAN nutrition, and PMMVY maternity benefits.
        Domestic violence shelter emergencies, child labour reports, and One Stop Centre distress calls receive immediate rescue response within 24 hours.
        Malfunctioning Anganwadi centres, missing POSHAN Abhiyaan rations, and absent ICDS village services are inspected within 7 working days.
        Delayed maternity benefit transfers and denied Beti Bachao Beti Padhao assistance are resolved within 21 to 30 days.
        All women and child safety petitions are handled confidentially on top priority.
    """,
    "Ministry of Youth Affairs and Sports": """
        This ministry implements Khelo India athlete scholarships, Sports Authority of India academies, Nehru Yuva Kendra programmes, and stadium works.
        Delayed Khelo India stipends, unpaid sports injury compensation, and federation disputes are reviewed with SAI within 21 working days.
        Unfair national sports academy admission processes, stalled sports infrastructure, and youth scheme complaints are resolved within 30 days.
        Nehru Yuva Kendra programme grievances are coordinated through district youth coordinators.
        Athletes and youth participants receive transparent selection and disbursement status updates.
    """,
    "NITI Aayog": """
        NITI Aayog coordinates the Aspirational Districts Programme, Sustainable Development Goal tracking, and national policy research pilots.
        Complaints that Aspirational District development schemes are not reaching target blocks are shared with central prabhari officers within 30 days.
        Queries regarding development index data, district plans, and policy research grants are answered by respective technical verticals within 21 working days.
        State development partnership bottlenecks are documented for cooperative federalism review meetings.
        Citizens receive official clarity on which implementing ministry executes each national policy pilot.
    """,
    "National Security Council Secretariat": """
        NSCS coordinates national strategic security policy, critical infrastructure protection, and national cyber security resilience.
        Critical infrastructure threats and cyber security incidents are routed immediately to CERT-In and designated security agencies.
        Strategic affairs and internal security coordination complaints are processed strictly through authorized security clearance channels within 30 days.
        Policy implementation concerns affecting national security bodies are escalated to appropriate inter-agency review desks.
        Sensitive petitions are protected under official confidentiality protocols throughout review.
    """,
    "Prime Minister's Office": """
        The PMO Public Wing coordinates PRAGATI escalation reviews, PM National Relief Fund (PMNRF) medical aid, and chronic multi-ministry grievances.
        PMNRF medical or disaster relief applications are verified through District Collectors on fast-track priority.
        Long-pending complaints across multiple central departments or forwarded by state Chief Ministers are monitored for 30-day ministry disposal.
        National emergency petitions and cross-state scheme failures receive direct tracking under PMO Public Wing reference IDs.
        Citizens can check which central ministry or state authority currently holds action responsibility on their escalated grievance.
    """,
    "Staff Selection Commission": """
        SSC conducts CGL, CHSL, MTS, and GD central government recruitment exams, answer-key challenges, document verification, and posting allocations.
        Exam-centre technical disruptions, answer-key disputes, and withheld results are reviewed by regional SSC offices within 15 working days.
        Complaints of delayed posting orders, document verification errors, or recruitment irregularities are addressed within 30 days.
        Allegations of exam paper leaks or impersonation fraud are escalated immediately to SSC Vigilance and law enforcement agencies.
        Candidates receive official score verification and regional office contact tracking on every submitted petition.
    """,
}


# PART 2 — Sentence tokenizer
def tokenize_sentences(text: str) -> list[str]:
    """Split text into sentences by . ! ?, strip whitespace, and remove empty strings."""
    raw_parts = re.split(r"[.!?]+", str(text))
    sentences = []
    for part in raw_parts:
        cleaned = re.sub(r"\s+", " ", part).strip()
        if cleaned:
            sentences.append(cleaned)
    return sentences


# PART 3 — Policy summarizer
def summarize_policy(department: str, complaint_text: str = "") -> str:
    """Return urban/rural variant when applicable, else top 3 TF-IDF policy sentences."""
    context = detect_context(complaint_text)
    if department in URBAN_POLICY_VARIANTS:
        variant = URBAN_POLICY_VARIANTS[department].get(context)
        if variant is not None:
            return variant

    if department not in POLICY_DATA:
        return "Please contact the relevant government department for policy information."

    sentences = tokenize_sentences(POLICY_DATA[department])
    if not sentences:
        return "Please contact the relevant government department for policy information."

    vectorizer = TfidfVectorizer()
    corpus = [str(complaint_text)] + sentences
    tfidf_matrix = vectorizer.fit_transform(corpus)

    similarities = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    top_indices = np.argsort(-similarities)[:3]

    top_sentences = [f"{sentences[idx]}." for idx in top_indices]
    return " ".join(top_sentences)


# PART 4 — Batch summarizer
def batch_summarize(complaints: list[str], departments: list[str]) -> list[str]:
    """Summarize relevant policy rules for each (complaint, department) pair."""
    return [
        summarize_policy(dept, complaint_text=complaint)
        for complaint, dept in zip(complaints, departments)
    ]


# PART 5 — Main test block
if __name__ == "__main__":
    test_cases = [
        ("No water supply in my area for 5 days", "Ministry of Jal Shakti"),
        ("Electricity wire loose and dangerous in our street", "Ministry of Power"),
        (
            "Road has big potholes since months nobody is fixing",
            "Ministry of Road Transport and Highways",
        ),
        (
            "Ration shop not opening on time",
            "Ministry of Consumer Affairs, Food and Public Distribution",
        ),
        ("PF withdrawal pending for 2 weeks", "Ministry of Labour and Employment"),
    ]

    print("=" * 72)
    print("CIVIC VOICE — POLICY SUMMARIZATION TEST")
    print("=" * 72)

    for idx, (complaint, dept) in enumerate(test_cases, 1):
        summary = summarize_policy(dept, complaint_text=complaint)
        print(f"\nTest Case {idx}")
        print(f"Complaint:      {complaint}")
        print(f"Department:     {dept}")
        print(f"Policy Summary: {summary}")
