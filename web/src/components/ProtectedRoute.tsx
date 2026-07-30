import { Navigate, Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { useAuthStore, selectIsAuthenticated } from '@/stores/authStore';
import { useCurrentUser } from '@/api/queries/useAuth';

export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const token = localStorage.getItem('auth_token');
  const { isLoading, isError } = useCurrentUser();

  // Authenticated — render children
  if (isAuthenticated) {
    return <Outlet />;
  }

  // No token at all — go straight to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Token exists but query still in flight — show spinner
  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  // Token existed but query failed — redirect to login
  if (isError) {
    return <Navigate to="/login" replace />;
  }

  // Fallback while store hydrates from successful query
  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
      <CircularProgress />
    </Box>
  );
}
