import "dotenv/config";

import mongoose from "mongoose";
import app from "./app.js";

const port = process.env.PORT || 3001;
const mongoUri = process.env.MONGO_URI;

async function startServer() {
  if (!mongoUri) {
    throw new Error("MONGO_URI is required in backend/.env");
  }

  await mongoose.connect(mongoUri);
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start the API:", error);
  process.exitCode = 1;
});
