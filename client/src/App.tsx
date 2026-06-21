import { Navigate, Outlet, RouterProvider, createBrowserRouter, redirect, type LoaderFunctionArgs } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import api from './api/axios';
import { AuthPage } from './pages/AuthPage';
import { MainLayout } from './components/MainLayout';
import { AccountPage, accountLoader } from './pages/AccountPage';
import { FirstWorkspacePage } from './pages/FirstWorkspacePage';
import { JoinWorkspacePage } from './pages/JoinWorkspacePage';
import { DashboardPage, dashboardLoader } from './pages/DashboardPage';
import { ProjectPage, projectLoader } from './pages/ProjectPage';
import { WorkspaceTasksPage, workspaceTasksLoader } from './pages/WorkspaceTasksPage';
import { TaskPage } from './pages/TaskPage';
import { taskLoader } from './pages/taskLoader';
import { MembersPage, membersLoader } from './pages/MembersPage';
import { WorkspaceSettingsPage, settingsLoader } from './pages/WorkspaceSettingsPage';
import { MyTasksPage, myTasksLoader } from './pages/MyTasksPage';
import { UserTasksPage, userTasksLoader } from './pages/UserTasksPage';
import { getStoredUserId, getStoredWorkspaceId, setStoredWorkspaceId } from './utils/workspaceStorage';

const isAccessDeniedWorkspaceError = (error: unknown) => {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return status === 403 || status === 404;
};

const workspaceRouteLoader = async ({ params }: LoaderFunctionArgs) => {
  const workspaceId = params.workspaceId;

  if (!workspaceId) {
    return null;
  }

  try {
    await api.get(`/workspaces/${workspaceId}`);
    setStoredWorkspaceId(Number(workspaceId), getStoredUserId());
    return null;
  } catch (error) {
    if (!isAccessDeniedWorkspaceError(error)) {
      throw error;
    }

    const fallbackWorkspaceId = getStoredWorkspaceId(getStoredUserId());

    if (fallbackWorkspaceId && fallbackWorkspaceId !== Number(workspaceId)) {
      try {
        await api.get(`/workspaces/${fallbackWorkspaceId}`);
        setStoredWorkspaceId(fallbackWorkspaceId, getStoredUserId());
        throw redirect(`/workspace/${fallbackWorkspaceId}/dashboard`);
      } catch (fallbackError) {
        if (!isAccessDeniedWorkspaceError(fallbackError)) {
          throw fallbackError;
        }
      }
    }

    throw redirect('/onboarding/workspace');
  }
};

const toastOptions = {
  style: {
    background: '#ffffff',
    color: '#111827',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    padding: '12px 14px',
    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
    fontSize: '16px',
    lineHeight: '20px',
  },
  success: {
    iconTheme: {
      primary: '#2563eb',
      secondary: '#eff6ff',
    },
  },
  error: {
    iconTheme: {
      primary: '#dc2626',
      secondary: '#fef2f2',
    },
  },
  loading: {
    iconTheme: {
      primary: '#2563eb',
      secondary: '#eff6ff',
    },
  },
};

const AppShell = () => (
  <>
    <Toaster position="top-right" toastOptions={toastOptions} />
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
        loader: workspaceRouteLoader,
        children: [
          { path: '/account', element: <AccountPage />, loader: accountLoader },
          { path: '/workspace/:workspaceId/dashboard', element: <DashboardPage />, loader: dashboardLoader },
          { path: '/workspace/:workspaceId/tasks', element: <Navigate to="open" replace /> },
          { path: '/workspace/:workspaceId/tasks/:status', element: <WorkspaceTasksPage />, loader: workspaceTasksLoader },
          { path: '/workspace/:workspaceId/members', element: <MembersPage />, loader: membersLoader },
          { path: '/workspace/:workspaceId/members/:userId/tasks', element: <UserTasksPage />, loader: userTasksLoader },
          { path: '/workspace/:workspaceId/settings', element: <WorkspaceSettingsPage />, loader: settingsLoader },
          { path: '/workspace/:workspaceId/my-tasks', element: <MyTasksPage />, loader: myTasksLoader },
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