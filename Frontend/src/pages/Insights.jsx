import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReflections, generateReflection, reset } from "../store/slices/reflectionSlice";
import { Sparkles, RefreshCw, Clock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import toast from "react-hot-toast";

export default function Insights() {
  const dispatch = useDispatch();
  const { reflections, isLoading, isError, message } = useSelector((state) => state.reflections);

  useEffect(() => {
    dispatch(fetchReflections());

    return () => {
      dispatch(reset());
    };
  }, [dispatch]);

  useEffect(() => {
    if (isError) {
      toast.error(message);
      dispatch(reset()); // clear error so it doesn't fire again on remount
    }
  }, [isError, message, dispatch]);

  const handleGenerate = async () => {
    try {
      await dispatch(generateReflection()).unwrap();
      toast.success("AI Insight generated successfully!");
    } catch (err) {
      // toast is handled in the thunk or useEffect
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-primary" />
            AI Insights
          </h1>
          <p className="text-slate-400 mt-1">
            Weekly reflections and deep patterns synthesized from your memory engine.
          </p>
        </div>
        
        <button
          onClick={handleGenerate}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          Generate Insight Now
        </button>
      </div>

      <div className="space-y-6">
        {reflections.length === 0 && !isLoading ? (
          <div className="text-center py-12 bg-slate-800/50 rounded-xl border border-slate-700">
            <Sparkles className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-slate-200">No insights yet</h3>
            <p className="text-slate-400 mt-2 max-w-md mx-auto">
              MIRA needs more memories to generate meaningful patterns. Try logging more thoughts, goals, and decisions!
            </p>
          </div>
        ) : (
          reflections.map((reflection) => (
            <div key={reflection._id} className="bg-slate-800 rounded-xl border border-slate-700 p-6 overflow-hidden relative">
              
              {/* Badge */}
              <div className="absolute top-6 right-6 flex items-center gap-2 px-3 py-1 bg-slate-700 rounded-full text-xs font-medium text-slate-300">
                <Clock className="w-3 h-3" />
                {new Date(reflection.createdAt).toLocaleDateString(undefined, {
                  month: 'long', day: 'numeric', year: 'numeric'
                })}
                <span className="w-1 h-1 bg-slate-500 rounded-full mx-1"></span>
                {reflection.period}
              </div>

              <div className="prose prose-invert prose-slate max-w-none mt-6">
                <ReactMarkdown>{reflection.insights}</ReactMarkdown>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
