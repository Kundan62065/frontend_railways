import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Auth pages
import LoginPage  from './pages/auth/LoginPage.jsx';
import SignupPage from './pages/auth/SignupPage.jsx';

// Dashboard pages
import HomeDashboard       from './pages/dashboard/HomeDashboard.jsx';
import CreateShiftPage     from './pages/dashboard/CreateShiftPage.jsx';
import ActiveShiftsPage    from './pages/dashboard/ActiveShiftsPage.jsx';
import CompletedShiftsPage from './pages/dashboard/CompletedShiftsPage.jsx';
import ShiftDetailsPage    from './pages/dashboard/ShiftDetailsPage.jsx';
import UserManagementPage  from './pages/dashboard/UserManagementPage.jsx';

// Components
import ProtectedRoute  from './components/ProtectedRoute.jsx';
import ToastContainer  from './components/ToastContainer.jsx';
import DutyAlertModal  from './components/DutyAlertModal.jsx';
import DutyAlertBanner from './components/DutyAlertBanner.jsx';

// Stores
import useAuthStore      from './stores/useAuthStore.js';
import useSocketAlerts   from './stores/useSocketAlerts.js';

function AppContent() {
  const { isAuthenticated } = useAuthStore();
  const { pendingAlerts, currentModal, openAlert, closeModal, onAlertResponded } = useSocketAlerts();

  return (
    <>
      <ToastContainer />

      {/* Global duty alert banner */}
      {isAuthenticated && pendingAlerts.length > 0 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-40">
          <DutyAlertBanner alerts={pendingAlerts} onOpenAlert={openAlert} />
        </div>
      )}

      {/* Duty alert modal */}
      {currentModal && (
        <DutyAlertModal alert={currentModal} onClose={closeModal} onResponded={onAlertResponded} />
      )}

      <Routes>
        {/* Auth */}
        <Route path="/login"  element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
        <Route path="/signup" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <SignupPage />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<ProtectedRoute><HomeDashboard /></ProtectedRoute>} />
        <Route path="/dashboard/create-shift"     element={<ProtectedRoute requireEdit={true}><CreateShiftPage /></ProtectedRoute>} />
        <Route path="/dashboard/active-shifts"    element={<ProtectedRoute><ActiveShiftsPage /></ProtectedRoute>} />
        <Route path="/dashboard/completed-shifts" element={<ProtectedRoute><CompletedShiftsPage /></ProtectedRoute>} />
        <Route path="/dashboard/shifts/:id"       element={<ProtectedRoute><ShiftDetailsPage /></ProtectedRoute>} />
        <Route path="/dashboard/user-management"  element={<ProtectedRoute requireSuperAdmin={false}><UserManagementPage /></ProtectedRoute>} />

        {/* Default */}
        <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
