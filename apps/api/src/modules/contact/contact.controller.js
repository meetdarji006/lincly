import { contactSchema } from "./contact.validators.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { sendSupportContactEmail } from "../../lib/email.js";

/** POST /api/contact — public contact form */
export const publicContactSupport = asyncHandler(async (req, res) => {
  const body = contactSchema.parse(req.body);
  await sendSupportContactEmail({
    fromEmail: body.email,
    fromName:  body.name,
    message:    body.message,
    mobile:     body.mobile,
  });
  res.json({ success: true, message: "Support request sent successfully." });
});
