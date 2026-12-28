const app = require("./app");
const sequelize = require("./config/database");

const PORT = process.env.PORT;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("PostgreSQL database connected");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.log("FULL DATABASE ERROR:");
    console.dir(error, { depth: 5 });
  }
};

startServer();
