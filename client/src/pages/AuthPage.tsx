import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const inviteToken = searchParams.get('invite')?.trim() ?? '';

    const navigateToInvitePage = useCallback(() => {
        if (!inviteToken) return;
        navigate(`/join?invite=${encodeURIComponent(inviteToken)}`, { replace: true });
    }, [inviteToken, navigate]);

    const navigateToInitialPage = useCallback(async () => {
        try {
            const response = await api.get('/workspaces');
            const hasWorkspaces = Array.isArray(response.data) && response.data.length > 0;
            navigate(hasWorkspaces ? '/account' : '/onboarding/workspace', { replace: true });
        } catch {
            navigate('/account', { replace: true });
        }
    }, [navigate]);

    useEffect(() => {
        const user = localStorage.getItem('user');
        if (user) {
            if (inviteToken) {
                navigateToInvitePage();
                return;
            }
            navigateToInitialPage();
        }
    }, [inviteToken, navigateToInitialPage, navigateToInvitePage]);

    const handleLogin = async (e: SubmitEvent) => {
        e.preventDefault();

        const endpoint = isLogin ? '/auth/login' : '/auth/register';
        const payload = isLogin ? { email, password } : { name, email, password };

        try {
            const response = await api.post(endpoint, payload);
            toast.success(isLogin ? 'Welcome back!' : 'Welcome to Engage!');

            localStorage.setItem('user', JSON.stringify(response.data.user));

            if (inviteToken) {
                navigateToInvitePage();
                return;
            }

            await navigateToInitialPage();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Login failed'
                : 'Login failed';
            toast.error(message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans">
            <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125 transition-all duration-300">
                {/* Header Section */}
                <div className="text-center mb-8">
                    <h1 className="text-[24px] font-semibold text-black mb-3">
                        {isLogin ? 'Welcome to Engage' : 'New to Engage?'}
                    </h1>
                    <p className="text-[#5B5B5B] text-[16px] leading-relaxed max-w-90 mx-auto">
                        {isLogin
                            ? 'To start interact with your workplaces, please sign in or create an account.'
                            : 'To start interact with your workplaces, please create an account or sign in.'}
                    </p>
                    {inviteToken && (
                        <p className="text-sm text-gray-500 mt-3">
                            You are signing in to accept a workspace invitation.
                        </p>
                    )}
                </div>

                {/* Form Section */}
                <form onSubmit={handleLogin} className="space-y-4">
                    {!isLogin && (
                        <input
                            type="text"
                            placeholder="Full Name"
                            className="w-full px-4 py-3.5 border border-gray-200 rounded-lg outline-none transition text-sm placeholder:text-gray-400 focus:border-gray-400"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required={!isLogin}
                        />
                    )}
                    <input
                        type="email"
                        placeholder="Email Address"
                        className="w-full px-4 py-3.5 border border-gray-200 rounded-lg outline-none transition text-sm placeholder:text-gray-400 focus:border-gray-400"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        className="w-full px-4 py-3.5 border border-gray-200 rounded-lg outline-none transition text-sm placeholder:text-gray-400 focus:border-gray-400"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="pt-2">
                        <button
                            type="submit"
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer transition-colors"
                        >
                            Continue
                        </button>
                    </div>
                </form>

                {/* Footer Section */}
                <div className="mt-6 text-center text-[16px]">
                    <span className="text-gray-500">
                        {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setName('');
                            setEmail('');
                            setPassword('');
                        }}
                        className="ml-1.5 text-gray-700 underline underline-offset-2 hover:text-black hover:cursor-pointer transition-colors"
                    >
                        {isLogin ? 'Sign up' : 'Sign in'}
                    </button>
                </div>
            </div>
        </div>
    );
};
