const express = require("express");
const router = express.Router();
const { getOverview } = require("../controllers/dashboardController");
const { protect } = require("../middlewares/authMiddleware");

router.get("/overview", protect, getOverview);

module.exports = router;
