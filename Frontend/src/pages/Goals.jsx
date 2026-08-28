import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchGoals, createGoal } from "../store/slices/goalSlice";
import { fetchSpaces } from "../store/slices/spaceSlice";
import Modal from "../components/Modal";
import { Plus, Target, Loader2, Calendar } from "lucide-react";

export default function Goals() {
  const dispatch = useDispatch();
  const { goals, isLoading, isError, message } = useSelector((state) => state.goals);
  const { spaces } = useSelector((state) => state.spaces);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: "", description: "", spaceId: "", deadline: "" });

  useEffect(() => {
    dispatch(fetchGoals());
    if (spaces.length === 0) {
      dispatch(fetchSpaces());
    }
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.title && formData.spaceId) {
      dispatch(createGoal(formData));
      setFormData({ title: "", description: "", spaceId: "", deadline: "" });
      setIsModalOpen(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-heading text-3xl font-bold text-text-100">Goals</h2>
          <p className="text-text-200 mt-1">Track milestones and progress across your spaces.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-accent-100 text-bg-100 px-5 py-2.5 rounded-xl font-semibold hover:bg-white transition-colors"
        >
          <Plus size={20} />
          Create Goal
        </button>
      </div>

      {isError && (
        <div className="mb-6 p-4 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
          {message}
        </div>
      )}

      {isLoading && goals.length === 0 ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-accent-100 w-8 h-8" /></div>
      ) : goals.length === 0 ? (
        <div className="bg-bg-200 border border-primary-200 p-12 rounded-3xl text-center flex flex-col items-center">
          <Target size={48} className="text-primary-300 mb-4 opacity-50" />
          <h3 className="text-xl font-heading font-semibold text-text-100 mb-2">No Goals Yet</h3>
          <p className="text-text-200 max-w-md">Set your first goal to start tracking your progress in a Space.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map(goal => (
            <div key={goal._id} className="bg-bg-200 border border-primary-200 p-6 rounded-3xl hover:border-accent-100/30 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <span className="bg-primary-200/20 text-primary-300 px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider">
                  {goal.spaceId?.name || "No Space"}
                </span>
                {goal.deadline && (
                  <span className="flex items-center gap-1 text-text-200 text-xs font-medium bg-bg-300 px-2 py-1 rounded-md">
                    <Calendar size={12} /> {new Date(goal.deadline).toLocaleDateString()}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-text-100 mb-2">{goal.title}</h3>
              {goal.description && <p className="text-text-200 text-sm mb-4 line-clamp-2">{goal.description}</p>}
              
              <div className="mt-4">
                <div className="flex justify-between text-xs font-medium text-text-200 mb-2">
                  <span>Progress</span>
                  <span>{goal.progress}%</span>
                </div>
                <div className="w-full bg-bg-300 rounded-full h-2">
                  <div className="bg-accent-100 h-2 rounded-full" style={{ width: `${goal.progress}%` }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Goal">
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
            <label className="block text-sm font-medium text-text-200 mb-1">Goal Title</label>
            <input 
              type="text" 
              required
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors"
              placeholder="e.g., Launch MVP"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Description (Optional)</label>
            <textarea 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors resize-none h-20"
              placeholder="Context for this goal..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Deadline (Optional)</label>
            <input 
              type="date" 
              value={formData.deadline}
              onChange={(e) => setFormData({...formData, deadline: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors"
            />
          </div>
          <button 
            type="submit"
            disabled={isLoading || spaces.length === 0}
            className="w-full bg-accent-100 text-bg-100 font-bold py-3 rounded-xl hover:bg-white transition-colors disabled:opacity-50 mt-2"
          >
            {spaces.length === 0 ? "Create a Space First" : isLoading ? "Creating..." : "Create Goal"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
