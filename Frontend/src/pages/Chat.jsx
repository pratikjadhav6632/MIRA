import { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { streamChatMessage, startAiMessage, addMessage } from "../store/slices/chatSlice";
import { Send } from "lucide-react";
import ReactMarkdown from "react-markdown";

const Chat = () => {
  const [query, setQuery] = useState("");
  const dispatch = useDispatch();
  const { messages, isLoading } = useSelector((state) => state.chat);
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

    // 3. Start ultra-low-latency SSE streaming
    dispatch(streamChatMessage(userMessage));
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-8.5rem)] w-full max-w-4xl mx-auto">
      <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4 sm:space-y-6 no-scrollbar scrollbar-none">
        {messages.length === 0 && (
          <div className="flex justify-start">
            <div className="max-w-[92%] sm:max-w-[80%] p-4 rounded-2xl bg-[#141414] border border-[#262626] text-zinc-200 rounded-bl-none shadow-sm">
              <div className="prose prose-invert max-w-none text-sm sm:text-base leading-relaxed">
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
              className={`max-w-[92%] sm:max-w-[80%] p-3.5 sm:p-4 rounded-2xl text-sm sm:text-base ${
                msg.role === "user"
                  ? "bg-white text-black font-normal rounded-br-none shadow"
                  : "bg-[#141414] border border-[#262626] text-zinc-100 rounded-bl-none shadow-sm"
              }`}
            >
              {msg.role === "ai" && !msg.content && msg.isStreaming ? (
                <div className="flex items-center space-x-2 text-zinc-400 py-1">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                  <span className="text-xs sm:text-sm">Thinking...</span>
                </div>
              ) : (
                <div className={`prose max-w-none break-words ${msg.role === "user" ? "" : "prose-invert"}`}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  {msg.isStreaming && (
                    <span className="inline-block w-1.5 h-4 ml-1 bg-white animate-pulse align-middle" />
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="pt-2 sm:pt-4 bg-transparent">
        <form onSubmit={handleSend} className="relative w-full">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask MIRA about your memories..."
            className="w-full bg-[#141414] text-white border border-[#2c2c2c] focus:border-zinc-500 rounded-xl sm:rounded-2xl py-3 sm:py-4 pl-4 sm:pl-5 pr-12 sm:pr-14 text-sm sm:text-base focus:outline-none transition-colors shadow-lg"
          />
          <button
            type="submit"
            disabled={!query.trim()}
            className="absolute right-2 sm:right-3 top-2 sm:top-2.5 p-2 bg-white text-black rounded-lg sm:rounded-xl hover:bg-zinc-200 disabled:opacity-30 disabled:hover:bg-white transition-all cursor-pointer shadow"
          >
            <Send className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chat;
