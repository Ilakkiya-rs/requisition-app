import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Breadcrumb } from '../components/Breadcrumb';
import { Settings as SettingsIcon, Save, AlertCircle } from 'lucide-react';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';

export const AdminSettings = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const [settings, setSettings] = useState({
        appName: 'Requisition System',
        adminEmail: user?.email || '',
        maxFileSize: '10MB',
        autoOpenEventsBefore: '5 minutes',
        notificationFrequency: 'Real-time'
    });
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    const handleSettingChange = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
        setHasChanges(true);
    };

    const handleSaveSettings = async () => {
        setIsSaving(true);
        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1000));
            localStorage.setItem('appSettings', JSON.stringify(settings));
            addToast('Settings saved successfully', 'success');
            setHasChanges(false);
        } catch (error) {
            addToast('Failed to save settings', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <Breadcrumb items={[{ label: 'Admin' }, { label: 'Settings' }]} />
            
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                        <SettingsIcon className="h-6 w-6" />
                    </div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        System Settings
                    </h1>
                </div>
                <p className="text-slate-500 mt-2 font-medium">Configure system-wide settings and preferences.</p>
            </div>

            {/* General Settings */}
            <Card>
                <CardHeader>
                    <CardTitle>General Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Application Name
                        </label>
                        <Input
                            value={settings.appName}
                            onChange={(e) => handleSettingChange('appName', e.target.value)}
                            placeholder="Enter application name"
                        />
                        <p className="text-xs text-slate-500 mt-1">The name displayed in the sidebar and header.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Admin Email
                        </label>
                        <Input
                            type="email"
                            value={settings.adminEmail}
                            onChange={(e) => handleSettingChange('adminEmail', e.target.value)}
                            placeholder="Enter admin email"
                        />
                        <p className="text-xs text-slate-500 mt-1">Email address for admin notifications.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Maximum File Size
                        </label>
                        <Input
                            value={settings.maxFileSize}
                            onChange={(e) => handleSettingChange('maxFileSize', e.target.value)}
                            placeholder="e.g., 10MB"
                        />
                        <p className="text-xs text-slate-500 mt-1">Maximum file upload size for design files.</p>
                    </div>
                </CardContent>
            </Card>

            {/* Event Settings */}
            <Card>
                <CardHeader>
                    <CardTitle>Event Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Auto-Open Events Before
                        </label>
                        <Input
                            value={settings.autoOpenEventsBefore}
                            onChange={(e) => handleSettingChange('autoOpenEventsBefore', e.target.value)}
                            placeholder="e.g., 5 minutes"
                        />
                        <p className="text-xs text-slate-500 mt-1">Time before event start to automatically open requisitions.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Notification Frequency
                        </label>
                        <select
                            value={settings.notificationFrequency}
                            onChange={(e) => handleSettingChange('notificationFrequency', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900"
                        >
                            <option>Real-time</option>
                            <option>Daily Digest</option>
                            <option>Weekly Digest</option>
                            <option>Disabled</option>
                        </select>
                        <p className="text-xs text-slate-500 mt-1">How often admins receive notification updates.</p>
                    </div>
                </CardContent>
            </Card>

            {/* Alerts */}
            <Card className="border-amber-200 bg-amber-50/50">
                <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                            <h4 className="font-semibold text-amber-900">System Information</h4>
                            <p className="text-sm text-amber-800 mt-1">
                                Settings are stored locally and will apply to your admin panel. Some settings may require a page refresh to take effect.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex gap-3">
                <Button
                    onClick={handleSaveSettings}
                    disabled={!hasChanges || isSaving}
                    className="flex items-center gap-2"
                    isLoading={isSaving}
                >
                    <Save className="h-4 w-4" />
                    Save Settings
                </Button>
                {hasChanges && (
                    <p className="text-sm text-amber-600 flex items-center gap-1">
                        <AlertCircle className="h-4 w-4" />
                        You have unsaved changes
                    </p>
                )}
            </div>
        </div>
    );
};
