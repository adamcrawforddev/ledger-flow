# Proposed requirement traceability

References are planned coverage, not evidence of passing tests. Shared requirements apply to every relevant slice. P2 is deliberately not published.

| Requirement | Planned issues | Requirement text |
|---|---|---|
| AUTH-001 | SL-01 | Users can register with email and password; email is unique. |
| AUTH-002 | SL-01 | Users can authenticate and log out; passwords are never stored in plaintext. |
| AUTH-003 | SL-01 | Protected resources require authentication. |
| BUS-001 | SL-02 | An authenticated user can create a named business with a base currency. |
| BUS-002 | SL-02 | Creation atomically establishes the business, owner membership and default accounts. |
| BUS-003 | SL-02 | Users can belong to multiple businesses; businesses can have multiple members. |
| BUS-004 | SL-02 | Users can list and switch between businesses they belong to. |
| BUS-005 | SL-02 | Each business maintains independent financial records. |
| MEM-001 | SL-02 | A membership links exactly one user and one business; each pair is unique. |
| MEM-002 | SL-02 | Role is membership-specific; backend enforces business-scoped permissions on every operation. |
| MEM-003 | SL-02 | Non-members cannot access another business's records, including through guessed identifiers or nested resources. |
| MEM-004 | SL-02 | Owner workflow is P0; invitations and additional membership management are deferred. |
| ACC-001 | SL-02, SL-03 | Each business has its own chart of accounts, automatically seeded at creation. |
| ACC-002 | SL-02, SL-03 | Account code is unique within business; each account has name and type (ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE). |
| ACC-003 | SL-03 | Authorised users can create additional accounts and view balances. |
| ACC-004 | SL-03 | Referenced accounts cannot be permanently deleted; archived accounts remain in history and cannot receive ordinary new postings. |
| LED-001 | SL-03 | Every journal belongs to one business and has effective accounting date, creation timestamp, description and at least two lines. |
| LED-002 | SL-03 | Each line references one account in the same business, with a strictly positive amount and exactly one direction (DEBIT or CREDIT). |
| LED-003 | SL-03 | Total debits equal total credits in base currency; invalid journals are rejected. |
| LED-004 | SL-03 | Journal and lines persist atomically with the originating business event. |
| LED-005 | SL-03 | Posted journals and lines cannot be edited or deleted. |
| LED-006 | SL-03 | Corrections use linked reversing entries and, where necessary, replacement entries. |
| LED-007 | SL-03 | Generated journals retain originating event reference; retries must not duplicate the same financial event. |
| LED-008 | SL-03 | Users can view paginated journal history and filter by date/account. |
| BAL-001 | SL-03, SL-08 | Balances derive from posted lines; no independently editable account balances. |
| BAL-002 | SL-03, SL-08 | Assets and expenses increase with debits; liabilities, equity and revenue increase with credits. |
| BAL-003 | SL-03, SL-08 | Reports preserve Assets = Liabilities + Equity, including accumulated profit/loss in equity without double counting closed earnings. |
| FIN-001 | SL-03 | Exact decimal arithmetic, explicit rounding and ISO 4217 currency codes; no binary floating-point monetary arithmetic. |
| FIN-002 | SL-03 | P0 postings use business base currency only; never aggregate raw mixed currencies. |
| FIN-003 | SL-02, SL-03, SL-05 | Base currency cannot change after first posting. |
| CUS-001 | SL-04 | Owners can create, list, search, view and update customers within their business. |
| CUS-002 | SL-04 | Customers have a display name and optional email, billing address and contact details. |
| CUS-003 | SL-04, SL-05 | Invoices reference a customer from the same business. |
| CUS-004 | SL-04 | Customers referenced by invoices cannot be permanently deleted. |
| CUS-005 | SL-04, SL-05 | Issued invoices preserve their original billing details even if customer details change. |
| INV-001 | SL-05 | Owners can create invoices for customers, with one or more line items, description, quantity, unit price, issue date, due date and currency. |
| INV-002 | SL-05 | Invoice totals are calculated by the backend from line items; client totals are not authoritative. |
| INV-003 | SL-05 | Drafts can be edited or deleted and do not post to the ledger. |
| INV-004 | SL-05 | Issuing an invoice creates a balanced receivables/revenue journal atomically, including VAT liability when applicable; repeated issuance cannot duplicate revenue. |
| INV-005 | SL-05 | Issued invoices have a unique business-scoped invoice number and immutable financial details. |
| INV-006 | SL-05, SL-06 | Users can list, search, filter and view invoices, totals, payments and outstanding amounts. |
| INV-007 | SL-05, SL-06 | Outstanding amount equals issued total less effective payments; never negative. |
| INV-008 | SL-05, SL-06 | Invoice status reflects issuance, payments and cancellation consistently. |
| VAT-001 | SL-05 | Allow an explicit tax rate per invoice line, including zero; rates are synthetic/configurable, not inferred from locale or currency. |
| VAT-002 | SL-05 | Calculate rounded net line amount, then tax on that rounded amount using HALF_UP to two decimals; gross equals net plus tax. Sum rounded line amounts for invoice totals. |
| VAT-003 | SL-05 | Preserve applied rates and net/tax/gross amounts on issuance. Drafts may be edited; issued amounts remain immutable. |
| VAT-004 | SL-05, SL-06 | Seed a protected VAT Payable liability account (code 2200). On issue debit receivables for gross, credit revenue for net and credit VAT Payable for nonzero tax. Void reverses all original lines. Payments reduce gross receivables without recognising revenue or VAT again. |
| VAT-005 | SL-05, SL-08 | Dashboard revenue and profit exclude invoice VAT; outstanding invoices include VAT. |
| VAT-006 | SL-05 | No input VAT recovery, tax returns, exemptions classification, jurisdiction-specific compliance or automated tax-rate determination. This is an illustrative tax calculation only. |
| PAY-001 | SL-06 | Record a synthetic payment against an issued invoice; partial and full payments supported. |
| PAY-002 | SL-06 | Record amount, currency, payment date and optional reference. |
| PAY-003 | SL-06 | Payment must be positive, in invoice currency and no greater than current outstanding amount. |
| PAY-004 | SL-06 | Payment creates cash debit and receivables credit; it does not recognise revenue again. |
| PAY-005 | SL-06 | Payment, journal and invoice state changes commit atomically. |
| PAY-006 | SL-06 | Duplicate requests cannot create duplicate payments or journals. |
| PAY-007 | SL-06 | Concurrent payments cannot collectively exceed outstanding balance. |
| PAY-008 | SL-06 | Users can view payment history; posted payments are immutable. |
| PAY-009 | SL-06 | Reverse the payment journal and restore outstanding amount atomically; retain original record. |
| EXP-001 | SL-07 | Owners can record paid expenses with amount, currency, date, description and expense account. |
| EXP-002 | SL-07 | Amount positive; category references an active expense account within the same business. |
| EXP-003 | SL-07 | Recording expense atomically posts debit to expense account and credit to cash. |
| EXP-004 | SL-07 | Users can list, filter and view expenses and their journal references. |
| EXP-005 | SL-07 | Posted financial fields cannot be edited or deleted; corrections preserve history. |
| EXP-006 | SL-07 | Duplicate submission must not duplicate expense posting. |
| REP-001 | SL-08 | Show cash balance, revenue, expenses, profit and outstanding invoices with explicit currency labels. |
| REP-002 | SL-08 | Derive financial metrics from posted ledger activity; reconcile invoice outstanding totals to receivables for supported workflows. |
| REP-003 | SL-08 | Revenue and expense metrics exclude drafts and reflect reversals. |
| REP-004 | SL-08 | Cash movements distinguish owner contributions, customer receipts and expenses; contributions are not revenue. |
| REP-005 | SL-08 | Display loading, empty and error states; business switching refreshes scoped data. |
| REP-006 | SL-08 | No mixed-currency raw totals. |
| FX-001 | SL-09 | Support transaction currency distinct from business base currency. |
| FX-002 | SL-09 | Persist original amounts, currency, historical rate, rate date, provenance and base-currency equivalent. |
| FX-003 | SL-09 | Posted base-currency journal totals balance; historical rates remain immutable for posted events. |
| FX-004 | SL-09 | Reports aggregate base-currency equivalents, not raw mixed currencies. |
| FX-005 | SL-09 | Missing or invalid rates prevent posting; no silent fallback. |
| AI-001 | SL-10 | Suggest an allowed expense account and rationale for a synthetic expense description. |
| AI-002 | SL-10 | Validate structured output and ensure suggested account is active, allowed and business-scoped. |
| AI-003 | SL-10 | User can accept, override or dismiss suggestion; AI never autonomously posts transactions or performs authoritative financial calculations. |
| AI-004 | SL-10 | Provider failure, timeout or malformed output does not prevent manual expense entry. |
| AI-005 | SL-10 | Deterministic fake provider supports offline demo and CI; live provider optional. |
| AI-006 | SL-10 | Preserve original input and distinguish suggestion from user-confirmed category. |
| AI-007 | SL-10 | Evaluate on labelled synthetic examples; report accuracy and invalid-output rate; test prompt injection and provider failures. |
| CSV-001 | Deferred P2 | Validate imported rows and report row-level errors; prevent duplicate imports; preserve provenance. |
| CSV-002 | Deferred P2 | Reconciliation suggests matches between imported transactions and recorded payments; human confirmation required; no duplicate financial postings. |
| MOB-001 | Deferred P2 | Optional mobile receipt capture only after core stable. |
| MCP-001 | Deferred P2 | Optional tool integration respects authentication, tenant isolation and human approval; no unrestricted financial writes. |
| STR-001 | Deferred P2 | Deferred Stripe test-mode hosted Checkout for issued invoices via secure customer payment links; no customer account required. Server determines amount and currency. |
| STR-002 | Deferred P2 | Verify webhook signatures and deduplicate provider events and payment identities; record confirmed payments using existing transactional financial posting logic. Failed or pending attempts do not post journals. |
| STR-003 | Deferred P2 | Track external payment attempts separately; resolve races, overpayments, settlement, fees, refunds and reconciliation before any real processing. No live payments or P0 Stripe dependencies. Detailed contract deferred to P2 (API §14). |
| NFR-001 | SL-01, QA-01, SEC-REVIEW | Security: backend validates inputs, authenticates and authorises requests; credentials and secrets excluded from source control and logs; synthetic data only. |
| NFR-002 | SL-03, QA-01, SEC-REVIEW | Integrity: database constraints and atomic operations protect financial invariants; concurrent updates and retries tested. |
| NFR-003 | FND-04, QA-01 | API: consistent validation/error contracts, appropriate HTTP statuses, paginated collection endpoints and decimal-string monetary values; document API contracts. |
| NFR-004 | FND-02, FND-03, QA-01 | Accessibility: keyboard navigation, visible focus, labelled controls, accessible validation and automated checks. |
| NFR-005 | FND-01, FND-03, QA-01, REL-01 | Reliability: deterministic tests and local demo; external AI failure does not break core workflows. |
| NFR-006 | FND-01, FND-02, FND-03, QA-01, SEC-REVIEW, REL-01 | Maintainability: modular boundaries, documented decisions, regression tests for defects, review AI-generated changes. |
| NFR-007 | FND-01, FND-04, QA-01 | Observability: useful diagnostic logs without credentials or sensitive data; failures traceable to request/event where practical. |
| NFR-008 | SL-08, QA-01 | Performance: bounded pagination and avoidance of unnecessary database queries; no unsupported production scale claims. |
