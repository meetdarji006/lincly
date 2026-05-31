/** Send a success JSON response */
export function success(res, data, message, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data, message });
}
