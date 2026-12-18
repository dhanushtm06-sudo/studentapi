import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Award,
  Activity,
  Plus,
  Search,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { getStudentStats } from '../services/studentService';
import { useAuth } from '../context/useAuth';

export default function Dashboard({ apiStatus, onRefreshHealth }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickSearch, setQuickSearch] = useState('');
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStudentStats();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/students?search=${encodeURIComponent(q)}` : '/students');
  };

  return (
    <div>
      <section className="hero-banner">
        <div>
          <span className="hero-badge">BASDLI507 • Academic Portal</span>
          <h1 className="hero-title">Student Management Dashboard</h1>
          <p className="hero-copy">
            Secure RESTful API powered by Express, MongoDB, and JWT refresh-token
            rotation with live academic telemetry.
          </p>
        </div>

        <div className="hero-actions">
          <Link
            to={isAuthenticated ? '/students/new' : '/login'}
            className="btn btn-teal"
          >
            <Plus size={17} />
            {isAuthenticated ? 'Add Student' : 'Sign In to Manage'}
          </Link>
          <Link to="/students" className="btn btn-orange">
            Browse Directory
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              onRefreshHealth?.();
              loadDashboard();
            }}
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      <section className="stats-grid" aria-label="Student statistics">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Students</div>
            <div className="stat-value">
              {loading ? '…' : stats ? stats.totalStudents : '—'}
            </div>
            <div className="stat-hint">Registered in MongoDB</div>
          </div>
          <span className="stat-icon navy" aria-hidden="true">
            <Users size={21} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Active Students</div>
            <div className="stat-value">
              {loading ? '…' : stats ? stats.activeStudents : '—'}
            </div>
            <div className="stat-hint">Currently enrolled</div>
          </div>
          <span className="stat-icon teal" aria-hidden="true">
            <UserCheck size={21} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Average Marks</div>
            <div className="stat-value">
              {loading
                ? '…'
                : stats && stats.averageMarks !== null
                  ? `${stats.averageMarks}%`
                  : 'N/A'}
            </div>
            <div className="stat-hint">
              {stats
                ? `Across ${stats.studentsWithMarks} graded student${stats.studentsWithMarks === 1 ? '' : 's'}`
                : 'Calculated from marks'}
            </div>
          </div>
          <span className="stat-icon orange" aria-hidden="true">
            <Award size={21} />
          </span>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">API Connection</div>
            <div className="stat-value" style={{ fontSize: '1.35rem' }}>
              {apiStatus.checking
                ? 'Checking…'
                : apiStatus.online
                  ? 'Connected'
                  : 'Unavailable'}
            </div>
            <div className="stat-hint">
              Database: <strong>{apiStatus.database}</strong>
            </div>
          </div>
          <span
            className={`stat-icon ${apiStatus.online ? 'teal' : 'orange'}`}
            aria-hidden="true"
          >
            <Activity size={21} />
          </span>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Recent Student Records</h2>
            <Link to="/students" className="btn btn-outline btn-sm">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="state-box">Loading recent students...</div>
          ) : !stats || stats.recentStudents.length === 0 ? (
            <div className="state-box">
              No student records found yet.{' '}
              {isAuthenticated && (
                <Link to="/students/new" style={{ color: 'var(--teal-600)', fontWeight: 600 }}>
                  Add your first student
                </Link>
              )}
            </div>
          ) : (
            <div className="recent-list">
              {stats.recentStudents.map((student) => {
                const id = student._id || student.id;
                return (
                  <div className="recent-item" key={id}>
                    <div>
                      <div className="recent-name">{student.name}</div>
                      <div className="recent-meta">
                        <span className="mono">{student.rollNumber}</span> •{' '}
                        {student.email}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {student.averageMarks !== null &&
                        student.averageMarks !== undefined && (
                          <span className="badge badge-marks">
                            {student.averageMarks}%
                          </span>
                        )}
                      <span
                        className={`badge ${
                          student.isActive ? 'badge-active' : 'badge-inactive'
                        }`}
                      >
                        {student.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2 className="section-title">Quick Actions</h2>
          </div>

          <form className="quick-search-form" onSubmit={handleQuickSearch}>
            <label htmlFor="dashboard-quick-search" className="sr-only">
              Quick search students by name
            </label>
            <input
              id="dashboard-quick-search"
              type="text"
              placeholder="Search student name..."
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={15} />
              Find
            </button>
          </form>

          <div className="quick-links">
            <Link to="/students" className="quick-link-item">
              <span>Manage Student Records</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              to={isAuthenticated ? '/students/new' : '/login'}
              className="quick-link-item"
            >
              <span>
                {isAuthenticated ? 'Enroll New Student' : 'Login for Write Access'}
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/contact" className="quick-link-item">
              <span>Submit Support Inquiry</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
