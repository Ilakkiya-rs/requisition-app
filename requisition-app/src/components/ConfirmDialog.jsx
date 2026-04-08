import { AlertCircle, CheckCircle, Trash2, LogOut } from 'lucide-react';
import { Button } from './ui/Button';

export const ConfirmDialog = ({
    isOpen,
    title,
    message,
    actionLabel = 'Confirm',
    actionVariant = 'destructive',
    cancelLabel = 'Cancel',
    onConfirm,
    onCancel,
    icon: Icon = AlertCircle,
    isLoading = false,
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Overlay */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onCancel}
                aria-hidden="true"
            />

            {/* Modal */}
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                aria-describedby="confirm-message"
                className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-300"
            >
                <div className="space-y-6 p-6">
                    {/* Icon and Header */}
                    <div className="flex items-start gap-4">
                        <div className="rounded-xl bg-red-100 p-3">
                            <Icon className="h-6 w-6 text-red-600" />
                        </div>
                        <div className="flex-1">
                            <h2
                                id="confirm-title"
                                className="text-lg font-bold text-slate-900"
                            >
                                {title}
                            </h2>
                            <p
                                id="confirm-message"
                                className="mt-1 text-sm text-slate-600"
                            >
                                {message}
                            </p>
                        </div>
                    </div>

                    {/* Warning Notice */}
                    <div className="rounded-lg bg-red-50 px-3 py-2 border border-red-200">
                        <p className="text-xs font-semibold text-red-700">
                            ⚠️ This action cannot be undone.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <Button
                            variant="ghost"
                            onClick={onCancel}
                            disabled={isLoading}
                            className="flex-1 text-slate-700"
                        >
                            {cancelLabel}
                        </Button>
                        <Button
                            variant={actionVariant}
                            onClick={onConfirm}
                            disabled={isLoading}
                            className="flex-1"
                        >
                            {isLoading ? (
                                <>
                                    <span className="animate-spin inline-block mr-2">⟳</span>
                                    {actionLabel}
                                </>
                            ) : (
                                actionLabel
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};
