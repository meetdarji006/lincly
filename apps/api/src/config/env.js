import { z } from 'zod';
// NOTE: dotenv is already loaded by `import "dotenv/config"` in src/index.js.
// Do NOT call dotenv.config() here again — it causes double-loading.

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  /** Optional PostgreSQL read replica URL for dashboard/analytics reads. */
  DATABASE_READ_URL: z.string().url().optional(),

  // Enforce a minimum of 32 characters to prevent trivially weak secrets.
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_SECRET: z.string().min(32, 'REFRESH_TOKEN_SECRET must be at least 32 characters'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('30d'),

  RESEND_API_KEY: process.env.NODE_ENV === 'production'
    ? z.string().min(1, 'RESEND_API_KEY is required in production')
    : z.string().optional(),
  /** Verified sender address in Resend (e.g. "Lincly <noreply@yourdomain.com>") */
  RESEND_FROM_EMAIL: z.string().optional(),
  IMAGEKIT_PUBLIC_KEY: z.string().min(1, 'IMAGEKIT_PUBLIC_KEY is required'),
  IMAGEKIT_PRIVATE_KEY: z.string().min(1, 'IMAGEKIT_PRIVATE_KEY is required'),
  IMAGEKIT_URL_ENDPOINT: z.string().url('IMAGEKIT_URL_ENDPOINT must be a valid URL'),

  /** Optional Sentry DSN — error tracking. Leave empty to disable Sentry. */
  SENTRY_DSN: z.string().url().optional().or(z.literal('')),

  /** Comma-separated browser origins allowed for credentialed CORS (e.g. institute + portal apps). */
  CORS_ORIGIN: z.string().optional(),

  /** Optional log level — defaults to "info" in production, "debug" in development. */
  LOG_LEVEL: z.string().optional(),

  // ─── Razorpay ───
  RAZORPAY_KEY_ID: process.env.NODE_ENV === 'production'
    ? z.string().min(1, 'RAZORPAY_KEY_ID is required in production')
    : z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: process.env.NODE_ENV === 'production'
    ? z.string().min(1, 'RAZORPAY_KEY_SECRET is required in production')
    : z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: process.env.NODE_ENV === 'production'
    ? z.string().min(1, 'RAZORPAY_WEBHOOK_SECRET is required in production')
    : z.string().optional().default(''),

  /** Frontend URL used to build redirect URLs */
  FRONTEND_URL: z.string().url().optional().default('http://localhost:5173'),

  // ─── Meta / WhatsApp Business ───
  /** Facebook App ID for Embedded Signup SDK */
  META_APP_ID:     z.string().optional().default(''),
  /** Facebook App Secret — used server-side ONLY for OAuth token exchange (never expose to client) */
  META_APP_SECRET: z.string().optional().default(''),
  /**
   * OAuth redirect_uri sent during the Embedded Signup token exchange.
   * For WhatsApp Embedded Signup, Meta requires this to be an empty string ("") or
   * exactly match a URI registered in your Meta App's "Valid OAuth Redirect URIs" list.
   * Leave blank (default) for the standard Embedded Signup flow.
   */
  WHATSAPP_REDIRECT_URI: z.string().optional().default(''),
  /** Global fallback WhatsApp Phone Number ID (shared Lincly number) */
  GLOBAL_WHATSAPP_PHONE_ID:     z.string().optional().default(''),
  /** Global fallback WhatsApp permanent access token */
  GLOBAL_WHATSAPP_ACCESS_TOKEN: z.string().optional().default(''),

  // ─── WhatsApp Notifications ───
  /**
   * Set to "true" to enable WhatsApp notifications (attendance, test, fee).
   * Leave unset or "false" to suppress all outbound WhatsApp messages.
   */
  WHATSAPP_NOTIFICATIONS_ENABLED: z.enum(["true", "false"]).optional().default("false"),
  /** BCP 47 language code for WhatsApp message templates (default: en_US). */
  WHATSAPP_TEMPLATE_LANG: z.string().optional().default("en_US"),
  /**
   * Cron expression for when to send the weekly attendance report.
   * Default: "0 8 * * 0"  = Every Sunday at 08:00 AM (server time).
   * Examples:
   *   "0 8 * * 1"   = Every Monday at 8 AM
   *   "0 20 * * 6"  = Every Saturday at 8 PM
   */
  WEEKLY_REPORT_CRON: z.string().optional().default("0 8 * * 0"),

  /** Enables the static Razorpay-review OTP for razorpay-test@lincly.app only. Keep false in normal production. */
  DEMO_REVIEW_OTP_ENABLED: z.enum(["true", "false"]).optional().default("false"),

  // ─── Upstash Redis ───
  /** Upstash Redis REST URL — required in production for cluster-safe rate limiting & caching. */
  UPSTASH_REDIS_REST_URL: process.env.NODE_ENV === "production"
    ? z.string().url("UPSTASH_REDIS_REST_URL must be a valid URL")
    : z.string().url().optional(),
  /** Upstash Redis REST token — required in production. */
  UPSTASH_REDIS_REST_TOKEN: process.env.NODE_ENV === "production"
    ? z.string().min(1, "UPSTASH_REDIS_REST_TOKEN is required in production")
    : z.string().optional(),

  /** Bearer token protecting GET /health/internal — required in production. */
  HEALTH_SECRET: process.env.NODE_ENV === "production"
    ? z.string().min(16, "HEALTH_SECRET is required in production (min 16 characters)")
    : z.string().optional(),

  /** AES-256-GCM key material for WhatsApp tokens (32+ chars). Falls back to JWT_SECRET in dev only. */
  ENCRYPTION_KEY: process.env.NODE_ENV === "production"
    ? z.string().min(32, "ENCRYPTION_KEY is required in production (min 32 characters)")
    : z.string().min(32).optional(),
});


const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Invalid environment variables:', _env.error.format());
  process.exit(1);
}

export const env = _env.data;
