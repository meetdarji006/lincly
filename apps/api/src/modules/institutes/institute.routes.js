import { Router }         from "express";
import { authMiddleware }  from "../../middleware/auth.js";
import { roleGuard }       from "../../middleware/role-guard.js";
import { planGuard }       from "../../middleware/plan-guard.js";
import { uploadSingle }    from "../../middleware/upload.js";
import { createInstitute, getMyInstitute, updateBranding } from "./institute.controller.js";

export const instituteRouter = Router();

instituteRouter.use(authMiddleware);
instituteRouter.post("/",  createInstitute);
instituteRouter.get("/me", getMyInstitute);

// ─── Pro/Max branding update — owner only ────────────────────────────────────
// multer('logo') must run BEFORE planGuard because planGuard needs req.user and
// is async — we keep upload first, then role/plan guards before the controller.
instituteRouter.patch(
  "/branding",
  roleGuard("owner"),
  planGuard("pro"),
  uploadSingle,          // parses multipart body; puts file in req.file
  updateBranding,
);
