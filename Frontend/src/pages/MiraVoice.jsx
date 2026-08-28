import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { Mic, MicOff, PhoneOff, Sparkles, Volume2, Radio, Zap } from "lucide-react";
import toast from "react-hot-toast";

// Helper: Float32Array to 16-bit PCM ArrayBuffer
function floatTo16BitPCM(input) {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return output.buffer;
}

// Helper: ArrayBuffer to Base64
function arrayBufferToBase64(buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

// Helper: Base64 to Float32Array for 24kHz PCM playback
function base64ToFloat32(base64) {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const int16Array = new Int16Array(bytes.buffer);
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i] / 32768.0;
  }
  return float32Array;
}

const MiraVoice = () => {
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [miraState, setMiraState] = useState("idle"); // idle, listening, speaking, thinking
  const [transcription, setTranscription] = useState("");
  const [engineInfo, setEngineInfo] = useState({ engine: "gemini-live", voice: "Aoede" });
  const [audioLevel, setAudioLevel] = useState(0);

  const { user } = useSelector((state) => state.auth);

  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const processorRef = useRef(null);
  const playbackContextRef = useRef(null);
  const scheduledSourcesRef = useRef([]);
  const nextPlayTimeRef = useRef(0);

  useEffect(() => {
    return () => {
      stopCall();
    };
  }, []);

  // Stop currently playing PCM audio immediately (Barge-in)
  const stopAudioPlayback = () => {
    scheduledSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch (e) {}
    });
    scheduledSourcesRef.current = [];
    if (playbackContextRef.current) {
      nextPlayTimeRef.current = playbackContextRef.current.currentTime;
    }
  };

  // Play incoming 24kHz PCM Audio from Gemini Live
  const playPcmChunk = (base64Audio, sampleRate = 24000) => {
    if (!playbackContextRef.current) {
      playbackContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate });
    }
    const ctx = playbackContextRef.current;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const float32Data = base64ToFloat32(base64Audio);
    if (float32Data.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32Data.length, sampleRate);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + audioBuffer.duration;

    scheduledSourcesRef.current.push(source);
    setMiraState("speaking");

    source.onended = () => {
      scheduledSourcesRef.current = scheduledSourcesRef.current.filter((s) => s !== source);
      if (scheduledSourcesRef.current.length === 0) {
        setMiraState("idle");
      }
    };
  };

  const startCall = async () => {
    try {
      if (!user?.token) {
        toast.error("You must be logged in to use voice call.");
        return;
      }

      // Initialize playback AudioContext during user click for instant autoplay permission
      const pCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      if (pCtx.state === "suspended") {
        await pCtx.resume();
      }
      playbackContextRef.current = pCtx;
      nextPlayTimeRef.current = pCtx.currentTime;

      // 1. Establish WebSocket
      const baseUrl = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace("http", "ws")
        : "ws://localhost:5000/api";

      const wsUrl = `${baseUrl}/voice-stream?token=${user.token}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsActive(true);
        setIsMuted(false);
        setMiraState("idle");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "ENGINE") {
            setEngineInfo({ engine: data.engine, voice: data.voice || "Aoede" });
          } else if (data.type === "AUDIO_CHUNK_PCM") {
            playPcmChunk(data.audioBase64, data.sampleRate || 24000);
          } else if (data.type === "TRANSCRIPTION_AI" || data.type === "TRANSCRIPTION") {
            setTranscription(data.text);
          } else if (data.type === "INTERRUPTED") {
            stopAudioPlayback();
            setMiraState("listening");
          } else if (data.type === "STATUS") {
            if (data.message === "Thinking...") setMiraState("thinking");
            if (data.message === "Idle") setMiraState("idle");
          } else if (data.type === "ERROR") {
            toast.error(data.message);
            setMiraState("idle");
          }
        } catch (e) {
          console.error("Error processing websocket message:", e);
        }
      };

      // 2. Setup Recording AudioContext (16kHz PCM linear)
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });
      streamRef.current = stream;
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      const isUserSpeakingRef = { current: false };
      const turnTimerRef = { current: null };
      const speechChunksRef = { current: [] };

      processor.onaudioprocess = (e) => {
        if (isMuted) return;

        const channelData = e.inputBuffer.getChannelData(0);
        
        // Calculate audio RMS level
        let sum = 0;
        for (let i = 0; i < channelData.length; i++) {
          sum += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sum / channelData.length);
        const level = Math.min(Math.max(rms * 10, 0), 1);
        setAudioLevel(level);

        const isMiraSpeaking = scheduledSourcesRef.current.length > 0;

        // 1. If MIRA is speaking, isolate quiet room noise / speaker feedback (< 0.065)
        if (isMiraSpeaking) {
          if (rms > 0.065) {
            // User intentionally spoke loud to interrupt (Barge-in)
            stopAudioPlayback();
            setMiraState("listening");
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "ABORT" }));
            }
          } else {
            // Prevent speaker output from looping back into microphone
            return;
          }
        }

        // 2. VAD: Detect speech vs silence
        const hasVoice = rms > 0.012; // Sensitive speech threshold

        if (hasVoice) {
          if (!isUserSpeakingRef.current) {
            isUserSpeakingRef.current = true;
            setMiraState("listening");
          }
          if (turnTimerRef.current) {
            clearTimeout(turnTimerRef.current);
            turnTimerRef.current = null;
          }
        } else if (isUserSpeakingRef.current) {
          if (!turnTimerRef.current) {
            turnTimerRef.current = setTimeout(() => {
              isUserSpeakingRef.current = false;
              turnTimerRef.current = null;
              setMiraState("thinking");
            }, 350);
          }
        }

        // 3. Stream 16-bit PCM linear chunks continuously to Gemini Live
        const pcmBuffer = floatTo16BitPCM(channelData);
        const base64Pcm = arrayBufferToBase64(pcmBuffer);

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: "REALTIME_INPUT",
              data: base64Pcm,
              mimeType: "audio/pcm;rate=16000",
            })
          );
        }
      };

      // Ensure AudioContext is running
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }

      // Mute local loopback so user mic doesn't echo in their own speakers
      const muteGain = audioCtx.createGain();
      muteGain.gain.value = 0;
      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(audioCtx.destination);

    } catch (err) {
      console.error("Failed to start voice session:", err);
      toast.error("Could not access microphone or connect to voice server.");
    }
  };

  const toggleMute = () => {
    if (!streamRef.current) return;
    const newMutedState = !isMuted;
    streamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !newMutedState;
    });
    setIsMuted(newMutedState);
    if (newMutedState) {
      setAudioLevel(0);
      setMiraState("idle");
    }
  };

  const stopCall = () => {
    setIsActive(false);
    setIsMuted(false);
    setMiraState("idle");
    setTranscription("");
    setAudioLevel(0);
    stopAudioPlayback();

    if (processorRef.current) {
      try { processorRef.current.disconnect(); } catch (e) {}
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      try { audioContextRef.current.close(); } catch (e) {}
      audioContextRef.current = null;
    }
    if (playbackContextRef.current) {
      try { playbackContextRef.current.close(); } catch (e) {}
      playbackContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const getOrbColor = () => {
    if (!isActive) return "border-gray-800 bg-zinc-900/50 shadow-none text-zinc-600";
    if (isMuted) return "border-amber-500/40 bg-amber-500/10 shadow-[0_0_40px_rgba(245,158,11,0.2)] text-amber-400";
    switch (miraState) {
      case "listening": return "border-emerald-500/50 bg-emerald-500/15 shadow-[0_0_60px_rgba(16,185,129,0.35)] text-emerald-400 scale-105";
      case "thinking": return "border-blue-500/50 bg-blue-500/15 shadow-[0_0_60px_rgba(59,130,246,0.35)] text-blue-400 animate-pulse";
      case "speaking": return "border-purple-500/60 bg-purple-500/20 shadow-[0_0_70px_rgba(168,85,247,0.45)] text-purple-300 scale-110 animate-pulse";
      default: return "border-zinc-700 bg-zinc-800/40 shadow-[0_0_30px_rgba(255,255,255,0.05)] text-zinc-300";
    }
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col justify-between items-center max-w-3xl mx-auto w-full px-4 select-none overflow-hidden">
      
      {/* Header */}
      <div className="text-center pt-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300 mb-2">
          {isActive ? (
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Gemini 2.0 Flash Live ({engineInfo.voice})
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-zinc-400">
              <Radio size={12} />
              Native Speech-to-Speech Ready
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center justify-center gap-2">
          MIRA Voice
        </h1>
        <p className="text-zinc-400 text-xs mt-1">
          Bidirectional Multimodal Audio • Real-time Human Emotion & Inflection
        </p>
      </div>

      {/* Central Visualizer Section */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div className="relative flex items-center justify-center">
          {/* Animated ripple rings */}
          {isActive && miraState === "speaking" && (
            <>
              <div className="absolute w-44 h-44 border border-purple-500/30 rounded-full animate-ping [animation-duration:2s]"></div>
              <div className="absolute w-52 h-52 border border-purple-500/15 rounded-full animate-ping [animation-duration:2.5s]"></div>
            </>
          )}

          {isActive && miraState === "listening" && (
            <div className="absolute w-44 h-44 border border-emerald-500/25 rounded-full animate-pulse [animation-duration:1.5s]"></div>
          )}

          {/* Main Visual Orb */}
          <div 
            style={{ 
              transform: miraState === "listening" && audioLevel > 0 ? `scale(${1 + audioLevel * 0.25})` : undefined,
              boxShadow: miraState === "listening" && audioLevel > 0 ? `0 0 ${40 + audioLevel * 60}px rgba(16, 185, 129, ${0.2 + audioLevel * 0.5})` : undefined
            }}
            className={`w-36 h-36 rounded-full border-2 flex items-center justify-center backdrop-blur-md transition-all duration-150 ${getOrbColor()}`}
          >
            {isActive ? (
              isMuted ? (
                <MicOff className="w-12 h-12" />
              ) : miraState === "speaking" ? (
                <Volume2 className="w-12 h-12 animate-bounce" />
              ) : (
                <Mic className="w-12 h-12" />
              )
            ) : (
              <MicOff className="w-12 h-12" />
            )}
          </div>
        </div>

        {/* Real-time Voice Waves when User Speaks */}
        {isActive && miraState === "listening" && (
          <div className="flex items-center gap-1.5 mt-4 h-4">
            <span className="w-1 bg-emerald-400 rounded-full animate-pulse [animation-duration:0.4s]" style={{ height: `${Math.max(6, audioLevel * 20)}px` }}></span>
            <span className="w-1 bg-emerald-400 rounded-full animate-pulse [animation-duration:0.6s]" style={{ height: `${Math.max(10, audioLevel * 24)}px` }}></span>
            <span className="w-1 bg-emerald-400 rounded-full animate-pulse [animation-duration:0.3s]" style={{ height: `${Math.max(14, audioLevel * 28)}px` }}></span>
            <span className="w-1 bg-emerald-400 rounded-full animate-pulse [animation-duration:0.5s]" style={{ height: `${Math.max(10, audioLevel * 24)}px` }}></span>
            <span className="w-1 bg-emerald-400 rounded-full animate-pulse [animation-duration:0.4s]" style={{ height: `${Math.max(6, audioLevel * 20)}px` }}></span>
          </div>
        )}

        {/* State Badge */}
        <div className="mt-4 flex flex-col items-center">
          <span className="text-xs font-semibold tracking-widest uppercase text-zinc-300 px-3 py-1 rounded-md bg-zinc-900 border border-zinc-800">
            {!isActive ? "READY" : isMuted ? "MIC MUTED" : miraState === "listening" ? "LISTENING..." : miraState === "speaking" ? "MIRA SPEAKING" : miraState.toUpperCase()}
          </span>

          {/* Live Transcription snippet */}
          <div className="h-8 mt-2 flex items-center">
            {transcription && (
              <p className="text-zinc-400 text-xs italic max-w-md text-center truncate px-2">
                "{transcription}"
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar (All buttons in one single row) */}
      <div className="w-full pb-4 flex justify-center items-center">
        {!isActive ? (
          <button 
            onClick={startCall}
            className="flex items-center justify-center gap-2.5 px-8 py-3.5 bg-white text-black font-semibold rounded-full hover:bg-zinc-200 transition-all shadow-[0_0_25px_rgba(255,255,255,0.2)] hover:scale-[1.02] active:scale-[0.98] text-sm"
          >
            <Mic size={18} />
            <span>Start Live Call</span>
          </button>
        ) : (
          <div className="flex items-center gap-4">
            {/* Mute Toggle Button */}
            <button
              onClick={toggleMute}
              className={`flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-medium transition-all border ${
                isMuted 
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30" 
                  : "bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700"
              }`}
            >
              {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            {/* End Call Button */}
            <button 
              onClick={stopCall}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600/90 text-white border border-red-500/50 rounded-full font-medium text-sm hover:bg-red-600 transition-all shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:scale-[1.02] active:scale-[0.98]"
            >
              <PhoneOff size={16} />
              <span>End Call</span>
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

export default MiraVoice;
