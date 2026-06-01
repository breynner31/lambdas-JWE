export function formatError(statusCode, error, message) {
  return {
    statusCode,
    error: String(error).substring(0, 100),
    message: String(message).substring(0, 500)
  };
}
