const Document = require("../models/Document");
const Memory = require("../models/Memory");
const fs = require("fs");
const pdfParse = require("pdf-parse");
const mongoose = require("mongoose");
const openaiService = require("../services/openaiService");
const pineconeService = require("../services/pineconeService");

// @desc    Upload and process a document
// @route   POST /api/documents
// @access  Private
const uploadDocument = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const userId = req.user._id;

    // 1. Create Document record in Mongo
    const document = await Document.create({
      userId,
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    });

    // 2. Read and parse file
    let text = "";
    if (file.mimetype === "application/pdf") {
      const dataBuffer = fs.readFileSync(file.path);
      const data = await pdfParse(dataBuffer);
      text = data.text;
    } else {
      text = fs.readFileSync(file.path, "utf8");
    }

    // 3. Chunk the text (simple overlapping chunks)
    const chunks = [];
    const chunkSize = 1000;
    const overlap = 200;
    
    for (let i = 0; i < text.length; i += (chunkSize - overlap)) {
      chunks.push(text.substring(i, i + chunkSize));
    }

    // 4. Generate embeddings and save chunks
    const chunkPromises = chunks.map(async (chunkText, index) => {
      if (!chunkText.trim()) return;

      const vectorId = new mongoose.Types.ObjectId().toString();
      const vector = await openaiService.generateEmbedding(chunkText);

      // Save to Pinecone
      await pineconeService.upsertVector(vectorId, vector, {
        userId: userId.toString(),
        type: "DocumentChunk",
        documentId: document._id.toString(),
        documentName: file.originalname,
        importanceScore: 5 // Default for docs
      });

      // Save to Mongo
      await Memory.create({
        userId,
        spaceId: null,
        content: chunkText,
        type: "DocumentChunk",
        vectorId,
        documentId: document._id,
        importanceScore: 5,
      });
    });

    await Promise.all(chunkPromises);

    // Clean up local file
    fs.unlinkSync(file.path);

    res.status(201).json({ message: "Document uploaded and processed successfully", document });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get user's documents
// @route   GET /api/documents
// @access  Private
const getDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.user._id }).sort("-createdAt");
    res.status(200).json(documents);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports = {
  uploadDocument,
  getDocuments
};
