import { Fragment, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquare, Star, Download, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FastApi } from '../services/api';
import { useToast } from '../store/ToastContext';
import { cn } from '../lib/utils';

export const AdminSupport = () => {
    const { addToast } = useToast();
    const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' or 'feedback'
    const [tickets, setTickets] = useState([]);
    const [feedbacks, setFeedbacks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showArchived, setShowArchived] = useState(false);
    const [selectedFeedback, setSelectedFeedback] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    // Fetch all data on mount
    useEffect(() => {
        const fetchAllData = async () => {
            try {
                setIsLoading(true);
                const [ticketsData, feedbacksData] = await Promise.all([
                    FastApi.getTickets(),
                    FastApi.getAllFeedback()
                ]);
                setTickets(ticketsData);
                setFeedbacks(feedbacksData || []);
            } catch (err) {
                addToast('Failed to load data', 'error');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchAllData();
    }, [addToast]);

    // Refresh tab data when tab changes
    useEffect(() => {
        const refreshTabData = async () => {
            try {
                if (activeTab === 'tickets') {
                    const data = await FastApi.getTickets();
                    setTickets(data);
                } else {
                    const data = await FastApi.getAllFeedback();
                    setFeedbacks(data || []);
                }
            } catch (err) {
                console.error(err);
            }
        };

        refreshTabData();
    }, [activeTab]);

    const handleArchive = async (ticketId) => {
        try {
            const updated = await FastApi.updateTicketStatus(ticketId, 'ARCHIVED');
            setTickets(tickets.map(ticket => (ticket.id === ticketId ? updated : ticket)));
            addToast('Ticket resolved', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to update ticket status', 'error');
        }
    };

    const activeTickets = tickets.filter(ticket => ticket.status !== 'ARCHIVED');
    const archivedTickets = tickets.filter(ticket => ticket.status === 'ARCHIVED');

    // Calculate average rating from 9 criteria
    const calculateAverageRating = (feedback) => {
        const ratings = [
            feedback.responsiveness,
            feedback.consultation,
            feedback.clarity,
            feedback.venueReadiness,
            feedback.technicalAv,
            feedback.ceremonialElements,
            feedback.cateringHighTea,
            feedback.stationeryPrintables,
            feedback.staffProfessionalism
        ].filter(r => r !== undefined);
        
        if (ratings.length === 0) return 0;
        return (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const exportToExcel = async (feedback) => {
        // Prevent multiple exports
        if (isExporting) return;
        
        try {
            setIsExporting(true);
            
            // Create CSV content
            let csvContent = 'Event Feedback Report\n';
            csvContent += `Generated on: ${new Date().toLocaleString()}\n\n`;

            // Event Information
            csvContent += 'EVENT INFORMATION\n';
            csvContent += `Event Name,${feedback.eventName}\n`;
            csvContent += `Event Date,${formatDate(feedback.eventDate)}\n`;
            csvContent += `Department,${feedback.organizingDepartment}\n`;
            csvContent += `SPOC,${feedback.spoc}\n\n`;

            // Submitter Information
            csvContent += 'SUBMITTER INFORMATION\n';
            csvContent += `Name,${feedback.submitterName}\n`;
            csvContent += `Email,${feedback.submitterEmail}\n`;
            csvContent += `Submitted On,${formatDate(feedback.submittedAt)}\n\n`;

            // Ratings
            csvContent += 'RATINGS (1-5 Scale)\n';
            csvContent += 'Criteria,Rating\n';
            csvContent += `Responsiveness,${feedback.responsiveness}\n`;
            csvContent += `Consultation,${feedback.consultation}\n`;
            csvContent += `Clarity,${feedback.clarity}\n`;
            csvContent += `Venue Readiness,${feedback.venueReadiness}\n`;
            csvContent += `Technical AV,${feedback.technicalAv}\n`;
            csvContent += `Ceremonial Elements,${feedback.ceremonialElements}\n`;
            csvContent += `Catering & High Tea,${feedback.cateringHighTea}\n`;
            csvContent += `Stationery & Printables,${feedback.stationeryPrintables}\n`;
            csvContent += `Staff Professionalism,${feedback.staffProfessionalism}\n`;
            csvContent += `Average Rating,${calculateAverageRating(feedback)}\n\n`;

            // Operational Insights
            csvContent += 'OPERATIONAL INSIGHTS\n';
            csvContent += `What Went Well,"${feedback.thingWentWell}"\n`;
            csvContent += `Last Minute Requirements,"${feedback.lastMinuteRequirements || 'None'}"\n`;
            csvContent += `Areas for Improvement,"${feedback.improvementArea}"\n\n`;

            // Summary
            if (feedback.summaryComments) {
                csvContent += 'SUMMARY COMMENTS\n';
                csvContent += `Comments,"${feedback.summaryComments}"\n`;
            }

            // Create blob and download
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `${feedback.eventName}_feedback_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Cleanup
            URL.revokeObjectURL(url);

            addToast('Feedback exported successfully', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to export feedback', 'error');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Support Inbox</h1>
                    <p className="text-slate-500 font-medium">Review team support requests and event feedback.</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 border-b border-slate-200">
                <button
                    onClick={() => setActiveTab('tickets')}
                    className={cn(
                        "px-4 py-2 font-medium border-b-2 transition-colors",
                        activeTab === 'tickets'
                            ? "border-blue-600 text-blue-600"
                            : "border-transparent text-slate-600 hover:text-slate-900"
                    )}
                >
                    Support Tickets ({tickets.length})
                </button>
                <button
                    onClick={() => setActiveTab('feedback')}
                    className={cn(
                        "px-4 py-2 font-medium border-b-2 transition-colors",
                        activeTab === 'feedback'
                            ? "border-blue-600 text-blue-600"
                            : "border-transparent text-slate-600 hover:text-slate-900"
                    )}
                >
                    Event Feedback ({feedbacks.length})
                </button>
            </div>

            {/* Tickets Tab */}
            {activeTab === 'tickets' && (
                <>
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900">Active Tickets</h2>
                        <Button
                            variant="ghost"
                            onClick={() => setShowArchived(!showArchived)}
                            className="text-slate-600"
                        >
                            {showArchived ? 'Hide Archived' : 'View Archived'}
                        </Button>
                    </div>

                    {isLoading ? (
                        <div className="text-center p-12 text-slate-500">Loading tickets...</div>
                    ) : (
                        <div className="grid gap-4">
                            {activeTickets.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-6 text-center text-sm text-slate-500">
                                    No open tickets.
                                </div>
                            ) : (
                                activeTickets.map(ticket => (
                                    <div key={ticket.id} className="flex flex-col gap-4 p-4 rounded-2xl bg-white/70 border border-slate-200 hover:bg-white hover:shadow-lg transition-all duration-300 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={cn(
                                                "h-11 w-11 rounded-xl flex items-center justify-center",
                                                ticket.status === 'OPEN' ? "bg-blue-100 text-blue-600" : "bg-green-100 text-green-600"
                                            )}>
                                                <MessageSquare className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-900">{ticket.subject}</h4>
                                                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                                    <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 uppercase tracking-wider text-[10px]">{ticket.category}</span>
                                                    <span>•</span>
                                                    <span>User #{ticket.user_id}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <div className={cn(
                                                "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                                                ticket.status === 'OPEN' ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-green-50 text-green-600 border-green-100"
                                            )}>
                                                {ticket.status}
                                            </div>
                                            <Button
                                                variant="ghost"
                                                onClick={() => handleArchive(ticket.id)}
                                                className="text-green-700 hover:text-green-800"
                                            >
                                                Mark Resolved
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {showArchived && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-widest">Archived</h2>
                                <span className="text-xs text-slate-500 font-medium">{archivedTickets.length} ticket(s)</span>
                            </div>
                            {archivedTickets.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-6 text-center text-sm text-slate-500">
                                    No archived tickets yet.
                                </div>
                            ) : (
                                <div className="grid gap-4">
                                    {archivedTickets.map(ticket => (
                                        <div key={ticket.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/60 border border-slate-200">
                                            <div className="flex items-center gap-4">
                                                <div className="h-11 w-11 rounded-xl flex items-center justify-center bg-slate-100 text-slate-500">
                                                    <MessageSquare className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-slate-900">{ticket.subject}</h4>
                                                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                                        <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 uppercase tracking-wider text-[10px]">{ticket.category}</span>
                                                        <span>•</span>
                                                        <span>User #{ticket.user_id}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-slate-50 text-slate-500 border-slate-200">
                                                ARCHIVED
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Feedback Tab */}
            {activeTab === 'feedback' && (
                <div className="space-y-4">
                    {isLoading ? (
                        <div className="text-center p-12 text-slate-500">Loading feedbacks...</div>
                    ) : feedbacks.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-8 text-center">
                            <p className="text-slate-500 font-medium">No event feedbacks submitted yet.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {feedbacks.map(feedback => (
                                <div key={feedback.id} className="p-5 rounded-2xl bg-white/70 border border-slate-200 hover:bg-white hover:shadow-lg transition-all duration-300">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-lg font-bold text-slate-900">{feedback.eventName}</h3>
                                                <div className="flex items-center gap-1">
                                                    <span className="font-bold text-slate-900">{calculateAverageRating(feedback)}</span>
                                                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                                                <div>
                                                    <span className="font-medium text-slate-700">Department:</span> {feedback.organizingDepartment}
                                                </div>
                                                <div>
                                                    <span className="font-medium text-slate-700">Submitter:</span> {feedback.submitterName}
                                                </div>
                                                <div>
                                                    <span className="font-medium text-slate-700">SPOC:</span> {feedback.spoc}
                                                </div>
                                                <div>
                                                    <span className="font-medium text-slate-700">Submitted:</span> {formatDate(feedback.submittedAt)}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 sm:flex-col">
                                            <Button
                                                variant="ghost"
                                                onClick={() => setSelectedFeedback(feedback)}
                                                className="text-blue-600 hover:text-blue-700"
                                            >
                                                View Details
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Feedback Details Modal */}
            {selectedFeedback &&
                createPortal(
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
                        {/* Modal Header */}
                        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 p-6">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-900">{selectedFeedback.eventName}</h2>
                                <p className="text-sm text-slate-600 mt-1">Average Rating: {calculateAverageRating(selectedFeedback)}/5</p>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => exportToExcel(selectedFeedback)}
                                    disabled={isExporting}
                                    className={cn(
                                        "flex gap-2",
                                        isExporting 
                                            ? "text-slate-400 cursor-not-allowed opacity-50"
                                            : "text-green-600 hover:text-green-700"
                                    )}
                                >
                                    <Download className="h-4 w-4" />
                                    {isExporting ? 'Exporting...' : 'Export'}
                                </Button>
                                <button
                                    onClick={() => setSelectedFeedback(null)}
                                    className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                                >
                                    <X className="h-5 w-5 text-slate-600" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 space-y-6">
                            {/* Event & Submitter Info */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <h3 className="font-semibold text-slate-900 mb-3">Event Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div>
                                            <span className="font-medium text-slate-700">Event Date:</span>
                                            <p className="text-slate-600">{formatDate(selectedFeedback.eventDate)}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium text-slate-700">Department:</span>
                                            <p className="text-slate-600">{selectedFeedback.organizingDepartment}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium text-slate-700">SPOC:</span>
                                            <p className="text-slate-600">{selectedFeedback.spoc}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <h3 className="font-semibold text-slate-900 mb-3">Submitter Information</h3>
                                    <div className="space-y-2 text-sm">
                                        <div>
                                            <span className="font-medium text-slate-700">Name:</span>
                                            <p className="text-slate-600">{selectedFeedback.submitterName}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium text-slate-700">Email:</span>
                                            <p className="text-slate-600">{selectedFeedback.submitterEmail}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium text-slate-700">Submitted On:</span>
                                            <p className="text-slate-600">{formatDate(selectedFeedback.submittedAt)}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Ratings Table */}
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                <h3 className="font-semibold text-slate-900 mb-4">Ratings Summary (1-5 Scale)</h3>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200">
                                                <th className="text-left p-2 font-semibold text-slate-700">Criteria</th>
                                                <th className="text-center p-2 font-semibold text-slate-700">Rating</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Responsiveness (Pre-Event)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.responsiveness}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Consultation (Pre-Event)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.consultation}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Clarity (Pre-Event)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.clarity}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Venue Readiness (Infrastructure)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.venueReadiness}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Technical AV (Infrastructure)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.technicalAv}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Ceremonial Elements (Infrastructure)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.ceremonialElements}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Catering & High Tea (Hospitality)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.cateringHighTea}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100">
                                                <td className="p-2 text-slate-700">Stationery & Printables (Hospitality)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.stationeryPrintables}/5</td>
                                            </tr>
                                            <tr className="border-b border-slate-100 bg-blue-50">
                                                <td className="p-2 text-slate-700">Staff Professionalism (Hospitality)</td>
                                                <td className="text-center p-2 font-bold text-blue-600">{selectedFeedback.staffProfessionalism}/5</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Operational Insights */}
                            <div className="space-y-3">
                                <h3 className="font-semibold text-slate-900">Operational Insights</h3>
                                
                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <label className="font-medium text-slate-700 block mb-2">What went well?</label>
                                    <p className="text-slate-600 whitespace-pre-wrap">{selectedFeedback.thingWentWell}</p>
                                </div>

                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <label className="font-medium text-slate-700 block mb-2">Last minute requirements?</label>
                                    <p className="text-slate-600 whitespace-pre-wrap">{selectedFeedback.lastMinuteRequirements || 'None'}</p>
                                </div>

                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <label className="font-medium text-slate-700 block mb-2">Areas for improvement?</label>
                                    <p className="text-slate-600 whitespace-pre-wrap">{selectedFeedback.improvementArea}</p>
                                </div>
                            </div>

                            {/* Summary Comments */}
                            {selectedFeedback.summaryComments && (
                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                    <h3 className="font-semibold text-slate-900 mb-3">Summary Comments</h3>
                                    <p className="text-slate-600 whitespace-pre-wrap">{selectedFeedback.summaryComments}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};
