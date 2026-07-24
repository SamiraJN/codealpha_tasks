const { validationResult } = require("express-validator");
const { Op } = require("sequelize");
const { Event, User, Registration, sequelize } = require("../models");

// @route  GET /api/events
// @desc   List events (supports pagination, search, and upcoming filter)
// @access Public
const listEvents = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const offset = (page - 1) * limit;

    const where = { status: { [Op.ne]: "draft" } };

    if (req.query.search) {
      where.title = { [Op.iLike]: `%${req.query.search}%` };
    }
    if (req.query.upcoming === "true") {
      where.startsAt = { [Op.gte]: new Date() };
    }

    const { rows, count } = await Event.findAndCountAll({
      where,
      limit,
      offset,
      order: [["startsAt", "ASC"]],
      include: [{ model: User, as: "organizer", attributes: ["id", "name", "email"] }],
    });

    return res.json({
      data: rows,
      pagination: {
        total: count,
        page,
        totalPages: Math.ceil(count / limit),
        limit,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch events", error: error.message });
  }
};

// @route  GET /api/events/:id
// @desc   Get a single event's details, including a live count of confirmed registrations
// @access Public
const getEventById = async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id, {
      include: [{ model: User, as: "organizer", attributes: ["id", "name", "email"] }],
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const confirmedCount = await Registration.count({
      where: { eventId: event.id, status: "confirmed" },
    });

    const spotsRemaining = event.capacity ? Math.max(event.capacity - confirmedCount, 0) : null;

    return res.json({
      ...event.toJSON(),
      confirmedRegistrations: confirmedCount,
      spotsRemaining,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch event", error: error.message });
  }
};

// @route  POST /api/events
// @desc   Create a new event
// @access Private (organizer, admin)
const createEvent = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { title, description, location, startsAt, endsAt, capacity, status } = req.body;

    const event = await Event.create({
      title,
      description,
      location,
      startsAt,
      endsAt,
      capacity,
      status: status || "published",
      organizerId: req.user.id,
    });

    return res.status(201).json(event);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create event", error: error.message });
  }
};

// @route  PUT /api/events/:id
// @desc   Update an event (only its own organizer or an admin)
// @access Private (organizer, admin)
const updateEvent = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const event = await Event.findByPk(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizerId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to edit this event" });
    }

    const fields = ["title", "description", "location", "startsAt", "endsAt", "capacity", "status"];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) event[field] = req.body[field];
    });

    await event.save();
    return res.json(event);
  } catch (error) {
    return res.status(500).json({ message: "Failed to update event", error: error.message });
  }
};

// @route  DELETE /api/events/:id
// @desc   Delete an event (only its own organizer or an admin)
// @access Private (organizer, admin)
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByPk(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizerId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to delete this event" });
    }

    await sequelize.transaction(async (t) => {
      await Registration.destroy({ where: { eventId: event.id }, transaction: t });
      await event.destroy({ transaction: t });
    });

    return res.json({ message: "Event deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete event", error: error.message });
  }
};

module.exports = { listEvents, getEventById, createEvent, updateEvent, deleteEvent };
