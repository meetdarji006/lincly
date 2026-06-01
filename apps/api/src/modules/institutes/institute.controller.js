import { env } from "../../config/env.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import {
  createInstitute as createInstituteService,
  getMyInstitute as getMyInstituteService,
  updateBranding as updateBrandingService,
  getInstituteByInvite as getInstituteByInviteService,
  joinInstituteByInvite as joinInstituteByInviteService,
  generateInviteLink as generateInviteLinkService,
  deleteInviteLink as deleteInviteLinkService,
} from "./institute.service.js";
import { parseCreateInstitute, parseJoinInstitute } from "./institute.validators.js";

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

export const createInstitute = asyncHandler(async (req, res) => {
  const result = await createInstituteService({ user: req.user, payload: parseCreateInstitute(req.body) });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, { institute: result.institute, user: result.user }, "Institute created successfully", 201);
});

export const getMyInstitute = asyncHandler(async (req, res) => {
  const result = await getMyInstituteService({ user: req.user });
  const message = result.institute ? "Institute retrieved successfully" : "No institute found";
  return success(res, result, message, 200);
});

/**
 * PATCH /api/institutes/branding
 * Multipart: file field "logo" (optional) + body fields brandColor, tagline
 */
export const updateBranding = asyncHandler(async (req, res) => {
  const result = await updateBrandingService({
    user:    req.user,
    file:    req.file,   // set by uploadSingle middleware (may be undefined)
    payload: {
      brandColor: req.body.brandColor,
      tagline:    req.body.tagline,
    },
  });
  return success(res, result, "Branding updated successfully.");
});

export const getInstituteByInvite = asyncHandler(async (req, res) => {
  const result = await getInstituteByInviteService(req.params.code);
  return success(res, result, "Institute fetched successfully");
});

export const joinInstituteByInvite = asyncHandler(async (req, res) => {
  const result = await joinInstituteByInviteService(req.params.code, parseJoinInstitute(req.body));
  return success(res, result, "Successfully joined the institute", 200);
});

export const generateInviteLink = asyncHandler(async (req, res) => {
  const result = await generateInviteLinkService({ user: req.user });
  return success(res, result, "Invite link generated successfully", 200);
});

export const deleteInviteLink = asyncHandler(async (req, res) => {
  const result = await deleteInviteLinkService({ user: req.user });
  return success(res, result, "Invite link deleted successfully", 200);
});
