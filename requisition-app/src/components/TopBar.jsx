import { useState, useEffect, useRef } from 'react';
import { Bell, Search, Check, X, Calendar, FileText, MessageSquare, Settings, LogOut, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/useAuth';
import { FastApi } from '../services/api';
import { cn } from '../lib/utils';
import { MobileNav } from './MobileNav';

export const TopBar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [totalNotifications, setTotalNotifications] = useState(0);
    const [notificationOffset, setNotificationOffset] = useState(0);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [showProfileDropdown, setShowProfileDropdown] = useState(false);
    const dropdownRef = useRef(null);
    const searchRef = useRef(null);
    const profileRef = useRef(null);
    const NOTIFICATIONS_PER_PAGE = 10;
    const isAdmin = user?.role && String(user.role).toUpperCase() === 'ADMIN';
    
    useEffect(() => {
        if (user?.id) {
            fetchNotifications(0);
            const interval = setInterval(() => fetchNotifications(0), 30000);
            return () => clearInterval(interval);
        }
    }, [user?.id]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSearchResults(false);
            }
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setShowProfileDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async (offset = 0) => {
        try {
            const data = await FastApi.getNotifications(user.id, offset, NOTIFICATIONS_PER_PAGE);
            if (offset === 0) {
                // First page - replace all notifications
                setNotifications(data.notifications);
            } else {
                // Load more - append to existing notifications
                setNotifications(prev => [...prev, ...data.notifications]);
            }
            setTotalNotifications(data.total);
            setNotificationOffset(offset + NOTIFICATIONS_PER_PAGE);
            setIsLoadingMore(false);
        } catch (error) {
            // Handle token-related errors
            if (error.code === 'TOKEN_EXPIRED' || (error.status === 401 && error.message.includes('expired'))) {
                console.warn('Auth token expired, logging out');
                await logout();
                navigate('/login');
                return;
            }
            
            // Only log non-401 errors to reduce noise
            if (error.status !== 401) {
                console.error('Failed to fetch notifications:', error.message);
            }
            setIsLoadingMore(false);
        }
    };

    const handleMarkAsRead = async (notificationId) => {
        try {
            await FastApi.markNotificationAsRead(notificationId);
            setNotifications(notifications.map(n => 
                n.id === notificationId ? { ...n, is_read: true } : n
            ));
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await FastApi.markAllNotificationsAsRead(user.id);
            setNotifications(notifications.map(n => ({ ...n, is_read: true })));
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    };

    const handleLoadMoreNotifications = () => {
        setIsLoadingMore(true);
        fetchNotifications(notificationOffset);
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;

    const performSearch = async (query) => {
        if (!query.trim()) {
            setSearchResults([]);
            setShowSearchResults(false);
            return;
        }

        setIsSearching(true);
        try {
            const lowerQuery = query.toLowerCase();

            // Fetch all data in parallel
            const [events, requests, tickets] = await Promise.all([
                FastApi.getEvents().catch(() => []),
                user?.id ? FastApi.getTickets().catch(() => []) : Promise.resolve([]),
                FastApi.getTickets().catch(() => []), // all tickets for admin view
            ]);

            // Filter and categorize results
            const results = [];

            // Search events
            events.forEach(event => {
                if (event.name?.toLowerCase().includes(lowerQuery) || 
                    event.venue?.toLowerCase().includes(lowerQuery)) {
                    results.push({
                        id: `event-${event.id}`,
                        type: 'event',
                        title: event.name,
                        subtitle: `${event.date || 'No date'} • ${event.venue || 'No venue'}`,
                        status: event.status,
                        path: `/team/requests/${event.id}`,
                        icon: Calendar,
                    });
                }
            });

            // Search tickets
            [...tickets].forEach(ticket => {
                if (ticket.subject?.toLowerCase().includes(lowerQuery) || 
                    ticket.category?.toLowerCase().includes(lowerQuery)) {
                    results.push({
                        id: `ticket-${ticket.id}`,
                        type: 'ticket',
                        title: ticket.subject,
                        subtitle: `${ticket.category} • ${ticket.status}`,
                        status: ticket.status,
                        path: isAdmin ? '/admin/support' : '/team/support',
                        icon: MessageSquare,
                    });
                }
            });

            setSearchResults(results.slice(0, 8)); // Limit to 8 results
            setShowSearchResults(results.length > 0);
        } catch (error) {
            console.error('Search failed:', error);
            setSearchResults([]);
        } finally {
            setIsSearching(false);
        }
    };

    const handleSearchChange = (e) => {
        const query = e.target.value;
        setSearchQuery(query);
        performSearch(query);
    };

    const handleSearchKeyDown = (e) => {
        if (e.key === 'Escape') {
            setShowSearchResults(false);
            setSearchQuery('');
            setSearchResults([]);
        }
    };

    const handleSearchResultClick = (path) => {
        setShowSearchResults(false);
        setSearchQuery('');
        setSearchResults([]);
        navigate(path);
    };

    const getNotificationIcon = (type) => {
        switch(type) {
            case 'success': return '✓';
            case 'warning': return '⚠';
            case 'error': return '✕';
            default: return 'ℹ';
        }
    };

    const getNotificationColor = (type) => {
        switch(type) {
            case 'success': return 'text-green-600 bg-green-50 border-green-200';
            case 'warning': return 'text-amber-600 bg-amber-50 border-amber-200';
            case 'error': return 'text-red-600 bg-red-50 border-red-200';
            default: return 'text-blue-600 bg-blue-50 border-blue-200';
        }
    };
    
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/60 backdrop-blur-md px-4 sm:px-6">
            <div className="flex items-center gap-4">
                <MobileNav />
                 <h2 className="text-lg font-semibold text-slate-800">
                    {isAdmin ? 'Management Console' : 'Team Workspace'}
                </h2>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="relative hidden md:block" ref={searchRef}>
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input 
                        type="text"
                        placeholder="Search events, tickets..."
                        value={searchQuery}
                        onChange={handleSearchChange}
                        onKeyDown={handleSearchKeyDown}
                        onFocus={() => searchQuery && performSearch(searchQuery)}
                        className="h-9 w-64 rounded-lg bg-slate-100 border border-slate-200 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all font-sans"
                        aria-label="Search events and tickets"
                    />

                    {/* Search Results Dropdown */}
                    {showSearchResults && (
                        <div className="absolute top-full left-0 right-0 z-50 mt-2 rounded-lg border border-slate-200 bg-white shadow-2xl animate-in slide-in-from-top-2 fade-in duration-200">
                            {isSearching ? (
                                <div className="px-4 py-8 text-center text-sm text-slate-500">
                                    <div className="inline-block animate-spin">⟳</div> Searching...
                                </div>
                            ) : searchResults.length > 0 ? (
                                <div className="flex-1 overflow-y-auto">
                                    {/* Events section */}
                                    {searchResults.some(r => r.type === 'event') && (
                                        <>
                                            <div className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-500 bg-slate-50 sticky top-0">
                                                Events
                                            </div>
                                            {searchResults.filter(r => r.type === 'event').map(result => (
                                                <button
                                                    key={result.id}
                                                    onClick={() => handleSearchResultClick(result.path)}
                                                    className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 focus:outline-none focus:bg-blue-50"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <Calendar className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-medium text-slate-900 truncate">{result.title}</p>
                                                            <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </>
                                    )}

                                    {/* Tickets section */}
                                    {searchResults.some(r => r.type === 'ticket') && (
                                        <>
                                            <div className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-500 bg-slate-50 sticky top-0">
                                                Support Tickets
                                            </div>
                                            {searchResults.filter(r => r.type === 'ticket').map(result => (
                                                <button
                                                    key={result.id}
                                                    onClick={() => handleSearchResultClick(result.path)}
                                                    className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 focus:outline-none focus:bg-blue-50"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <MessageSquare className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-medium text-slate-900 truncate">{result.title}</p>
                                                            <p className="text-xs text-slate-500 truncate">{result.subtitle}</p>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </>
                                    )}
                                </div>
                            ) : (
                                <div className="px-4 py-6 text-center text-sm text-slate-500">
                                    No results found for "{searchQuery}"
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="h-6 w-px bg-slate-200" />

                <div className="relative" ref={dropdownRef}>
                    <button 
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                        <Bell className="h-5 w-5" />
                        {unreadCount > 0 && (
                            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white ring-2 ring-white">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="fixed md:absolute bottom-0 md:bottom-auto right-0 md:right-0 md:top-full z-50 md:mt-2 w-full md:w-96 md:max-w-sm h-screen md:h-auto max-h-screen md:max-h-96 md:rounded-xl rounded-t-xl border border-slate-200 bg-white shadow-2xl animate-in slide-in-from-top-2 fade-in duration-200 flex flex-col">
                            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 p-4 bg-white md:bg-transparent">
                                <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                                {unreadCount > 0 && (
                                    <button
                                        onClick={handleMarkAllAsRead}
                                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                                    >
                                        Mark all as read
                                    </button>
                                )}
                            </div>
                            
                            <div className="flex-1 overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-slate-500">
                                        No notifications yet
                                    </div>
                                ) : (
                                    notifications.map(notification => (
                                        <div
                                            key={notification.id}
                                            className={cn(
                                                "border-b border-slate-100 p-4 hover:bg-slate-50 transition-colors",
                                                !notification.is_read && "bg-blue-50/30"
                                            )}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={cn(
                                                    "h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                                                    getNotificationColor(notification.type)
                                                )}>
                                                    {getNotificationIcon(notification.type)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h4 className="text-sm font-semibold text-slate-900">
                                                            {notification.title}
                                                        </h4>
                                                        {!notification.is_read && (
                                                            <button
                                                                onClick={() => handleMarkAsRead(notification.id)}
                                                                className="text-blue-600 hover:text-blue-700 shrink-0"
                                                                title="Mark as read"
                                                            >
                                                                <Check className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                                        {notification.message}
                                                    </p>
                                                    <p className="text-xs text-slate-400 mt-1">
                                                        {new Date(notification.created_at).toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                                {notifications.length > 0 && notifications.length < totalNotifications && (
                                    <div className="border-t border-slate-100 p-4 text-center">
                                        <button
                                            onClick={handleLoadMoreNotifications}
                                            disabled={isLoadingMore}
                                            className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                                        >
                                            {isLoadingMore ? 'Loading...' : `Load More (${totalNotifications - notifications.length} more)`}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                
                <div className="flex items-center gap-3 pl-2 relative" ref={profileRef}>
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
                        <p className="text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <button
                        onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                        className="relative h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-sm font-bold text-white shadow-md shadow-blue-500/20 ring-2 ring-white hover:ring-blue-400 transition-all cursor-pointer"
                        title="Profile menu"
                    >
                        {user?.name?.charAt(0).toUpperCase()}
                    </button>

                    {showProfileDropdown && (
                        <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="p-3 border-b border-slate-100">
                                <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                                <p className="text-xs text-slate-500">{user?.email}</p>
                            </div>
                            <div className="py-2">
                                {isAdmin && (
                                    <button
                                        onClick={() => {
                                            navigate('/admin/settings');
                                            setShowProfileDropdown(false);
                                        }}
                                        className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                                    >
                                        <Settings className="h-4 w-4" />
                                        Settings
                                    </button>
                                )}
                                <button
                                    onClick={() => {
                                        setShowProfileDropdown(false);
                                        logout();
                                    }}
                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-600 transition-colors"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};
