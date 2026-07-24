const { validationResult } = require("express-validator");
const { User } = require("../models");
const generateToken = require("../utils/generateToken");

// @route  POST /api/auth/register
// @access Public
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password, role } = req.body;

  try {
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: "A user with this email already exists" });
    }

    // Only allow "attendee" or "organizer" at signup; "admin" must be assigned manually
    const safeRole = role === "organizer" ? "organizer" : "attendee";

    const user = await User.create({ name, email, password, role: safeRole });

    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user.id, user.role),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to register user", error: error.message });
  }
};

// @route  POST /api/auth/login
// @access Public
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const user = await User.scope("withPassword").findOne({ where: { email } });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user.id, user.role),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to log in", error: error.message });
  }
};

// @route  GET /api/auth/me
// @access Private
const getMe = async (req, res) => {
  return res.json(req.user);
};

module.exports = { register, login, getMe };
