/**
 * Common API response format for client-side consistency.
 *
 * Success: { statusCode, success: true, message?, data?, meta? }
 * Error:   { statusCode, success: false, error: { code, message, errors? } }
 */

/**
 * Send a success response with a common structure.
 * @param {object} res - Express response object
 * @param {any} data - Response payload (optional)
 * @param {object} options - { message?, meta?, statusCode? }
 */
export function success(res, data = null, options = {}) {
  const { message = null, meta = null, statusCode = 200 } = options;
  const payload = {
    statusCode,
    success: true,
    ...(message && { message }),
    ...(data !== undefined && data !== null && { data }),
    ...(meta && { meta }),
  };
  res.status(statusCode).json(payload);
}

/**
 * Send a success response where the entire result is the data (e.g. search returns { data, pagination, meta }).
 * Wraps it so the client gets { statusCode, success: true, data: result }.
 */
export function successWithData(res, result, options = {}) {
  const { message = null, statusCode = 200 } = options;
  const payload = {
    statusCode,
    success: true,
    ...(message && { message }),
    data: result,
  };
  res.status(statusCode).json(payload);
}
