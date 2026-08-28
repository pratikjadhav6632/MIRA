import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { saveMemory, searchMemories, clearSearchResults } from "../store/slices/memorySlice";
import { fetchSpaces } from "../store/slices/spaceSlice";
import { BrainCircuit, Search, Plus, Loader2, Sparkles, Folder } from "lucide-react";
import VoiceRecorder from "../components/VoiceRecorder";

export default function Memory() {
  const dispatch = useDispatch();
  const { searchResults, isSearching, isSaving, isError, message } = useSelector((state) => state.memory);
  const { spaces } = useSelector((state) => state.spaces);
  
  const [activeTab, setActiveTab] = useState("search"); // 'search' or 'log'
  const [searchQuery, setSearchQuery] = useState("");
  const [logData, setLogData] = useState({ content: "", spaceId: "" });

  useEffect(() => {
    if (spaces.length === 0) {
      dispatch(fetchSpaces());
    }
  }, [dispatch]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      dispatch(searchMemories({ query: searchQuery, topK: 5 }));
    }
  };

  const handleLog = (e) => {
    e.preventDefault();
    if (logData.content.trim()) {
      dispatch(saveMemory({ ...logData, type: "Note" })).then(() => {
        setLogData({ content: "", spaceId: "" });
        setActiveTab("search"); // go back to search to let user search for what they logged
      });
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent-100/10 text-accent-100 mb-4">
          <BrainCircuit size={32} />
        </div>
        <h2 className="font-heading text-4xl font-bold text-text-100 mb-2">AI Memory Engine</h2>
        <p className="text-text-200 text-lg">Search through your past decisions, goals, and thoughts using natural language.</p>
      </div>

      <div className="bg-bg-200 rounded-3xl border border-primary-200 overflow-hidden mb-8 shadow-sm">
        <div className="flex border-b border-primary-200">
          <button
            onClick={() => setActiveTab("search")}
            className={`flex-1 py-4 font-semibold text-center transition-colors ${activeTab === "search" ? "bg-bg-300 text-accent-100 border-b-2 border-accent-100" : "text-text-200 hover:bg-bg-300/50 hover:text-text-100"}`}
          >
            <span className="flex items-center justify-center gap-2"><Search size={18} /> Search Memories</span>
          </button>
          <button
            onClick={() => setActiveTab("log")}
            className={`flex-1 py-4 font-semibold text-center transition-colors ${activeTab === "log" ? "bg-bg-300 text-accent-100 border-b-2 border-accent-100" : "text-text-200 hover:bg-bg-300/50 hover:text-text-100"}`}
          >
            <span className="flex items-center justify-center gap-2"><Plus size={18} /> Log Context</span>
          </button>
        </div>

        <div className="p-6 md:p-8">
          {isError && (
            <div className="mb-6 p-4 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
              {message || "An error occurred with the AI Engine."}
            </div>
          )}

          {activeTab === "search" ? (
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask about your past... (e.g. 'Why did I switch to Rust?')"
                className="w-full bg-bg-300 border border-primary-200 rounded-2xl px-6 py-4 text-text-100 text-lg focus:outline-none focus:border-accent-100 transition-colors pl-14 shadow-inner"
              />
              <Sparkles className="absolute left-5 top-1/2 -translate-y-1/2 text-accent-100" size={24} />
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-accent-100 text-bg-100 px-6 py-2 rounded-xl font-bold hover:bg-white transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isSearching ? <Loader2 className="animate-spin" size={20} /> : "Ask"}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <form onSubmit={handleLog} className="space-y-4">
                <textarea
                  required
                  value={logData.content}
                  onChange={(e) => setLogData({ ...logData, content: e.target.value })}
                  placeholder="Jot down important context, random ideas, or thoughts that the AI should remember..."
                  className="w-full bg-bg-300 border border-primary-200 rounded-2xl px-6 py-4 text-text-100 text-lg focus:outline-none focus:border-accent-100 transition-colors h-32 resize-none shadow-inner"
                />
                <div className="flex gap-4">
                  <select
                    value={logData.spaceId}
                    onChange={(e) => setLogData({ ...logData, spaceId: e.target.value })}
                    className="flex-1 bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors appearance-none"
                  >
                    <option value="">No Space (General Memory)</option>
                    {spaces.map((space) => (
                      <option key={space._id} value={space._id}>{space.name}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={isSaving || !logData.content.trim()}
                    className="w-1/3 bg-accent-100 text-bg-100 px-6 py-3 rounded-xl font-bold hover:bg-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={20} /> : "Save to Memory"}
                  </button>
                </div>
              </form>
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-primary-200"></div>
                <span className="flex-shrink-0 mx-4 text-text-200 text-sm font-medium uppercase tracking-wide">Or use your voice</span>
                <div className="flex-grow border-t border-primary-200"></div>
              </div>
              <VoiceRecorder onRecordingComplete={() => setActiveTab("search")} />
            </div>
          )}
        </div>
      </div>

      {activeTab === "search" && (
        <div className="space-y-4">
          {searchResults.length > 0 && <h3 className="font-heading text-xl font-bold text-text-100 mb-4 flex items-center gap-2"><Sparkles size={20} className="text-accent-100" /> AI Retrieved Results</h3>}
          
          {searchResults.map((result, idx) => (
            <div key={idx} className="bg-bg-200 border border-primary-200 p-6 rounded-2xl animate-in slide-in-from-bottom-4 fade-in" style={{ animationDelay: `${idx * 100}ms` }}>
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${result.type === 'Decision' ? 'bg-green-500/20 text-green-400' : result.type === 'Goal' ? 'bg-zinc-800 text-zinc-300' : 'bg-primary-200/40 text-primary-300'}`}>
                    {result.type}
                  </span>
                  {result.spaceId && (
                    <span className="flex items-center gap-1 text-text-200 text-xs font-medium bg-bg-300 px-2 py-1 rounded-md">
                      <Folder size={12} /> {result.spaceId.name}
                    </span>
                  )}
                </div>
                <span className="text-xs text-text-200 font-medium">{new Date(result.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-text-100 font-medium leading-relaxed">{result.content}</p>
            </div>
          ))}

          {searchResults.length === 0 && !isSearching && searchQuery && (
             <div className="text-center py-10 bg-bg-200 border border-primary-200 rounded-2xl">
               <p className="text-text-200">No memories found for that query.</p>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
