import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SessionProvider } from './hooks/useSession';
import Layout from './components/Layout';
import UploadPage from './pages/UploadPage';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ParticipantsPage from './pages/ParticipantsPage';
import RoastsPage from './pages/RoastsPage';
import AwardsPage from './pages/AwardsPage';
import TimelinePage from './pages/TimelinePage';
import InsightsPage from './pages/InsightsPage';
import SearchPage from './pages/SearchPage';
import ExportPage from './pages/ExportPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#16162A',
              color: '#E8E8F0',
              border: '1px solid #2A2A45',
              borderRadius: '12px',
            },
          }}
        />
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/participants" element={<ParticipantsPage />} />
            <Route path="/roasts" element={<RoastsPage />} />
            <Route path="/awards" element={<AwardsPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/export" element={<ExportPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}
