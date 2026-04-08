    import { useState, useEffect } from 'react';
import { Menu, X, Home, ClipboardList, PenTool, LifeBuoy, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import { cn } from '../lib/utils';

export const MobileNav = () => {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const isAdmin = user?.role && String(user.role).toUpperCase() === 'ADMIN';
    
    useEffect(() => {
        if (!isOpen) return;
        
        const handleKeyDown = (e) => {
            
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };
        
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);
    
    const links = isAdmin ? [
        { icon: Home, label: 'Dashboard', to: '/admin' },
        { icon: ClipboardList, label: 'All Requests', to: '/admin/requests' },
        { icon: LifeBuoy, label: 'Support', to: '/admin/support' },
        { icon: Settings, label: 'Reports & Settings', to: '/admin/reports' },
    ] : [
        { icon: Home, label: 'Dashboard', to: '/team' },
        { icon: PenTool, label: 'New Event', to: '/team/new-event' },
        { icon: ClipboardList, label: 'My Requests', to: '/team/requests' },
        { icon: LifeBuoy, label: 'Support', to: '/team/support' },
    ];

    return (
        <div className="md:hidden">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            {isOpen && (
                <div className="absolute top-16 left-0 right-0 bg-white border-b border-slate-200 shadow-lg animate-in slide-in-from-top-2 z-40">
                    <nav className="flex flex-col p-4 space-y-1">
                        {links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.to === '/admin' || link.to === '/team'}
                                onClick={() => setIsOpen(false)}
                                className={({ isActive }) => cn(
                                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                                    isActive 
                                        ? "bg-blue-50 text-blue-600 border border-blue-100" 
                                        : "text-slate-600 hover:bg-slate-100"
                                )}
                            >
                                <link.icon className="h-4 w-4" />
                                {link.label}
                            </NavLink>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    );
};
