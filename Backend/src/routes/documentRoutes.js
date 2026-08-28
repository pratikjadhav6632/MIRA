const express = require("express");
const router = express.Router();
const multer = require("multer");
const { protect } = require("../middlewares/authMiddleware");
const { uploadDocument, getDocuments } = require("../controllers/documentController");

const upload = multer({ dest: "uploads/" }); // Simple disk storage

router.route("/")
  .get(protect, getDocuments)
  .post(protect, upload.single("file"), uploadDocument);

module.exports = router;
