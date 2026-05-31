import { z } from "zod";

export const createOrderSchema = z.object({
  planId: z.string().uuid("planId must be a valid UUID"),
  billingInterval: z.enum(["monthly", "yearly"]).optional().default("monthly"),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id:   z.string().min(1, "Order ID is required"),
  razorpay_payment_id: z.string().min(1, "Payment ID is required"),
  razorpay_signature:  z.string().min(1, "Signature is required"),
});

export const contactSchema = z.object({
  message: z.string().min(5, "Message must be at least 5 characters"),
  mobile:  z.string().optional().default(""),
});

export const publicCreateOrderSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  planId: z.string().uuid("planId must be a valid UUID"),
  billingInterval: z.enum(["monthly", "yearly"]).optional().default("monthly"),
});