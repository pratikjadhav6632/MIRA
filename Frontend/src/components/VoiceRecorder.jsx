import { useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { uploadVoiceMemory } from "../store/slices/memorySlice";
import { toast } from "react-hot-toast";
import { Mic, Square, Loader } from "lucide-react";

const VoiceRecorder = ({ onRecordingComplete }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const dispatch = useDispatch();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);

      mediaRecorder.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/webm" });
        audioChunks.current = [];
        
        setIsProcessing(true);
        try {
          const result = await dispatch(uploadVoiceMemory(audioBlob)).unwrap();
          toast.success("Voice journal saved!");
          if (onRecordingComplete) onRecordingComplete(result);
        } catch (error) {
          toast.error(error || "Failed to save voice journal");
        } finally {
          setIsProcessing(false);
        }
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast.error("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      mediaRecorder.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  return (
    <div className="flex items-center space-x-4 p-4 bg-gray-800 rounded-xl">
      <div className="flex-1">
        <h3 className="text-white font-medium">Voice Journal</h3>
        <p className="text-gray-400 text-sm">
          {isRecording ? "Recording in progress..." : isProcessing ? "Transcribing & saving..." : "Tap to start recording a thought."}
        </p>
      </div>

      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing}
        className={`p-4 rounded-full flex items-center justify-center transition-colors ${
          isRecording 
            ? "bg-red-500 hover:bg-red-600 animate-pulse" 
            : isProcessing
            ? "bg-gray-600 cursor-not-allowed"
            : "bg-white hover:bg-zinc-200 text-black"
        }`}
      >
        {isProcessing ? (
          <Loader className="w-6 h-6 text-white animate-spin" />
        ) : isRecording ? (
          <Square className="w-6 h-6 text-white" />
        ) : (
          <Mic className="w-6 h-6 text-white" />
        )}
      </button>
    </div>
  );
};

export default VoiceRecorder;
