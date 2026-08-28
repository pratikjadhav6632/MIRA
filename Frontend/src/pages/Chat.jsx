import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { streamChatMessage, startAiMessage, addMessage } from "../store/slices/chatSlice";
import { Send, Loader } from "lucide-react";
import ReactMarkdown from "react-markdown";

const Chat = () => {
  const [query, setQuery] = useState("");
  const dispatch = useDispatch();
  const { messages, isLoading, activeConversationId } = useSelector((state) => state.chat);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const userMessage = query.trim();
    setQuery("");

    // 1. Instantly display user query in UI
    dispatch(addMessage({ role: "user", content: userMessage }));
    
    // 2. Prepare AI streaming bubble
    dispatch(startAiMessage());

    // 3. Start ultra-low-latency SSE streaming (<0.8s TTFT)
    dispatch(streamChatMessage(userMessage));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-4xl mx-auto">
      <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar scrollbar-none">
        {messages.length === 0 && (
          <div className="flex justify-start">
            <div className="max-w-[80%] p-4 rounded-2xl bg-[#161b22] border border-gray-800 text-gray-100 rounded-bl-none">
              <div className="prose prose-invert max-w-none">
                Hi! I'm MIRA. Ask me anything about your saved memories, thoughts, or ideas!
              </div>
            </div>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${
                msg.role === "user"
                  ? "bg-zinc-200 text-black rounded-br-none"
                  : "bg-[#161b22] border border-gray-800 text-gray-100 rounded-bl-none"
              }`}
            >
              {msg.role === "ai" && !msg.content && msg.isStreaming ? (
                <div className="flex items-center space-x-2 text-zinc-400 py-1">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                  <span className="text-sm">Thinking...</span>
                </div>
              ) : (
                <div className={`prose max-w-none ${msg.role === "user" ? "" : "prose-invert"}`}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  {msg.isStreaming && (
                    <span className="inline-block w-1.5 h-4 ml-1 bg-blue-400 animate-pulse align-middle" />
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-transparent">
        <form onSubmit={handleSend} className="relative w-full">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask MIRA about your memories..."
            className="w-full bg-[#161b22] text-white border border-gray-700 rounded-2xl py-4 pl-5 pr-14 focus:outline-none focus:border-white transition-colors shadow-lg"
          />
          <button
            type="submit"
            disabled={!query.trim()}
            className="absolute right-3 top-3 p-2 bg-white text-black rounded-xl hover:bg-zinc-200 disabled:opacity-50 disabled:hover:bg-white transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat;
