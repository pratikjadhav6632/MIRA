import { useState, useEffect } from "react";
import { 
  X, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Bell, 
  Calendar, 
  Send, 
  Loader2, 
  Sparkles,
  AlertCircle 
} from "lucide-react";
import { 
  getReminders, 
  createReminder, 
  updateReminder, 
  deleteReminder, 
  testPushNotification 
} from "../api/reminderService";
import { requestNotificationPermissionAndGetToken } from "../config/firebase";
import toast from "react-hot-toast";

export default function RemindersModal({ isOpen, onClose }) {
  const [reminders, setReminders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTestingPush, setIsTestingPush] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // "all", "pending", "completed"

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [priority, setPriority] = useState("medium");
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchReminders();
    }
  }, [isOpen]);

  const fetchReminders = async () => {
    setIsLoading(true);
    try {
      const res = await getReminders();
      if (res.success) {
        setReminders(res.data || []);
      }
    } catch (error) {
      console.error("Failed to load reminders:", error);
      toast.error("Failed to load reminders");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !dueAt) {
      toast.error("Please provide a title and due date/time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createReminder({
        title: title.trim(),
        description: description.trim(),
        dueAt: new Date(dueAt).toISOString(),
        priority,
      });

      if (res.success) {
        toast.success("Reminder scheduled successfully! ⏰");
        setTitle("");
        setDescription("");
        setDueAt("");
        setShowAddForm(false);
        fetchReminders();
      }
    } catch (error) {
      console.error("Failed to create reminder:", error);
      toast.error(error.response?.data?.message || "Failed to schedule reminder");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDone = async (reminder) => {
    const newStatus = reminder.status === "completed" ? "pending" : "completed";
    try {
      await updateReminder(reminder._id, { status: newStatus });
      toast.success(newStatus === "completed" ? "Reminder marked as completed!" : "Reminder restored to pending");
      fetchReminders();
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update reminder status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteReminder(id);
      toast.success("Reminder deleted");
      setReminders((prev) => prev.filter((r) => r._id !== id));
    } catch (error) {
      console.error("Failed to delete reminder:", error);
      toast.error("Failed to delete reminder");
    }
  };

  const handleTestPush = async () => {
    setIsTestingPush(true);
    try {
      // First ensure permission and token
      const token = await requestNotificationPermissionAndGetToken();
      if (!token && Notification.permission !== "granted") {
        toast.error("Please grant notification permission in your browser to receive push alerts.");
        return;
      }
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

  // Quick preset helper
  const setQuickTime = (minutes) => {
    const d = new Date(Date.now() + minutes * 60000);
    // Format YYYY-MM-DDTHH:mm for datetime-local input
    const pad = (n) => String(n).padStart(2, "0");
    const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    setDueAt(formatted);
  };

  if (!isOpen) return null;

  const filteredReminders = reminders.filter((r) => {
    if (activeTab === "pending") return r.status === "pending";
    if (activeTab === "completed") return r.status === "completed" || r.status === "sent";
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-[#141414] border border-[#282828] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] z-50 text-white animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242424]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <Bell size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold font-heading text-white">Reminders & Push Notifications</h2>
              <p className="text-zinc-400 text-xs">Manage your exact-time scheduled reminders via FCM.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestPush}
              disabled={isTestingPush}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-xs text-zinc-200 hover:text-white transition-all cursor-pointer shadow disabled:opacity-50"
              title="Send test push notification to this device"
            >
              {isTestingPush ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
              <span>Test Push</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Action / Filter Bar */}
        <div className="px-6 py-3 border-b border-[#242424] flex items-center justify-between gap-3 bg-[#111]">
          <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                activeTab === "all" ? "bg-zinc-800 text-white font-medium shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              All ({reminders.length})
            </button>
            <button
              onClick={() => setActiveTab("pending")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                activeTab === "pending" ? "bg-zinc-800 text-white font-medium shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              Upcoming ({reminders.filter((r) => r.status === "pending").length})
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                activeTab === "completed" ? "bg-zinc-800 text-white font-medium shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              Past / Done ({reminders.filter((r) => r.status !== "pending").length})
            </button>
          </div>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 bg-white hover:bg-zinc-200 text-black px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer shadow shrink-0"
          >
            {showAddForm ? <X size={13} /> : <Plus size={13} />}
            <span>{showAddForm ? "Cancel" : "New Reminder"}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* Add Reminder Form */}
          {showAddForm && (
            <form onSubmit={handleCreate} className="p-4 bg-zinc-900/90 border border-zinc-700/80 rounded-2xl space-y-3.5 shadow-lg animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Schedule Reminder</span>
                <span className="text-[11px] text-zinc-500">Exact time scheduler</span>
              </div>

              <div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What would you like to be reminded about?"
                  className="w-full bg-[#181818] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-white placeholder-zinc-500 transition-colors"
                  required
                />
              </div>

              <div>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional context or notes (optional)"
                  className="w-full bg-[#181818] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 transition-colors"
                />
              </div>

              {/* Date Time & Quick Presets */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="flex-1 bg-[#181818] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-white transition-colors"
                    required
                  />
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="bg-[#181818] border border-zinc-700 focus:border-zinc-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="text-zinc-500">Quick:</span>
                  <button
                    type="button"
                    onClick={() => setQuickTime(1)}
                    className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition-colors cursor-pointer"
                  >
                    In 1 min (test)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(15)}
                    className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition-colors cursor-pointer"
                  >
                    In 15 mins
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(60)}
                    className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition-colors cursor-pointer"
                  >
                    In 1 hour
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTime(1440)}
                    className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition-colors cursor-pointer"
                  >
                    Tomorrow
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-white text-black font-semibold rounded-lg text-xs hover:bg-zinc-200 transition-all shadow cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Clock size={13} />}
                  <span>Schedule</span>
                </button>
              </div>
            </form>
          )}

          {/* List of Reminders */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin text-zinc-400" />
            </div>
          ) : filteredReminders.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-zinc-800 rounded-2xl">
              <Clock className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-zinc-300">No scheduled reminders found</p>
              <p className="text-xs text-zinc-500 mt-1">Click "New Reminder" or ask MIRA in chat or voice to set one!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredReminders.map((rem) => {
                const isOverdue = new Date(rem.dueAt).getTime() < Date.now() && rem.status === "pending";
                return (
                  <div
                    key={rem._id}
                    className={`flex items-start justify-between p-3.5 rounded-xl border transition-all ${
                      rem.status === "completed"
                        ? "bg-zinc-950/60 border-zinc-900 text-zinc-500"
                        : rem.status === "sent"
                        ? "bg-zinc-900/60 border-zinc-800 text-zinc-300"
                        : "bg-[#161616] border-zinc-800 hover:border-zinc-700 text-white shadow-sm"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        onClick={() => handleToggleDone(rem)}
                        className={`mt-0.5 text-zinc-500 hover:text-white transition-colors cursor-pointer shrink-0 ${
                          rem.status === "completed" ? "text-zinc-400" : ""
                        }`}
                      >
                        <CheckCircle2 size={17} className={rem.status === "completed" ? "fill-zinc-700 text-white" : ""} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className={`text-sm font-medium truncate ${
                            rem.status === "completed" ? "line-through text-zinc-500" : "text-zinc-100"
                          }`}>
                            {rem.title}
                          </h4>
                          {rem.status === "sent" && (
                            <span className="px-1.5 py-0.2 text-[10px] bg-zinc-800 text-zinc-400 border border-zinc-700 rounded-md">
                              Sent
                            </span>
                          )}
                          {isOverdue && (
                            <span className="px-1.5 py-0.2 text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 rounded-md">
                              Due
                            </span>
                          )}
                        </div>

                        {rem.description && (
                          <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{rem.description}</p>
                        )}

                        <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-1 font-mono">
                          <Clock size={11} />
                          <span>
                            {new Date(rem.dueAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <button
                        onClick={() => handleDelete(rem._id)}
                        className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Delete reminder"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#101010] border-t border-[#242424] flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1.5">
            <Sparkles size={13} className="text-zinc-400" />
            <span>Reminders sync with Voice & Chat AI</span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
