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
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';

import HomeIcon from '@mui/icons-material/Home';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

import { useAuthStore, selectIsAuthenticated } from '@/stores/authStore';
import { useLoginMutation } from '@/api/queries/useAuth';

export default function LoginPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(selectIsAuthenticated);

  const loginMutation = useLoginMutation();
  const [backendVersion, setBackendVersion] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Fetch backend version
  useEffect(() => {
    fetch('/health')
      .then((r) => r.json())
      .then((data) => {
        if (data.version) setBackendVersion(data.version);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Reset field-level errors
    setEmailError('');
    setPasswordError('');
    loginMutation.reset();

    // Validate
    let hasError = false;
    if (!email.trim()) {
      setEmailError('Email is required');
      hasError = true;
    }
    if (!password) {
      setPasswordError('Password is required');
      hasError = true;
    }
    if (hasError) return;

    loginMutation.mutate(
      { email: email.trim(), password },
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
              ChoreMe
            </Typography>
          </Box>

          <CardContent sx={{ p: 3 }}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!emailError}
                helperText={emailError}
                autoComplete="email"
                autoFocus
              />

              <TextField
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={!!passwordError}
                helperText={passwordError}
                autoComplete="current-password"
                sx={{ mt: 2 }}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'hide password' : 'show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {loginMutation.error && (
                <Alert
                  severity="error"
                  sx={{ mt: 2 }}
                  onClose={() => loginMutation.reset()}
                >
                  {loginMutation.error.message}
                </Alert>
              )}

              <Button
                type="submit"
                fullWidth
                size="large"
                disabled={loginMutation.isPending}
                sx={{ mt: 3 }}
              >
                {loginMutation.isPending ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Log In'
                )}
              </Button>
            </Box>
          </CardContent>

          <Divider />

          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" component="span">
              Don't have an account?{' '}
            </Typography>
            <Link component={RouterLink} to="/register" variant="body2">
              Sign Up
            </Link>
          </Box>
        </Card>

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', textAlign: 'center', mt: 2 }}
        >
          ChoreMe v2.0.0{backendVersion && backendVersion !== '2.0.0' ? ` (Backend: v${backendVersion})` : ''}
        </Typography>
      </Box>
    </Container>
  );
}
