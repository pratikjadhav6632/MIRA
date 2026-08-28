const express = require("express");
const router = express.Router();
const { getReflections, generateManualReflection } = require("../controllers/reflectionController");
const { protect } = require("../middlewares/authMiddleware");

// All routes are protected
router.use(protect);

router.route("/")
  .get(getReflections);

router.post("/generate", generateManualReflection);

module.exports = router;
