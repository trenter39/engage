import { Sidebar } from './Sidebar';
import { Outlet, Navigate } from 'react-router-dom';

export const MainLayout = () => {
    const user = localStorage.getItem('user');

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="relative flex h-screen overflow-hidden bg-white">
            <Sidebar />
            <main className="flex-1 min-h-0 overflow-y-auto">
                <Outlet />
            </main>
        </div>
    );
};
