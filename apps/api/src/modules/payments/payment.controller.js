import { createOrderSchema, verifyPaymentSchema, contactSchema, publicCreateOrderSchema } from "./payment.validators.js";
import { asyncHandler } from "../../lib/async-handler.js";
import {
  getPlans,
  createOrder,
  verifyPayment,
  getCurrentSubscription,
  handleWebhook,
  contactSupport as contactSupportService,
  createPublicOrder,
  verifyPublicPayment,
} from "./payment.service.js";
import { env } from "../../config/env.js";
import { signAccessToken, signRefreshToken } from "../../lib/jwt.js";
import { storeRefreshToken } from "../../lib/refresh-token.js";

/** GET /api/payments/plans — public */
export async function listPlans(req, res) {
  const plans = await getPlans();
  res.json({ success: true, data: plans });
}

/** GET /api/payments/subscription — owner only */
export async function getSubscription(req, res) {
  const subscription = await getCurrentSubscription(req.user.id);
  res.json({ success: true, data: subscription });
}

/** POST /api/payments/create-order — owner only */
export async function createPaymentOrder(req, res) {
  const body = createOrderSchema.parse(req.body);
  const result = await createOrder({
    ownerId:         req.user.id,
    instituteId:     req.user.instituteId,
    planId:          body.planId,
    billingInterval: body.billingInterval,
  });
  res.status(201).json({ success: true, data: result });
}

/** POST /api/payments/verify — owner only */
export async function verifyAndActivate(req, res) {
  const body = verifyPaymentSchema.parse(req.body);
  const result = await verifyPayment({
    ownerId:   req.user.id,
    orderId:   body.razorpay_order_id,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });
  res.json({ success: true, data: result });
}

/**
 * POST /api/payments/webhook — Razorpay webhook (no auth, raw body)
 * Razorpay sends the signature in the header X-Razorpay-Signature.
 */
export async function razorpayWebhook(req, res) {
  const signature = req.headers["x-razorpay-signature"];
  // req.body here is the raw Buffer (see routes for express.raw middleware)
  const result = await handleWebhook(req.body.toString(), signature);
  res.json(result);
}

/** POST /api/payments/contact — owner only */
export const contactSupport = asyncHandler(async (req, res) => {
  const body = contactSchema.parse(req.body);
  const result = await contactSupportService({
    ownerEmail: req.user.email,
    ownerName:  req.user.name,
    message:    body.message,
    mobile:     body.mobile,
  });
  res.json(result);
});

const isProduction = env.NODE_ENV === "production";

function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

/** POST /api/payments/public/create-order — public guest checkout */
export const createPublicPaymentOrder = asyncHandler(async (req, res) => {
  const body = publicCreateOrderSchema.parse(req.body);
  const result = await createPublicOrder({
    email:           body.email,
    planId:          body.planId,
    billingInterval: body.billingInterval,
  });
  res.status(201).json({ success: true, data: result });
});

/** POST /api/payments/public/verify — public guest payment verification + login */
export const verifyPublicAndActivate = asyncHandler(async (req, res) => {
  const body = verifyPaymentSchema.parse(req.body);
  const result = await verifyPublicPayment({
    orderId:   body.razorpay_order_id,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });

  // Issue standard JWT tokens for the newly subscribed user
  const tokenPayload = {
    id:          result.user.id,
    email:       result.user.email,
    role:        result.user.role,
    instituteId: result.user.instituteId,
  };

  const accessToken  = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);
  await storeRefreshToken(result.user.id, refreshToken);

  setAuthCookies(res, accessToken, refreshToken);

  const { passwordHash, ...safeUser } = result.user;

  res.json({
    success: true,
    data: {
      message: result.message,
      user:    safeUser,
    },
  });
});
