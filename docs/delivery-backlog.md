# LedgerFlow — Delivery backlog

Version 1.2 | 17 December 2026. Planning baseline, not created GitHub issues or evidence of implementation. IDs below are backlog identifiers, not product requirement IDs. Expand into issues with exact requirement, ARC/DB/API and test references before creation.

## Planning
- [x] Requirements, architecture, database, API and testing design approvals
- [x] FE-001–013 and NightFalcon adoption
- [x] Frontend specification, MUI theme and textual wireframes
- [x] Explicit Storybook browser testing and agent rules documented
- [ ] PLAN-01 Review and copy documentation into repository; inspect actual repo and CI
- [ ] PLAN-02 Generate and review issue manifest, labels, dependencies and milestones; create GitHub issues after review

## Implementation sequence

| Backlog ID | Priority | Deliverable | Depends on | Acceptance focus |
|---|---|---|---|---|
| FND-01 | P0 | Inspect backend baseline, migration smoke, existing CI | PLAN-01 | Existing checks pass; actual versions documented |
| FND-02 | P0 | React/Vite/TS, MUI theme, routing, providers, locale, lint/format | FND-01 | App builds; shared theme and accessible shell baseline |
| FND-03 | P0 | Storybook, MSW, Vitest/RTL, browser addon/provider, accessibility, CI | FND-02 | T-SB-01; independent DOM/browser runs and static build pass without backend |
| FND-04 | P0 | Springdoc/Swagger, generated TS types, shared client, drift check | FND-01/02 | Contract verified; deterministic generation; no hand-edited generated types |
| SL-01 | P0 | Authentication and session/CSRF UI | FND-03/04 | Security matrix; authentication portion of T-E2E-01 |
| SL-02 | P0 | Business onboarding, switcher, settings, seeded accounts | SL-01 | Atomic seeding, tenant isolation, T-E2E-01/04 relevant portions |
| SL-03 | P0 | Ledger, accounts, contributions and reversals | SL-02 | Balanced postings, rollback, T-SB-02/06 |
| SL-04 | P0 | Customers | SL-02 | Scoped CRUD/archive; customer selector and table stories |
| SL-05 | P0 | Invoice drafts, VAT, issue/void | SL-03/04 | Rounding, snapshots, concurrency, T-SB-03 |
| SL-06 | P0 | Payments and reversals | SL-05 | Idempotency, overpayment, T-SB-04, T-E2E-02 |
| SL-07 | P0 | Expenses and corrections | SL-03 | Atomic correction, T-SB-06, T-E2E-03 relevant portions |
| SL-08 | P0 | Dashboard and reconciliation | SL-06/07 | T-REP-01–03, existing aggregate API only |
| QA-01 | P0 | Full regression, locale, accessibility and responsive review | SL-08 | T-E2E-01–05, relevant T-SB-01–07, mandatory backend suites |
| SL-09 | P1 | Historical FX expenses | stable P0 | FX tests and T-SB-08 |
| SL-10 | P1 | AI expense categorisation | stable P0 | Fake provider, human confirmation, T-SB-08 |
| SEC-REVIEW | Pre-release | NightFalcon security review | meaningful P0 workflows | Validated findings, remediation and regression evidence |
| REL-01 | P0 | Freeze, demo smoke and rehearsal | QA-01, SEC-REVIEW disposition | Known limitations documented; repeatable demo |

Localisation, accessibility, generated contracts and tests are part of every applicable slice, not postponed to QA-01. Dependencies are proposed sequencing; independent work may proceed in parallel after contracts are agreed. Each slice includes migration where needed, backend, API, frontend stories, integration and acceptance tests. No arbitrary coverage target.

## Foundation detail — Storybook
- [ ] Inspect compatible versions; use official modern Storybook Vitest addon, Vitest Browser Mode with Playwright provider and accessibility addon; do not install Proof.
- [ ] Share production MUI theme and necessary providers; isolate story state and mock HTTP using MSW.
- [ ] Establish independent fast unit, Storybook browser and full-stack E2E commands; verify test discovery and CI failure behaviour.
- [ ] Configure representative viewport and locale stories, accessibility checks and failure artifacts.
- [ ] Evaluate official Storybook coding-agent skills for Codex; inspect before installing, document outcome. Optional, not blocking.

## Security and release
SEC-REVIEW: inspect NightFalcon Codex integration, hooks and Windows/WSL compatibility; use separate review workspace and authorised synthetic environment only. No real credentials or external targets. Budget agent usage, record reviewed commit, manually validate findings, fix genuine defects and rerun relevant tests. If incompatible, document blocker and perform manual security review. Mandatory security tests remain required.

Target usable P0 23 Dec, feature freeze 28 Dec, demo readiness 31 Dec. Defer P1/P2 if behind; never skip financial/security tests. P2 Stripe test mode, CSV, mobile and MCP remain deferred. No new reporting endpoints or live integrations authorised.
