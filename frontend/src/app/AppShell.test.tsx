import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Providers } from './Providers'
import { AppShell } from './AppShell'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
function mount(path: string) {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }))
  render(
    <Providers>
      <MemoryRouter initialEntries={[path]}>
        <AppShell />
      </MemoryRouter>
    </Providers>,
  )
}

it('keeps the business path and focuses the destination', async () => {
  const user = userEvent.setup()
  mount('/b/first/dashboard')
  const link = screen.getByRole('link', { name: 'Invoices' })
  expect(link.getAttribute('href')).toBe('/b/first/invoices')
  link.focus()
  await user.keyboard('{Enter}')
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { name: 'Invoices' }),
  )
  expect(link.getAttribute('aria-current')).toBe('page')
  expect(screen.getByText('This section is not available yet.')).toBeTruthy()
})

it('switches document language and labels without changing route', async () => {
  const user = userEvent.setup()
  mount('/b/second/ledger')
  const select = screen.getByRole('combobox', { name: /Language/ })
  for (const [locale, name] of Object.entries({
    'en-GB': 'English (UK)',
    'en-US': 'English (US)',
    'de-DE': 'Deutsch',
  })) {
    await user.click(select)
    await user.click(await screen.findByRole('option', { name }))
    expect(document.documentElement.lang).toBe(locale)
  }
  expect(screen.getByRole('heading', { name: 'Hauptbuch' })).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Einstellungen' }).getAttribute('href'),
  ).toBe('/b/second/settings')
})

it.each(['/dashboard', '/b', '/b/first/unknown'])(
  'handles unknown path %s safely',
  (path) => {
    mount(path)
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy()
    expect(screen.queryByText(/first/)).toBeNull()
  },
)

it.each([
  ['/login', 'Sign in'],
  ['/register', 'Register'],
  ['/businesses', 'Businesses'],
  ['/businesses/new', 'Create business'],
  ['/settings/profile', 'Profile settings'],
  ['/b/a/dashboard', 'Dashboard'],
  ['/b/a/customers', 'Customers'],
  ['/b/a/customers/c', 'Customer details'],
  ['/b/a/invoices', 'Invoices'],
  ['/b/a/invoices/new', 'Create invoice'],
  ['/b/a/invoices/i', 'Invoice details'],
  ['/b/a/invoices/i/edit', 'Edit invoice'],
  ['/b/a/expenses', 'Expenses'],
  ['/b/a/expenses/new', 'Record expense'],
  ['/b/a/expenses/e', 'Expense details'],
  ['/b/a/accounts', 'Accounts'],
  ['/b/a/accounts/ac', 'Account details'],
  ['/b/a/ledger', 'General ledger'],
  ['/b/a/ledger/j', 'Journal entry'],
  ['/b/a/contributions', 'Contributions'],
  ['/b/a/settings', 'Settings'],
])('renders only the unavailable page for %s', (path, title) => {
  mount(path)
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { level: 1, name: title }),
  )
  expect(screen.getByText('This section is not available yet.')).toBeTruthy()
  expect(document.querySelectorAll('nav [aria-current="page"]')).toHaveLength(1)
  expect(document.querySelector('form')).toBeNull()
})
