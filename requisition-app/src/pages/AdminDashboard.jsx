import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Activity, Clock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { FastApi } from '../services/api';
import { useToast } from '../store/ToastContext';

export const AdminDashboard = () => {
    const { addToast } = useToast();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activity, setActivity] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const events = await FastApi.getEvents();
                const tickets = await FastApi.getTickets();
                
                const total = events.length;
                const pending = events.filter(e => e.status === 'PENDING').length;
                const approved = events.filter(e => e.status === 'APPROVED').length;
                const openTickets = tickets.filter(t => t.status === 'OPEN').length;
                
                setStats({ total, pending, approved, openTickets });
                
                const recentActivity = events.slice(-3).reverse().map(e => ({
                    message: `${e.user_name || 'Team'} submitted "${e.name}" for ${new Date(e.date).toLocaleDateString()}`,
                    time: new Date(e.created_at).toLocaleString()
                }));
                setActivity(recentActivity);
            } catch (err) {
                console.error(err);
                addToast('Failed to load dashboard data', 'error');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [addToast]);

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                <span>Loading dashboard...</span>
            </div>
        );
    }

    if (!stats) {
        return <Card><CardContent className="p-6">Failed to load stats</CardContent></Card>;
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
             <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Management Overview
            </h1>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                 <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Events</p>
                            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</h3>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm">
                            <Activity className="h-6 w-6" />
                        </div>
                    </CardContent>
                 </Card>
                 <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Pending Approval</p>
                            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.pending}</h3>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shadow-sm">
                            <Clock className="h-6 w-6" />
                        </div>
                    </CardContent>
                 </Card>
                 <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Approved</p>
                            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.approved}</h3>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center shadow-sm">
                            <CheckCircle className="h-6 w-6" />
                        </div>
                    </CardContent>
                 </Card>
                 <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Open Tickets</p>
                            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.openTickets}</h3>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shadow-sm">
                            <AlertCircle className="h-6 w-6" />
                        </div>
                    </CardContent>
                 </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="h-96">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/30">
                        <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            {activity.length === 0 ? (
                                <p className="text-slate-500 text-center text-sm">No recent activity</p>
                            ) : (
                                activity.map((item, i) => (
                                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl hover:bg-slate-50 transition-all duration-300 border border-slate-100 bg-white/50 group">
                                        <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 transition-transform group-hover:scale-110">
                                            <Activity className="h-5 w-5" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-semibold text-slate-800">{item.message}</p>
                                            <p className="text-xs text-slate-500 font-medium">{item.time}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
                <Card className="h-96">
                    <CardHeader className="border-b border-slate-100 bg-slate-50/30">
                        <CardTitle>Quick Stats</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="space-y-3">
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                <p className="text-xs text-slate-500 font-semibold">Approval Rate</p>
                                <p className="text-lg font-bold text-slate-900">{stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 0}%</p>
                            </div>
                            <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                                <p className="text-xs text-blue-600 font-semibold">Average Response Time</p>
                                <p className="text-lg font-bold text-slate-900">~2 hours</p>
                            </div>
                            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                                <p className="text-xs text-emerald-600 font-semibold">This Month</p>
                                <p className="text-lg font-bold text-slate-900">{stats.approved} Approved</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
