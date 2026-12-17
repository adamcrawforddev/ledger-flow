import { useEffect, useRef } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import HourglassEmpty from '@mui/icons-material/HourglassEmpty'
import SearchOff from '@mui/icons-material/SearchOff'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function PlaceholderPage({
  title,
  message = 'unavailable',
}: {
  title: string
  message?: string
}) {
  const { t } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)
  const { key } = useLocation()
  useEffect(() => {
    heading.current?.focus()
  }, [key])
  const missing = message === 'invalid'
  const Icon = missing ? SearchOff : HourglassEmpty
  return (
    <>
      <Typography
        ref={heading}
        tabIndex={-1}
        variant="h1"
        sx={{
          mb: 3,
          width: 'fit-content',
          maxWidth: '100%',
          letterSpacing: '-0.025em',
        }}
      >
        {t(title)}
      </Typography>
      <Paper
        variant="outlined"
        sx={{ textAlign: 'center', px: 3, py: { xs: 5, sm: 8 } }}
      >
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            mx: 'auto',
            mb: 2,
            width: 56,
            height: 56,
            borderRadius: '50%',
            bgcolor: 'rgba(23,107,80,0.09)',
            color: 'primary.main',
          }}
        >
          <Icon fontSize="large" />
        </Box>
        {!missing && (
          <Typography
            variant="h6"
            component="p"
            sx={{ fontWeight: 650, mb: 0.5 }}
          >
            {t('preview')}
          </Typography>
        )}
        <Typography color="text.secondary" sx={{ maxWidth: 440, mx: 'auto' }}>
          {t(message)}
        </Typography>
        {missing && (
          <Button component={Link} to="/" variant="outlined" sx={{ mt: 2 }}>
            {t('back')}
          </Button>
        )}
      </Paper>
    </>
  )
}
