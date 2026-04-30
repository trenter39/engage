import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthPage } from './pages/AuthPage';
import { MainLayout } from './components/MainLayout';
import { ProjectPage } from './pages/ProjectPage';
import { AccountPage } from './pages/AccountPage';
import { FirstWorkspacePage } from './pages/FirstWorkspacePage';
import { JoinWorkspacePage } from './pages/JoinWorkspacePage';
import { DashboardPage } from './pages/DashboardPage';
import { WorkspaceMembersPage } from './pages/WorkspaceMembersPage';

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/join" element={<JoinWorkspacePage />} />
        <Route path="/onboarding/workspace" element={<FirstWorkspacePage />} />
        <Route element={<MainLayout />}>
          <Route path='/account' element={<AccountPage />} />
          <Route path="/workspace/:workspaceId/dashboard" element={<DashboardPage />} />
          <Route path="/workspace/:workspaceId/members" element={<WorkspaceMembersPage />} />
          <Route path='/workspace/:workspaceId/project/:projectId' element={<ProjectPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;