import { ValidationError } from "./errors.js";

const SIGNATURES = [
  { mime: "application/pdf", check: (b) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 },
  { mime: "image/jpeg", check: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", check: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/gif", check: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  { mime: "image/webp", check: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 },
];

const ALLOWED = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);

/** P2-05: verify buffer magic bytes match claimed MIME. */
export function assertBufferMatchesMime(buffer, claimedMime) {
  if (!buffer?.length) {
    throw new ValidationError("Empty file upload.");
  }
  const mime = (claimedMime || "").toLowerCase();
  if (!ALLOWED.has(mime)) {
    throw new ValidationError("File type is not allowed.");
  }
  const detected = SIGNATURES.find((s) => s.check(buffer))?.mime;
  const normalized = mime === "image/jpg" ? "image/jpeg" : mime;
  if (!detected || (detected !== normalized && !(detected === "image/jpeg" && normalized === "image/jpeg"))) {
    throw new ValidationError("File content does not match its declared type.");
  }
}
