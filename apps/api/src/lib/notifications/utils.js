/**
 * Notifications Utility Helpers
 * ─────────────────────────────
 * Isolates date calculations, string formats, and contact formatting helpers
 * out of the core WhatsApp bulk notification engine to maintain codebase hygiene.
 */

/** Format a Date as "Mon, 19 May" */
export function fmtShort(d) {
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** Strip non-digits, add +91 country code if needed */
export function formatPhone(phone) {
  if (!phone) return null;
  const d = phone.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return d;
  if (d.length === 10) return `91${d}`;
  return d;
}

/**
 * Get the Mon–Sun range of the PREVIOUS week (the week just ended).
 * Returns { startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD" }
 */
export function getPreviousWeekRange() {
  const now  = new Date();
  const end = new Date(now);
  end.setDate(now.getDate() - 1);

  const start = new Date(end);
  start.setDate(end.getDate() - 6);

  return {
    startDate: start.toISOString().split("T")[0],
    endDate:   end.toISOString().split("T")[0],
  };
}

/**
 * Get the Mon–Sun range of the current week up to TODAY.
 */
export function getCurrentWeekRange() {
  const now  = new Date();
  const day  = now.getDay(); // 0=Sun
  const daysFromMon = day === 0 ? 6 : day - 1;

  const start = new Date(now);
  start.setDate(now.getDate() - daysFromMon);

  return {
    startDate: start.toISOString().split("T")[0],
    endDate:   now.toISOString().split("T")[0],
  };
}
