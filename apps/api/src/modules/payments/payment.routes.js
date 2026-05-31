import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { publicPaymentLimiter } from "../../middleware/rate-limiter.js";
import {
  listPlans,
  getSubscription,
  createPaymentOrder,
  verifyAndActivate,
  contactSupport,
  createPublicPaymentOrder,
  verifyPublicAndActivate,
} from "./payment.controller.js";

export const paymentsRouter = Router();

paymentsRouter.get("/plans", listPlans);

paymentsRouter.post("/public/create-order", publicPaymentLimiter, createPublicPaymentOrder);
paymentsRouter.post("/public/verify", publicPaymentLimiter, verifyPublicAndActivate);

// The Razorpay webhook is mounted in index.js before JSON parsing so signature
// verification receives the raw request body.

paymentsRouter.use(authMiddleware, roleGuard("owner"));

paymentsRouter.get("/subscription", getSubscription);
paymentsRouter.post("/create-order", createPaymentOrder);
paymentsRouter.post("/verify", verifyAndActivate);
paymentsRouter.post("/contact", contactSupport);
