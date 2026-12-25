require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const connectDB = require("./db");
const {
  securityHeaders,
  createRateLimiter,
  sendError,
} = require("./middleware/security");
const { requireAuth } = require("./middleware/auth");

const authRoutes = require("./routes/auth");
const assetRoutes = require("./routes/assets");
const dealerRoutes = require("./routes/dealers");
const assetServiceRoutes = require("./routes/assetservice");
const combinedRoutes = require("./routes/Service");
const upcomingRoutes = require("./routes/upcoming");
const wareRoutes = require("./routes/ware");
const dashboardRoutes = require("./routes/dashboard");
const contactRoutes = require("./routes/contact");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, "");

const configuredOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = new Set(configuredOrigins);

if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5173");
}

app.use(securityHeaders);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      const corsError = new Error("Not allowed by CORS");
      corsError.status = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many API requests, please try again later.",
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many login attempts, please try again later.",
});

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many contact submissions, please try again later.",
});

// Public health check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Public auth routes (strictly rate-limited login)
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);

// Public contact endpoint (strictly rate-limited)
app.use("/contacts", contactLimiter, contactRoutes);

// General API rate limit
app.use("/api", apiLimiter);

// Protected API & data routes
app.use("/api/assets", requireAuth, assetRoutes);
app.use("/api/dealers", requireAuth, dealerRoutes);
app.use("/api/assetservice", requireAuth, assetServiceRoutes);
app.use("/api", requireAuth, combinedRoutes);
app.use("/upcomingassets", apiLimiter, requireAuth, upcomingRoutes);
app.use("/warehouse", apiLimiter, requireAuth, wareRoutes);
app.use("/", apiLimiter, requireAuth, dashboardRoutes);

// Global error handling middleware (must be registered before app.listen)
app.use((err, req, res, next) => {
  sendError(res, err, "Internal server error");
});

const PORT = Number(process.env.PORT) || 5000;
let server;

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    console.log("Shutdown complete");
    process.exit(0);
  } catch (err) {
    console.error("Error during shutdown:", err.message);
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error(
    "Unhandled promise rejection:",
    reason instanceof Error ? reason.message : reason
  );
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err.message);
  process.exit(1);
});

const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Database connection error:", err.message);
    process.exit(1);
  }
};

startServer();
