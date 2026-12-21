# AWS Voice-to-Database Medicine Order Automation

A serverless, human-in-the-loop voice order system built on AWS (`ap-south-1`). Customers call in to place medicine orders, **Amazon Bedrock** extracts structured line items from the call transcript, and **two-party verification** (Shopkeeper approval + Customer confirmation) ensures accuracy before stock is atomically deducted from DynamoDB.

---

## Table of Contents
1. [Architecture & Order Flow](#architecture--order-flow)
2. [DynamoDB Database Schema](#dynamodb-database-schema)
3. [Order Status State Machine](#order-status-state-machine)
4. [API Endpoints](#api-endpoints)
5. [Step-by-Step Build Plan](#step-by-step-build-plan)

---

## Architecture & Order Flow

```text
Customer Calls
   │
   ▼
[Telephony: Amazon Connect / Twilio / Vobiz]
   │  (Caller ID + Audio)
   ▼
[Amazon Transcribe / Whisper] ──► Raw text transcript
   │
   ▼
[AWS Lambda + Amazon Bedrock]
   • Looks up customer by `phone` in `customers`
   • Extracts medicine names & quantities into JSON
   • Matches against `medicines` table (price + stock check)
   │
   ▼
[Creates Draft Order in `orders`]
   Status: `PENDING_SHOP_APPROVAL`
   │
   ▼
┌─────────────────────────────────────────────────────────┐
│  VERIFICATION CHECK #1: SHOPKEEPER (Human-in-the-Loop)  │
│  • Shows up on the Next.js Admin Dashboard              │
│  • Shopkeeper reviews transcript, stock, & edits qty    │
│  • Clicks "Approve & Send to Customer"                  │
└─────────────────────────────────────────────────────────┘
   │  Status: `PENDING_CUSTOMER_CONFIRM`
   ▼
┌─────────────────────────────────────────────────────────┐
│  VERIFICATION CHECK #2: CUSTOMER                        │
│  • WhatsApp/SMS sent with itemized bill + Approve/Edit  │
│  • Customer clicks "Confirm Order"                      │
└─────────────────────────────────────────────────────────┘
   │
   ▼
[DynamoDB TransactWriteItems (Atomic!)]
   • Deducts `stock_quantity` from `medicines`
   • Updates `in_stock` flag if quantity hits 0
   • Sets order status to `CONFIRMED`
```

---

## DynamoDB Database Schema

Use **On-Demand** capacity mode in `ap-south-1` for zero idle cost. Store phone numbers as **Strings (`S`)** to preserve country codes (e.g., `+91`) and leading zeros.

### 1. `admins` (Shopkeepers / Dashboard Login)
Used for JWT authentication on the admin dashboard and routing shopkeeper approval notifications.

- **Partition Key:** `admin_id` (`S`, e.g., `ADM_001`)
- **GSI:** `email-index` (Partition Key: `email`) — for login lookups
- **Attributes:**
  - `name` (`S`)
  - `phone` (`S` — WhatsApp/notification number)
  - `email` (`S`)
  - `password_hash` (`S` — bcrypt hash)
  - `role` (`S` — `OWNER` | `STAFF`)

### 2. `medicines` (Inventory)
Stores the product catalog and real-time stock levels.

- **Partition Key:** `medicine_id` (`S`, e.g., `MED_10492`)
- **Attributes:**
  - `name` (`S` — e.g., `Dolo 650`)
  - `pack_size` (`S` — e.g., `Strip of 15 tablets`)
  - `price` (`N` — current unit price)
  - `stock_quantity` (`N` — available units)
  - `in_stock` (`BOOL` — quick filter flag)
  - `description` (`S` — short usage/composition note)
  - `updated_at` (`S` — ISO 8601 timestamp)

### 3. `customers`
Uses `phone` as the Partition Key for instant Caller ID lookups during incoming calls.

- **Partition Key:** `phone` (`S`, e.g., `+919876543210`)
- **Attributes:**
  - `customer_id` (`S` — UUID)
  - `name` (`S`)
  - `address` (`S` — delivery/billing address)
  - `shop_or_clinic_name` (`S` — optional, for B2B clients)
  - `created_at` (`S` — ISO 8601 timestamp)

### 4. `orders` (Embedded Line Items & Verification State)
Line items are embedded inside the order document to keep reads fast and avoid joins.

- **Partition Key:** `order_id` (`S`, e.g., `ORD_20261221_001`)
- **GSI 1:** `customer_phone-index` (PK: `customer_phone`, SK: `created_at`) — customer order history
- **GSI 2:** `status-index` (PK: `status`, SK: `created_at`) — admin approval queue
- **Attributes:**
  - `customer_phone` (`S`)
  - `status` (`S` — see state machine below)
  - `items` (`L` of `M`):
    ```json
    [
      {
        "medicine_id": "MED_10492",
        "name": "Dolo 650",
        "pack_size": "Strip of 15",
        "requested_qty": 5,
        "approved_qty": 5,
        "unit_price": 30.0,
        "line_total": 150.0,
        "stock_note": "OK"
      }
    ]
    ```
  - `total_bill` (`N`)
  - `shop_verified_by` (`S` — `admin_id` or `null`)
  - `shop_verified_at` (`S` — ISO 8601 timestamp or `null`)
  - `customer_verified_at` (`S` — ISO 8601 timestamp or `null`)
  - `call_transcript` (`S` — raw STT text for audit/debugging)
  - `created_at` (`S` — ISO 8601 timestamp)

### 5. `call_sessions` (Active Call & Token Tracking)
Tracks active phone calls and one-time confirmation tokens for WhatsApp/SMS verification.

- **Partition Key:** `session_id` (`S` — Call SID / Connect Contact ID)
- **TTL:** `expires_at` (`N` — Unix timestamp, auto-deletes after 24 hours)
- **Attributes:**
  - `customer_phone` (`S`)
  - `draft_order_id` (`S`)
  - `confirmation_token` (`S` — one-time verification token)
  - `call_status` (`S` — `ACTIVE` | `COMPLETED` | `DROPPED`)

---

## Order Status State Machine

| Status | Description |
| :--- | :--- |
| `DRAFT` | Call is in progress; Bedrock is collecting items. |
| `PENDING_SHOP_APPROVAL` | Call ended; waiting for Verification Check #1 (Shopkeeper). |
| `PENDING_CUSTOMER_CONFIRM` | Shopkeeper approved (or adjusted quantities); waiting for Check #2 (Customer). |
| `CONFIRMED` | Both parties verified; stock atomically deducted via DynamoDB transaction. |
| `CANCELLED` | Rejected by either party or confirmation token expired. |

---

## API Endpoints

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/voice-order/simulate` | Internal / API Key | Accepts `{ "phone", "transcript" }`, runs Bedrock extraction, matches `medicines`, creates a `PENDING_SHOP_APPROVAL` order. |
| `POST` | `/orders/{order_id}/shop-approve` | JWT (Admin) | Adjusts approved quantities, updates status to `PENDING_CUSTOMER_CONFIRM`, and triggers customer WhatsApp/SMS. |
| `POST` | `/orders/{order_id}/customer-confirm` | One-Time Token | Runs `transact_write_items` with `stock_quantity >= approved_qty` condition and sets status to `CONFIRMED`. |

---

## Step-by-Step Build Plan

1. **Provision DynamoDB Tables** in `ap-south-1` (`admins`, `medicines`, `customers`, `orders`, `call_sessions`) with On-Demand capacity and the required GSIs.
2. **Build & Test Core API Routes** in AWS Lambda (FastAPI) using `/voice-order/simulate` before connecting telephony.
3. **Wire Up the Next.js Admin Dashboard** to poll/fetch `PENDING_SHOP_APPROVAL` orders via `status-index`, display the transcript alongside extracted items, and handle approvals.
4. **Integrate WhatsApp & Telephony** by sending the confirmation link on `/shop-approve` and connecting Amazon Connect / Twilio / Vobiz to the `/voice-order` handler.
