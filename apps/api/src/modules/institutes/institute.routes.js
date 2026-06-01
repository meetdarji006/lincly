import { Router }         from "express";
import { authMiddleware }  from "../../middleware/auth.js";
import { roleGuard }       from "../../middleware/role-guard.js";
import { planGuard }       from "../../middleware/plan-guard.js";
import { uploadSingle }    from "../../middleware/upload.js";
import { inviteJoinLimiter } from "../../middleware/rate-limiter.js";
import { createInstitute, getMyInstitute, updateBranding, getInstituteByInvite, joinInstituteByInvite, generateInviteLink, deleteInviteLink } from "./institute.controller.js";

export const instituteRouter = Router();

// Public routes for student self-onboarding
// Fix #6: rate-limit the join POST to prevent fake-account flooding
instituteRouter.get("/invite/:code", getInstituteByInvite);
instituteRouter.post("/invite/:code/join", inviteJoinLimiter, joinInstituteByInvite);

instituteRouter.use(authMiddleware);
instituteRouter.post("/",  createInstitute);
instituteRouter.get("/me", getMyInstitute);

// Invite management for owners
instituteRouter.post("/invite/generate", roleGuard("owner"), generateInviteLink);
instituteRouter.delete("/invite", roleGuard("owner"), deleteInviteLink);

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
