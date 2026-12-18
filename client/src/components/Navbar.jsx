import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  Mail,
  LogIn,
  LogOut,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function Navbar({ apiStatus }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const statusLabel =
    apiStatus.checking
      ? 'Checking API...'
      : apiStatus.online
        ? `API Online (${apiStatus.database})`
        : 'API Offline';

  const dotClass = apiStatus.checking
    ? 'checking'
    : apiStatus.online
      ? 'online'
      : 'offline';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            <GraduationCap size={20} />
          </span>
          <span>Student API Portal</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <LayoutDashboard size={16} />
            Dashboard
          </NavLink>
          <NavLink to="/students" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Users size={16} />
            Students
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <Mail size={16} />
            Contact
          </NavLink>
        </nav>

        <div className="nav-right">
          <span className="api-status-pill" title="Backend & MongoDB health">
            <span className={`status-dot ${dotClass}`} aria-hidden="true" />
            {statusLabel}
          </span>

          {isAuthenticated ? (
            <>
              <span className="user-chip" title={user?.email}>
                {user?.name}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                <LogIn size={15} />
                Login
              </Link>
              <Link to="/register" className="btn btn-teal btn-sm">
                <UserPlus size={15} />
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
