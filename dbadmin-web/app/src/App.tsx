import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Connections from './pages/Connections';
import ConnectionForm from './pages/Connections/ConnectionForm';
import Systems from './pages/Systems';
import SystemForm from './pages/Systems/SystemForm';
import SystemDetail from './pages/Systems/SystemDetail';
import Metadata from './pages/Metadata';
import TableDetail from './pages/Metadata/TableDetail';
import Export from './pages/Export';
import ExportHistory from './pages/Export/ExportHistory';
import Import from './pages/Import';
import Settings from './pages/Settings';
import AssetExport from './pages/MonitorCenter/AssetExport';
import ReportTjc from './pages/MonitorCenter/ReportTjc';
import ReportPositive from './pages/MonitorCenter/ReportPositive';
import ReportNonPositive from './pages/MonitorCenter/ReportNonPositive';

// 路由守卫
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="connections" element={<Connections />} />
          <Route path="connections/new" element={<ConnectionForm />} />
          <Route path="connections/:id/edit" element={<ConnectionForm />} />
          <Route path="systems" element={<Systems />} />
          <Route path="systems/new" element={<SystemForm />} />
          <Route path="systems/:id" element={<SystemDetail />} />
          <Route path="systems/:id/edit" element={<SystemForm />} />
          <Route path="metadata" element={<Metadata />} />
          <Route path="metadata/:connId" element={<Metadata />} />
          <Route path="metadata/:connId/:tableName" element={<TableDetail />} />
          <Route path="export" element={<Export />} />
          <Route path="export/history" element={<ExportHistory />} />
          <Route path="import" element={<Import />} />
          <Route path="settings" element={<Settings />} />
          <Route path="monitor-center/asset-export" element={<AssetExport />} />
          <Route path="monitor-center/report-tjc" element={<ReportTjc />} />
          <Route path="monitor-center/report-positive" element={<ReportPositive />} />
          <Route path="monitor-center/report-non-positive" element={<ReportNonPositive />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
