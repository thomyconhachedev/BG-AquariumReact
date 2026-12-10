import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children, role }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (role && String(user.rol ?? '').toLowerCase() !== String(role).toLowerCase()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
