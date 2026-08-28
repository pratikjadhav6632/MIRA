const Space = require("../models/Space");

// @desc    Get all spaces for a user
// @route   GET /api/spaces
// @access  Private
const getSpaces = async (req, res, next) => {
  try {
    const spaces = await Space.find({ userId: req.user._id });
    res.status(200).json(spaces);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a space
// @route   POST /api/spaces
// @access  Private
const createSpace = async (req, res, next) => {
  try {
    if (!req.body.name) {
      return res.status(400).json({ message: "Please add a text field" });
    }

    const space = await Space.create({
      name: req.body.name,
      description: req.body.description,
      userId: req.user._id,
    });

    res.status(201).json(space);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a space
// @route   PUT /api/spaces/:id
// @access  Private
const updateSpace = async (req, res, next) => {
  try {
    const space = await Space.findById(req.params.id);

    if (!space) {
      return res.status(404).json({ message: "Space not found" });
    }

    // Check for user
    if (space.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    const updatedSpace = await Space.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.status(200).json(updatedSpace);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a space
// @route   DELETE /api/spaces/:id
// @access  Private
const deleteSpace = async (req, res, next) => {
  try {
    const space = await Space.findById(req.params.id);

    if (!space) {
      return res.status(404).json({ message: "Space not found" });
    }

    // Check for user
    if (space.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: "User not authorized" });
    }

    await space.remove();

    res.status(200).json({ id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSpaces,
  createSpace,
  updateSpace,
  deleteSpace,
};
