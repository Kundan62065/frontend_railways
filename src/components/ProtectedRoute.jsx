import { Navigate } from 'react-router-dom';
import useAuthStore from '../stores/useAuthStore.js';

const ProtectedRoute = ({ children, requireEdit = false, requireSuperAdmin = false }) => {
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requireSuperAdmin && role !== 'SUPERADMIN') return <Navigate to="/dashboard" replace />;
  if (requireEdit && !['ADMIN','SUPERADMIN'].includes(role)) return <Navigate to="/dashboard" replace />;

  return children;
};

export default ProtectedRoute;
