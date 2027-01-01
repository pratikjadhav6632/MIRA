import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { 
  Bell, 
  Plus, 
  Trash2, 
  Edit3,
  CheckCircle2, 
  Circle, 
  Clock, 
  Calendar, 
  Send, 
  Loader2, 
  Sparkles, 
  Search, 
  Filter, 
  AlertCircle,
  Check,
  X,
  Video,
  ExternalLink,
  RefreshCw,
  Unlink,
  Link as LinkIcon,
  Users,
  MapPin,
  Mail,
  UserPlus
} from "lucide-react";
import { 
  getReminders, 
  createReminder, 
  updateReminder, 
  deleteReminder, 
  testPushNotification 
} from "../api/reminderService";
import {
  getCalendarAuthUrl,
  getCalendarStatus,
  getCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  disconnectCalendar,
} from "../api/calendarService";
import { requestNotificationPermissionAndGetToken } from "../config/firebase";
import toast from "react-hot-toast";

export default function Reminders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [reminders, setReminders] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarStatus, setCalendarStatus] = useState({ connected: false, calendarEmail: null });
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming"); // "upcoming", "past", "all"
  
  // Create / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDateTime, setStartDateTime] = useState("");
  const [endDateTime, setEndDateTime] = useState("");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState("medium");
  const [attendees, setAttendees] = useState([]);
  const [guestInput, setGuestInput] = useState("");
  const [syncWithGoogle, setSyncWithGoogle] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTestingPush, setIsTestingPush] = useState(false);

  useEffect(() => {
    // Check for OAuth return parameters
    const calendarParam = searchParams.get("calendar");
    const calendarError = searchParams.get("calendar_error");

    if (calendarParam === "connected") {
      toast.success("Google Calendar connected successfully! 📅");
      searchParams.delete("calendar");
      setSearchParams(searchParams);
    } else if (calendarError) {
      toast.error(`Google Calendar connection failed: ${calendarError}`);
      searchParams.delete("calendar_error");
      setSearchParams(searchParams);
    }

    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    await Promise.all([fetchReminders(), checkCalendarStatus()]);
    setIsLoading(false);
  };

  const fetchReminders = async () => {
    try {
      const res = await getReminders();
      if (res.success) {
        setReminders(res.data || []);
      }
    } catch (error) {
      console.error("Failed to load reminders:", error);
    }
  };

  const checkCalendarStatus = async () => {
    try {
      const res = await getCalendarStatus();
      if (res.success) {
        setCalendarStatus(res);
        if (res.connected) {
          fetchGoogleEvents();
        }
      }
    } catch (error) {
      console.error("Failed to fetch calendar status:", error);
    }
  };

  const fetchGoogleEvents = async () => {
    setIsSyncingCalendar(true);
    try {
      const res = await getCalendarEvents();
      if (res.success && res.events) {
        setCalendarEvents(res.events);
      }
    } catch (error) {
      console.error("Failed to fetch Google Calendar events:", error);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  const handleConnectCalendar = async () => {
    try {
      const res = await getCalendarAuthUrl();
      if (res.success && res.authUrl) {
        window.location.href = res.authUrl;
      }
    } catch (error) {
      console.error("Failed to start calendar auth:", error);
      toast.error("Failed to initiate Google Calendar connection");
    }
  };

  const handleDisconnectCalendar = async () => {
    if (!window.confirm("Are you sure you want to disconnect Google Calendar?")) return;
    try {
      const res = await disconnectCalendar();
      if (res.success) {
        setCalendarStatus({ connected: false, calendarEmail: null });
        setCalendarEvents([]);
        toast.success("Google Calendar disconnected.");
      }
    } catch (error) {
      console.error("Failed to disconnect calendar:", error);
      toast.error("Failed to disconnect calendar");
    }
  };

  // Open Modal for New Event/Reminder
  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setEditingItem(null);
    setTitle("");
    setDescription("");
    setLocation("");
    setAttendees([]);
    setGuestInput("");
    setPriority("medium");
    setSyncWithGoogle(calendarStatus.connected);

    // Default start to next hour
    const d = new Date(Date.now() + 60 * 60000);
    d.setMinutes(0, 0, 0);
    const endD = new Date(d.getTime() + 30 * 60000);
    setStartDateTime(formatToLocalInput(d));
    setEndDateTime(formatToLocalInput(endD));

    setShowModal(true);
  };

  // Open Modal to Edit Event or Reminder
  const handleOpenEditModal = (item) => {
    setIsEditing(true);
    setEditingItem(item);
    setTitle(item.title || "");
    setDescription(item.description || "");
    setLocation(item.location || "");
    setPriority(item.priority || "medium");
    setAttendees(item.attendees ? item.attendees.map(a => typeof a === 'string' ? a : a.email) : []);
    setGuestInput("");

    const startDate = new Date(item.dueAt);
    setStartDateTime(formatToLocalInput(startDate));

    const endDate = item.endAt ? new Date(item.endAt) : new Date(startDate.getTime() + 30 * 60000);
    setEndDateTime(formatToLocalInput(endDate));

    setSyncWithGoogle(item.source === "google_calendar");
    setShowModal(true);
  };

  const formatToLocalInput = (date) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  // Add Guest Email Tag
  const handleAddGuest = (e) => {
    if (e) e.preventDefault();
    const email = guestInput.trim().toLowerCase();
    if (!email) return;

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (attendees.includes(email)) {
      toast.error("Guest email already added.");
      return;
    }

    setAttendees([...attendees, email]);
    setGuestInput("");
  };

  const handleRemoveGuest = (emailToRemove) => {
    setAttendees(attendees.filter(e => e !== emailToRemove));
  };

  // Submit Create or Edit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startDateTime) {
      toast.error("Please provide a title and start date/time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const startIso = new Date(startDateTime).toISOString();
      const endIso = endDateTime ? new Date(endDateTime).toISOString() : new Date(new Date(startDateTime).getTime() + 30 * 60000).toISOString();

      if (isEditing && editingItem) {
        if (editingItem.source === "google_calendar") {
          // Extract Google event ID (remove 'gcal-' prefix if present)
          const rawId = editingItem.rawId || editingItem._id.replace("gcal-", "");
          const res = await updateCalendarEvent(rawId, {
            summary: title.trim(),
            description: description.trim(),
            startDateTime: startIso,
            endDateTime: endIso,
            location: location.trim(),
            attendees: attendees,
          });

          if (res.success) {
            toast.success("Google Calendar meeting updated! 📅");
            fetchGoogleEvents();
          }
        } else {
          // Local Reminder Update
          const res = await updateReminder(editingItem._id, {
            title: title.trim(),
            description: description.trim(),
            dueAt: startIso,
            priority,
          });

          if (res.success) {
            toast.success("Reminder updated! ⏰");
            fetchReminders();
          }
        }
      } else {
        // Create Flow
        if (syncWithGoogle && calendarStatus.connected) {
          const res = await createCalendarEvent({
            summary: title.trim(),
            description: description.trim(),
            startDateTime: startIso,
            endDateTime: endIso,
            location: location.trim(),
            attendees: attendees,
          });

          if (res.success) {
            toast.success("Meeting scheduled & saved to Google Calendar! 📅");
            fetchGoogleEvents();
            fetchReminders();
          }
        } else {
          const res = await createReminder({
            title: title.trim(),
            description: description.trim(),
            dueAt: startIso,
            priority,
          });

          if (res.success) {
            toast.success("Reminder scheduled successfully! ⏰");
            fetchReminders();
          }
        }
      }

      setShowModal(false);
    } catch (error) {
      console.error("Failed to save event:", error);
      toast.error(error.response?.data?.message || "Failed to save schedule");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDone = async (reminder) => {
    const newStatus = reminder.status === "completed" ? "pending" : "completed";
    try {
      await updateReminder(reminder._id, { status: newStatus });
      toast.success(newStatus === "completed" ? "Reminder marked as completed! ✓" : "Reminder restored to upcoming");
      fetchReminders();
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update reminder status");
    }
  };

  const handleDeleteItem = async (item) => {
    const isGCal = item.source === "google_calendar";
    const confirmMsg = isGCal
      ? `Are you sure you want to cancel and delete "${item.title}" from your Google Calendar?`
      : `Are you sure you want to delete "${item.title}"?`;

    if (!window.confirm(confirmMsg)) return;

    try {
      if (isGCal) {
        const rawId = item.rawId || item._id.replace("gcal-", "");
        await deleteCalendarEvent(rawId);
        toast.success("Meeting deleted from Google Calendar.");
        setCalendarEvents((prev) => prev.filter((e) => e.id !== rawId));
      } else {
        await deleteReminder(item._id);
        toast.success("Reminder deleted");
        setReminders((prev) => prev.filter((r) => r._id !== item._id));
      }
    } catch (error) {
      console.error("Failed to delete item:", error);
      toast.error(error.response?.data?.message || "Failed to delete item");
    }
  };

  const handleTestPush = async () => {
    setIsTestingPush(true);
    try {
      await requestNotificationPermissionAndGetToken();
      const res = await testPushNotification();
      if (res.success) {
        toast.success("Push notification dispatched via FCM! 🔔 Check your screen.");
      } else {
        toast.error(res.message || "Notification sent with warning. Ensure browser notifications are enabled.");
      }
    } catch (error) {
      console.error("Failed to test push:", error);
      toast.error("Failed to trigger test notification.");
    } finally {
      setIsTestingPush(false);
    }
  };

  const setQuickTime = (minutes) => {
    const d = new Date(Date.now() + minutes * 60000);
    setStartDateTime(formatToLocalInput(d));
    setEndDateTime(formatToLocalInput(new Date(d.getTime() + 30 * 60000)));
  };

  // Combine and sort reminders and Google Calendar events
  const now = Date.now();

  const formattedCalendarEvents = calendarEvents.map((evt) => ({
    _id: `gcal-${evt.id}`,
    rawId: evt.id,
    title: evt.title,
    description: evt.description,
    location: evt.location,
    dueAt: evt.start,
    endAt: evt.end,
    attendees: evt.attendees || [],
    priority: "high",
    status: new Date(evt.end || evt.start).getTime() < now ? "completed" : "pending",
    category: "google_calendar",
    hangoutLink: evt.hangoutLink,
    htmlLink: evt.htmlLink,
    source: "google_calendar",
  }));

  const allCombinedItems = [...reminders, ...formattedCalendarEvents].sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
  );

  const upcomingList = allCombinedItems.filter((r) => r.status === "pending" && new Date(r.dueAt).getTime() >= now);
  const pastList = allCombinedItems.filter((r) => r.status === "completed" || r.status === "sent" || (r.status === "pending" && new Date(r.dueAt).getTime() < now));

  const displayList = allCombinedItems.filter((r) => {
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (r.attendees && r.attendees.some(a => (typeof a === 'string' ? a : a.email).toLowerCase().includes(searchQuery.toLowerCase())));
    if (!matchesSearch) return false;

    const isPast = r.status === "completed" || r.status === "sent" || (r.status === "pending" && new Date(r.dueAt).getTime() < now);

    if (activeTab === "upcoming") return !isPast;
    if (activeTab === "past") return isPast;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-300 pb-16">
      
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-primary-200 pb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <Bell size={20} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-bold text-white">Reminders & Calendar</h1>
          </div>
          <p className="text-zinc-400 text-xs sm:text-sm">
            Exact-time push notifications, Google Calendar synchronization, and meeting management.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleTestPush}
            disabled={isTestingPush}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl text-xs font-medium text-zinc-200 hover:text-white transition-all cursor-pointer shadow-sm disabled:opacity-50"
            title="Dispatch a test push notification to this PC"
          >
            {isTestingPush ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            <span>Test Push</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 bg-white text-black font-semibold rounded-xl text-xs sm:text-sm hover:bg-zinc-200 transition-all cursor-pointer shadow-md"
          >
            <Plus size={16} />
            <span>Schedule Meeting / Reminder</span>
          </button>
        </div>
      </div>

      {/* Google Calendar Connection Card */}
      <div className="bg-gradient-to-r from-[#171717] to-[#121212] border border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg relative overflow-hidden">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1 z-10">
          <div className="p-3 bg-zinc-900 border border-zinc-700/80 rounded-2xl text-blue-400 shrink-0 shadow-inner">
            <Calendar size={24} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-base font-bold text-white">Google Calendar Integration</h3>
              {calendarStatus.connected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Connected
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700">
                  Not Connected
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {calendarStatus.connected
                ? `Syncing live meetings with ${calendarStatus.calendarEmail || "Google Account"}. Edit, add guests, and delete meetings with full Google Calendar sync.`
                : "Connect your Google Calendar to automatically sync meetings, add guests, and schedule via MIRA Voice & Chat AI."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 z-10 w-full md:w-auto justify-end">
          {calendarStatus.connected ? (
            <>
              <button
                onClick={fetchGoogleEvents}
                disabled={isSyncingCalendar}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl text-xs font-medium text-zinc-200 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                title="Sync latest events from Google Calendar"
              >
                <RefreshCw size={13} className={isSyncingCalendar ? "animate-spin" : ""} />
                <span>{isSyncingCalendar ? "Syncing..." : "Sync Now"}</span>
              </button>
              <button
                onClick={handleDisconnectCalendar}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-medium transition-all cursor-pointer"
                title="Disconnect Google Calendar"
              >
                <Unlink size={13} />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              onClick={handleConnectCalendar}
              className="flex items-center gap-2 px-4 py-2 bg-white text-black hover:bg-zinc-200 font-semibold rounded-xl text-xs sm:text-sm transition-all cursor-pointer shadow-md"
            >
              <LinkIcon size={14} />
              <span>Connect Google Calendar</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-bg-200 border border-primary-200 p-4 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider">Upcoming Events</p>
            <h3 className="text-2xl font-bold font-heading text-white mt-0.5">{upcomingList.length}</h3>
          </div>
          <div className="p-3 bg-zinc-800/80 rounded-xl text-zinc-300 border border-zinc-700">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-bg-200 border border-primary-200 p-4 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider">Past / Completed</p>
            <h3 className="text-2xl font-bold font-heading text-zinc-400 mt-0.5">{pastList.length}</h3>
          </div>
          <div className="p-3 bg-zinc-800/80 rounded-xl text-zinc-400 border border-zinc-700">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-bg-200 border border-primary-200 p-4 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-zinc-400 font-medium uppercase tracking-wider">Push Notification Engine</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-semibold text-white">Active</span>
            </div>
          </div>
          <div className="p-3 bg-zinc-800/80 rounded-xl text-emerald-400 border border-zinc-700">
            <Sparkles size={20} />
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-bg-200 p-2 rounded-2xl border border-primary-200">
        <div className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 text-xs">
          <button
            onClick={() => setActiveTab("upcoming")}
            className={`px-4 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === "upcoming"
                ? "bg-zinc-800 text-white shadow-sm font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Upcoming ({upcomingList.length})
          </button>

          <button
            onClick={() => setActiveTab("past")}
            className={`px-4 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === "past"
                ? "bg-zinc-800 text-white shadow-sm font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Past & Completed ({pastList.length})
          </button>

          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === "all"
                ? "bg-zinc-800 text-white shadow-sm font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            All ({allCombinedItems.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search meetings, guests, notes..."
            className="w-full bg-zinc-900 border border-zinc-800 focus:border-zinc-600 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Reminders & Calendar Events List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-zinc-500 mb-2" />
          <p className="text-xs text-zinc-400">Loading schedule & reminders...</p>
        </div>
      ) : displayList.length === 0 ? (
        <div className="text-center py-16 px-4 bg-bg-200 border border-dashed border-zinc-800 rounded-3xl">
          <Bell className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white">No events found</h3>
          <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
            {activeTab === "upcoming" 
              ? "You're all caught up! Click '+ Schedule Meeting' or speak to MIRA in Voice/Chat."
              : "No completed or past reminders recorded yet."}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-white text-black text-xs font-semibold rounded-xl hover:bg-zinc-200 transition-all cursor-pointer shadow"
          >
            <Plus size={14} />
            <span>Create First Schedule</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {displayList.map((item) => {
            const isGCal = item.source === "google_calendar";
            const isCompleted = item.status === "completed";
            const isSent = item.status === "sent";
            const isOverdue = new Date(item.dueAt).getTime() < now && item.status === "pending";

            return (
              <div
                key={item._id}
                className={`flex items-start justify-between p-4 sm:p-5 rounded-2xl border transition-all ${
                  isCompleted
                    ? "bg-bg-200/50 border-zinc-800/60 text-zinc-500 opacity-75"
                    : isGCal
                    ? "bg-bg-200 border-blue-900/30 hover:border-blue-700/50 text-white shadow-sm"
                    : isSent
                    ? "bg-bg-200/80 border-zinc-800 text-zinc-400"
                    : isOverdue
                    ? "bg-bg-200 border-red-900/40 text-white shadow-sm"
                    : "bg-bg-200 border-primary-200 hover:border-zinc-600 text-white shadow-sm"
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {/* Complete Checkbox Toggle or GCal Icon */}
                  {isGCal ? (
                    <div className="mt-1 p-1.5 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20 shrink-0">
                      <Calendar size={16} />
                    </div>
                  ) : (
                    <button
                      onClick={() => handleToggleDone(item)}
                      className="mt-0.5 text-zinc-500 hover:text-white transition-colors cursor-pointer shrink-0"
                      title={isCompleted ? "Mark as uncompleted" : "Mark as completed (--)"}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={20} className="fill-zinc-700 text-white" />
                      ) : (
                        <Circle size={20} className="text-zinc-500 hover:text-zinc-300" />
                      )}
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Title with strikethrough (--) when completed */}
                      <h3
                        className={`text-sm sm:text-base font-medium break-words ${
                          isCompleted
                            ? "line-through text-zinc-500 decoration-zinc-500"
                            : "text-zinc-100 font-semibold"
                        }`}
                      >
                        {item.title}
                      </h3>

                      {/* Status & Source Badges */}
                      {isGCal && (
                        <span className="px-2 py-0.5 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-md font-mono flex items-center gap-1">
                          <Calendar size={10} />
                          Google Calendar
                        </span>
                      )}
                      {isCompleted && (
                        <span className="px-2 py-0.5 text-[10px] bg-zinc-800 text-zinc-400 border border-zinc-700 rounded-md font-mono">
                          Completed ✓
                        </span>
                      )}
                      {isSent && !isCompleted && (
                        <span className="px-2 py-0.5 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md font-mono">
                          Notified 🔔
                        </span>
                      )}
                      {isOverdue && !isGCal && (
                        <span className="px-2 py-0.5 text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 rounded-md font-mono">
                          Due
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p
                        className={`text-xs sm:text-sm mt-1 line-clamp-2 ${
                          isCompleted ? "line-through text-zinc-600" : "text-zinc-400"
                        }`}
                      >
                        {item.description}
                      </p>
                    )}

                    {/* Attendees / Guest Chips */}
                    {item.attendees && item.attendees.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <Users size={12} className="text-zinc-500 mr-0.5" />
                        {item.attendees.map((att, idx) => {
                          const email = typeof att === 'string' ? att : att.email;
                          return (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-900 border border-zinc-800 rounded-md text-[11px] text-zinc-300 font-mono"
                            >
                              <Mail size={10} className="text-zinc-500" />
                              <span>{email}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs text-zinc-400 mt-2.5 font-mono">
                      <span className="flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-zinc-800">
                        <Clock size={12} className="text-zinc-400" />
                        <span>
                          {new Date(item.dueAt).toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>

                      {item.location && (
                        <span className="flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-zinc-800 text-zinc-300">
                          <MapPin size={12} className="text-zinc-400" />
                          <span>{item.location}</span>
                        </span>
                      )}

                      {/* Google Meet Link Button */}
                      {item.hangoutLink && (
                        <a
                          href={item.hangoutLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-lg transition-colors"
                        >
                          <Video size={12} />
                          <span>Join Google Meet</span>
                          <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions: Edit, Delete, External Link */}
                <div className="flex items-center gap-1 shrink-0 ml-3">
                  <button
                    onClick={() => handleOpenEditModal(item)}
                    className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
                    title="Edit meeting details & guests"
                  >
                    <Edit3 size={15} />
                  </button>

                  <button
                    onClick={() => handleDeleteItem(item)}
                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                    title={isGCal ? "Delete from Google Calendar" : "Delete reminder"}
                  >
                    <Trash2 size={15} />
                  </button>

                  {isGCal && item.htmlLink && (
                    <a
                      href={item.htmlLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors hidden sm:inline-flex"
                      title="Open in Google Calendar"
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setShowModal(false)}
          />

          <div className="relative w-full max-w-lg bg-[#141414] border border-[#282828] rounded-3xl shadow-2xl overflow-hidden z-50 p-6 text-white animate-in zoom-in-95 duration-200 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between border-b border-[#242424] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
                  {isEditing ? <Edit3 size={18} /> : <Calendar size={18} />}
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading">
                    {isEditing 
                      ? (editingItem?.source === "google_calendar" ? "Edit Google Calendar Meeting" : "Edit Reminder")
                      : "Schedule Meeting / Reminder"}
                  </h3>
                  <p className="text-zinc-400 text-xs">
                    {isEditing 
                      ? "Update topic, time, guests, or meeting notes."
                      : "Add to Google Calendar with Google Meet and set exact push notifications."}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title / Topic */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Meeting Topic / Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sync with Alex, Discuss quarterly roadmap"
                  className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors"
                  required
                />
              </div>

              {/* Description / Agenda */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Agenda / Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Meeting agenda, discussion points, relevant links..."
                  rows={2}
                  className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 transition-colors resize-none"
                />
              </div>

              {/* Start and End Times */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Start Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={startDateTime}
                    onChange={(e) => setStartDateTime(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">End Date & Time</label>
                  <input
                    type="datetime-local"
                    value={endDateTime}
                    onChange={(e) => setEndDateTime(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Quick Presets (Only during new creation) */}
              {!isEditing && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="text-zinc-500">Quick:</span>
                  <button
                    type="button"
                    onClick={() => setQuickTime(15)}
                    className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 transition-colors cursor-pointer border border-zinc-700/50"
                  >
                    In 15m
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(60)}
                    className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 transition-colors cursor-pointer border border-zinc-700/50"
                  >
                    In 1 hour
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(1440)}
                    className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 transition-colors cursor-pointer border border-zinc-700/50"
                  >
                    Tomorrow
                  </button>
                </div>
              )}

              {/* Add Guests / Attendees (Emails) */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Add Guests & Attendees (Google Calendar)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="email"
                      value={guestInput}
                      onChange={(e) => setGuestInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddGuest();
                        }
                      }}
                      placeholder="e.g. alex@example.com, sundar@google.com"
                      className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddGuest}
                    className="flex items-center gap-1 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white rounded-xl border border-zinc-700 transition-colors cursor-pointer shrink-0"
                  >
                    <UserPlus size={13} />
                    <span>Add</span>
                  </button>
                </div>

                {/* Guest Email Tags */}
                {attendees.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {attendees.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-lg text-xs font-mono"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveGuest(email)}
                          className="text-zinc-400 hover:text-white"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Location (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Location / Room (Optional)</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Google Meet, HQ Conference Room A"
                    className="w-full bg-[#1c1c1c] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 transition-colors"
                  />
                </div>
              </div>

              {/* Sync with Google Calendar Toggle (Only when creating and calendar is connected) */}
              {!isEditing && calendarStatus.connected && (
                <div className="flex items-center justify-between p-3 bg-zinc-900/90 border border-zinc-800 rounded-xl">
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-blue-400" />
                    <div>
                      <p className="text-xs font-medium text-white">Sync with Google Calendar</p>
                      <p className="text-[11px] text-zinc-400">Creates Google Meet link & sends guest invites</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={syncWithGoogle}
                    onChange={(e) => setSyncWithGoogle(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-700 text-white focus:ring-0 cursor-pointer"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#242424]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-5 py-2 bg-white text-black font-semibold rounded-xl text-xs hover:bg-zinc-200 transition-all shadow cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>{isEditing ? "Save Changes" : "Confirm Schedule"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
