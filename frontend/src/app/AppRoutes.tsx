import { Route, Routes } from 'react-router-dom'
import { PlaceholderPage } from './PlaceholderPage'

const businessPages = {
  dashboard: 'dashboard',
  customers: 'customers',
  'customers/:id': 'customer',
  invoices: 'invoices',
  'invoices/new': 'newInvoice',
  'invoices/:id': 'invoice',
  'invoices/:id/edit': 'editInvoice',
  expenses: 'expenses',
  'expenses/new': 'newExpense',
  'expenses/:id': 'expense',
  accounts: 'accounts',
  'accounts/:id': 'account',
  ledger: 'ledger',
  'ledger/:id': 'entry',
  contributions: 'contributions',
  settings: 'settings',
}
export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<PlaceholderPage title="home" message="welcome" />}
      />
      <Route path="/login" element={<PlaceholderPage title="login" />} />
      <Route path="/register" element={<PlaceholderPage title="register" />} />
      <Route
        path="/businesses"
        element={<PlaceholderPage title="businesses" />}
      />
      <Route
        path="/businesses/new"
        element={<PlaceholderPage title="newBusiness" />}
      />
      <Route
        path="/settings/profile"
        element={<PlaceholderPage title="profile" />}
      />
      <Route path="/b/:businessId">
        {Object.entries(businessPages).map(([path, title]) => (
          <Route
            key={path}
            path={path}
            element={<PlaceholderPage title={title} />}
          />
        ))}
      </Route>
      <Route
        path="*"
        element={<PlaceholderPage title="missing" message="invalid" />}
      />
    </Routes>
  )
}
