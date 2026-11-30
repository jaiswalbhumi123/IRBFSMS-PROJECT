import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard for Staff (Admin / Employee) workspaces.
 * Enforces both role and assigned department module access.
 */
export default function ProtectedRoute({ children, role, module }) {
  const { staffToken, staffUser } = useAuth();

  if (!staffToken) return <Navigate to="/login" replace />;
  if (role && staffUser?.role !== role) return <Navigate to="/login" replace />;
  if (module && (!staffUser?.module || staffUser.module !== module)) {
    return <Navigate to="/employee/select-module" replace />;
  }

  return children;
}
