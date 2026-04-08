import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export const Button = ({ className, variant = 'primary', size = 'md', isLoading, children, ...props }) => {
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white border border-blue-700/10',
    secondary: 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent',
    destructive: 'bg-red-600 hover:bg-red-700 text-white border border-red-700/10',
    outline: 'bg-white hover:bg-slate-50 border border-slate-300 text-slate-800',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 py-2 text-sm',
    lg: 'h-12 px-6 text-base',
    icon: 'h-10 w-10 p-0',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/25 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:translate-y-px',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
};
