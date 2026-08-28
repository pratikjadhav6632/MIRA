const express = require("express");
const router = express.Router();
const { getDecisions, createDecision, updateDecision, deleteDecision } = require("../controllers/decisionController");
const { protect } = require("../middlewares/authMiddleware");

router.route("/").get(protect, getDecisions).post(protect, createDecision);
router.route("/:id").put(protect, updateDecision).delete(protect, deleteDecision);

module.exports = router;
