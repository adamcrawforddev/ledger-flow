import { useEffect, useState } from 'react'
import { Box, useMediaQuery } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useMatch, useLocation } from 'react-router-dom'
import { AppRoutes } from './AppRoutes'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const { i18n } = useTranslation()
  const desktop = useMediaQuery('(min-width:1024px)')
  const business = useMatch('/b/:businessId/*')
  const { key } = useLocation()
  const [drawerKey, setDrawerKey] = useState<string>()
  const open = drawerKey === key
  useEffect(() => {
    document.documentElement.lang = i18n.language
  }, [i18n.language])
  return (
    <Box sx={{ display: 'flex', overflowWrap: 'anywhere' }}>
      <Sidebar
        desktop={desktop}
        open={open}
        base={business?.pathnameBase}
        close={() => setDrawerKey(undefined)}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Header
          desktop={desktop}
          business={!!business}
          open={open}
          showMenu={() => setDrawerKey(key)}
        />
        <Box
          component="main"
          sx={{ p: { xs: 2, sm: 4, lg: 5 }, maxWidth: 1440, mx: 'auto' }}
        >
          <AppRoutes />
        </Box>
      </Box>
    </Box>
  )
}
