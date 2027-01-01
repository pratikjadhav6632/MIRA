const openaiService = require("../services/openaiService");
const pineconeService = require("../services/pineconeService");
const Memory = require("../models/Memory");
const Conversation = require("../models/Conversation");

// @desc    Get all conversations for user
// @route   GET /api/chat/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .select("-messages") // exclude messages for the list view to save bandwidth
      .sort({ updatedAt: -1 });
    res.status(200).json(conversations);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single conversation with messages
// @route   GET /api/chat/conversations/:id
// @access  Private
const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }
    res.status(200).json(conversation);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a conversation
// @route   DELETE /api/chat/conversations/:id
// @access  Private
const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }
    res.status(200).json({ message: "Conversation deleted" });
  } catch (error) {
    next(error);
  }
};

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

// @desc    Chat with MIRA (RAG over personal memories with low-latency streaming)
// @route   POST /api/chat
// @access  Private
const chatWithMira = async (req, res, next) => {
  try {
    const { query, conversationId, timezone, stream = true } = req.body;
    const userId = req.user._id;

    if (!query) {
      return res.status(400).json({ message: "Query is required" });
    }

    const isSmallTalk = isCasualGreetingOrSmallTalk(query);

    // 1. Parallelize conversation retrieval/creation and query embedding generation (skip embedding if small talk)
    const [conversation, queryVector] = await Promise.all([
      conversationId
        ? Conversation.findOne({ _id: conversationId, userId })
        : Conversation.create({
            userId,
            title: query.length > 30 ? query.substring(0, 30) + "..." : query,
            messages: []
          }),
      !isSmallTalk ? openaiService.generateEmbedding(query) : Promise.resolve(null)
    ]);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    let contextMemories = [];

    // 2. Fetch Relevant Memories from Pinecone only if not small talk
    if (!isSmallTalk && queryVector) {
      const matches = await pineconeService.searchSimilar(queryVector, userId.toString(), 8);
      const MIN_SIMILARITY_THRESHOLD = 0.45; // Filter out semantically unrelated vectors
      const relevantMatches = (matches || []).filter(m => (m.score || 0) >= MIN_SIMILARITY_THRESHOLD);

      if (relevantMatches.length > 0) {
        // Re-rank based on importanceScore
        const reRankedMatches = relevantMatches.map(match => {
          const importance = match.metadata?.importanceScore || 5;
          const combinedScore = (match.score * 0.7) + ((importance / 10) * 0.3);
          return { ...match, combinedScore };
        }).sort((a, b) => b.combinedScore - a.combinedScore).slice(0, 5);

        // 3. Fast Lean MongoDB query
        const vectorIds = reRankedMatches.map(match => match.id);
        const memories = await Memory.find({ vectorId: { $in: vectorIds } })
          .select("vectorId content type createdAt documentId")
          .populate("documentId", "originalName")
          .lean();
        
        contextMemories = vectorIds.map(id => memories.find(m => m.vectorId === id)).filter(Boolean);
      }
    }

    // Get the last 10 messages for short-term memory context
    const previousMessages = conversation.messages.slice(-10);

    // Save user message in conversation
    conversation.messages.push({ role: "user", content: query, contextUsed: contextMemories.length });

    // 4. Handle Streaming Response (Server-Sent Events) for sub-second TTFT
    const isStreamRequested = stream !== false && (req.headers.accept?.includes("text/event-stream") || req.body.stream !== false);

    if (isStreamRequested) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no"); // Disable proxy buffering for instant delivery
      if (res.flushHeaders) res.flushHeaders();

      // Initial metadata event
      res.write(`data: ${JSON.stringify({ type: "start", conversationId: conversation._id, contextUsed: contextMemories.length })}\n\n`);

      const openAiStream = await openaiService.streamChatResponse(query, contextMemories, previousMessages, timezone);
      let fullReply = "";

      for await (const chunk of openAiStream) {
        const token = chunk.choices[0]?.delta?.content || "";
        if (token) {
          fullReply += token;
          res.write(`data: ${JSON.stringify({ type: "chunk", text: token })}\n\n`);
        }
      }

      // Final completion event
      res.write(`data: ${JSON.stringify({ type: "done", fullText: fullReply, conversationId: conversation._id, contextUsed: contextMemories.length })}\n\n`);
      res.end();

      // Save AI response to DB
      conversation.messages.push({ role: "ai", content: fullReply, contextUsed: contextMemories.length });
      await conversation.save();

      // Background asynchronous memory extraction (fire-and-forget, does not block user)
      openaiService.extractAndSaveMemoryBackground(
        [...previousMessages, { role: "user", content: query }, { role: "assistant", content: fullReply }],
        userId,
        timezone
      ).catch(err => console.error("Background memory extraction error:", err));

      return;
    }

    // Non-streaming fallback
    let aiResponse = await openaiService.generateChatResponse(query, contextMemories, previousMessages, timezone);
    const replyText = typeof aiResponse === "object" ? (aiResponse.content || "") : aiResponse;

    conversation.messages.push({ role: "ai", content: replyText, contextUsed: contextMemories.length });
    await conversation.save();

    // Background memory extraction
    openaiService.extractAndSaveMemoryBackground(
      [...previousMessages, { role: "user", content: query }, { role: "assistant", content: replyText }],
      userId,
      timezone
    ).catch(err => console.error("Background memory extraction error:", err));

    res.status(200).json({ 
      conversationId: conversation._id,
      reply: replyText, 
      contextUsed: contextMemories.length 
    });
  } catch (error) {
    if (!res.headersSent) {
      next(error);
    } else {
      console.error("Error after headers sent:", error);
      res.end();
    }
  }
};

module.exports = {
  chatWithMira,
  getConversations,
  getConversation,
  deleteConversation
};
