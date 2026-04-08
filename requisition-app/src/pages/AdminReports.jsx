import { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { FastApi } from '../services/api';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SETTINGS_KEY = 'requisition_admin_settings';

const loadSettings = () => {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        return raw ? JSON.parse(raw) : { autoOpenDefault: true, emailDigest: true, compactView: false };
    } catch (err) {
        return { autoOpenDefault: true, emailDigest: true, compactView: false };
    }
};

const saveSettings = (settings) => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const AdminReports = () => {
    const [period, setPeriod] = useState('monthly');
    const [year, setYear] = useState(new Date().getFullYear());
    const [reportData, setReportData] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [settings, setSettings] = useState(loadSettings());

    useEffect(() => {
        saveSettings(settings);
    }, [settings]);

    useEffect(() => {
        const fetchReport = async () => {
            setIsLoading(true);
            setError('');
            try {
                const payload = period === 'monthly' ? { period, year } : { period };
                const data = await FastApi.getFeedbackReport(payload);
                setReportData(data.data || []);
            } catch (err) {
                console.error(err);
                setError('Failed to load report.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchReport();
    }, [period, year]);

    const totals = useMemo(() => {
        return reportData.reduce(
            (acc, entry) => ({
                total: acc.total + (entry.total || 0),
                open: acc.open + (entry.open || 0),
                archived: acc.archived + (entry.archived || 0)
            }),
            { total: 0, open: 0, archived: 0 }
        );
    }, [reportData]);

    const tableClass = settings.compactView ? 'min-w-full text-xs' : 'min-w-full text-sm';

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Reports & Settings</h1>
                    <p className="text-sm text-slate-500 font-medium">Consolidated feedback and admin preferences.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                    >
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                    </select>
                    {period === 'monthly' && (
                        <input
                            type="number"
                            className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                        />
                    )}
                    <Button
                        variant="secondary"
                        onClick={() => setYear(new Date().getFullYear())}
                        className="bg-white"
                    >
                        Reset
                    </Button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600 border border-red-100/50 text-center">
                    {error}
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardContent className="p-6">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Feedback</p>
                        <h3 className="text-2xl font-bold text-slate-900 mt-1">{totals.total}</h3>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Open Tickets</p>
                        <h3 className="text-2xl font-bold text-amber-600 mt-1">{totals.open}</h3>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Archived</p>
                        <h3 className="text-2xl font-bold text-emerald-600 mt-1">{totals.archived}</h3>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Consolidated Feedback</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="p-8 text-center text-sm text-slate-500">Loading report...</div>
                    ) : reportData.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">No data available.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className={tableClass}>
                                <thead>
                                    <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b">
                                        <th className="py-3 pr-4">{period === 'monthly' ? 'Month' : 'Year'}</th>
                                        <th className="py-3 pr-4">Total</th>
                                        <th className="py-3 pr-4">Open</th>
                                        <th className="py-3 pr-4">Archived</th>
                                        <th className="py-3">Top Categories</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reportData.map((row) => {
                                        const key = period === 'monthly' ? row.month : row.year;
                                        const categories = row.categories || {};
                                        const topCats = Object.entries(categories)
                                            .sort((a, b) => b[1] - a[1])
                                            .slice(0, 3)
                                            .map(([name, count]) => `${name} (${count})`)
                                            .join(', ') || 'N/A';

                                        return (
                                            <tr key={key} className="border-b last:border-0">
                                                <td className="py-3 pr-4 font-semibold text-slate-700">
                                                    {period === 'monthly' ? MONTH_LABELS[row.month - 1] : row.year}
                                                </td>
                                                <td className="py-3 pr-4">{row.total || 0}</td>
                                                <td className="py-3 pr-4">{row.open || 0}</td>
                                                <td className="py-3 pr-4">{row.archived || 0}</td>
                                                <td className="py-3 text-slate-500">{topCats}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Basic Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Auto-open default</p>
                            <p className="text-xs text-slate-500">Apply auto-open for new events by default.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSettings(prev => ({ ...prev, autoOpenDefault: !prev.autoOpenDefault }))}
                            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${
                                settings.autoOpenDefault ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                                    settings.autoOpenDefault ? 'translate-x-6' : 'translate-x-1'
                                }`}
                            />
                        </button>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Email digest</p>
                            <p className="text-xs text-slate-500">Send weekly admin summary emails.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSettings(prev => ({ ...prev, emailDigest: !prev.emailDigest }))}
                            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${
                                settings.emailDigest ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                                    settings.emailDigest ? 'translate-x-6' : 'translate-x-1'
                                }`}
                            />
                        </button>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Compact report view</p>
                            <p className="text-xs text-slate-500">Use a denser layout for report tables.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSettings(prev => ({ ...prev, compactView: !prev.compactView }))}
                            className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${
                                settings.compactView ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                                    settings.compactView ? 'translate-x-6' : 'translate-x-1'
                                }`}
                            />
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
