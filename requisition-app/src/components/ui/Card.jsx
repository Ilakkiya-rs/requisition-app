import { cn } from '../../lib/utils';
import React from 'react'; // Added React import for React.forwardRef

export const Card = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "overflow-hidden rounded-xl border border-slate-200 bg-white/70 shadow-sm backdrop-blur-md", 
      className
    )}
    {...props}
  >
    {children}
  </div>
));

export const CardHeader = ({ className, children, ...props }) => (
  <div className={cn("flex flex-col space-y-1.5 p-6 pb-2", className)} {...props}>
    {children}
  </div>
);

export const CardTitle = ({ className, children, ...props }) => (
  <h3 className={cn("font-bold leading-none tracking-tight text-slate-900 text-lg", className)} {...props}>
    {children}
  </h3>
);

export const CardDescription = ({ className, children, ...props }) => (
  <p className={cn("text-sm text-slate-500 font-medium", className)} {...props}>
    {children}
  </p>
);

export const CardContent = ({ className, children, ...props }) => (
  <div className={cn("p-6 pt-0", className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ className, children, ...props }) => (
    <div className={cn("flex items-center p-6 pt-0 mt-4", className)} {...props}>
        {children}
    </div>
);
