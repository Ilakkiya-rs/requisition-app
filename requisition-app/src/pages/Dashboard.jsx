import { useEffect, useState } from 'react';
import { FastApi } from '../services/api';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';
import { CheckCircle, Clock, AlertCircle, FileText } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Breadcrumb } from '../components/Breadcrumb';
import { GridSkeleton, FormSkeleton } from '../components/Skeleton';
import { useNavigate } from 'react-router-dom';

export const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { addToast } = useToast();
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({
        totalEvents: 0,
        pendingApprovals: 0,
        completedEvents: 0,
        recentEvents: []
    });

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const events = await FastApi.getEvents();
                const userEvents = events.filter(e => e.user_id === user?.id);
                
                const pending = userEvents.filter(e => e.status === 'PENDING').length;
                const completed = userEvents.filter(e => e.status === 'APPROVED').length;
                const recent = userEvents.slice(0, 3);

                setStats({
                    totalEvents: userEvents.length,
                    pendingApprovals: pending,
                    completedEvents: completed,
                    recentEvents: recent
                });
            } catch (error) {
                console.error(error);
                addToast('Failed to load dashboard data', 'error');
            } finally {
                setIsLoading(false);
            }
        };

        if (user?.id) fetchDashboardData();
    }, [user?.id, addToast]);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Team Dashboard
                </h1>
                <p className="text-slate-500 font-medium">Welcome to your requisition workspace.</p>
            </div>

            {isLoading ? (
                <div className="space-y-6 animate-in fade-in duration-500">
                    <GridSkeleton cols={4} items={4} />
                    <div className="space-y-4">
                        <div className="h-8 bg-slate-200 rounded w-1/4 animate-pulse" />
                        <GridSkeleton cols={1} items={2} />
                    </div>
                </div>
            ) : (
                <>
                    {/* Quick Stats */}
                    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
                        <div className="glass-card rounded-xl p-6 border border-slate-200">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-slate-500 uppercase">Total Events</span>
                                <FileText className="h-4 w-4 text-blue-500" />
                            </div>
                            <p className="text-3xl font-bold text-slate-900">{stats.totalEvents}</p>
                        </div>
                        <div className="glass-card rounded-xl p-6 border border-slate-200">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-slate-500 uppercase">Pending</span>
                                <Clock className="h-4 w-4 text-amber-500" />
                            </div>
                            <p className="text-3xl font-bold text-slate-900">{stats.pendingApprovals}</p>
                        </div>
                        <div className="glass-card rounded-xl p-6 border border-slate-200">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-slate-500 uppercase">Approved</span>
                                <CheckCircle className="h-4 w-4 text-green-500" />
                            </div>
                            <p className="text-3xl font-bold text-slate-900">{stats.completedEvents}</p>
                        </div>
                        <div className="glass-card rounded-xl p-6 border border-slate-200">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold text-slate-500 uppercase">Approval Rate</span>
                                <AlertCircle className="h-4 w-4 text-slate-400" />
                            </div>
                            <p className="text-3xl font-bold text-slate-900">
                                {stats.totalEvents > 0 ? Math.round((stats.completedEvents / stats.totalEvents) * 100) : 0}%
                            </p>
                        </div>
                    </div>

                    {/* Recent Events */}
                    <div className="glass-card rounded-xl border border-slate-200 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-slate-900">Recent Events</h2>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/team/requests')}>
                                View All →
                            </Button>
                        </div>
                        {stats.recentEvents.length === 0 ? (
                            <div className="text-center p-6 text-slate-500">
                                <p>No events yet. Create your first event to get started.</p>
                                <Button 
                                    className="mt-4" 
                                    onClick={() => navigate('/team/new-event')}
                                >
                                    Create Event
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {stats.recentEvents.map((event) => (
                                    <div 
                                        key={event.id} 
                                        className="flex items-center justify-between p-4 rounded-lg bg-white/50 border border-slate-100 hover:bg-white transition-colors"
                                    >
                                        <div className="flex-1">
                                            <h3 className="font-medium text-slate-900">{event.event_name}</h3>
                                            <p className="text-xs text-slate-500">{new Date(event.date).toLocaleDateString()}</p>
                                        </div>
                                        <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                            event.status === 'PENDING' ? 'bg-amber-50 text-amber-700' :
                                            event.status === 'APPROVED' ? 'bg-green-50 text-green-700' :
                                            'bg-red-50 text-red-700'
                                        }`}>
                                            {event.status}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Quick Actions */}
                    <div className="glass-card rounded-xl border border-slate-200 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Button 
                                className="justify-start"
                                onClick={() => navigate('/team/new-event')}
                            >
                                + Create New Event
                            </Button>
                            <Button 
                                variant="secondary"
                                className="justify-start"
                                onClick={() => navigate('/team/requests')}
                            >
                                View My Requests
                            </Button>
                            <Button 
                                variant="secondary"
                                className="justify-start"
                                onClick={() => navigate('/team/new-event')}
                            >
                                Fill ERC Form
                            </Button>
                            <Button 
                                variant="secondary"
                                className="justify-start"
                                onClick={() => navigate('/support')}
                            >
                                Get Support
                            </Button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
