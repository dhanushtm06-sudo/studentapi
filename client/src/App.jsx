import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Toast from './components/Toast';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import AddStudentPage from './pages/AddStudentPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Contact from './pages/Contact';
import { checkApiHealth } from './services/apiClient';

function AppShell() {
  const [apiStatus, setApiStatus] = useState({
    checking: true,
    online: false,
    database: 'unknown',
  });
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    const health = await checkApiHealth();
    setApiStatus({
      checking: false,
      online: health.online,
      database: health.database,
    });
  }, []);

  useEffect(() => {
    refreshHealth();
    const interval = setInterval(refreshHealth, 30000);
    return () => clearInterval(interval);
  }, [refreshHealth]);

  return (
    <div className="app-shell">
      <Navbar apiStatus={apiStatus} />
      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard apiStatus={apiStatus} onRefreshHealth={refreshHealth} />
            }
          />
          <Route path="/students" element={<Students addToast={addToast} />} />
          <Route
            path="/students/new"
            element={
              <ProtectedRoute>
                <AddStudentPage addToast={addToast} />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Login addToast={addToast} />} />
          <Route path="/register" element={<Register addToast={addToast} />} />
          <Route path="/contact" element={<Contact addToast={addToast} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="app-footer">
        BASDLI507 — AI Assisted Software Development Lab • Student Management REST API
      </footer>
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
