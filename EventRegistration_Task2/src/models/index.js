const { sequelize } = require("../config/db");
const User = require("./User");
const Event = require("./Event");
const Registration = require("./Registration");

// A User (organizer) can create many Events
User.hasMany(Event, { foreignKey: "organizerId", as: "organizedEvents" });
Event.belongsTo(User, { foreignKey: "organizerId", as: "organizer" });

// Many-to-many: Users <-> Events, through Registration
User.belongsToMany(Event, {
  through: Registration,
  foreignKey: "userId",
  otherKey: "eventId",
  as: "registeredEvents",
});
Event.belongsToMany(User, {
  through: Registration,
  foreignKey: "eventId",
  otherKey: "userId",
  as: "attendees",
});

// Direct associations for easy eager-loading of registration rows
User.hasMany(Registration, { foreignKey: "userId", as: "registrations" });
Registration.belongsTo(User, { foreignKey: "userId", as: "user" });

Event.hasMany(Registration, { foreignKey: "eventId", as: "registrations" });
Registration.belongsTo(Event, { foreignKey: "eventId", as: "event" });

module.exports = { sequelize, User, Event, Registration };
