import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/useAuthStore';
import useAppStore from './store/useAppStore';

// Layout
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Auth Pages
import Landing from './pages/auth/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import WalletOnboarding from './pages/auth/WalletOnboarding';

// Voter Pages
import VoterDashboard from './pages/voter/VoterDashboard';
import VoteFlow from './pages/voter/VoteFlow';
import ResultsCenter from './pages/voter/ResultsCenter';
import KycCenter from './pages/voter/KycCenter';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import AdminElectionManagement from './pages/admin/AdminElectionManagement';
import SystemWalletManagement from './pages/admin/SystemWalletManagement';

// Auditor Pages
import AuditorConsole from './pages/auditor/AuditorConsole';

function App() {
  // Hooks must be called at top level, not inside try-catch
  const { isAuthenticated, user, token } = useAuthStore();
  const { syncUserFromAuth } = useAppStore();

  // Sync token with apiService on mount and when token changes
  useEffect(() => {
    import('./services/apiService').then(({ default: apiService }) => {
      if (token) {
        apiService.setToken(token);
      } else {
        // Also try to load from localStorage in case store hasn't rehydrated yet
        const storedToken = localStorage.getItem('api_token');
        if (storedToken) {
          apiService.setToken(storedToken);
        }
      }
    });
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && user) {
      try {
        syncUserFromAuth(user);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Error syncing user:', error);
      }
    }
  }, [isAuthenticated, user, syncUserFromAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/auth/login" element={<Login />} />
        <Route path="/auth/register" element={<Register />} />
        <Route path="/auth/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/auth/wallet-onboarding"
          element={
            <ProtectedRoute>
              <WalletOnboarding />
            </ProtectedRoute>
          }
        />

        {/* Voter Routes */}
        <Route
          path="/voter/dashboard"
          element={
            <ProtectedRoute requiredRole="VOTER">
              <Layout>
                <VoterDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/voter/vote/:electionAddress"
          element={
            <ProtectedRoute requiredRole="VOTER">
              <Layout>
                <VoteFlow />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/voter/results"
          element={
            <ProtectedRoute requiredRole="VOTER">
              <Layout>
                <ResultsCenter />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/voter/kyc"
          element={
            <ProtectedRoute requiredRole="VOTER">
              <Layout>
                <KycCenter />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <Layout>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <Layout>
                <UserManagement />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/elections"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <Layout>
                <AdminElectionManagement />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/wallet"
          element={
            <ProtectedRoute requiredRole="SUPER_ADMIN">
              <Layout>
                <SystemWalletManagement />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Auditor Routes */}
        <Route
          path="/auditor/console"
          element={
            <ProtectedRoute requiredRole="AUDITOR">
              <Layout>
                <AuditorConsole />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

