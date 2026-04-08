import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Breadcrumb } from '../components/Breadcrumb';
import { TableSkeleton } from '../components/Skeleton';
import { FastApi } from '../services/api';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';
import { Calendar, Clock, MapPin, Package, Download, Eye, ChevronUp, ChevronDown, FileText, Palette, Mic, Coffee, Users, Flower, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { downloadExcel } from '../lib/excelExport';

export const MyRequests = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [activeTab, setActiveTab] = useState('event');
    
    useEffect(() => {
        const fetchRequests = async () => {
            if (!user?.id) {
                setIsLoading(false);
                return;
            }
            try {
                const data = await FastApi.getEvents();
                setRequests(data);
            } catch (err) {
                console.error('Failed to fetch requests:', err);
                addToast('Failed to load your requests', 'error');
            } finally {
                setIsLoading(false);
            }
        };

        fetchRequests();
    }, [user?.id, user, addToast]);

    const downloadAsExcel = async (request) => {
        const eventData = [
            ['Field', 'Value'],
            ['Event Name', request.name],
            ['Date', new Date(request.date).toLocaleDateString()],
            ['Start Time', request.start_time],
            ['End Time', request.end_time],
            ['Venues', Array.isArray(request.venues) ? request.venues.join(', ') : request.venue],
            ['Concept Note', request.concept_note || 'N/A'],
            ['Branding Requirements', request.branding_reqs || 'N/A'],
            ['Status', request.status],
        ];
        const sheets = [{ name: 'Event Details', rows: eventData, colWidths: [25, 50] }];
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
        addToast('Downloaded as Excel', 'success');
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <Breadcrumb items={[{ label: 'My Requests' }]} />
            
            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    My Requests
                </h1>
                <p className="text-slate-500 mt-2 font-medium">Track all your event requisitions and their approval status.</p>
            </div>

            {isLoading ? (
                <TableSkeleton rows={5} />
            ) : requests.length === 0 ? (
                <Card>
                    <CardContent className="p-12 text-center">
                        <Package className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                        <p className="text-slate-500 font-medium">No requests yet</p>
                        <p className="text-sm text-slate-400 mt-1">Create your first event program to get started.</p>
                        <Button className="mt-4" onClick={() => window.location.href = '/team/new-event'}>
                            Create New Event
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {requests.map(request => (
                        <Card key={request.id} className="hover:border-blue-300/50 transition-all">
                            <div className="p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                <div className="space-y-2">
                                    <h3 className="font-semibold text-lg text-slate-900">{request.name}</h3>
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                                        <span>{new Date(request.date).toLocaleDateString()}</span>
                                        <span className="text-slate-300">•</span>
                                        <span>{request.start_time}</span>
                                        <span className="text-slate-300">•</span>
                                        <span>{Array.isArray(request.venues) && request.venues.length > 0 ? request.venues.join(', ') : request.venue}</span>
                                        {request.step_data && (
                                            <>
                                                <span className="text-slate-300">•</span>
                                                <span className="flex items-center gap-1 text-green-600 font-semibold">
                                                    <Package className="h-3 w-3" />
                                                    Logistics Filed
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    <div className={cn(
                                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                                        request.status === 'PENDING' && "bg-amber-50 text-amber-700 border-amber-200",
                                        request.status === 'APPROVED' && "bg-emerald-50 text-emerald-700 border-emerald-200",
                                        request.status === 'REJECTED' && "bg-red-50 text-red-700 border-red-200"
                                    )}>
                                        {request.status}
                                    </div>
                                    <Button 
                                        size="sm" 
                                        variant="secondary" 
                                        onClick={() => downloadAsExcel(request)}
                                        className="bg-green-600 hover:bg-green-700 text-white border-0 shadow-sm"
                                    >
                                        <Download className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                        size="sm" 
                                        variant="secondary" 
                                        onClick={() => {
                                            if (expandedId === request.id) {
                                                setExpandedId(null);
                                            } else {
                                                setExpandedId(request.id);
                                                setActiveTab('event');
                                            }
                                        }}
                                        className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                    >
                                        {expandedId === request.id ? (
                                            <>
                                                <ChevronUp className="mr-2 h-4 w-4" /> Hide
                                            </>
                                        ) : (
                                            <>
                                                <Eye className="mr-2 h-4 w-4" /> View
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>

                            {expandedId === request.id && (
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
                                        {request.step_data && (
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
                                            <div className="space-y-6">
                                                {/* Basic Event Information */}
                                                <div className="grid gap-4 md:grid-cols-2">
                                                    <div className="flex items-start gap-3">
                                                        <div className="h-9 w-9 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                                            <Calendar className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Event Date</p>
                                                            <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                                {new Date(request.date).toLocaleDateString('en-US', { 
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
                                                                {request.start_time} - {request.end_time}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start gap-3">
                                                        <div className="h-9 w-9 rounded-lg bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                                                            <MapPin className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Primary Venue</p>
                                                            <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                                {request.venue || 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {request.food_court_venue && (
                                                    null
                                                    )}

                                                    {Array.isArray(request.venues) && request.venues.length > 0 && (
                                                        <div className="col-span-2 flex items-start gap-3">
                                                            <div className="h-9 w-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                                                                <MapPin className="h-4 w-4" />
                                                            </div>
                                                            <div className="flex-1">
                                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">All Venues</p>
                                                                <div className="flex flex-wrap gap-2 mt-1">
                                                                    {request.venues.map((v, i) => (
                                                                        <span key={i} className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded border border-orange-200">
                                                                            {v}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Concept Note */}
                                                <div className="flex items-start gap-3">
                                                    <div className="h-9 w-9 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                                                        <FileText className="h-4 w-4" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Concept Note</p>
                                                        <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                                                            {request.concept_note || 'No concept note provided'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Branding Requirements */}
                                                <div className="flex items-start gap-3">
                                                    <div className="h-9 w-9 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                                                        <Palette className="h-4 w-4" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Branding Requirements</p>
                                                        <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                                                            {request.branding_reqs || 'None specified'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Design Files */}
                                                {request.design_files && Array.isArray(request.design_files) && request.design_files.length > 0 && (
                                                    <div className="flex items-start gap-3">
                                                        <div className="h-9 w-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                                                            <FileText className="h-4 w-4" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Design Files</p>
                                                            <div className="flex flex-wrap gap-2 mt-1">
                                                                {request.design_files.map((file, idx) => (
                                                                    <span key={idx} className="text-xs bg-white border border-slate-200 px-2 py-1 rounded text-slate-600">
                                                                        {typeof file === 'string' ? file : file.name || 'File'}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Opening/Closing Status */}
                                                <div className="flex items-start gap-3">
                                                    <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                                        <Clock className="h-4 w-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Opening / Closing Status</p>
                                                        <p className="text-sm text-slate-900 font-semibold mt-0.5">
                                                            {request.is_open ? '🟢 Currently Open' : request.closed_at ? '🔴 Closed' : '⚪ Not Opened'}
                                                        </p>
                                                        {request.opened_at && (
                                                            <p className="text-xs text-slate-500 mt-1">
                                                                Opened: {new Date(request.opened_at).toLocaleString()}
                                                            </p>
                                                        )}
                                                        {request.closed_at && (
                                                            <p className="text-xs text-slate-500">
                                                                Closed: {new Date(request.closed_at).toLocaleString()}
                                                            </p>
                                                        )}
                                                        {request.close_feedback && (
                                                            <p className="text-xs text-slate-600 mt-1">Feedback: {request.close_feedback}</p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Rejection Reason */}
                                                {request.status === 'REJECTED' && request.rejection_reason && (
                                                    <div className="flex items-start gap-3">
                                                        <div className="h-9 w-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                                                            <X className="h-4 w-4" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rejection Reason</p>
                                                            <p className="text-sm text-red-700 mt-0.5 leading-relaxed font-medium">
                                                                {request.rejection_reason}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Footer with metadata */}
                                                <div className="border-t pt-4 flex justify-between text-xs text-slate-500">
                                                    <div>
                                                        <p>Created: {new Date(request.created_at).toLocaleString()}</p>
                                                    </div>
                                                    <div className={cn(
                                                        "px-2 py-1 rounded-full font-bold uppercase tracking-wider",
                                                        request.status === 'PENDING' && "bg-amber-50 text-amber-700",
                                                        request.status === 'APPROVED' && "bg-emerald-50 text-emerald-700",
                                                        request.status === 'REJECTED' && "bg-red-50 text-red-700"
                                                    )}>
                                                        {request.status}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : activeTab === 'logistics' && request.step_data ? (
                                            // Logistics & ERC Tab with card layout
                                            <div className="space-y-6">
                                                {request.step_data && (() => {
                                                    const log = request.step_data;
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
                                                                            <p className="text-sm font-bold text-slate-900">{log.serviceStyle}</p>
                                                                        </div>
                                                                    )}
                                                                    {log.teaBreak1 && (
                                                                        <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                            <p className="text-xs text-slate-500">Tea Break 1</p>
                                                                            <p className="text-sm font-bold text-slate-900">{log.teaBreak1}</p>
                                                                        </div>
                                                                    )}
                                                                    {log.lunchTime && (
                                                                        <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                            <p className="text-xs text-slate-500">Lunch Time</p>
                                                                            <p className="text-sm font-bold text-slate-900">{log.lunchTime}</p>
                                                                        </div>
                                                                    )}
                                                                    {log.teaBreak2 && (
                                                                        <div className="bg-white border border-slate-200 rounded-lg p-3">
                                                                            <p className="text-xs text-slate-500">Tea Break 2</p>
                                                                            <p className="text-sm font-bold text-slate-900">{log.teaBreak2}</p>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Step 4: Manpower & Logistics */}
                                                            <div className="space-y-4">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="h-8 w-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center">
                                                                        <Users className="h-4 w-4" />
                                                                    </div>
                                                                    <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Step 4: Manpower & Logistics</h4>
                                                                </div>
                                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                                    {log.vehicleParking && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Vehicle Parking</p></div>}
                                                                    {log.liftAssistance && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Lift assistance</p></div>}
                                                                    {log.housekeeping && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Housekeeping</p></div>}
                                                                    {log.security && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Security/Parking</p></div>}
                                                                    {log.technician && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ IT/AV Tech</p></div>}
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
                                                                            <p className="text-xs text-slate-500">Candles</p>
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
                                                                    {log.essentials && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Oil, Wicks</p></div>}
                                                                    {log.traditionalDecor && <div className="bg-green-50 border border-green-200 rounded-lg p-3"><p className="text-xs text-green-700 font-semibold">✓ Traditional Decor</p></div>}
                                                                </div>
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
