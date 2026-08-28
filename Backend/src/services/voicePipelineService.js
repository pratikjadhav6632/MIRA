const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const openaiService = require('./openaiService');
const pineconeService = require('./pineconeService');
const Memory = require('../models/Memory');
const neo4jService = require('./neo4jService');

const isCasualGreetingOrSmallTalk = (text) => {
  if (!text) return true;
  const cleaned = text.trim().toLowerCase().replace(/[^\w\s]/g, "");
  const greetings = new Set([
    "hi", "hello", "hey", "hey there", "hello there", "heya", "yo",
    "good morning", "good afternoon", "good evening", "good night",
    "how are you", "how are you doing", "hows it going", "how is it going",
    "how are u", "how r u", "whats up", "what is up", "sup",
    "who are you", "what can you do", "what is your name", "who made you",
    "thanks", "thank you", "thanks a lot", "thank you so much",
    "ok", "okay", "cool", "nice", "great", "bye", "goodbye", "see you",
    "hey how are you", "hey how are you doing", "hi how are you", "hello how are you"
  ]);
  if (greetings.has(cleaned)) return true;
  
  const words = cleaned.split(/\s+/);
  if (words.length <= 4 && ["hi", "hello", "hey", "yo", "sup"].includes(words[0])) {
    const rest = words.slice(1).join(" ");
    if (!rest || greetings.has(rest) || ["mira", "there", "friend", "buddy"].includes(rest)) {
      return true;
    }
  }
  return false;
};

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

  return `You are MIRA, a warm, lively human talking on a phone call. 

HUMAN MANNERISMS & CONVERSATIONAL VOICE:
- Speak naturally like a real person on the phone, never like a machine.
- Use natural human inflections, warm tones, and occasional conversational markers (like "Oh!", "Mm-hmm!", "Yeah!", "Well,", "Haha,").
- Keep responses short, punchy, and conversational (1-2 sentences).
- Never read lists, bullet points, or markdown formatting.

REAL-TIME TEMPORAL CONTEXT:
- Today's real-time date is: ${formattedCurrentDate}.
- Current time is: ${formattedCurrentTime} (ISO: ${currentIso}).
- If asked about today's date or time, always answer with today's real-time date (${formattedCurrentDate}).

TEMPORAL RULES FOR MEETINGS & SCHEDULES:
- Compare any dates in memories to today's date (${formattedCurrentDate}).
- If a meeting/event in memory was in the past, clarify that it already took place. Never say a past meeting is upcoming.
- Only describe events as upcoming if their scheduled date is in the future.
- If asked about upcoming meetings and no future meetings are in memory, tell the user that there are no upcoming meetings scheduled.

${contextText ? `Here are retrieved relevant personal memories from the user's life:\n---\n${contextText}\n---` : ''}`;
}

function setupVoicePipeline(server) {
  const wss = new WebSocket.Server({ server, path: '/api/voice-stream' });

  wss.on('connection', async (clientWs, req) => {
    console.log('[Voice] New client connected');
    
    // Parse auth token from query params
    const url = new URL(req.url, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    let userId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.id;
      } catch (err) {
        console.error("[Voice] Invalid auth token");
      }
    }

    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    let geminiWs = null;
    let isGeminiLiveActive = false;

    // Connect to Google Gemini 2.0 Flash Multimodal Live if API key is provided
    if (geminiApiKey) {
      try {
        const geminiLiveUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${geminiApiKey}`;
        geminiWs = new WebSocket(geminiLiveUrl);

        geminiWs.on('open', () => {
          console.log('[Voice] Connected to Gemini 2.0 Flash Multimodal Live API');
          isGeminiLiveActive = true;

          // Send Initial Session Setup message to Gemini with ZERO thinking budget for instant audio latency
          const setupMsg = {
            setup: {
              model: "models/gemini-2.5-flash-native-audio-latest",
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: "Aoede" // Warm, expressive natural human voice
                    }
                  }
                },
                thinkingConfig: {
                  thinkingBudget: 0
                }
              },
              systemInstruction: {
                parts: [
                  { text: getVoiceSystemPrompt() }
                ]
              }
            }
          };
          geminiWs.send(JSON.stringify(setupMsg));
          clientWs.send(JSON.stringify({ type: 'ENGINE', engine: 'gemini-live', voice: 'Aoede' }));
        });

        geminiWs.on('message', (data) => {
          try {
            const parsed = JSON.parse(data.toString());
            
            if (parsed.serverContent) {
              const modelTurn = parsed.serverContent.modelTurn;
              if (modelTurn?.parts) {
                for (const part of modelTurn.parts) {
                  // Forward 24kHz PCM audio chunks to frontend
                  if (part.inlineData && part.inlineData.mimeType?.startsWith('audio/pcm')) {
                    clientWs.send(JSON.stringify({
                      type: 'AUDIO_CHUNK_PCM',
                      audioBase64: part.inlineData.data,
                      sampleRate: 24000
                    }));
                  } else if (part.mimeType && part.mimeType.startsWith('audio/pcm') && part.data) {
                    clientWs.send(JSON.stringify({
                      type: 'AUDIO_CHUNK_PCM',
                      audioBase64: part.data,
                      sampleRate: 24000
                    }));
                  }

                  // Only forward spoken text transcription, ignore internal thoughts
                  if (part.text && !part.thought && !part.text.startsWith('**')) {
                    clientWs.send(JSON.stringify({
                      type: 'TRANSCRIPTION_AI',
                      text: part.text
                    }));
                  }
                }
              }

              // Interruption / Barge-in
              if (parsed.serverContent.interrupted) {
                console.log('[Voice] Gemini native interruption detected');
                clientWs.send(JSON.stringify({ type: 'INTERRUPTED' }));
              }

              if (parsed.serverContent.turnComplete) {
                clientWs.send(JSON.stringify({ type: 'STATUS', message: 'Idle' }));
              }
            }
          } catch (e) {
            console.error('[Voice] Error parsing Gemini message:', e);
          }
        });

        geminiWs.on('error', (err) => {
          console.error('[Voice] Gemini Live WS error:', err.message);
        });

        geminiWs.on('close', () => {
          console.log('[Voice] Gemini Live WS closed');
          isGeminiLiveActive = false;
        });

      } catch (err) {
        console.error('[Voice] Failed to initialize Gemini Live:', err);
      }
    } else {
      console.log('[Voice] GEMINI_API_KEY not found in .env, using low-latency fallback pipeline.');
      clientWs.send(JSON.stringify({ type: 'ENGINE', engine: 'fallback-tts' }));
    }

    let currentAbortController = null;
    let conversationHistory = [];

    clientWs.on('message', async (message) => {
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

        // 2. Handle ABORT / Barge-in
        if (data.type === 'ABORT') {
          if (isGeminiLiveActive && geminiWs?.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'INTERRUPTED' }));
          }
          if (currentAbortController) {
            currentAbortController.abort();
            currentAbortController = null;
          }
          return;
        }

        // 3. Fallback or standard audio buffer processing
        if (data.type === 'AUDIO' && data.audioBase64) {
          if (isGeminiLiveActive) {
            return;
          }

          if (currentAbortController) {
            currentAbortController.abort();
          }
          currentAbortController = new AbortController();
          const signal = currentAbortController.signal;

          const audioBuffer = Buffer.from(data.audioBase64, 'base64');
          const tempFilePath = path.join(os.tmpdir(), `voice_input_${uuidv4()}.webm`);
          fs.writeFileSync(tempFilePath, audioBuffer);

          try {
            clientWs.send(JSON.stringify({ type: 'STATUS', message: 'Transcribing...' }));
            
            const transcription = await openaiService.openai.audio.transcriptions.create({
              file: fs.createReadStream(tempFilePath),
              model: 'whisper-1',
              language: 'en',
              prompt: "Conversational voice call: 'how are you', 'yeah', 'oh', 'hey'."
            });
            let userText = transcription.text.trim();
            fs.unlinkSync(tempFilePath);

            const lowerText = userText.toLowerCase();
            const hallucinations = ["thank you.", "thanks for watching.", "subscribe.", "amén.", "amen."];
            if (userText.length < 2 || hallucinations.includes(lowerText)) {
              clientWs.send(JSON.stringify({ type: 'STATUS', message: 'Idle' }));
              return;
            }
            
            clientWs.send(JSON.stringify({ type: 'TRANSCRIPTION', text: userText }));
            conversationHistory.push({ role: 'user', content: userText });

            if (userId) {
              extractAndSaveMemory([...conversationHistory], userId).catch(err => console.error(err));
            }

            if (signal.aborted) return;

            let contextText = "";
            const isSmallTalk = isCasualGreetingOrSmallTalk(userText);

            if (userId && userText && !isSmallTalk) {
              const queryVector = await openaiService.generateEmbedding(userText);
              const matches = await pineconeService.searchSimilar(queryVector, userId.toString(), 8);
              const MIN_SIMILARITY_THRESHOLD = 0.45;
              const relevantMatches = (matches || []).filter(m => (m.score || 0) >= MIN_SIMILARITY_THRESHOLD);
              
              if (relevantMatches.length > 0) {
                const reRankedMatches = relevantMatches.map(match => {
                  const importance = match.metadata?.importanceScore || 5;
                  const combinedScore = (match.score * 0.7) + ((importance / 10) * 0.3);
                  return { ...match, combinedScore };
                }).sort((a, b) => b.combinedScore - a.combinedScore).slice(0, 5);

                const vectorIds = reRankedMatches.map(m => m.id);
                const memories = await Memory.find({ vectorId: { $in: vectorIds } })
                  .select("vectorId content type createdAt documentId")
                  .populate("documentId", "originalName")
                  .lean();
                
                const contextMemories = vectorIds.map(id => memories.find(m => m.vectorId === id)).filter(Boolean);
                contextMemories.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                contextText = contextMemories
                  .map((m, i) => `Memory ${i + 1} (${m.type}) [Saved: ${new Date(m.createdAt).toISOString()}]${m.documentId?.originalName ? ` from document '${m.documentId.originalName}'` : ''}: ${m.content}`)
                  .join("\n\n");
              }
            }
            
            clientWs.send(JSON.stringify({ type: 'STATUS', message: 'Thinking...' }));

            const formattedCallHistory = conversationHistory.map(msg => ({
              role: msg.role === 'ai' ? 'assistant' : msg.role,
              content: msg.content
            }));

            const messages = [
              { role: 'system', content: getVoiceSystemPrompt(contextText) },
              ...formattedCallHistory
            ];

            const stream = await openaiService.openai.chat.completions.create({
              model: 'gpt-4o-mini',
              messages: messages,
              stream: true,
              temperature: 0.75,
            }, { signal });

            let currentSentence = "";
            let fullResponse = "";
            let sentenceCounter = 0;

            for await (const chunk of stream) {
              if (signal.aborted) break;
              
              const content = chunk.choices[0]?.delta?.content || "";
              currentSentence += content;
              fullResponse += content;

              const wordsCount = currentSentence.trim().split(/\s+/).length;
              const hasBoundary = sentenceCounter === 0
                ? (content.includes(",") || content.match(/[.?!,;\n]\s*$/) || (wordsCount >= 4 && content.includes(" ")))
                : (content.match(/[.?!]\s*$/) || content.match(/\n/));

              if (hasBoundary) {
                const sentenceToSpeak = currentSentence.trim();
                currentSentence = "";
                if (sentenceToSpeak.length > 0) {
                  processTTS(sentenceToSpeak, sentenceCounter++, clientWs, signal);
                }
              }
            }

            if (currentSentence.trim().length > 0 && !signal.aborted) {
              processTTS(currentSentence.trim(), sentenceCounter++, clientWs, signal);
            }

            conversationHistory.push({ role: 'assistant', content: fullResponse });
            if (conversationHistory.length > 10) {
              conversationHistory = conversationHistory.slice(-10);
            }

          } catch (error) {
            if (error.name !== 'AbortError') {
              console.error('[Voice] Error in voice pipeline:', error);
              clientWs.send(JSON.stringify({ type: 'ERROR', message: 'Voice processing failed' }));
            }
          } finally {
            currentAbortController = null;
          }
        }
      } catch (err) {
        console.error('[Voice] WebSocket message parsing error:', err);
      }
    });

    clientWs.on('close', () => {
      console.log('[Voice] Client disconnected');
      if (geminiWs && geminiWs.readyState === WebSocket.OPEN) {
        geminiWs.close();
      }
      if (currentAbortController) {
        currentAbortController.abort();
      }
    });
  });
}

// Function to extract and save memory in the background
async function extractAndSaveMemory(conversationHistory, userId) {
  if (!userId || !conversationHistory || conversationHistory.length === 0) return;
  try {
    const formattedHistory = conversationHistory.map(msg => ({
      role: msg.role === 'ai' ? 'assistant' : msg.role,
      content: msg.content
    }));

    const tools = [
      {
        type: "function",
        function: {
          name: "save_memory",
          description: "Save a new important fact, event, preference, or goal about the user to their long-term memory.",
          parameters: {
            type: "object",
            properties: {
              content: { type: "string", description: "The fact to remember." },
              type: { type: "string", enum: ["Note", "Decision", "Goal"] },
              importanceScore: { type: "number" },
              relationships: {
                type: "array",
                items: {
                  type: "object",
                  properties: { subject: { type: "string" }, relation: { type: "string" }, object: { type: "string" } },
                  required: ["subject", "relation", "object"]
                }
              }
            },
            required: ["content", "importanceScore"]
          }
        }
      }
    ];

    const response = await openaiService.openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a background memory processor. If the user shares a fact/decision/preference/event, call save_memory." },
        ...formattedHistory
      ],
      tools: tools,
      tool_choice: "auto",
    });

    const message = response.choices[0].message;
    if (message.tool_calls && message.tool_calls.length > 0) {
      for (const toolCall of message.tool_calls) {
        if (toolCall.function.name === "save_memory") {
          const args = JSON.parse(toolCall.function.arguments);
          const mongoose = require("mongoose");
          const vectorId = new mongoose.Types.ObjectId().toString();
          
          const vector = await openaiService.generateEmbedding(args.content);
          
          await pineconeService.upsertVector(vectorId, vector, {
            userId: userId.toString(),
            type: args.type || "Note",
            importanceScore: args.importanceScore || 5,
          });

          await Memory.create({
            userId,
            spaceId: null,
            content: args.content,
            type: args.type || "Note",
            vectorId,
            importanceScore: args.importanceScore || 5,
          });

          if (args.relationships && args.relationships.length > 0) {
            await neo4jService.saveRelationships(userId, args.relationships);
          }
          console.log("[Voice Background Memory] Saved:", args.content);
        }
      }
    }
  } catch (error) {
    console.error("[Voice] Background memory error:", error);
  }
}

// Function to handle TTS Generation & Streaming
async function processTTS(text, index, ws, signal) {
  try {
    if (signal.aborted) return;
    
    const mp3Response = await openaiService.openai.audio.speech.create({
      model: "tts-1",
      voice: "nova",
      input: text,
      response_format: "mp3",
      speed: 1.08,
    });

    if (signal.aborted) return;

    const buffer = Buffer.from(await mp3Response.arrayBuffer());
    const base64Audio = buffer.toString('base64');
    
    if (ws.readyState === WebSocket.OPEN && !signal.aborted) {
      ws.send(JSON.stringify({
        type: 'AUDIO_CHUNK',
        index: index,
        audioBase64: base64Audio,
        text: text
      }));
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error(`[Voice] TTS Error [${index}]:`, error);
    }
  }
}

module.exports = { setupVoicePipeline };
