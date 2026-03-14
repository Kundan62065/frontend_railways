import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaTrain, FaSignOutAlt, FaUser, FaUsers } from 'react-icons/fa';
import useAuthStore from '../stores/useAuthStore.js';
import useToastStore from '../stores/useToastStore.js';

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, logout } = useAuthStore();
  const { success } = useToastStore();

  const handleLogout = async () => {
    await logout();
    success('Logged out successfully');
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard',                   label: 'Dashboard' },
    { to: '/dashboard/create-shift',      label: 'Create Shift',      adminOnly: true },
    { to: '/dashboard/active-shifts',     label: 'Active Shifts' },
    { to: '/dashboard/completed-shifts',  label: 'Completed Shifts' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Navbar */}
      <nav className="bg-blue-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/dashboard" className="flex items-center gap-3">
              <FaTrain className="text-2xl text-yellow-400" />
              <div>
                <div className="font-bold text-lg leading-tight">Indian Railways</div>
                <div className="text-xs text-blue-300 leading-tight">Loco Pilot & Guard Shift Management System</div>
              </div>
            </Link>

            {/* Nav Links */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                if (link.adminOnly && !['ADMIN','SUPERADMIN'].includes(role)) return null;
                return (
                  <Link key={link.to} to={link.to}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive(link.to) ? 'bg-blue-700 text-white' : 'text-blue-200 hover:bg-blue-800 hover:text-white'
                    }`}>
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* User + Logout */}
            <div className="flex items-center gap-3">
              {['ADMIN','SUPERADMIN'].includes(role) && (
                <Link to="/dashboard/user-management"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive('/dashboard/user-management') ? 'bg-blue-700' : 'text-blue-200 hover:bg-blue-800'
                  }`}>
                  <FaUsers /> <span className="hidden md:inline">Users</span>
                </Link>
              )}
              <div className="flex items-center gap-2 bg-blue-800 rounded-lg px-3 py-2">
                <FaUser className="text-blue-300 text-sm" />
                <div className="text-right">
                  <div className="text-sm font-semibold leading-tight">{user?.name}</div>
                  <div className="text-xs text-blue-300 leading-tight">{role} • {user?.division || 'Railway'}</div>
                </div>
              </div>
              <button onClick={handleLogout}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-sm font-semibold transition-colors">
                <FaSignOutAlt /> <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          <div className="md:hidden flex gap-1 pb-2 overflow-x-auto">
            {navLinks.map((link) => {
              if (link.adminOnly && !['ADMIN','SUPERADMIN'].includes(role)) return null;
              return (
                <Link key={link.to} to={link.to}
                  className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive(link.to) ? 'bg-blue-700 text-white' : 'text-blue-300 hover:bg-blue-800'
                  }`}>
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-blue-900 text-blue-300 text-center text-xs py-3">
        © 2025 Indian Railways. All rights reserved. &nbsp;|&nbsp; Shift Management System v1.0
      </footer>
    </div>
  );
};

export default Layout;
