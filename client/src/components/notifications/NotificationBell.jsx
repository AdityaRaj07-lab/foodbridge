import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, Clock, ExternalLink } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    // In-app polling every 30 seconds (Section 3 Technology Stack & Section 11)
    const interval = setInterval(() => {
      fetchNotifications(true); // silent poll
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/notifications?limit=10');
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (err) {
      console.error('Failed to poll notifications', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleMarkAsRead = async (id, linkPath) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setIsOpen(false);
      if (linkPath) {
        navigate(linkPath);
      }
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-charcoal-700 hover:text-forest-900 hover:bg-forest-50 transition focus:outline-none"
        aria-label="View notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-black leading-none text-white bg-accent-500 rounded-full animate-pulse shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-charcoal-200 overflow-hidden z-50">
          <div className="p-3.5 bg-forest-950 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bell className="w-4 h-4 text-accent-400" />
              <h4 className="font-bold text-xs uppercase tracking-wider">In-App Notifications</h4>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-[11px] text-accent-300 hover:text-white flex items-center space-x-1 font-semibold"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-charcoal-100">
            {loading && notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-charcoal-500">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-forest-900 mx-auto mb-2" />
                Loading alerts...
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-charcoal-500">
                No notifications yet. Alerts for offers, pickups, and deadlines will appear here.
              </div>
            ) : (
              notifications.map((notif) => {
                const isUnread = !notif.readAt;
                return (
                  <div
                    key={notif.id}
                    onClick={() => handleMarkAsRead(notif.id, notif.linkPath)}
                    className={`p-3.5 cursor-pointer transition hover:bg-forest-50/50 flex items-start space-x-3 ${
                      isUnread ? 'bg-forest-50/30' : 'bg-white'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold truncate ${isUnread ? 'text-forest-950' : 'text-charcoal-800'}`}>
                          {notif.title}
                        </span>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-accent-500 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-charcoal-600 mt-0.5 line-clamp-2">
                        {notif.body}
                      </p>
                      <div className="flex items-center space-x-1 text-[10px] text-charcoal-400 mt-1.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-2.5 bg-charcoal-50 border-t border-charcoal-200 text-center">
            <span className="text-[10px] text-charcoal-500">
              Polled every 30s • FoodBridge does not certify food safety
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
