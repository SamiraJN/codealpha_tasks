const { Sequelize } = require("sequelize");
require("dotenv").config();

const useSQLiteFallback =
  process.env.DB_USE_SQLITE === "true" ||
  !process.env.DB_NAME ||
  !process.env.DB_USER ||
  !process.env.DB_PASSWORD;

const sequelize = new Sequelize(
  useSQLiteFallback
    ? {
        dialect: "sqlite",
        storage: process.env.DB_STORAGE || ":memory:",
        logging: process.env.NODE_ENV === "development" ? console.log : false,
        define: {
          underscored: true,
          timestamps: true,
        },
      }
    : {
        database: process.env.DB_NAME,
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 5432,
        dialect: "postgres",
        logging: process.env.NODE_ENV === "development" ? console.log : false,
        define: {
          underscored: true,
          timestamps: true,
        },
      }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(
      useSQLiteFallback
        ? "SQLite in-memory database connection established successfully."
        : "PostgreSQL connection established successfully."
    );
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
