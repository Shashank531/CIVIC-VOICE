# Dataset Documentation

## Source
CPGRAMS — Centralized Public Grievance Redress and Monitoring System
Government of India — pgportal.gov.in
Currently connects 92 Central Ministries, Departments and Organizations with 36 States/UTs

## Columns Used
| Column | Description | Used For |
|--------|-------------|----------|
| complaint_text | Raw citizen complaint | NLP input |
| department | Ministry/department label | Classification target |
| status | Resolved / Pending / Rejected | Resolution analysis |
| date_filed | Date complaint was submitted | Feature engineering |
| date_resolved | Date complaint was resolved | Resolution time calculation |

## All 93 Central Government Ministries & Departments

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
52. Ministry of Ports and Waterways
53. Ministry of Shipping
54. Ministry of Ayurveda (under AYUSH)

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
78. Department of Financial Services
79. Department of Economic Affairs
80. Department of Expenditure
81. Department of Revenue
82. Department of Investment and Public Asset Management
83. Department of Border Management
84. Department of Internal Security
85. Department of States
86. Department of Land Resources
87. Department of Rural Development
88. Department of Drinking Water and Sanitation
89. Department of Water Resources, River Development and Ganga Rejuvenation
90. Department of Legal Affairs
91. Department of Justice
92. NITI Aayog
93. National Security Council Secretariat

## Label Schema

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
| Medium | Resolved within 8 to 30 days |
| Slow | Resolved after 30 days or still pending |

## Preprocessing Steps
- Remove null complaint texts
- Remove duplicate entries
- Filter to English language complaints only
- Calculate resolution_days = date_resolved - date_filed
- Create urgency labels based on keywords + sentiment + resolution days
- Balance class distribution using undersampling

## Train/Test Split
- 80% Training
- 20% Testing
- Stratified split to maintain class balance
