import { validateInput } from './input-validator.js';
import { getPublicKey } from './key-manager.js';
import { encryptPayload } from './encryption-service.js';
import { formatErrorResponse, logError } from './error-handler.js';

export async function handler(event, context) {
  try {
    let payload = event;

    if (event && event.body && typeof event.body === 'string') {
      try {
        payload = JSON.parse(event.body);
      } catch {
        payload = event.body;
      }
    }

    const validation = validateInput(payload);
    if (!validation.valid) {
      const errorResponse = formatErrorResponse(validation.error, context);
      logError(validation.error, context.awsRequestId);
      return errorResponse;
    }

    const secretName = process.env.SECRET_NAME;
    if (!secretName) {
      const error = { message: 'SECRET_NAME environment variable is not set' };
      const errorResponse = formatErrorResponse(error, context);
      logError(error, context.awsRequestId);
      return errorResponse;
    }

    const publicKey = await getPublicKey(secretName);
    const jweToken = await encryptPayload(payload, publicKey);

    return {
      statusCode: 200,
      body: jweToken
    };
  } catch (error) {
    const errorResponse = formatErrorResponse(error, context);
    logError(error, context.awsRequestId);
    return errorResponse;
  }
}
