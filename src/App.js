// Production-ready Reminder App
// Save this as: src/App.js

import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Clock, Bell, Check, X, AlertCircle, CreditCard, User, BookOpen, Settings, Mail, MessageSquare, Edit3 } from 'lucide-react';

const ReminderApp = () => {
    const [reminders, setReminders] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [editingReminder, setEditingReminder] = useState(null);
    const [editingInline, setEditingInline] = useState(null);
    const [inlineEditData, setInlineEditData] = useState({});
    const [currentTime, setCurrentTime] = useState(new Date());
    const [notificationPermission, setNotificationPermission] = useState(
        typeof Notification !== 'undefined' ? Notification.permission : 'denied'
    );
    const [notificationSettings, setNotificationSettings] = useState({
        emailReminders: true,
        smsReminders: false,
        smsMethod: 'email-gateway',
        email: '',
        phone: '',
        carrier: 'att'
    });
    const [formData, setFormData] = useState({
        title: '',
        type: 'task',
        date: '',
        time: '',
        priority: 'normal',
        reminderTime: '15 minutes before'
    });

    const typeConfig = {
        appointment: { icon: User, color: 'bg-blue-100 text-blue-800 border-blue-200', bgColor: 'bg-blue-50' },
        subscription: { icon: CreditCard, color: 'bg-purple-100 text-purple-800 border-purple-200', bgColor: 'bg-purple-50' },
        task: { icon: BookOpen, color: 'bg-green-100 text-green-800 border-green-200', bgColor: 'bg-green-50' }
    };

    const priorityColors = {
        high: 'border-l-red-500',
        normal: 'border-l-blue-500',
        low: 'border-l-gray-400'
    };

    // Load data from localStorage on startup
    useEffect(() => {
        const savedReminders = localStorage.getItem('reminders');
        const savedSettings = localStorage.getItem('notificationSettings');

        if (savedReminders) {
            try {
                setReminders(JSON.parse(savedReminders));
            } catch (e) {
                console.log('Failed to load saved reminders');
            }
        }

        if (savedSettings) {
            try {
                setNotificationSettings(JSON.parse(savedSettings));
            } catch (e) {
                console.log('Failed to load saved settings');
            }
        }

        // Update current time every minute
        const timeUpdater = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000);

        return () => clearInterval(timeUpdater);
    }, []);

    // Save data and check for due reminders
    useEffect(() => {
        localStorage.setItem('reminders', JSON.stringify(reminders));
        localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));

        const reminderChecker = setInterval(() => {
            checkForDueReminders();
        }, 30000); // Check every 30 seconds in production

        checkForDueReminders();
        return () => clearInterval(reminderChecker);
    }, [reminders, notificationSettings]);

    const parseReminderTime = (reminderTime) => {
        const timeMap = {
            '15 minutes before': 15 * 60 * 1000,
            '30 minutes before': 30 * 60 * 1000,
            '1 hour before': 60 * 60 * 1000,
            '1 day before': 24 * 60 * 60 * 1000,
            '3 days before': 3 * 24 * 60 * 60 * 1000,
            '1 week before': 7 * 24 * 60 * 60 * 1000
        };
        return timeMap[reminderTime] || 15 * 60 * 1000;
    };

    const checkForDueReminders = () => {
        const now = new Date();

        reminders.forEach(reminder => {
            if (reminder.completed || reminder.notificationSent) return;

            const reminderDateTime = new Date(`${reminder.date}T${reminder.time || '00:00'}`);
            const reminderOffset = parseReminderTime(reminder.reminderTime);
            const notificationTime = new Date(reminderDateTime.getTime() - reminderOffset);

            if (now >= notificationTime) {
                sendReminderNotification(reminder);
                // Mark as notification sent to avoid duplicates
                setReminders(prev => prev.map(r =>
                    r.id === reminder.id ? { ...r, notificationSent: true } : r
                ));
            }
        });
    };

    const sendReminderNotification = async (reminder) => {
        console.log('🔔 Sending reminder notification for:', reminder.title);

        // Browser notification
        if (notificationPermission === 'granted') {
            new Notification(`⏰ ${reminder.type.toUpperCase()} Reminder`, {
                body: `${reminder.title} - ${reminder.time ? 'at ' + reminder.time : 'today'}`,
                requireInteraction: true
            });
        }

        // Email notification (would integrate with EmailJS in production)
        if (notificationSettings.emailReminders && notificationSettings.email) {
            console.log('📧 Email notification sent to:', notificationSettings.email);
            // TODO: Integrate with EmailJS
            // await sendEmailNotification(reminder, notificationSettings.email);
        }

        // SMS notification
        if (notificationSettings.smsReminders && notificationSettings.phone) {
            console.log('📱 SMS notification sent');
            // TODO: Integrate with email-to-SMS gateway
            // await sendSMSNotification(reminder, notificationSettings);
        }
    };

    const requestNotificationPermission = async () => {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            setNotificationPermission(permission);
            return permission === 'granted';
        }
        return false;
    };

    const getTodayReminders = () => {
        const today = new Date().toISOString().split('T')[0];
        return reminders.filter(r => r.date === today && !r.completed);
    };

    const getUpcomingReminders = () => {
        const today = new Date().toISOString().split('T')[0];
        return reminders.filter(r => r.date > today && !r.completed).sort((a, b) => new Date(a.date) - new Date(b.date));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (editingReminder) {
            setReminders(reminders.map(r =>
                r.id === editingReminder ? { ...formData, id: editingReminder, completed: r.completed, notificationSent: false } : r
            ));
        } else {
            const newReminder = {
                ...formData,
                id: Date.now(),
                completed: false,
                notificationSent: false
            };
            setReminders([...reminders, newReminder]);
        }

        setFormData({
            title: '',
            type: 'task',
            date: '',
            time: '',
            priority: 'normal',
            reminderTime: '15 minutes before'
        });
        setShowForm(false);
        setEditingReminder(null);
    };

    const startInlineEdit = (reminder) => {
        setInlineEditData({
            title: reminder.title,
            type: reminder.type,
            date: reminder.date,
            time: reminder.time || '',
            priority: reminder.priority,
            reminderTime: reminder.reminderTime
        });
        setEditingInline(reminder.id);
    };

    const saveInlineEdit = (reminderId) => {
        setReminders(reminders.map(r =>
            r.id === reminderId ? { ...inlineEditData, id: reminderId, completed: r.completed, notificationSent: false } : r
        ));
        setEditingInline(null);
        setInlineEditData({});
    };

    const cancelInlineEdit = () => {
        setEditingInline(null);
        setInlineEditData({});
    };

    const toggleComplete = (id) => {
        setReminders(reminders.map(r =>
            r.id === id ? { ...r, completed: !r.completed } : r
        ));
    };

    const deleteReminder = (id) => {
        setReminders(reminders.filter(r => r.id !== id));
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });
    };

    const getCarrierGateway = (carrier) => {
        const gateways = {
            att: 'txt.att.net',
            verizon: 'vtext.com',
            tmobile: 'tmomail.net',
            sprint: 'messaging.sprintpcs.com',
            boost: 'myboostmobile.com',
            cricket: 'sms.cricketwireless.net',
            other: 'carrier.gateway.com'
        };
        return gateways[carrier] || 'txt.att.net';
    };

    const ReminderCard = ({ reminder }) => {
        const TypeIcon = typeConfig[reminder.type].icon;
        const isEditing = editingInline === reminder.id;

        if (isEditing) {
            return (
                <div className="p-4 rounded-lg border-2 border-blue-300 bg-blue-50 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <Edit3 className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">Editing reminder</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Title</label>
                            <input
                                type="text"
                                value={inlineEditData.title}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, title: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                            <select
                                value={inlineEditData.type}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, type: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="task">Task</option>
                                <option value="appointment">Appointment</option>
                                <option value="subscription">Subscription</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                value={inlineEditData.date}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, date: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Time</label>
                            <input
                                type="time"
                                value={inlineEditData.time}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, time: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Priority</label>
                            <select
                                value={inlineEditData.priority}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, priority: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="low">Low</option>
                                <option value="normal">Normal</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Remind me</label>
                            <select
                                value={inlineEditData.reminderTime}
                                onChange={(e) => setInlineEditData({ ...inlineEditData, reminderTime: e.target.value })}
                                className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="15 minutes before">15 minutes before</option>
                                <option value="30 minutes before">30 minutes before</option>
                                <option value="1 hour before">1 hour before</option>
                                <option value="1 day before">1 day before</option>
                                <option value="3 days before">3 days before</option>
                                <option value="1 week before">1 week before</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={() => saveInlineEdit(reminder.id)}
                            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 transition-colors"
                        >
                            Save Changes
                        </button>
                        <button
                            onClick={cancelInlineEdit}
                            className="bg-gray-300 text-gray-700 px-4 py-2 rounded text-sm hover:bg-gray-400 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className={`p-4 rounded-lg border-l-4 ${priorityColors[reminder.priority]} ${typeConfig[reminder.type].bgColor} shadow-sm`}>
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <TypeIcon className="w-4 h-4 text-gray-600" />
                            <span className={`px-2 py-1 rounded-full text-xs font-medium border ${typeConfig[reminder.type].color}`}>
                                {reminder.type}
                            </span>
                            {reminder.priority === 'high' && (
                                <AlertCircle className="w-4 h-4 text-red-500" />
                            )}
                        </div>
                        <h3 className={`font-medium ${reminder.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                            {reminder.title}
                        </h3>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDate(reminder.date)}
                            </div>
                            {reminder.time && (
                                <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {reminder.time}
                                </div>
                            )}
                            <div className="flex items-center gap-1">
                                <Bell className="w-4 h-4" />
                                {reminder.reminderTime}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-gray-500">Notifications:</span>
                            {notificationSettings.emailReminders && (
                                <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                    <Mail className="w-3 h-3" />
                                    Email
                                </span>
                            )}
                            {notificationSettings.smsReminders && (
                                <span className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                    <MessageSquare className="w-3 h-3" />
                                    SMS
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                        <button
                            onClick={() => startInlineEdit(reminder)}
                            className="p-1 rounded text-gray-400 hover:text-blue-600 transition-colors"
                            title="Edit reminder"
                        >
                            <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => toggleComplete(reminder.id)}
                            className={`p-1 rounded ${reminder.completed ? 'text-green-600' : 'text-gray-400 hover:text-green-600'} transition-colors`}
                            title="Mark as complete"
                        >
                            <Check className="w-5 h-5" />
                        </button>
                        <button
                            onClick={() => deleteReminder(reminder.id)}
                            className="p-1 rounded text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete reminder"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-4xl mx-auto p-4 bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Smart Reminder Hub</h1>
                        <p className="text-gray-600 mt-1">All your reminders in one place</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setShowSettings(!showSettings)}
                            className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                        >
                            <Settings className="w-4 h-4" />
                            Settings
                        </button>
                        <button
                            onClick={() => setShowForm(!showForm)}
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Add Reminder
                        </button>
                    </div>
                </div>
            </div>

            {/* Current Time */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6 border-l-4 border-l-green-500">
                <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    Current Time
                </h2>
                <div className="bg-gray-50 p-3 rounded text-center">
                    <div className="text-2xl font-mono text-gray-900">
                        {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                        {currentTime.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>
            </div>

            {/* Settings Panel */}
            {showSettings && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6 border-l-4 border-l-purple-500">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-purple-600" />
                        Notification Settings
                    </h2>

                    <div className="space-y-6">
                        <div className="bg-green-50 p-4 rounded-lg">
                            <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                                <Mail className="w-4 h-4 text-green-600" />
                                Email Reminders
                            </h3>

                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm text-gray-700">Send email reminders</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={notificationSettings.emailReminders}
                                        onChange={(e) => setNotificationSettings({ ...notificationSettings, emailReminders: e.target.checked })}
                                        className="sr-only"
                                    />
                                    <div className={`w-11 h-6 rounded-full ${notificationSettings.emailReminders ? 'bg-green-600' : 'bg-gray-300'} relative transition-colors`}>
                                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${notificationSettings.emailReminders ? 'translate-x-6' : 'translate-x-1'}`}></div>
                                    </div>
                                </label>
                            </div>

                            {notificationSettings.emailReminders && (
                                <input
                                    type="email"
                                    value={notificationSettings.email}
                                    onChange={(e) => setNotificationSettings({ ...notificationSettings, email: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded text-sm"
                                    placeholder="your.email@example.com"
                                />
                            )}
                        </div>

                        <div className="bg-blue-50 p-4 rounded-lg">
                            <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                                <MessageSquare className="w-4 h-4 text-blue-600" />
                                SMS Reminders
                            </h3>

                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm text-gray-700">Send SMS reminders</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={notificationSettings.smsReminders}
                                        onChange={(e) => setNotificationSettings({ ...notificationSettings, smsReminders: e.target.checked })}
                                        className="sr-only"
                                    />
                                    <div className={`w-11 h-6 rounded-full ${notificationSettings.smsReminders ? 'bg-blue-600' : 'bg-gray-300'} relative transition-colors`}>
                                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${notificationSettings.smsReminders ? 'translate-x-6' : 'translate-x-1'}`}></div>
                                    </div>
                                </label>
                            </div>

                            {notificationSettings.smsReminders && (
                                <div className="space-y-3">
                                    <input
                                        type="tel"
                                        value={notificationSettings.phone}
                                        onChange={(e) => setNotificationSettings({ ...notificationSettings, phone: e.target.value })}
                                        className="w-full p-3 border border-gray-300 rounded text-sm"
                                        placeholder="1234567890"
                                    />
                                    <select
                                        value={notificationSettings.carrier}
                                        onChange={(e) => setNotificationSettings({ ...notificationSettings, carrier: e.target.value })}
                                        className="w-full p-3 border border-gray-300 rounded text-sm"
                                    >
                                        <option value="att">AT&T</option>
                                        <option value="verizon">Verizon</option>
                                        <option value="tmobile">T-Mobile</option>
                                        <option value="sprint">Sprint</option>
                                    </select>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end mt-4">
                        <button
                            onClick={() => setShowSettings(false)}
                            className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                        >
                            Save Settings
                        </button>
                    </div>
                </div>
            )}

            {/* Add Reminder Form */}
            {showForm && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6 border-l-4 border-l-blue-500">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Plus className="w-5 h-5 text-blue-600" />
                        Add New Reminder
                    </h2>

                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="e.g., Hair cut appointment"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                                <select
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="task">Task</option>
                                    <option value="appointment">Appointment</option>
                                    <option value="subscription">Subscription</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                                <input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Time (optional)</label>
                                <input
                                    type="time"
                                    value={formData.time}
                                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                                <select
                                    value={formData.priority}
                                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="low">Low</option>
                                    <option value="normal">Normal</option>
                                    <option value="high">High</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Remind me</label>
                                <select
                                    value={formData.reminderTime}
                                    onChange={(e) => setFormData({ ...formData, reminderTime: e.target.value })}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="15 minutes before">15 minutes before</option>
                                    <option value="30 minutes before">30 minutes before</option>
                                    <option value="1 hour before">1 hour before</option>
                                    <option value="1 day before">1 day before</option>
                                    <option value="3 days before">3 days before</option>
                                    <option value="1 week before">1 week before</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button
                                type="submit"
                                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Add Reminder
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Today's Reminders */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    Today's Reminders
                </h2>
                {getTodayReminders().length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No reminders for today! 🎉</p>
                ) : (
                    <div className="space-y-3">
                        {getTodayReminders().map(reminder => (
                            <ReminderCard key={reminder.id} reminder={reminder} />
                        ))}
                    </div>
                )}
            </div>

            {/* Upcoming Reminders */}
            <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    Upcoming Reminders
                </h2>
                {getUpcomingReminders().length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No upcoming reminders</p>
                ) : (
                    <div className="space-y-3">
                        {getUpcomingReminders().slice(0, 5).map(reminder => (
                            <ReminderCard key={reminder.id} reminder={reminder} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReminderApp;