import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui/Button';
import { cn } from '../lib/utils';

/**
 * Mobile-friendly step navigation for multi-step forms
 * Shows progress on mobile and tablet, full stepper on desktop
 */
export const StepNavigator = ({
    steps,
    currentStep,
    onStepChange,
    canGoNext = true,
    canGoPrev = true,
}) => {
    return (
        <div className="space-y-4">
            {/* Mobile: Step indicator with dropdown selector */}
            <div className="md:hidden">
                <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-50 to-blue-50/50 border border-blue-200 p-4">
                    <div className="flex-1">
                        <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">
                            Step {currentStep} of {steps.length}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                            {steps[currentStep - 1]?.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                            {steps[currentStep - 1]?.desc}
                        </p>
                    </div>
                </div>

                {/* Mobile: Progress bar */}
                <div className="mt-3 w-full bg-slate-200 rounded-full h-2">
                    <div
                        className="bg-gradient-to-r from-blue-600 to-blue-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(currentStep / steps.length) * 100}%` }}
                    />
                </div>

                {/* Mobile: Step dots clickable */}
                <div className="mt-4 flex gap-2 justify-center flex-wrap">
                    {steps.map((step, idx) => (
                        <button
                            key={step.id}
                            onClick={() => onStepChange(idx + 1)}
                            type="button"
                            className={cn(
                                'h-3 w-3 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50',
                                currentStep === idx + 1
                                    ? 'bg-blue-600 ring-2 ring-blue-300 scale-125'
                                    : 'bg-slate-300 hover:bg-slate-400'
                            )}
                            aria-label={`Go to step ${idx + 1}: ${step.title}`}
                            aria-current={currentStep === idx + 1 ? 'step' : undefined}
                        />
                    ))}
                </div>
            </div>

            {/* Desktop: Full stepper - hidden on mobile */}
            <div className="hidden md:flex gap-4 items-center mb-6">
                {steps.map((step, idx) => (
                    <div key={step.id} className="flex items-center">
                        <button
                            onClick={() => onStepChange(idx + 1)}
                            type="button"
                            className={cn(
                                'relative z-10 w-12 h-12 rounded-full font-bold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50',
                                currentStep === idx + 1
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                                    : currentStep > idx + 1
                                      ? 'bg-green-600 text-white'
                                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            )}
                            aria-label={`Go to step ${idx + 1}: ${step.title}`}
                            aria-current={currentStep === idx + 1 ? 'step' : undefined}
                        >
                            {currentStep > idx + 1 ? '✓' : idx + 1}
                        </button>

                        {/* Connecting line */}
                        {idx < steps.length - 1 && (
                            <div
                                className={cn(
                                    'flex-1 h-1 mx-2 transition-colors',
                                    currentStep > idx + 1 ? 'bg-green-600' : 'bg-slate-200'
                                )}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* Navigation buttons */}
            <div className="flex gap-3 justify-between pt-4 border-t border-slate-200">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onStepChange(currentStep - 1)}
                    disabled={currentStep === 1 || !canGoPrev}
                    className="flex items-center gap-2"
                >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                </Button>

                <div className="text-xs text-slate-500 font-medium flex items-center">
                    Step {currentStep} of {steps.length}
                </div>

                <Button
                    type="button"
                    variant="default"
                    onClick={() => onStepChange(currentStep + 1)}
                    disabled={currentStep === steps.length || !canGoNext}
                    className="flex items-center gap-2"
                >
                    Next
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
};
