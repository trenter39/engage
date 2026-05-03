import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthPage } from './pages/AuthPage';
import { MainLayout } from './components/MainLayout';
import { AccountPage, accountLoader } from './pages/AccountPage';
import { FirstWorkspacePage } from './pages/FirstWorkspacePage';
import { JoinWorkspacePage } from './pages/JoinWorkspacePage';
import { DashboardPage, dashboardLoader } from './pages/DashboardPage';
import { ProjectPage, projectLoader } from './pages/ProjectPage';
import { TaskPage, taskLoader } from './pages/TaskPage';
import { WorkspaceMembersPage, workspaceMembersLoader } from './pages/WorkspaceMembersPage';

const AppShell = () => (
  <>
    <Toaster position="top-right" />
    <Outlet />
  </>
);

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/login', element: <AuthPage /> },
      { path: '/join', element: <JoinWorkspacePage /> },
      { path: '/onboarding/workspace', element: <FirstWorkspacePage /> },
      {
        element: <MainLayout />,
        children: [
          { path: '/account', element: <AccountPage />, loader: accountLoader },
          { path: '/workspace/:workspaceId/dashboard', element: <DashboardPage />, loader: dashboardLoader },
          { path: '/workspace/:workspaceId/members', element: <WorkspaceMembersPage />, loader: workspaceMembersLoader },
          { path: '/workspace/:workspaceId/project/:projectId', element: <ProjectPage />, loader: projectLoader },
          { path: '/workspace/:workspaceId/project/:projectId/task/:taskId', element: <TaskPage />, loader: taskLoader },
        ],
      },
      { path: '*', element: <Navigate to="/login" replace /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;