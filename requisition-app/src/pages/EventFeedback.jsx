import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CheckCircle, ChevronRight } from 'lucide-react';
import { FastApi } from '../services/api';
import { useAuth } from '../store/useAuth';
import { useToast } from '../store/ToastContext';
import { useNavigate } from 'react-router-dom';

export const EventFeedback = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const navigate = useNavigate();

    const [isLoading, setIsLoading] = useState(true);
    const [approvedEvents, setApprovedEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    
    const [formData, setFormData] = useState({
        eventId: null,
        eventName: '',
        eventDate: '',
        organizingDepartment: '',
        spoc: user?.name || '',
        
        // Pre-Event Coordination
        responsiveness: 0,
        consultation: 0,
        clarity: 0,
        
        // Infrastructure & Setup
        venueReadiness: 0,
        technicalAv: 0,
        ceremonialElements: 0,
        
        // Hospitality & Manpower
        cateringHighTea: 0,
        stationeryPrintables: 0,
        staffProfessionalism: 0,
        
        // Operational Insights
        thingWentWell: '',
        lastMinuteRequirements: '',
        improvementArea: '',
        
        // Summary
        summaryComments: '',
        submitterName: user?.name || '',
        submitterEmail: user?.email || '',
    });

    // Fetch approved events on mount
    useEffect(() => {
        const fetchApprovedEvents = async () => {
            try {
                const events = await FastApi.getEvents();
                const approved = events.filter(e => e.status === 'APPROVED' || e.status === 'CLOSED');
                setApprovedEvents(approved);
                setIsLoading(false);
            } catch (err) {
                console.error(err);
                addToast('Failed to load approved events', 'error');
                setIsLoading(false);
            }
        };
        fetchApprovedEvents();
    }, [addToast]);

    const handleSelectEvent = (event) => {
        setSelectedEvent(event);
        setFormData(prev => ({
            ...prev,
            eventId: event.id,
            eventName: event.name,
            eventDate: event.date,
            organizingDepartment: event.department || 'N/A'
        }));
    };

    const handleRatingChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleTextChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validate all ratings are selected
        const ratings = [
            'responsiveness', 'consultation', 'clarity',
            'venueReadiness', 'technicalAv', 'ceremonialElements',
            'cateringHighTea', 'stationeryPrintables', 'staffProfessionalism'
        ];
        
        if (ratings.some(r => formData[r] === 0)) {
            addToast('Please rate all criteria before submitting', 'error');
            return;
        }

        setIsSubmitting(true);
        try {
            await FastApi.createFeedback({
                ...formData,
                submittedAt: new Date().toISOString()
            });
            setSubmitted(true);
            addToast('Feedback submitted successfully!', 'success');
            setTimeout(() => {
                navigate('/team/support', { replace: true });
            }, 2000);
        } catch (err) {
            console.error(err);
            addToast('Failed to submit feedback', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
                <Card className="text-center shadow-2xl max-w-md">
                    <CardContent className="pt-8 pb-8">
                        <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                            <CheckCircle className="h-8 w-8 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h2>
                        <p className="text-slate-600 mb-6">Your feedback has been submitted successfully. We appreciate your insights and will use them to improve our services.</p>
                        <Button onClick={() => navigate('/team/support')} className="w-full">
                            Back to Support
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // If no event selected, show event selection screen
    if (!selectedEvent) {
        return (
            <div className="max-w-5xl mx-auto animate-in fade-in duration-500 p-4">
                <Card className="shadow-xl">
                    <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                        <CardTitle className="text-2xl flex items-center gap-3">
                            📅 Select an Approved Event
                        </CardTitle>
                        <p className="text-sm text-slate-600 mt-2 font-normal">
                            Choose a completed event to submit feedback
                        </p>
                    </CardHeader>
                    <CardContent className="pt-8">
                        {isLoading ? (
                            <div className="text-center py-12">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-4 text-slate-600">Loading approved events...</p>
                            </div>
                        ) : approvedEvents.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-slate-600 mb-4">No approved events found</p>
                                <Button onClick={() => navigate('/team/support')}>
                                    Back to Support
                                </Button>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {approvedEvents.map(event => (
                                    <button
                                        key={event.id}
                                        onClick={() => handleSelectEvent(event)}
                                        className="flex items-center justify-between p-4 rounded-2xl bg-white/70 border border-slate-200 hover:bg-blue-50/50 hover:border-blue-300 hover:shadow-lg transition-all text-left group"
                                    >
                                        <div className="space-y-1 flex-1">
                                            <h4 className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{event.name}</h4>
                                            <div className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
                                                <span>📅 {event.date}</span>
                                                <span>•</span>
                                                <span>⏰ {event.start_time} - {event.end_time}</span>
                                                <span>•</span>
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-700">
                                                    {event.status}
                                                </span>
                                            </div>
                                        </div>
                                        <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto animate-in fade-in duration-500 p-4">
            <Card className="shadow-xl">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-2xl flex items-center gap-3">
                                📋 Event Support Feedback Form
                            </CardTitle>
                            <p className="text-sm text-slate-600 mt-2 font-normal">
                                {selectedEvent.name} • {selectedEvent.date}
                            </p>
                        </div>
                        <Button
                            variant="ghost"
                            onClick={() => setSelectedEvent(null)}
                            className="text-slate-500 text-sm"
                        >
                            ✕ Change Event
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="pt-8">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Selected Event Info - Display Only */}
                        <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-200">
                            <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">Event Information</h3>
                            <div className="grid gap-4 md:grid-cols-3 text-sm">
                                <div>
                                    <p className="text-slate-500 font-medium mb-1">Event Name</p>
                                    <p className="font-bold text-slate-900">{selectedEvent.name}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 font-medium mb-1">Event Date</p>
                                    <p className="font-bold text-slate-900">{selectedEvent.date}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 font-medium mb-1">Time</p>
                                    <p className="font-bold text-slate-900">{selectedEvent.start_time} - {selectedEvent.end_time}</p>
                                </div>
                            </div>
                        </div>

                        {/* Section I: Pre-Event Coordination */}
                        <RatingSection
                            title="I. Pre-Event Coordination"
                            questions={[
                                { field: 'responsiveness', label: 'Responsiveness: Ease of communication with the Admin/Facility team.' },
                                { field: 'consultation', label: 'Consultation: Did the Admin team provide helpful suggestions for setup/logistics?' },
                                { field: 'clarity', label: 'Clarity: Was the ERC (Event Requirement Checklist) process easy to follow?' }
                            ]}
                            ratings={formData}
                            onRatingChange={handleRatingChange}
                        />

                        {/* Section II: Infrastructure & Setup */}
                        <RatingSection
                            title="II. Infrastructure & Setup"
                            questions={[
                                { field: 'venueReadiness', label: 'Venue Readiness: Was the hall/room ready and clean at the agreed-upon time?' },
                                { field: 'technicalAv', label: 'Technical/AV: Were the mics, projector, and Wi-Fi functioning correctly?' },
                                { field: 'ceremonialElements', label: 'Ceremonial Elements: Quality and readiness of the decorative elements.' }
                            ]}
                            ratings={formData}
                            onRatingChange={handleRatingChange}
                        />

                        {/* Section III: Hospitality & Manpower */}
                        <RatingSection
                            title="III. Hospitality & Manpower"
                            questions={[
                                { field: 'cateringHighTea', label: 'Catering & High Tea: Quality of food, beverages, and timeliness of service.' },
                                { field: 'stationeryPrintables', label: 'Stationery & Printables: Accuracy and quality of the requested materials.' },
                                { field: 'staffProfessionalism', label: 'Staff Professionalism: Behavior and helpfulness of the support staff/technicians.' }
                            ]}
                            ratings={formData}
                            onRatingChange={handleRatingChange}
                        />

                        {/* Section IV: Operational Insights */}
                        <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-200 space-y-4">
                            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">IV. Operational Insights</h3>
                            
                            <div>
                                <label className="text-sm font-semibold text-slate-700 ml-1 block mb-2">
                                    What was the one thing that went exceptionally well with the Facility support?
                                </label>
                                <textarea
                                    value={formData.thingWentWell}
                                    onChange={e => handleTextChange('thingWentWell', e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all min-h-[80px]"
                                    placeholder="Share your positive experience..."
                                    required
                                />
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 ml-1 block mb-2">
                                    Were there any last-minute requirements raised during the event? If yes, please specify.
                                </label>
                                <textarea
                                    value={formData.lastMinuteRequirements}
                                    onChange={e => handleTextChange('lastMinuteRequirements', e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all min-h-[80px]"
                                    placeholder="Describe any last-minute changes or requirements..."
                                />
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 ml-1 block mb-2">
                                    What is one area where the Facility/Admin team can improve for your next event?
                                </label>
                                <textarea
                                    value={formData.improvementArea}
                                    onChange={e => handleTextChange('improvementArea', e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all min-h-[80px]"
                                    placeholder="Suggest areas for improvement..."
                                    required
                                />
                            </div>
                        </div>

                        {/* Section V: Summary Comments */}
                        <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-200 space-y-4">
                            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">V. Summary Comments</h3>
                            <textarea
                                value={formData.summaryComments}
                                onChange={e => handleTextChange('summaryComments', e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all min-h-[100px]"
                                placeholder="Any additional comments or feedback..."
                            />
                        </div>

                        {/* Submitter Details */}
                        <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-200">
                            <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">Submitter Information</h3>
                            <div className="grid gap-4 md:grid-cols-2">
                                <Input
                                    label="Your Name"
                                    value={formData.submitterName}
                                    onChange={e => handleTextChange('submitterName', e.target.value)}
                                    readOnly
                                    className="opacity-60 cursor-not-allowed"
                                />
                                <Input
                                    label="Your Email"
                                    type="email"
                                    value={formData.submitterEmail}
                                    onChange={e => handleTextChange('submitterEmail', e.target.value)}
                                    readOnly
                                    className="opacity-60 cursor-not-allowed"
                                />
                            </div>
                            <p className="text-xs text-slate-500 mt-3">Auto-filled from your account. Contact support to update.</p>
                        </div>

                        {/* Submit Button */}
                        <div className="flex justify-end gap-3 pt-4">
                            <Button
                                variant="ghost"
                                type="button"
                                onClick={() => navigate('/team/support')}
                                className="text-slate-500"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="px-8"
                                isLoading={isSubmitting}
                            >
                                Submit Feedback
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};

// Rating Question Component
function RatingSection({ title, questions, ratings, onRatingChange }) {
    return (
        <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-200 space-y-6">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">{title}</h3>
            {questions.map((q, idx) => (
                <div key={q.field} className="space-y-3">
                    <p className="text-sm font-medium text-slate-700">
                        {idx + 1}. {q.label}
                    </p>
                    <div className="flex items-center gap-3 flex-wrap">
                        {[1, 2, 3, 4, 5].map(score => (
                            <button
                                key={score}
                                type="button"
                                onClick={() => onRatingChange(q.field, score)}
                                className={`h-10 w-10 rounded-lg font-bold transition-all transform hover:scale-110 ${
                                    ratings[q.field] === score
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                        : 'bg-white border border-slate-300 text-slate-600 hover:border-blue-500'
                                }`}
                            >
                                {score}
                            </button>
                        ))}
                    </div>
                    <div className="text-xs text-slate-500 flex justify-between">
                        <span>Poor</span>
                        <span>Excellent</span>
                    </div>
                </div>
            ))}
        </div>
    );
}
