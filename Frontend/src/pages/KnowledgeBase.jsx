import { useState, useEffect } from "react";
import { Upload, FileText, Clock } from "lucide-react";
import api from "../api/axiosClient";
import toast from "react-hot-toast";

const KnowledgeBase = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const { data } = await api.get("/documents");
      setDocuments(data);
    } catch (error) {
      console.error("Failed to fetch documents", error);
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf" && file.type !== "text/plain") {
      toast.error("Only PDF and TXT files are supported currently.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    const toastId = toast.loading("Uploading and chunking document... This may take a minute.");

    try {
      await api.post("/documents", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast.success("Document uploaded and processed successfully!", { id: toastId });
      fetchDocuments();
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.response?.data?.message || "Failed to upload document", { id: toastId });
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = null;
    }
  };

  return (
    <div className="h-full flex flex-col p-6 max-w-5xl mx-auto w-full animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-400">
            Personal Knowledge Base
          </h1>
          <p className="text-gray-400 mt-2">
            Upload PDFs or text files to give MIRA deep context about specific topics.
          </p>
        </div>
        
        <div className="relative">
          <input 
            type="file" 
            id="file-upload" 
            className="hidden" 
            accept=".pdf,.txt"
            onChange={handleFileUpload}
            disabled={uploading}
          />
          <label 
            htmlFor="file-upload"
            className={`flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary border border-primary/20 rounded-xl hover:bg-primary/20 transition-all cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <Upload size={16} />
            {uploading ? 'Processing...' : 'Upload Document'}
          </label>
        </div>
      </div>

      <div className="bg-surface border border-gray-800 rounded-2xl p-6 flex-1 overflow-hidden flex flex-col">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Clock size={20} className="text-primary" />
          Recently Uploaded
        </h2>
        
        <div className="flex-1 overflow-y-auto pr-2">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-t-2 border-b-2 border-primary rounded-full animate-spin"></div>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12 bg-gray-900/30 rounded-xl border border-gray-800/50">
              <FileText size={48} className="mx-auto text-gray-600 mb-4" />
              <h3 className="text-lg font-medium text-gray-300">No documents yet</h3>
              <p className="text-gray-500 mt-2 max-w-md mx-auto">
                Upload a PDF or text file to let MIRA learn from it. She will automatically chunk the text and use it as context when you ask questions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents.map((doc) => (
                <div key={doc._id} className="bg-gray-900/50 border border-gray-800 p-4 rounded-xl hover:border-gray-700 transition-colors group relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary/50 group-hover:bg-primary transition-colors"></div>
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-gray-800 rounded-lg text-primary">
                      <FileText size={24} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-200 truncate" title={doc.originalName}>
                        {doc.originalName}
                      </h4>
                      <div className="flex flex-col gap-1 mt-1 text-xs text-gray-500">
                        <span>{(doc.size / 1024 / 1024).toFixed(2)} MB • {doc.mimetype === 'application/pdf' ? 'PDF' : 'Text'}</span>
                        <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBase;
