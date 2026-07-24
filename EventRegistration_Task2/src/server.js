require("dotenv").config();
const app = require("./app");
const { connectDB } = require("./config/db");
const { sequelize } = require("./models");

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  // Creates tables if they don't exist yet, without dropping existing data.
  // For production, use proper migrations (e.g. sequelize-cli) instead of sync().
  await sequelize.sync();
  console.log("Database models synchronized.");

  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
  });
};

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
