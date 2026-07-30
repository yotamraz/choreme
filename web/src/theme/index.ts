import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#2196F3' },
    secondary: { main: '#4CAF50' },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },  // Maps Vuetify's accent (#FF9800) here
    info: { main: '#03A9F4' },
    success: { main: '#4CAF50' },
    background: { default: '#FAFAFA', paper: '#FFFFFF' },
  },
  components: {
    MuiButton: {
      defaultProps: {
        variant: 'contained',
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: 'none',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 2,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
        size: 'medium',
      },
    },
    MuiSelect: {
      defaultProps: {
        variant: 'outlined',
        size: 'medium',
      },
    },
  },
});

export default theme;
