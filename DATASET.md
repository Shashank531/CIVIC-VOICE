# Project Overview

## Problem Statement
Indian citizens submit thousands of grievances daily through 
government portals. These complaints are:
- Unstructured and noisy
- Manually routed (slow and error-prone)
- Disconnected from relevant policy information
- Not prioritized by urgency

## Our Solution
An intelligent complaint analysis pipeline that:
1. Preprocesses raw complaint text using NLP
2. Engineers features from text using multiple strategies
3. Classifies and routes complaint to correct department
4. Flags urgency level of the complaint
5. Predicts expected resolution time
6. Extracts and summarizes relevant government policy

## Academic Contribution
This project bridges Feature Engineering and NLP by:
- Comparing BoW vs TF-IDF vs Combined feature sets
- Using POS tag distributions as engineered features
- Using NER output as binary flags in the feature matrix
- Documenting Stemming vs Lemmatization performance difference
- Applying RFE for feature selection on text data

## Real World Impact
- Reduces manual routing effort
- Prioritizes critical complaints automatically
- Makes policy information accessible to citizens
- Framework is generalizable to any Indian state portal

## Dataset
CPGRAMS (Centralized Public Grievance Redress and 
Monitoring System) — Government of India

## Scope
- 8-10 government departments
- English language complaints
- Extractive policy summarization (no LLM)
- Three separate classifiers in one unified pipeline