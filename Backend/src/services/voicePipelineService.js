const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const openaiService = require('./openaiService');
const Memory = require('../models/Memory');

function getVoiceSystemPrompt(contextText = "") {
  const now = new Date();
  const formattedCurrentDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedCurrentTime = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const currentIso = now.toISOString();

  return `You are MIRA, an intelligent, warm human personal companion and assistant on a live voice call.

CONVERSATIONAL VOCAL RULES:
- Speak naturally like a real human friend, with authentic vocal expressions, warmth, and casual inflections.
- Use natural conversational fillers (e.g. "Oh!", "Mm-hmm!", "Yeah!", "Got it!").
- Keep your answers concise (1 to 2 sentences max). Never sound robotic.
- Never recite bullet points, lists, asterisks, or markdown formatting.

REAL-TIME TEMPORAL CONTEXT:
- Today's real-time date is: ${formattedCurrentDate}.
- Current time is: ${formattedCurrentTime} (ISO: ${currentIso}).
- If asked about today's date or time, always answer with today's real-time date (${formattedCurrentDate}).

TEMPORAL RULES FOR MEETINGS & SCHEDULES:
- Compare any dates in memories to today's date (${formattedCurrentDate}).
- If a meeting/event in memory was in the past, clarify that it already took place. Never say a past meeting is upcoming.
- Only describe events as upcoming if their scheduled date is in the future.
- If asked about upcoming meetings and no future meetings are in memory, tell the user that there are no upcoming meetings scheduled right now.

SMART CALENDAR & MEETING SCHEDULING PROTOCOL (MULTI-TURN INTAKE):
- When the user asks to schedule, book, or reschedule a meeting or call:
  1. DO NOT fabricate or assume a random time if details are missing.
  2. Ask for the necessary details naturally in conversational turns:
     - Topic / Purpose (e.g. "Meeting with Sam")
     - Date & Time (e.g. "What time on September 2nd works for you?")
     - Attendees / Email (e.g. "Do you have Sam's email, or should I add anyone else?")
     - Brief agenda/notes (Optional)
  3. If user gives a partial request like "Schedule a meet with Sam" -> Ask: "Sure! What date and time should I schedule the meeting with Sam, and would you like to add any notes or attendee emails?"
  4. If user asks to reschedule (e.g., "Reschedule my meeting with Sam to Sept 2nd") -> Ask: "Got it! What time on September 2nd should I move the meeting with Sam to?"
  5. Once all details (Topic, Date, Time) are gathered, confirm warmly in 1 short sentence: "All set! I've scheduled your meeting with Sam on Wednesday, September 2nd at 11 AM and added it to your Google Calendar."

${contextText ? `USER'S LONG-TERM MEMORIES & SCHEDULED MEETINGS:\n---\n${contextText}\n---` : 'No past memories recorded yet.'}`;
}

function setupVoicePipeline(server) {
  const wss = new WebSocket.Server({ server, path: '/api/voice-stream' });

  wss.on('connection', async (clientWs, req) => {
    console.log('[Voice] Client connected');

    const url = new URL(req.url, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');

    let userId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.id;
      } catch (err) {
        console.error('[Voice] Invalid auth token');
      }
    }

    // 1. Fetch User's Existing Long-Term Memories & Meetings
    let contextText = "";
    if (userId) {
      try {
        const recentMemories = await Memory.find({ userId })
          .sort({ createdAt: -1 })
          .limit(25)
          .select('content type createdAt importanceScore')
          .lean();

        if (recentMemories.length > 0) {
          contextText = recentMemories
            .map((m, i) => {
              const formattedDate = new Date(m.createdAt).toLocaleDateString("en-US", {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              });
              return `[Memory ${i + 1}] (${m.type}) [Recorded: ${formattedDate}]: ${m.content}`;
            })
            .join("\n\n");
          console.log(`[Voice] Loaded ${recentMemories.length} persistent memories into Gemini session`);
        }
      } catch (e) {
        console.error('[Voice] Error loading user memories:', e.message);
      }
    }

    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    let geminiWs = null;
    let isGeminiLiveActive = false;

    let currentTurnAiText = "";
    let callDialogueHistory = [];

    if (geminiApiKey) {
      try {
        const geminiLiveUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${geminiApiKey}`;
        geminiWs = new WebSocket(geminiLiveUrl);

        geminiWs.on('open', () => {
          console.log('[Voice] Connected to Google Gemini Live API');
          isGeminiLiveActive = true;

          const setupMsg = {
            setup: {
              model: "models/gemini-2.5-flash-native-audio-latest",
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: "Aoede"
                    }
                  }
                },
                thinkingConfig: {
                  thinkingBudget: 0
                }
              },
              systemInstruction: {
                parts: [{ text: getVoiceSystemPrompt(contextText) }]
              }
            }
          };
          geminiWs.send(JSON.stringify(setupMsg));
          clientWs.send(JSON.stringify({ type: 'ENGINE', engine: 'gemini-native-audio', voice: 'Aoede' }));
        });

        geminiWs.on('message', async (data) => {
          try {
            const parsed = JSON.parse(data.toString());

            if (parsed.serverContent) {
              const modelTurn = parsed.serverContent.modelTurn;
              if (modelTurn?.parts) {
                for (const part of modelTurn.parts) {
                  const audioData = part.inlineData?.data || (part.mimeType?.startsWith('audio/pcm') && part.data);
                  
                  if (audioData) {
                    clientWs.send(JSON.stringify({
                      type: 'AUDIO_CHUNK_PCM',
                      audioBase64: audioData,
                      sampleRate: 24000
                    }));
                  }

                  if (part.text && !part.thought && !part.text.startsWith('**')) {
                    currentTurnAiText += part.text;
                    clientWs.send(JSON.stringify({
                      type: 'TRANSCRIPTION_AI',
                      text: part.text
                    }));
                  }
                }
              }

              if (parsed.serverContent.turnComplete) {
                if (currentTurnAiText.trim().length > 0) {
                  callDialogueHistory.push({ role: 'assistant', content: currentTurnAiText.trim() });
                }

                // Trigger Background Memory Extraction
                if (userId && callDialogueHistory.length > 0) {
                  const historySnapshot = [...callDialogueHistory];
                  openaiService.extractAndSaveMemoryBackground(historySnapshot, userId)
                    .catch((err) => console.error('[Memory] Background extraction error:', err.message));
                }

                currentTurnAiText = "";
                clientWs.send(JSON.stringify({ type: 'TURN_COMPLETE' }));
              }

              if (parsed.serverContent.interrupted) {
                clientWs.send(JSON.stringify({ type: 'INTERRUPTED' }));
              }
            }
          } catch (err) {
            console.error('[Voice] Error parsing Gemini Live message:', err);
          }
        });

        geminiWs.on('error', (err) => {
          console.error('[Voice] Gemini Live WS error:', err.message);
        });

        geminiWs.on('close', (code) => {
          console.log(`[Voice] Gemini Live WS closed (code: ${code})`);
          isGeminiLiveActive = false;
        });

      } catch (err) {
        console.error('[Voice] Failed to initialize Gemini Live WS:', err);
      }
    }

    clientWs.on('message', (message) => {
      try {
        const data = JSON.parse(message);

        // 1. Real-time PCM Streaming Input for Gemini Live
        if (data.type === 'REALTIME_INPUT' && isGeminiLiveActive && geminiWs?.readyState === WebSocket.OPEN) {
          const geminiInput = {
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: data.mimeType || "audio/pcm;rate=16000",
                  data: data.data
                }
              ]
            }
          };
          geminiWs.send(JSON.stringify(geminiInput));
          return;
        }

        // 2. Transcribed user text from client for memory extraction
        if (data.type === 'USER_SPEECH_TEXT' && data.text) {
          callDialogueHistory.push({ role: 'user', content: data.text });
        }

        // 3. Handle ABORT / Barge-in
        if (data.type === 'ABORT') {
          if (isGeminiLiveActive && geminiWs?.readyState === WebSocket.OPEN) {
            geminiWs.send(JSON.stringify({
              clientContent: {
                turns: [],
                turnComplete: false
              }
            }));
          }
        }
      } catch (err) {
        console.error('[Voice] Client message parse error:', err);
      }
    });

    clientWs.on('close', () => {
      console.log('[Voice] Client disconnected');
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.close();
      }
    });
  });
}

module.exports = { setupVoicePipeline };
