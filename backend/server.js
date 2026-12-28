const app = require("./app");
const sequelize = require("./config/database");

const PORT = process.env.PORT;

const startServer = async () => {
  try {
    await sequelize.authenticate();

    await sequelize.sync();

    console.log("PostgreSQL database connected");
    console.log("Database tables synchronized");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server error:", error);
  }
};

startServer();
