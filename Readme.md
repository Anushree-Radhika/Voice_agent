# Harish Voice-to-Order

**Voice orders for a medical shop — eradicating repeatitive tasks.An agent orchestration system that automates repetitive phone order intake for medical shops with human-in-the-loop verification.**


![Next.js](https://img.shields.io/badge/Next.js-Amplify-black)
![AWS](https://img.shields.io/badge/AWS-ap--south--1-orange)
![FastAPI](https://img.shields.io/badge/FastAPI-Lambda-009688)
![Amazon%20Transcribe](https://img.shields.io/badge/Amazon-Transcribe-blue)
![Amazon%20Bedrock](https://img.shields.io/badge/Amazon-Bedrock-purple)
![Gemini%20Fallback](https://img.shields.io/badge/Fallback-Gemini%20API-4285F4)
![Neon%20PostgreSQL](https://img.shields.io/badge/DB-Neon%20PostgreSQL-00E599)

---

## Problem

Shops spend excessive time answering repetitive phone calls just to take routine orders. Manually writing them down delays operations and risks costly errors in medicine names or quantities.

---

## Solution

An AI voice agent handles incoming phone calls, extracts spoken order items, and writes them directly into the database as draft orders. A human-in-the-loop verification step then lets the shopkeeper review and approve every order before anything is finalized or shipped.

---
## Architecture

```text
VoBiz Phone Recording Webhook (/vobiz/recording-done)
        │  CallUUID · From · RecordUrl
        ▼
AWS Lambda Function URL (ap-south-1)
   FastAPI + Mangum (harish-voice-backend)
        │
        ├─ 1. Download recording (httpx) ──► Amazon S3 (temp audio + cleanup)
        ├─ 2. Speech-to-Text ──────────────► Amazon Transcribe (en-IN)
        ├─ 3. JSON Item Extraction ────────► Amazon Bedrock (primary)
        │                                      └─ fallback on ClientError ─► Gemini API (gemini-3.6-flash)
        └─ 4. Fuzzy Match & Draft Order ───► Neon PostgreSQL (pg_trgm)
                                               ├─ customers
                                               ├─ medicines
                                               ├─ orders (PENDING_SHOP_APPROVAL)
                                               ├─ order_items
                                               └─ call_sessions
        │
        ▼
AWS Amplify (Next.js Admin Dashboard)
   [https://voice-agent.amplify.app](https://voice-agent.amplify.app)
```

## Tech Stack (What We Used & What Each Piece Does)

* **VoBiz (Telephony Webhook)**  
  Receives incoming call recordings via `/vobiz/recording-done` (`CallUUID`, `From`, `RecordUrl`) and responds with XML instructions to close the call cleanly. Call recordings remain stored on VoBiz; our backend only stages them temporarily in S3 for transcription and deletes those copies immediately afterward.

* **AWS Lambda — FastAPI + Mangum (`ap-south-1`)**  
  Acts as the central agent orchestrator. It exposes a serverless Function URL, downloads the call audio, coordinates transcription and LLM extraction, and updates the database.

* **Amazon S3 (Temporary Audio Staging)**  
  Stores the downloaded `.mp3`/`.wav` recording and the resulting transcript JSON only for the duration of the job, then deletes both files immediately after processing.

* **Amazon Transcribe (`en-IN`)**  
  Converts Indian English spoken call audio into raw text so the extraction layer can parse medicine names and quantities.

* **Amazon Bedrock + Google Gemini API (LLM Extraction Layer)**  
  Extracts structured order items (`{"items":[{"name":"...","quantity":number}]}`) from the raw transcript. Bedrock is configured as the primary engine, with `gemini-3.6-flash` / `gemini-4-hydrogen` wired as an automatic fallback on `ClientError`.

* **Neon PostgreSQL with `pg_trgm` (Database & Matching)**  
  Stores `customers`, `medicines`, `orders`, `order_items`, and `call_sessions`. Uses `word_similarity >= 0.3` to fuzzy-match spoken medicine names against the live catalog and atomically creates `PENDING_SHOP_APPROVAL` draft orders.

* **Next.js on AWS Amplify (Admin Dashboard)**  
  Provides the shopkeeper dashboard (`https://voice-agent.amplify.app`) for inspecting call transcripts, reviewing matched items and totals, and performing human-in-the-loop approval.

---

## Why We Replaced Some AWS Choices

Because this was built for an **AWS competition**, our original plan was a 100% AWS-native stack. We actively provisioned and debugged those services first, and only switched to alternatives where account, region, or data-modeling constraints blocked progress:

* **Amazon Connect → VoBiz**  
  *Why we neglected it:* Amazon Connect is not natively available in Mumbai (`ap-south-1`). Setting it up in Singapore (`ap-southeast-1`) introduced cross-region latency, SCP permission issues, and AISPL account restrictions. VoBiz gave us simple HTTP recording webhooks at lower cost for Indian calls.

* **Amazon DynamoDB → Neon PostgreSQL (`pg_trgm`)**  
  *Why we neglected it:* We initially tested DynamoDB tables in `ap-south-1`, but relational joins, sequential order numbering (`order_number_seq`), and fuzzy text matching across medicine names are much harder in NoSQL. Neon gave us serverless PostgreSQL with built-in `word_similarity` and zero idle cost.

* **Amazon Bedrock (Only) → Bedrock + Gemini API Fallback**  
  *Why we added a fallback:* Both `minimax.minimax-m2.5` and AWS-native Amazon Nova models returned account-level `ValidationException: Operation not allowed` in `ap-south-1` (even inside the Bedrock Workbench). Rather than halting the entire demo while waiting on AWS Support, we added Gemini as a `ClientError` fallback so Bedrock resumes automatically once access is cleared.

---

## Limitations

* **Order-taking only:** The agent currently focuses solely on taking orders; broader functionalities like customer care, FAQs, and complaint handling are not yet built in.
* **No multilingual support:** Transcription and extraction are currently limited to `en-IN` (Indian English) and do not yet support regional languages or seamless code-switching.
* **Two-party confirmation:** Send automated WhatsApp order summaries to customers for confirmation before final billing and atomic stock deduction.
---

## Future Improvements

* Expand the orchestrator with additional agent tools for customer care, order status lookups, and out-of-stock alternatives.
* Add multilingual speech-to-text and response handling for regional Indian languages.
* With a dedicated budget, move off free-tier limits to provisioned throughput, dedicated Indian telephony lines, and an async **Amazon SQS** pipeline for production-grade reliability.
* **Async pipeline:** Decouple webhook receipt from transcription/extraction using **Amazon SQS** so VoBiz receives an instant `200 OK`.
* Note on adding to the same order via a second phone call: Right now, every new call to `/vobiz/recording-done` creates a brand-new ORD-* record in orders rather than merging into an earlier open draft. All edits to an existing order happen on the dashboard after the call.

## Deployed endpoints

| Piece | Where |
| --- | --- |
| **Admin dashboard** | `https://voice-agent.amplify.app` |
| **Lambda Function URL** | `https://gnsx5r2hxhxe6asrzvdj37kzom0hzhxf.lambda-url.ap-south-1.on.aws` |

## Quick test (reproduce end-to-end)

Generate a fresh presigned URL and trigger `/vobiz/recording-done`:

```bash
RECORD_URL=$(aws s3 presign s3://audio-recorder-amazonaws/radhika.mp3 --expires-in 600 --region ap-south-1)
curl -i -X POST [https://gnsx5r2hxhxe6asrzvdj37kzom0hzhxf.lambda-url.ap-south-1.on.aws/vobiz/recording-done](https://gnsx5r2hxhxe6asrzvdj37kzom0hzhxf.lambda-url.ap-south-1.on.aws/vobiz/recording-done) \
  --data-urlencode "CallUUID=test-radhika-011" \
  --data-urlencode "From=+919876543210" \
  --data-urlencode "RecordUrl=$RECORD_URL"
```

Expected `200 OK` XML response:

```xml
<?xml version="1.0" encoding="UTF-8"?><Response><Speak>Thank you. We have received your order and will send a confirmation shortly.</Speak></Response>
```

---
