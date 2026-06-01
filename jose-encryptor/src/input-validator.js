export function validateInput(payload) {
  if (payload === null || payload === undefined) {
    return {
      valid: false,
      error: { statusCode: 400, error: 'InvalidInput', message: 'Payload is null or undefined' }
    };
  }
  if (typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      error: { statusCode: 400, error: 'InvalidInput', message: 'Payload must be a JSON object' }
    };
  }
  const payloadStr = JSON.stringify(payload);
  const sizeInBytes = Buffer.byteLength(payloadStr, 'utf8');
  if (sizeInBytes > 256 * 1024) {
    return {
      valid: false,
      error: { statusCode: 400, error: 'InvalidInput', message: 'Payload size exceeds 256 KB limit' }
    };
  }
  return { valid: true };
}
