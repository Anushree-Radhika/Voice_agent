# Harish Voice-to-Order

**Voice orders for a medical shop — without risking a wrong medicine.**
## The problem

A lot of shops get orders on phone calls, and those calls require the shopkeeper's constant attention to pick up, which is very time-consuming. Local medical shops and wholesale distributors handle a steady stream of repeat phone orders during peak hours, and writing down medicine names, dosages, and quantities on paper/manual enteries on softwares use by them is repeatitive ,it can be automated(that is the actual cream value of AI , to eradicate repeatitive stuff).

At the same time, **unchecked AI automation is unsafe for pharmacies**: dispatching the wrong medicine or wrong quantity is unacceptable. Shopkeepers need an agent that can take the phone call, record the spoken order into the database automatically, and send the order summary to both the customer and the shopkeeper so both can verify it before anything is shipped.


![Next.js](https://img.shields.io/badge/Next.js-Amplify-black)
![AWS](https://img.shields.io/badge/AWS-ap--south--1-orange)
![FastAPI](https://img.shields.io/badge/FastAPI-Lambda-009688)
![Amazon%20Transcribe](https://img.shields.io/badge/Amazon-Transcribe-blue)
![Amazon%20Bedrock](https://img.shields.io/badge/Amazon-Bedrock-purple)
![Gemini%20Fallback](https://img.shields.io/badge/Fallback-Gemini%20API-4285F4)
![Neon%20PostgreSQL](https://img.shields.io/badge/DB-Neon%20PostgreSQL-00E599)

> Most AI order bots automate blindly. Harish Voice-to-Order prepares the draft — the shopkeeper approves the bill.

Harish Voice-to-Order is a **serverless, human-in-the-loop voice ordering portal** for retail pharmacies and medical wholesalers: a customer places a phone order, the backend transcribes and extracts structured medicine items, fuzzy-matches them against a live catalog, and queues a **`PENDING_SHOP_APPROVAL`** draft order on the admin dashboard — built to **ship on AWS (`ap-south-1`)**.

---
## Solution

* **Voice ingestion:** Receives recorded customer order calls via webhook (`/vobiz/recording-done`) and returns valid TwiML/VoBiz XML.
* **Temporary audio staging:** Downloads `.mp3`/`.wav` recordings, stages them in **Amazon S3**, and deletes both audio and transcript JSON after processing.
* **Speech-to-text & extraction:** Transcribes audio using **Amazon Transcribe** (`en-IN`) and extracts structured JSON (`{"items":[{"name":"...","quantity":number}]}`) using **Amazon Bedrock** with automatic **Google Gemini API** fallback on `ClientError`.
* **Catalog matching:** Performs PostgreSQL `pg_trgm` fuzzy matching (`word_similarity >= 0.3`) against `medicines.name` and `medicines.medicine_id`.
* **Human-in-the-loop approval:** Creates a `PENDING_SHOP_APPROVAL` draft order on the **AWS Amplify** admin dashboard (`https://voice-agent.amplify.app`), where the shopkeeper reviews the transcript, adjusts quantities, and approves before finalizing.

---

## Who it’s for

| Who | What they get |
| --- | --- |
| **Medical shopkeeper / admin** | Calm Amplify dashboard showing transcript, matched medicines, quantities, and bill total — one-click review and approval |
| **Repeat customers / clinics** | Order over a normal phone call — no new app to install, no forms to fill |
| **Wholesale distributors** | Faster order intake with `pg_trgm` catalog matching and low-cost serverless infrastructure |

---

## What it does

| Capability | Detail |
| --- | --- |
| **Webhook voice ingestion** | Receives VoBiz call recordings via `/vobiz/recording-done` (`CallUUID`, `From`, `RecordUrl`) and returns valid XML |
| **Temporary audio staging** | Downloads `.mp3`/`.wav` recording, stages it in Amazon S3, and deletes both audio and transcript JSON after processing |
| **Speech-to-text** | Runs **Amazon Transcribe** (`en-IN`) to handle Indian English medicine names and quantities |
| **Structured JSON extraction** | Prompts **Amazon Bedrock** (primary) with automatic **Google Gemini API** fallback (`ClientError`) to output `{"items":[{"name":"...","quantity":number}]}` |
| **Fuzzy catalog matching** | Uses PostgreSQL `pg_trgm` (`word_similarity >= 0.3`) against `medicines.name` and `medicines.medicine_id` |
| **Draft order & call tracking** | Atomically inserts `orders`, `order_items`, and `call_sessions` in Neon PostgreSQL under `PENDING_SHOP_APPROVAL` |
| **Human-in-the-loop approval** | Shopkeeper reviews the transcript, adjusts quantities, and approves before finalizing the order |

### Example flow

| Moment | What happens | Stack |
| --- | --- | --- |
| Customer finishes call | VoBiz posts `CallUUID`, `From`, `RecordUrl` to Lambda Function URL | VoBiz · Lambda Function URL |
| Audio downloaded & transcribed | Recording saved to S3 → `start_transcription_job` (`en-IN`) → JSON fetched & cleaned up | Amazon S3 · Amazon Transcribe |
| Medicine extraction | Bedrock `converse()` extracts items; on `ClientError` falls back automatically to Gemini API | Amazon Bedrock · Gemini API |
| Catalog match & draft order | Fuzzy match (`word_similarity >= 0.3`) against `medicines`; inserts `ORD-*` as `PENDING_SHOP_APPROVAL` | Neon PostgreSQL (`pg_trgm`) |
| Shopkeeper reviews | Opens `https://voice-agent.amplify.app`, inspects transcript + matched items, approves or edits | Next.js · AWS Amplify |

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

**Design rules**
- **Human-in-the-loop first:** AI creates `PENDING_SHOP_APPROVAL` drafts only; it never dispatches or bills unverified orders.
- **Resilient LLM path:** Bedrock stays primary; a `ClientError` cleanly falls back to Gemini without changing downstream JSON contracts.
- **Zero idle waste:** Serverless Lambda + Neon PostgreSQL keep prototype running costs near zero.
- **No lingering audio:** S3 temporary audio and transcript output files are deleted immediately after extraction.

---

## Tech stack & alternates to AWS

| Layer | Choice | Why we chose it |
| --- | --- | --- |
| **Frontend** | **Next.js on AWS Amplify** | Fast deployment and HTTPS hosting for the shopkeeper admin dashboard |
| **Backend** | **FastAPI + Mangum on AWS Lambda** | Serverless Python API with Function URL and zero EC2 management |
| **Storage & STT** | **Amazon S3 + Amazon Transcribe (`en-IN`)** | Native AWS speech pipeline supporting Indian English recordings |
| **LLM Extraction** | **Amazon Bedrock + Gemini API fallback** | Both `minimax.minimax-m2.5` and Amazon Nova returned account-level `ValidationException: Operation not allowed` in `ap-south-1` (AISPL/new account block). Gemini fallback unblocked end-to-end testing immediately while keeping Bedrock primary once AWS Support clears the ticket. |
| **Database** | **Neon PostgreSQL** *(instead of Amazon RDS)* | Serverless Postgres with built-in `pg_trgm` (`word_similarity`) for fast fuzzy medicine matching without paying for an always-on RDS instance |
| **Telephony** | **VoBiz** *(instead of Amazon Connect)* | Amazon Connect is not natively available in `ap-south-1` (Mumbai). VoBiz provides simple HTTP recording webhooks and XML responses at lower telephony cost for Indian numbers. |

---

## Deployed endpoints

| Piece | Where |
| --- | --- |
| **Admin dashboard** | `https://voice-agent.amplify.app` |
| **Lambda Function URL** | `https://gnsx5r2hxhxe6asrzvdj37kzom0hzhxf.lambda-url.ap-south-1.on.aws` |
| **Webhook route** | `POST /vobiz/recording-done` |
| **Test audio (S3)** | `s3://audio-recorder-amazonaws/radhika.mp3` |

---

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

## Limitations

- **AWS Bedrock account restriction:** New/AISPL accounts can return `ValidationException: Operation not allowed` on both third-party and AWS-native models in `ap-south-1` until AWS Support activates access.
- **Synchronous processing:** Transcribe polling + LLM extraction currently execute within a single Lambda request cycle; very long calls may risk timeout.
- **STT & fuzzy matching sensitivity:** Medicine brand names in strong regional accents can occasionally fall below the `0.3` `word_similarity` threshold.
- **Free-tier API spikes:** Gemini free-tier fallback models can occasionally return transient `503 Service Unavailable` errors during peak load.
- **Language** We can add other regional languages , its just the time constraint, that i couldnt add.
---

## Improvements (future roadmap)

- **Async pipeline:** Decouple webhook receipt from transcription/extraction using **Amazon SQS** so VoBiz receives an instant `200 OK`.
- **Custom medical vocabulary:** Add a Transcribe custom vocabulary (or fine-tuned Whisper model) on real pharmacy catalogs to boost brand-name accuracy.
- **Two-party confirmation:** Send automated WhatsApp order summaries to customers for confirmation before final billing and atomic stock deduction.
- **Image-to-order support:** Add a camera upload / WhatsApp webhook to parse handwritten order slips and medicine strips directly.
- **Production hardening:** Move API keys to AWS Secrets Manager, send Gemini keys via `x-goog-api-key` headers, and add CloudWatch alarms.

---

## Environment variables (Lambda)

| Variable | Purpose |
| --- | --- |
| `AWS_REGION` | AWS region (`ap-south-1`) |
| `VOICE_AUDIO_BUCKET` | Temporary S3 bucket for recordings & Transcribe output |
| `TRANSCRIPTION_LANGUAGE_CODE` | Transcribe language (`en-IN`) |
| `BEDROCK_MODEL_ID` | Primary Bedrock model ID (`minimax.minimax-m2.5`) |
| `GEMINI_API_KEY` | Fallback Google Gemini API key |
| `GEMINI_MODEL` | Fallback Gemini model (`gemini-3.6-flash` / `gemini-4-hydrogen`) |
| `DATABASE_URL` | Neon PostgreSQL connection string |
