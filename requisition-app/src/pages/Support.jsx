import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { MessageSquare, Plus, Send, FormInput } from 'lucide-react';
import { cn } from '../lib/utils';
import { FastApi } from '../services/api';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';
import { useNavigate } from 'react-router-dom';

export const Support = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const navigate = useNavigate();
    const [tickets, setTickets] = useState([]);
    const [feedbacks, setFeedbacks] = useState([]);
    const [events, setEvents] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [newTicket, setNewTicket] = useState({ subject: '', category: 'General', description: '' });
    const [showArchived, setShowArchived] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' or 'feedback'

    const activeTickets = tickets.filter(ticket => ticket.status !== 'ARCHIVED');
    const archivedTickets = tickets.filter(ticket => ticket.status === 'ARCHIVED');

    useEffect(() => {
        const fetchData = async () => {
            if (!user?.id) {
                setIsLoading(false);
                return;
            }

            try {
                const [ticketsData, feedbacksData, eventsData] = await Promise.all([
                    FastApi.getTickets(),
                    FastApi.getFeedbacksByUser(),
                    FastApi.getEvents()
                ]);
                setTickets(ticketsData);
                setFeedbacks(feedbacksData);
                setEvents(eventsData);
            } catch (err) {
                console.error(err);
                addToast('Failed to load data', 'error');
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [user?.id, addToast]);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!user?.id) {
            addToast('You must be signed in to create a ticket', 'error');
            return;
        }

        try {
            const ticket = await FastApi.createTicket({
                subject: newTicket.subject,
                category: newTicket.category,
                description: newTicket.description,
            });
            setTickets([ticket, ...tickets]);
            setIsCreating(false);
            setNewTicket({ subject: '', category: 'General', description: '' });
            addToast('Support ticket created successfully', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to create ticket', 'error');
        }
    };

    const handleArchive = async (ticketId) => {
        try {
            const updated = await FastApi.updateTicketStatus(ticketId, 'ARCHIVED');
            setTickets(tickets.map(ticket => (ticket.id === ticketId ? updated : ticket)));
            addToast('Ticket marked as resolved', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to update ticket status', 'error');
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                   <h1 className="text-3xl font-bold text-slate-900">Support & Feedback</h1>
                   <p className="text-slate-500 font-medium">Manage support tickets and submit event feedback.</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-200">
                <button
                    onClick={() => setActiveTab('tickets')}
                    className={cn(
                        'px-4 py-3 font-semibold text-sm transition-colors border-b-2',
                        activeTab === 'tickets'
                            ? 'text-blue-600 border-blue-600'
                            : 'text-slate-600 border-transparent hover:text-slate-900'
                    )}
                >
                    <MessageSquare className="inline-block mr-2 h-4 w-4" />
                    Support Tickets
                </button>
                <button
                    onClick={() => setActiveTab('feedback')}
                    className={cn(
                        'px-4 py-3 font-semibold text-sm transition-colors border-b-2',
                        activeTab === 'feedback'
                            ? 'text-blue-600 border-blue-600'
                            : 'text-slate-600 border-transparent hover:text-slate-900'
                    )}
                >
                    <FormInput className="inline-block mr-2 h-4 w-4" />
                    Event Feedback
                </button>
            </div>

            {/* Support Tickets Tab */}
            {activeTab === 'tickets' && (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            variant="ghost"
                            onClick={() => setShowArchived(!showArchived)}
                            className="text-slate-600"
                        >
                            {showArchived ? 'Hide Archived' : 'View Archived'}
                        </Button>
                        <Button onClick={() => setIsCreating(!isCreating)}>
                            <Plus className="mr-2 h-4 w-4" /> New Ticket
                        </Button>
                    </div>


            {isCreating && (
                <Card className="animate-in slide-in-from-top-4 shadow-xl ring-1 ring-black/5 bg-white/80">
                    <CardHeader>
                        <CardTitle>New Support Ticket</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <Input 
                                label="Subject" 
                                value={newTicket.subject}
                                onChange={e => setNewTicket({...newTicket, subject: e.target.value})}
                                maxLength={200}
                                required
                            />
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 ml-1">Category</label>
                                <select 
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all font-sans"
                                    value={newTicket.category}
                                    onChange={e => setNewTicket({...newTicket, category: e.target.value})}
                                >
                                    <option>General</option>
                                    <option>AV / IT</option>
                                    <option>Catering</option>
                                    <option>Venue / Housekeeping</option>
                                </select>
                            </div>
                            <div className="space-y-2 text-left">
                                <label className="text-sm font-semibold text-slate-700 ml-1">Description</label>
                                <textarea 
                                    className="flex min-h-[100px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all shadow-sm"
                                    value={newTicket.description}
                                    onChange={e => setNewTicket({...newTicket, description: e.target.value})}
                                    placeholder="Provide more details about your request..."
                                    maxLength={5000}
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <Button variant="ghost" type="button" onClick={() => setIsCreating(false)}>Cancel</Button>
                                <Button type="submit">Submit Ticket</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {isLoading ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-6 text-center text-sm text-slate-500">
                    Loading tickets...
                </div>
            ) : activeTickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-6 text-center text-sm text-slate-500">
                    No open tickets yet.
                </div>
            ) : (
                <div className="grid gap-4">
                    {activeTickets.map(ticket => (
                    <div key={ticket.id} className="flex flex-col gap-4 p-4 rounded-2xl bg-white/70 border border-slate-200 hover:bg-white hover:shadow-lg transition-all duration-300 group sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            <div className={cn(
                                "h-11 w-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110",
                                ticket.status === 'OPEN' ? "bg-blue-100 text-blue-600 shadow-sm shadow-blue-500/5" : "bg-green-100 text-green-600 shadow-sm shadow-green-500/5"
                            )}>
                                <MessageSquare className="h-5 w-5" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900">{ticket.subject}</h4>
                                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                    <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 uppercase tracking-wider text-[10px]">{ticket.category}</span>
                                    <span>•</span>
                                    <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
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
                    ))}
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
                                                <span>{ticket.date}</span>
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
            </div>
            )}

            {/* Event Feedback Tab */}
            {activeTab === 'feedback' && (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-3">
                        <Button onClick={() => navigate('/team/feedback')}>
                            <Send className="mr-2 h-4 w-4" /> Submit Event Feedback
                        </Button>
                    </div>

                    {isLoading ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/40 p-6 text-center text-sm text-slate-500">
                            Loading feedbacks...
                        </div>
                    ) : feedbacks.length === 0 ? (
                        <Card className="text-center">
                            <CardContent className="pt-12 pb-12">
                                <FormInput className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-slate-900 mb-2">No Feedback Submitted Yet</h3>
                                <p className="text-slate-500 mb-6">Submit feedback for your completed events to help us improve our services.</p>
                                <Button onClick={() => navigate('/team/feedback')}>
                                    <Send className="mr-2 h-4 w-4" /> Submit Feedback Now
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4">
                            {feedbacks.map(feedback => (
                                <Card key={feedback.id} className="hover:shadow-lg transition-shadow">
                                    <CardContent className="pt-6">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="space-y-2 flex-1">
                                                <h4 className="font-bold text-slate-900 text-lg">{feedback.eventName}</h4>
                                                <div className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
                                                    <span><strong>Department:</strong> {feedback.organizingDepartment}</span>
                                                    <span>•</span>
                                                    <span><strong>SPOC:</strong> {feedback.spoc}</span>
                                                    <span>•</span>
                                                    <span>{new Date(feedback.submittedAt).toLocaleDateString()}</span>
                                                </div>
                                                <div className="pt-2 text-sm text-slate-700">
                                                    <p><strong>Overall Satisfaction (Average):</strong> {(
                                                        (feedback.responsiveness + feedback.consultation + feedback.clarity +
                                                        feedback.venueReadiness + feedback.technicalAv + feedback.ceremonialElements +
                                                        feedback.cateringHighTea + feedback.stationeryPrintables + feedback.staffProfessionalism) / 9
                                                    ).toFixed(1)} / 5</p>
                                                </div>
                                            </div>
                                            <div className={cn(
                                                "px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border whitespace-nowrap",
                                                "bg-green-50 text-green-600 border-green-200"
                                            )}>
                                                SUBMITTED
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
