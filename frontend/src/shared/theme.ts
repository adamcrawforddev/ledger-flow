import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#176B50', dark: '#124D3B' },
    text: { primary: '#172B24' },
    background: { default: '#F4F6F8', paper: '#FFFFFF' },
    divider: '#DFE5E2',
    success: { main: '#237A45' },
    warning: { main: '#A16207' },
    error: { main: '#B42318' },
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    h1: { fontSize: '1.75rem', fontWeight: 700 },
  },
  spacing: 8,
  shape: { borderRadius: 8 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums' },
        ':focus-visible, .Mui-focusVisible': {
          outline: '3px solid #124D3B',
          outlineOffset: 2,
        },
      },
    },
  },
})
