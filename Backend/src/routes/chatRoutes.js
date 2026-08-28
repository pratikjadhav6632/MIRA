const express = require("express");
const router = express.Router();
const { chatWithMira, getConversations, getConversation, deleteConversation } = require("../controllers/chatController");
const { protect } = require("../middlewares/authMiddleware");

// All chat routes are protected
router.use(protect);

router.post("/", chatWithMira);
router.get("/conversations", getConversations);
router.get("/conversations/:id", getConversation);
router.delete("/conversations/:id", deleteConversation);

module.exports = router;
