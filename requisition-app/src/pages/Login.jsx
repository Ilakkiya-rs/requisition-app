import { useState, useEffect } from 'react';
import { useAuth } from '../store/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ email: '', password: '', teamName: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const { login, register, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    
    // Redirect to dashboard if already logged in
    useEffect(() => {
        if (user) {
            const dashboardPath = (user?.role && String(user.role).toUpperCase() === 'ADMIN') ? '/admin' : '/team';
            navigate(dashboardPath, { replace: true });
        }
    }, [user, navigate]);
    
    const from = location.state?.from?.pathname || (formData.email.includes('admin') ? '/admin' : '/team');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        
        try {
            const email = formData.email.trim();
            const password = formData.password.trim();

            if (isLogin) {
                await login(email, password);
            } else {
                await register(formData.teamName, email, password);
            }
            navigate(from, { replace: true });
        } catch (err) {
            // Show detailed error message to help with debugging
            const message = err.message || (isLogin ? 'Invalid credentials' : 'Registration failed');
            setError(message);
            console.error(isLogin ? 'Login error:' : 'Registration error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center md:justify-end overflow-hidden p-4 md:pr-[10%] font-sans text-slate-800">
             {/* Background Effects - Hidden on mobile to prevent overlap */}
             <div className="absolute top-[20%] right-[15%] h-[600px] w-[600px] rounded-full bg-blue-100/30 blur-[150px] hidden md:block" />
             <div className="absolute -bottom-[10%] right-[0%] h-[400px] w-[400px] rounded-full bg-indigo-100/20 blur-[100px] hidden md:block" />

            <div className="w-full max-w-md space-y-6 relative z-10 glass-panel p-8 md:p-10 rounded-2xl md:rounded-[2rem] animate-in fade-in zoom-in duration-700 shadow-2xl shadow-blue-900/10 border-white/60">
                <div className="text-center">
                    <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-xl shadow-blue-500/30 ring-4 ring-white/50 overflow-hidden p-3 group hover:scale-105 transition-transform duration-500">
                        {/* Using the logo asset inside the login icon container as well for relevance */}
                        <img src="/bg-logo.png" alt="Logo" className="w-full h-full object-contain filter brightness-0 invert opacity-90 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 bg-gradient-to-br from-slate-900 to-slate-600 bg-clip-text text-transparent">
                            {isLogin ? 'Logistics Portal' : 'Join the Team'}
                        </h2>
                        <p className="text-sm text-slate-500 font-medium">
                            {isLogin ? 'Event Requisition & Management' : 'Start managing your event programs'}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 pt-2">
                    {!isLogin && (
                        <Input 
                            label="Team / Department Name"
                            placeholder="e.g. Outreach Team"
                            value={formData.teamName}
                            onChange={(e) => setFormData({...formData, teamName: e.target.value})}
                            maxLength={200}
                            required
                        />
                    )}
                    
                    <Input 
                        label="Official Email"
                        type="email"
                        placeholder="team@domain.com"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        maxLength={254}
                        required
                    />
                    
                    <Input 
                        label="Password"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        required
                    />

                    {error && (
                        <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600 border border-red-100/50 text-center animate-shake">
                            {error}
                        </div>
                    )}

                    <Button type="submit" size="lg" className="w-full mt-4" isLoading={isLoading}>
                        {isLogin ? 'Secure Sign In' : 'Create Account'}
                    </Button>
                </form>
                
                <div className="mt-8 text-center text-sm">
                    <button 
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError('');
                            setFormData({ email: '', password: '', teamName: '' });
                        }}
                        className="text-blue-600 hover:text-blue-700 hover:underline transition-colors font-bold tracking-tight"
                    >
                        {isLogin ? "Need a team account? Register" : "Already registered? Sign in here"}
                    </button>
                </div>
            </div>
            
            {/* Branding Footer */}
            <div className="absolute bottom-4 text-center w-full">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] opacity-60">
                    Proprietary Requisition Management System
                </p>
            </div>
        </div>
    );
};
