import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { updateProfile } from "../store/slices/authSlice";
import { Camera, Check, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isLoading } = useSelector((state) => state.auth);

  const [displayName, setDisplayName] = useState(user?.name || "");
  const [username, setUsername] = useState(
    user?.email ? user.email.split("@")[0] : "user"
  );
  const [email, setEmail] = useState(user?.email || "");

  useEffect(() => {
    if (user) {
      setDisplayName(user.name || "");
      setUsername(user.email ? user.email.split("@")[0] : "user");
      setEmail(user.email || "");
    }
  }, [user]);

  // Compute initials for the avatar circle (e.g., "MI" or "PR")
  const getInitials = (name) => {
    if (!name) return "M";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("Display name cannot be empty");
      return;
    }

    try {
      const resultAction = await dispatch(
        updateProfile({
          name: displayName,
          email: email,
        })
      );

      if (updateProfile.fulfilled.match(resultAction)) {
        toast.success("Profile updated successfully!");
      } else {
        toast.error(resultAction.payload || "Failed to update profile");
      }
    } catch (err) {
      toast.error("An error occurred while updating profile");
    }
  };

  const handleCancel = () => {
    if (user) {
      setDisplayName(user.name || "");
      setUsername(user.email ? user.email.split("@")[0] : "user");
      setEmail(user.email || "");
    }
    navigate(-1);
  };

  return (
    <div className="min-h-[calc(100dvh-8rem)] md:min-h-[calc(100vh-8.5rem)] flex items-center justify-center p-2 sm:p-4">
      {/* Profile Card Modal */}
      <div className="w-full max-w-lg bg-[#181818] border border-[#2e2e2e] rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl relative text-white">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 sm:pb-6 border-b border-[#2a2a2a] mb-5 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-heading font-semibold text-white tracking-wide">
            Edit profile
          </h2>
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#242424] rounded-full text-xs text-zinc-400 font-medium border border-[#333333]">
            <Sparkles size={13} className="text-zinc-300" />
            <span className="capitalize">{user?.subscriptionTier || "Free"} Plan</span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5 sm:space-y-6">
          {/* Avatar Section */}
          <div className="flex justify-center my-3 sm:my-4">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white text-2xl sm:text-4xl font-bold tracking-wider ring-4 ring-[#2a2a2a] shadow-lg select-none">
                {getInitials(displayName)}
              </div>
              <button
                type="button"
                className="absolute bottom-0 right-0 p-1.5 sm:p-2 bg-[#262626] hover:bg-[#333333] border border-[#404040] rounded-full text-zinc-300 hover:text-white shadow transition-all cursor-pointer"
                title="Change picture"
                onClick={() => toast("Photo upload coming soon!", { icon: "📸" })}
              >
                <Camera size={16} />
              </button>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            {/* Display Name */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Display name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your display name"
                className="w-full bg-[#202020] border border-[#333333] focus:border-zinc-400 focus:outline-none rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 transition-colors text-sm"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                className="w-full bg-[#202020] border border-[#333333] focus:border-zinc-400 focus:outline-none rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 transition-colors text-sm"
              />
            </div>

            {/* Email (Read-only or editable) */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#202020] border border-[#333333] focus:border-zinc-400 focus:outline-none rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 transition-colors text-sm"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2a2a2a] mt-6">
            <button
              type="button"
              onClick={handleCancel}
              className="px-5 py-2 rounded-full text-sm font-medium text-zinc-300 bg-[#262626] hover:bg-[#333333] hover:text-white transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 rounded-full text-sm font-semibold text-black bg-white hover:bg-zinc-200 transition-all shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
