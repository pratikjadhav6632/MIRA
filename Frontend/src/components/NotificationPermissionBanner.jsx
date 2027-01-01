import { useState, useEffect } from "react";
import { Bell, X, Sparkles, Check } from "lucide-react";
import { requestNotificationPermissionAndGetToken } from "../config/firebase";
import toast from "react-hot-toast";

export default function NotificationPermissionBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    // Check if notification permission is supported and in "default" state
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        const dismissed = sessionStorage.getItem("fcm_banner_dismissed");
        if (!dismissed) {
          setShowBanner(true);
        }
      }
    }
  }, []);

  const handleEnable = async () => {
    setIsRequesting(true);
    try {
      const token = await requestNotificationPermissionAndGetToken();
      if (token) {
        toast.success("Push notifications enabled! 🔔 You'll receive scheduled reminders.");
        setShowBanner(false);
      } else {
        toast("Notifications not granted.", { icon: "ℹ️" });
      }
    } catch (error) {
      console.error("Permission request error:", error);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleDismiss = () => {
    sessionStorage.setItem("fcm_banner_dismissed", "true");
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2.5 flex items-center justify-between text-xs text-zinc-300 animate-in slide-in-from-top duration-300">
      <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
        <div className="p-1.5 rounded-lg bg-zinc-800 text-white border border-zinc-700 shrink-0">
          <Bell size={14} />
        </div>
        <p className="truncate">
          <span className="font-semibold text-white">Enable Push Notifications:</span> Get real-time alerts for your scheduled reminders & meetings.
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleEnable}
          disabled={isRequesting}
          className="flex items-center gap-1.5 px-3 py-1 bg-white text-black font-semibold rounded-lg hover:bg-zinc-200 transition-all cursor-pointer shadow disabled:opacity-50"
        >
          <Check size={12} />
          <span>{isRequesting ? "Enabling..." : "Enable"}</span>
        </button>
        <button
          onClick={handleDismiss}
          className="p-1 text-zinc-500 hover:text-white rounded-md hover:bg-zinc-800 transition-colors cursor-pointer"
          title="Dismiss"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
