import "dotenv/config";

import mongoose from "mongoose";
import app from "./app.js";
import Site from "./sites/site.model.js";
import User from "./users/user.model.js";
import Visit from "./visits/visit.model.js";

const port = process.env.PORT || 3001;
const mongoUri = process.env.MONGO_URI;

async function startServer() {
  if (!mongoUri) {
    throw new Error("MONGO_URI is required in backend/.env");
  }

  await mongoose.connect(mongoUri);
  await Promise.all([User.init(), Site.init(), Visit.init()]);
  app.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start the API:", error);
  process.exitCode = 1;
});
