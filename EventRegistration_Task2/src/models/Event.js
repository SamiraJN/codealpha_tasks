const { DataTypes, Model } = require("sequelize");
const { sequelize } = require("../config/db");

class Event extends Model {}

Event.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    location: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    startsAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "starts_at",
    },
    endsAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "ends_at",
    },
    capacity: {
      // null/0 = unlimited capacity
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 0 },
    },
    status: {
      type: DataTypes.ENUM("draft", "published", "cancelled"),
      defaultValue: "published",
      allowNull: false,
    },
    organizerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "organizer_id",
    },
  },
  {
    sequelize,
    modelName: "Event",
    tableName: "events",
  }
);

module.exports = Event;
