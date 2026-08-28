import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchDashboardOverview } from "../store/slices/dashboardSlice";
import { Loader2, Plus, ArrowRight, CheckCircle2, Clock } from "lucide-react";

export default function Home() {
  const dispatch = useDispatch();
  const { data, isLoading, isError, message } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchDashboardOverview());
  }, [dispatch]);

  if (isLoading || !data) {
    return (
      <div className="h-full flex items-center justify-center">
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

  const { metrics, recentSpaces, recentDecisions } = data;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Active Spaces", value: metrics.totalSpaces, color: "text-white" },
          { label: "Total Goals", value: metrics.totalGoals, color: "text-purple-400" },
          { label: "Completed Goals", value: metrics.completedGoals, color: "text-green-400" },
          { label: "Active Goals", value: metrics.activeGoals, color: "text-orange-400" },
        ].map((metric, idx) => (
          <div key={idx} className="bg-bg-200 p-6 rounded-2xl border border-primary-200 shadow-sm relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <p className="text-text-200 text-sm font-medium">{metric.label}</p>
            <p className={`text-4xl font-heading font-bold mt-2 ${metric.color}`}>
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Recent Spaces */}
        <div className="bg-bg-200 border border-primary-200 rounded-3xl p-6 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-heading text-xl font-bold text-primary-300">Recent Spaces</h3>
            <button className="text-accent-100 hover:text-white transition-colors bg-accent-100/10 p-2 rounded-xl">
              <Plus size={20} />
            </button>
          </div>
          
          <div className="flex-1 space-y-3">
            {recentSpaces?.length === 0 ? (
              <div className="text-center text-text-200 py-8">No spaces yet. Create one to organize your life.</div>
            ) : (
              recentSpaces?.map((space) => (
                <div key={space._id} className="flex items-center justify-between p-4 bg-bg-300/30 rounded-2xl hover:bg-bg-300 transition-colors border border-transparent hover:border-primary-200/50 cursor-pointer">
                  <div>
                    <h4 className="font-semibold text-text-100">{space.name}</h4>
                    {space.description && <p className="text-sm text-text-200 mt-1 line-clamp-1">{space.description}</p>}
                  </div>
                  <ArrowRight size={18} className="text-primary-200" />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Decisions */}
        <div className="bg-bg-200 border border-primary-200 rounded-3xl p-6 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-heading text-xl font-bold text-primary-300">Decision Memory</h3>
            <button className="text-text-200 hover:text-text-100 text-sm font-medium transition-colors">View All</button>
          </div>

          <div className="flex-1 space-y-4">
            {recentDecisions?.length === 0 ? (
              <div className="text-center text-text-200 py-8">No decisions recorded yet.</div>
            ) : (
              recentDecisions?.map((decision) => (
                <div key={decision._id} className="flex gap-4 p-4 bg-bg-300/30 rounded-2xl">
                  <div className="mt-1 flex-shrink-0">
                    <CheckCircle2 size={20} className="text-accent-100" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-text-100">{decision.title}</h4>
                    <p className="text-sm text-text-200 mt-1 italic border-l-2 border-primary-200 pl-3 py-1">"{decision.decision}"</p>
                    <div className="flex items-center gap-2 mt-3 text-xs text-text-200 font-medium">
                      <span className="bg-primary-200/20 px-2 py-1 rounded-md">{decision.spaceId?.name || "General"}</span>
                      <span className="flex items-center gap-1"><Clock size={12}/> {new Date(decision.createdAt).toLocaleDateString()}</span>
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
