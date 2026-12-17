# LedgerFlow — Layout wireframes (textual)
Approved layout direction; illustrative, not screenshots or implemented UI. All values synthetic.

```text
DESKTOP SHELL
+--------------------------------------------------------------+
| LedgerFlow                    Business switcher    Profile  |
+----------------+---------------------------------------------+
| + Create       | Page title                      Main action |
| Dashboard      | Filters / page description                  |
| SALES          |                                             |
| Invoices       | Page content                                |
| Customers      |                                             |
| EXPENSES       |                                             |
| Expenses       |                                             |
| ACCOUNTING     |                                             |
| Accounts       |                                             |
| General ledger |                                             |
| Contributions  |                                             |
| Settings       |                                             |
+----------------+---------------------------------------------+
DASHBOARD: date range | cash 5300 | AR 600 | revenue 1000 |
expenses 100 | profit 900 | revenue vs expense | cash flows | quick actions
INVOICES: title + New | search/status/customer/date | table number/customer/dates/total/status | pagination
INVOICE EDIT: customer + dates | editable line rows | add line | subtotal/VAT/total | save draft
INVOICE DETAIL: number/status + eligible actions | billing snapshot | lines/totals | payment history | journal links
CUSTOMERS: search/archive filter | name/contact table | create dialog | detail/edit/archive
EXPENSES: date/account/reversed filters | table | record form | detail/reverse/correct
ACCOUNTS: type/archive/as-of | code/name/type/balance | create/archive | account detail
LEDGER: date/account | journal list | detail debit/credit lines and source/reversal links
CONTRIBUTIONS: date filter | list | record/reverse dialog
SETTINGS: business name/currency/timezone | save | profile locale separate
AUTH: centred sign-in/register form | validation | submit
BUSINESS SELECT: paginated business list | create business form
MOBILE: menu + business + profile | title/action | stacked filters/cards | table scroll region | stacked form fields
```
No invoice-list aggregate totals or monthly charts in P0. See frontend specification for state rules and API mapping.
