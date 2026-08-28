const Memory = require("../models/Memory");
const User = require("../models/User");
const openaiService = require("../services/openaiService");
const pineconeService = require("../services/pineconeService");
const mongoose = require("mongoose");

// @desc    Save a memory (Text -> Vector -> MongoDB)
// @route   POST /api/memories
// @access  Private
const saveMemory = async (req, res, next) => {
  try {
    const { content, spaceId, type, importanceScore } = req.body;
    const userId = req.user._id;

    if (!content) {
      return res.status(400).json({ message: "Content is required" });
    }

    // Privacy Check
    const user = await User.findById(userId);
    if (!user.memoryEnabled) {
      return res.status(403).json({ message: "Memory recording is paused. Enable it in settings to save new memories." });
    }

    // 1. Generate unique vector ID
    const vectorId = new mongoose.Types.ObjectId().toString();

    // 2. Generate OpenAI Embedding
    const vector = await openaiService.generateEmbedding(content);

    // 3. Save to Pinecone
    await pineconeService.upsertVector(vectorId, vector, {
      userId: userId.toString(),
      type: type || "Note",
      importanceScore: importanceScore || 5,
    });

    // 4. Save to MongoDB
    const memory = await Memory.create({
      userId,
      spaceId: spaceId || null,
      content,
      type: type || "Note",
      vectorId,
      importanceScore: importanceScore || 5,
    });

    res.status(201).json(memory);
  } catch (error) {
    next(error);
  }
};

// @desc    Natural Language Search over memories
// @route   POST /api/memories/search
// @access  Private
const searchMemories = async (req, res, next) => {
  try {
    const { query, topK } = req.body;
    const userId = req.user._id;

    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    // 1. Embed the search query
    const queryVector = await openaiService.generateEmbedding(query);

    // 2. Search Pinecone (ask for top 20 to allow reranking)
    const matches = await pineconeService.searchSimilar(queryVector, userId.toString(), 20);

    if (!matches || matches.length === 0) {
      return res.status(200).json({ results: [], message: "No relevant memories found" });
    }

    // Re-rank based on importanceScore
    const reRankedMatches = matches.map(match => {
      const importance = match.metadata?.importanceScore || 5;
      const combinedScore = (match.score * 0.7) + ((importance / 10) * 0.3);
      return { ...match, combinedScore };
    }).sort((a, b) => b.combinedScore - a.combinedScore).slice(0, topK || 5);

    // 3. Fetch full documents from MongoDB
    const vectorIds = reRankedMatches.map(match => match.id);
    const memories = await Memory.find({ vectorId: { $in: vectorIds } }).populate("spaceId", "name");

    // Order results to match Pinecone's relevance scoring
    const orderedMemories = vectorIds.map(id => memories.find(m => m.vectorId === id)).filter(Boolean);

    res.status(200).json({ results: orderedMemories });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle Memory Privacy
// @route   PUT /api/memories/toggle
// @access  Private
const toggleMemory = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.memoryEnabled = !user.memoryEnabled;
    await user.save();
    
    res.status(200).json({ 
      message: `Memory engine ${user.memoryEnabled ? 'enabled' : 'paused'}`,
      memoryEnabled: user.memoryEnabled 
    });
  } catch (error) {
    next(error);
  }
};

const fs = require('fs');

// @desc    Upload voice, transcribe, and save as memory
// @route   POST /api/memories/voice
// @access  Private
const saveVoiceMemory = async (req, res, next) => {
  try {
    const { spaceId } = req.body;
    const userId = req.user._id;

    if (!req.file) {
      return res.status(400).json({ message: "No audio file provided" });
    }

    // Privacy Check
    const user = await User.findById(userId);
    if (!user.memoryEnabled) {
      fs.unlinkSync(req.file.path); // Cleanup
      return res.status(403).json({ message: "Memory recording is paused. Enable it in settings to save new memories." });
    }

    // Add .webm extension so OpenAI recognizes the format
    const tempFilePath = req.file.path + '.webm';
    fs.renameSync(req.file.path, tempFilePath);

    // 1. Transcribe audio
    const transcribedText = await openaiService.transcribeAudio(tempFilePath);

    // 2. Cleanup the temp file
    fs.unlinkSync(tempFilePath);

    if (!transcribedText) {
      return res.status(400).json({ message: "Could not transcribe audio" });
    }

    // 3. Generate Vector Embedding
    const vectorId = new mongoose.Types.ObjectId().toString();
    const vector = await openaiService.generateEmbedding(transcribedText);

    // 4. Save to Pinecone
    await pineconeService.upsertVector(vectorId, vector, {
      userId: userId.toString(),
      type: "VoiceJournal",
    });

    // 5. Save to MongoDB
    const memory = await Memory.create({
      userId,
      spaceId: spaceId || null,
      content: transcribedText,
      type: "VoiceJournal",
      vectorId,
    });

    res.status(201).json(memory);
  } catch (error) {
    const tempFilePath = req.file ? req.file.path + '.webm' : null;
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    } else if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

module.exports = {
  saveMemory,
  searchMemories,
  toggleMemory,
  saveVoiceMemory
};
