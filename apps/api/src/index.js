import "dotenv/config";
import * as Sentry from "@sentry/node";
import { nodeProfilingIntegration } from "@sentry/profiling-node";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middleware/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { teacherRouter } from "./modules/teachers/teacher.routes.js";
import { instituteRouter } from "./modules/institutes/institute.routes.js";
import { studentRouter } from "./modules/students/student.routes.js";
import { batchRouter } from "./modules/batches/batch.routes.js";
import { testsRouter } from "./modules/tests/test.routes.js";
import { assignmentsRouter } from "./modules/assignments/assignment.routes.js";
import attendanceRouter from "./modules/attendance/attendance.routes.js";
import { materialsRouter } from "./modules/materials/material.routes.js";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes.js";
import { auditRouter } from "./modules/audit/audit.routes.js";
import { feesRouter } from "./modules/fees/fee.routes.js";
import { paymentsRouter } from "./modules/payments/payment.routes.js";
import { razorpayWebhook } from "./modules/payments/payment.controller.js";
import { whatsappRouter } from "./modules/integrations/whatsapp.routes.js";
import { weeklyReportRouter } from "./modules/integrations/weekly-report.routes.js";
import { contactRouter } from "./modules/contact/contact.routes.js";


import { db, closeDb, getPoolStats } from "./db/index.js";
import { sql } from "drizzle-orm";
import { env } from "./config/env.js";
import { registerDashboardCron, stopDashboardCron } from "./modules/dashboard/cron.service.js";
import { apiLimiter } from "./middleware/rate-limiter.js";
import { asyncHandler } from "./lib/async-handler.js";
import { collectMetrics } from "./lib/metrics.js";
import { loggerMiddleware, logger } from "./middleware/logger.js";
import { randomUUID } from "crypto";
import { createRequire } from "module";

const pkg = createRequire(import.meta.url)("../package.json");
// import { requestTimeout } from "./middleware/request-timeout.js";

const app = express();
app.set("trust proxy", 1);

const IS_PROD = env.NODE_ENV === "production";

Sentry.init({
  dsn: env.SENTRY_DSN || "",
  integrations: [nodeProfilingIntegration()],
  // Scale back sampling in production — 100% causes Sentry quota overflow at scale.
  tracesSampleRate: IS_PROD ? 0.1 : 1.0,
  profilesSampleRate: IS_PROD ? 0.05 : 1.0,
});
/** Credentialed CORS: reflect Origin only when it is in this list (supports institute web + classroom portal). */
function corsAllowedOrigins() {
  if (env.CORS_ORIGIN) {
    return env.CORS_ORIGIN.split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (env.NODE_ENV === "development") {
    // Cover Vite's auto-incrementing ports (5173–5182)
    return Array.from({ length: 10 }, (_, i) => `http://localhost:${5173 + i}`);
  }
  return [];
}

const ALLOWED_ORIGINS = corsAllowedOrigins();

// ─── Security Headers ───
app.use(helmet());

// ─── Gzip Compression (reduces JSON response size by ~85%) ───
// Only compress responses larger than 1KB for dashboard endpoints
app.use(compression({
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers["x-no-compression"]) return false;
    const contentType = res.getHeader("Content-Type") || "";
    if (contentType.includes("application/json")) return true;
    return compression.filter(req, res);
  },
}));

// ─── Global Middleware ───
app.use((req, _res, next) => {
  req.id = randomUUID();
  next();
});

// Razorpay requires the exact raw request body for HMAC verification.
app.post(
  "/api/payments/webhook",
  apiLimiter,
  express.raw({ type: "application/json" }),
  asyncHandler(razorpayWebhook)
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  })
);

app.use((req, res, next) => {
  const unsafeMethod = !["GET", "HEAD", "OPTIONS"].includes(req.method);
  const origin = req.headers.origin;

  if (unsafeMethod && origin && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({
      success: false,
      error: { code: "CSRF_ORIGIN_BLOCKED", message: "Origin is not allowed" },
    });
  }

  return next();
});
// ─── Request Logger ───
app.use(loggerMiddleware);
// app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
// app.use(morgan('dev'));
// ─── Global API Rate Limiter (300 req/min per IP, Redis-backed) ───
app.use("/api", apiLimiter);


app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    version: pkg.version,
    timestamp: new Date().toISOString(),
  });
});

app.get("/metrics", (req, res) => {
  if (env.HEALTH_SECRET) {
    const auth = req.headers.authorization;
    if (!auth || auth !== `Bearer ${env.HEALTH_SECRET}`) {
      return res.status(401).send("unauthorized\n");
    }
  }
  res.type("text/plain; version=0.0.4").send(collectMetrics());
});

app.get("/health/internal", async (req, res) => {
  // Require HEALTH_SECRET bearer token
  const secret = env.HEALTH_SECRET;
  if (secret) {
    const auth = req.headers.authorization;
    if (!auth || auth !== `Bearer ${secret}`) {
      return res.status(401).json({ status: "unauthorized" });
    }
  }

  try {
    const dbStart = performance.now();
    await db.execute(sql`SELECT 1`);
    const dbLatency = Math.round(performance.now() - dbStart);

    const mem = process.memoryUsage();
    const toMB = (bytes) => Math.round(bytes / 1024 / 1024);

    res.json({
      status: "ok",
      version: pkg.version,
      timestamp: new Date().toISOString(),
      database: { status: "up", latency: `${dbLatency}ms`, pool: getPoolStats() },
      memory: {
        heapUsed: `${toMB(mem.heapUsed)}MB`,
        heapTotal: `${toMB(mem.heapTotal)}MB`,
        rss: `${toMB(mem.rss)}MB`,
      },
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      version: pkg.version,
      timestamp: new Date().toISOString(),
      database: { status: "down", error: err.message },
    });
  }
});


// ─── API Routes ───
app.use("/api/auth", authRouter);
app.use("/api/institutes", instituteRouter);
app.use("/api/students", studentRouter);
app.use("/api/teachers", teacherRouter);
app.use("/api/batches", batchRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/tests", testsRouter);
app.use("/api/assignments", assignmentsRouter);
app.use("/api/materials", materialsRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/fees", feesRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/audit", auditRouter);
app.use("/api/integrations/whatsapp", whatsappRouter);
app.use("/api/notifications/weekly-report", weeklyReportRouter);
app.use("/api/contact", contactRouter);



// ─── 404 ───
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});

// ─── Error Handler (must be last) ───
Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

// ─── Start Server ───
const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, version: pkg.version },
    `Lincly API Server running on port ${env.PORT} [${env.NODE_ENV}]`
  );
  registerDashboardCron();
});


// ─── Graceful Shutdown ───
const shutdown = async () => {
  logger.info("Shutting down gracefully...");

  // Set a safety timeout to force exit if active connections or DB queries keep the server open
  setTimeout(() => {
    logger.error("[Shutdown] Graceful shutdown timed out. Force exiting process.");
    process.exit(1);
  }, 10000).unref();

  stopDashboardCron();
  await new Promise((resolve) => server.close(resolve));
  await closeDb();
  await Sentry.close(2000);
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// ─── Global Unhandled Rejection Guard ───
// Catches async errors that escape without a .catch() handler.
// Without this, Node.js silently drops the error — Sentry never captures it.
process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "[Process] Unhandled promise rejection");
  Sentry.captureException(reason instanceof Error ? reason : new Error(String(reason)));
});

process.on("uncaughtException", (err) => {
  logger.error({ err }, "[Process] Uncaught exception — shutting down");
  Sentry.captureException(err);
  // Give Sentry 2 s to flush, then exit with failure.
  Sentry.close(2000).finally(() => process.exit(1));
});
