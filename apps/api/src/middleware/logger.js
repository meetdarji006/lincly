import pino from "pino";
import pinoHttp from "pino-http";
import { env } from "../config/env.js";

export const logger = pino({
  level: env.LOG_LEVEL || (env.NODE_ENV === "production" ? "info" : "debug"),
  transport: env.NODE_ENV !== "production" ? {
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
    },
  } : undefined,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "req.body.token",
      "req.body.refreshToken",
      "req.body.otp"
    ],
    censor: "[REDACTED]"
  }
});

export const loggerMiddleware = pinoHttp({
  logger,
  genReqId: (req) => req.id,
  serializers: {
    req: (req) => {
      // Scrub query params from logged URL in production
      const url = env.NODE_ENV === "production" ? req.url.split('?')[0] : req.url;
      return {
        id: req.id,
        method: req.method,
        url,
      };
    },
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});
