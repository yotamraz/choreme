import { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';

import HomeIcon from '@mui/icons-material/Home';

import { useAuthStore, selectIsAuthenticated } from '@/stores/authStore';
import { useRegisterMutation } from '@/api/queries/useAuth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(selectIsAuthenticated);

  const registerMutation = useRegisterMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [householdName, setHouseholdName] = useState('');

  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [householdNameError, setHouseholdNameError] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Reset errors
    setNameError('');
    setEmailError('');
    setPasswordError('');
    setHouseholdNameError('');
    registerMutation.reset();

    // Validate
    let hasError = false;
    if (!name.trim()) {
      setNameError('Full name is required');
      hasError = true;
    }
    if (!email.trim()) {
      setEmailError('Email is required');
      hasError = true;
    }
    if (!password) {
      setPasswordError('Password is required');
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      hasError = true;
    }
    if (!householdName.trim()) {
      setHouseholdNameError('Household name is required');
      hasError = true;
    }
    if (hasError) return;

    registerMutation.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        password,
        household_name: householdName.trim(),
      },
      {
        onSuccess: () => {
          navigate('/');
        },
      },
    );
  };

  return (
    <Container maxWidth="sm" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Box sx={{ width: '100%', maxWidth: 400 }}>
        <Card elevation={12} sx={{ borderRadius: 2 }}>
          <Box
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              textAlign: 'center',
              p: 3,
            }}
          >
            <HomeIcon sx={{ fontSize: 40, mb: 1 }} />
            <Typography variant="h4" component="h1">
              Create Account
            </Typography>
          </Box>

          <CardContent sx={{ p: 3 }}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <TextField
                fullWidth
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={!!nameError}
                helperText={nameError}
                autoComplete="name"
                autoFocus
              />

              <TextField
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!emailError}
                helperText={emailError}
                autoComplete="email"
                sx={{ mt: 2 }}
              />

              <TextField
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={!!passwordError}
                helperText={passwordError}
                autoComplete="new-password"
                sx={{ mt: 2 }}
              />

              <TextField
                fullWidth
                label="Household Name"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                error={!!householdNameError}
                helperText={householdNameError}
                placeholder="e.g., The Smith Family"
                sx={{ mt: 2 }}
              />

              {registerMutation.error && (
                <Alert
                  severity="error"
                  sx={{ mt: 2 }}
                  onClose={() => registerMutation.reset()}
                >
                  {registerMutation.error.message}
                </Alert>
              )}

              <Button
                type="submit"
                fullWidth
                size="large"
                disabled={registerMutation.isPending}
                sx={{ mt: 3 }}
              >
                {registerMutation.isPending ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Create Account'
                )}
              </Button>
            </Box>
          </CardContent>

          <Divider />

          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" component="span">
              Already have an account?{' '}
            </Typography>
            <Link component={RouterLink} to="/login" variant="body2">
              Sign In
            </Link>
          </Box>
        </Card>
      </Box>
    </Container>
  );
}
