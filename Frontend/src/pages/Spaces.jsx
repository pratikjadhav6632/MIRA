import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSpaces, createSpace } from "../store/slices/spaceSlice";
import Modal from "../components/Modal";
import { Plus, Folder, Loader2 } from "lucide-react";

export default function Spaces() {
  const dispatch = useDispatch();
  const { spaces, isLoading, isError, message } = useSelector((state) => state.spaces);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "" });

  useEffect(() => {
    dispatch(fetchSpaces());
  }, [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.name) {
      dispatch(createSpace(formData));
      setFormData({ name: "", description: "" });
      setIsModalOpen(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-500 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-heading text-3xl font-bold text-text-100">Spaces</h2>
          <p className="text-text-200 mt-1">Organize your goals and decisions by project area.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-accent-100 text-bg-100 px-5 py-2.5 rounded-xl font-semibold hover:bg-white transition-colors"
        >
          <Plus size={20} />
          Create Space
        </button>
      </div>

      {isError && (
        <div className="mb-6 p-4 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
          {message}
        </div>
      )}

      {isLoading && spaces.length === 0 ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-accent-100 w-8 h-8" /></div>
      ) : spaces.length === 0 ? (
        <div className="bg-bg-200 border border-primary-200 p-12 rounded-3xl text-center flex flex-col items-center">
          <Folder size={48} className="text-primary-300 mb-4 opacity-50" />
          <h3 className="text-xl font-heading font-semibold text-text-100 mb-2">No Spaces Yet</h3>
          <p className="text-text-200 max-w-md">Create your first space to start organizing your goals and recording your decision memory.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {spaces.map(space => (
            <div key={space._id} className="bg-bg-200 border border-primary-200 p-6 rounded-3xl hover:border-accent-100/50 transition-colors group cursor-pointer">
              <div className="w-12 h-12 bg-primary-200/20 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-accent-100/10 group-hover:text-accent-100 transition-colors">
                <Folder size={24} className="text-primary-300 group-hover:text-accent-100" />
              </div>
              <h3 className="text-xl font-bold text-text-100 mb-2">{space.name}</h3>
              <p className="text-text-200 text-sm line-clamp-2">{space.description || "No description provided."}</p>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Space">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Space Name</label>
            <input 
              type="text" 
              required
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors"
              placeholder="e.g., Startup Project, Health, Career"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-200 mb-1">Description (Optional)</label>
            <textarea 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full bg-bg-300 border border-primary-200 rounded-xl px-4 py-3 text-text-100 focus:outline-none focus:border-accent-100 transition-colors resize-none h-24"
              placeholder="What is this space for?"
            />
          </div>
          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-accent-100 text-bg-100 font-bold py-3 rounded-xl hover:bg-white transition-colors disabled:opacity-50"
          >
            {isLoading ? "Creating..." : "Create Space"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
