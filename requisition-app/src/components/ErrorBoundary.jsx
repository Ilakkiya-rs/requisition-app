import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './ui/Button';

export class ErrorBoundary extends Error {
    constructor(message) {
        super(message);
        this.name = 'ErrorBoundary';
    }
}

export const ErrorFallback = ({ error, reset }) => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-red-100 p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center space-y-6">
                <div className="flex justify-center">
                    <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                        <AlertTriangle className="h-8 w-8 text-red-600" />
                    </div>
                </div>
                
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-900">Something went wrong</h2>
                    <p className="text-slate-600 text-sm">
                        {error?.message || 'An unexpected error occurred. Please try again.'}
                    </p>
                </div>

                <div className="bg-red-50 rounded-lg p-4 text-left max-h-32 overflow-auto">
                    <p className="text-xs text-red-700 font-mono break-words">
                        {error?.stack || 'No error details available'}
                    </p>
                </div>

                <div className="space-y-3">
                    <Button 
                        className="w-full" 
                        onClick={reset}
                    >
                        Try Again
                    </Button>
                    <Button 
                        variant="secondary"
                        className="w-full"
                        onClick={() => window.location.href = '/team'}
                    >
                        Go to Dashboard
                    </Button>
                </div>

                <p className="text-xs text-slate-500">
                    If the problem persists, please refresh the page or contact support.
                </p>
            </div>
        </div>
    );
};

export const useErrorHandler = () => {
    const [error, setError] = useState(null);

    useEffect(() => {
        const handleError = (event) => {
            console.error('Uncaught error:', event.error);
            setError(event.error);
        };

        const handleUnhandledRejection = (event) => {
            console.error('Unhandled rejection:', event.reason);
            setError(new Error(event.reason?.message || 'Unhandled promise rejection'));
        };

        window.addEventListener('error', handleError);
        window.addEventListener('unhandledrejection', handleUnhandledRejection);

        return () => {
            window.removeEventListener('error', handleError);
            window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        };
    }, []);

    return { error, setError, reset: () => setError(null) };
};
