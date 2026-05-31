import { ZodError } from "zod";
import { AppError } from "../lib/errors.js";
import * as Sentry from "@sentry/node";
import { logger } from "./logger.js";
import { env } from "../config/env.js";

/** Global Express error handler */
export function errorHandler(err, req, res, _next) {
  // Only log full stack traces for unexpected server errors (5xx).
  // 4xx errors (validation, auth, not-found) are user errors — logging their
  // stack traces pollutes logs with non-actionable noise.
  const isServerError = !err.statusCode || err.statusCode >= 500;

  if (isServerError) {
    logger.error({ err, reqId: req.id }, `[ERROR] ${req.method} ${req.path} — ${err.message}`);
    Sentry.captureException(err);
  }

  // Include the request ID in every error response so that client-reported
  // errors can be correlated with server logs.
  const requestId = req.id ?? undefined;

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      requestId,
      error: {
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: err.flatten().fieldErrors,
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      requestId,
      error: {
        code: err.code,
        message: err.message,
        // Only include details in non-production environments, or if they are
        // explicitly safe (string/array types). Never forward raw DB error objects.
        details: env.NODE_ENV !== "production"
          ? err.details
          : (typeof err.details === "string" || Array.isArray(err.details))
            ? err.details
            : undefined,
      },
    });
  }

  return res.status(500).json({
    success: false,
    requestId,
    error: {
      code: "INTERNAL_ERROR",
      message:
        env.NODE_ENV === "production"
          ? "An unexpected error occurred"
          : err.message,
    },
  });
}
