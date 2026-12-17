import { useState, type ReactNode } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { theme } from '../shared/theme'
import { createLocale } from '../shared/locale'

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient())
  const [locale] = useState(createLocale)
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <I18nextProvider i18n={locale}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </I18nextProvider>
    </ThemeProvider>
  )
}
