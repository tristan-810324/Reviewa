// Binubuo ang Express app: dito naka-konekta ang lahat ng route.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { AppError } from "./lib/errors.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";
import documentRoutes from "./routes/documents.js";
import quizRoutes from "./routes/quiz.js";
import usageRoutes from "./routes/usage.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  // Lahat ng API ay nasa /api.
  app.use("/api", authRoutes, documentRoutes, chatRoutes, quizRoutes, usageRoutes, adminRoutes);
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

  // Sa production, ang React build ay sine-serve din ng server.
  if (config.isProduction) {
    // here ay backend/src, kaya dalawang ".." para maabot ang frontend/dist.
    const dist = path.join(here, "..", "..", "frontend", "dist");
    app.use(express.static(dist));
    app.use((req, res, next) => (req.method === "GET" ? res.sendFile(path.join(dist, "index.html")) : next()));
  }

  // Huling sasalo ng error.
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid request." });
    }
    // Mga error na sinadya ng services (halimbawa: 404, 409, 429): ipinapakita nang diretso.
    if (err instanceof AppError && !res.headersSent) {
      return res.status(err.status).json(err.code ? { error: err.message, code: err.code } : { error: err.message });
    }
    console.error(err);
    if (res.headersSent) return next(err);
    return res.status(500).json({ error: "Something went wrong on the server. Please try again." });
  });

  return app;
}
