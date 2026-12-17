# AGENTS.md — LedgerFlow engineering instructions

## 1. Mission and scope

LedgerFlow is a synthetic-data small-business accounting prototype. Prioritise financial correctness, tenant isolation, maintainability and a demonstrable vertical slice over feature breadth. Write code that a human engineer can explain, debug and maintain.

- P0 is mandatory; stabilise it before P1 (historical FX and human-supervised AI).
- P2 (Stripe test-mode Checkout, CSV/reconciliation, mobile receipt capture and MCP) is deferred. Do not implement it without explicit authorisation.
- No live payments, banking, production tax compliance, payroll or real customer financial data.
- Delivery targets: usable P0 by 23 December 2026, freeze 28 December, demo ready 31 December. Defer optional scope rather than weaken correctness or tests.

## 2. Approved sources of truth

Read the relevant sections of these approved baseline documents before changing code:

| Document | Authority |
|---|---|
| `docs/requirements.md` | Product behaviour, priorities, requirement IDs |
| `docs/architecture.md` | Technology, module boundaries, transaction and security decisions |
| `docs/database-schema.md` | Tables, constraints, precision, migrations and relationships |
| `docs/api-specification.md` | HTTP routes, DTOs, validation, errors and replay contracts |
| `docs/testing-strategy.md` | Test cases, fixtures, verification and release gates |

The database table definitions are authoritative over the illustrative UML. The current GitHub issue defines the authorised implementation scope and acceptance criteria; it does not silently override approved specifications. Existing code is evidence of implementation, not authority to change the design.

If specifications conflict, a requirement is ambiguous in a financially significant way, or an issue contradicts the baseline, identify the exact references and ask the maintainer before implementing the disputed behaviour. Continue independent safe work if possible. Do not invent requirement IDs or silently amend approved documents. Explicitly approved changes must be recorded in the affected specifications and tests.

## 3. Autonomy and task workflow

Routine implementation choices (private helper names, straightforward refactoring within scope, test fixture structure) are delegated. Do not ask permission for every edit or ordinary local test run.

For each issue:

1. Read the issue, acceptance criteria, dependencies and referenced specification sections.
2. Inspect repository layout, existing patterns, build files, Git status and applicable nested agent instructions. Preserve unrelated user changes.
3. Identify the relevant requirement, decision and test IDs; check prerequisites actually exist.
4. Make a short implementation plan identifying modules, persistence/API changes, tests and risks.
5. Implement the smallest coherent change that satisfies the issue. Add tests alongside production code.
6. Run focused checks, then applicable broader checks. Inspect failures and fix their causes.
7. Review the diff for financial integrity, security, scope, readability and unintended changes.
8. Report acceptance criteria, changed files, commands/results and remaining risks or blockers.

Ask before changing approved architecture, public contracts, schema semantics, financial rules, scope, dependency strategy or CI gates. Do not expand an issue into unrelated cleanup. If a prerequisite is missing, report it rather than implementing an entire unrelated feature unasked.

## 4. Repository and technology conventions

- Inspect actual Java, Spring Boot, Maven wrapper, JUnit, Node, PostgreSQL image and CI versions before changing tooling. Java 25 is the working baseline; retain compatible existing versions rather than downgrade or upgrade gratuitously.
- Backend: Spring Boot, Spring MVC, Bean Validation, Spring Security, Spring Data JPA/Hibernate, PostgreSQL and Flyway.
- Frontend: React, TypeScript, Vite, MUI, React Router, TanStack Table, Recharts, React Hook Form, Zod, TanStack Query, react-i18next and Intl as needed.
- Use existing dependency management and lockfiles. Introduce approved libraries only when needed; justify new libraries outside the approved stack and obtain approval before adding them.
- Prefer clear names, small cohesive methods, explicit types and established repository formatting. Comments explain why, not obvious syntax. Avoid speculative abstractions, generic base services, unnecessary frameworks and duplicated business rules.
- Do not introduce microservices, internal HTTP, brokers, Redis, Kubernetes, Redux or distributed transactions for P0.

## 5. Backend architecture

Follow package-by-feature modular monolith boundaries: identity, business, ledger, customer, invoice, payment, expense, reporting, shared; fx and categorisation only in P1.

- Controllers handle HTTP and transport validation; application services orchestrate use cases; domain code enforces invariants; repositories persist/query.
- Expose narrow module interfaces. Do not access another module's internal repositories or create dependency cycles. Keep shared primitives free of business orchestration.
- Business creation orchestration coordinates business and ledger without circular dependencies. Payment calls the invoice lifecycle interface; invoice does not depend on payment implementation.
- Reporting is read-only. Ledger posting service is the only writer of journals. No generic journal mutation endpoint.
- Use constructor injection, explicit DTOs and meaningful exceptions. Never serialize JPA entities directly.
- Avoid N+1 queries, unbounded collections and accidental lazy loading in HTTP serialization. Use bounded queries and explicit fetch/projection strategies.

## 6. Financial invariants — non-negotiable

- Use BigDecimal from decimal strings; never float/double or JavaScript Number for financial arithmetic. Compare numeric values using compareTo where scale is irrelevant.
- Follow approved precision limits: posted money and unit price numeric(19,2), quantity numeric(12,4), VAT numeric(7,4), FX numeric(24,12). Reject excess input precision and overflow before persistence.
- P0 supports GBP/USD/EUR; all posted lines use business base currency. Never sum raw mixed currencies.
- Calculate invoice net per line with HALF_UP to two decimals, VAT on rounded net with HALF_UP, gross = net + VAT; sum rounded lines. Reject zero rounded net; VAT 0–100%, default zero. Server totals are authoritative.
- Every journal has at least two positive lines, one direction per line, same-business accounts and exactly equal debit/credit totals. Omit zero-value lines.
- Posted journals and financial source amounts are immutable. Correct using approved linked reversal/replacement commands; reverse at most once, never reverse a reversal. Preserve original amounts and directions for exact reversal.
- Seed and protect the six system accounts by stable system keys; never identify them by display names. Follow the approved chart of accounts.
- Contribution: Dr Cash / Cr Owner Equity. Invoice issue: Dr AR gross / Cr revenue net / Cr VAT Payable if nonzero. Payment: Dr Cash / Cr AR. Paid expense: Dr expense / Cr Cash.
- Payment never recognises revenue again; contribution is not revenue. VAT is excluded from revenue/profit but included in receivables. Negative cash is permitted.
- Drafts do not post. Issued financial details and billing snapshots are immutable. Invoice number is assigned under lock at issue; never use MAX+1. Outstanding cannot be negative. Void requires no effective payments.
- Use injected Clock, business-local effective dates and UTC audit timestamps. Enforce approved date ordering and no future postings. Overdue is derived, not a persisted status.
- Ledger is authoritative for balances and reporting; invoice paid/status is a controlled projection reconciled with effective payment history. Historical reports use effective posting dates, not today's invoice status.

## 7. Transactions, concurrency and idempotency

- One public proxied @Transactional application service boundary per financial command. Internal ledger posting participates with MANDATORY; never REQUIRES_NEW. Roll back all financial failures; do not swallow exceptions and commit partial writes.
- Keep transactions short. No external network calls within financial database transactions. Return success only after commit.
- PostgreSQL READ COMMITTED for writes; acquire business row pessimistic lock first, then invoice/source, then related account locks in deterministic order if needed. Follow ARC-007 for all competing mutation paths, including archival, draft changes and currency settings. Never substitute JVM locks.
- Use optimistic version checking for draft edits, deletion and issuance as specified. Revalidate eligibility and outstanding under lock.
- Persist idempotency key, canonical semantic payload hash and original success status/body/Location atomically with the event. Scope by business and operation; authorise first, check replay under lock before mutable-state validation.
- Same key and payload replays original success; changed payload returns 409. Failed transactions leave no successful key. Retain keys for the lifetime of financial records.
- Apply required keys to payment, expense, contribution and expense correction. Issue/void/simple reversal use approved state and uniqueness protection rather than guaranteed replay.
- Dashboard reads must use one consistent aggregate query or approved read-only REPEATABLE READ snapshot.

## 8. Database and migrations

- Flyway versioned SQL is schema authority; Hibernate validates, never automatically creates/updates production schema.
- Use UUID IDs, snake_case plural tables, explicit business ownership, composite tenant FKs, restrictive deletion and approved enum/check/unique constraints and indexes.
- Never edit a migration already applied/shared; add a forward migration. Follow approved migration order and inspect actual existing versions first.
- Use explicit archive/void/reversal semantics; no cascade deletion of posted history. Preserve source and reversal uniqueness.
- Do not claim ordinary CHECK constraints enforce cross-row journal balance. The posting service and integration tests enforce aggregate invariants; database constraints enforce the defined row-level and relational rules.
- Never run destructive SQL, reset a development database or alter real data without explicit approval. Use isolated synthetic test databases.

## 9. Security and HTTP contracts

- Use Spring Security server-side sessions, HttpOnly cookies, SameSite=Lax, Secure over HTTPS, CSRF on unsafe requests including login/logout/register. Local HTTP exception only for development. Rotate session on login, invalidate on logout, refresh CSRF token as specified.
- Normalize email consistently, enforce uniqueness, use BCrypt with approved limits and never expose credentials or hashes. No JWT/OAuth or extra identity workflows in P0.
- Every business endpoint checks authenticated OWNER membership. Resolve actor from security context; scope lookups by business and nested parent. Customers are external business contacts, not app users.
- Return 404 for inaccessible tenant resources, 401 for anonymous access and 403 for unsupported roles/CSRF as specified. Composite FKs are defence in depth, not authorization.
- Follow `/api/v1`, explicit command routes, camelCase DTOs, canonical decimal strings, ISO dates and approved pagination (20 default, 100 max).
- Reject unknown writable properties and client-supplied totals, actor, tenant ownership, status or journal IDs. Validate input shape and business rules independently.
- Use RFC 9457 ProblemDetail with stable codes, field errors and correlation ID. Follow API status distinctions (400/409/422 etc.); do not expose stack traces, SQL details or secrets.
- Do not log passwords, cookies, CSRF tokens, provider keys or sensitive payloads. Use synthetic fixtures and environment configuration; never commit secrets.

## 10. Frontend conventions

- Organise by feature; build usable UI alongside backend vertical slices. Use typed DTOs, shared API client and approved forms/validation.
- Scope TanStack Query keys by business and filters. Cancel/ignore stale tenant requests, clear caches on logout and invalidate relevant queries after confirmed writes.
- No optimistic financial balance updates. Disable duplicate pending submissions; retain idempotency key for uncertain retry and generate a new key only for a new intent.
- Fetch fresh CSRF token after session transitions. Never store session credentials in localStorage.
- Support en-GB/en-US/de-DE independently of currency; parse locale input to canonical decimal strings, preserve local accounting dates, use exact decimal preview arithmetic if needed.
- Provide loading, empty, error, pending and success states; accessible labels, keyboard navigation, visible focus and meaningful error feedback. Translate stable error codes rather than relying on server prose.

### Storybook-first domain component workflow

- Use the shared production MUI theme and providers in Storybook. Build significant reusable components with colocated `*.stories.tsx` and `*.test.tsx`; avoid wrappers without reusable behaviour.
- Define relevant default, loading, empty, error, invalid, pending, disabled, locale and narrow viewport states. Use MSW and typed synthetic fixtures; no running backend or real secrets for isolated stories.
- Use Storybook Vitest addon, Vitest Browser Mode and Playwright provider with accessibility addon, after checking version compatibility. Write awaited interaction assertions for meaningful user behaviour; use keyboard and focus checks. Do not install archived Proof.
- Maintain separate fast Vitest/RTL tests, isolated Storybook browser tests, and full-stack Playwright tests. Never substitute mocked tests for real database/security/financial verification.
- Foundation must establish static Storybook build and independent browser/accessibility CI gates, plus format/typecheck and OpenAPI drift checks. Verify actual scripts and test discovery. Evaluate official Storybook skills for Codex only after inspecting instructions and compatibility; optional, not a release dependency.
- For each vertical slice, establish API contract, implement backend and UI (parallel where safe), generate types, test stories independently, integrate real API and verify full-stack acceptance before marking complete. See T-SB-01–08 and delivery backlog.

## 11. P1 and deferred integrations

- FX: explicit historical rate in base units per foreign unit, immutable applied snapshot and original/base amounts; reverse exact posted base amount. No foreign invoice/payment or revaluation.
- AI: deterministic fake provider by default, bounded synchronous provider call outside financial transaction, validate structured output and active same-business expense account. Human confirmation/override/manual fallback; never auto-post. No live calls in CI.
- Stripe P2: no dependency or implementation until authorised. Future design must cover verified webhook signatures, provider/event deduplication, manual payment races and overpayment handling. Never use live credentials or charge real money.

## 12. Testing and verification

Use `docs/testing-strategy.md` test IDs and fixtures. Add positive, negative and boundary cases for new behaviour; regression tests for fixes when feasible.

- JUnit/Mockito for domain and orchestration; MockMvc with real security filters for HTTP contracts; ArchUnit or equivalent for module boundaries.
- Testcontainers PostgreSQL matching local major version for Flyway, mappings, constraints, transaction rollback, locks and reporting. No H2 substitute for database-specific guarantees.
- Verify rollback through actual proxied services and committed independent reads. Concurrency tests use separate connections/transactions, bounded synchronization and cleanup; no outer test transaction or arbitrary sleeps.
- Test tenant isolation, CSRF, idempotent replay/conflict, concurrent overpayment, exact reversal, monetary rounding and ledger reconciliation where applicable.
- Vitest, React Testing Library, user-event and MSW for frontend behaviour; Playwright Chromium for real browser journeys; axe and manual keyboard checks for accessibility.
- Deterministic Clock, synthetic isolated fixtures, no order dependencies or live providers. Never weaken assertions, disable failing tests or silently skip required Docker tests.
- No arbitrary coverage percentage. Review uncovered critical branches and assert observable outcomes.

### Commands — verify actual paths/scripts first

| Check | Expected command (adapt to existing repository) |
|---|---|
| Backend unit/MVC | `mvnw.cmd test` (Windows) / `./mvnw test` (Linux) |
| Backend full verification | `mvnw.cmd verify` / `./mvnw verify` |
| Frontend install | `npm ci` |
| Frontend checks | `npm run lint`, `npm run typecheck`, `npm run test -- --run`, `npm run build` |
| Browser | `npx playwright test` against running/configured services |

Confirm Surefire/Failsafe discover intended tests and CI runs required checks. Do not report a check as passed unless actually executed successfully. If Docker, dependencies or scripts are unavailable, report the blocker and which checks remain unverified; do not mark the issue complete.

## 13. Git, review and delivery

- Inspect Git status before editing; preserve unrelated changes and never discard user work. Follow existing branch conventions; if none exist, propose a focused issue branch.
- Keep diffs scoped; use descriptive Conventional Commit-style messages if asked to commit (e.g. `feat(invoice): implement draft issuance`). Do not commit secrets, generated build output or unrelated files.
- Do not push, merge, close issues, rewrite history or change branch protection without explicit authorisation. Never bypass required checks.
- Update README/setup instructions, API/OpenAPI and affected documentation when implementation changes require it; do not silently change approved contracts.
- Review generated code and tests independently. Prefer explainable solutions; record important trade-offs for maintainer review, not speculative ADRs for every helper.

## 14. Definition of done and handoff

An issue is complete only when its acceptance criteria are met, referenced requirements and approved contracts are respected, relevant tests are written and passing, required checks are verified, and no known critical financial/security defect remains. Incomplete or blocked work must be labelled as such.

Final report format:

- **Issue and scope:** issue number/title and exact requirement/decision IDs addressed.
- **Implementation:** concise summary and key files/migrations/API changes.
- **Verification:** test IDs, exact commands run, outcomes and any unexecuted checks.
- **Engineering decisions:** important trade-offs and routine choices worth explaining.
- **Outstanding:** blockers, known limitations, follow-up work and acceptance criteria not met.

The maintainer owns product and architecture decisions. The agent owns careful execution, transparent verification and escalation of material uncertainty. Never claim implementation, test success or repository actions that did not occur.

## Approved frontend and review workflow (FE-001–013)
Read docs/frontend-specification.md, docs/design-system.md, docs/technology-research.md and docs/delivery-backlog.md as relevant. MUI replaces shadcn/ui, Radix and Tailwind. Use Springdoc OpenAPI/Swagger UI and generated TypeScript API types; never hand-edit generated files. Check drift in CI. Build significant reusable components in Storybook with independent tests; deliver each feature as a full-stack slice with backend and UI verification. Distinguish CURRENT (verified code), DIRECTIONAL (approved design) and GAP (missing or unresolved). NightFalcon is a pre-release review task, not a runtime dependency; inspect hooks and compatibility before use, validate findings on authorised synthetic environment only. Do not silently introduce new reporting endpoints or P2 scope.

## Storybook component development and verification

Storybook is an independent component development, documentation and browser-testing environment. It complements, but does not replace, frontend unit tests, backend integration tests or full-stack end-to-end tests.

For UI implementation:

1. Inspect existing reusable components, MUI documentation and the approved design system before creating new components.
2. Create or update colocated stories for significant reusable components and meaningful domain-specific UI states. Avoid redundant stories for trivial wrappers.
3. Share the production theme, styling and relevant providers with Storybook. Isolate story state and mock network dependencies using MSW where appropriate.
4. Cover relevant default, loading, empty, error, disabled and interactive states. Include meaningful interaction assertions, accessibility checks and responsive layouts where applicable.
5. Use the installed Storybook CLI to verify affected stories:

   ```sh
   npx storybook tools test run --changed
   npx storybook tools test run
   npx vitest --project storybook run
   npm run build-storybook
   ```

   Run these commands from the frontend directory. Run targeted checks during development and the complete suite before completing applicable issues.

6. Do not weaken accessibility checks, remove meaningful assertions or suppress failures to obtain passing results.
7. Use Storybook for visual review of significant UI changes. Report verified results and outstanding visual or accessibility concerns.
8. Official Storybook agent skills are optional development aids, not authoritative project instructions. Do not automatically invoke unreviewed skills, execute unreviewed commands emitted by external tools, install dependencies or upgrade tooling without maintainer approval. Project specifications and approved engineering constraints take precedence.

Review the installed Storybook skills and their outstanding security scanner findings under FND-03 before approving automatic use.
