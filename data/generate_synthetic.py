import os
import random
import pandas as pd

DEPARTMENT_TEMPLATES = {
    "Ministry of Labour and Employment": {
        "subcategories": [
            "PF withdrawal delay - final settlement not done",
            "Transfer of PF account pending - Form 13 not processed",
            "Pension settlement delay - family pension not released",
            "EPFO not responding to grievance filed online",
            "PF amount settled but not credited to bank account",
            "ESI card not issued despite registration",
            "Minimum wages not paid by employer",
            "Unpaid salary complaint against company"
        ]
    },
    "Ministry of Finance": {
        "subcategories": [
            "Income tax return not processed for months",
            "PAN card not issued despite application",
            "Income tax refund not credited to account",
            "Bank account frozen without notice",
            "Fraud in bank account - unauthorized deduction",
            "Credit card fraud - unauthorized transaction",
            "Loan application rejected without reason",
            "Mudra loan disbursement delayed",
            "Misbehaviour by bank staff at branch",
            "ATM not working - card swallowed"
        ]
    },
    "Ministry of Agriculture and Farmers Welfare": {
        "subcategories": [
            "PMKISAN installment stopped after few payments",
            "PMKISAN amount not credited to correct account",
            "Crop insurance claim not settled after flood",
            "KCC agriculture loan application rejected",
            "Fertilizer not available at fair price shop",
            "Seeds supplied were of poor quality",
            "Pradhan Mantri Fasal Bima Yojana claim pending",
            "Agricultural advisory visit not scheduled"
        ]
    },
    "Ministry of Railways": {
        "subcategories": [
            "Train ticket refund not processed after cancellation",
            "Train consistently running late by hours",
            "Railway retiring room booking refund not given",
            "Pension not disbursed to retired railway employee",
            "Corruption by railway ticketing officer",
            "Train stoppage request at our station ignored",
            "Overcrowding in sleeper coach unbearable",
            "Railway land encroachment not addressed"
        ]
    },
    "Ministry of External Affairs": {
        "subcategories": [
            "Passport application delayed for months - no update",
            "Passport application put on hold without reason",
            "Extra documents demanded by passport office staff",
            "Police verification for passport pending for weeks",
            "Passport office not responding to calls or emails",
            "Change of name in passport not processed",
            "Appointment not available at passport seva kendra",
            "Passport dispatched but not received"
        ]
    },
    "Ministry of Road Transport and Highways": {
        "subcategories": [
            "National highway pothole causing accidents - no action",
            "Road divider broken for months nobody repaired",
            "Driving licence application stuck online",
            "Vehicle registration certificate not issued",
            "Highway toll booth overcharging vehicles",
            "Road accident blackspot not fixed despite complaints",
            "Street lights on highway not working",
            "Illegal encroachment on road divider not removed"
        ]
    },
    "Ministry of Housing and Urban Affairs": {
        "subcategories": [
            "PMAY housing scheme amount not released",
            "Municipal garbage not collected for weeks",
            "Drainage overflow in colony causing disease",
            "Birth certificate not issued by municipality",
            "Death certificate application pending for months",
            "Property tax paid but receipt not issued",
            "Illegal construction near my house not stopped",
            "Street lights not working in our area"
        ]
    },
    "Ministry of Health and Family Welfare": {
        "subcategories": [
            "Ayushman Bharat card not working at hospital",
            "Government hospital medicine not available",
            "Doctor absent from primary health centre",
            "Vaccination camp cancelled without notice",
            "CGHS card not issued despite application",
            "Medical reimbursement claim pending for months",
            "Food adulteration complaint not investigated",
            "Drug quality complaint at government hospital"
        ]
    },
    "Ministry of Jal Shakti": {
        "subcategories": [
            "No water supply in area for many days",
            "Jal Jeevan Mission tap connection not given",
            "Water pipeline broken leaking for weeks",
            "Illegal water connection causing low pressure",
            "Water quality very poor causing illness",
            "Water tanker not arriving despite complaint",
            "Borewell not repaired despite multiple complaints",
            "Water supply announced schedule not followed"
        ]
    },
    "Ministry of Power": {
        "subcategories": [
            "Electricity wire loose hanging dangerously on street",
            "Power outage for more than 24 hours no response",
            "Electricity bill very high incorrect meter reading",
            "New electricity connection application pending",
            "Transformer burnt not replaced for weeks",
            "Electricity meter not working but bill generated",
            "Power cut during exam time affecting students",
            "Electrical safety hazard reported but not fixed"
        ]
    },
    "Ministry of Consumer Affairs, Food and Public Distribution": {
        "subcategories": [
            "Ration shop not opening at scheduled time",
            "Ration not given despite valid ration card",
            "Ration dealer demanding extra money for grain",
            "New ration card application pending for months",
            "Name not added to ration card despite application",
            "Public distribution system grain quality very poor",
            "Consumer complaint against company not addressed",
            "Weighing scale fraud at ration shop"
        ]
    },
    "Ministry of Communications": {
        "subcategories": [
            "Mobile number portability request blocked by operator",
            "Broadband billing incorrect despite complaint",
            "Mobile SIM deactivated without reason",
            "Internet speed much lower than committed plan",
            "Spam calls despite DND registration",
            "Landline telephone dead for weeks no repair",
            "5G coverage not available in area",
            "Post office registered letter not delivered"
        ]
    },
    "Ministry of Home Affairs": {
        "subcategories": [
            "FIR not registered by police despite complaint",
            "Police not taking action on harassment complaint",
            "Eve teasing complaint ignored by local police",
            "Corruption by police officer demanding bribe",
            "Missing person complaint not investigated",
            "Domestic violence complaint not addressed",
            "Noise pollution complaint ignored by police",
            "Illegal arms trade reported but no action taken"
        ]
    },
    "Ministry of Education": {
        "subcategories": [
            "Scholarship amount not credited to student account",
            "Teacher absent from government school regularly",
            "Mid day meal not served properly in school",
            "School building in dangerous condition needs repair",
            "College affiliation issue blocking admission",
            "Examination result not declared on time",
            "Educational certificate not issued by university",
            "Right to education complaint against private school"
        ]
    },
    "Ministry of Rural Development": {
        "subcategories": [
            "MGNREGA wages not paid for work completed",
            "PMGSY road not constructed despite funds released",
            "Land records showing wrong owner name",
            "Patta land record dispute not resolved",
            "BPL list name missing despite eligibility",
            "Pradhan Mantri Gram Sadak Yojana road quality poor",
            "Rural development scheme funds misappropriated",
            "Land acquisition compensation not paid"
        ]
    },
    "Ministry of Personnel, Public Grievances and Pensions": {
        "subcategories": [
            "Corruption complaint against government officer",
            "Pension not released after retirement",
            "Service matter grievance not addressed by department",
            "Transfer order unjust please review",
            "Promotion delayed despite seniority and eligibility",
            "Bribery demand by government employee",
            "CPGRAMS complaint closed without resolution",
            "Whistleblower complaint not investigated"
        ]
    },
    "Ministry of Social Justice and Empowerment": {
        "subcategories": [
            "Scholarship for SC ST students not released",
            "Disability certificate not issued despite application",
            "Pension for elderly not credited this month",
            "Caste certificate application pending for months",
            "Social welfare scheme benefit not received",
            "Discrimination at government office reported",
            "Post matric scholarship amount incorrect",
            "Reservation benefit denied at government job"
        ]
    },
    "Ministry of Skill Development and Entrepreneurship": {
        "subcategories": [
            "Pradhan Mantri Kaushal Vikas Yojana certificate not given",
            "Skill development training center closed suddenly",
            "PMKVY stipend not credited to account",
            "Placement not provided after skill training completion",
            "Skill training quality very poor please investigate",
            "Online skill course portal not working",
            "MUDRA loan for skill enterprise not sanctioned",
            "ITI admission process not transparent"
        ]
    },
    "Ministry of Women and Child Development": {
        "subcategories": [
            "Anganwadi center not functioning properly",
            "Maternity benefit scheme amount not received",
            "POSHAN Abhiyaan nutrition not provided",
            "Child labour complaint not investigated",
            "Domestic violence shelter home complaint",
            "Beti Bachao Beti Padhao scheme benefit denied",
            "ICDS services not available in village",
            "One Stop Centre not responding to victim"
        ]
    },
    "Ministry of Tribal Affairs": {
        "subcategories": [
            "Forest rights certificate not issued to tribal family",
            "Tribal scholarship not released this year",
            "Tribal land encroachment by outsiders not stopped",
            "Van Dhan Vikas Kendra not operational",
            "Tribal welfare hostel conditions very poor",
            "Eklavya school admission process not fair",
            "Tribal area development funds not utilized",
            "Displacement from forest land without compensation"
        ]
    },
    "Ministry of Minority Affairs": {
        "subcategories": [
            "Minority scholarship application rejected without reason",
            "Waqf board property encroachment complaint",
            "Haj pilgrimage application issue not resolved",
            "Pre matric scholarship for minority students pending",
            "Maulana Azad fellowship not released",
            "Minority welfare scheme benefit not received",
            "Religious minority discrimination complaint",
            "Pradhan Mantri Jan Vikas Karyakram not implemented"
        ]
    },
    "Ministry of AYUSH": {
        "subcategories": [
            "Ayurvedic government hospital medicine not available",
            "AYUSH practitioner fake certificate complaint",
            "Yoga certification course fee fraud",
            "AYUSH product quality complaint",
            "Government homeopathy dispensary closed",
            "Naturopathy treatment claim rejected by insurance",
            "AYUSH hospital staff misbehaviour complaint",
            "Fake ayurvedic medicine sold in market"
        ]
    },
    "Ministry of Civil Aviation": {
        "subcategories": [
            "Flight cancelled refund not given by airline",
            "Airline lost my baggage no compensation",
            "Flight delayed many hours no information given",
            "Airline overbooking denied boarding without compensation",
            "Airport security misbehaviour complaint",
            "DGCA complaint against airline not addressed",
            "Ticket price too high please investigate",
            "Helicopter service cancelled stranding passengers"
        ]
    },
    "Ministry of Petroleum and Natural Gas": {
        "subcategories": [
            "LPG subsidy not credited to bank account",
            "LPG cylinder not delivered despite booking",
            "LPG distributor demanding extra money",
            "Petrol pump short measurement complaint",
            "New LPG connection application pending",
            "LPG cylinder quality issue leaking",
            "PMUY Ujjwala Yojana connection not given",
            "CNG station not available in area"
        ]
    },
    "Ministry of Ports Shipping and Waterways": {
        "subcategories": [
            "Port clearance delayed causing cargo loss",
            "Ferry service cancelled stranding passengers",
            "Port authority corrupt officer demanding bribe",
            "Inland waterway transport complaint",
            "Fishing vessel license not issued",
            "Coastal shipping complaint against company",
            "Port pollution complaint not addressed",
            "Seafarer document delay complaint"
        ]
    },
    "Ministry of Defence": {
        "subcategories": [
            "Ex-serviceman pension not released on time",
            "ECHS medical card not working at empanelled hospital",
            "Disability pension not enhanced as per rules",
            "War widow pension stopped without reason",
            "Canteen Smart Card not issued to veteran",
            "Defence land encroachment complaint",
            "Army recruitment process corruption complaint",
            "Defence colony maintenance very poor"
        ]
    },
    "Ministry of Coal": {
        "subcategories": [
            "Coal mine pollution affecting nearby village",
            "Coal dust causing respiratory problems in area",
            "Coal mine safety violation complaint",
            "Land acquisition for coal mine compensation pending",
            "Coal supply shortage to power plant",
            "Illegal coal mining complaint not investigated",
            "Coal mine worker safety equipment not provided",
            "Environmental clearance violation by coal company"
        ]
    },
    "Ministry of Mines": {
        "subcategories": [
            "Illegal sand mining in river not stopped",
            "Mining company not paying royalty to locals",
            "Mining dust pollution in village complaint",
            "Stone quarry blasting causing house damage",
            "Mining lease corruption complaint",
            "Mineral rich land grabbed by company illegally",
            "Mine safety standards not followed",
            "Environmental damage by mining not compensated"
        ]
    },
    "Ministry of Steel": {
        "subcategories": [
            "Steel plant pollution affecting nearby residents",
            "Steel company not paying workers properly",
            "Steel plant safety accident not investigated",
            "SAIL employee service matter grievance",
            "Steel plant environmental compliance violation",
            "Quality complaint against government steel supplier",
            "Steel plant expansion displacement not compensated",
            "RINL employee pension complaint"
        ]
    },
    "Ministry of New and Renewable Energy": {
        "subcategories": [
            "Solar panel subsidy not received despite application",
            "PM Kusum solar pump not installed in farm",
            "Solar power plant not commissioned after payment",
            "Wind energy project land compensation pending",
            "Rooftop solar net metering not approved",
            "Solar panel installation fraud by company",
            "Renewable energy certificate not issued",
            "EV charging station not working in area"
        ]
    },
    "Ministry of Environment Forest and Climate Change": {
        "subcategories": [
            "Factory releasing untreated effluent in river",
            "Air pollution from industrial unit complaint",
            "Illegal tree cutting in forest area",
            "Plastic waste burning in area causing pollution",
            "Environmental clearance violation by company",
            "Noise pollution from factory beyond limit",
            "Groundwater contamination complaint",
            "Wildlife sanctuary encroachment complaint"
        ]
    },
    "Ministry of Textiles": {
        "subcategories": [
            "Handloom weaver subsidy not released",
            "PMEGP textile unit loan not sanctioned",
            "Textile park allotment process not transparent",
            "Powerloom worker wages complaint",
            "Silk board scheme benefit not received",
            "Khadi and village industry complaint",
            "Textile export subsidy not credited",
            "Jute mill worker welfare complaint"
        ]
    },
    "Ministry of Tourism": {
        "subcategories": [
            "Tourist site maintenance very poor condition",
            "Tourist guide fraud complaint",
            "Hotel overcharging tourists complaint",
            "Pilgrim facilities at religious site inadequate",
            "Tourism scheme fund misuse complaint",
            "Heritage site encroachment complaint",
            "Adventure tourism operator safety violation",
            "Tourism ministry approved project stalled"
        ]
    },
    "Ministry of Culture": {
        "subcategories": [
            "Cultural heritage site damaged not restored",
            "Artist grant not released by Sangeet Natak Akademi",
            "Lalit Kala Akademi scholarship not paid",
            "Archaeological site excavation complaint",
            "Cultural event fund misappropriation",
            "Museum artifact missing complaint",
            "Cultural organization registration issue",
            "ASI protected monument encroachment"
        ]
    },
    "Ministry of Information and Broadcasting": {
        "subcategories": [
            "Cable operator overcharging subscribers",
            "DTH service provider fraud complaint",
            "Fake news spreading on TV channel",
            "Radio frequency interference complaint",
            "Press freedom violation complaint",
            "Film certification delay complaint",
            "Advertisement misleading consumers",
            "OTT platform content compliance complaint"
        ]
    },
    "Ministry of Electronics and Information Technology": {
        "subcategories": [
            "DigiLocker documents not accessible",
            "UMANG app not working properly",
            "Government website not accessible",
            "Digital payment failure refund not received",
            "Aadhaar OTP not received",
            "CSC center operator fraud complaint",
            "Cyber crime complaint not registered",
            "Online fraud through government portal"
        ]
    },
    "Ministry of Commerce and Industry": {
        "subcategories": [
            "Export incentive not released to exporter",
            "Import duty overcharged at customs",
            "Trade mark registration delayed",
            "Patent application stuck for years",
            "SEZ unit complaint not addressed",
            "BIS quality certification complaint",
            "Startup India recognition delayed",
            "FDI approval process very slow"
        ]
    },
    "Ministry of Micro Small and Medium Enterprises": {
        "subcategories": [
            "Udyam registration certificate not issued",
            "MSME loan subsidy not released",
            "Government tender payment to MSME delayed",
            "KVIC loan application rejected unfairly",
            "MSME cluster development scheme not implemented",
            "Technology upgradation fund scheme delay",
            "MSME Samadhaan portal complaint not resolved",
            "Prime Minister Employment Generation Programme fraud"
        ]
    },
    "Ministry of Panchayati Raj": {
        "subcategories": [
            "Panchayat fund misappropriation complaint",
            "Gram Panchayat election process irregularity",
            "MGNREGA work not given in village",
            "Panchayat development scheme stalled",
            "Gram Pradhan corruption complaint",
            "Panchayat water tank not constructed",
            "Village road built with poor quality material",
            "Pradhan absent from panchayat office always"
        ]
    },
    "Ministry of Fisheries Animal Husbandry and Dairying": {
        "subcategories": [
            "Fishermen boat subsidy not released",
            "Fish processing unit license not issued",
            "Cattle vaccination camp cancelled",
            "Animal husbandry loan application pending",
            "Dairy cooperative payment delayed to farmers",
            "Fish market auction corruption complaint",
            "Poultry disease outbreak not controlled",
            "Animal feed subsidy scheme not reaching farmers"
        ]
    },
    "Ministry of Food Processing Industries": {
        "subcategories": [
            "Food processing unit FSSAI license delay",
            "PLI scheme food industry application rejected",
            "Cold storage subsidy not released",
            "Food park project stalled complaint",
            "Food safety violation by company",
            "Pradhan Mantri Kisan Sampada Yojana complaint",
            "Food adulteration complaint",
            "Mega food park construction quality poor"
        ]
    },
    "Ministry of Science and Technology": {
        "subcategories": [
            "Research grant not released to scientist",
            "DST scholarship for PhD student delayed",
            "Science laboratory equipment not procured",
            "Technology startup incubation fund delayed",
            "Scientific instrument import delay",
            "National science award process not transparent",
            "Research institution funding cut complaint",
            "CSIR patent filing process very slow"
        ]
    },
    "Ministry of Earth Sciences": {
        "subcategories": [
            "Weather forecast alert not received in time",
            "Flood warning not given to our district",
            "Earthquake monitoring station not functional",
            "Cyclone evacuation not organized properly",
            "IMD weather data not accurate complaint",
            "Oceanographic survey affecting fishermen",
            "Climate data not shared with researchers",
            "Tsunami warning system not working"
        ]
    },
    "Ministry of Statistics and Programme Implementation": {
        "subcategories": [
            "Census data collection harassment complaint",
            "MPLADS fund not utilized properly",
            "Member of Parliament funds misused complaint",
            "Statistical survey team harassment complaint",
            "Economic census data error complaint",
            "National sample survey inconvenience complaint",
            "MP LAD project stalled complaint",
            "Government scheme monitoring data wrong"
        ]
    },
    "Ministry of Law and Justice": {
        "subcategories": [
            "Legal aid not provided to poor litigant",
            "Court case not transferred despite order",
            "Lokayukta complaint not investigated",
            "Legal Services Authority not responding",
            "Court fee refund not issued",
            "Mediation center not functional",
            "Public prosecutor misconduct complaint",
            "Legal document attestation delayed"
        ]
    },
    "Ministry of Parliamentary Affairs": {
        "subcategories": [
            "Parliament question not addressed properly",
            "MP constituency fund complaint",
            "Legislative process complaint",
            "Parliament committee recommendation not implemented",
            "MP grievance redressal camp not organized",
            "Inter-state boundary dispute complaint",
            "Parliamentary petition not responded",
            "MP local area development scheme delayed"
        ]
    },
    "Ministry of Cooperation": {
        "subcategories": [
            "Cooperative society funds misappropriated",
            "Cooperative bank loan not sanctioned",
            "Cooperative society election fraud complaint",
            "PACS credit cooperative complaint",
            "Cooperative dairy payment delayed to members",
            "Sugar cooperative factory dues not paid",
            "Cooperative housing society maintenance complaint",
            "Multi state cooperative society registration delay"
        ]
    },
    "Department of Space": {
        "subcategories": [
            "ISRO vendor payment delayed for months",
            "Space technology license application pending",
            "Satellite data access complaint from researcher",
            "ISRO employee service matter complaint",
            "Remote sensing data not provided despite request",
            "Space startup incubation complaint",
            "Geographic information system data complaint",
            "Satellite communication license delay"
        ]
    },
    "Department of Atomic Energy": {
        "subcategories": [
            "Nuclear plant radiation safety complaint from nearby village",
            "Atomic energy employee pension complaint",
            "DAE vendor payment delayed",
            "Nuclear waste disposal safety concern",
            "Atomic energy residential colony maintenance poor",
            "BARC employee service matter grievance",
            "Radiation monitoring device not functioning",
            "Nuclear plant construction affecting local water supply"
        ]
    },
    "Prime Minister's Office": {
        "subcategories": [
            "Inter-ministry complaint not coordinated",
            "PRAGATI complaint not addressed by ministry",
            "PM relief fund application not processed",
            "Important national issue complaint to PMO",
            "Long pending grievance across multiple departments",
            "Chief Minister complaint forwarded to PMO",
            "National emergency complaint to PMO",
            "Scheme implementation failure across states"
        ]
    }
}

ADDITIONAL_DEPARTMENTS = {
    "Department of Posts": {
        "subcategories": [
            "Registered letter not delivered for weeks",
            "Speed post parcel lost by post office",
            "Money order not delivered to recipient",
            "Post office savings account passbook not updated",
            "India Post payment bank transaction failed",
            "Postal life insurance claim not settled",
            "Stamp collection complaint at post office",
            "Post office staff rude and unhelpful"
        ]
    },
    "Department of Telecommunications": {
        "subcategories": [
            "Mobile number portability request rejected",
            "Telecom company not responding to complaint",
            "Internet broadband speed very slow",
            "Landline connection dead for weeks",
            "Spam calls despite DND registration",
            "Mobile tower radiation complaint from residents",
            "Prepaid recharge amount deducted but not credited",
            "5G service not available despite announcement"
        ]
    },
    "Department of Revenue": {
        "subcategories": [
            "Income tax demand notice received incorrectly",
            "GST refund not processed for months",
            "Customs duty overcharged at airport",
            "Tax evasion complaint not investigated",
            "Income tax officer demanding bribe",
            "PAN Aadhaar linking issue not resolved",
            "Tax return processing delayed beyond limit",
            "Excise duty complaint against manufacturer"
        ]
    },
    "Department of Financial Services (Insurance)": {
        "subcategories": [
            "Insurance claim rejected without valid reason",
            "Life insurance policy maturity amount not paid",
            "Health insurance cashless facility denied",
            "Vehicle insurance claim settlement delayed",
            "PMJJBY life insurance claim not settled",
            "Pradhan Mantri Suraksha Bima Yojana claim pending",
            "Insurance company agent fraud complaint",
            "Policy surrender value not paid correctly"
        ]
    },
    "Department of Pension and Pensioners Welfare": {
        "subcategories": [
            "Pension not started after retirement",
            "Family pension not released after employee death",
            "Pension arrears not paid for months",
            "Pension amount incorrectly calculated",
            "GPF amount not paid after retirement",
            "Gratuity payment delayed beyond limit",
            "Pension revision not done as per rules",
            "DCRG not settled after superannuation"
        ]
    },
    "Department of School Education and Literacy": {
        "subcategories": [
            "Scholarship not released to meritorious student",
            "Teacher transfer leaving school without staff",
            "Mid day meal quality very poor in government school",
            "School building unsafe for children",
            "Free textbooks not distributed on time",
            "Sarva Shiksha Abhiyan funds misused",
            "RTE admission denied to poor child",
            "Government school lacking basic facilities"
        ]
    },
    "Department of Higher Education": {
        "subcategories": [
            "University degree certificate not issued",
            "College affiliation cancelled affecting students",
            "Central university admission process not transparent",
            "NTA exam technical issue affecting candidates",
            "UGC fellowship amount not released",
            "College fee refund not given after leaving",
            "Deemed university fee overcharging complaint",
            "PhD thesis evaluation delayed for years"
        ]
    },
    "Department of Health Research": {
        "subcategories": [
            "ICMR research grant not released",
            "Clinical trial complaint not investigated",
            "Medical research institute service complaint",
            "AIIMS research scholarship delayed",
            "Drug trial safety violation complaint",
            "Medical device quality complaint",
            "Public health research data not shared",
            "Biomedical research institute complaint"
        ]
    },
    "Department of Pharmaceuticals": {
        "subcategories": [
            "Medicine price higher than MRP complaint",
            "Spurious drug sold in market complaint",
            "Jan Aushadhi store medicine not available",
            "Pharmaceutical company overcharging hospitals",
            "Drug quality complaint to CDSCO",
            "Medicine shortage at government hospital",
            "Drug manufacturing unit safety complaint",
            "Pharmacy license fraud complaint",
            "Essential medicine price control violation",
            "Jan Aushadhi kendra not stocking medicines",
            "Pharmaceutical export license complaint",
            "Drug price revision not implemented",
            "Generic medicine quality complaint",
            "Pharmacy regulatory complaint",
            "Medical device import complaint",
            "Pharma company overcharging complaint"
        ]
    },
    "Department of Agriculture Research and Education": {
        "subcategories": [
            "ICAR research station not helping farmers",
            "Agricultural university admission complaint",
            "Krishi Vigyan Kendra not functional",
            "Farm research grant not released",
            "New crop variety seeds not available",
            "Agricultural technology transfer complaint",
            "Soil testing laboratory not working",
            "Farm mechanization scheme benefit not received"
        ]
    },
    "Department of Animal Husbandry and Dairying": {
        "subcategories": [
            "Cattle vaccination not done in village",
            "Animal disease outbreak not controlled",
            "Dairy farmer subsidy not released",
            "Veterinary doctor absent from dispensary",
            "Foot and mouth disease spread not stopped",
            "Cattle insurance claim not settled",
            "Animal feed adulteration complaint",
            "Goat sheep breeding scheme not implemented"
        ]
    },
    "Department of Fisheries": {
        "subcategories": [
            "Fishermen boat subsidy not sanctioned",
            "Fishing license application pending",
            "Fish seed not supplied to fish farmers",
            "Marine fishermen welfare scheme not implemented",
            "Fishing vessel insurance not available",
            "Prawn shrimp disease outbreak not controlled",
            "Fish market auction corruption complaint",
            "Fishermen accidental death compensation not paid"
        ]
    },
    "Department of Food and Public Distribution": {
        "subcategories": [
            "Ration card not issued despite application",
            "PDS ration not available at fair price shop",
            "Ration shop dealer black market complaint",
            "Food grain quality very poor in PDS",
            "Name removed from ration card wrongly",
            "One nation one ration card not working",
            "FCI godown food grain wastage complaint",
            "Essential commodity price control violation"
        ]
    },
    "Department of Consumer Affairs": {
        "subcategories": [
            "Consumer forum complaint not resolved",
            "Company not replacing defective product",
            "Service provider overcharging consumers",
            "E-commerce return refund not processed",
            "Food adulteration complaint to consumer court",
            "Misleading advertisement complaint",
            "Real estate developer fraud complaint",
            "Consumer helpline 1800 not responding"
        ]
    },
    "Department of Drinking Water and Sanitation": {
        "subcategories": [
            "Swachh Bharat toilet construction not done",
            "Jal Jeevan Mission water connection pending",
            "Piped water supply contaminated with sewage",
            "Open defecation not stopped in village",
            "Toilet construction money taken but not built",
            "Water quality testing not done in village",
            "Rural sanitation scheme funds misused",
            "Hand pump not repaired for months"
        ]
    },
    "Department of Land Resources": {
        "subcategories": [
            "Land record digitization error complaint",
            "Watershed development scheme not implemented",
            "Degraded land restoration scheme pending",
            "Land ceiling violation not investigated",
            "Bhulekh land record portal error",
            "Common land encroachment not stopped",
            "Land consolidation scheme complaint",
            "Soil conservation scheme benefit not received"
        ]
    },
    "Department of Rural Development": {
        "subcategories": [
            "MGNREGA work not provided despite demand",
            "PMAY Gramin house not constructed",
            "Gram Panchayat funds misappropriated",
            "BPL survey irregularity complaint",
            "NSAP social security pension not received",
            "Pradhan Mantri Gram Sadak Yojana road quality poor",
            "Aajeevika livelihood mission complaint",
            "DRDA scheme implementation failure"
        ]
    },
    "Department of Economic Affairs": {
        "subcategories": [
            "Infrastructure project land acquisition complaint",
            "PPP project environmental violation",
            "Gold bond scheme payment not received",
            "Sovereign gold bond interest not credited",
            "Infrastructure investment trust complaint",
            "Economic zone development affecting locals",
            "Public private partnership dispute complaint",
            "Capital market regulatory complaint"
        ]
    },
    "Department of Expenditure": {
        "subcategories": [
            "Central government scheme fund not released",
            "Pay revision not implemented for employees",
            "7th pay commission arrears not paid",
            "Contingency fund misuse complaint",
            "Central sector scheme payment delayed",
            "Finance commission award not implemented",
            "Government contractor payment not released",
            "Central assistance to state scheme delayed"
        ]
    },
    "Department of Investment and Public Asset Management": {
        "subcategories": [
            "PSU disinvestment affecting employees complaint",
            "Government property encroachment complaint",
            "Public sector unit employee complaint",
            "Strategic disinvestment process complaint",
            "Government asset misuse complaint",
            "PSU worker rights violation complaint",
            "Privatization affecting service quality complaint",
            "Government land allotment irregularity"
        ]
    },
    "Department of Personnel and Training": {
        "subcategories": [
            "UPSC exam process irregularity complaint",
            "SSC recruitment fraud complaint",
            "Government job reservation not implemented",
            "IAS IPS training complaint",
            "Central government transfer policy violation",
            "Departmental promotion committee complaint",
            "Service record discrepancy complaint",
            "Central staffing scheme complaint"
        ]
    },
    "Department of Administrative Reforms and Public Grievances": {
        "subcategories": [
            "CPGRAMS complaint not resolved for months",
            "Government service delivery complaint",
            "Citizens charter violation complaint",
            "e-Governance service not working",
            "RTI response not given within 30 days",
            "Public grievance officer not responding",
            "Government portal technical issue",
            "Administrative reform complaint to DARPG"
        ]
    },
    "Department of Legal Affairs": {
        "subcategories": [
            "Government legal aid not provided",
            "Lok Adalat case not resolved",
            "Legal document attestation delayed",
            "Government counsel misconduct complaint",
            "Public interest litigation support denied",
            "Arbitration process complaint",
            "Government contract dispute complaint",
            "Law officer bribery complaint"
        ]
    },
    "Department of Justice": {
        "subcategories": [
            "Fast track court not established in district",
            "Victim compensation not paid",
            "Legal services authority not responding",
            "Witness protection scheme not implemented",
            "Judicial infrastructure complaint",
            "Legal aid clinic not functional",
            "Court appointed advocate misconduct",
            "Compensation to crime victims delayed"
        ]
    },
    "Department of Border Management": {
        "subcategories": [
            "Border area development scheme not implemented",
            "Border fencing affecting farmers complaint",
            "Border trade restriction complaint",
            "VIBGYOR scheme benefit not received",
            "Border village infrastructure complaint",
            "Cross border river water dispute",
            "Border area residents identity document complaint",
            "Border security force complaint"
        ]
    },
    "Department of Internal Security": {
        "subcategories": [
            "CAPF personnel service complaint",
            "Central police organisation complaint",
            "Internal security scheme complaint",
            "CRPF BSF CISF personnel welfare complaint",
            "Anti naxal operation area complaint",
            "Left wing extremism district complaint",
            "Central armed police force pension complaint",
            "Security clearance delay complaint"
        ]
    },
    "Department of States": {
        "subcategories": [
            "Inter state boundary dispute complaint",
            "State reorganisation claim complaint",
            "Centre state relations complaint",
            "State government scheme complaint to centre",
            "Special category state benefit complaint",
            "Union territory administration complaint",
            "State list subject complaint to central",
            "Concurrent list dispute resolution complaint"
        ]
    },
    "Department of Defence Finance": {
        "subcategories": [
            "Defence pension payment delayed",
            "Military service pay arrears not paid",
            "Defence employee medical reimbursement pending",
            "Ex serviceman financial benefit complaint",
            "Defence accounts department error complaint",
            "Military leave encashment not paid",
            "CDA pension calculation error complaint",
            "Defence ministry financial irregularity complaint"
        ]
    },
    "Department of Defence Production": {
        "subcategories": [
            "Defence contractor payment delayed",
            "Ordnance factory worker complaint",
            "Defence production unit safety violation",
            "Make in India defence order complaint",
            "DRDO technology transfer complaint",
            "Defence manufacturing license complaint",
            "Ordnance depot complaint",
            "Defence public sector undertaking complaint"
        ]
    },
    "Department of Defence Research and Development": {
        "subcategories": [
            "DRDO scientist service complaint",
            "Defence research grant not released",
            "DRDO contractor payment pending",
            "Defence laboratory safety complaint",
            "Technology development fund complaint",
            "DRDO recruitment process complaint",
            "Defence research institute complaint",
            "Strategic technology complaint"
        ]
    },
    "Department of Military Affairs": {
        "subcategories": [
            "Agnipath scheme complaint",
            "Army recruitment rally complaint",
            "Military cantonment encroachment complaint",
            "Army hospital service complaint",
            "Military family welfare complaint",
            "Regimental regimental center complaint",
            "Army school admission complaint",
            "CSD canteen service complaint"
        ]
    },
    "Department of Ex Servicemen Welfare": {
        "subcategories": [
            "ECHS card not issued to veteran",
            "Ex serviceman pension stopped without reason",
            "War widow pension not enhanced",
            "Resettlement training not provided",
            "Sainik welfare complaint",
            "Zila Sainik Board complaint",
            "Ex serviceman employment not given",
            "Gallantry award pension not paid"
        ]
    },
    "Department of Science and Technology": {
        "subcategories": [
            "SERB research grant not released",
            "DST INSPIRE scholarship delayed",
            "Technology incubation fund complaint",
            "National science academy complaint",
            "TIFAC technology transfer complaint",
            "DST women scientist scheme complaint",
            "Science city project complaint",
            "Innovation and entrepreneurship grant complaint"
        ]
    },
    "Department of Scientific and Industrial Research": {
        "subcategories": [
            "CSIR laboratory service complaint",
            "Patent application process very slow",
            "CSIR technology license complaint",
            "Industrial research grant not released",
            "CSIR employee service complaint",
            "National laboratory equipment complaint",
            "CSIR spin off company complaint",
            "Technology development board complaint"
        ]
    },
    "Department of Biotechnology": {
        "subcategories": [
            "Biotech research grant not released",
            "DBT scholarship for researchers delayed",
            "Bioinformatics infrastructure complaint",
            "Biotechnology park complaint",
            "Biosafety committee complaint",
            "Bio pharma cluster complaint",
            "Genetic engineering approval complaint",
            "DBT BIRAC startup complaint"
        ]
    },
    "Department of Space": {
        "subcategories": [
            "ISRO vendor payment delayed",
            "Space startup IN-SPACe complaint",
            "Remote sensing data access complaint",
            "Satellite communication service complaint",
            "ISRO employee service complaint",
            "Space technology license complaint",
            "Geographic data complaint",
            "NSIL commercial launch complaint"
        ]
    },
    "Department of Atomic Energy": {
        "subcategories": [
            "Nuclear plant safety complaint from nearby residents",
            "Radiation safety violation complaint",
            "DAE employee service complaint",
            "Nuclear fuel supply complaint",
            "Atomic energy residential colony complaint",
            "BARC hospital service complaint",
            "Nuclear waste disposal complaint",
            "Uranium mining affecting locals complaint"
        ]
    },
    "Department of Chemicals and Petrochemicals": {
        "subcategories": [
            "Chemical factory pollution complaint",
            "Plastic waste management complaint",
            "Chemical industry safety violation",
            "Petrochemical plant environmental complaint",
            "Chemical import license delay",
            "Hazardous chemical transportation complaint",
            "Chemical manufacturing unit complaint",
            "Petroleum product adulteration complaint"
        ]
    },
    "Department of Fertilizers": {
        "subcategories": [
            "Urea fertilizer not available in market",
            "Fertilizer subsidy not passed to farmers",
            "Fertilizer quality complaint",
            "Fertilizer dealer black market complaint",
            "DBT fertilizer subsidy not credited",
            "Soil health card recommendation not followed",
            "Fertilizer distribution irregularity",
            "Neem coated urea not available"
        ]
    },
    "Department of Public Enterprises": {
        "subcategories": [
            "Central public sector enterprise complaint",
            "PSU board appointment irregularity",
            "Government company minority shareholder complaint",
            "PSU corporate governance complaint",
            "Central PSU employee rights complaint",
            "Government enterprise privatization complaint",
            "PSU wage revision not implemented",
            "Central undertaking transparency complaint"
        ]
    },
    "NITI Aayog": {
        "subcategories": [
            "Aspirational district scheme not implemented",
            "Policy implementation complaint to NITI",
            "Development index complaint",
            "Think tank recommendation not followed",
            "State development partnership complaint",
            "Sustainable development goal complaint",
            "Policy research grant complaint",
            "District development plan complaint"
        ]
    },
    "Department of Official Language": {
        "subcategories": [
            "Hindi not used in government office complaint",
            "Official language policy violation",
            "Hindi translation not provided complaint",
            "Rajbhasha implementation complaint",
            "Government form not available in Hindi",
            "Hindi officer not appointed in office",
            "Official language award complaint",
            "Regional language rights in central office"
        ]
    },
    "Legislative Department": {
        "subcategories": [
            "Central legislation implementation complaint",
            "Law gazette notification not published",
            "Legal drafting complaint",
            "Central act amendment complaint",
            "Legislative process transparency complaint",
            "Statutory body complaint",
            "Central ordinance implementation complaint",
            "Law commission recommendation complaint"
        ]
    },
    "Staff Selection Commission": {
        "subcategories": [
            "SSC exam paper leak complaint",
            "SSC result declaration delayed",
            "SSC document verification complaint",
            "SSC posting order not received",
            "SSC CGL CHSL exam process complaint",
            "SSC recruitment irregularity complaint",
            "SSC exam centre complaint",
            "SSC answer key dispute complaint"
        ]
    },
    "Ministry of Youth Affairs and Sports": {
        "subcategories": [
            "Khelo India scheme benefit not received",
            "Sports scholarship not released",
            "National sports academy admission complaint",
            "Nehru Yuva Kendra complaint",
            "Sports infrastructure not built",
            "National sports federation complaint",
            "Sports injury compensation not paid",
            "Youth welfare scheme not implemented"
        ]
    },
    "Ministry of Heavy Industries": {
        "subcategories": [
            "FAME EV subsidy not received",
            "Automotive industry complaint",
            "Heavy machinery import license delay",
            "Capital goods scheme complaint",
            "Automobile testing agency complaint",
            "Electric vehicle incentive complaint",
            "Heavy industry pollution complaint",
            "PSU heavy industry employee complaint"
        ]
    },
    "Ministry of Development of North Eastern Region": {
        "subcategories": [
            "North east development scheme not implemented",
            "NEC project stalled complaint",
            "DONER scheme fund not released",
            "North east infrastructure complaint",
            "Connectivity project delayed complaint",
            "North east scholarship not received",
            "Special package for north east complaint",
            "Act east policy implementation complaint"
        ]
    },
    "Cabinet Secretariat": {
        "subcategories": [
            "Inter ministry coordination complaint",
            "Cabinet decision not implemented",
            "National security complaint",
            "Cabinet secretariat service complaint",
            "Policy implementation failure complaint",
            "Inter departmental dispute complaint",
            "Government of India decision complaint",
            "Cabinet committee recommendation complaint"
        ]
    },
    "National Security Council Secretariat": {
        "subcategories": [
            "National security concern complaint",
            "Strategic affairs complaint",
            "Internal security coordination complaint",
            "Intelligence agency complaint",
            "Critical infrastructure security complaint",
            "Cyber security incident complaint",
            "Strategic asset safety complaint",
            "National security policy implementation complaint"
        ]
    }
}

for _dept_name, _dept_cfg in ADDITIONAL_DEPARTMENTS.items():
    if _dept_name in DEPARTMENT_TEMPLATES:
        existing_subs = DEPARTMENT_TEMPLATES[_dept_name]["subcategories"]
        merged_subs = list(dict.fromkeys(existing_subs + _dept_cfg["subcategories"]))
        DEPARTMENT_TEMPLATES[_dept_name]["subcategories"] = merged_subs
    else:
        DEPARTMENT_TEMPLATES[_dept_name] = _dept_cfg

LOCATION_SAMPLES = [
    "Lucknow, Uttar Pradesh", "Mumbai, Maharashtra", "Delhi",
    "Bangalore, Karnataka", "Chennai, Tamil Nadu", "Hyderabad, Telangana",
    "Kolkata, West Bengal", "Jaipur, Rajasthan", "Bhopal, Madhya Pradesh",
    "Patna, Bihar", "Ranchi, Jharkhand", "Bhubaneswar, Odisha",
    "Ahmedabad, Gujarat", "Pune, Maharashtra", "Coimbatore, Tamil Nadu",
    "Varanasi, Uttar Pradesh", "Indore, Madhya Pradesh", "Nagpur, Maharashtra",
    "Chandigarh", "Guwahati, Assam", "Dehradun, Uttarakhand",
    "Shimla, Himachal Pradesh", "Srinagar, Jammu & Kashmir"
]

PREFIXES = [
    "Respected Sir/Madam,",
    "Dear officer,",
    "Namaste Sir,",
    "To whomsoever it may concern,",
    "Respected authority,",
    "Sir/Madam,"
]

SUFFIXES = [
    "Kindly look into this matter urgently.",
    "Please take immediate action.",
    "I request your intervention in this matter.",
    "Kripya jald samadhan karein.",
    "Please help resolve this at the earliest.",
    "I am waiting for your response.",
    "Otherwise I will escalate this further.",
    "This is causing great hardship to my family."
]

TIME_EXPRESSIONS = [
    "since 3 months", "for the past 2 weeks", "since last month",
    "for 45 days now", "since 6 months", "for the past 3 weeks",
    "since 2 months", "for over a year now", "since last quarter"
]

BODY_TEMPLATES = [
    "I am writing from {location} regarding {subcat}. This issue has been pending {time_expr} with no proper resolution.",
    "In {location}, citizens are facing a serious issue: {subcat}. Despite repeated follow-ups {time_expr}, nothing has moved.",
    "My complaint from {location} is about {subcat}, which remains unresolved {time_expr} and has received no clear response.",
    "I want to report a grievance from {location} concerning {subcat}. We have been waiting {time_expr} without any update.",
    "We are residents of {location} and are suffering due to {subcat}. The problem is continuing {time_expr} and local officials have ignored our requests.",
    "From {location}, I am raising an issue regarding {subcat}. Even after submitting documents {time_expr}, no action has been taken.",
    "Yahan {location} mein {subcat} ki bahut badi dikkat chal rahi hai {time_expr}. Kai baar shikayat karne ke baad bhi koi sunwai nahi hui.",
    "Main {location} se shikayat kar raha hoon: {subcat}. Yeh samasya {time_expr} se chal rahi hai aur hum sab log bahut pareshaan hain.",
    "This grievance pertains to {location} where {subcat} has been affecting us {time_expr}. Multiple reminders to the concerned office yielded no result.",
    "I live in {location} and wish to highlight {subcat}. The matter has been stuck {time_expr} despite online grievance registration."
]


LOCAL_CIVIC_TRAINING_EXAMPLES = (
    "Unauthorized banners and hoardings put up across Kalyan without municipal permission",
    "Kalyan mein unauthorized banner aur boardings boht hain koi bhi aake laga deta hai",
    "Nagar nigam se bina permission hoardings laga rahe hain aur koi action nahi hota",
    "Illegal flex boards and advertising posters fixed to street poles in our ward",
    "Anyone is putting up unauthorized boards and banners around our neighborhood",
    "Municipal garbage collection skipped in our lane and waste piles up every day",
    "Nagar nigam is not collecting kachra from our mohalla",
    "Drainage overflow and blocked nali flooding homes in our colony",
    "Sewage is overflowing onto the public road in our ward",
    "Street lights are broken across our neighborhood and the municipal office has not repaired them",
    "Large potholes on our local city road have not been repaired",
    "Footpath encroachment is forcing pedestrians to walk in traffic",
    "The city corporation must remove stalls encroaching on the ward footpath",
    "Municipal officers have not cleared illegal vendors blocking a neighborhood sidewalk",
    "Footpaths in our colony are occupied by unauthorized roadside structures",
    "Illegal construction is blocking a public lane in our residential area",
    "The public park and community toilet in our locality are not maintained",
    "Door to door municipal garbage collection has stopped in our ward",
    "The city corporation has left heaps of household waste on the neighborhood street",
    "Municipal sanitation workers are not collecting waste from our residential colony",
    "The ward office has ignored repeated requests to clear garbage from the local market",
    "Our city park is overgrown and the municipal garden maintenance has been neglected",
    "Broken swings and unsafe play equipment in the public park need repair by the municipality",
    "The municipal corporation has not maintained the walking track and lights in our neighborhood park",
    "An unauthorized building is being constructed without approval from the municipal planning office",
    "A builder has added illegal floors without city corporation building permission",
    "The ward municipal office has not stopped construction that violates the approved building plan",
    "The internal road in our city colony has potholes and needs municipal repair",
    "The city ward road is damaged and the local corporation has not resurfaced it",
    "Blocked municipal stormwater drains are flooding our neighborhood during rain",
    "The city corporation has not repaired the broken sidewalk outside our residential area",
    "The municipal community toilet near our market is dirty and has no running water",
    "Our ward has no working street lamps and the city municipality has ignored repair requests",
    "Illegal advertising hoardings have been fixed to public poles without local authority approval",
)
LOCAL_CIVIC_TRAINING_TARGET = 480


def add_urgency_label(text: str) -> str:
    """Assign urgency level based on keyword rules."""
    text_lower = text.lower()
    critical_kw = [
        "death", "died", "accident", "emergency", "attack",
        "fire", "flood", "dangerous", "urgent", "life", "threat",
        "rape", "murder", "fatal", "suicide", "radiation"
    ]
    high_kw = [
        "pending", "delayed", "not working", "no response", "ignored",
        "waiting", "unresolved", "repeated", "harassment",
        "corruption", "fraud", "scam", "bribe", "weeks", "months",
        "overcharging", "misappropriated", "encroachment", "frozen"
    ]
    medium_kw = [
        "problem", "issue", "request", "please", "help",
        "complaint", "refund", "wrong", "inform", "regarding",
        "dikkat", "shikayat", "pareshaan"
    ]

    if any(kw in text_lower for kw in critical_kw):
        return "Critical"
    elif any(kw in text_lower for kw in high_kw):
        return "High"
    elif any(kw in text_lower for kw in medium_kw):
        return "Medium"
    else:
        return "Low"


def add_resolution_label(index: int) -> str:
    """Assign resolution speed label with a 30% Fast / 40% Medium / 30% Slow split."""
    rng = random.Random(index)
    r = rng.random()
    if r < 0.3:
        return "Fast"
    elif r < 0.7:
        return "Medium"
    else:
        return "Slow"


def build_complaint_text(subcat: str) -> str:
    """Build a synthetic complaint combining prefix, body template, location, time, and suffix."""
    prefix = random.choice(PREFIXES)
    location = random.choice(LOCATION_SAMPLES)
    time_expr = random.choice(TIME_EXPRESSIONS)
    suffix = random.choice(SUFFIXES)
    body_template = random.choice(BODY_TEMPLATES)
    subcat_phrase = subcat[0].lower() + subcat[1:] if subcat and not subcat[:2].isupper() else subcat
    body = body_template.format(location=location, subcat=subcat_phrase, time_expr=time_expr)
    return f"{prefix} {body} {suffix}"


def balance_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """Undersample departments > 500 to 500 and oversample departments < 300 to 300."""
    balanced_dfs = []
    for dept in df["department"].unique():
        dept_df = df[df["department"] == dept]
        count = len(dept_df)
        if count < 300:
            balanced_dfs.append(dept_df.sample(n=300, replace=True, random_state=42))
        elif count > 500:
            balanced_dfs.append(dept_df.sample(n=500, random_state=42))
        else:
            balanced_dfs.append(dept_df)

    balanced_df = pd.concat(balanced_dfs, ignore_index=True)
    return balanced_df.sample(frac=1, random_state=42).reset_index(drop=True)


def main():
    random.seed(42)
    target_per_dept = 150
    os.makedirs("data", exist_ok=True)
    synthetic_path = "data/synthetic_complaints.csv"

    if os.path.exists(synthetic_path):
        existing_syn = pd.read_csv(synthetic_path)
        existing_syn_depts = set(existing_syn["department"].unique())
        seen_texts = set(existing_syn["text"].astype(str))
        start_dept_idx = len(existing_syn_depts) + 1
        print(f"Existing synthetic_complaints.csv: {existing_syn.shape} ({len(existing_syn_depts)} departments)")
    else:
        existing_syn = pd.DataFrame(columns=["grievance_id", "text", "department", "urgency", "resolution"])
        existing_syn_depts = set()
        seen_texts = set()
        start_dept_idx = 1

    target_departments = [
        (dept, cfg) for dept, cfg in DEPARTMENT_TEMPLATES.items()
        if dept not in existing_syn_depts
    ]

    records = []
    for offset, (department, config) in enumerate(target_departments):
        dept_idx = start_dept_idx + offset
        subcategories = config["subcategories"]
        dept_count = 0
        subcat_cursor = 0

        while dept_count < target_per_dept:
            subcat = subcategories[subcat_cursor % len(subcategories)]
            subcat_cursor += 1
            text = build_complaint_text(subcat)
            if text in seen_texts:
                continue
            seen_texts.add(text)
            dept_count += 1
            records.append({
                "grievance_id": f"SYN_{dept_idx:03d}_{dept_count:03d}",
                "text": text,
                "department": department
            })

    local_training_rows = existing_syn[
        existing_syn["grievance_id"].astype(str).str.startswith("SYN_LOCAL_")
    ]
    for index in range(len(local_training_rows), LOCAL_CIVIC_TRAINING_TARGET):
        subcategory = LOCAL_CIVIC_TRAINING_EXAMPLES[
            index % len(LOCAL_CIVIC_TRAINING_EXAMPLES)
        ]
        while True:
            text = build_complaint_text(subcategory)
            if text not in seen_texts:
                seen_texts.add(text)
                break
        records.append({
            "grievance_id": f"SYN_LOCAL_{index + 1:04d}",
            "text": text,
            "department": "Ministry of Housing and Urban Affairs",
        })

    if records:
        new_df = pd.DataFrame(records)
        new_df["urgency"] = new_df["text"].apply(add_urgency_label)
        start_idx = len(existing_syn)
        new_df["resolution"] = [add_resolution_label(start_idx + i) for i in range(len(new_df))]
        new_df = new_df[["grievance_id", "text", "department", "urgency", "resolution"]]
        new_df = new_df.sample(frac=1, random_state=42).reset_index(drop=True)
        print(f"Generated new synthetic complaints: {new_df.shape} across {len(target_departments)} new departments")
        all_syn = pd.concat([existing_syn, new_df], ignore_index=True)
    else:
        print("No new departments to generate; all departments already exist in synthetic_complaints.csv")
        all_syn = existing_syn

    all_syn.to_csv(synthetic_path, index=False)
    print(f"Updated {synthetic_path}: {all_syn.shape} ({all_syn['department'].nunique()} departments)")
    print("\nSynthetic urgency distribution:")
    print(all_syn["urgency"].value_counts())
    print("\nSynthetic resolution distribution:")
    print(all_syn["resolution"].value_counts())

    clean_path = "data/cpgrams_clean.csv"
    if os.path.exists(clean_path):
        existing_clean = pd.read_csv(clean_path)
        print(f"\nExisting cpgrams_clean.csv shape: {existing_clean.shape}")
        combined = pd.concat([existing_clean, all_syn], ignore_index=True)
    else:
        combined = all_syn.copy()

    combined = combined.drop_duplicates(subset=["text"]).reset_index(drop=True)
    print(f"After deduplication: {combined.shape}")

    balanced = balance_dataset(combined)
    balanced.to_csv(clean_path, index=False)

    print(f"\nFinal balanced cpgrams_clean.csv shape: {balanced.shape}")
    print(f"Total unique departments: {balanced['department'].nunique()}")
    print("\nFinal urgency distribution:")
    print(balanced["urgency"].value_counts())
    print("\nFinal resolution distribution:")
    print(balanced["resolution"].value_counts())
    print("\nFinal department distribution:")
    print(balanced["department"].value_counts().to_string())


if __name__ == "__main__":
    main()
