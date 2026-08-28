const OpenAI = require("openai");

// Don't crash the server immediately if the API key is missing.
const apiKey = process.env.OPENAI_API_KEY || process.env.OPEN_AI_API;
let openai = null;

if (apiKey) {
  openai = new OpenAI({ apiKey });
}

/**
 * Generate a vector embedding for a given text string.
 * Uses the highly efficient text-embedding-3-small model.
 * @param {string} text 
 * @returns {Array<number>} The embedding vector
 */
const generateEmbedding = async (text) => {
  if (!openai) {
    throw new Error("OpenAI API key is missing. Please configure it in your .env file.");
  }
  
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
      encoding_format: "float",
    });
    
    return response.data[0].embedding;
  } catch (error) {
    console.error("OpenAI Embedding Error:", error.message);
    throw new Error("Failed to generate embedding");
  }
};

/**
 * Transcribe an audio file using OpenAI Whisper.
 * @param {string} filePath - Path to the local audio file
 * @returns {string} The transcribed text
 */
const transcribeAudio = async (filePath) => {
  if (!openai) {
    throw new Error("OpenAI API key is missing.");
  }
  
  const fs = require('fs');
  try {
    const response = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-1",
    });
    return response.text;
  } catch (error) {
    console.error("OpenAI Whisper Error:", error.message);
    throw new Error("Failed to transcribe audio");
  }
};

/**
 * Generate a conversational response using OpenAI Chat Completions.
 * @param {string} query - The user's query
 * @param {Array} contextMemories - The memories retrieved from Pinecone/MongoDB
 * @param {Array} previousMessages - The previous conversation messages
 * @param {string} userTimezone - Optional user timezone
 */
const generateChatResponse = async (query, contextMemories, previousMessages = [], userTimezone = null) => {
  if (!openai) {
    throw new Error("OpenAI API key is missing.");
  }

  try {
    const now = new Date();
    const timeZone = userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

    const formattedCurrentDate = now.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone,
    });
    const formattedCurrentTime = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZone,
    });
    const currentIso = now.toISOString();

    const contextText = contextMemories
      .map((m, i) => {
        const memoryDate = m.createdAt
          ? new Date(m.createdAt).toLocaleDateString("en-US", {
              weekday: "short",
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              timeZone,
            })
          : "Unknown date";
        const docSource = m.documentId && m.documentId.originalName ? ` from document '${m.documentId.originalName}'` : "";
        return `[Memory ${i + 1}] (${m.type}) [Recorded on: ${memoryDate}]${docSource}:\n${m.content}`;
      })
      .join("\n\n");

    const formattedHistory = previousMessages.map(msg => ({
      role: msg.role === 'ai' ? 'assistant' : 'user',
      content: msg.content
    }));

    const tools = [
      {
        type: "function",
        function: {
          name: "save_memory",
          description: "Save a new important fact, event, preference, or goal about the user to their long-term memory. Use this whenever the user shares a new detail that should be remembered.",
          parameters: {
            type: "object",
            properties: {
              content: {
                type: "string",
                description: "The fact to remember. Write it from the user's perspective (e.g., 'My meeting with Sam is moved to July 29th').",
              },
              type: {
                type: "string",
                enum: ["Note", "Decision", "Goal"],
                description: "The category of the memory. Default to Note.",
              },
              importanceScore: {
                type: "number",
                description: "Rate the importance of this memory from 1 to 10 (10 being crucial life goals or core preferences, 1 being trivial passing thoughts)."
              },
              relationships: {
                type: "array",
                description: "List of entity relationships found in this memory (e.g., subject: 'Alice', relation: 'LOVES', object: 'Pizza').",
                items: {
                  type: "object",
                  properties: {
                    subject: { type: "string" },
                    relation: { type: "string" },
                    object: { type: "string" }
                  },
                  required: ["subject", "relation", "object"]
                }
              }
            },
            required: ["content", "importanceScore"]
          }
        }
      }
    ];

    const messages = [
      {
        role: "system",
        content: `You are MIRA, a highly intelligent, empathetic, and context-aware personal AI assistant.

REAL-TIME CURRENT TEMPORAL AWARENESS:
- The CURRENT REAL-TIME date is: ${formattedCurrentDate}.
- The CURRENT REAL-TIME time is: ${formattedCurrentTime} (Timezone: ${timeZone}, ISO: ${currentIso}).
- If the user asks what today's date is or what time it is, always reply with this exact current real-time date/time (${formattedCurrentDate}).

TEMPORAL REASONING & MEETING/EVENT RULES:
1. Compare all dates and events found in memories against the CURRENT REAL-TIME date (${formattedCurrentDate}).
2. PAST EVENTS / MEETINGS: If a meeting, event, or task date mentioned in the memory context occurred before today, it is in the PAST and has already taken place. Clearly tell the user that this meeting/event happened in the past on that specified date (e.g., "You had a meeting with Robert on August 3rd, but that has already passed."). Never describe past meetings as upcoming.
3. UPCOMING EVENTS / MEETINGS: Only describe an event or meeting as "upcoming" if its date is scheduled in the FUTURE (after ${formattedCurrentDate}).
4. If asked about upcoming meetings and no future meetings exist in the memories, state clearly that there are no upcoming meetings scheduled based on your current memory records, and mention any past meetings that already took place.

MEMORY & CONTEXT USAGE:
- You have access to the user's personal memories and logs. Use the provided memory context to answer their query accurately.
- If a retrieved memory is from an uploaded document, please cite the document name if you use it in your response (e.g. "According to your document 'book.pdf'...").
- If the context doesn't contain the answer, rely on your general knowledge but admit that you don't have a specific memory of it.
- Be concise, helpful, and speak in a friendly tone.

Here are the retrieved relevant memories:
---
${contextText || "No relevant memories found."}
---`
      },
      ...formattedHistory,
      { role: "user", content: query }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: messages,
      tools: tools,
      tool_choice: "auto",
      temperature: 0.7,
    });

    const message = response.choices[0].message;

    if (message.tool_calls && message.tool_calls.length > 0) {
      return { 
        type: "tool_calls", 
        toolCalls: message.tool_calls,
        originalMessages: messages,
        assistantMessage: message 
      };
    }

    return { type: "text", content: message.content };
  } catch (error) {
    console.error("OpenAI Chat Error:", error.message);
    throw new Error("Failed to generate chat response");
  }
};

/**
 * Generates the final text response after a tool has been executed.
 */
const generateFollowUpResponse = async (originalMessages, assistantMessage, toolResponses) => {
  try {
    const messages = [
      ...originalMessages,
      assistantMessage,
      ...toolResponses
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: messages,
      temperature: 0.7,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("OpenAI Follow Up Error:", error.message);
    throw new Error("Failed to generate follow up chat response");
  }
};

// Generate weekly/periodic reflection based on recent memories
const generateReflection = async (memories, period = "Weekly") => {
  if (!memories || memories.length === 0) return null;

  try {
    const now = new Date();
    const formattedCurrentDate = now.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const memoryContext = memories.map(m => `[${m.type}] ${new Date(m.createdAt).toLocaleString()}: ${m.content}`).join("\n");
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Using mini for cost efficiency on long contexts
      messages: [
        {
          role: "system",
          content: `You are MIRA, a thoughtful personal AI assistant. The current date is ${formattedCurrentDate}. Your task is to generate a comprehensive, highly insightful ${period} reflection for the user based on their recent memories, goals, decisions, and voice journals.
          
Format your response in Markdown with the following sections (use beautiful emojis):
1. 🌟 **The Big Picture**: A high-level summary of the user's focus this period.
2. 🧵 **Emerging Themes**: Identify patterns, recurring thoughts, or interconnected ideas across their different projects/spaces.
3. 🎯 **Goal Progress & Decisions**: Analyze the decisions made and how they map to their goals. 
4. 💡 **Actionable Insights**: Provide 2-3 tailored pieces of advice, next steps, or profound questions for them to ponder.

Write in a supportive, deeply analytical, and personal tone. Speak directly to the user (e.g., "You focused heavily on..."). Make them feel understood. Do not regurgitate their memories verbatim, synthesize them into profound insights.`
        },
        {
          role: "user",
          content: `Here are my recorded thoughts and memories from this period:\n\n${memoryContext}`
        }
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("OpenAI Reflection Generation Error:", error.message);
    throw error;
  }
};

/**
 * Stream a conversational response using OpenAI Chat Completions for ultra-low latency (<1s TTFT).
 * @param {string} query - The user's query
 * @param {Array} contextMemories - The memories retrieved from Pinecone/MongoDB
 * @param {Array} previousMessages - The previous conversation messages
 * @param {string} userTimezone - Optional user timezone
 */
const streamChatResponse = async (query, contextMemories, previousMessages = [], userTimezone = null) => {
  if (!openai) {
    throw new Error("OpenAI API key is missing.");
  }

  const now = new Date();
  const timeZone = userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const formattedCurrentDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone,
  });
  const formattedCurrentTime = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone,
  });
  const currentIso = now.toISOString();

  const contextText = contextMemories
    .map((m, i) => {
      const memoryDate = m.createdAt
        ? new Date(m.createdAt).toLocaleDateString("en-US", {
            weekday: "short",
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone,
          })
        : "Unknown date";
      const docSource = m.documentId && m.documentId.originalName ? ` from document '${m.documentId.originalName}'` : "";
      return `[Memory ${i + 1}] (${m.type}) [Recorded on: ${memoryDate}]${docSource}:\n${m.content}`;
    })
    .join("\n\n");

  const formattedHistory = previousMessages.map(msg => ({
    role: msg.role === 'ai' ? 'assistant' : 'user',
    content: msg.content
  }));

  const messages = [
    {
      role: "system",
      content: `You are MIRA, a highly intelligent, empathetic, and context-aware personal AI assistant.

REAL-TIME CURRENT TEMPORAL AWARENESS:
- The CURRENT REAL-TIME date is: ${formattedCurrentDate}.
- The CURRENT REAL-TIME time is: ${formattedCurrentTime} (Timezone: ${timeZone}, ISO: ${currentIso}).
- If the user asks what today's date is or what time it is, always reply with this exact current real-time date/time (${formattedCurrentDate}).

TEMPORAL REASONING & MEETING/EVENT RULES:
1. Compare all dates and events found in memories against the CURRENT REAL-TIME date (${formattedCurrentDate}).
2. PAST EVENTS / MEETINGS: If a meeting, event, or task date mentioned in the memory context occurred before today, it is in the PAST and has already taken place. Clearly tell the user that this meeting/event happened in the past on that specified date (e.g., "You had a meeting with Robert on August 3rd, but that has already passed."). Never describe past meetings as upcoming.
3. UPCOMING EVENTS / MEETINGS: Only describe an event or meeting as "upcoming" if its date is scheduled in the FUTURE (after ${formattedCurrentDate}).
4. If asked about upcoming meetings and no future meetings exist in the memories, state clearly that there are no upcoming meetings scheduled based on your current memory records, and mention any past meetings that already took place.

MEMORY & CONTEXT USAGE:
- You have access to the user's personal memories and logs. Use the provided memory context to answer their query accurately.
- If a retrieved memory is from an uploaded document, please cite the document name if you use it in your response (e.g. "According to your document 'book.pdf'...").
- If the context doesn't contain the answer, rely on your general knowledge but admit that you don't have a specific memory of it.
- Be concise, helpful, and speak in a friendly tone.

Here are the retrieved relevant memories:
---
${contextText || "No relevant memories found."}
---`
    },
    ...formattedHistory,
    { role: "user", content: query }
  ];

  return await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: messages,
    stream: true,
    temperature: 0.7,
  });
};

/**
 * Extract and save memories in background without delaying user chat response.
 */
const extractAndSaveMemoryBackground = async (messages, userId) => {
  if (!userId || !messages || messages.length === 0 || !openai) return;
  try {
    const Memory = require("../models/Memory");
    const pineconeService = require("./pineconeService");
    const neo4jService = require("./neo4jService");
    const mongoose = require("mongoose");

    const tools = [
      {
        type: "function",
        function: {
          name: "save_memory",
          description: "Save a new important fact, event, preference, or goal about the user to their long-term memory. Use this whenever the user shares a new detail that should be remembered.",
          parameters: {
            type: "object",
            properties: {
              content: { type: "string", description: "The fact to remember. Write it from the user's perspective." },
              type: { type: "string", enum: ["Note", "Decision", "Goal"], description: "The category of the memory." },
              importanceScore: { type: "number", description: "Rate the importance from 1 to 10." },
              relationships: {
                type: "array",
                description: "List of entity relationships found in this memory (e.g., subject: 'Alice', relation: 'LOVES', object: 'Pizza').",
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

    const formattedMessages = messages.map(msg => ({
      role: msg.role === 'ai' ? 'assistant' : msg.role,
      content: msg.content
    }));

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a background memory processor. If the user tells you to remember something, or shares a newly learned fact/decision/preference/event, call the save_memory tool. Otherwise, return normally." },
        ...formattedMessages
      ],
      tools: tools,
      tool_choice: "auto",
    });

    const message = response.choices[0].message;
    if (message.tool_calls && message.tool_calls.length > 0) {
      for (const toolCall of message.tool_calls) {
        if (toolCall.function.name === "save_memory") {
          const args = JSON.parse(toolCall.function.arguments);
          const vectorId = new mongoose.Types.ObjectId().toString();
          const vector = await generateEmbedding(args.content);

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
          console.log("[Background Memory] Saved memory:", args.content);
        }
      }
    }
  } catch (error) {
    console.error("Background memory extraction error:", error.message);
  }
};

module.exports = {
  openai,
  generateEmbedding,
  transcribeAudio,
  generateChatResponse,
  streamChatResponse,
  extractAndSaveMemoryBackground,
  generateFollowUpResponse,
  generateReflection
};
