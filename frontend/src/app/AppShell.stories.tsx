import preview from '../../.storybook/preview'
import { expect, waitFor, within } from 'storybook/test'
import { MemoryRouter } from 'react-router-dom'
import { AppShell } from './AppShell'

const meta = preview.meta({
  title: 'Application/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
  decorators: [
    (Story, context) => (
      <MemoryRouter
        initialEntries={[
          context.parameters.path ??
            '/b/00000000-0000-4000-8000-000000000001/dashboard',
        ]}
      >
        <Story />
      </MemoryRouter>
    ),
  ],
})

export const Default = meta.story({})
export const GermanNavigation = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox'))
    await userEvent.click(
      await within(document.body).findByRole('option', { name: 'Deutsch' }),
    )
    await waitFor(() =>
      expect(canvas.getByRole('combobox')).toHaveTextContent('Deutsch'),
    )
    const menu = canvas.queryByRole('button', { name: 'Navigation öffnen' })
    if (menu) await userEvent.click(menu)
    const destination = await within(document.body).findByRole('link', {
      name: 'Privateinlagen',
    })
    destination.focus()
    await expect(destination).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'Privateinlagen' }),
      ).toHaveFocus(),
    )
  },
})

export const Onboarding = meta.story({
  parameters: { path: '/businesses/new' },
})
export const EditInvoice = meta.story({
  parameters: { path: '/b/example/invoices/draft/edit' },
})
export const MissingPage = meta.story({
  parameters: { path: '/unknown' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('link', { name: 'Return home' }))
    await expect(canvas.getByRole('heading', { name: 'Home' })).toHaveFocus()
  },
})
export const NarrowNavigation = meta.story({
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    const menu = canvas.getByRole('button', { name: 'Open navigation' })
    await userEvent.click(menu)
    await expect(
      await within(document.body).findByRole('navigation'),
    ).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(menu).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await userEvent.click(
      await within(document.body).findByRole('link', { name: 'Invoices' }),
    )
    await waitFor(() =>
      expect(canvas.getByRole('heading', { name: 'Invoices' })).toHaveFocus(),
    )
  },
})
