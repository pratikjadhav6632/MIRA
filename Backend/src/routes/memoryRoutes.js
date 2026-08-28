const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer({ dest: "uploads/" }); // Temp folder for audio

const { saveMemory, searchMemories, toggleMemory, saveVoiceMemory } = require("../controllers/memoryController");
const { protect } = require("../middlewares/authMiddleware");

router.post("/", protect, saveMemory);
router.post("/voice", protect, upload.single("audio"), saveVoiceMemory);
router.post("/search", protect, searchMemories);
router.put("/toggle", protect, toggleMemory);

module.exports = router;
