import cors from "cors";
import express from "express";
import helmet from "helmet";

import ConfigController from "@/controllers/config.controller.js";
import v1Router from "@/routers/v1.router.js";

// Baut die Express-App ohne DB-Verbindung und ohne listen(), damit Tests sie direkt nutzen können.
export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: true }));
  app.use(cors());
  app.use(express.json({ limit: "12mb" }));
  app.use(express.urlencoded({ limit: "12mb", extended: true }));

  app.get("/api/config", ConfigController.getConfig);
  app.use("/api/v1", v1Router);

  return app;
}
