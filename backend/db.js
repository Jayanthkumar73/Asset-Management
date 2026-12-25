const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;
  if (!mongoURI) {
    throw new Error("MONGO_URI is not defined. Check your environment variables.");
  }

  const dbName = process.env.MONGO_DB_NAME || "Asset";

  await mongoose.connect(mongoURI, {
    dbName,
  });

  console.log("MongoDB connected successfully");
};

module.exports = connectDB;
