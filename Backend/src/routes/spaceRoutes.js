const express = require("express");
const router = express.Router();
const { getSpaces, createSpace, updateSpace, deleteSpace } = require("../controllers/spaceController");
const { protect } = require("../middlewares/authMiddleware");

router.route("/").get(protect, getSpaces).post(protect, createSpace);
router.route("/:id").put(protect, updateSpace).delete(protect, deleteSpace);

module.exports = router;
