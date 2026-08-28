import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations, fetchConversationById, deleteConversation, startNewChat } from "../store/slices/chatSlice";
import { MessageSquare, Trash2, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function History() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { conversations, isLoading } = useSelector((state) => state.chat);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  const handleSelectConversation = (id) => {
    dispatch(fetchConversationById(id));
    navigate("/app/chat");
  };

  const handleDeleteConversation = (e, id) => {
    e.stopPropagation();
    dispatch(deleteConversation(id));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <Clock className="w-8 h-8 text-white" />
        <div>
          <h1 className="text-3xl font-bold font-heading">Chat History</h1>
          <p className="text-gray-400 mt-1">Review your past conversations with MIRA and jump back into any context.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader className="w-8 h-8 text-white animate-spin" />
        </div>
      ) : !conversations || conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 bg-[#161b22] border border-gray-800 rounded-2xl">
          <p className="text-gray-400">No recent chats found.</p>
          <button 
            onClick={() => {
              dispatch(startNewChat());
              navigate('/app/chat');
            }}
            className="mt-4 bg-white hover:bg-zinc-200 text-black px-4 py-2 rounded-lg transition-colors font-medium"
          >
            Start a New Chat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {conversations.map((conv) => (
            <div 
              key={conv._id} 
              className="bg-[#161b22] border border-gray-800 rounded-2xl p-6 hover:border-gray-600 transition-colors cursor-pointer group relative"
              onClick={() => handleSelectConversation(conv._id)}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-zinc-300" />
                </div>
                <button
                  onClick={(e) => handleDeleteConversation(e, conv._id)}
                  className="opacity-0 group-hover:opacity-100 p-2 text-gray-500 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-all"
                  title="Delete Chat"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              <div>
                <h3 className="text-white font-medium text-lg mb-1">{conv.title || "Untitled Chat"}</h3>
                <p className="text-sm text-gray-500">
                  {new Date(conv.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
