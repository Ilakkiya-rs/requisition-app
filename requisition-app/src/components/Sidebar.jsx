import { Home, ClipboardList, PenTool, LifeBuoy, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import { cn } from '../lib/utils';

export const Sidebar = () => {
    const { user } = useAuth();
    const isAdmin = user?.role && String(user.role).toUpperCase() === 'ADMIN';
    
    // Define navigation links based on user role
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
        <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white/60 backdrop-blur-xl md:flex z-20">
             <div className="flex h-16 items-center px-6 border-b border-slate-200">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
                        R
                    </div>
                    <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        Requisition
                    </span>
                </div>
             </div>
             
             <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
                {links.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        end={link.to === '/admin' || link.to === '/team'}
                        className={({ isActive }) => cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                            isActive 
                                ? "bg-blue-50 text-blue-600 shadow-sm shadow-blue-500/5 border border-blue-100" 
                                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        )}
                    >
                        <link.icon className="h-4 w-4" />
                        {link.label}
                    </NavLink>
                ))}
             </nav>
             
             <div className="border-t border-slate-200 p-4">
                <div className="rounded-lg bg-slate-100/50 p-3 border border-slate-200/50">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspace</p>
                    <p className="text-sm text-slate-700 font-medium truncate mt-1">
                        {isAdmin ? 'Management' : user?.name}
                    </p>
                </div>
             </div>
        </aside>
    );
};
