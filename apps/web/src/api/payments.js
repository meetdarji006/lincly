import { apiClient } from "@/lib/axios";

/** GET /api/payments/plans — public, no auth needed */
export const getPlansAPI = async () => {
  const response = await apiClient.get("/payments/plans");
  return response.data;
};

/** GET /api/payments/subscription — owner only */
export const getSubscriptionAPI = async () => {
  const response = await apiClient.get("/payments/subscription");
  return response.data;
};

export const createOrderAPI = async (planId, billingInterval = "monthly") => {
  const response = await apiClient.post("/payments/create-order", { planId, billingInterval });
  return response.data;
};

/**
 * POST /api/payments/verify
 * Called after Razorpay checkout success to verify & activate the subscription.
 */
export const verifyPaymentAPI = async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
  const response = await apiClient.post("/payments/verify", {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return response.data;
};

/**
 * POST /api/payments/contact
 * Send a support ticket email notification.
 */
export const contactSupportAPI = async ({ message, mobile }) => {
  const response = await apiClient.post("/payments/contact", { message, mobile });
  return response.data;
};

/** POST /api/payments/public/create-order — guest checkout */
export const createPublicOrderAPI = async (planId, email, billingInterval = "monthly") => {
  const response = await apiClient.post("/payments/public/create-order", { planId, email, billingInterval });
  return response.data;
};

/** POST /api/payments/public/verify — guest verification + auto login */
export const verifyPublicPaymentAPI = async ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
  const response = await apiClient.post("/payments/public/verify", {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return response.data;
};

