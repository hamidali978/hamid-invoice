const app = require("./app");
const sequelize = require("./config/database");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();

    await sequelize.sync();

    console.log("PostgreSQL database connected");
    console.log("Database tables synchronized");

    app.listen(PORT, "0.0.0.0", () => console.log(`Server running on ${PORT}`));
  } catch (error) {
    console.error("Server error:", error);
  }
};

startServer();
