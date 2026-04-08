import { cn } from '../../lib/utils';
import { forwardRef } from 'react';

export const Input = forwardRef(({ className, error, label, id, required, ...props }, ref) => {
  const inputId = id || `input-${Math.random().toString(36).slice(2)}`;
  
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="text-sm font-semibold text-slate-700 ml-1" htmlFor={inputId}>
          {label}
          {required && <span className="text-red-600 ml-1" aria-label="required">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          "flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm",
          error && "border-red-500/50 focus:ring-red-500/20",
          className
        )}
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-error` : undefined}
        required={required}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-500 font-medium ml-1" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
Input.displayName = "Input";

