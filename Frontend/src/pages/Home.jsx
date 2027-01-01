import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchDashboardOverview } from "../store/slices/dashboardSlice";
import { 
  Loader2, 
  MessageSquare, 
  Mic, 
  Brain, 
  Calendar, 
  Clock, 
  Zap, 
  ArrowRight, 
  Sparkles, 
  ChevronRight,
  BookmarkCheck,
  Radio
} from "lucide-react";

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data, isLoading, isError, message } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchDashboardOverview());
  }, [dispatch]);

  if (isLoading || !data) {
    return (
      <div className="h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent-100" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
        Error loading dashboard: {message}
      </div>
    );
  }

  const { metrics, upcomingMeetings, recentInsights, recentConversations } = data;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto pb-10">
      
      {/* Top 4 Core Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        
        {/* Metric 1: Conversations */}
        <div className="bg-bg-200 p-4 sm:p-5 rounded-2xl border border-[#2a2a2a] shadow-sm relative overflow-hidden group hover:border-zinc-600 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400 text-xs font-medium uppercase tracking-wider">Conversations</span>
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <MessageSquare size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-bold mt-3 text-white">
            {metrics?.totalConversations || 0}
          </p>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1">
            <span className="text-zinc-200 font-medium">Chats & Voice Calls</span> logged
          </p>
        </div>

        {/* Metric 2: Saved Knowledge */}
        <div className="bg-bg-200 p-4 sm:p-5 rounded-2xl border border-[#2a2a2a] shadow-sm relative overflow-hidden group hover:border-zinc-600 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400 text-xs font-medium uppercase tracking-wider">Knowledge & Facts</span>
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <Brain size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-bold mt-3 text-white">
            {metrics?.totalMemories || 0}
          </p>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1">
            <span className="text-zinc-200 font-medium">Persistent memories</span> synced
          </p>
        </div>

        {/* Metric 3: Upcoming Events */}
        <div className="bg-bg-200 p-4 sm:p-5 rounded-2xl border border-[#2a2a2a] shadow-sm relative overflow-hidden group hover:border-zinc-600 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400 text-xs font-medium uppercase tracking-wider">Upcoming Meetings</span>
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <Calendar size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-heading font-bold mt-3 text-white">
            {metrics?.upcomingEventsCount || 0}
          </p>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1">
            <span className="text-zinc-200 font-medium">Detected schedules</span> active
          </p>
        </div>

        {/* Metric 4: Token & Compute Usage */}
        <div className="bg-bg-200 p-4 sm:p-5 rounded-2xl border border-[#2a2a2a] shadow-sm relative overflow-hidden group hover:border-zinc-600 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400 text-xs font-medium uppercase tracking-wider">Compute Credits</span>
            <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
              <Zap size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-xl sm:text-2xl font-heading font-bold text-white">
              {(metrics?.tokensUsed / 1000).toFixed(1)}k
              <span className="text-xs font-normal text-zinc-400 ml-1">/ {(metrics?.tokenLimit / 1000)}k</span>
            </p>
            <span className="text-xs font-semibold text-zinc-300">{metrics?.tokenPercentage || 0}%</span>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-zinc-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div 
              className="bg-white h-full rounded-full transition-all duration-500"
              style={{ width: `${metrics?.tokenPercentage || 10}%` }}
            ></div>
          </div>
        </div>

      </div>

      {/* Main Grid: Upcoming Meetings & Insights Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        
        {/* LEFT COLUMN: Upcoming Meetings & Scheduled Events */}
        <div className="space-y-6">
          <div className="bg-bg-200 border border-[#2a2a2a] rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-col shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
                  <Calendar size={18} />
                </div>
                <h3 className="font-heading text-lg font-bold text-white">Upcoming Meetings & Events</h3>
              </div>
              <span className="text-xs font-medium text-zinc-300 bg-zinc-800 px-2.5 py-1 rounded-full border border-zinc-700">
                {upcomingMeetings?.length || 0} Scheduled
              </span>
            </div>

            <div className="space-y-3">
              {upcomingMeetings?.length === 0 ? (
                <div className="text-center py-10 px-4 border border-dashed border-zinc-800 rounded-2xl">
                  <Calendar size={32} className="mx-auto text-zinc-600 mb-2" />
                  <p className="text-sm text-zinc-400">No upcoming meetings detected yet.</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Tell MIRA in Voice or Chat (e.g. "I have a meeting tomorrow at 4 PM") and it will appear here.
                  </p>
                </div>
              ) : (
                upcomingMeetings?.map((event) => (
                  <div 
                    key={event._id}
                    className="flex items-start gap-3.5 p-4 bg-zinc-900/60 hover:bg-zinc-900 border border-[#2a2a2a] hover:border-zinc-600 rounded-2xl transition-all"
                  >
                    <div className="mt-0.5 p-2 rounded-xl bg-zinc-800 text-zinc-300 border border-zinc-700 flex-shrink-0">
                      <Clock size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white leading-snug">
                        {event.title}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 font-medium">
                          Scheduled
                        </span>
                        <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                          <Clock size={11} /> {new Date(event.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Conversations Card */}
          <div className="bg-bg-200 border border-[#2a2a2a] rounded-3xl p-6 flex flex-col shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
                  <MessageSquare size={18} />
                </div>
                <h3 className="font-heading text-lg font-bold text-white">Recent Conversations</h3>
              </div>
              <button 
                onClick={() => navigate("/app/chat")}
                className="text-xs text-zinc-400 hover:text-white font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                View All <ChevronRight size={14} />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentConversations?.length === 0 ? (
                <div className="text-center py-6 text-zinc-400 text-sm">
                  No conversations yet. Start a chat with MIRA!
                </div>
              ) : (
                recentConversations?.map((chat) => (
                  <div 
                    key={chat._id}
                    onClick={() => navigate("/app/chat")}
                    className="flex items-center justify-between p-3.5 bg-zinc-900/60 hover:bg-zinc-900 rounded-2xl border border-[#2a2a2a] hover:border-zinc-600 cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center justify-center">
                        <MessageSquare size={14} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white truncate max-w-xs">{chat.title}</h4>
                        <p className="text-xs text-zinc-400 mt-0.5">{chat.messageCount} messages</p>
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-zinc-500 hover:text-white transition-colors" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Key Conversational Insights & Memory Feed */}
        <div className="bg-bg-200 border border-[#2a2a2a] rounded-3xl p-6 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-zinc-800 text-white border border-zinc-700">
                <Brain size={18} />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-white">Learned Knowledge & Insights</h3>
                <p className="text-xs text-zinc-400">Automatically extracted from your Chat & Voice sessions</p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3.5">
            {recentInsights?.length === 0 ? (
              <div className="text-center py-12 px-4 border border-dashed border-zinc-800 rounded-2xl">
                <Sparkles size={32} className="mx-auto text-zinc-600 mb-2" />
                <p className="text-sm text-zinc-400">No knowledge points saved yet.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  As you converse with MIRA, personal goals, notes, and key facts will automatically be stored here.
                </p>
              </div>
            ) : (
              recentInsights?.map((insight) => (
                <div 
                  key={insight._id}
                  className="p-4 bg-zinc-900/60 hover:bg-zinc-900 border border-[#2a2a2a] hover:border-zinc-600 rounded-2xl transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 p-1.5 rounded-lg bg-zinc-800 text-zinc-300 border border-zinc-700 flex-shrink-0">
                      <BookmarkCheck size={14} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white font-medium leading-relaxed">
                        {insight.content}
                      </p>
                      <div className="flex items-center gap-2 mt-2.5">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 font-medium">
                          {insight.type || "Note"}
                        </span>
                        <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                          <Clock size={11} /> {new Date(insight.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
