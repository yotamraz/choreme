import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore, selectIsManager } from '@/stores/authStore';

export default function RoleGate() {
  const isManager = useAuthStore(selectIsManager);

  if (!isManager) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
