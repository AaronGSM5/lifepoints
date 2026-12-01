import mongoose from "mongoose";

import { createApp } from "@/createApp.js";

const PORT = process.env.PORT || 6767;

(async () => {
  try {
    await mongoose.connect("mongodb://mongo:27017/lifepoints");
    console.log("✅ Connected to MongoDB");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }

  const app = createApp();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
})();
