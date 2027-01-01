import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { Mic, MicOff, PhoneOff, Sparkles, Volume2 } from "lucide-react";
import toast from "react-hot-toast";

// Helper functions for PCM conversion
function floatTo16BitPCM(float32Array) {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (let i = 0; i < float32Array.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

function base64ToArrayBuffer(base64) {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

const MiraVoice = () => {
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [miraState, setMiraState] = useState("idle"); // idle, listening, thinking, speaking

  const { user } = useSelector((state) => state.auth);

  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);

  const wsRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const processorRef = useRef(null);
  const playbackContextRef = useRef(null);
  const scheduledTimeRef = useRef(0);
  const scheduledSourcesRef = useRef([]);
  const isUserSpeakingRef = useRef(false);
  const turnTimerRef = useRef(null);
  const recognitionRef = useRef(null);

  const audioLevelRef = useRef(0);
  const miraStateRef = useRef("idle");
  const isMutedRef = useRef(false);
  const isActiveRef = useRef(false);

  useEffect(() => {
    miraStateRef.current = miraState;
  }, [miraState]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  // -------------------------------------------------------------
  // 3D NEURAL PARTICLE SPHERE ENGINE (Canvas 3D Projection)
  // -------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const size = Math.min(canvas.parentElement.clientWidth || 420, canvas.parentElement.clientHeight || 420, 420);
    let width = (canvas.width = size);
    let height = (canvas.height = size);

    const handleResize = () => {
      if (!canvas.parentElement) return;
      const s = Math.min(canvas.parentElement.clientWidth || 420, canvas.parentElement.clientHeight || 420, 420);
      width = canvas.width = s;
      height = canvas.height = s;
    };
    window.addEventListener("resize", handleResize);

    // Generate 1,800 spherical Fibonacci particles
    const PARTICLE_COUNT = 1800;
    const BASE_RADIUS = size * 0.27; // Reduced sleek diameter
    const particles = [];

    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden ratio angle

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = phi * i;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      particles.push({
        baseX: x,
        baseY: y,
        baseZ: z,
        colorIndex: i % 4, // 0,1: base white, 2,3: accent colored
        size: Math.random() * 0.9 + 0.5, // Refined starlight particle size
        noiseOffset: Math.random() * 100,
      });
    }

    let rotX = 0.2;
    let rotY = 0.4;
    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const state = miraStateRef.current;
      const active = isActiveRef.current;
      const muted = isMutedRef.current;
      const audioLvl = audioLevelRef.current;

      // Animate rotation & waves only when call is active
      if (active) {
        time += 0.015;

        if (state === "thinking") {
          rotY += 0.020;
          rotX += 0.008;
        } else if (state === "speaking") {
          rotY += 0.014;
          rotX += 0.006;
        } else if (state === "listening") {
          rotY += 0.010;
          rotX += 0.004;
        } else {
          rotY += 0.006;
          rotX += 0.002;
        }
      }

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);

      const centerX = width / 2;
      const centerY = height / 2;
      const fov = 420;

      // Subtle breathing pulse only when active + Dynamic Audio Pulse
      const breath = active ? Math.sin(time * 2.5) * 0.02 : 0;
      
      // Dynamic Pulse Amplitude
      let dynamicPulse = 0;
      if (state === "listening") {
        dynamicPulse = audioLvl * 0.24; // Expressive pulse responding to user voice volume
      } else if (state === "speaking") {
        // Organic vocal cadence resonance when agent speaks
        dynamicPulse = (Math.sin(time * 7) * 0.06 + Math.sin(time * 11) * 0.03 + 0.06);
      }

      const sphereRadius = BASE_RADIUS * (1.0 + breath + dynamicPulse);

      // Render & Project Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let wave = 0;
        if (active) {
          if (state === "speaking") {
            // Enhanced fluid vocal ripple waves (flamish orange shimmer)
            wave = Math.sin(time * 8 + p.baseY * 8 + p.noiseOffset) * 0.085;
          } else if (state === "listening" && audioLvl > 0.03) {
            // Enhanced harmonic micro-ripples reacting to user voice energy
            wave = Math.sin(time * 10 + p.noiseOffset) * (audioLvl * 0.095);
          } else if (state === "thinking") {
            wave = Math.sin(time * 6 + p.noiseOffset) * 0.025;
          }
        }

        const rX = p.baseX * sphereRadius * (1 + wave);
        const rY = p.baseY * sphereRadius * (1 + wave);
        const rZ = p.baseZ * sphereRadius * (1 + wave);

        // 3D Rotation Matrix
        const x1 = rX * cosY + rZ * sinY;
        const z1 = -rX * sinY + rZ * cosY;

        const y2 = rY * cosX - z1 * sinX;
        const z2 = rY * sinX + z1 * cosX;

        // Perspective projection
        const scale = fov / (fov + z2);
        const projX = centerX + x1 * scale;
        const projY = centerY + y2 * scale;

        // Depth alpha calculation
        const depthRatio = (z2 + BASE_RADIUS) / (BASE_RADIUS * 2);
        const alpha = Math.max(0.12, Math.min(1.0, depthRatio * 0.85 + 0.15));
        
        // Particle size expands slightly during speech
        const sizeBoost = state === "speaking" ? 1.2 : state === "listening" ? 1.0 + audioLvl * 0.35 : 1.0;
        const finalSize = Math.max(0.5, p.size * scale * sizeBoost);

        ctx.beginPath();
        ctx.arc(projX, projY, finalSize, 0, Math.PI * 2);

        // Dynamic State-Driven Color Scheme:
        // 1. Inactive or Idle => Pure White dots
        // 2. User Speaking (Listening) => White + Electric Blue
        // 3. MIRA Responding (Speaking) => White + Flamish Orange
        // 4. Thinking => White + Soft Sky Blue
        if (!active || state === "idle") {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
        } else if (muted) {
          ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.85})`;
        } else if (state === "listening") {
          // User speaking => White + Electric Sky Blue
          if (p.colorIndex >= 2) {
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 1.0})`; // Electric Blue
          } else {
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`; // White
          }
        } else if (state === "speaking") {
          // MIRA speaking / responded => White + Flamish Orange
          if (p.colorIndex >= 2) {
            ctx.fillStyle = `rgba(249, 115, 22, ${alpha * 1.0})`; // Flamish Orange
          } else {
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`; // White
          }
        } else if (state === "thinking") {
          // Thinking state => Soft Blue + White
          if (p.colorIndex >= 2) {
            ctx.fillStyle = `rgba(125, 211, 252, ${alpha * 0.95})`;
          } else {
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
          }
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
        }

        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // -------------------------------------------------------------
  // AUDIO PLAYBACK & WEBSOCKET
  // -------------------------------------------------------------
  const stopAudioPlayback = () => {
    for (const source of scheduledSourcesRef.current) {
      try {
        source.stop();
      } catch (e) {}
    }
    scheduledSourcesRef.current = [];
    if (playbackContextRef.current) {
      scheduledTimeRef.current = playbackContextRef.current.currentTime;
    }
  };

  const playPcmChunk = (base64Data, sampleRate = 24000) => {
    try {
      if (!playbackContextRef.current) {
        playbackContextRef.current = new (window.AudioContext || window.webkitAudioContext)({
          sampleRate: sampleRate,
        });
      }
      const ctx = playbackContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const arrayBuffer = base64ToArrayBuffer(base64Data);
      const int16Array = new Int16Array(arrayBuffer);
      const float32Array = new Float32Array(int16Array.length);

      for (let i = 0; i < int16Array.length; i++) {
        float32Array[i] = int16Array[i] / 32768.0;
      }

      const audioBuffer = ctx.createBuffer(1, float32Array.length, sampleRate);
      audioBuffer.getChannelData(0).set(float32Array);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const currentTime = ctx.currentTime;
      const startTime = Math.max(scheduledTimeRef.current, currentTime + 0.015);
      source.start(startTime);
      scheduledTimeRef.current = startTime + audioBuffer.duration;

      scheduledSourcesRef.current.push(source);
      setMiraState("speaking");

      source.onended = () => {
        scheduledSourcesRef.current = scheduledSourcesRef.current.filter((s) => s !== source);
        if (scheduledSourcesRef.current.length === 0) {
          setMiraState("idle");
        }
      };
    } catch (err) {
      console.error("PCM playback error:", err);
    }
  };

  const startCall = async () => {
    try {
      if (!user?.token) {
        toast.error("You must be logged in to use voice call.");
        return;
      }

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

          if (data.type === "AUDIO_CHUNK_PCM") {
            playPcmChunk(data.audioBase64, data.sampleRate || 24000);
          } else if (data.type === "INTERRUPTED") {
            stopAudioPlayback();
            setMiraState("listening");
          } else if (data.type === "TURN_COMPLETE") {
            if (scheduledSourcesRef.current.length === 0) {
              setMiraState("idle");
            }
          }
        } catch (e) {
          console.error("WebSocket message error:", e);
        }
      };

      // Browser Speech Recognition for Background Memory
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = false;
          recognition.lang = "en-US";

          recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                const text = event.results[i][0].transcript.trim();
                if (text && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: "USER_SPEECH_TEXT", text: text }));
                }
              }
            }
          };

          recognition.onerror = () => {};
          recognition.start();
          recognitionRef.current = recognition;
        } catch (e) {}
      }

      // 16kHz PCM linear Recording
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

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return;

        const channelData = e.inputBuffer.getChannelData(0);

        let sum = 0;
        for (let i = 0; i < channelData.length; i++) {
          sum += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sum / channelData.length);
        audioLevelRef.current = Math.min(Math.max(rms * 10, 0), 1);

        const isMiraSpeaking = scheduledSourcesRef.current.length > 0 || miraStateRef.current === "speaking";

        // Prevent self-interruption echo
        if (isMiraSpeaking) {
          if (rms > 0.08) {
            stopAudioPlayback();
            setMiraState("listening");
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "ABORT" }));
            }
          }
          return;
        }

        const hasVoice = rms > 0.014;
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
            }, 300);
          }
        }

        const pcmBuffer = floatTo16BitPCM(channelData);
        const base64Pcm = arrayBufferToBase64(pcmBuffer);

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: "REALTIME_INPUT",
              data: base64Pcm,
              mimeType: "audio/pcm;rate=16000",
              isSpeaking: isUserSpeakingRef.current,
            })
          );
        }
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);

    } catch (err) {
      console.error("Failed to start voice call:", err);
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
      audioLevelRef.current = 0;
      setMiraState("idle");
    }
  };

  const stopCall = () => {
    setIsActive(false);
    setIsMuted(false);
    setMiraState("idle");
    audioLevelRef.current = 0;
    stopAudioPlayback();

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      recognitionRef.current = null;
    }
    if (turnTimerRef.current) {
      clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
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

  return (
    <div className="relative h-[calc(100vh-8.5rem)] w-full flex flex-col justify-between items-center select-none overflow-hidden bg-black">
      
      {/* Invisible spacer for vertical balance */}
      <div className="h-6"></div>

      {/* Central 3D Particle Sphere Canvas (Sleek Compact 1:1 Square) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <canvas ref={canvasRef} className="w-[380px] h-[380px] max-w-[80vw] max-h-[80vw] aspect-square" />
      </div>

      {/* Sleek Floating Bottom Controls */}
      <div className="z-10 w-full pb-8 flex justify-center items-center">
        {!isActive ? (
          <button 
            onClick={startCall}
            className="group relative flex items-center justify-center gap-2.5 px-8 py-3.5 bg-white text-black font-semibold rounded-full transition-all duration-300 shadow-[0_0_35px_rgba(255,255,255,0.25)] hover:shadow-[0_0_50px_rgba(255,255,255,0.4)] hover:scale-105 active:scale-95 text-sm"
          >
            <Mic size={18} className="transition-transform group-hover:scale-110" />
            <span>Start Live Call</span>
          </button>
        ) : (
          <div className="flex items-center gap-4 bg-zinc-900/80 backdrop-blur-xl px-5 py-2.5 rounded-full border border-zinc-800/80 shadow-2xl">
            {/* Mute Toggle Button */}
            <button
              onClick={toggleMute}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium transition-all ${
                isMuted 
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30" 
                  : "bg-zinc-800/80 text-zinc-300 border border-zinc-700/60 hover:bg-zinc-700/80 hover:text-white"
              }`}
            >
              {isMuted ? <MicOff size={15} /> : <Mic size={15} />}
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            {/* End Call Button */}
            <button 
              onClick={stopCall}
              className="flex items-center justify-center gap-2 px-5 py-2.5 bg-red-600/90 text-white border border-red-500/50 rounded-full font-medium text-xs hover:bg-red-600 transition-all shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:scale-105 active:scale-95"
            >
              <PhoneOff size={15} />
              <span>End Call</span>
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

export default MiraVoice;
