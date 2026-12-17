# LedgerFlow — REST API specification

**Version:** 1.1 — approved | **Date:** 17 December 2026

Basis: requirements v1.0, architecture v1.0 and database schema v1.0. This is a design contract, not an implemented or verified API. P0 is mandatory, P1 follows stable P0, P2 is deferred. Stripe test-mode extension recorded in requirements §12; no live payments. All eleven API design decisions were approved on 17 December 2026.

## 1. Conventions

Base path `/api/v1`; JSON UTF-8, `Content-Type: application/json` for bodies, `Accept: application/json`. All business resources use `/businesses/{businessId}` (abbreviated **B** below, relative to base path). IDs are UUID strings. All JSON properties use camelCase; database uses snake_case. DTOs are not JPA entities. Unknown write properties rejected (400); never accept client-calculated totals, tenant ownership, journal IDs, status or actor fields as writable properties. Required fields cannot be null; optional text may be omitted or null; trim text and normalize blank optional text to null. Full PUT replaces writable fields; omitted optional fields clear them. Dates ISO `YYYY-MM-DD`; timestamps UTC ISO-8601. No locale-dependent API values.

Money is a decimal string, no exponent, grouping, sign for positive inputs, or binary floating point. Amounts and unit prices max 17 integer digits and 2 fractional digits; quantity max 8 integer and 4 fractional digits; VAT max 4 fractional digits and 0–100; FX rate max 12 integer and 12 fractional digits. Reject excess precision and overflow before database write. Output money exactly 2 decimal places. Quantity/rate output plain decimal strings. Supported currencies GBP/USD/EUR. Business-local today controls effective dates; posted events cannot be future dated. Server calculates net per line HALF_UP to 2dp, VAT on rounded net HALF_UP to 2dp, gross net+VAT; sum lines. Reject zero rounded net. Locale en-GB/en-US/de-DE independent of currency.

### Collections

All list endpoints return `{ "items": [], "page": 0, "size": 20, "totalElements": 0, "totalPages": 0 }`. Zero-based page, size 1–100 default 20; invalid values 400. Out-of-range page returns empty items. Stable sort with ID tie-breaker; no arbitrary sort expression. Date filters `from`/`to` inclusive, either optional, from <= to. Search `q` trimmed case-insensitive substring, max 200 chars; escape SQL LIKE metacharacters. No unbounded list. Nested lines in invoice/journal detail are not independently paginated; maximum 100 invoice lines, generated journal lines bounded by workflow. List DTOs omit nested lines. Detail returns full lines. Payment history separately paginated.

## 2. Authentication and security (AUTH, BUS, MEM, NFR-001)

Same-origin session cookies; HttpOnly, SameSite=Lax, Secure in HTTPS; local HTTP development exception. CSRF token fetched via GET `/auth/csrf`, returned as `{ "token": "...", "headerName": "X-CSRF-TOKEN" }`; use header on all unsafe methods including registration/login/logout. Fetch fresh token after login/logout (session/token rotation). No tokens in localStorage. No credentials in logs. Session endpoint returns 401 when anonymous. All protected responses and CSRF responses `Cache-Control: no-store`. API returns JSON errors, not redirects to HTML login. Use Spring Security session fixation protection. BCrypt with benchmarked cost; password length 12–64 characters and maximum 72 UTF-8 bytes (reject rather than truncate). Email trim/lowercase Locale.ROOT, valid format max 254. No password reset/verification/invites P0.

| Method | Path | Request | Success |
|---|---|---|---|
| GET | /auth/csrf | — | 200 token DTO |
| POST | /auth/register | email, password | 201 User; no automatic login |
| POST | /auth/login | email, password | 200 User + session cookie |
| GET | /auth/session | — | 200 User |
| POST | /auth/logout | empty | 204; invalidate session |
| PUT | /users/me/locale | locale | 200 User |

User = `{id,email,locale,createdAt}`; no password hash. Duplicate normalized email 409 EMAIL_ALREADY_REGISTERED (synthetic prototype; enumeration risk to revisit for production). Invalid credentials generic 401 INVALID_CREDENTIALS. Registration Location omitted because no public user resource; other resource creation Location points to detail endpoint where available.

Every B endpoint requires authenticated OWNER membership in that business. Missing/nonmember tenant or wrong nested resource -> 404; known membership with unsupported role -> 403. Scope all lookups by business and parent IDs. Never use client-supplied user ID for authorisation. CSRF failure 403 (may precede authentication depending on security filter order). P0 owner-only; no customer login. User locale endpoint identity-scoped.

## 3. Business management

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | /businesses | page,size | 200 page of Business |
| POST | /businesses | name,baseCurrency,timezone? | 201 Business |
| GET | B | — | 200 Business |
| PUT | B/settings | name,baseCurrency,timezone | 200 Business |

Business = `{id,name,baseCurrency,timezone,role,createdAt,updatedAt}`. Name nonblank <=200; timezone valid IANA identifier <=64, default Europe/London. Create atomically seeds approved accounts and OWNER membership. List only user's memberships, name then ID. Settings currency change rejected 409 if any journal or draft exists; lock business before check. No deletion or membership mutation. Switching business is client route selection, not server session mutation.

## 4. Accounts and ledger (ACC, LED, BAL)

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | B/accounts | type?,archived? (default false),asOf?,page,size | 200 page of Account |
| POST | B/accounts | code,name,type | 201 Account |
| GET | B/accounts/{accountId} | asOf? | 200 Account |
| POST | B/accounts/{accountId}/archive | empty | 200 Account |
| GET | B/ledger | from?,to?,accountId?,page,size | 200 page of JournalSummary |
| GET | B/ledger/{journalId} | — | 200 Journal |

Account = `{id,businessId,code,name,type,systemKey,archivedAt,balance,currency,asOf}`. Code nonblank <=20 unique per business, name <=200, type ASSET/LIABILITY/EQUITY/REVENUE/EXPENSE. Protected system accounts cannot archive; ordinary archive repeated returns current archived record. No account edits/deletion in initial API. Account balance derived from posted lines through asOf (default today); debit-normal asset/expense, credit-normal others. Account list code then ID. Ledger sorted effectiveDate descending, createdAt descending, ID descending. Account filter matches any line but detail shows full journal.

JournalSummary = `{id,businessId,effectiveDate,description,currency,sourceType,sourceId,reversesEntryId,createdBy,createdAt}`. Journal adds `lines` array of `{id,accountId,lineNumber,direction,amount}` ordered by lineNumber. Direction DEBIT/CREDIT; source types exactly database enum. All journals posted, immutable; no generic create/edit/delete/reverse endpoint. Controlled source commands only. Journal detail includes archived accounts by reference; account detail remains accessible.

### Owner contributions

| Method | Path | Request | Success |
|---|---|---|---|
| POST | B/contributions | amount,currency,effectiveDate,description | 201 Contribution; key required |
| GET | B/contributions | from?,to?,page,size | 200 page |
| GET | B/contributions/{id} | — | 200 Contribution |
| POST | B/contributions/{id}/reverse | effectiveDate | 200 Contribution |

Contribution = `{id,businessId,amount,currency,effectiveDate,description,journalEntryId,reversalEntryId,createdBy,createdAt}`. Positive amount, base currency, description <=500 nonblank. Debit Cash, credit Owner Equity. Reverse exact original lines; date >= original and <= today. List date descending then ID. No direct edits. Reversal repeats 409 ALREADY_REVERSED.

## 5. Customers (CUS)

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | B/customers | q?,archived? default false,page,size | 200 page |
| POST | B/customers | CustomerInput | 201 Customer |
| GET | B/customers/{customerId} | — | 200 Customer |
| PUT | B/customers/{customerId} | CustomerInput | 200 Customer |
| POST | B/customers/{customerId}/archive | empty | 200 Customer |

CustomerInput = `{displayName,email?,billingAddress?,contactName?,phone?}`. Display name nonblank <=200; optional email valid <=254; address <=1000, contactName <=200, phone <=50. Customer adds id,businessId,archivedAt,createdAt,updatedAt. Search displayName/email, sort displayName then ID. Duplicate names allowed. Archive idempotent; no hard delete or unarchive; archived customer cannot be edited or used for new/issued drafts (409). Existing issued invoices retain snapshot. Customer is a business contact, not a user account. No userId input.

## 6. Invoices and VAT (INV, VAT)

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | B/invoices | q?,status?,customerId?,overdue?,from?,to?,page,size | 200 page of InvoiceSummary |
| POST | B/invoices | InvoiceInput | 201 Invoice |
| GET | B/invoices/{invoiceId} | — | 200 Invoice |
| PUT | B/invoices/{invoiceId} | InvoiceInput + version | 200 Invoice |
| DELETE | B/invoices/{invoiceId}?version=N | — | 204 |
| POST | B/invoices/{invoiceId}/issue | version | 200 Invoice |
| POST | B/invoices/{invoiceId}/void | effectiveDate | 200 Invoice |

InvoiceInput example:

```json
{
  "customerId": "11111111-1111-4111-8111-111111111111",
  "currency": "GBP",
  "issueDate": "2026-12-17",
  "dueDate": "2027-01-16",
  "lines": [{"description":"Consulting","quantity":"2","unitPrice":"500.00","vatRate":"20","revenueAccountId":null}]
}
```

Required customer, currency, dates, 1–100 lines; due >= issue; draft issue date may be future, actual issue requires <= today. Description <=500, quantity/unitPrice positive, vatRate optional default 0, revenueAccountId optional default protected Service Revenue; validate active same-business REVENUE. No client totals or line IDs. Full draft update replaces lines and increments version; version is nonnegative JSON integer (safe JS integer range), required for edit/delete/issue. Stale version 409 STALE_VERSION. Draft deletion only; repeated delete 404. Issue revalidates customer/accounts, locks business, assigns number (e.g. INV-000001), snapshots billing, posts Dr AR gross / Cr revenue net by account / Cr VAT Payable if nonzero. Void requires issued state and no effective payments, date >= issue and all payment reversal dates, <= today. Reverse issue journal exactly. Repeated issue/void 409 INVALID_INVOICE_STATE, never duplicate posting. No arbitrary status patch.

InvoiceSummary fields: id,businessId,customerId,invoiceNumber (display string or null),status,currency,issueDate,dueDate,netTotal,vatTotal,grossTotal,paidAmount,outstandingAmount,overdue,version,createdAt,updatedAt. Draft/void outstandingAmount = "0.00"; overdue false. Issued outstanding gross minus effective payments. Invoice detail adds billingSnapshot (null for draft; otherwise displayName,email,billingAddress,contactName,phone), issueJournalId,voidJournalId,createdBy,lines. Line output includes id,lineNumber,description,quantity,unitPrice,vatRate,revenueAccountId,netAmount,vatAmount,grossAmount. Example above yields net 1000.00, VAT 200.00, gross 1200.00. Invoice search number and customer display name (snapshot for issued); from/to filters issueDate; sort issueDate descending then ID. Status DRAFT/ISSUED/PARTIALLY_PAID/PAID/VOID; overdue derived, not status. Payment history via separate endpoint.

## 7. Payments (PAY)

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | B/invoices/{invoiceId}/payments | page,size | 200 page of Payment |
| POST | B/invoices/{invoiceId}/payments | PaymentInput | 201 Payment; key required |
| GET | B/invoices/{invoiceId}/payments/{paymentId} | — | 200 Payment |
| POST | B/invoices/{invoiceId}/payments/{paymentId}/reverse | effectiveDate | 200 Payment |

PaymentInput = `{amount,currency,paymentDate,reference?}`. Example `{ "amount":"400.00", "currency":"GBP", "paymentDate":"2026-12-17", "reference":"Bank transfer" }`. Reference <=200. Positive amount <= current outstanding; currency invoice/base currency; paymentDate >= issueDate and <= today. Only ISSUED/PARTIALLY_PAID accepted. Overpayment 422 PAYMENT_EXCEEDS_OUTSTANDING; invalid lifecycle 409. Lock business before reading invoice; record payment, update projection/status and post Dr Cash Cr AR in one transaction. No actual funds moved. Payment DTO adds id,businessId,invoiceId,journalEntryId,reversalEntryId,createdBy,createdAt. Sort paymentDate descending then ID. Reverse once with date >= original payment and <= today; restore outstanding and status atomically; repeat 409 ALREADY_REVERSED. No delete/edit/refund. Frontend refetches invoice after success or replay; replay response may reflect original payment state.

## 8. Expenses (EXP)

| Method | Path | Request / query | Success |
|---|---|---|---|
| GET | B/expenses | from?,to?,expenseAccountId?,reversed?,page,size | 200 page |
| POST | B/expenses | ExpenseInput | 201 Expense; key required |
| GET | B/expenses/{expenseId} | — | 200 Expense |
| POST | B/expenses/{expenseId}/reverse | effectiveDate | 200 Expense |
| POST | B/expenses/{expenseId}/correct | CorrectionInput | 200 CorrectionResult; key required |

ExpenseInput = `{expenseAccountId,amount,currency,expenseDate,description,merchant?,reference?}`. Positive amount, base currency, active same-business EXPENSE account, date <= today, description <=500 nonblank, merchant/reference <=200. Debit expense, credit cash; negative cash permitted. Expense adds id,businessId,journalEntryId,reversalEntryId,replacesExpenseId,createdBy,createdAt. List date descending then ID; reversed filter omitted includes all. No edits/deletes. Reverse once, date >= original. CorrectionInput = `{effectiveDate,replacement:{expenseAccountId,amount,currency,description,merchant?,reference?}}`; replacement expenseDate derived from effectiveDate. CorrectionResult = `{original: Expense,replacement: Expense}`. Reverse and replace in one transaction; original cannot branch; replacement can later be corrected. No expense VAT, unpaid bills or attachments. Reversal and correction preserve original records.

## 9. Dashboard (REP)

GET B/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD -> 200 Dashboard. Optional inclusive dates, to defaults business today, from omitted means all history through to. Reject future to and inverted range. Single consistent database snapshot. Cash and receivables balances as of to, revenue/expenses/profit and cash movement flows within range. Profit = revenue minus expenses; VAT excluded from revenue/profit. Cash movement values signed net by event category (reversals offset originals). Historical outstanding from dated AR journal lines, not current invoice statuses. Example (zero-tax invoice 1000, contribution 5000, payment 400, expense 100):

```json
{
  "currency":"GBP", "from":null, "to":"2026-12-17",
  "cashBalance":"5300.00", "revenue":"1000.00",
  "expenses":"100.00", "profit":"900.00",
  "outstandingInvoices":"600.00",
  "cashMovements":{"ownerContributions":"5000.00","customerReceipts":"400.00","expenses":"-100.00","net":"5300.00"}
}
```

No raw mixed currency aggregation, no cached balances. Empty business returns zero strings. Account balance queries use same sign convention; accounting equation verified in tests, not a statutory statement endpoint.

## 10. Idempotency and transaction contract

Require `Idempotency-Key` header (1–128 ASCII characters, proposed `[A-Za-z0-9._-]+`) for RECORD_PAYMENT, RECORD_EXPENSE, RECORD_CONTRIBUTION, CORRECT_EXPENSE. Missing/invalid key 400. Client generates UUID per intended operation and retains it across uncertain retries; new intent gets new key. Authenticate and authorize first; parse and canonicalize request; acquire business lock; check key before mutable-state validation. Scope business + operation + key. Canonical SHA-256 of deterministic JSON with operation, target IDs, normalized decimal strings, dates, trimmed text, explicit null/defaults; sorted keys, UTF-8, array order preserved. Do not hash credentials or raw JSON formatting. Same key/hash -> original status, semantic JSON and Location, optional `Idempotency-Replayed: true`; different hash -> 409 IDEMPOTENCY_CONFLICT. Successful record stored in same transaction as financial mutation; failures leave no key. Retain indefinitely for prototype. Concurrent duplicate waits then replays. State/unique constraints protect issue, void and simple reversal; retries of these commands may return 409, client reads resource to resolve uncertain outcome. No network calls inside financial transaction. All financial commands business-first pessimistic lock; draft edits optimistic version. Commit before success response. No automatic retry of arbitrary failed writes by frontend.

## 11. Error contract

Use RFC 9457 `application/problem+json` with stable code and correlation ID. Example:

```json
{
  "type":"about:blank", "title":"Unprocessable Content", "status":422,
  "detail":"Payment exceeds outstanding balance.",
  "instance":"/api/v1/businesses/.../invoices/.../payments",
  "code":"PAYMENT_EXCEEDS_OUTSTANDING", "correlationId":"example-request-id",
  "errors":[{"field":"amount","code":"EXCEEDS_OUTSTANDING","message":"Amount exceeds outstanding balance."}]
}
```

`errors` array empty when not field-specific; nested fields use `lines[0].quantity`. UI translates stable codes, not server prose. Correlation ID generated/validated server-side and returned in `X-Request-Id`. No stack traces, SQL, secrets, other tenant identifiers or raw provider responses.

| Status | Codes / situations |
|---|---|
| 400 | MALFORMED_REQUEST, VALIDATION_FAILED (shape/type/length/precision), INVALID_PAGINATION, INVALID_IDEMPOTENCY_KEY |
| 401 | AUTHENTICATION_REQUIRED, INVALID_CREDENTIALS |
| 403 | ACCESS_DENIED, CSRF_INVALID |
| 404 | RESOURCE_NOT_FOUND (including cross-tenant and wrong parent) |
| 409 | EMAIL_ALREADY_REGISTERED, ACCOUNT_CODE_EXISTS, STALE_VERSION, INVALID_INVOICE_STATE, ALREADY_REVERSED, IDEMPOTENCY_CONFLICT, ACCOUNT_PROTECTED, CUSTOMER_ARCHIVED, CURRENCY_CHANGE_BLOCKED |
| 422 | INVALID_AMOUNT, INVALID_DATE, CURRENCY_MISMATCH, PAYMENT_EXCEEDS_OUTSTANDING, INVALID_ACCOUNT_TYPE, ACCOUNT_ARCHIVED, INVOICE_HAS_PAYMENTS, MISSING_EXCHANGE_RATE, INVALID_EXCHANGE_RATE, TOTAL_OVERFLOW |
| 405/415 | METHOD_NOT_ALLOWED / UNSUPPORTED_MEDIA_TYPE |
| 500 | INTERNAL_ERROR (unexpected rollback) |
| 503 | TEMPORARILY_UNAVAILABLE (transient database/lock failure; retry same key where applicable) |

Malformed/unsupported enum or decimal syntax 400; valid decimal but nonpositive financial value 422. Foreign tenant reference 404 even when supplied in body. Translate known DB uniqueness failures; unexpected integrity errors remain generic 500. Never claim successful posting on rollback.

## 12. P1 — Historical FX

| Method | Path | Request / query | Success |
|---|---|---|---|
| POST | B/exchange-rates | originalCurrency,baseCurrency,rate,rateDate,provenance | 201 ExchangeRate |
| GET | B/exchange-rates | originalCurrency?,from?,to?,page,size | 200 page |
| GET | B/exchange-rates/{rateId} | — | 200 ExchangeRate |

ExchangeRate adds id,businessId,createdAt,createdBy. Base currency must match business; currencies differ; rate positive base units per original unit; date <= today; provenance nonblank <=200. Immutable; corrections create new rate. Sort rateDate descending, createdAt descending, ID. No external provider. Extend ExpenseInput and correction replacement with optional exchangeRateId: required for foreign currency, forbidden for same currency. Rate date <= expense date; explicit selection, no fallback. Base amount = round(original amount × rate,2,HALF_UP), positive and in bounds. Expense DTO adds baseAmount,baseCurrency,exchangeRateId,appliedRate,appliedRateDate,appliedRateProvenance; null rate fields for same currency. Reverse original base amount exactly. Reports unchanged, base currency only. Foreign invoices/payments not supported.

## 13. P1 — AI expense categorisation

POST B/expense-category-suggestions `{description}` -> 201 Suggestion. Description nonblank <=500, synthetic only. Suggestion = `{id,businessId,inputDescription,suggestedAccountId,rationale,provider,outcome,createdAt}`. Outcome VALID/INVALID/TIMEOUT/ERROR; only VALID has trusted active same-business expense account and rationale <=1000. Other outcomes return null account/rationale and UI manual fallback; provider timeout/error is a completed suggestion outcome, not a failed expense. Provider deadline 3 seconds, configurable; fake deterministic default. No financial transaction during provider call. GET B/expense-category-suggestions/{id} -> 200. No list/dismiss endpoint initially; dismiss locally. Extend expense input with optional suggestionId; user explicitly submits chosen expenseAccountId (may differ), validate suggestion tenant and VALID outcome, unique use, revalidate category. No automatic posting or calculations. Do not send credentials or real data; no raw provider output. Evaluation in tests.

## 14. P2 — Stripe test-mode payments (deferred)

Agreed extension, not an implemented contract. P0 Payment represents confirmed recorded payment, not payment attempt. Future PaymentAttempt tracks provider checkout/session ID, intended invoice/amount/currency and lifecycle. Proposed secure customer payment link, hosted Stripe Checkout, verified webhook and durable event deduplication. No customer login required. Server determines amount/currency; never trust browser success redirect. Webhook uses raw body signature verification, not browser session/CSRF; separate endpoint with provider authentication. Reuse financial posting logic only after verified successful payment, deduplicate provider payment identity as well as event ID. External calls outside DB transaction. Handle races with manual payments and other checkout attempts, overpayment/unapplied funds, settlement/fees, refunds and reconciliation before enabling real processing; do not silently discard confirmed external money. Test mode only. No P0 tables/dependencies or finalized public routes. CSV/reconciliation, mobile and MCP remain deferred.

## 15. Verification and implementation handoff

Each endpoint requires controller contract tests, auth/CSRF tests for protected writes, cross-tenant tests, validation and response shape tests. PostgreSQL integration tests for atomic business creation, invoice issuance/VAT, payment concurrency, idempotent replay/conflict, reversals, correction rollback, historical dashboard, FK constraints and stale draft version. Frontend tests for locale decimal conversion, business switch/cache clearing, pending/retry key retention, error mapping and AI fallback. OpenAPI 3.1 machine-readable contract to be generated/maintained during implementation and checked against DTOs; this Markdown is the design baseline, not an OpenAPI file. No live repo inspection or execution performed.

## 16. Approved design decisions

| ID | Approved decision | Status |
|---|---|---|
| API-001 | JSON conventions, bounded lists, 100 invoice lines, strict input DTOs | Approved |
| API-002 | Session/CSRF bootstrap, explicit login after registration, password limits | Approved |
| API-003 | Tenant-scoped paths and owner-only permissions; 404 isolation | Approved |
| API-004 | Business/account/customer routes; no account edit/unarchive initially | Approved |
| API-005 | Invoice version on edit/delete/issue; draft future date allowed; repeat issue/void 409 | Approved |
| API-006 | Payment/contribution/expense command DTOs, chronological reversals, correction response | Approved |
| API-007 | Durable idempotency on four operations, semantic replay, key format | Approved |
| API-008 | ProblemDetail codes, 400 vs 422 vs 409, transient 503 | Approved |
| API-009 | Dashboard date semantics and signed cash movement breakdown | Approved |
| API-010 | P1 FX explicit rate and AI outcome DTOs, 3-second configurable timeout | Approved |
| API-011 | Stripe P2 test mode only; detailed external payment contract deferred | Approved |

Approval recorded: API-001 through API-011, with no additional comments. Testing strategy v1.0 is approved. Next: AGENTS.md and issue backlog. Stripe P2 scope is recorded in requirements §12. Reconcile actual repository and dependency versions before coding.

## Approved contract tooling amendment (FE-002/003)
Springdoc OpenAPI and Swagger UI; generate TypeScript types with openapi-typescript from implementation schema, commit generated output and check drift in CI. Preserve decimal strings, error responses, session/CSRF and idempotency headers. Markdown remains approved design baseline; schema drift requires review. Restrict interactive docs to development or explicitly authorised access. No new endpoints approved by this amendment.
