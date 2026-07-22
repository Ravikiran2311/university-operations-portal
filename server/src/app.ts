import "dotenv/config";
import express from "express";
import cors from "cors";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db/index.js";
import { attachUser } from "./middleware/auth.js";

import authRoutes from "./routes/auth.js";
import universityRoutes from "./routes/universities.js";
import batchRoutes from "./routes/batches.js";
import documentRoutes from "./routes/documents.js";
import noteRoutes from "./routes/notes.js";
import userRoutes from "./routes/users.js";
import settingsRoutes from "./routes/settings.js";
import importRoutes from "./routes/imports.js";
import dashboardRoutes from "./routes/dashboard.js";
import exportRoutes from "./routes/exports.js";

const PgSession = connectPgSimple(session);

export function createApp() {
  const app = express();

  // Vercel terminates TLS at its edge and proxies to the function over HTTP —
  // without this, Express can't tell the request was actually HTTPS, which
  // breaks secure-cookie detection below.
  app.set("trust proxy", 1);

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json());

  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: false,
      }),
      secret: process.env.SESSION_SECRET ?? "dev-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000, // default 1 day; extended on login when rememberMe is set
        sameSite: "lax",
      },
    })
  );

  app.use(attachUser);

  app.use("/api/auth", authRoutes);
  app.use("/api/universities", universityRoutes);
  app.use("/api/batches", batchRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/notes", noteRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/imports", importRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/exports", exportRoutes);

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  return app;
}
