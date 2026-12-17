# LedgerFlow — Frontend specification
Version 1.0 | Approved design baseline, 17 December 2026 | Implementation unverified

## Decisions
| ID | Approved choice |
|---|---|
| FE-001 | Modern MUI replaces shadcn/ui, Radix and Tailwind |
| FE-002 | Springdoc OpenAPI and Swagger UI |
| FE-003 | Generate TypeScript API types from OpenAPI |
| FE-004 | Storybook-driven reusable components and independent tests |
| FE-005 | Full-stack vertical slices with integrated tests |
| FE-006 | Professional green accounting theme |
| FE-007 | Persistent desktop sidebar; responsive mobile drawer |
| FE-008 | Explicit business ID in frontend routes |
| FE-009 | Dedicated complex forms; dialogs for short commands |
| FE-010 | Existing dashboard metrics; defer historical time series |
| FE-011 | Payments inside invoice details |
| FE-012 | Light theme only |
| FE-013 | Reusable domain components on MUI, not wrappers for every primitive |

## Stack and boundaries
React, TypeScript, Vite, MUI (Emotion and MUI Icons proposed supporting packages), React Router, TanStack Query and Table, Recharts, React Hook Form, Zod, react-i18next and Intl, openapi-typescript, Storybook, Vitest, RTL, jest-dom, MSW, Playwright, axe, ESLint and Prettier. Verify versions against actual repo before installing. Use decimal-safe arithmetic (decimal.js proposed, confirm dependency); never use binary floating point for financial previews. API owns totals and permissions. Feature folders own routes, components, forms and query hooks; shared UI and API utilities cannot import features. Generated API types are read-only. Use a shared same-origin client with session cookies, CSRF and ProblemDetail handling. No Redux or optimistic financial updates.

## Shell and routing
Desktop sidebar: Dashboard; Sales (Invoices, Customers); Expenses; Accounting (Accounts, General ledger, Contributions); Settings. Header business switcher and profile/locale; Create menu for invoice, customer, expense, contribution. Mobile drawer closes on navigation. Keyboard focus moves to page heading on navigation; active link marked semantically. Authenticated routes verify session; business routes verify access before rendering. Business switch goes to new business dashboard, cancels prior requests and prevents stale tenant data. Logout clears private cache. Root redirects according to session/business selection; inaccessible business shows safe not-found, no data leakage. Unsaved form changes prompt before navigation.

## Pages and traceability
B = /api/v1/businesses/{businessId}; UI prefix /b/:businessId. All lists use API-supported filters only, stable server pagination (20 default, 100 max); reset page on filter changes. No client sorting of partial datasets as if complete.

| UI route | Behaviour / API dependency | Requirements |
|---|---|---|
| /login, /register | Email/password, CSRF, register then sign in; /auth endpoints | AUTH-001–003 |
| /businesses, /businesses/new | List/select/create business, name/currency/timezone; /businesses | BUS-001–005, MEM-001–004 |
| /b/:businessId/dashboard | GET B/dashboard; date range; cash, AR, revenue, expenses, profit, signed cash flows; quick actions | REP-001–006, BAL-001–003 |
| /b/:businessId/customers | GET/POST B/customers; search, archived filter, create dialog | CUS-001–005 |
| /b/:businessId/customers/:id | GET/PUT/archive customer; archived read-only | CUS-001–005 |
| /b/:businessId/invoices | GET B/invoices; q/status/customer/overdue/date filters; new link | INV-001–008, VAT-001–006 |
| /b/:businessId/invoices/new, /invoices/:id/edit (under business prefix) | POST/PUT draft; customer, dates, currency, 1–100 lines, revenue account, quantity, unit price, VAT; version on edit | INV-001–008, VAT-001–006 |
| /b/:businessId/invoices/:id | GET detail; issue/version, delete/version, void/date; nested payment list/create/detail/reverse | INV-001–008, VAT-001–006, PAY-001–009 |
| /b/:businessId/expenses | GET B/expenses; date/account/reversed filters | EXP-001–006 |
| /b/:businessId/expenses/new | POST expense; account, amount, currency, date, description, merchant/reference; idempotency | EXP-001–006 |
| /b/:businessId/expenses/:id | GET detail; reverse or correct; correction form with replacement and effective date | EXP-001–006 |
| /b/:businessId/accounts, /accounts/:id (under business prefix) | GET list/detail, POST create/archive; type/archive/as-of filters; protected accounts cannot archive | ACC-001–004, LED-001–008 |
| /b/:businessId/ledger, /ledger/:id (under business prefix) | GET list/detail; date/account filters; source links and debit/credit lines, reversal link; no generic posting | LED-001–008 |
| /b/:businessId/contributions | GET list/detail, POST record/reverse; detail dialog; effective date and idempotency | LED-001–008 |
| /b/:businessId/settings | GET B, PUT B/settings; name/currency/timezone; explain currency restriction | BUS-001–005, FIN-001–003 |
| /settings/profile | PUT /users/me/locale; en-GB/en-US/de-DE | FIN-001–003 |
| /b/:businessId/exchange-rates (P1) | GET/POST exchange rates; immutable historical rate; expense form selects rate | FX-001–005 |
| Expense form (P1) | Request category suggestion, display outcome, accept/change/dismiss locally; manual fallback; never auto-post | AI-001–007 |

Requirement ranges identify feature families; individual issue acceptance criteria must use exact applicable IDs from requirements.md. API specification is authoritative for fields and constraints. No invoice-list aggregate cards until supported by an approved endpoint. Dashboard chart compares existing revenue and expense aggregates; no fabricated monthly data. Cash and AR are as-of end date; flows are within period. Label receivables as a balance, not invoice count.

## Financial interaction rules
Draft editor uses canonical decimal strings, locale-aware parsing, line net rounded HALF_UP then VAT rounded HALF_UP, sum rounded lines. Preview only; display server totals after save. Zero VAT default; permit approved 0–100% rate precision, not just preset rates. Reject invalid/zero-rounded amounts; no future posting dates (draft issue date may be future). Currency independent of locale. Issue/void/delete require confirmation where destructive; draft stale version 409 offers reload, never silently overwrite. Invoice status: DRAFT edit/issue/delete; ISSUED record payment or void if no effective payments; PARTIALLY_PAID record/reverse; PAID reverse; VOID read-only. Overdue is derived. Payment reversal acts on eligible original payment, not invoice globally. Show remaining balance and payment history; never infer authoritative state from local totals.

Expense correction is one atomic command; show original and replacement links. Reversal dialogs explain effect and effective date; never delete posted records. Generate one idempotency key per intended payment, expense, contribution or correction; retain on ambiguous retry, reset only for a new intent. Disable pending submit; do not automatically retry non-idempotent commands. On 409 refresh relevant records and explain conflict; 422 map financial validation; 400 field errors; 401 sign-in; 403 permission/CSRF; 404 safe not-found; 503 retry guidance. Never expose raw stack traces. Invalidate affected ledger, dashboard, account and source queries after success.

## Component inventory and testing
AppShell, Sidebar, Header, BusinessSwitcher, PageHeader, MoneyDisplay, MoneyInput, CurrencySelect, DateField, AccountSelect, CustomerSelect, DataTable, Pagination, StatusChip, FinancialSummaryCard, IncomeExpenseChart, InvoiceForm, InvoiceLineEditor, InvoiceTotals, InvoiceStatus, RecordPaymentDialog, PaymentHistory, ExpenseForm, ExpenseCorrectionDialog, JournalEntryTable, AccountBalance, DebitCreditDisplay, EmptyState, LoadingState, ErrorState, ConfirmationDialog, LocaleSelector; P1 CategorySuggestionCard and ExchangeRateInput. Significant reusable components have implementation, stories, behaviour tests and public exports where useful. Stories cover applicable default/loading/empty/error/disabled/long translation/narrow states, keyboard and accessibility; viewports 320x900, 768x900, 1024x768, 1440x800. MSW mocks match generated types and real contract. Browser component checks and full-stack Playwright remain separate. Test tenant switch races, locale parsing, stale drafts, retry keys and server-authoritative totals. See testing-strategy.md.

## Delivery
Foundation (shell/theme/Storybook/API generation), auth, business onboarding, ledger/accounts/contributions, customers, invoices/VAT, payments, expenses, dashboard, P0 regression and localisation, then P1. Each slice includes migration if needed, backend tests, API schema/types, UI stories/tests, real integration smoke and review. Localisation begins at foundation, not last. No P2 implementation without approval.
