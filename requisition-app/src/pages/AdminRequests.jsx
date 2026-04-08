import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Eye, Check, X, Loader2, ChevronDown, ChevronUp, Calendar, Clock, MapPin, FileText, Palette, Download, Package, Mic, Coffee, Users, Flower, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { FastApi } from '../services/api';
import { downloadExcel } from '../lib/excelExport';

export const AdminRequests = () => {
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedRequest, setExpandedRequest] = useState(null);
    const [activeTab, setActiveTab] = useState('event');
    const [error, setError] = useState('');
    const [rejectingRequestId, setRejectingRequestId] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [isSubmittingReject, setIsSubmittingReject] = useState(false);
    const [closingEventId, setClosingEventId] = useState(null);
    const [closeFeedback, setCloseFeedback] = useState('');
    const [closeTime, setCloseTime] = useState('');
    const [isSubmittingClose, setIsSubmittingClose] = useState(false);
    const [confirmApprove, setConfirmApprove] = useState(false);
    const [selectedApproveRequestId, setSelectedApproveRequestId] = useState(null);
    const [isApprovingRequest, setIsApprovingRequest] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [selectedOpenEventId, setSelectedOpenEventId] = useState(null);
    const [isOpeningEvent, setIsOpeningEvent] = useState(false);

    const normalizeEvent = (event) => {
        if (Array.isArray(event.venues)) {
            return { ...event, venues: event.venues };
        }

        if (!event.venues) {
            return { ...event, venues: [] };
        }

        try {
            const parsed = JSON.parse(event.venues);
            return { ...event, venues: Array.isArray(parsed) ? parsed : [] };
        } catch (err) {
            return { ...event, venues: [] };
        }
    };

    useEffect(() => {
        const fetchRequests = async () => {
            try {
                const data = await FastApi.getEvents();
                setRequests(data.map(normalizeEvent));
            } catch (error) {
                console.error("Failed to fetch requests:", error);
                setError('Failed to load requests.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchRequests();
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (rejectingRequestId) {
                    setRejectingRequestId(null);
                    setRejectionReason('');
                }
                if (closingEventId) {
                    setClosingEventId(null);
                    setCloseFeedback('');
                    setCloseTime('');
                }
            }
        };
        
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [rejectingRequestId, closingEventId]);

    const toggleReview = (requestId) => {
        if (expandedRequest === requestId) {
            setExpandedRequest(null);
        } else {
            setExpandedRequest(requestId);
            setActiveTab('event'); // Reset to event tab when expanding
        }
    };

    const handleUpdateStatus = async (requestId, status, reason = null) => {
        try {
            const updated = await FastApi.updateEventStatus(requestId, status, reason);
            setRequests(requests.map(req => (req.id === requestId ? normalizeEvent(updated) : req)));
            setError('');
            if (status === 'REJECTED') {
                setRejectingRequestId(null);
                setRejectionReason('');
            }
        } catch (err) {
            console.error('Failed to update event status:', err);
            setError('Failed to update event status.');
        }
    };

    const handleConfirmApprove = async () => {
        setIsApprovingRequest(true);
        try {
            await handleUpdateStatus(selectedApproveRequestId, 'APPROVED');
            setConfirmApprove(false);
            setSelectedApproveRequestId(null);
        } finally {
            setIsApprovingRequest(false);
        }
    };

    const handleConfirmOpen = async () => {
        setIsOpeningEvent(true);
        try {
            await handleOpenEvent(selectedOpenEventId);
            setConfirmOpen(false);
            setSelectedOpenEventId(null);
        } finally {
            setIsOpeningEvent(false);
        }
    };

    const handleRejectClick = (requestId) => {
        setRejectingRequestId(requestId);
        setRejectionReason('');
    };

    const handleSubmitRejection = async () => {
        setIsSubmittingReject(true);
        await handleUpdateStatus(rejectingRequestId, 'REJECTED', rejectionReason);
        setIsSubmittingReject(false);
    };

    const handleOpenEvent = async (eventId) => {
        try {
            const updated = await FastApi.openEvent(eventId);
            setRequests(requests.map(req => (req.id === eventId ? normalizeEvent(updated) : req)));
        } catch (err) {
            console.error('Failed to open event:', err);
            setError('Failed to open event.');
        }
    };

    const handleCloseClick = (eventId) => {
        setClosingEventId(eventId);
        setCloseFeedback('');
        setCloseTime('');
    };

    const handleSubmitClose = async () => {
        if (!closingEventId) return;
        setIsSubmittingClose(true);
        try {
            const payload = {
                closeFeedback: closeFeedback.trim(),
                closedAt: closeTime ? new Date(closeTime).toISOString() : undefined
            };
            const updated = await FastApi.closeEvent(closingEventId, payload);
            setRequests(requests.map(req => (req.id === closingEventId ? normalizeEvent(updated) : req)));
            setClosingEventId(null);
            setCloseFeedback('');
            setCloseTime('');
        } catch (err) {
            console.error('Failed to close event:', err);
            setError('Failed to close event.');
        } finally {
            setIsSubmittingClose(false);
        }
    };

    const downloadSingleRequestExcel = async (request) => {
        const eventData = [
            ['Field', 'Value'],
            ['Request ID', request.id],
            ['Event Name', request.name],
            ['User', `${request.user_name} (${request.user_email})`],
            ['Status', request.status],
            ['Date', new Date(request.date).toLocaleDateString()],
            ['Start Time', request.start_time],
            ['End Time', request.end_time],
            ['Venue', request.venue],
            ['Venues', Array.isArray(request.venues) ? request.venues.join(', ') : request.venue || 'N/A'],
            ['Concept Note', request.concept_note || 'N/A'],
            ['Branding Requirements', request.branding_reqs || 'N/A'],
            ['Design Files', Array.isArray(request.design_files) ? request.design_files.map(f => typeof f === 'string' ? f : f.name).join(', ') : 'N/A'],
            ['Auto Open', request.auto_open ? 'Yes' : 'No'],
            ['Opened At', request.opened_at ? new Date(request.opened_at).toLocaleString() : 'N/A'],
            ['Closed At', request.closed_at ? new Date(request.closed_at).toLocaleString() : 'N/A'],
            ['Close Feedback', request.close_feedback || 'N/A'],
            ['Created At', new Date(request.created_at).toLocaleString()],
            ['Rejection Reason', request.rejection_reason || 'N/A']
        ];
        const sheets = [{ name: 'Event Information', rows: eventData, colWidths: [25, 50] }];
        if (request.step_data) {
            const logistics = request.step_data;
            const logisticsData = [
                ['LOGISTICS & ERC REQUEST DETAILS'],
                [''],
                ['═══ STEP 1: EVENT SETUP & FURNITURE ═══'],
                ['Furniture'],
                ['Registration Tables', logistics.registrationTables || 0],
                ['Podiums', logistics.podiums || 0],
                ['Extra Chairs', logistics.extraChairs || 0],
                ['Signage'],
                ['Directional Signage', logistics.directionalSignage ? 'Yes' : 'No'],
                ['Backdrop/Standees', logistics.backdropStandee ? 'Yes (1 Day Prior)' : 'No'],
                [''],
                ['═══ STEP 2: AV & IT REQUIREMENTS ═══'],
                ['Audio Equipment'],
                ['Cordless Mics', logistics.cordlessMics || 0],
                ['Lapel Mics', logistics.lapelMics || 0],
                ['Podium Mic', logistics.podiumMic ? 'Yes' : 'No'],
                ['Visual Equipment'],
                ['Projector & Screen', logistics.projectorScreen ? 'Yes' : 'No'],
                ['HDMI/VGA Adapters', logistics.adapters ? 'Yes' : 'No'],
                ['Clicker/Presenter', logistics.clicker ? 'Yes' : 'No'],
                ['Recording & Network'],
                ['Audio Recording', logistics.audioRecording ? 'Yes' : 'No'],
                ['Video Recording/Live Stream', logistics.videoStreaming ? 'Yes' : 'No'],
                ['Guest Wi-Fi Access', logistics.wifiGuest ? 'Yes' : 'No'],
                ['Power'],
                ['Extension Boards', logistics.extensionStrips || 0],
                [''],
                ['═══ STEP 3: FOOD & BEVERAGE ═══'],
                ['Meal Types'],
                ['High Tea', logistics.mealTypes?.highTea ? 'Yes' : 'No'],
                ['Lunch', logistics.mealTypes?.lunch ? 'Yes' : 'No'],
                ['Breakfast', logistics.mealTypes?.breakfast ? 'Yes' : 'No'],
                ['Continuous Tea/Coffee', logistics.mealTypes?.continuouslyTea ? 'Yes' : 'No'],
                ['Counts'],
                ['Vegetarian Count', logistics.vegCount || 0],
                ['Non-Veg Count', logistics.nonVegCount || 0],
                ['VIP Count', logistics.vipCount || 0],
                ['Timing'],
                ['Tea Break 1', logistics.teaBreak1 || 'N/A'],
                ['Lunch Time', logistics.lunchTime || 'N/A'],
                ['Tea Break 2', logistics.teaBreak2 || 'N/A'],
                ['Service Style', logistics.serviceStyle || 'Self-Service'],
                [''],
                ['═══ STEP 4: MANPOWER & LOGISTICS ═══'],
                ['Housekeeping (Dedicated)', logistics.housekeeping ? 'Yes' : 'No'],
                ['Security/Parking', logistics.security ? 'Yes' : 'No'],
                ['IT/AV Technician Standby', logistics.technician ? 'Yes' : 'No'],
                ['Loading/Unloading Help', logistics.labor ? 'Yes' : 'No'],
                [''],
                ['═══ STEP 5: HOSPITALITY & DECOR ═══'],
                ['Ceremonial Items'],
                ['Kuthuvilakku', logistics.kuthuvilakku || 0],
                ['Oil, Wicks, Matchbox', logistics.essentials ? 'Yes' : 'No'],
                ['Candles & Lighters', logistics.candles || 0],
                ['Flowers & Decor'],
                ['Garlands', logistics.garlands || 0],
                ['Bouquets', logistics.bouquets || 0],
                ['Table Vases', logistics.vases || 0],
                ['Traditional Decor', logistics.traditionalDecor ? 'Yes' : 'No'],
            ];
            sheets.push({ name: 'Logistics Details', rows: logisticsData, colWidths: [30, 20] });
        }
        await downloadExcel(sheets, `Request_${request.id}_${request.name.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
    };

    const downloadAllRequestsExcel = async () => {
        const summaryData = [
            ['Request ID', 'Event Name', 'User', 'Status', 'Date', 'Start Time', 'End Time', 'Venues', 'Created At', 'Has Logistics']
        ];
        requests.forEach(req => {
            summaryData.push([
                req.id,
                req.name,
                `${req.user_name || 'N/A'} (${req.user_email || 'N/A'})`,
                req.status,
                new Date(req.date).toLocaleDateString(),
                req.start_time,
                req.end_time,
                Array.isArray(req.venues) ? req.venues.join(', ') : req.venue,
                new Date(req.created_at).toLocaleString(),
                req.step_data ? 'Yes' : 'No'
            ]);
        });
        const sheets = [
            { name: 'Events Summary', rows: summaryData, colWidths: [10, 25, 30, 10, 12, 10, 10, 24, 20, 20, 12] }
        ];
        const logisticsRequests = requests.filter(r => r.step_data);
        if (logisticsRequests.length > 0) {
            const detailedData = [
                ['ID', 'Event', 'Reg Tables', 'Podiums', 'Chairs', 'Signage', 'Backdrop', 'Cordless Mics', 'Lapel Mics',
                 'Projector', 'Recording', 'Streaming', 'Wi-Fi', 'Extension Boards', 'High Tea', 'Lunch', 'Veg Count',
                 'Non-Veg', 'VIP Count', 'Housekeeping', 'Security', 'Technician', 'Kuthuvilakku', 'Garlands', 'Bouquets']
            ];
            logisticsRequests.forEach(req => {
                const log = req.step_data;
                detailedData.push([
                    req.id,
                    req.name,
                    log.registrationTables || 0,
                    log.podiums || 0,
                    log.extraChairs || 0,
                    log.directionalSignage ? 'Yes' : 'No',
                    log.backdropStandee ? 'Yes' : 'No',
                    log.cordlessMics || 0,
                    log.lapelMics || 0,
                    log.projectorScreen ? 'Yes' : 'No',
                    log.audioRecording ? 'Yes' : 'No',
                    log.videoStreaming ? 'Yes' : 'No',
                    log.wifiGuest ? 'Yes' : 'No',
                    log.extensionStrips || 0,
                    log.mealTypes?.highTea ? 'Yes' : 'No',
                    log.mealTypes?.lunch ? 'Yes' : 'No',
                    log.vegCount || 0,
                    log.nonVegCount || 0,
                    log.vipCount || 0,
                    log.housekeeping ? 'Yes' : 'No',
                    log.security ? 'Yes' : 'No',
                    log.technician ? 'Yes' : 'No',
                    log.kuthuvilakku || 0,
                    log.garlands || 0,
                    log.bouquets || 0
                ]);
            });
            sheets.push({ name: 'Logistics Details', rows: detailedData });
        }
        const timestamp = new Date().toISOString().split('T')[0];
        await downloadExcel(sheets, `All_Requests_${timestamp}.xlsx`);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
                 <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                 <div>
                    <h1 className="text-3xl font-bold text-slate-900">Event Requests</h1>
                    <p className="text-sm text-slate-500 uppercase tracking-tight font-medium">Review and manage incoming event requisitions.</p>
                 </div>
                 {requests.length > 0 && (
                     <Button
                         onClick={downloadAllRequestsExcel}
                         className="bg-green-600 hover:bg-green-700 text-white shadow-sm transition-transform active:scale-95"
                     >
                         <Download className="mr-2 h-4 w-4" />
                         Download All as Excel
                     </Button>
                 )}
             </div>

             {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600 border border-red-100/50 text-center">
                    {error}
                </div>
            )}

             <div className="space-y-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-20 text-slate-400">
                        <Loader2 className="h-8 w-8 animate-spin mb-4" />
                        <p className="font-medium">Loading requests...</p>
                    </div>
                ) : requests.length === 0 ? (
                    <div className="text-center p-20 bg-white/50 rounded-2xl border border-dashed border-slate-200 text-slate-500">
                        No requests found.
                    </div>
                ) : requests.map(req => (
                    <Card key={req.id} className="hover:border-blue-500/30 transition-colors group overflow-hidden">
                        <div className="p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div className="space-y-1">
                                <h3 className="font-semibold text-lg text-slate-900 group-hover:text-blue-600 transition-colors">{req.name}</h3>
                                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                                    <span className="text-blue-600 font-semibold">{req.user_name || `User #${req.user_id}`}</span>
                                    <span className="text-slate-300">•</span>
                                    <span>{new Date(req.date).toLocaleDateString()}</span>
                                    <span className="text-slate-300">•</span>
                                    <span>{Array.isArray(req.venues) && req.venues.length > 0 ? req.venues.join(', ') : req.venue}</span>
                                    {req.step_data && (
                                        <>
                                            <span className="text-slate-300">•</span>
                                            <span className="flex items-center gap-1 text-green-600 font-semibold">
                                                <Package className="h-3 w-3" />
                                                Logistics Filed
                                            </span>
                                        </>
                                    )}
                                    {req.is_open && (
                                        <>
                                            <span className="text-slate-300">•</span>
                                            <span className="text-emerald-600 font-semibold">Event Open</span>
                                        </>
                                    )}
                                    {req.closed_at && (
                                        <>
                                            <span className="text-slate-300">•</span>
                                            <span className="text-slate-500 font-semibold">Closed</span>
                                        </>
                                    )}
                                </div>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-3">
                                 <div className={cn(
                                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                                    req.status === 'PENDING' && "bg-amber-50 text-amber-700 border-amber-200",
                                    req.status === 'APPROVED' && "bg-emerald-50 text-emerald-700 border-emerald-200",
                                    req.status === 'REJECTED' && "bg-red-50 text-red-700 border-red-200"
                                )}>
                                    {req.status}
                                </div>
                                <div className="hidden h-8 w-px bg-slate-200 md:block" />
                                <div className="flex flex-wrap gap-2">
                                    <Button 
                                        size="sm" 
                                        variant="secondary" 
                                        onClick={() => downloadSingleRequestExcel(req)}
                                        className="bg-green-600 hover:bg-green-700 text-white border-0 shadow-sm"
                                        title="Download as Excel"
                                    >
                                        <Download className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                        size="sm" 
                                        variant="secondary" 
                                        onClick={() => toggleReview(req.id)}
                                        className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                    >
                                        {expandedRequest === req.id ? (
                                            <>
                                                <ChevronUp className="mr-2 h-4 w-4" /> Hide
                                            </>
                                        ) : (
                                            <>
                                                <Eye className="mr-2 h-4 w-4" /> Review
                                            </>
                                        )}
                                    </Button>
                                    {req.status === 'PENDING' && (
                                        <>
                                            <Button 
                                                size="sm" 
                                                onClick={() => {
                                                    setSelectedApproveRequestId(req.id);
                                                    setConfirmApprove(true);
                                                }}
                                                className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm border-0 transition-transform active:scale-95"
                                            >
                                                <Check className="h-4 w-4" />
                                            </Button>
                                            <Button 
                                                size="sm" 
                                                onClick={() => handleRejectClick(req.id)}
                                                variant="destructive" 
                                                className="h-9 w-9 p-0 shadow-sm transition-transform active:scale-95"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </>
                                    )}
                                    {req.status === 'APPROVED' && !req.is_open && !req.closed_at && (
                                        <Button
                                            size="sm"
                                            onClick={() => {
                                                setSelectedOpenEventId(req.id);
                                                setConfirmOpen(true);
                                            }}
                                            className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm border-0 transition-transform active:scale-95"
                                        >
                                            Open Event
                                        </Button>
                                    )}
                                    {req.status === 'APPROVED' && req.is_open && !req.closed_at && (
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => handleCloseClick(req.id)}
                                            className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                        >
                                            Close Event
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {expandedRequest === req.id && (
                            <div className="border-t border-slate-100 bg-slate-50/50 animate-in slide-in-from-top-2">
                                {/* Tabs */}
                                <div className="flex border-b border-slate-200 bg-white/50 px-6">
                                    <button
                                        onClick={() => setActiveTab('event')}
                                        className={cn(
                                            "px-4 py-3 text-sm font-semibold transition-all relative",
                                            activeTab === 'event'
                                                ? "text-blue-600 border-b-2 border-blue-600"
                                                : "text-slate-500 hover:text-slate-700"
                                        )}
                                    >
                                        <div className="flex items-center gap-2">
                                            <FileText className="h-4 w-4" />
                                            Event Details
                                        </div>
                                    </button>
                                    {req.step_data && (
                                        <button
                                            onClick={() => setActiveTab('logistics')}
                                            className={cn(
                                                "px-4 py-3 text-sm font-semibold transition-all relative",
                                                activeTab === 'logistics'
                                                    ? "text-blue-600 border-b-2 border-blue-600"
                                                    : "text-slate-500 hover:text-slate-700"
                                            )}
                                        >
                                            <div className="flex items-center gap-2">
                                                <Package className="h-4 w-4" />
                                                Logistics & ERC
                                            </div>
                                        </button>
                                    )}
                                </div>

                                {/* Tab Content */}
                                <div className="p-6">
                                    {activeTab === 'event' ? (
                                        // Event Information Tab
                                        <div className="grid gap-6 md:grid-cols-2">
                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                                <Calendar className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Event Date</p>
                                                <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                    {new Date(req.date).toLocaleDateString('en-US', { 
                                                        weekday: 'long', 
                                                        year: 'numeric', 
                                                        month: 'long', 
                                                        day: 'numeric' 
                                                    })}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                                                <Clock className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Time</p>
                                                <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                    {req.start_time} - {req.end_time}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                                                <MapPin className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Venue</p>
                                                <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                    {Array.isArray(req.venues) && req.venues.length > 0 ? req.venues.join(', ') : req.venue}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                                <Clock className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening / Closing</p>
                                                <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                    {req.is_open ? 'Open' : req.closed_at ? 'Closed' : 'Not Opened'}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    Opened: {req.opened_at ? new Date(req.opened_at).toLocaleString() : 'N/A'}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Closed: {req.closed_at ? new Date(req.closed_at).toLocaleString() : 'N/A'}
                                                </p>
                                                {req.close_feedback && (
                                                    <p className="text-xs text-slate-600 mt-1">Feedback: {req.close_feedback}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                                                <FileText className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Concept Note</p>
                                                <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                                                    {req.concept_note || 'No concept note provided'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                                                <Palette className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Branding Requirements</p>
                                                <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                                                    {req.branding_reqs || 'None specified'}
                                                </p>
                                            </div>
                                        </div>

                                        {req.design_files && Array.isArray(req.design_files) && req.design_files.length > 0 && (
                                            <div className="flex items-start gap-3">
                                                <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                                                    <FileText className="h-4 w-4" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Design Files</p>
                                                    <div className="flex flex-wrap gap-2 mt-1">
                                                        {req.design_files.map((file, idx) => (
                                                            <span key={idx} className="text-xs bg-white border border-slate-200 px-2 py-1 rounded text-slate-600">
                                                                {typeof file === 'string' ? file : file.name || 'File'}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {req.status === 'REJECTED' && req.rejection_reason && (
                                            <div className="flex items-start gap-3">
                                                <div className="h-9 w-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                                                    <X className="h-4 w-4" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rejection Reason</p>
                                                    <p className="text-sm text-red-700 mt-0.5 leading-relaxed font-medium">
                                                        {req.rejection_reason}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                    ) : (
                                        // Logistics & ERC Tab
                                        <div className="space-y-6">
                                            {req.step_data && (() => {
                                                const log = req.step_data;
                                                return (
                                                    <>
                                                        {/* Step 1: Event Setup */}
                                                        <div className="space-y-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-8 w-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                                                                    <Package className="h-4 w-4" />
                                                                </div>
                                                                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 1: Event Setup & Furniture</h4>
                                                            </div>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                {log.registrationTables > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Registration Tables</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.registrationTables}</p>
                                                                    </div>
                                                                )}
                                                                {log.podiums > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Podiums</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.podiums}</p>
                                                                    </div>
                                                                )}
                                                                {log.extraChairs > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Extra Chairs</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.extraChairs}</p>
                                                                    </div>
                                                                )}
                                                                {log.directionalSignage && (
                                                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                                                        <p className="text-xs text-green-700 font-semibold">✓ Directional Signage</p>
                                                                    </div>
                                                                )}
                                                                {log.backdropStandee && (
                                                                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                                                        <p className="text-xs text-green-700 font-semibold">✓ Backdrop/Standees</p>
                                                                        <p className="text-[10px] text-green-600">1 Day Prior</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Step 2: AV & IT */}
                                                        <div className="space-y-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-8 w-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                                                                    <Mic className="h-4 w-4" />
                                                                </div>
                                                                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 2: AV & IT Requirements</h4>
                                                            </div>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                {log.cordlessMics > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Cordless Mics</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.cordlessMics}</p>
                                                                    </div>
                                                                )}
                                                                {log.lapelMics > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Lapel Mics</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.lapelMics}</p>
                                                                    </div>
                                                                )}
                                                                {log.extensionStrips > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Extension Boards</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.extensionStrips}</p>
                                                                    </div>
                                                                )}
                                                                {log.podiumMic && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Podium Mic</p></div>}
                                                                {log.projectorScreen && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Projector & Screen</p></div>}
                                                                {log.adapters && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ HDMI/VGA Adapters</p></div>}
                                                                {log.clicker && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Clicker/Presenter</p></div>}
                                                                {log.audioRecording && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Audio Recording</p></div>}
                                                                {log.videoStreaming && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Video/Live Stream</p></div>}
                                                                {log.wifiGuest && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Guest Wi-Fi</p></div>}
                                                            </div>
                                                        </div>

                                                        {/* Step 3: Food & Beverage */}
                                                        <div className="space-y-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                                                                    <Coffee className="h-4 w-4" />
                                                                </div>
                                                                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 3: Food & Beverage</h4>
                                                            </div>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                {log.mealTypes?.highTea && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ High Tea</p></div>}
                                                                {log.mealTypes?.lunch && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Lunch</p></div>}
                                                                {log.mealTypes?.breakfast && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Breakfast</p></div>}
                                                                {log.mealTypes?.continuouslyTea && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Continuous Tea</p></div>}
                                                                {log.vegCount > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Vegetarian</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.vegCount}</p>
                                                                    </div>
                                                                )}
                                                                {log.nonVegCount > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Non-Veg</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.nonVegCount}</p>
                                                                    </div>
                                                                )}
                                                                {log.vipCount > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">VIP Count</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.vipCount}</p>
                                                                    </div>
                                                                )}
                                                                {log.serviceStyle && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Service Style</p>
                                                                        <p className="text-xs font-semibold text-slate-900">{log.serviceStyle}</p>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            {(log.teaBreak1 || log.lunchTime || log.teaBreak2) && (
                                                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 grid grid-cols-3 gap-4">
                                                                    {log.teaBreak1 && <div><p className="text-xs text-blue-600 font-semibold">Tea Break 1</p><p className="text-sm text-blue-900">{log.teaBreak1}</p></div>}
                                                                    {log.lunchTime && <div><p className="text-xs text-blue-600 font-semibold">Lunch Time</p><p className="text-sm text-blue-900">{log.lunchTime}</p></div>}
                                                                    {log.teaBreak2 && <div><p className="text-xs text-blue-600 font-semibold">Tea Break 2</p><p className="text-sm text-blue-900">{log.teaBreak2}</p></div>}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Step 4: Manpower */}
                                                        <div className="space-y-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                                                                    <Users className="h-4 w-4" />
                                                                </div>
                                                                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 4: Manpower & Logistics</h4>
                                                            </div>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                {log.vehicleParking && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Vehicle Parking</p></div>}
                                                                {log.liftAssistance && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Lift assistance</p></div>}
                                                                {log.housekeeping && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Housekeeping</p></div>}
                                                                {log.security && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Security/Parking</p></div>}
                                                                {log.technician && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ IT/AV Technician</p></div>}
                                                                {log.labor && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Loading/Unloading</p></div>}
                                                            </div>
                                                        </div>

                                                        {/* Step 5: Hospitality & Decor */}
                                                        <div className="space-y-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-8 w-8 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center">
                                                                    <Flower className="h-4 w-4" />
                                                                </div>
                                                                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 5: Hospitality & Decor</h4>
                                                            </div>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                {log.kuthuvilakku > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Kuthuvilakku</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.kuthuvilakku}</p>
                                                                    </div>
                                                                )}
                                                                {log.candles > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Candles & Lighters</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.candles}</p>
                                                                    </div>
                                                                )}
                                                                {log.garlands > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Garlands</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.garlands}</p>
                                                                    </div>
                                                                )}
                                                                {log.bouquets > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Bouquets</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.bouquets}</p>
                                                                    </div>
                                                                )}
                                                                {log.vases > 0 && (
                                                                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                        <p className="text-xs text-slate-500">Table Vases</p>
                                                                        <p className="text-lg font-bold text-slate-900">{log.vases}</p>
                                                                    </div>
                                                                )}
                                                                {log.essentials && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Oil, Wicks, Matchbox</p></div>}
                                                                {log.traditionalDecor && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Traditional Decor</p></div>}
                                                            </div>
                                                        </div>
                                                    </>
                                                );
                                            })()}
                                        </div>
                                    )}
                                    
                                    {/* Footer - shown for both tabs */}
                                    <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                                        <span>Created: {new Date(req.created_at).toLocaleString()}</span>
                                        <span>Request ID: #{req.id}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Card>
                ))}
             </div>

             {/* Rejection Reason Modal */}
             {rejectingRequestId && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 animate-in scale-in-95 duration-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Reject Request</h3>
                        <p className="text-sm text-slate-600 mb-4">
                            Provide a reason for rejection. This will be visible to the team so they can address your concerns.
                        </p>
                        
                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Enter feedback or reason for rejection (optional)"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none text-sm resize-none h-24 mb-4"
                        />
                        
                        <div className="flex gap-3">
                            <Button
                                variant="secondary"
                                className="flex-1 bg-slate-100 hover:bg-slate-200 border-0 text-slate-900"
                                onClick={() => {
                                    setRejectingRequestId(null);
                                    setRejectionReason('');
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                className="flex-1"
                                disabled={isSubmittingReject}
                                onClick={handleSubmitRejection}
                            >
                                {isSubmittingReject ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Rejecting...
                                    </>
                                ) : (
                                    <>
                                        <X className="h-4 w-4 mr-2" />
                                        Reject
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {closingEventId && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 animate-in scale-in-95 duration-200">
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Close Event</h3>
                        <p className="text-sm text-slate-600 mb-4">
                            Provide closing time and feedback for this event.
                        </p>
                        <div className="space-y-3">
                            <Input
                                label="Closing Time"
                                type="datetime-local"
                                value={closeTime}
                                onChange={(e) => setCloseTime(e.target.value)}
                            />
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 ml-1">Closing Feedback</label>
                                <textarea
                                    value={closeFeedback}
                                    onChange={(e) => setCloseFeedback(e.target.value)}
                                    placeholder="Key feedback or closing notes"
                                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none text-sm resize-none h-24"
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5">
                            <Button
                                variant="secondary"
                                className="flex-1 bg-slate-100 hover:bg-slate-200 border-0 text-slate-900"
                                onClick={() => {
                                    setClosingEventId(null);
                                    setCloseFeedback('');
                                    setCloseTime('');
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1"
                                disabled={isSubmittingClose}
                                onClick={handleSubmitClose}
                            >
                                {isSubmittingClose ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Closing...
                                    </>
                                ) : (
                                    'Close Event'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog
                isOpen={confirmApprove}
                title="Approve Request?"
                message="This event will be marked as approved and the user will be notified."
                actionLabel="Approve"
                onConfirm={handleConfirmApprove}
                onCancel={() => {
                    setConfirmApprove(false);
                    setSelectedApproveRequestId(null);
                }}
                icon={CheckCircle}
                isLoading={isApprovingRequest}
                actionVariant="default"
            />

            <ConfirmDialog
                isOpen={confirmOpen}
                title="Open Event?"
                message="This event will be marked as open. Attendees will receive notifications."
                actionLabel="Open Event"
                onConfirm={handleConfirmOpen}
                onCancel={() => {
                    setConfirmOpen(false);
                    setSelectedOpenEventId(null);
                }}
                icon={CheckCircle}
                isLoading={isOpeningEvent}
                actionVariant="default"
            />
        </div>
    );
};
