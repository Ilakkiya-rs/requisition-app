import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export const Breadcrumb = ({ items }) => {
    const location = useLocation();
    
    if (!items || items.length === 0) {
        return null;
    }

    return (
        <nav className="flex items-center gap-2 text-xs md:text-sm mb-4 text-slate-500">
            <Link 
                to="/team" 
                className="flex items-center gap-1 hover:text-blue-700 transition-colors"
            >
                <Home className="h-4 w-4" />
                <span>Home</span>
            </Link>
            
            {items.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-slate-300" />
                    {item.href ? (
                        <Link
                            to={item.href}
                            className="hover:text-blue-700 transition-colors"
                        >
                            {item.label}
                        </Link>
                    ) : (
                        <span className="text-slate-900 font-medium">{item.label}</span>
                    )}
                </div>
            ))}
        </nav>
    );
};
