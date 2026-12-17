# LedgerFlow — Product Requirements

**Version:** 1.1 — approved requirements baseline (16 of 16 decisions approved)  
**Date:** 17 December 2026  
**Basis:** Intuit Final Interview Preparation, pp. 6–10; agreed product and accounting discussions.

All 16 review decisions are approved. Requirements are normative for their stated priority; approval does not imply implementation or verification. P0 is the MVP, P1 follows a stable MVP, P2 is optional. Review items are collected in §15. This document specifies behaviour, not implementation architecture.

## 1. Product overview

LedgerFlow is an international small-business financial management prototype inspired by QuickBooks. It helps owners and freelancers manage customers, invoices, payments, expenses and financial reporting using a double-entry ledger. It emphasises financial correctness, internationalisation, reliability and human-supervised AI. Synthetic data only; not production accounting or tax software.

| Priority | Scope |
|---|---|
| P0 | Authentication, business ownership, customers, ledger, invoices (including simplified VAT), payments, expenses, dashboard, international UI |
| P1 | Historical exchange rates and multi-currency accounting; AI expense categorisation |
| P2 | CSV import/reconciliation, mobile receipt capture, MCP integration, Stripe test-mode invoice payments |

No live banking, real payment processing, tax filing, production compliance or microservices. Payroll is excluded. **APPROVED REV-001:** MVP exclusions and schedule accepted; prioritise a tested vertical slice over feature breadth.

## 2. Authentication and business management (P0)

- AUTH-001: Users can register with email and password; email is unique.
- AUTH-002: Users can authenticate and log out; passwords are never stored in plaintext.
- AUTH-003: Protected resources require authentication.
- BUS-001: An authenticated user can create a named business with a base currency.
- BUS-002: Creation atomically establishes the business, owner membership and default accounts.
- BUS-003: Users can belong to multiple businesses; businesses can have multiple members.
- BUS-004: Users can list and switch between businesses they belong to.
- BUS-005: Each business maintains independent financial records.
- MEM-001: A membership links exactly one user and one business; each pair is unique.
- MEM-002: Role is membership-specific; backend enforces business-scoped permissions on every operation.
- MEM-003: Non-members cannot access another business's records, including through guessed identifiers or nested resources.
- MEM-004: Owner workflow is P0; invitations and additional membership management are deferred.

| Role | Intended permissions |
|---|---|
| OWNER | Business administration and financial operations |
| ACCOUNTANT | Financial operations without membership/settings administration |
| VIEWER | Read-only financial records and reports |

**APPROVED REV-002:**  owner-only UI and API workflows; no invitations, password reset or verification in synthetic local demo. Authentication mechanism belongs in architecture.

Acceptance: registration/login/logout work; business creation rolls back on failure; duplicate membership rejected; cross-business read/write denied; business switching never leaks records.

## 3. Chart of accounts and ledger (P0)

Use accrual-based double-entry accounting. Posted journal lines are authoritative for accounting balances.

- ACC-001: Each business has its own chart of accounts, automatically seeded at creation.
- ACC-002: Account code is unique within business; each account has name and type (ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE).
- ACC-003: Authorised users can create additional accounts and view balances.
- ACC-004: Referenced accounts cannot be permanently deleted; archived accounts remain in history and cannot receive ordinary new postings.

| Code | Account | Type |
|---|---|---|
| 1000 | Cash | Asset |
| 1100 | Accounts Receivable | Asset |
| 1200 | Equipment | Asset |
| 2000 | Accounts Payable | Liability |
| 2100 | Business Loans | Liability |
| 2200 | VAT Payable | Liability |
| 3000 | Owner's Equity | Equity |
| 3100 | Retained Earnings | Equity |
| 4000 | Sales Revenue | Revenue |
| 4100 | Service Revenue | Revenue |
| 5000 | General Expenses | Expense |
| 5100 | Software Subscriptions | Expense |
| 5200 | Office Expenses | Expense |
| 5300 | Travel Expenses | Expense |
| 5400 | Rent and Utilities | Expense |

- LED-001: Every journal belongs to one business and has effective accounting date, creation timestamp, description and at least two lines.
- LED-002: Each line references one account in the same business, with a strictly positive amount and exactly one direction (DEBIT or CREDIT).
- LED-003: Total debits equal total credits in base currency; invalid journals are rejected.
- LED-004: Journal and lines persist atomically with the originating business event.
- LED-005: Posted journals and lines cannot be edited or deleted.
- LED-006: Corrections use linked reversing entries and, where necessary, replacement entries.
- LED-007: Generated journals retain originating event reference; retries must not duplicate the same financial event.
- LED-008: Users can view paginated journal history and filter by date/account.
- BAL-001: Balances derive from posted lines; no independently editable account balances.
- BAL-002: Assets and expenses increase with debits; liabilities, equity and revenue increase with credits.
- BAL-003: Reports preserve Assets = Liabilities + Equity, including accumulated profit/loss in equity without double counting closed earnings.
- FIN-001: Exact decimal arithmetic, explicit rounding and ISO 4217 currency codes; no binary floating-point monetary arithmetic.
- FIN-002: P0 postings use business base currency only; never aggregate raw mixed currencies.
- FIN-003: Base currency cannot change after first posting.

| Event | Debit | Credit |
|---|---|---|
| Owner contribution | Cash | Owner's Equity |
| Issue invoice | Accounts Receivable | Revenue (net) and VAT Payable (nonzero VAT) |
| Receive payment | Cash | Accounts Receivable |
| Paid expense | Expense | Cash |
| Reversal | Original credit accounts | Original debit accounts |

**APPROVED REV-003:** Seed the default chart at business creation. Protect Cash, Accounts Receivable, Owner's Equity, Service Revenue (the default invoice account), General Expenses and VAT Payable from deletion, archival and account-type changes. Use stable system identifiers independent of display names and codes. Other accounts may be archived, but controlled reversals remain possible. Account type is immutable after use.

**APPROVED REV-004:**  expose owner contribution and workflow-specific corrections only; no unrestricted manual journal UI or period closing in P0. Reverse at most once per original event; prohibit reversing a reversal; preserve source document consistency. Seeded retained earnings account does not imply automated year-end closing.

**APPROVED REV-005:**  GBP/USD/EUR only, two decimal places, HALF_UP rounding of invoice line totals, reject excessive precision for entered payment/expense amounts, positive amounts, no future-dated posted events, UTC creation timestamps and business-local accounting dates. Currency-specific rounding for additional currencies is deferred.

Acceptance: balanced entries post; unbalanced, zero/negative, cross-business, unsupported-currency entries fail; rollback leaves no partial records; reversals offset original effects; balances and equation reconcile.

## 4. Customer management (P0)

- CUS-001: Owners can create, list, search, view and update customers within their business.
- CUS-002: Customers have a display name and optional email, billing address and contact details.
- CUS-003: Invoices reference a customer from the same business.
- CUS-004: Customers referenced by invoices cannot be permanently deleted.
- CUS-005: Issued invoices preserve their original billing details even if customer details change.

**APPROVED REV-006:** customer fields, optional email, archive rather than delete, and historical billing snapshot. Archived customers cannot be used for new invoices; duplicate names allowed.

Acceptance: customer CRUD/search is business-scoped; updating a customer does not change issued invoice details; cross-business references rejected.

## 5. Invoicing (P0)

- INV-001: Owners can create invoices for customers, with one or more line items, description, quantity, unit price, issue date, due date and currency.
- INV-002: Invoice totals are calculated by the backend from line items; client totals are not authoritative.
- INV-003: Drafts can be edited or deleted and do not post to the ledger.
- INV-004: Issuing an invoice creates a balanced receivables/revenue journal atomically, including VAT liability when applicable; repeated issuance cannot duplicate revenue.
- INV-005: Issued invoices have a unique business-scoped invoice number and immutable financial details.
- INV-006: Users can list, search, filter and view invoices, totals, payments and outstanding amounts.
- INV-007: Outstanding amount equals issued total less effective payments; never negative.
- INV-008: Invoice status reflects issuance, payments and cancellation consistently.

**APPROVED REV-007:** Implement the lifecycle and validation below, including simplified invoice VAT in P0, with zero tax as the default; no discounts, credit notes, recurring invoices, email delivery or PDF export. Positive quantities and unit prices, due date on/after issue date, line totals rounded before summation; revenue account selected from active revenue accounts (default Service Revenue). Invoice numbers assigned on issue, unique per business, gaps acceptable.

| State | Allowed transition |
|---|---|
| DRAFT | ISSUED or delete |
| ISSUED | PARTIALLY_PAID, PAID, VOID |
| PARTIALLY_PAID | PAID or ISSUED after payment reversal |
| PAID | PARTIALLY_PAID or ISSUED after payment reversal |
| VOID | Terminal |

### 5.1 Simplified invoice VAT (P0)

- VAT-001: Allow an explicit tax rate per invoice line, including zero; rates are synthetic/configurable, not inferred from locale or currency.
- VAT-002: Calculate rounded net line amount, then tax on that rounded amount using HALF_UP to two decimals; gross equals net plus tax. Sum rounded line amounts for invoice totals.
- VAT-003: Preserve applied rates and net/tax/gross amounts on issuance. Drafts may be edited; issued amounts remain immutable.
- VAT-004: Seed a protected VAT Payable liability account (code 2200). On issue debit receivables for gross, credit revenue for net and credit VAT Payable for nonzero tax. Void reverses all original lines. Payments reduce gross receivables without recognising revenue or VAT again.
- VAT-005: Dashboard revenue and profit exclude invoice VAT; outstanding invoices include VAT.
- VAT-006: No input VAT recovery, tax returns, exemptions classification, jurisdiction-specific compliance or automated tax-rate determination. This is an illustrative tax calculation only.

Acceptance: net £1,000 at 20% produces £200 VAT and £1,200 receivable; revenue £1,000, liability £200; partial payment reduces gross outstanding; zero tax produces no zero-value journal line; void reverses all amounts; historical rates remain unchanged.

Overdue is derived from due date and positive outstanding balance, not a separate persisted lifecycle state. Void only when no effective payments remain; void reverses issuance and retains history. Draft/void invoices excluded from outstanding totals. **APPROVED REV-008:** Void and payment reversal are P0 controlled correction workflows; ledger immutability applies.

Acceptance: draft has no journal; issue creates one journal; invalid lines rejected; totals match server calculation; issued financial details immutable; repeated issue cannot duplicate posting; overdue status correct.

## 6. Payments (P0)

- PAY-001: Record a synthetic payment against an issued invoice; partial and full payments supported.
- PAY-002: Record amount, currency, payment date and optional reference.
- PAY-003: Payment must be positive, in invoice currency and no greater than current outstanding amount.
- PAY-004: Payment creates cash debit and receivables credit; it does not recognise revenue again.
- PAY-005: Payment, journal and invoice state changes commit atomically.
- PAY-006: Duplicate requests cannot create duplicate payments or journals.
- PAY-007: Concurrent payments cannot collectively exceed outstanding balance.
- PAY-008: Users can view payment history; posted payments are immutable.
- PAY-009: Reverse the payment journal and restore outstanding amount atomically; retain original record.

**APPROVED REV-009:** idempotency contract: client supplies key scoped to business and payment operation; same key and same canonical payload returns original result; same key with different payload returns conflict. Retain keys for lifetime of financial records in prototype. Distinct keys represent distinct payment intentions. No refunds, unapplied payments or payment gateway in P0; Stripe test-mode is deferred to P2.

Acceptance: £1,000 invoice plus £400 payment leaves £600; subsequent £600 marks paid; £601 rejected; duplicate retry posts once; concurrent £600 requests against £1,000 allow at most one; forced failure rolls back all changes.

## 7. Expenses (P0)

- EXP-001: Owners can record paid expenses with amount, currency, date, description and expense account.
- EXP-002: Amount positive; category references an active expense account within the same business.
- EXP-003: Recording expense atomically posts debit to expense account and credit to cash.
- EXP-004: Users can list, filter and view expenses and their journal references.
- EXP-005: Posted financial fields cannot be edited or deleted; corrections preserve history.
- EXP-006: Duplicate submission must not duplicate expense posting.

**APPROVED REV-010:** paid expenses only, optional merchant/reference, no receipt attachments, supplier bills, reimbursements or tax. Allow negative cash balance in prototype rather than enforce bank-funds availability. Expense corrections use reversal and replacement; AI suggestions must not silently edit posted categories.

Acceptance: £100 expense increases expense balance and decreases cash by £100; invalid category/currency rejected; retries and failures do not duplicate or partially persist records.

## 8. Financial dashboard (P0)

- REP-001: Show cash balance, revenue, expenses, profit and outstanding invoices with explicit currency labels.
- REP-002: Derive financial metrics from posted ledger activity; reconcile invoice outstanding totals to receivables for supported workflows.
- REP-003: Revenue and expense metrics exclude drafts and reflect reversals.
- REP-004: Cash movements distinguish owner contributions, customer receipts and expenses; contributions are not revenue.
- REP-005: Display loading, empty and error states; business switching refreshes scoped data.
- REP-006: No mixed-currency raw totals.

**APPROVED REV-011:** dashboard default all-time; optional date range for revenue, expenses, profit and cash movements, with cash and outstanding balances as of end date. Explicitly label periods; no full statutory financial statements, cash-flow statement or tax reporting in P0.

Acceptance: contribution £5,000, zero-tax invoice £1,000, payment £400, expense £100 yields cash £5,300, receivables £600, revenue £1,000, expenses £100 and profit £900. Total assets £5,900 equal equity £5,900 assuming no liabilities or other activity.

## 9. Internationalisation (P0)

- I18N-001: Support en-GB, en-US and de-DE locales; translate key labels and validation messages.
- I18N-002: Support GBP, USD and EUR as business base currencies.
- I18N-003: Format dates, numbers and currency according to selected locale; currency identity remains explicit.
- I18N-004: Changing locale must never convert money or alter stored values.
- I18N-005: Currency input handles supported decimal separators and rejects ambiguous or invalid input; API monetary values use decimal strings.
- I18N-006: UI supports long translations, narrow viewports and accessible errors.

**APPROVED REV-012:** user-specific locale preference independent of business base currency; default en-GB, business timezone explicitly selected (default Europe/London). Persist preference across sessions. No automatic currency conversion in P0.

Acceptance: GBP amount formats correctly in all three locales without changing currency or numeric value; German decimal input validated; dates do not shift due to timezone conversion.

## 10. Multi-currency accounting (P1)

- FX-001: Support transaction currency distinct from business base currency.
- FX-002: Persist original amounts, currency, historical rate, rate date, provenance and base-currency equivalent.
- FX-003: Posted base-currency journal totals balance; historical rates remain immutable for posted events.
- FX-004: Reports aggregate base-currency equivalents, not raw mixed currencies.
- FX-005: Missing or invalid rates prevent posting; no silent fallback.

**APPROVED REV-013:** initial P1 uses manually supplied or seeded historical rates, explicit rate direction and rounding; foreign-currency paid expenses first. Foreign invoices/payments, realised FX gains/losses, revaluation and rate-provider integration deferred unless explicitly designed and tested. Do not claim complete multi-currency accounting if only expense conversion is implemented.

Acceptance: deterministic conversion with recorded rate; historical results unchanged by later rates; missing rate rejected; rounded postings balance.

## 11. AI expense categorisation (P1)

- AI-001: Suggest an allowed expense account and rationale for a synthetic expense description.
- AI-002: Validate structured output and ensure suggested account is active, allowed and business-scoped.
- AI-003: User can accept, override or dismiss suggestion; AI never autonomously posts transactions or performs authoritative financial calculations.
- AI-004: Provider failure, timeout or malformed output does not prevent manual expense entry.
- AI-005: Deterministic fake provider supports offline demo and CI; live provider optional.
- AI-006: Preserve original input and distinguish suggestion from user-confirmed category.
- AI-007: Evaluate on labelled synthetic examples; report accuracy and invalid-output rate; test prompt injection and provider failures.

**APPROVED REV-014:** suggestion before expense posting; accepting fills category field but user must separately submit expense. Existing posted expense recategorisation requires explicit correction workflow, not direct mutation. No real financial data sent to provider. No arbitrary accuracy threshold until baseline measured.

Acceptance: valid suggestion accepted/overridden; invalid category rejected; timeout falls back to manual entry; malicious description cannot trigger posting; offline fake works without API key.

## 12. Optional extensions (P2)

- CSV-001: Validate imported rows and report row-level errors; prevent duplicate imports; preserve provenance.
- CSV-002: Reconciliation suggests matches between imported transactions and recorded payments; human confirmation required; no duplicate financial postings.
- MOB-001: Optional mobile receipt capture only after core stable.
- MCP-001: Optional tool integration respects authentication, tenant isolation and human approval; no unrestricted financial writes.

- STR-001: Deferred Stripe test-mode hosted Checkout for issued invoices via secure customer payment links; no customer account required. Server determines amount and currency.
- STR-002: Verify webhook signatures and deduplicate provider events and payment identities; record confirmed payments using existing transactional financial posting logic. Failed or pending attempts do not post journals.
- STR-003: Track external payment attempts separately; resolve races, overpayments, settlement, fees, refunds and reconciliation before any real processing. No live payments or P0 Stripe dependencies. Detailed contract deferred to P2 (API §14).

**APPROVED REV-015:** Defer detailed P2 contracts until P0/P1 stable. Do not implement before freeze unless explicitly reprioritised.

## 13. Cross-cutting requirements

- NFR-001 Security: backend validates inputs, authenticates and authorises requests; credentials and secrets excluded from source control and logs; synthetic data only.
- NFR-002 Integrity: database constraints and atomic operations protect financial invariants; concurrent updates and retries tested.
- NFR-003 API: consistent validation/error contracts, appropriate HTTP statuses, paginated collection endpoints and decimal-string monetary values; document API contracts.
- NFR-004 Accessibility: keyboard navigation, visible focus, labelled controls, accessible validation and automated checks.
- NFR-005 Reliability: deterministic tests and local demo; external AI failure does not break core workflows.
- NFR-006 Maintainability: modular boundaries, documented decisions, regression tests for defects, review AI-generated changes.
- NFR-007 Observability: useful diagnostic logs without credentials or sensitive data; failures traceable to request/event where practical.
- NFR-008 Performance: bounded pagination and avoidance of unnecessary database queries; no unsupported production scale claims.

**APPROVED REV-016:** pagination default 20, maximum 100, stable ordering; no arbitrary latency/throughput SLA for local prototype. Exact API error schema, authentication mechanism, locking strategy, database schema and indexing belong in architecture/API documentation.

## 14. Definition of done and delivery

- P0 workflows operate end-to-end with seeded synthetic data and reproducible local setup.
- Unit tests cover financial arithmetic, validation and state transitions; database integration tests cover migrations, constraints, rollback, concurrency and tenant isolation; HTTP tests cover validation and access; browser tests cover invoice, partial payment, expense and dashboard journeys.
- Frontend component tests cover loading/error/empty states, locale formatting and accessible interactions; Storybook demonstrates reusable component states.
- CI runs relevant checks and tests; no live paid AI required. Test and coverage reports available; no arbitrary coverage target.
- README documents setup, tests, limitations and demo; architecture, testing strategy, AI evaluation, ADRs and agent instructions maintained.
- Local demo works without internet/live AI after dependencies are available; backup recording prepared.
- Target usable demo 23 December, scope freeze 28 December, interview-ready 31 December. If time slips, reduce project scope before independent coding/mock practice; clearly label incomplete workflows.

## 15. Consolidated review checklist

Review recorded 17 December 2026. All sixteen decisions approved, including protected system accounts (REV-003) and the invoice lifecycle with simplified P0 VAT (REV-007).

| ID | Decision | Approved scope | Status |
|---|---|---|---|
| REV-001 | Scope and exclusions | No payroll/tax filing/live banks; tested slice first | Approved |
| REV-002 | Authentication and roles | Owner-only workflow; defer invitations/reset/verification | Approved |
| REV-003 | Account management | Seed defaults; protect system accounts; archive safely | Approved |
| REV-004 | Manual journals and reversals | Contribution and controlled corrections only | Approved |
| REV-005 | Money/date policy | GBP/USD/EUR; 2dp; HALF_UP line totals; no future postings | Approved |
| REV-006 | Customers | Minimal fields, archive, issued billing snapshot | Approved |
| REV-007 | Invoice lifecycle and pricing | Draft/issued/partially paid/paid/void; simplified VAT in P0; no discounts; server totals | Approved |
| REV-008 | Void and payment reversal | Void only with no effective payments; linked reversals | Approved |
| REV-009 | Payment idempotency | Business-scoped key; replay same payload, conflict otherwise | Approved |
| REV-010 | Expenses | Paid only; negative cash allowed; controlled corrections | Approved |
| REV-011 | Dashboard periods | All-time default; distinguish flows and as-of balances | Approved |
| REV-012 | Locale and timezone | User locale; business timezone independent of currency | Approved |
| REV-013 | FX scope | Historical rates; foreign expenses first | Approved |
| REV-014 | AI workflow | Pre-posting suggestion; explicit user submission | Approved |
| REV-015 | Optional extensions | Defer P2, including agreed Stripe test-mode extension | Approved |
| REV-016 | API/performance limits | Bounded pagination; no invented SLA | Approved |

## 16. Next design deliverables

Architecture, database schema, API and testing strategy are approved v1.0 companion documents. Next: AGENTS.md, repository verification and backlog generation. Record significant decisions in ADRs as needed. This specification does not establish actual repository state or verify any implementation.

## Frontend delivery companion
Approved FE-001–013 are recorded in frontend-specification.md; no product scope change. NightFalcon is a pre-release review task, not a product feature.
