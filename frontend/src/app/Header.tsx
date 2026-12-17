import { useId } from 'react'
import {
  Box,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@mui/material'
import Menu from '@mui/icons-material/Menu'
import Language from '@mui/icons-material/Language'
import { useTranslation } from 'react-i18next'
import { languages } from '../shared/locale'

type Props = {
  desktop: boolean
  business: boolean
  open: boolean
  showMenu: () => void
}
export function Header({ desktop, business, open, showMenu }: Props) {
  const { t, i18n } = useTranslation()
  const id = useId()
  return (
    <Box
      component="header"
      sx={{
        height: 64,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        display: 'flex',
        alignItems: 'center',
        px: { xs: 1, sm: 3 },
        gap: 1,
      }}
    >
      {!desktop && (
        <IconButton
          aria-label={t('open')}
          aria-expanded={open}
          onClick={showMenu}
        >
          <Menu />
        </IconButton>
      )}
      <Typography
        sx={{
          fontWeight: 700,
          color: 'primary.dark',
          fontSize: { xs: 16, sm: 18 },
        }}
      >
        {desktop ? t(business ? 'workspace' : 'access') : 'LedgerFlow'}
      </Typography>
      <FormControl size="small" sx={{ ml: 'auto', minWidth: 144 }}>
        <InputLabel id={id}>{t('language')}</InputLabel>
        <Select
          labelId={id}
          label={t('language')}
          value={i18n.language}
          onChange={(e) => void i18n.changeLanguage(e.target.value)}
          startAdornment={
            <Language fontSize="small" color="primary" sx={{ mr: 1 }} />
          }
          sx={{
            fontSize: 14,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: 'text.secondary',
            },
          }}
        >
          {Object.entries(languages).map(([code, name]) => (
            <MenuItem key={code} value={code} lang={code}>
              {name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  )
}
