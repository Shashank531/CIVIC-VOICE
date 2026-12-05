# Project Overview

## Problem Statement
When an Indian citizen files a complaint on a government portal, they face a complete black box:
- They don't know which department will handle it
- They don't know how seriously it's being treated
- They don't know how long it will take
- They don't know what the government is supposed to do about it

## Our Solution
A web system where the citizen types their complaint in plain English and gets four instant outputs:
1. Which of the 93 central government departments handles this
2. How urgent their complaint is — Low / Medium / High / Critical
3. How long resolution will likely take — Fast / Medium / Slow
4. What the relevant government policy says in plain language

## Primary User
Citizen — a normal person filing a complaint, no technical knowledge assumed

## Future Scope
Government Officer Dashboard — not built in current version

## How It Works
1. Citizen types complaint in plain English
2. NLP reads and understands the text (tokenization, POS, NER, N-grams)
3. Feature Engineering converts understanding into numbers (BoW, TF-IDF, Combined)
4. Three ML models run on those numbers
5. Policy summarizer finds relevant policy sentences for that department
6. All four outputs shown instantly to the citizen

## Academic Contribution
- Bridges Feature Engineering and NLP in one real pipeline
- Compares BoW vs TF-IDF vs Combined feature sets (documented finding)
- Compares Stemming vs Lemmatization performance (documented finding)
- Uses POS tag distributions as engineered ML features
- Uses NER output as binary flags in the feature matrix
- Applies RFE for feature selection on text data

## Dataset
CPGRAMS — Centralized Public Grievance Redress and Monitoring System
Government of India — pgportal.gov.in
Covers 92 Central Ministries, Departments and Organizations

## Scope
- All 93 Central Government Ministries and Departments
- English language complaints
- Extractive policy summarization (no LLM used)
- Three separate ML classifiers in one unified pipeline
- Citizen-facing web interface only
