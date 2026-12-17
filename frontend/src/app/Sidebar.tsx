import {
  Box,
  Drawer,
  IconButton,
  ListItemButton,
  Typography,
} from '@mui/material'
import Close from '@mui/icons-material/Close'
import Layers from '@mui/icons-material/Layers'
import Home from '@mui/icons-material/HomeOutlined'
import Dashboard from '@mui/icons-material/GridViewOutlined'
import Receipt from '@mui/icons-material/ReceiptLongOutlined'
import People from '@mui/icons-material/PeopleAltOutlined'
import Expenses from '@mui/icons-material/PaymentsOutlined'
import Accounts from '@mui/icons-material/AccountBalanceOutlined'
import Ledger from '@mui/icons-material/MenuBookOutlined'
import Contributions from '@mui/icons-material/SavingsOutlined'
import Settings from '@mui/icons-material/SettingsOutlined'
import Login from '@mui/icons-material/Login'
import Register from '@mui/icons-material/PersonAddOutlined'
import Business from '@mui/icons-material/BusinessOutlined'
import Profile from '@mui/icons-material/ManageAccountsOutlined'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const businessGroups = [
  { label: null, items: [['dashboard', Dashboard]] },
  {
    label: 'sales',
    items: [
      ['invoices', Receipt],
      ['customers', People],
    ],
  },
  { label: null, items: [['expenses', Expenses]] },
  {
    label: 'accounting',
    items: [
      ['accounts', Accounts],
      ['ledger', Ledger],
      ['contributions', Contributions],
    ],
  },
  { label: null, items: [['settings', Settings]] },
] as const
const publicItems = [
  ['login', Login],
  ['register', Register],
  ['businesses', Business],
  ['profile', Profile],
] as const

type Props = {
  desktop: boolean
  open: boolean
  base?: string
  close: () => void
}
export function Sidebar({ desktop, open, base, close }: Props) {
  const { t } = useTranslation()
  function link(label: string, Icon: typeof Home, path: string) {
    return (
      <ListItemButton
        key={label}
        component={NavLink}
        to={path}
        onClick={close}
        sx={{
          gap: 1.5,
          minHeight: 44,
          px: 1.5,
          mb: 0.5,
          borderRadius: 1,
          fontSize: 15,
          fontWeight: 500,
          '& svg': { color: 'text.secondary' },
          '&[aria-current="page"]': {
            bgcolor: 'primary.main',
            color: 'white',
            fontWeight: 700,
            '& svg': { color: 'inherit' },
            '&:hover': { bgcolor: 'primary.dark' },
          },
        }}
      >
        <Icon fontSize="small" />
        {t(label)}
      </ListItemButton>
    )
  }
  return (
    <Drawer
      variant={desktop ? 'permanent' : 'temporary'}
      open={desktop || open}
      onClose={close}
      sx={{ width: desktop ? 240 : 0, flexShrink: 0 }}
      slotProps={{ paper: { sx: { width: 240, maxWidth: '100%' } } }}
    >
      <Box
        sx={{
          height: 64,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 2,
          borderBottom: 1,
          borderColor: 'divider',
          color: 'primary.dark',
          fontWeight: 800,
          fontSize: 21,
          letterSpacing: '-0.035em',
        }}
      >
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 32,
            height: 32,
            bgcolor: 'primary.main',
            borderRadius: 1,
            color: 'white',
          }}
        >
          <Layers />
        </Box>
        LedgerFlow
        {!desktop && (
          <IconButton
            sx={{ ml: 'auto' }}
            aria-label={t('close')}
            onClick={close}
          >
            <Close />
          </IconButton>
        )}
      </Box>
      <Box component="nav" aria-label={t('nav')} sx={{ p: 1.5, pt: 2 }}>
        {link('home', Home, '/')}
        {base
          ? businessGroups.map(({ label, items }) => (
              <Box
                key={items[0][0]}
                sx={
                  ['expenses', 'settings'].includes(items[0][0])
                    ? { mt: 1.5, pt: 1.5, borderTop: 1, borderColor: 'divider' }
                    : {}
                }
              >
                {label && (
                  <Typography
                    component="h2"
                    variant="overline"
                    sx={{
                      px: 1.5,
                      mt: 2,
                      color: 'text.secondary',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                    }}
                  >
                    {t(label)}
                  </Typography>
                )}
                {items.map(([name, Icon]) =>
                  link(name, Icon, base + '/' + name),
                )}
              </Box>
            ))
          : publicItems.map(([name, Icon]) =>
              link(
                name,
                Icon,
                name === 'profile' ? '/settings/profile' : '/' + name,
              ),
            )}
      </Box>
    </Drawer>
  )
}
