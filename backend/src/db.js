const dns = require("node:dns");
const mongoose = require("mongoose");

// Bypass local ISP/router DNS issues for MongoDB Atlas SRV lookups
dns.setServers(["8.8.8.8", "1.1.1.1"]);

let isConnected = false;

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("MONGODB_URI not set; running with in-memory scaling logs.");
    return false;
  }

  try {
    await mongoose.connect(uri);
    isConnected = true;
    console.log("Connected to MongoDB.");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed; falling back to in-memory logs.", error.message);
    return false;
  }
}

module.exports = {
  connectDB,
  isDbConnected: () => isConnected,
};