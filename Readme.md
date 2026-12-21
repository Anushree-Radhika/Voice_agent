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
│  • Shows up on your Next.js Admin Dashboard             │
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
