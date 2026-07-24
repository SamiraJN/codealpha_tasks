require("dotenv").config();
const { sequelize, connectDB } = require("../config/db");
require("../models");

(async () => {
  await connectDB();
  // WARNING: { force: true } drops and recreates all tables. Use with care.
  const force = process.argv.includes("--force");
  await sequelize.sync({ force });
  console.log(`Database synced${force ? " (tables dropped and recreated)" : ""}.`);
  process.exit(0);
})();
