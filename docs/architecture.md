# LedgerFlow — System Architecture

**Version:** 1.1 — approved (14 of 14 decisions approved)  
**Date:** 17 December 2026  
**Normative product baseline:** `docs/requirements.md` v1.0  
**Status:** design, not evidence of implementation.

## 1. Architectural goals and constraints

LedgerFlow is a synthetic-data accounting prototype. Prioritise a working P0 vertical slice, correctness, testability and explainable decisions over infrastructure breadth. P1 adds foreign-currency expenses and human-supervised AI; P2 remains deferred. Preserve all approved product requirements, including invoice VAT. No live banking, real payment processing, production tax compliance or microservices. Stripe test-mode Checkout is deferred to P2; see API §14. Target usable demo 23 December, freeze 28 December, interview-ready 31 December. Do not sacrifice independent interview practice to optional infrastructure.

## 2. System context and technology

```mermaid
flowchart LR
    U[Business owner] --> W[React TypeScript browser UI]
    W -->|HTTPS /api/v1| B[Spring Boot modular monolith]
    B --> D[(PostgreSQL)]
    B -. P1 optional .-> A[AI provider]
```

| Layer | Approved technology | Rationale |
|---|---|---|
| Backend | Existing Java 25, Spring Boot, Maven wrapper | Retain established repository tooling; typed domain and transaction support |
| HTTP | Spring MVC, Bean Validation, Jackson | Explicit DTO contracts and validation |
| Persistence | Spring Data JPA/Hibernate, PostgreSQL, Flyway | Relational constraints, transactions, reproducible schema |
| Security | Spring Security, server-side sessions, CSRF | Simple first-party browser authentication |
| Frontend | React, TypeScript, Vite | Typed component-based UI |
| UI | MUI, React Hook Form, Zod | Reusable accessible forms and validation |
| Server state | TanStack Query | Scoped caching, invalidation, mutation state |
| Localisation | react-i18next, Intl | Translation and locale-sensitive presentation |
| Testing | Existing JUnit setup, Mockito, MockMvc, Testcontainers; Vitest, Testing Library, Playwright, Storybook | Layered verification against real PostgreSQL |
| Runtime | Docker Compose for PostgreSQL; local backend/frontend development; GitHub Actions | Reproducible demo and CI |

**ARC-001 — Approved:** retain existing Java/Spring/Maven/CI versions; add only necessary dependencies. Exact versions and current repository layout must be checked before changes. Libraries above are approved design choices, not verified Intuit internal tooling. Do not upgrade working infrastructure solely for this document.

## 3. Modular monolith

One backend process and one relational database, organised by business capability rather than a single global controller/service/repository hierarchy. Each module owns its writes and exposes narrow application interfaces. Synchronous calls are appropriate for operations requiring atomic consistency. No message broker, distributed transaction or internal HTTP calls.

| Module | Responsibility | Requirement families |
|---|---|---|
| identity | Registration, credentials, sessions, locale | AUTH, I18N |
| business | Business settings, membership, access checks, creation orchestration | BUS, MEM |
| ledger | Accounts, system identifiers, journal posting, reversal, contribution | ACC, LED, BAL, FIN |
| customer | Customer lifecycle and billing snapshots | CUS |
| invoice | Drafts, pricing, VAT, issuance, void, invoice lifecycle | INV, VAT |
| payment | Payment recording, history, reversal, idempotency | PAY |
| expense | Paid expenses, correction, duplicate prevention | EXP |
| reporting | Read-only projections and dashboard | REP |
| fx (P1) | Historical exchange rates and conversion | FX |
| categorisation (P1) | Provider adapter, validated suggestions, evaluation | AI |
| shared | Money, currency, clock, error primitives; no business orchestration | FIN, NFR |

```mermaid
flowchart TD
    BusinessCreation --> Business
    BusinessCreation --> Ledger
    Business --> Identity
    Invoice --> Customer
    Invoice --> Ledger
    Payment --> Invoice
    Payment --> Ledger
    Expense --> Ledger
    Expense -. P1 .-> FX
    Categorisation -. P1 .-> Ledger
    Reporting --> Ledger
    Reporting --> Invoice
    Reporting --> Payment
    Reporting --> Expense
```

All tenant-facing use cases additionally depend on a narrow business access interface; omitted from diagram for clarity. Business creation orchestration sits outside business and ledger internals to avoid a business↔ledger cycle. Reporting reads projections rather than mutating other modules. Categorisation does not call expense posting. Payment may call invoice's locked lifecycle interface; invoice must not depend on payment implementation. Invoice owns outstanding/status consistency; payment history is owned by payment. Use architecture tests to enforce boundaries when practical.

**ARC-002 — Approved:** package-by-feature modular monolith, plain Spring interfaces and architecture tests; no mandatory Spring Modulith framework or separate Maven module per feature.

### 3.1 Suggested source organisation

```text
backend/src/main/java/<existing-root-package>/
  identity/
  business/
  ledger/
    api/             # public module contracts and HTTP DTOs/controllers
    application/     # use cases and transaction orchestration
    domain/          # entities, value objects, invariants
    persistence/     # repositories and query implementations
  customer/
  invoice/
  payment/
  expense/
  reporting/
  shared/
backend/src/main/resources/db/migration/
frontend/src/
  app/               # providers, routing, shell
  features/          # auth, businesses, ledger, customers, invoices, payments, expenses, dashboard
  components/ui/
  lib/               # API client, money formatting, query keys
  locales/
docs/
```

Adapt to actual repository layout. Avoid empty layers and duplicate domain/persistence models where no benefit exists. JPA entities may implement domain behaviour directly; never serialize them as HTTP responses. Controllers validate transport shape, application services orchestrate, domain methods enforce business invariants, repositories persist. No generic base service or repository abstractions without demonstrated need.

## 4. Authentication and tenant isolation (AUTH, BUS, MEM)

**ARC-003 — Approved:** Spring Security server-side session with HttpOnly cookie; same-origin frontend/API in packaged demo and Vite proxy in development. Secure cookie over HTTPS, SameSite=Lax, CSRF token on unsafe methods including login/logout as appropriate; rotate session ID on login, invalidate on logout. Use Spring Security password encoder (BCrypt with benchmarked cost); normalize email consistently and enforce database uniqueness. No JWT, OAuth, password recovery or invitation workflow in P0. Local HTTP exception only for development. Do not log passwords, cookies or CSRF tokens.

Use explicit business ID in routes (`/api/v1/businesses/{businessId}/...`), never a mutable server-side current-business setting. Resolve authenticated user from security context; verify OWNER membership before use case execution. Membership role belongs to user/business pair, not global user. ACCOUNTANT/VIEWER are future roles; deny unsupported operations by default. Scope repository queries by business and resource ID; never trust a client-supplied owner or tenant field. Nested resource lookup checks parent and tenant. Database composite foreign keys provide defence in depth. Return 404 for inaccessible tenant resources to avoid disclosure, 401 for unauthenticated requests; 403 for authenticated role/CSRF denial where appropriate. Test every financial write and representative reads against another business. User locale is identity-scoped, business timezone/currency business-scoped.

Business creation: one transaction creates business, OWNER membership and default chart. Seed by stable system key (CASH, RECEIVABLES, OWNER_EQUITY, SERVICE_REVENUE, GENERAL_EXPENSE, VAT_PAYABLE), never by display name. Protect these accounts from archive/delete/type change; all used account types immutable. Reversals may reference archived accounts. Lock business row for base-currency change and first posting to prevent race; see section 7.

## 5. Domain and persistence principles

**ARC-004 — Approved:** PostgreSQL, Flyway versioned SQL migrations, JPA mappings; Hibernate schema validation rather than automatic schema mutation. UUID identifiers, explicit business ownership, string enum values with constraints, UTC timestamptz for audit timestamps, date for accounting dates. Use foreign keys, NOT NULL, unique constraints, positive amount checks, composite tenant keys and indexes. Database schema document will specify exact fields, precision and indexes. No soft-delete framework: explicit archived/void/reversed semantics. No cascade deletion of posted financial history.

Core entities: User, Business, BusinessMembership, Account, JournalEntry, JournalLine, Customer, Invoice, InvoiceLine, Payment, Expense, IdempotencyRecord; P1 ExchangeRate and CategorySuggestion. Owner contributions use a dedicated Contribution record (DB-005). Journal source identity unique by business, event type and event ID. Reversal link unique per original; prohibit reversal of reversal. Financial source records link to journal; no generic polymorphic association relied upon as sole integrity mechanism.

Invoice number assigned at issue; business-scoped unique constraint; gaps allowed. Per-business counter updated under lock (not MAX+1). Issued billing snapshot and applied tax amounts immutable. Draft edits use optimistic version checking to avoid lost updates. Account balances are derived from posted journal lines, not mutable balance columns. Invoice outstanding/status is persisted as a controlled projection (see ARC-007); ledger remains authoritative for accounting balances.

## 6. Money, VAT and dates

Use BigDecimal constructed from decimal strings; compare numerically using compareTo; never double/float for monetary calculation. P0 supports GBP/USD/EUR, scale 2 for posted money; explicit HALF_UP for invoice calculations. Reject excess precision on entered payments/expenses instead of silently rounding. Quantity, unit price and tax rate may require higher precision; use bounded precision and maximum values in the approved schema/API. Reject values that overflow supported precision. Reject any invoice whose rounded net line amount is zero (approved validation to preserve positive postings; ARC-005). Zero VAT valid; omit zero-value journal lines.

```text
netLine = round(quantity × unitPrice, 2, HALF_UP)
vatLine = round(netLine × taxRatePercent / 100, 2, HALF_UP)
grossLine = netLine + vatLine
invoiceNet = sum(netLine)
invoiceVAT = sum(vatLine)
invoiceGross = invoiceNet + invoiceVAT
```

Server computes totals; client preview is advisory. Snapshot applied rates and amounts at issuance. Rate range 0–100% inclusive for synthetic tax only; no country inference. Revenue lines grouped by selected active revenue account; VAT liability credited only when positive. Gross receivable debited. Payment reduces receivable and increases cash; no second revenue/VAT recognition. Void reverses original journal exactly. Expense tax recovery excluded. Money JSON values decimal strings with explicit currency. UI parses locale-specific inputs into canonical decimal strings; use decimal arithmetic library for previews if needed, not JS Number. Dates use ISO local dates and UTC timestamps; inject Clock and derive today from business timezone. No future posted dates; due date >= issue date.

**ARC-005 — Approved:** shared Money value object and central invoice pricing policy; rate bounds and zero-rounded-net rejection above. Exact precision limits are defined in the approved database/API specifications.

## 7. Financial transaction architecture

**ARC-006 — Approved:** one database transaction per financial command, Spring @Transactional on public application service methods invoked through Spring proxy. Ledger posting participates in caller transaction (MANDATORY for internal posting interface); never REQUIRES_NEW. Roll back on all financial failures, including checked exceptions if used. No remote calls inside financial transactions. Flush when needed to surface constraint failures; do not swallow exceptions and commit partial state.

JournalPostingService accepts business ID, event identity, date, description and positive debit/credit lines. It validates tenant, account type where workflow requires it, active status (except controlled reversal), currency, at least two lines and exact equality of debit and credit sums. Persists immutable entry and lines. Only this interface writes journals. Reversal loads original, verifies eligible source workflow, swaps directions with exact original amounts and links original. Source-specific service controls state changes; no unrestricted journal endpoint. Use DB constraints for row-level invariants; cross-row balance validated in service and integration tests, not claimed to be enforced by ordinary CHECK constraints. Application DB role should not expose ad hoc writes; stronger DB triggers/permissions are optional hardening, not P0 promise.

### 7.1 Concurrency and lock order

**ARC-007 — Approved:** PostgreSQL READ COMMITTED for writes, pessimistic row locks for financial state transitions. For P0, deliberately serialize financial mutations and account archival/base currency changes per business by locking business row first; then lock invoice/source rows as needed, then related accounts in deterministic ID order if needed. This simplifies race prevention at the cost of same-business write throughput; different businesses remain concurrent. All relevant mutation paths must obey order, including draft issue/edit, payment reversal, void, expense correction and account archival. Membership changes deferred; future changes must coordinate with access checks. Keep transactions short. No in-memory locks. Use invoice paid amount/status as transactionally maintained projection, reconcile against effective payment history; outstanding = gross − paid. Drafts/void excluded from outstanding. Consider narrower invoice-level locks only after measuring contention and preserving cross-resource invariants.

### 7.2 Payment example

```mermaid
sequenceDiagram
    participant C as Controller
    participant P as PaymentService
    participant D as PostgreSQL
    participant I as Invoice module
    participant L as Ledger module
    C->>P: record payment + idempotency key
    P->>D: BEGIN; lock business
    P->>D: lookup/claim idempotency key
    P->>I: lock invoice; validate outstanding
    P->>D: insert payment
    P->>L: post cash debit / receivable credit
    L->>D: insert balanced journal and lines
    P->>I: update paid projection and status
    P->>D: store original result; COMMIT
    P-->>C: payment response
```

If any step fails, all writes roll back. Two £600 payments against £1,000 cannot both succeed: second transaction observes £400 remaining. Payment date must not precede invoice issue date (ARC-009). Reversal restores outstanding and state, retaining original payment; void only when effective payments zero. Correction date must not precede original event; use explicit effective date, no future date. Expense reversal and replacement commit together when requested as a single correction. Cash may go negative.

### 7.3 Idempotency

**ARC-008 — Approved:** require Idempotency-Key for payment, expense and contribution creation; scope by business + operation + key. Also require keys for correction commands where retry could create another event; issue/void/reversal protected by state and unique source/reversal constraints. Validate key length/format in API spec. Store canonical semantic payload hash (including resource ID, normalized decimal values, dates, optional fields) and original successful response/status in same transaction. Under business lock check existing key before current-state validation; same payload returns original response even if invoice later changes, different payload returns 409. Failed transactions leave no success record; retry permitted. Unique DB constraint is final guard. Retain keys for financial record lifetime. Frontend generates one key per intended action and reuses on network retry; new intention gets new key. Never retry with fresh key automatically. Authentication and tenant authorization always precede replay. Do not store credentials in idempotency data.

## 8. Invoice and customer lifecycle

Customer archive prevents new invoices; issuance revalidates customer and revenue account activity, snapshots billing details and prices. Draft editable/deletable; no journal. Issue atomically assigns number, stores immutable financial details and posts gross AR debit, net revenue credit(s), VAT credit if nonzero. Issued -> partially paid or paid; payment reversal can return to issued/partially paid. Void terminal, requires no effective payments, reverses original issue journal. Overdue derived from due date and outstanding, not stored state. No direct status update endpoint. Use optimistic draft version and return conflict on stale edits. Customer archive must coordinate with issue through business lock. Historical invoice details unaffected by customer changes.

**ARC-009 — Approved:** explicit command endpoints, optimistic draft edits, payment date not before issue date and reversal date not before original. These date restrictions are approved refinements. Repeated issue/void must not create duplicate journals; repeat issue/void returns 409 as defined in API spec.

## 9. Reporting and query design

Read-only reporting service queries posted journals using SQL/JPA projections, grouped by account type and event type. Avoid loading entire entity graphs. Cash and receivables as of inclusive end date; revenue/expenses/profit and cash movements within requested range; default all-time. Profit = net revenue − net expenses; VAT excluded from profit, included in gross receivables. Equity includes accumulated earnings once, no period closing. As-of outstanding derived from receivable postings or effective dated invoice/payment/reversal history, not today's invoice status. Historical void/reversal affects reports on its effective date. Distinguish contribution, receipt, expense and reversals in movement categories. Use a single aggregate query or read-only REPEATABLE READ transaction for consistent multi-query dashboard snapshot. Stable ordering (date plus ID tie-breaker), page default 20 max 100, explicit filters. Index business/date, account and source lookups; validate query plans with representative synthetic data. Avoid N+1 with projections or deliberate fetch plans; no eager loading by default.

**ARC-010 — Approved:** derive reporting directly from ledger, no materialized balances/cache in P0; consistent snapshot for dashboard. Add projections only if measured need.

## 10. HTTP API and error handling

REST JSON `/api/v1`, explicit DTOs and Bean Validation. Proposed routes (full contracts in API specification):

| Resource | Operations |
|---|---|
| /auth | register, login, logout, session, CSRF bootstrap |
| /businesses | list, create, settings |
| /businesses/{b}/accounts | list, create, archive |
| /businesses/{b}/ledger | list/filter journals, detail |
| /businesses/{b}/contributions | record, controlled reversal |
| /businesses/{b}/customers | list/search/create/update/archive |
| /businesses/{b}/invoices | list/create draft/view/update/delete draft |
| /businesses/{b}/invoices/{i}/issue, /void | explicit transitions |
| /businesses/{b}/invoices/{i}/payments | record/list |
| /businesses/{b}/invoices/{i}/payments/{p}/reverse | controlled reversal |
| /businesses/{b}/expenses | record/list/detail; reverse/correct commands |
| /businesses/{b}/dashboard | date-filtered metrics |
| /businesses/{b}/expense-category-suggestions | P1 pre-posting suggestions |

Use 201 for creation, 200 for reads/commands with result, 204 for deletion/logout, 400 for malformed input, 401/403/404 as above, 409 for state/version/idempotency conflicts, 422 for well-formed but invalid financial commands, 500 for unexpected failure. Spring ProblemDetail (RFC 9457) with stable machine code, field errors and correlation ID; no stack traces or sensitive data. Localise messages in UI using stable codes. Exact endpoints/status mapping and payloads are defined in API v1.0, including transient 503. Never expose entity internals. Same-origin CORS not required; if separate dev origin unavoidable use explicit allowlist and credentials, not wildcard.

**ARC-011 — Approved:** versioned API, command endpoints, ProblemDetail and status conventions above.

## 11. Frontend architecture

Feature folders own routes, forms, query hooks and feature components. Shared API client handles session/CSRF, decimal strings and ProblemDetail. TanStack Query keys include business ID and filters; invalidate affected invoice/payment/ledger/dashboard queries after committed mutations. Cancel old requests on business switch and avoid rendering previous tenant data; clear private cache on logout. No optimistic financial balance updates; show pending state and server-confirmed result. React Hook Form + Zod for input feedback, server authoritative. Route guards improve UX but never substitute backend authorization. Debounce search, paginate lists, disable duplicate submission while pending; idempotency still required. Use accessible labels, focus, keyboard controls, loading/empty/error states and responsive layouts. Storybook-driven development and independent browser/component tests for significant reusable UI states, not every page.

react-i18next dictionaries en-GB/en-US/de-DE; Intl formatting with explicit currency; locale preference persists on user. Business timezone independent. Parse locale decimal separators explicitly and reject ambiguous grouping; retain canonical strings. Local dates displayed without UTC conversion. No currency conversion from locale switch.

**ARC-012 — Approved:** TanStack Query for server state, local React state for UI, no Redux initially; pessimistic financial mutations; frontend stack above. Prefer same-origin packaged demo, Vite proxy locally.

## 12. P1 extensions

FX: define explicit rate direction (base units per one foreign unit), positive exact decimal rate, date and provenance. Convert foreign paid expense to base currency using explicit HALF_UP; both journal sides use same rounded base amount. Preserve original amount/currency, applied rate/date/source and base amount on posted expense. Reject missing/invalid rate or zero rounded base posting. Historical records unaffected by rate changes. No foreign invoices/payments, gains/losses or revaluation in initial P1. Rate provider not required. Exact precision and rate selection policy are defined in database/API v1.0.

AI: provider port returns structured suggestion (allowed account ID, rationale). Fake deterministic adapter default, optional live adapter behind configuration. Only synthetic description and necessary allowed categories sent; treat description/output as untrusted, validate schema, length, active expense account and tenant. Timeout and failure fallback to manual entry. Provider call outside financial transaction; revalidate category at expense submission. Persist suggestion/input and user decision separately from authoritative expense. No autonomous posting or tools. Evaluate labelled synthetic set, accuracy and invalid-output rate; test prompt injection and provider failures. No live API dependency in CI/demo.

**ARC-013 — Approved:** synchronous bounded AI suggestion request with provider abstraction and fake default; no queue/vector database/agent framework. FX and AI implementation details deferred until P0 stable.

## 13. Deployment, operations and scaling

Local development: PostgreSQL container with persistent volume, backend via existing Maven wrapper, Vite dev server proxy. Packaged demo: build frontend and serve static assets through same origin (Spring Boot static resources or reverse proxy); choose simplest verified path. Environment variables for secrets and DB connection, example config without credentials. Flyway migrations applied once per deployment in future multi-replica setup; local startup migration acceptable. Synthetic seed opt-in, idempotent and separate from production-like migrations. Actuator health endpoint with minimal public detail, structured logs with request correlation ID, event ID and failure code; no financial descriptions, credentials or sensitive payloads in logs. CI runs tests/build; Docker/Testcontainers availability must be verified. Backup demo dataset and recording.

Future scale: stateless application business logic behind load balancer; current in-memory HTTP sessions prevent transparent replica failover, so migrate to shared Spring Session store or redesign auth before scaling. PostgreSQL remains single write authority; connection pool limits per replica; avoid read replica for read-after-write or transactional validation. Business-level locking limits hot tenant throughput; measure then narrow locks. Read replicas/aggregate projections only with explicit consistency policy. No Kubernetes, Redis, broker or load balancer required for MVP. Do not claim production readiness or benchmark results.

**ARC-014 — Approved:** local-first deployment, no cloud infrastructure required; shared sessions and horizontal scaling are documented future changes, not implemented P0 features.

## 14. Verification strategy and traceability

| Risk | Required verification |
|---|---|
| Money/VAT | Unit tests for rounding, multiple rates, zero tax, mixed revenue accounts, invalid precision |
| Ledger | Unit invariant tests; PostgreSQL integration tests for persistence, tenant constraints and rollback |
| Concurrency | Separate real transactions/connections, coordinated concurrent payments and issue/void races |
| Idempotency | Same-key replay, different payload conflict, concurrent retries, rollback then retry |
| Security | MockMvc session/CSRF and tenant tests; guessed IDs, nested resources, logout |
| Reporting | Approved £5,000 contribution scenario; VAT example; historical reversal/date range reconciliation |
| UI | Component tests for form/errors/locales; Playwright invoice/payment/expense/dashboard journey |
| AI/FX P1 | Fake provider, malformed output, timeout, injection; deterministic rate snapshots and conversion |

Use existing CI and JUnit version; real PostgreSQL Testcontainers rather than H2 for DB-specific guarantees. Tests must fail if invariant broken. Architecture tests for forbidden module dependencies. No arbitrary coverage target. Testing strategy document defines fixtures, commands and CI gates. Every GitHub issue references exact requirement IDs and architecture decision IDs, dependencies, acceptance criteria and tests. Do not assume earlier conversational requirement numbering matches approved v1.0; use actual file IDs.

## 15. Implementation order

1. Verify repository tooling and migrations; shared error/money/date primitives as needed.
2. Identity, membership, business creation and seeded chart (first end-to-end slice).
3. Ledger posting, contribution, account management and history.
4. Customer and invoice draft/issue with VAT.
5. Payment, reversal, void, expense and corrections; concurrency/idempotency tests.
6. Dashboard and localisation; frontend built alongside each vertical slice, not deferred until end.
7. Stabilise P0, demo and regression tests; P1 FX/AI only if time allows; P2 deferred.

## 16. Architecture review checklist

All 14 ARC decisions are approved. Product requirements remain approved.

| ID | Decision | Recommended default | Status |
|---|---|---|---|
| ARC-001 | Stack | Retain existing tooling; add listed libraries as needed | Approved |
| ARC-002 | Modularity | Feature packages, narrow interfaces, no extra framework | Approved |
| ARC-003 | Auth | Session cookies + CSRF, explicit tenant routes | Approved |
| ARC-004 | Persistence | PostgreSQL/Flyway/JPA, UUIDs, tenant constraints | Approved |
| ARC-005 | Money | Money value object, rate 0–100%, reject zero rounded net | Approved |
| ARC-006 | Transactions | One transaction, synchronous mandatory ledger posting | Approved |
| ARC-007 | Concurrency | Business-first lock, paid projection, narrower locks later | Approved |
| ARC-008 | Idempotency | Durable key/hash/result, financial create/correction commands | Approved |
| ARC-009 | Lifecycle | Command endpoints, draft version, chronological corrections | Approved |
| ARC-010 | Reporting | Ledger-derived queries, consistent snapshot | Approved |
| ARC-011 | API | /api/v1, ProblemDetail, explicit status conventions | Approved |
| ARC-012 | Frontend | TanStack Query, no Redux, server-confirmed writes | Approved |
| ARC-013 | P1 | FX snapshots, bounded synchronous AI, fake default | Approved |
| ARC-014 | Deployment | Local-first, future shared sessions for replicas | Approved |

## 17. Follow-up deliverables and open details

Database schema, API specification and testing strategy are approved v1.0 companion documents. AGENTS.md: implementation conventions, financial invariants, prohibited shortcuts, review process. ADRs: record approved major trade-offs. Generate GitHub issues after these contracts are sufficiently defined; group related requirements into testable vertical slices. Actual repo/package/dependency state not inspected in this drafting step; reconcile before implementation. No files in user's repository changed by this document.

## Approved frontend amendment (FE-001–013)
See frontend-specification.md and design-system.md. MUI replaces Tailwind/shadcn/Radix; use React Router, TanStack Table, Recharts. Springdoc OpenAPI and Swagger UI generate contract; openapi-typescript generates frontend types. Deliver integrated vertical slices; NightFalcon is a pre-release review tool only. Verify dependency compatibility.
