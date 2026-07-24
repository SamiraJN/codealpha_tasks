require("dotenv").config();
const { sequelize, connectDB } = require("../config/db");
const { User, Event, Registration } = require("../models");

(async () => {
  await connectDB();
  await sequelize.sync({ force: true });

  const organizer = await User.create({
    name: "Amina Yusuf",
    email: "organizer@example.com",
    password: "password123",
    role: "organizer",
  });

  const attendee = await User.create({
    name: "Sample Attendee",
    email: "attendee@example.com",
    password: "password123",
    role: "attendee",
  });

  const event = await Event.create({
    title: "Community Tech Meetup",
    description: "A casual meetup for local developers to network and share ideas.",
    location: "Shashamane Innovation Hub",
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    capacity: 50,
    status: "published",
    organizerId: organizer.id,
  });

  await Registration.create({
    userId: attendee.id,
    eventId: event.id,
    status: "confirmed",
  });

  console.log("Seed data created:");
  console.log(`  Organizer login -> email: ${organizer.email} / password: password123`);
  console.log(`  Attendee login  -> email: ${attendee.email} / password: password123`);
  console.log(`  Event ID: ${event.id}`);

  process.exit(0);
})();
