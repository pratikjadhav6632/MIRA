import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations, fetchConversationById, deleteConversation, startNewChat } from "../store/slices/chatSlice";
import { MessageSquare, Trash2, Clock, Loader2, Plus, AlertTriangle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function History() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { conversations, isLoading } = useSelector((state) => state.chat);
  
  // Custom confirmation modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState(null);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  const handleSelectConversation = (id) => {
    dispatch(fetchConversationById(id));
    navigate("/app/chat");
  };

  const openDeleteConfirmation = (e, conv) => {
    e.stopPropagation();
    setChatToDelete(conv);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (chatToDelete) {
      dispatch(deleteConversation(chatToDelete._id));
      setDeleteModalOpen(false);
      setChatToDelete(null);
    }
  };

  const handleCloseModal = () => {
    setDeleteModalOpen(false);
    setChatToDelete(null);
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#242424]">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700 shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-2xl font-bold font-heading text-white truncate">Chat History</h1>
            <p className="text-zinc-400 text-xs mt-0.5 truncate hidden sm:block">
              Review your past conversations with MIRA and jump back into any context.
            </p>
          </div>
        </div>

        <button 
          onClick={() => {
            dispatch(startNewChat());
            navigate('/app/chat');
          }}
          className="flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-zinc-200 text-black px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer shadow"
        >
          <Plus size={14} className="shrink-0" />
          <span>New Chat</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 text-white animate-spin" />
        </div>
      ) : !conversations || conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-[#141414] border border-[#262626] rounded-2xl text-center">
          <MessageSquare className="w-10 h-10 text-zinc-600 mb-3" />
          <p className="text-zinc-300 text-sm font-medium">No recent chats found.</p>
          <p className="text-zinc-500 text-xs mt-1">Start a conversation with MIRA to see your history here.</p>
          <button 
            onClick={() => {
              dispatch(startNewChat());
              navigate('/app/chat');
            }}
            className="mt-4 bg-white hover:bg-zinc-200 text-black px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer shadow"
          >
            Start a New Chat
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <div 
              key={conv._id} 
              className="flex items-center justify-between p-3 sm:p-4 bg-[#141414] hover:bg-[#1a1a1a] border border-[#242424] hover:border-zinc-700 rounded-xl transition-all cursor-pointer group gap-2"
              onClick={() => handleSelectConversation(conv._id)}
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                <div className="p-1.5 sm:p-2 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700 shrink-0">
                  <MessageSquare size={15} />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <h3 className="text-xs sm:text-sm font-medium text-zinc-200 group-hover:text-white truncate">
                    {conv.title || "Untitled Chat"}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                <span className="text-[11px] sm:text-xs text-zinc-500 font-mono whitespace-nowrap">
                  {new Date(conv.updatedAt).toLocaleDateString("en-US", {
                    month: "numeric",
                    day: "numeric",
                    year: "2-digit"
                  })}
                </span>
                <button
                  onClick={(e) => openDeleteConfirmation(e, conv)}
                  className="opacity-70 sm:opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                  title="Delete Chat"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 shadow-2xl space-y-4 text-white relative">
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
                <AlertTriangle size={20} />
              </div>
              <h2 className="text-lg font-heading font-semibold text-white">
                Delete chat?
              </h2>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-white">"{chatToDelete?.title || "this chat"}"</span>? This will permanently delete the conversation and its messages.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 rounded-full text-xs font-medium text-zinc-300 bg-[#262626] hover:bg-[#333333] hover:text-white transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-red-600 hover:bg-red-500 transition-all cursor-pointer shadow"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
