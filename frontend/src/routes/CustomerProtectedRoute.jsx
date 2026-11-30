import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Route guard strictly for authenticated Customer Portal users. */
export default function CustomerProtectedRoute({ children }) {
  const { customerToken } = useAuth();

  if (!customerToken) {
    return <Navigate to="/customer/login" replace />;
  }

  return children;
}
