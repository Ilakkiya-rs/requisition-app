import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Breadcrumb } from '../components/Breadcrumb';
import { StepNavigator } from '../components/StepNavigator';
import { Check, ChevronRight, ChevronLeft, Save } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { FastApi } from '../services/api';
import { useToast } from '../store/ToastContext';
import { useAuth } from '../store/useAuth';

const STEPS = [
    { id: 1, title: 'Stage Setup', desc: 'Furniture & Signage' },
    { id: 2, title: 'AV & IT', desc: 'Audio, Visual & Power' },
    { id: 3, title: 'Food & Beverage', desc: 'Catering Details' },
    { id: 4, title: 'Manpower & Logistics', desc: 'Staff & Tracking' },
    { id: 5, title: 'Hospitality & Decor', desc: 'Guests & Ceremonial' },
];

const DEFAULT_FORM_DATA = {
    // Step 1
    eventType: '',
    registrationTables: 0, podiums: 0, extraChairs: 0,
    directionalSignage: false, backdropStandee: false,
    stageSetupDescription: '',
    // Step 2
    cordlessMics: 0, lapelMics: 0, podiumMic: false,
    projectorScreen: false, adapters: false, clicker: false,
    audioRecording: false, videoStreaming: false,
    wifiGuest: false, extensionStrips: 0,
    avDescription: '',
    // Step 3
    mealTypes: { highTea: false, lunch: false, breakfast: false, continuouslyTea: false },
    vegCount: 0, nonVegCount: 0,
    teaBreak1: '', lunchTime: '', teaBreak2: '',
    serviceStyle: 'Self-Service', vipCount: 0,
    foodCourtVenue: '',
    waterBottleCount: 0,
    cateringDescription: '',
    // Step 4
    vehicleParking: false,
    liftAssistance: false,
    housekeeping: false, security: false, technician: false, labor: false,
    returnableItems: [],
    // Staff & tracking
    totalPeopleCount: 0,
    coordinatorRequired: false,
    photographerRequired: false,
    videographerRequired: false,
    // Internal-only coffee/tea (shown based on eventType)
    coffeeNeeded: false,
    teaNeeded: false,
    // Step 5
    waterBottles250: 0, waterBottles500: 0, dispensers: 0,
    teaCoffee: [], snacks: [], fruitPlatter: false,
    kuthuvilakku: 0, essentials: false, candles: 0,
    garlands: 0, bouquets: 0, vases: 0, traditionalDecor: false,
    // Hospitality options
    shawl: false,
    memento: false,
    welcomeKit: false,
    // Submission contact details
    submissionDetails: {
        name: '',
        email: '',
        mobile: '',
        department: ''
    },
};

export const ERCForm = () => {
    const MotionDiv = motion.div;
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { addToast } = useToast();
    
    // Get eventId from location state only
    const eventId = location.state?.eventId;
    const eventTypeFromNav = location.state?.eventType || '';
    
    const [currentStep, setCurrentStep] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [isDrafting, setIsDrafting] = useState(false);
    const [showSubmitContactModal, setShowSubmitContactModal] = useState(false);
    const [submitContact, setSubmitContact] = useState(() => ({
        name: user?.name || '',
        email: user?.email || '',
        mobile: '',
        department: '',
    }));
    const [formData, setFormData] = useState(() => ({
        ...DEFAULT_FORM_DATA,
        eventType: eventTypeFromNav || '',
    }));

    // Load draft data from server on mount
    useEffect(() => {
        const loadDraft = async () => {
            if (!eventId) {
                setIsLoading(false);
                return;
            }
            
            try {
                const draft = await FastApi.getDraft(eventId);
                if (draft && draft.step_data) {
                    const loaded = typeof draft.step_data === 'string' ? JSON.parse(draft.step_data) : draft.step_data;
                    if (!loaded.eventType && eventTypeFromNav) loaded.eventType = eventTypeFromNav;
                    setFormData(loaded);
                    addToast('Draft loaded successfully', 'success');
                }
            } catch (error) {
                // No draft found, use default
                console.log('No draft found, using default form data');
            } finally {
                setIsLoading(false);
            }
        };

        loadDraft();
    }, [eventId, addToast]);

    // Lift assistance applies only to internal events; clear if type is external.
    useEffect(() => {
        if (formData.eventType !== 'INTERNAL' && formData.liftAssistance) {
            setFormData((prev) => ({ ...prev, liftAssistance: false }));
        }
    }, [formData.eventType, formData.liftAssistance]);

    // Auto-save form changes to database
    useEffect(() => {
        if (!eventId || isLoading) return;

        const saveTimeout = setTimeout(() => {
            FastApi.saveDraft(eventId, formData)
                .then(() => {
                    // Silent success - don't show toast for auto-saves
                })
                .catch((error) => {
                    console.error('Failed to auto-save draft:', error);
                    addToast('Failed to auto-save draft. Please check your connection.', 'error');
                });
        }, 1000); // Debounce saves by 1 second

        return () => clearTimeout(saveTimeout);
    }, [formData, eventId, isLoading, addToast]);

    const nextStep = () => setCurrentStep(p => Math.min(p + 1, STEPS.length));
    const prevStep = () => setCurrentStep(p => Math.max(p - 1, 1));

    const handleSubmit = () => {
        if (!eventId) {
            addToast('Event ID not found. Please start from the New Event page.', 'error');
            return;
        }
        setShowSubmitContactModal(true);
    };

    const confirmSubmitRequisition = async () => {
        if (!eventId) return;

        const name = String(submitContact.name ?? '').trim();
        const email = String(submitContact.email ?? '').trim();
        const mobile = String(submitContact.mobile ?? '').trim();
        const department = String(submitContact.department ?? '').trim();

        if (!name || !email || !mobile || !department) {
            addToast('Please fill name, email, mobile number, and department.', 'warning');
            return;
        }

        setIsLoading(true);
        try {
            await FastApi.submitRequisition({
                eventId,
                stepData: {
                    ...formData,
                    submissionDetails: {
                        name,
                        email,
                        mobile,
                        department,
                    }
                }
            });
            setShowSubmitContactModal(false);
            addToast('Logistics request submitted successfully!', 'success');
            navigate('/team');
        } catch (error) {
            console.error("Failed to submit requisition:", error);
            addToast('Error submitting logistics request. Please check the server response.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveDraft = async () => {
        try {
            if (!eventId) {
                addToast('Event ID not found', 'error');
                return;
            }
            setIsDrafting(true);
            await FastApi.saveDraft(eventId, formData);
            addToast('Draft saved successfully to database', 'success');
        } catch (error) {
            console.error('Failed to save draft:', error);
            addToast('Failed to save draft', 'error');
        } finally {
            setIsDrafting(false);
        }
    };

    const Checkbox = ({ label, checked, onChange }) => (
        <div 
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            tabIndex={0}
            onClick={() => onChange(!checked)}
            onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onChange(!checked);
                }
            }}
            className={cn(
                "flex items-center gap-3 rounded-xl border border-slate-200 bg-white/50 p-3 cursor-pointer transition-all hover:bg-white/80 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500/50",
                checked && "border-blue-500/50 bg-blue-50/50 ring-1 ring-blue-500/20"
            )}
        >
            <div className={cn(
                "h-5 w-5 rounded border border-slate-300 flex items-center justify-center transition-colors shrink-0",
                checked && "bg-blue-600 border-blue-600"
            )}>
                {checked && <Check className="h-3 w-3 text-white" />}
            </div>
            <span className="text-sm text-slate-700 font-medium select-none">{label}</span>
        </div>
    );

    const MAX_COUNTER_VALUE = 10000;

    const Counter = ({ label, value, onChange }) => {
        const [inputValue, setInputValue] = useState(String(value || 0));

        useEffect(() => {
            setInputValue(String(value || 0));
        }, [value]);

        const handleInputChange = (e) => {
            const val = e.target.value;
            setInputValue(val); // Update local state immediately for smooth typing

            const numVal = parseInt(val, 10);
            if (!isNaN(numVal)) {
                const clamped = Math.min(MAX_COUNTER_VALUE, Math.max(0, numVal));
                onChange(clamped); // Update parent with clamped value
            }
        };

        const handleBlur = () => {
            const numVal = parseInt(inputValue, 10);
            if (isNaN(numVal)) {
                setInputValue(String(value || 0)); // Reset to parent value if invalid
                return;
            }
            const clamped = Math.min(MAX_COUNTER_VALUE, Math.max(0, numVal));
            if (clamped !== numVal) {
                setInputValue(String(clamped));
                onChange(clamped);
            }
        };

        return (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white/50 p-3 shadow-sm" role="group" aria-label={label}>
                <label className="text-sm text-slate-700 font-medium" htmlFor={`counter-${label}`}>{label}</label>
                <div className="flex items-center gap-3">
                    <button 
                        type="button" 
                        aria-label={`Decrease ${label}`}
                        onClick={() => onChange(Math.max(0, (value || 0) - 1))}
                        className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >−</button>
                    <input 
                        id={`counter-${label}`}
                        type="number"
                        value={inputValue}
                        aria-valuenow={value || 0}
                        aria-valuemin="0"
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        className="w-12 text-center text-sm font-bold text-slate-900 bg-transparent border-none focus:ring-2 focus:ring-blue-500/50 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button 
                        type="button" 
                        aria-label={`Increase ${label}`}
                        onClick={() => onChange(Math.min(MAX_COUNTER_VALUE, (value || 0) + 1))}
                        className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >+</button>
                </div>
            </div>
        );
    };

    const renderStep = () => {
        switch(currentStep) {
            case 1: return (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Furniture & Signage</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Counter label="Registration Tables" value={formData.registrationTables} onChange={v => setFormData({...formData, registrationTables: v})} />
                            <Counter label="Podiums" value={formData.podiums} onChange={v => setFormData({...formData, podiums: v})} />
                            <Counter label="Extra Chairs" value={formData.extraChairs} onChange={v => setFormData({...formData, extraChairs: v})} />
                        </div>
                    </div>
                    <div className="space-y-4">
                         <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Signage</h4>
                         <div className="grid gap-4 md:grid-cols-2">
                            <Checkbox label="Directional Signage" checked={formData.directionalSignage} onChange={v => setFormData({...formData, directionalSignage: v})} />
                            <Checkbox label="Backdrop (Req. 1 Day Prior)" checked={formData.backdropStandee} onChange={v => setFormData({...formData, backdropStandee: v})} />
                         </div>

                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Stage Setup (description)</label>
                            <textarea
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all shadow-sm min-h-[110px] resize-none"
                                placeholder="Backdrop / podium notes, flow, and any narration…"
                                value={formData.stageSetupDescription}
                                onChange={(e) => setFormData({ ...formData, stageSetupDescription: e.target.value })}
                                maxLength={5000}
                            />
                        </div>
                    </div>
                </div>
            );
            case 2: return (
                <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Counter label="Cordless Mics" value={formData.cordlessMics} onChange={v => setFormData({...formData, cordlessMics: v})} />
                        <Counter label="Lapel Mics" value={formData.lapelMics} onChange={v => setFormData({...formData, lapelMics: v})} />
                        <Checkbox label="Podium Mic" checked={formData.podiumMic} onChange={v => setFormData({...formData, podiumMic: v})} />
                        <Counter label="Extension Boards" value={formData.extensionStrips} onChange={v => setFormData({...formData, extensionStrips: v})} />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Checkbox label="Projector & Screen" checked={formData.projectorScreen} onChange={v => setFormData({...formData, projectorScreen: v})} />
                        <Checkbox label="HDMI / VGA Adapters" checked={formData.adapters} onChange={v => setFormData({...formData, adapters: v})} />
                        <Checkbox label="Clicker / Presenter" checked={formData.clicker} onChange={v => setFormData({...formData, clicker: v})} />
                        <Checkbox label="Guest Wi-Fi Access" checked={formData.wifiGuest} onChange={v => setFormData({...formData, wifiGuest: v})} />
                    </div>
                     <div className="grid gap-4 md:grid-cols-2">
                        <Checkbox label="Audio Recording" checked={formData.audioRecording} onChange={v => setFormData({...formData, audioRecording: v})} />
                        <Checkbox label="Video Recording / Live Stream" checked={formData.videoStreaming} onChange={v => setFormData({...formData, videoStreaming: v})} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">AV Requirements (description)</label>
                        <textarea
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all shadow-sm min-h-[110px] resize-none"
                            placeholder="Any additional AV notes (layout, speakers, cables, power points)…"
                            value={formData.avDescription}
                            onChange={(e) => setFormData({ ...formData, avDescription: e.target.value })}
                            maxLength={5000}
                        />
                    </div>
                </div>
            );
            case 3: return (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Catering Details</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Input
                                label="Food Court Venue"
                                value={formData.foodCourtVenue}
                                onChange={(e) => setFormData({ ...formData, foodCourtVenue: e.target.value })}
                                maxLength={255}
                            />
                            <Input
                                label="Water Bottle Count"
                                type="number"
                                value={formData.waterBottleCount}
                                onChange={(e) => {
                                    const n = parseInt(e.target.value, 10);
                                    setFormData({ ...formData, waterBottleCount: Number.isNaN(n) ? 0 : Math.max(0, n) });
                                }}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Description</label>
                            <textarea
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all shadow-sm min-h-[110px] resize-none"
                                placeholder="Any catering notes (timing, service style, special instructions)…"
                                value={formData.cateringDescription}
                                onChange={(e) => setFormData({ ...formData, cateringDescription: e.target.value })}
                                maxLength={5000}
                            />
                        </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Checkbox label="High Tea" checked={formData.mealTypes.highTea} onChange={v => setFormData({...formData, mealTypes: {...formData.mealTypes, highTea: v}})} />
                        <Checkbox label="Lunch (Buffet/Packed)" checked={formData.mealTypes.lunch} onChange={v => setFormData({...formData, mealTypes: {...formData.mealTypes, lunch: v}})} />
                        <Checkbox label="Breakfast" checked={formData.mealTypes.breakfast} onChange={v => setFormData({...formData, mealTypes: {...formData.mealTypes, breakfast: v}})} />
                        <Checkbox label="Continuous Tea/Coffee" checked={formData.mealTypes.continuouslyTea} onChange={v => setFormData({...formData, mealTypes: {...formData.mealTypes, continuouslyTea: v}})} />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Counter label="Vegetarian Count" value={formData.vegCount} onChange={v => setFormData({...formData, vegCount: v})} />
                        <Counter label="Non-Veg Count" value={formData.nonVegCount} onChange={v => setFormData({...formData, nonVegCount: v})} />
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                         <Input label="Tea Break 1 Time" type="time" value={formData.teaBreak1} onChange={e => setFormData({...formData, teaBreak1: e.target.value})} />
                         <Input label="Lunch Time" type="time" value={formData.lunchTime} onChange={e => setFormData({...formData, lunchTime: e.target.value})} />
                         <Input label="Tea Break 2 Time" type="time" value={formData.teaBreak2} onChange={e => setFormData({...formData, teaBreak2: e.target.value})} />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                         <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700">Service Style</label>
                            <select 
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all"
                                value={formData.serviceStyle}
                                onChange={e => setFormData({...formData, serviceStyle: e.target.value})}
                            >
                                <option>Self-Service</option>
                                <option>VIP Plated Service</option>
                            </select>
                         </div>
                         {formData.serviceStyle === 'VIP Plated Service' && (
                             <Counter label="VIP Count" value={formData.vipCount} onChange={v => setFormData({...formData, vipCount: v})} />
                         )}
                    </div>
                </div>
            );
            case 4: return (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Parking & access</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Checkbox
                                label="Vehicle Parking"
                                checked={formData.vehicleParking}
                                onChange={(v) => setFormData({ ...formData, vehicleParking: v })}
                            />
                            {formData.eventType === 'INTERNAL' && (
                                <Checkbox
                                    label="Lift assistance"
                                    checked={formData.liftAssistance}
                                    onChange={(v) => setFormData({ ...formData, liftAssistance: v })}
                                />
                            )}
                        </div>
                    </div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Manpower Assistance</h4>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Checkbox label="Housekeeping (Dedicated)" checked={formData.housekeeping} onChange={v => setFormData({...formData, housekeeping: v})} />
                        <Checkbox label="Security / Parking" checked={formData.security} onChange={v => setFormData({...formData, security: v})} />
                        <Checkbox label="IT / AV Technician Standby" checked={formData.technician} onChange={v => setFormData({...formData, technician: v})} />
                        <Checkbox label="Loading / Unloading Help" checked={formData.labor} onChange={v => setFormData({...formData, labor: v})} />
                    </div>
                </div>
            );
             case 5: return (
                <div className="space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Hospitality Options</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Checkbox label="Shawl" checked={formData.shawl} onChange={v => setFormData({ ...formData, shawl: v })} />
                            <Checkbox label="Memento" checked={formData.memento} onChange={v => setFormData({ ...formData, memento: v })} />
                            <Checkbox label="Welcome Kit" checked={formData.welcomeKit} onChange={v => setFormData({ ...formData, welcomeKit: v })} />
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Ceremonial (Inauguration Kit)</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Counter label="Kuthuvilakku" value={formData.kuthuvilakku} onChange={v => setFormData({...formData, kuthuvilakku: v})} />
                            <Checkbox label="Oil, Wicks, Matchbox" checked={formData.essentials} onChange={v => setFormData({...formData, essentials: v})} />
                            <Counter label="Candles & Lighters" value={formData.candles} onChange={v => setFormData({...formData, candles: v})} />
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Flowers & Decor</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Counter label="Garlands" value={formData.garlands} onChange={v => setFormData({...formData, garlands: v})} />
                            <Counter label="Bouquets" value={formData.bouquets} onChange={v => setFormData({...formData, bouquets: v})} />
                            <Counter label="Table Vases" value={formData.vases} onChange={v => setFormData({...formData, vases: v})} />
                            <Checkbox label="Traditional Decor (Rangoli/Thoranam)" checked={formData.traditionalDecor} onChange={v => setFormData({...formData, traditionalDecor: v})} />
                        </div>
                    </div>
                </div>
            );
            default: return <div>Step Content</div>;
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
            <Breadcrumb items={[
                { label: 'My Requests', href: '/team/requests' },
                { label: 'Event Logistics' }
            ]} />
            
            <div className="flex gap-8 h-[calc(100vh-140px)]">
            {/* Stepper Sidebar */}
            <div className="w-64 hidden lg:block space-y-6 shrink-0">
                <div>
                   <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Event Logistics</h1>
                   <p className="text-xs font-bold text-blue-600 bg-blue-50 w-fit px-2 py-0.5 rounded border border-blue-100 uppercase mt-1">FM/SOP/001</p>
                </div>
                <div className="space-y-1 relative pr-4">
                    <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-slate-200" />
                    {STEPS.map((step) => (
                        <div 
                            key={step.id}
                            className={cn(
                                "relative flex items-center gap-3 rounded-xl p-3 transition-all cursor-pointer group",
                                currentStep === step.id ? "bg-white shadow-md border border-slate-200" : "hover:bg-slate-50"
                            )}
                            onClick={() => setCurrentStep(step.id)}
                        >
                            <div className={cn(
                                "relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ring-4 ring-background transition-all shrink-0",
                                currentStep === step.id ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30 scale-110" : 
                                currentStep > step.id ? "bg-green-100 text-green-700 border border-green-200" : "bg-slate-100 text-slate-400"
                            )}>
                                {currentStep > step.id ? <Check className="h-4 w-4" /> : step.id}
                            </div>
                            <div>
                                <p className={cn("text-sm font-bold transition-colors", currentStep === step.id ? "text-slate-900" : "text-slate-500 group-hover:text-slate-700")}>{step.title}</p>
                                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider hidden xl:block">{step.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Form Area */}
            <div className="flex-1 flex flex-col min-w-0">
                <Card className="flex-1 flex flex-col overflow-hidden bg-white/70">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/40">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>{STEPS[currentStep-1].title}</CardTitle>
                                <CardDescription>{STEPS[currentStep-1].desc}</CardDescription>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm">
                                Step <span className="text-blue-600">{currentStep}</span> of {STEPS.length}
                            </div>
                        </div>
                    </CardHeader>
                    
                    <CardContent className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                                    <p className="text-slate-600">Loading draft...</p>
                                </div>
                            </div>
                        ) : (
                            <AnimatePresence mode="wait">
                                <MotionDiv
                                    key={currentStep}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    {renderStep()}
                                </MotionDiv>
                            </AnimatePresence>
                        )}
                    </CardContent>

                    <CardFooter className="border-t border-slate-100 bg-slate-50/40 p-6 flex flex-col gap-4">
                        {/* Mobile/Tablet: New StepNavigator */}
                        <div className="md:hidden">
                            <StepNavigator
                                steps={STEPS}
                                currentStep={currentStep}
                                onStepChange={setCurrentStep}
                            />
                        </div>

                        {/* Desktop: Traditional buttons */}
                        <div className="hidden md:flex justify-between">
                            <Button variant="ghost" onClick={prevStep} disabled={currentStep === 1} className="text-slate-600">
                                <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                            </Button>
                            <div className="flex gap-3">
                                <Button variant="secondary" onClick={handleSaveDraft} className="bg-white hover:bg-slate-100">
                                    <Save className="mr-2 h-4 w-4" /> Save Draft
                                </Button>
                                {currentStep === STEPS.length ? (
                                    <Button 
                                        onClick={handleSubmit} 
                                        isLoading={isLoading}
                                        className="shadow-lg shadow-green-500/20 bg-green-600 hover:bg-green-500 text-white border-0 transition-transform active:scale-95"
                                    >
                                        Submit Request <Check className="ml-2 h-4 w-4" />
                                    </Button>
                                ) : (
                                    <Button onClick={nextStep}>
                                        Next Step <ChevronRight className="ml-2 h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Mobile: Action buttons below step navigator */}
                        <div className="md:hidden flex gap-2 w-full">
                            <Button variant="secondary" onClick={handleSaveDraft} className="bg-white hover:bg-slate-100 flex-1" size="sm">
                                <Save className="mr-2 h-4 w-4" /> Draft
                            </Button>
                            {currentStep === STEPS.length ? (
                                <Button 
                                    onClick={handleSubmit} 
                                    isLoading={isLoading}
                                    className="shadow-lg shadow-green-500/20 bg-green-600 hover:bg-green-500 text-white border-0 transition-transform active:scale-95 flex-1"
                                    size="sm"
                                >
                                    Submit
                                </Button>
                            ) : null}
                        </div>
                    </CardFooter>
                </Card>
            </div>

            {showSubmitContactModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full space-y-4 animate-in fade-in duration-200">
                        <div className="space-y-1">
                            <h3 className="text-lg font-bold text-slate-900">Submit Request Details</h3>
                            <p className="text-sm text-slate-600">
                                After approval/rejection, we will email you using the address below.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <Input
                                label="Name"
                                value={submitContact.name}
                                onChange={(e) => setSubmitContact({ ...submitContact, name: e.target.value })}
                                maxLength={200}
                            />
                            <Input
                                label="Email"
                                type="email"
                                value={submitContact.email}
                                onChange={(e) => setSubmitContact({ ...submitContact, email: e.target.value })}
                                maxLength={254}
                            />
                            <Input
                                label="Mobile Number"
                                type="tel"
                                value={submitContact.mobile}
                                onChange={(e) => setSubmitContact({ ...submitContact, mobile: e.target.value })}
                                maxLength={30}
                            />
                            <Input
                                label="Department"
                                value={submitContact.department}
                                onChange={(e) => setSubmitContact({ ...submitContact, department: e.target.value })}
                                maxLength={200}
                            />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button
                                variant="secondary"
                                className="flex-1 bg-slate-100 hover:bg-slate-200 border-0 text-slate-900"
                                onClick={() => setShowSubmitContactModal(false)}
                                disabled={isLoading}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1"
                                onClick={confirmSubmitRequisition}
                                disabled={isLoading}
                            >
                                {isLoading ? 'Submitting…' : 'Confirm Submit'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
        </div>
    );
};
