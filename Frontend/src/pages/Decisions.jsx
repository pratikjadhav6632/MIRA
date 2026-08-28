import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchDecisions, createDecision } from "../store/slices/decisionSlice";
import { fetchSpaces } from "../store/slices/spaceSlice";
import Modal from "../components/Modal";
import { Plus, BrainCircuit, Loader2, CheckCircle2, Clock } from "lucide-react";

export default function Decisions() {
  const dispatch = useDispatch();
  const { decisions, isLoading, isError, message } = useSelector((state) => state.decisions);
  const { spaces } = useSelector((state) => state.spaces);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: "", decision: "", reasoning: "", spaceId: "" });

  useEffect(() => {
    dispatch(fetchDecisions());
    if (spaces.length === 0) {
      dispatch(fetchSpaces());
    }
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.title && formData.decision && formData.spaceId) {
      dispatch(createDecision(formData));
      setFormData({ title: "", decision: "", reasoning: "", spaceId: "" });
      setIsModalOpen(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-heading text-3xl font-bold text-text-100">Decision Memory</h2>
          <p className="text-text-200 mt-1">A timeline of your choices and the reasoning behind them.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-accent-100 text-bg-100 px-5 py-2.5 rounded-xl font-semibold hover:bg-white transition-colors"
        >
          <Plus size={20} />
          Log Decision
        </button>
      </div>

      {isError && (
        <div className="mb-6 p-4 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
          {message}
        </div>
      )}

      {isLoading && decisions.length === 0 ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-accent-100 w-8 h-8" /></div>
      ) : decisions.length === 0 ? (
        <div className="bg-bg-200 border border-primary-200 p-12 rounded-3xl text-center flex flex-col items-center">
          <BrainCircuit size={48} className="text-primary-300 mb-4 opacity-50" />
          <h3 className="text-xl font-heading font-semibold text-text-100 mb-2">No Decisions Logged</h3>
          <p className="text-text-200 max-w-md">Document your important choices so your AI memory can help you reflect on them later.</p>
        </div>
      ) : (
        <div className="space-y-6 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-primary-200/50 before:to-transparent">
          {decisions.map((dec, index) => (
            <div key={dec._id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
              <div className="flex items-center justify-center w-12 h-12 rounded-full border border-primary-200 bg-bg-200 text-accent-100 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                <CheckCircle2 size={24} />
              </div>
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] p-6 rounded-3xl bg-bg-200 border border-primary-200 shadow-sm hover:border-accent-100/30 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="bg-primary-200/20 text-primary-300 px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider">
                    {dec.spaceId?.name || "No Space"}
                  </span>
                  <span className="flex items-center gap-1 text-text-200 text-xs font-medium">
                    <Clock size={12} /> {new Date(dec.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-text-100">{dec.title}</h3>
                <p className="text-md text-text-100 mt-3 font-medium bg-bg-300/50 p-3 rounded-xl border-l-2 border-accent-100">
                  {dec.decision}
                </p>
                {dec.reasoning && (
                  <div className="mt-4 text-sm text-text-200">
                    <strong className="block text-primary-300 mb-1 text-xs uppercase tracking-wide">Reasoning</strong>
                    {dec.reasoning}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Log a Decision">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Target Space</label>
            <select 
              required
              value={formData.spaceId}
              onChange={(e) => setFormData({...formData, spaceId: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors appearance-none"
            >
              <option value="" disabled>Select a Space</option>
              {spaces.map(space => (
                <option key={space._id} value={space._id}>{space.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Decision Title</label>
            <input 
              type="text" 
              required
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors"
              placeholder="e.g., Pivot to Enterprise"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">What did you decide?</label>
            <textarea 
              required
              value={formData.decision}
              onChange={(e) => setFormData({...formData, decision: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors resize-none h-20"
              placeholder="I decided to..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Reasoning (Why?)</label>
            <textarea 
              value={formData.reasoning}
              onChange={(e) => setFormData({...formData, reasoning: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors resize-none h-20"
              placeholder="Because..."
            />
          </div>
          <button 
            type="submit"
            disabled={isLoading || spaces.length === 0}
            className="w-full bg-accent-100 text-bg-100 font-bold py-3 rounded-xl hover:bg-white transition-colors disabled:opacity-50 mt-2"
          >
            {spaces.length === 0 ? "Create a Space First" : isLoading ? "Logging..." : "Log Decision"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
