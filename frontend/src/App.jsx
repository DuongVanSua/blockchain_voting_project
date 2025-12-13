import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/useAuthStore';
import useAppStore from './store/useAppStore';


import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';


import Landing from './pages/auth/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import WalletOnboarding from './pages/auth/WalletOnboarding';


import VoterDashboard from './pages/voter/VoterDashboard';
import VoteFlow from './pages/voter/VoteFlow';
import ResultsCenter from './pages/voter/ResultsCenter';
import KycCenter from './pages/voter/KycCenter';


import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import AdminElectionManagement from './pages/admin/AdminElectionManagement';
import DataArchitecture from './pages/admin/DataArchitecture';


import AuditorConsole from './pages/auditor/AuditorConsole';

function App() {

  const { isAuthenticated, user, token } = useAuthStore();
  const { syncUserFromAuth } = useAppStore();


  useEffect(() => {
    const initToken = async () => {
      const { default: apiService } = await import('./services/apiService');
      
      if (token) {
        apiService.setToken(token);
      } else {
        const storedToken = localStorage.getItem('api_token');
        if (storedToken) {
          apiService.setToken(storedToken);
        } else {
          const authStorage = localStorage.getItem('auth-storage');
          if (authStorage) {
            try {
              const parsed = JSON.parse(authStorage);
              if (parsed?.state?.token) {
                apiService.setToken(parsed.state.token);
              }
            } catch (e) {
              console.warn('Failed to parse auth storage:', e);
            }
          }
        }
      }
    };
    
    initToken();
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && user) {
      try {
        syncUserFromAuth(user);
      } catch (error) {
        console.error('Error syncing user:', error);
      }
    } else if (!isAuthenticated) {
      const { resetUser } = useAppStore.getState();
      resetUser();
    }
  }, [isAuthenticated, user, syncUserFromAuth]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth/login" element={<Login />} />
        <Route path="/auth/register" element={<Register />} />
        <Route
          path="/auth/wallet-onboarding"
          element={
            <ProtectedRoute>
              <WalletOnboarding />
            </ProtectedRoute>
          }
        />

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
          path="/admin/data-architecture"
          element={
            <ProtectedRoute requiredRole={['ADMIN', 'SUPER_ADMIN']}>
              <Layout>
                <DataArchitecture />
              </Layout>
            </ProtectedRoute>
          }
        />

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

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

