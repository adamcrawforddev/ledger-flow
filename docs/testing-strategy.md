# LedgerFlow — Testing Strategy

**Version:** 1.2 — approved | **Date:** 17 December 2026

Basis: requirements v1.0, architecture v1.0, database schema v1.0 and approved API v1.0. Architecture and database designs are approved. Stripe test-mode is the P2 extension recorded in requirements §12. No implementation or test execution is claimed. Reconcile actual build tooling and dependency versions with the repository before changing CI.

## 1. Objectives and scope

Prove that financial operations preserve invariants, that failures cannot leave partial records, and that users cannot access another business's data. Prefer a tested vertical slice to broad unverified functionality. P0 is the release gate; P1 tests become mandatory when their features are enabled; P2 is deferred. Synthetic fixtures only. No real banking, payment credentials or live AI calls in CI.

## 2. Test layers and tools

| Layer | Proposed tools | Responsibility |
|---|---|---|
| Domain unit | JUnit (existing JUnit 6 if confirmed), parameterized tests | Money, VAT, state transitions, journal invariants |
| Service unit | JUnit, Mockito | Branches, orchestration, provider failures; not proof of database transactions |
| MVC contract | Spring MockMvc, Spring Security Test | DTOs, status codes, error bodies, CSRF, authorization |
| Persistence/integration | Spring Boot Test, Testcontainers PostgreSQL, Flyway | Real constraints, mappings, transactions, locks, queries |
| Module boundaries | ArchUnit or equivalent | Prevent forbidden dependencies and cycles |
| Frontend unit/component | Vitest, React Testing Library, user-event, MSW | Forms, locale parsing, query state, errors and retries |
| Isolated browser component | Storybook Vitest addon, Vitest Browser Mode, Playwright provider, accessibility addon | Real-browser story interactions and accessibility without backend |
| Browser E2E | Playwright, Chromium initially | Real frontend/backend/database journeys |
| Accessibility | axe integration plus manual keyboard checks | Labels, focus, errors, contrast and layout |

Use the Spring Boot dependency management already in the repo. Do not force a JUnit downgrade or introduce H2 as a substitute for PostgreSQL. Storybook is required for significant reusable component states and executable real-browser interaction tests, not a replacement for unit or full-stack assertions. Mock external boundaries, not the behaviour being tested.

## 3. Test organisation and conventions

Mirror production feature packages under `src/test/java`; use `*Test` for unit/MVC tests and `*IT` for integration tests. Configure Maven Surefire/Failsafe explicitly and verify both discover tests. Frontend tests colocated as `*.test.ts(x)` and `*.stories.tsx`; browser tests in `e2e/`. Paths are proposals pending repository inspection.

Use descriptive names such as `rejectsSecondConcurrentPaymentWhenOutstandingIsInsufficient`. Arrange–Act–Assert; assert observable outcomes and persisted state, not implementation details. Each test owns its fixtures; no order dependencies. Use builders for users, businesses, customers, drafts and posted events; use production commands to create valid financial fixtures except when intentionally testing invalid SQL. Freeze an injected Clock, e.g. 2026-12-17T12:00:00Z, and choose explicit business timezones. Use BigDecimal from strings, compare numerically where scale is irrelevant and assert exact two-decimal API output separately. Never use sleeps as synchronization or arbitrary retries to hide failures.

## 4. Financial unit tests (FIN, LED, BAL, INV, VAT)

| ID | Case | Expected result |
|---|---|---|
| T-MON-01 | 0.10 + 0.20 | Exactly 0.30 |
| T-MON-02 | Entered amount 1.001, zero, negative, overflow | Reject according to API shape/business validation contract |
| T-MON-03 | Quantity 1.0050 × unit price 1.00, VAT 20% | Net 1.01, VAT 0.20, gross 1.21 |
| T-MON-04 | Two lines each quantity 0.0050 × 1.00, zero VAT | Net total 0.02 (round each line first) |
| T-MON-05 | Positive quantity × price rounds to zero | Reject line |
| T-MON-06 | 1000.00 net at 20% | VAT 200.00, gross 1200.00 |
| T-MON-07 | Mixed rates and revenue accounts | Correct per-line totals and revenue allocation; zero VAT line omitted |
| T-MON-08 | Unsupported currency, future posted date, due date before issue | Reject |
| T-LED-01 | Balanced journal with two or more lines | Accept |
| T-LED-02 | Unbalanced, one line, nonpositive amount, invalid direction | Reject |
| T-LED-03 | Asset/expense vs liability/equity/revenue normal balances | Correct debit/credit signs |
| T-LED-04 | Reversal | Same amounts, swapped directions, original unchanged |
| T-INV-01 | Draft → issued → partially paid → paid | Correct outstanding and status |
| T-INV-02 | Payment reversal, void eligibility, overdue boundary | Correct transitions; overdue derived from date and outstanding |

Use parameterized cases for precision, boundaries, all supported currencies and state transitions. Test invalid state transitions independently of controller validation. Optional deterministic generated cases can verify debit=credit and gross=net+VAT; no new property-testing dependency required initially.

## 5. PostgreSQL integration tests

Run Flyway against a fresh container using the same PostgreSQL major version as local Compose. Hibernate validates schema, never creates it. Use committed setup transactions and independent read transactions for assertions; flush and clear persistence context where needed. Do not wrap concurrency or rollback tests in an outer test transaction. Reuse a container per suite where practical; isolate tests with unique tenant fixtures or deterministic cleanup of a dedicated test database. Never truncate a development database. Disable parallel shared-fixture tests until isolation is proven.

| ID | Requirements | Verification |
|---|---|---|
| T-DB-01 | AUTH-001, MEM-001, ACC-002 | Normalized email, membership pair and account code uniqueness; same account code across businesses allowed |
| T-DB-02 | BUS-002 | Business creation seeds exactly approved accounts and OWNER membership; injected failure leaves none |
| T-DB-03 | MEM-003, CUS-003, LED-002 | Direct SQL cross-tenant customer/account/invoice references fail composite FK; verify actual SQL constraint |
| T-DB-04 | ACC-004, LED-005 | Protected accounts cannot archive; archived history readable; new posting denied; controlled reversal allowed |
| T-DB-05 | INV-003–005, VAT-001–006 | Draft creates no journal; issue assigns unique number and correct AR/revenue/VAT lines; repeat issue no duplicate |
| T-DB-06 | CUS-004–005 | Customer archive rules; issued billing snapshot unchanged after customer update |
| T-DB-07 | PAY-001–005, PAY-008–009 | Partial/full payment, immutable history, exact reversal and restored outstanding |
| T-DB-08 | EXP-001–006 | Paid expense, negative cash allowed, correct category, reversal/replacement, original history retained |
| T-DB-09 | LED-004, LED-006–007 | Contribution and controlled reversal, duplicate reversal rejected, no reversal of reversal |
| T-DB-10 | FIN-003 | Base currency changes allowed only under API settings rules; draft or posted journal blocks change |
| T-DB-11 | LED-008, NFR-008 | Stable pagination and account/date filters; full journal detail despite account filter |
| T-DB-12 | INV-005, LED-007 | Unique invoice numbers/source postings/reversal references; restrictive deletion and row checks |

Journal balance and minimum two lines are application invariants in the current schema, not ordinary SQL CHECK guarantees. Verify service rejection and lack of persistence; do not claim direct SQL cannot bypass these cross-row rules. Verify posted immutability through supported service/API paths and restrictive constraints actually defined.

## 6. Atomicity and rollback (ARC-006)

T-TXN-01: force a runtime failure after payment and invoice changes have been flushed but before journal completion; call the real proxied service, let exception escape, then query in a new transaction. Assert original invoice status/paid amount, zero new payments, journals, lines and idempotency records. Retry same key after removing failure and assert one successful posting.

T-TXN-02: force failure during business seeding, invoice issuance, expense posting, contribution and reversal; verify every affected table and source projection rolls back. Invoice numbering must remain unique; do not require gaplessness.

T-TXN-03: expense correction fails after reversal but before replacement; original expense remains effective, no reversal or replacement committed, balances unchanged.

Use a test-only injected fault at a controlled seam or real constraint violation, not a mocked transaction manager. Ensure failure happens after actual writes where relevant. Check ledger service participates in the outer transaction (MANDATORY); no REQUIRES_NEW financial posting. Spring default rollback for unchecked exceptions; explicitly test any checked exception rollback policy used. Success response must follow commit.

## 7. Concurrency and isolation (ARC-007, PAY-007)

Use two executor threads, separate database connections and real transactions. Set bounded latch/future/lock timeouts; always release latches and shut down executors in finally. Use barriers to coordinate competing requests; for lock-specific tests hold the first business row lock and confirm the second is blocked using database lock observation or a controlled test seam, then release. Do not rely on timing alone. Assert committed state in a fresh transaction.

| ID | Concurrent scenario | Required outcome |
|---|---|---|
| T-CON-01 | £1,000 outstanding, two distinct £600 payments | One success, one rejection; £400 outstanding; one payment journal |
| T-CON-02 | £1,000 outstanding, two distinct £500 payments | Both succeed; PAID, zero outstanding, two journals |
| T-CON-03 | Same invoice issued twice | One issuance journal and number |
| T-CON-04 | Void versus payment | Either void wins and payment fails, or payment wins and void fails; never both effective |
| T-CON-05 | Two reversals of same source | One reversal only |
| T-CON-06 | Two draft edits with same version | One succeeds, stale version conflict; no lost update |
| T-CON-07 | Archive account/customer versus new posting/issue | Outcome consistent with lock order and eligibility |
| T-CON-08 | Different businesses | Business A lock does not prevent independent business B posting |
| T-CON-09 | Dashboard read during posting | Internally consistent snapshot, not mixed pre/post-commit totals |

Read Committed plus business-first pessimistic lock for financial mutations; optimistic version for draft edits. Test all relevant paths use the agreed lock order. Lock timeouts must not leave partial writes; transient failure maps to approved API error. A regression test should fail when the critical lock is deliberately removed in a local experiment; never commit a broken implementation. Record the experiment for interview demonstration.

## 8. Idempotency (ARC-008, PAY-006, EXP-006, LED-007)

| ID | Scenario | Expected |
|---|---|---|
| T-IDEM-01 | Same key and semantic payload twice | Original status/body/Location replay; one event and journal |
| T-IDEM-02 | Same key, different amount or target | 409 IDEMPOTENCY_CONFLICT; no mutation |
| T-IDEM-03 | Equivalent decimal/text/default representations | Canonical hash matches per API rules |
| T-IDEM-04 | Concurrent identical requests | One commit, other replays; no duplicate key or journal |
| T-IDEM-05 | First attempt rolls back | No successful key persisted; retry can succeed |
| T-IDEM-06 | Response lost after commit; retry after invoice now PAID | Replay original success before mutable-state validation |
| T-IDEM-07 | Same key across businesses or operation types | Independent scope; authorization checked before replay |
| T-IDEM-08 | Missing, invalid, oversized key | 400; no writes |

Apply to payment, expense, contribution and expense correction. Issue/void/simple reversal use state and uniqueness protection, not guaranteed success replay. Simulate lost response by discarding a successful response then resending; no real network fault required. Frontend must retain key on uncertain retry and generate a new key for a new intent.

## 9. API and security tests (AUTH, MEM, NFR-001/003)

Use MockMvc for every endpoint in API v1.0; include real security filter chain. Test real login/session/CSRF flow in full integration and browser tests, not only mocked principals. Verify registration normalizes email, duplicate email 409, password hash not plaintext or returned, invalid credentials generic 401, session rotation and logout invalidation, secure cookie attributes in HTTPS configuration, no-store and JSON rather than HTML redirects. Test password length and UTF-8 byte limits. Unsafe requests without/with invalid CSRF token fail; fetch fresh token after login/logout.

Build two users with distinct businesses and a user with two memberships. For every business-scoped endpoint test owner success, anonymous denial, nonmember 404, unsupported membership role 403, wrong nested parent 404 and cross-tenant body references 404 where applicable. Verify denied writes leave all tables unchanged. Test that guessed IDs and cached idempotency responses do not bypass authorization. Customers are business-owned records, not authenticated users.

Validate DTO shapes, unknown write fields, nulls, malformed UUID/date/decimal, unsupported enum, line limit 100, precision, currency mismatch, state conflicts and pagination. Assert status, Content-Type, stable error code, correlation ID, field errors and no sensitive details. Check 400 vs 409 vs 422 according to approved API; 405/415, generic 500 and transient 503. Assert no client control over calculated totals, ownership, actor, status or journal IDs. Verify stable sort, page size 20 default/100 maximum, empty page and escaped search metacharacters. Maintain OpenAPI contract during implementation; check generated schema and representative payloads against API baseline.

## 10. Reporting and accounting reconciliation (REP, BAL)

T-REP-01 approved fixture: contribution £5,000; zero-tax invoice £1,000; payment £400; expense £100. Assert cash £5,300, AR £600, revenue £1,000, expenses £100, profit £900, assets £5,900 = equity £5,900. Contribution is not revenue; payment does not recognize revenue again.

T-REP-02 VAT fixture: contribution £5,000; net invoice £1,000 + VAT £200; payment £400; expense £100. Assert cash £5,300, AR £800, VAT liability £200, revenue £1,000, profit £900, assets £6,100 = liabilities £200 + equity £5,900. Assert ledger debits equal credits and outstanding reconciles to AR.

T-REP-03: use distinct effective dates for issue, payment and reversal; query before/after each event. Flows include only inclusive requested interval; balances include all postings through end date. Historical AR must not depend on today's invoice status. Drafts never post; void/reversal offsets appear on their own effective dates. Test empty business, zero balances, negative cash, mixed tenant data and supported currencies independently. Check bounded query counts for representative list/detail/dashboard workloads; compare small and larger fixture sets to detect N+1, not arbitrary latency targets. No production scale claims.

## 11. Frontend tests (I18N, REP-005, NFR-004)

Use MSW to exercise HTTP contracts without a running backend for component tests. Test forms with user-event rather than implementation state. Verify loading, empty, success, error, validation and pending states; stable error code translations and focus on invalid fields. Test draft editor, VAT preview (server totals authoritative), payment amount input, confirmation and disabled pending submit. Ensure financial cache updates only after successful response; uncertain retries retain key. Test business switch with delayed previous-tenant response, tenant-specific query keys, logout cache clearing, session expiry and fresh CSRF token. No stale financial data rendered for another business.

Test en-GB/en-US/de-DE currency/date formatting, GBP/USD/EUR identity independent of locale, German decimal input, ambiguous input rejection and canonical decimal strings. Test local accounting dates without UTC date shifts. Keyboard navigation, accessible names, visible focus, error announcements, narrow viewport and long German labels. Automated axe checks supplement manual checks, not proof of full accessibility.

### 11.1 Storybook browser verification (FE-004, FE-013)

Use the modern Storybook Vitest addon with Vitest Browser Mode and the Playwright Chromium provider, subject to compatibility with the installed React/Vite/Node versions. Use the Storybook accessibility addon and configure actionable violations to fail required tests. Do not install archived Intuit Proof. Share the production MUI theme, locale and necessary router/query providers; isolate query caches per story and mock HTTP with MSW. Stories must not require Spring Boot, PostgreSQL, secrets or external network services. Use typed fixtures matching generated API types. Keep stories alongside significant domain components, with controls and documentation where useful. Use interaction play functions with awaited user actions and observable assertions. No arbitrary sleeps or snapshot-only acceptance.

| ID | Browser component verification |
|---|---|
| T-SB-01 | Shared MUI theme, locale and provider smoke; static Storybook build; no live backend dependency |
| T-SB-02 | Money input/display: supported currency/locale combinations, invalid and ambiguous decimal input, keyboard and focus |
| T-SB-03 | Invoice editor: add/remove lines, VAT preview, validation, pending submit and server error; server totals authoritative |
| T-SB-04 | Payment dialog: partial/full, invalid/overpayment, pending, failure and uncertain retry preserving key; no duplicate submission |
| T-SB-05 | Tables, status chips, shell and feedback: loading/empty/error, pagination, tenant switching and responsive navigation as applicable |
| T-SB-06 | Expense and accounting components: confirmation, correction/reversal feedback and accessible journal presentation |
| T-SB-07 | Accessibility and layout: keyboard, focus, labels, error announcements, long German labels; representative 320/768/1024/1440px viewports |
| T-SB-08 | P1 when enabled: AI suggestion accept/override/dismiss/fallback and FX input; no posting from suggestion alone |

Each significant interactive component needs relevant stories and assertions; static display components need representative states and accessibility checks, not artificial interaction tests. Run the isolated browser suite independently of full-stack Playwright. A passing mocked story does not prove financial atomicity, authorization or persistence. Evaluate official Storybook coding-agent skills for Codex during foundation; inspect provenance and instructions before installation, and record compatibility or skip rationale.

## 12. Browser end-to-end and demo smoke tests

Run against actual Spring Boot, migrated PostgreSQL and built React app or documented same-origin dev proxy. Seed synthetic fixtures through controlled setup. Start with Chromium; additional browsers optional after P0. Use role/label locators, auto-wait assertions and unique test data. Capture trace/screenshots on failure, no credentials in artifacts.

| ID | Journey |
|---|---|
| T-E2E-01 | Register, login, create business, verify chart, logout and protected route denial |
| T-E2E-02 | Create customer, draft invoice with VAT, issue, record partial/full payments, view journal and dashboard |
| T-E2E-03 | Contribution, expense, correction, payment reversal and eligible invoice void; verify financial totals |
| T-E2E-04 | Switch businesses, verify isolation, change locale, reload and verify persisted preference |
| T-E2E-05 | Invalid form, server conflict and uncertain retry; clear user feedback and no duplicate posting |

Demo smoke: fresh setup, offline-capable fake AI if P1 enabled, complete invoice-to-payment journey and inspect journal. Use synthetic accounts and predictable data. Record manual checks and known limitations before freeze.

## 13. P1 verification — FX and AI

FX-001–005: rate direction base units per foreign unit; e.g. USD 100.00 × 0.80 GBP/USD = GBP 80.00. Verify HALF_UP rounding, zero-rounded/overflow rejection, missing/future/wrong-business/wrong-currency rates, explicit selection, same-currency rate forbidden, immutable historical snapshot and exact base-amount reversal. New rate must not alter previous expense or dashboard. No foreign invoice/payment support.

AI-001–007: deterministic fake provider without key/network; valid structured suggestion, malformed output, unknown/archived/non-expense/cross-tenant account, timeout (configurable 3 seconds in production contract; short controlled test deadline), provider exception and malicious prompt. Verify no financial writes on suggestion or acceptance alone; explicit expense submission required; override/dismiss/manual fallback; suggestion provenance and unique use; revalidate category on submit. Ensure provider call outside financial transaction. Evaluate labelled synthetic dataset with expected allowed categories, report accuracy and invalid-output rate with sample size; no invented pass threshold. Live provider optional manual test only with synthetic input and explicit configuration.

## 14. P2 Stripe — deferred test plan

No P0 gate or dependency. When designed, test hosted Checkout in test mode, verified raw-body webhook signatures, invalid signatures, duplicate event IDs and duplicate provider payment identity, out-of-order events, failure/pending states, success redirect not authoritative, manual-payment race and confirmed overpayment handling. Reconciliation, fees, refunds and settlement require explicit design before real payments. Never use live credentials or charge real money. CSV/mobile/MCP remain deferred.

## 15. CI and release gates

Proposed commands (confirm actual directories and scripts): Windows `mvnw.cmd test`, `mvnw.cmd verify`; Linux CI `./mvnw test`, `./mvnw verify` (verify includes unit tests and Failsafe integration tests when configured). Frontend `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test -- --run`, `npm run build`; define scripts if absent. E2E `npx playwright install --with-deps chromium`, `npx playwright test` after starting services or configured webServer. Docker required for Testcontainers; missing Docker fails the required integration job rather than silently skipping it.

PR gates: backend compile/unit/MVC/integration, frontend lint/format/typecheck/unit/build, static Storybook build and isolated Storybook browser/accessibility tests when frontend foundation exists, architecture checks, critical browser smoke once vertical slice exists. Run full browser suite before release/freeze and on main as practical. Preserve existing CI conventions, cache dependencies, use pinned lockfiles, upload JUnit/Failsafe reports and Playwright traces on failure. No live provider secrets. Branch protection if available; no merge with required failing tests. No arbitrary coverage percentage; collect JaCoCo and frontend coverage when configured, review uncovered critical branches. Tests must assert behaviour, not chase line coverage.

## 16. Traceability, delivery and definition of done

Every implementation issue lists exact requirement IDs, relevant ARC/DB/API decisions, acceptance criteria and test IDs from this document. New behaviour requires positive, negative and relevant boundary cases; financial mutations require rollback and concurrency/idempotency cases where applicable. Bug fixes require a regression test that fails before fix when feasible. Review AI-generated code and tests independently; never weaken assertions to make CI green.

Implementation order: infrastructure/migration smoke → identity/business → ledger/contribution → customer/invoice/VAT → payments → expenses/corrections → reporting → full-stack regression → P1 if stable. Deliver each feature as a database/backend/API/UI vertical slice with independent Storybook tests and integrated verification; do not postpone frontend journeys or tests to a final sprint. Target usable P0 by Dec 23, feature freeze Dec 28, demo readiness Dec 31 per requirements; if behind, defer P1/P2 rather than skip financial/security tests. No implementation verified yet.

## 17. Review decisions

| ID | Proposal | Status |
|---|---|---|
| TEST-001 | Existing JUnit version, Mockito, MockMvc, real PostgreSQL Testcontainers | Approved |
| TEST-002 | Deterministic fixtures, Clock and independent committed integration transactions | Approved |
| TEST-003 | Financial invariant, VAT and reporting reconciliation tests mandatory | Approved |
| TEST-004 | Fault-injection rollback tests and controlled real concurrency tests | Approved |
| TEST-005 | Durable idempotency and tenant/security matrix | Approved |
| TEST-006 | Vitest/RTL/MSW, Playwright Chromium, accessibility checks | Approved |
| TEST-007 | CI required gates, no arbitrary coverage target, no silent Docker skips | Approved |
| TEST-008 | P1 fake provider and FX tests; Stripe P2 deferred | Approved |

All eight decisions approved by Adam Crawford on 17 December 2026. AGENTS.md and frontend decisions are now incorporated. Architecture/database approval metadata and Stripe requirements are synchronised. Verify repository build paths, versions, CI scripts and PostgreSQL image; these were not inspected here.

## Approved frontend and security amendment
FE-004/005: build Storybook in CI; test significant stories in browser with accessibility checks, independent of full-stack Playwright. Add formatting check and generated OpenAPI/types drift check to CI once foundation exists. Generate schema deterministically, compare committed types and fail on unexpected drift. Run NightFalcon before freeze where compatible; inspect hooks, validate findings and record limitations; mandatory security tests remain required. See delivery-backlog.md.

### v1.2 CI refinement
Define separate scripts `build-storybook` and `test:storybook` (actual commands depend on compatible installed versions). Keep fast DOM tests separate from browser projects; verify discovery by executing both. Install Chromium in CI, fail on missing required browser tooling, publish failure reports, and keep full-stack E2E separate. No dependency installation or test execution is claimed by this document.
