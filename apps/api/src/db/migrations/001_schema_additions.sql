
ALTER TABLE "institutes"
  ADD COLUMN IF NOT EXISTS "logo_url"    VARCHAR(1024),
  ADD COLUMN IF NOT EXISTS "brand_color" VARCHAR(7),
  ADD COLUMN IF NOT EXISTS "tagline"     VARCHAR(255);

-- WhatsApp configs (1-to-1 with institutes)
CREATE TABLE IF NOT EXISTS "whatsapp_configs" (
  "id"                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "institute_id"          UUID NOT NULL UNIQUE REFERENCES "institutes"("id") ON DELETE CASCADE,
  "whatsapp_phone_id"     VARCHAR(255) NOT NULL,
  "whatsapp_access_token" TEXT NOT NULL,
  "whatsapp_business_id"  VARCHAR(255) NOT NULL,
  "display_phone_number"  VARCHAR(50),
  "token_expired_at"      TIMESTAMPTZ,
  "created_at"            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Token version for JWT invalidation
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version integer NOT NULL DEFAULT 0;
