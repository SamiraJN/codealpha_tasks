const { DataTypes, Model } = require("sequelize");
const { sequelize } = require("../config/db");

class Registration extends Model {}

Registration.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    eventId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "event_id",
    },
    status: {
      // confirmed = active registration, cancelled = user cancelled
      type: DataTypes.ENUM("confirmed", "cancelled"),
      defaultValue: "confirmed",
      allowNull: false,
    },
    registeredAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "registered_at",
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "cancelled_at",
    },
  },
  {
    sequelize,
    modelName: "Registration",
    tableName: "registrations",
    indexes: [
      {
        // one active registration per user/event pair (enforced additionally in app logic)
        unique: true,
        fields: ["user_id", "event_id"],
        name: "unique_user_event_registration",
      },
    ],
  }
);

module.exports = Registration;
