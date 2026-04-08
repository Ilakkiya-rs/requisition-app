import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Breadcrumb } from '../components/Breadcrumb';
import { ImagePreview } from '../components/ImagePreview';
import { UploadCloud, File, Loader2, ArrowRight } from 'lucide-react';
import { StorageService } from '../services/storage';
import { FastApi } from '../services/api';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';
import { validateNewEventForm } from '../lib/validation';

const VENUE_OPTIONS = ['Venue 1', 'Venue 2', 'Venue 3'];

const TIME_MINUTE_OPTIONS = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

const getTimeParts = (time24) => {
    if (!time24 || typeof time24 !== 'string' || !time24.includes(':')) return { hour12: '', minute: '00', meridiem: 'AM' };
    const [h, m] = time24.split(':');
    const hour24 = Number.parseInt(h, 10);
    const minute = String(m ?? '00').padStart(2, '0');
    const meridiem = hour24 >= 12 ? 'PM' : 'AM';
    let hour12 = hour24 % 12;
    if (hour12 === 0) hour12 = 12;
    return { hour12: String(hour12), minute, meridiem };
};

const toTime24 = (hour12, minute, meridiem) => {
    const h12 = Number.parseInt(hour12, 10);
    const hh = meridiem === 'PM' ? (h12 % 12) + 12 : h12 % 12;
    const mm = String(minute ?? '00').padStart(2, '0');
    return `${String(hh).padStart(2, '0')}:${mm}`;
};

export const NewEvent = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { addToast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [isDrafting, setIsDrafting] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const fileInputRef = useRef(null);
    const getInitialFormState = () => ({
        eventName: '',
        date: '',
        startTime: '',
        endTime: '',
        eventType: '',
        venues: [],
        customVenue: '',
        autoOpen: true,
        conceptNote: '',
        brandingReqs: '',
        designFiles: [],
    });
    const [formData, setFormData] = useState(() => {
        try {
            const saved = localStorage.getItem('newEventDraft');
            if (!saved) return getInitialFormState();
            const parsed = JSON.parse(saved);
            if (!parsed || typeof parsed !== 'object') return getInitialFormState();
            return {
                eventName: typeof parsed.eventName === 'string' ? parsed.eventName.slice(0, 200) : '',
                date: typeof parsed.date === 'string' ? parsed.date : '',
                startTime: typeof parsed.startTime === 'string' ? parsed.startTime : '',
                endTime: typeof parsed.endTime === 'string' ? parsed.endTime : '',
                eventType: typeof parsed.eventType === 'string' ? parsed.eventType : '',
                venues: Array.isArray(parsed.venues) ? parsed.venues.filter(v => typeof v === 'string').slice(0, 20) : [],
                customVenue: typeof parsed.customVenue === 'string' ? parsed.customVenue.slice(0, 200) : '',
                autoOpen: parsed.autoOpen !== false,
                conceptNote: typeof parsed.conceptNote === 'string' ? parsed.conceptNote.slice(0, 5000) : '',
                brandingReqs: typeof parsed.brandingReqs === 'string' ? parsed.brandingReqs.slice(0, 5000) : '',
                designFiles: Array.isArray(parsed.designFiles) ? parsed.designFiles.filter(f => f && typeof f === 'object' && typeof f.name === 'string').slice(0, 20) : [],
            };
        } catch {
            return getInitialFormState();
        }
    });

    // Real-time field validation
    const validateField = (fieldName, value) => {
        const errors = { ...formErrors };

        switch (fieldName) {
            case 'eventName':
                if (!value?.trim()) {
                    errors.eventName = 'Event name is required';
                } else if (value.length > 100) {
                    errors.eventName = 'Event name must be 100 characters or fewer';
                } else {
                    delete errors.eventName;
                }
                break;

            case 'date':
                if (!value) {
                    errors.date = 'Event date is required';
                } else {
                    const selected = new Date(value);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    if (selected < today) {
                        errors.date = 'Event date must be in the future';
                    } else {
                        delete errors.date;
                    }
                }
                break;

            case 'startTime':
                if (!value) {
                    errors.startTime = 'Start time is required';
                } else {
                    delete errors.startTime;
                }
                break;

            case 'endTime':
                if (!value) {
                    errors.endTime = 'End time is required';
                } else if (formData.startTime) {
                    const [startHour, startMin] = formData.startTime.split(':').map(Number);
                    const [endHour, endMin] = value.split(':').map(Number);
                    const startTotalMins = startHour * 60 + startMin;
                    const endTotalMins = endHour * 60 + endMin;
                    if (endTotalMins <= startTotalMins) {
                        errors.endTime = 'End time must be after start time';
                    } else {
                        delete errors.endTime;
                    }
                } else {
                    delete errors.endTime;
                }
                break;

            case 'conceptNote':
                if (value && value.length > 500) {
                    errors.conceptNote = 'Concept must be 500 characters or fewer';
                } else {
                    delete errors.conceptNote;
                }
                break;

            default:
                break;
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Warn users about unsaved changes
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            // Check if there's unsaved data (anything in formData that's not just empty form)
            const hasChanges = formData.eventName || formData.date || formData.venues.length > 0 || 
                                formData.designFiles.length > 0 || formData.conceptNote || formData.brandingReqs;
            if (hasChanges) {
                e.preventDefault();
                e.returnValue = '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [formData]);

    // Auto-save form data to localStorage
    useEffect(() => {
        const saveTimer = setTimeout(() => {
            const serializable = {
                ...formData,
                designFiles: Array.isArray(formData.designFiles)
                    ? formData.designFiles.map(({ url, ...rest }) => rest)
                    : [],
            };
            localStorage.setItem('newEventDraft', JSON.stringify(serializable));
        }, 500); // Debounce saves by 500ms

        return () => clearTimeout(saveTimer);
    }, [formData]);

    const addCustomVenue = () => {
        const trimmed = formData.customVenue.trim();
        if (!trimmed) return;
        if (!formData.venues.includes(trimmed)) {
            setFormData(prev => ({
                ...prev,
                venues: [...prev.venues, trimmed],
                customVenue: ''
            }));
        } else {
            setFormData(prev => ({ ...prev, customVenue: '' }));
        }
    };

    const toggleVenue = (venue) => {
        if (!formData.eventType) {
            addToast('Select Internal / External before choosing venues.', 'warning');
            return;
        }
        setFormData(prev => ({
            ...prev,
            venues: prev.venues.includes(venue)
                ? prev.venues.filter(v => v !== venue)
                : [...prev.venues, venue]
        }));
    };

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files);
        
        // Reset input value to allow re-selection of same files
        e.target.value = '';
        
        if (files.length === 0) return;

        // Validate file types and sizes
        const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
        const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
        
        for (const file of files) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                addToast(`File type not allowed: ${file.name}. Allowed: PDF, PNG, JPG, GIF`, 'error');
                return;
            }
            if (file.size > MAX_FILE_SIZE) {
                addToast(`File too large: ${file.name}. Max size is 10MB`, 'error');
                return;
            }
        }

        setIsLoading(true);
        try {
            // Store only file metadata (not base64 data URLs) to save localStorage space
            const newFiles = files.map((file) => {
                const base = {
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    // preview-only object URL (not persisted to localStorage)
                };

                if (file.type?.startsWith('image/')) {
                    base.url = URL.createObjectURL(file);
                }

                return base;
            });

            setFormData(prev => ({
                ...prev,
                designFiles: [...prev.designFiles, ...newFiles]
            }));
            
            addToast(`${files.length} file(s) selected successfully`, 'success');
        } catch (error) {
            console.error(error);
            addToast('Failed to upload files', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Run full form validation
        const errors = validateNewEventForm(formData);
        setFormErrors(errors);
        
        // Stop if there are errors
        if (Object.keys(errors).length > 0) {
            const firstError = Object.values(errors)[0];
            addToast(firstError, 'warning');
            return;
        }

        setIsLoading(true);
        try {
            const eventData = {
                name: formData.eventName,
                date: formData.date,
                startTime: formData.startTime,
                endTime: formData.endTime,
                venue: formData.venues.join(', '),
                venues: formData.venues,
                conceptNote: formData.conceptNote,
                brandingReqs: formData.brandingReqs,
                designFiles: formData.designFiles.map(({ url, ...rest }) => rest),
                 autoOpen: formData.autoOpen
            };
            const createdEvent = await FastApi.createEvent(eventData);

            // Cleanup preview object URLs
            formData.designFiles.forEach((f) => {
                if (f?.url) URL.revokeObjectURL(f.url);
            });
            localStorage.removeItem('newEventDraft');
            addToast('Event created successfully! Proceed to logistics.', 'success');
            navigate('/team/erc', { state: { eventId: createdEvent.id, eventType: formData.eventType } });
        } catch (error) {
            console.error("Failed to create event:", error);
            addToast('Error creating event. Please check if the server is running.', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveDraft = async () => {
        try {
            const serializable = {
                ...formData,
                designFiles: Array.isArray(formData.designFiles)
                    ? formData.designFiles.map(({ url, ...rest }) => rest)
                    : [],
            };
            localStorage.setItem('newEventDraft', JSON.stringify(serializable));
            setIsDrafting(false);
            addToast('Draft saved successfully', 'success');
        } catch (error) {
            addToast('Failed to save draft', 'error');
        }
    };

    return (
        <div className="mx-auto w-full max-w-5xl space-y-5">
            <Breadcrumb items={[{ label: 'New Event' }]} />
            
            <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-semibold text-blue-700">
                    New Event Program
                </h1>
                <p className="text-slate-600 text-sm md:text-base">
                    Define the concept, branding, and core details for your upcoming event.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <Card>
                    <CardHeader>
                        <CardTitle>Basic Information</CardTitle>
                        <CardDescription>Event logistics and schedule</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input 
                            label="Event Name"
                            placeholder="e.g. Annual Tech Symposium"
                            value={formData.eventName}
                            error={formErrors.eventName}
                            onChange={e => {
                                setFormData({...formData, eventName: e.target.value});
                                validateField('eventName', e.target.value);
                            }}
                            maxLength={100}
                            required
                        />
                        <div className="grid gap-4 md:grid-cols-3">
                            <Input 
                                label="Date"
                                type="date"
                                value={formData.date}
                                error={formErrors.date}
                                onChange={e => {
                                    setFormData({...formData, date: e.target.value});
                                    validateField('date', e.target.value);
                                }}
                                required
                            />
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">Start Time (AM/PM)</label>
                                {(() => {
                                    const startParts = getTimeParts(formData.startTime);
                                    return (
                                        <div className="grid grid-cols-3 gap-2">
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={startParts.hour12}
                                                onChange={(e) => {
                                                    const next = toTime24(e.target.value, startParts.minute, startParts.meridiem);
                                                    setFormData({ ...formData, startTime: next });
                                                    validateField('startTime', next);
                                                }}
                                            >
                                                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                                                    <option value={String(n)} key={n}>
                                                        {n}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={startParts.minute}
                                                onChange={(e) => {
                                                    const next = toTime24(startParts.hour12 || '12', e.target.value, startParts.meridiem);
                                                    setFormData({ ...formData, startTime: next });
                                                    validateField('startTime', next);
                                                }}
                                            >
                                                {TIME_MINUTE_OPTIONS.map((m) => (
                                                    <option value={m} key={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={startParts.meridiem}
                                                onChange={(e) => {
                                                    const next = toTime24(startParts.hour12 || '12', startParts.minute, e.target.value);
                                                    setFormData({ ...formData, startTime: next });
                                                    validateField('startTime', next);
                                                }}
                                            >
                                                <option value="AM">AM</option>
                                                <option value="PM">PM</option>
                                            </select>
                                        </div>
                                    );
                                })()}
                                {formErrors.startTime && <p className="text-xs text-red-600 font-semibold">{formErrors.startTime}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">End Time (AM/PM)</label>
                                {(() => {
                                    const endParts = getTimeParts(formData.endTime);
                                    return (
                                        <div className="grid grid-cols-3 gap-2">
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={endParts.hour12}
                                                onChange={(e) => {
                                                    const next = toTime24(e.target.value, endParts.minute, endParts.meridiem);
                                                    setFormData({ ...formData, endTime: next });
                                                    validateField('endTime', next);
                                                }}
                                            >
                                                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                                                    <option value={String(n)} key={n}>
                                                        {n}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={endParts.minute}
                                                onChange={(e) => {
                                                    const next = toTime24(endParts.hour12 || '12', e.target.value, endParts.meridiem);
                                                    setFormData({ ...formData, endTime: next });
                                                    validateField('endTime', next);
                                                }}
                                            >
                                                {TIME_MINUTE_OPTIONS.map((m) => (
                                                    <option value={m} key={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30"
                                                value={endParts.meridiem}
                                                onChange={(e) => {
                                                    const next = toTime24(endParts.hour12 || '12', endParts.minute, e.target.value);
                                                    setFormData({ ...formData, endTime: next });
                                                    validateField('endTime', next);
                                                }}
                                            >
                                                <option value="AM">AM</option>
                                                <option value="PM">PM</option>
                                            </select>
                                        </div>
                                    );
                                })()}
                                {formErrors.endTime && <p className="text-xs text-red-600 font-semibold">{formErrors.endTime}</p>}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Internal / External event</label>
                            <div className="flex gap-3 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setFormData((p) => ({ ...p, eventType: 'INTERNAL' }))}
                                    className={`px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${
                                        formData.eventType === 'INTERNAL'
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    Internal
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFormData((p) => ({ ...p, eventType: 'EXTERNAL' }))}
                                    className={`px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${
                                        formData.eventType === 'EXTERNAL'
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    External
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-sm font-semibold text-slate-700 ml-1" id="venues-legend">Multiple Venue Booking</label>
                            <fieldset>
                                <legend className="sr-only">Select venues for your event</legend>
                                <div className="grid gap-3 sm:grid-cols-2 bg-white rounded-xl border border-slate-200 p-4" role="group" aria-labelledby="venues-legend">
                                    {/* Get all available venues: predefined + custom venues already added */}
                                    {(() => {
                                        const customVenues = formData.venues.filter(v => !VENUE_OPTIONS.includes(v));
                                        const allVenues = [...VENUE_OPTIONS, ...customVenues];
                                        return allVenues.map(venue => (
                                            <label key={venue} className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-lg transition-colors focus-within:ring-2 focus-within:ring-blue-500/50">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.venues.includes(venue)}
                                                    onChange={() => toggleVenue(venue)}
                                                    aria-label={`${venue}${!VENUE_OPTIONS.includes(venue) ? ' (custom)' : ''}`}
                                                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-0 cursor-pointer"
                                                />
                                                <span className="text-sm font-medium text-slate-700">{venue}</span>
                                                {!VENUE_OPTIONS.includes(venue) && (
                                                    <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded">(custom)</span>
                                                )}
                                            </label>
                                        ));
                                    })()}
                                </div>
                            </fieldset>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <Input
                                    label="Custom Venue"
                                    placeholder="Type a custom venue"
                                    value={formData.customVenue}
                                    onChange={e => setFormData({ ...formData, customVenue: e.target.value })}
                                    maxLength={200}
                                />
                                <div className="flex items-end">
                                    <Button type="button" variant="secondary" onClick={addCustomVenue} className="bg-white">
                                        Add Venue
                                    </Button>
                                </div>
                            </div>
                            {formData.venues.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {formData.venues.map(venue => (
                                        <span key={venue} className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-100">
                                            {venue}
                                            <button
                                                type="button"
                                                onClick={() => toggleVenue(venue)}
                                                className="text-blue-600 hover:text-blue-800 font-bold"
                                                aria-label={`Remove ${venue}`}
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-800">Event Opening</p>
                                <p className="text-xs text-slate-500">Auto-open at start time</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={formData.autoOpen}
                                aria-label="Auto-open event at start time"
                                onClick={() => setFormData(prev => ({ ...prev, autoOpen: !prev.autoOpen }))}
                                className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${
                                    formData.autoOpen ? 'bg-emerald-500' : 'bg-slate-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                                        formData.autoOpen ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Concept & Branding</CardTitle>
                        <CardDescription>Describe the event theme and upload assets</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Concept Note</label>
                            <textarea 
                                className="flex min-h-[120px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm"
                                placeholder="Describe the objective, target audience, and key themes..."
                                value={formData.conceptNote}
                                onChange={e => setFormData({...formData, conceptNote: e.target.value})}
                                maxLength={5000}
                                required
                            />
                        </div>

                         <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Branding Requirements</label>
                            <textarea 
                                className="flex min-h-[80px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all shadow-sm"
                                placeholder="Specific colors, tone, or design elements needed..."
                                value={formData.brandingReqs}
                                onChange={e => setFormData({...formData, brandingReqs: e.target.value})}
                                maxLength={5000}
                            />
                        </div>

                        <div className="space-y-4">
                            <label className="text-sm font-semibold text-slate-700 ml-1">Design Assets & Flyers</label>
                            <div className="border-2 border-dashed border-slate-200 bg-slate-50/50 rounded-2xl p-8 text-center hover:bg-blue-50/50 hover:border-blue-200 transition-all cursor-pointer relative group">
                                <input 
                                    ref={fileInputRef}
                                    type="file" 
                                    multiple 
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    onChange={handleFileUpload}
                                    disabled={isLoading}
                                />
                                <div className="flex flex-col items-center gap-2">
                                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                                        {isLoading ? <Loader2 className="h-5 w-5 text-blue-600 animate-spin" /> : <UploadCloud className="h-5 w-5 text-blue-600" />}
                                    </div>
                                    <p className="text-sm font-bold text-slate-800">
                                        {isLoading ? 'Uploading...' : 'Click or drop files here'}
                                    </p>
                                    <p className="text-xs text-slate-500 font-medium">Supports PDF, PNG, JPG (Max 10MB)</p>
                                </div>
                            </div>

                            {formData.designFiles.length > 0 && (
                                <div className="space-y-5">
                                    {/* Image Gallery Grid */}
                                    {formData.designFiles.some(f => f.type?.startsWith('image/')) && (
                                        <div>
                                            <p className="text-sm font-semibold text-slate-700 mb-3">Image Previews</p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {formData.designFiles
                                                    .filter(f => f.type?.startsWith('image/'))
                                                    .map((file, idx) => (
                                                        <ImagePreview 
                                                            key={idx}
                                                            file={file}
                                                            onRemove={() => {
                                                                setFormData(prev => {
                                                                    const fileToRemove = prev.designFiles[idx];
                                                                    if (fileToRemove?.url) {
                                                                        URL.revokeObjectURL(fileToRemove.url);
                                                                    }
                                                                    return {
                                                                        ...prev,
                                                                        designFiles: prev.designFiles.filter((_, i) => i !== idx),
                                                                    };
                                                                });
                                            
                                                            }}
                                                        />
                                                    ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Other Files List */}
                                    {formData.designFiles.some(f => !f.type?.startsWith('image/')) && (
                                        <div>
                                            <p className="text-sm font-semibold text-slate-700 mb-3">Other Files</p>
                                            <div className="space-y-2">
                                                {formData.designFiles
                                                    .filter(f => !f.type?.startsWith('image/'))
                                                    .map((file) => {
                                                        const actualIdx = formData.designFiles.findIndex(f => f === file);
                                                        return (
                                                        <div key={actualIdx} className="flex items-center gap-3 rounded-xl bg-white p-3 border border-slate-200 shadow-sm">
                                                            <div className="h-8 w-8 rounded bg-blue-50 flex items-center justify-center flex-shrink-0">
                                                                <File className="h-4 w-4 text-blue-600" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm text-slate-800 font-medium truncate">{file.name}</p>
                                                            </div>
                                                            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-red-500 hover:bg-red-50 h-8 w-8 p-0 flex-shrink-0" onClick={(e) => {
                                                                e.preventDefault();
                                                                setFormData(prev => ({
                                                                    ...prev,
                                                                    designFiles: prev.designFiles.filter((_, i) => i !== actualIdx)
                                                                }));
                                                            }}>×</Button>
                                                        </div>
                                                        );
                                                    })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/40 p-6">
                        <Button variant="secondary" type="button" onClick={handleSaveDraft}>Save Draft</Button>
                        <Button type="submit" size="lg" className="px-8" isLoading={isLoading}>
                             Next: Logistics (ERC) <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
};
