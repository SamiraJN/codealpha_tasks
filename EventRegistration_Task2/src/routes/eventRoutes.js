const express = require("express");
const { body } = require("express-validator");
const {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");
const {
  registerForEvent,
  getEventRegistrations,
} = require("../controllers/registrationController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

const eventValidation = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("startsAt").isISO8601().withMessage("startsAt must be a valid date"),
  body("endsAt").optional().isISO8601().withMessage("endsAt must be a valid date"),
  body("capacity").optional().isInt({ min: 0 }).withMessage("Capacity must be a non-negative integer"),
  body("status").optional().isIn(["draft", "published", "cancelled"]).withMessage("Invalid status"),
];

// Public
router.get("/", listEvents);
router.get("/:id", getEventById);

// Organizer / admin only
router.post("/", protect, authorize("organizer", "admin"), eventValidation, createEvent);
router.put("/:id", protect, authorize("organizer", "admin"), eventValidation, updateEvent);
router.delete("/:id", protect, authorize("organizer", "admin"), deleteEvent);

// Registrations nested under an event
router.post("/:eventId/register", protect, registerForEvent);
router.get(
  "/:eventId/registrations",
  protect,
  authorize("organizer", "admin"),
  getEventRegistrations
);

module.exports = router;
