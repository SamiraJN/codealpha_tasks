const { Event, Registration, User } = require("../models");
const { sequelize } = require("../models");

// @route  POST /api/events/:eventId/register
// @desc   Register the logged-in user for an event
// @access Private
const registerForEvent = async (req, res) => {
  const { eventId } = req.params;

  try {
    const result = await sequelize.transaction(async (t) => {
      const event = await Event.findByPk(eventId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!event) {
        return { error: { status: 404, message: "Event not found" } };
      }
      if (event.status === "cancelled") {
        return { error: { status: 400, message: "This event has been cancelled" } };
      }

      const existing = await Registration.findOne({
        where: { userId: req.user.id, eventId },
        transaction: t,
      });

      if (existing && existing.status === "confirmed") {
        return { error: { status: 409, message: "You are already registered for this event" } };
      }

      if (event.capacity) {
        const confirmedCount = await Registration.count({
          where: { eventId, status: "confirmed" },
          transaction: t,
        });
        if (confirmedCount >= event.capacity) {
          return { error: { status: 400, message: "This event is fully booked" } };
        }
      }

      let registration;
      if (existing) {
        // Re-activate a previously cancelled registration
        existing.status = "confirmed";
        existing.registeredAt = new Date();
        existing.cancelledAt = null;
        registration = await existing.save({ transaction: t });
      } else {
        registration = await Registration.create(
          { userId: req.user.id, eventId, status: "confirmed" },
          { transaction: t }
        );
      }

      return { registration };
    });

    if (result.error) {
      return res.status(result.error.status).json({ message: result.error.message });
    }
    return res.status(201).json(result.registration);
  } catch (error) {
    return res.status(500).json({ message: "Failed to register for event", error: error.message });
  }
};

// @route  GET /api/registrations/me
// @desc   List the logged-in user's registrations
// @access Private
const getMyRegistrations = async (req, res) => {
  try {
    const status = req.query.status; // optional filter: confirmed | cancelled

    const where = { userId: req.user.id };
    if (status) where.status = status;

    const registrations = await Registration.findAll({
      where,
      include: [{ model: Event, as: "event" }],
      order: [["registeredAt", "DESC"]],
    });

    return res.json(registrations);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch registrations", error: error.message });
  }
};

// @route  DELETE /api/registrations/:id
// @desc   Cancel the logged-in user's own registration
// @access Private
const cancelRegistration = async (req, res) => {
  try {
    const registration = await Registration.findByPk(req.params.id);

    if (!registration) {
      return res.status(404).json({ message: "Registration not found" });
    }
    if (registration.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to cancel this registration" });
    }
    if (registration.status === "cancelled") {
      return res.status(400).json({ message: "Registration is already cancelled" });
    }

    registration.status = "cancelled";
    registration.cancelledAt = new Date();
    await registration.save();

    return res.json({ message: "Registration cancelled successfully", registration });
  } catch (error) {
    return res.status(500).json({ message: "Failed to cancel registration", error: error.message });
  }
};

// @route  GET /api/events/:eventId/registrations
// @desc   List all registrations for an event (organizer of that event, or admin)
// @access Private (organizer, admin)
const getEventRegistrations = async (req, res) => {
  const { eventId } = req.params;

  try {
    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    if (event.organizerId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to view these registrations" });
    }

    const registrations = await Registration.findAll({
      where: { eventId },
      include: [{ model: User, as: "user", attributes: ["id", "name", "email"] }],
      order: [["registeredAt", "DESC"]],
    });

    return res.json(registrations);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch event registrations", error: error.message });
  }
};

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
  getEventRegistrations,
};
