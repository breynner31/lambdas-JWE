import { validateInput } from './input-validator.js';
import { getPrivateKey } from './key-manager.js';
import { decrypt } from './decryption-service.js';
import { formatError } from './error-formatter.js';

export async function handler(event, context) {
  try {
    let token = event;

    if (event && typeof event === 'object') {
      if (event.body && typeof event.body === 'string') {
        token = event.body;
      } else if (event.jwe && typeof event.jwe === 'string') {
        token = event.jwe;
      }
    }

    const validation = validateInput(token);
    if (!validation.valid) {
      const statusCode = 400;
      const errorResponse = formatError(statusCode, validation.error, validation.message);
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId: context.awsRequestId || 'unknown',
        errorType: validation.error,
        errorMessage: validation.message,
        statusCode
      }));
      return errorResponse;
    }

    let privateKey;
    try {
      privateKey = await getPrivateKey();
    } catch (error) {
      const err = error.statusCode ? error : { statusCode: 500, error: 'ConfigurationError', message: error.message };
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId: context.awsRequestId || 'unknown',
        errorType: err.error,
        errorMessage: err.message,
        statusCode: err.statusCode
      }));
      return formatError(err.statusCode, err.error, err.message);
    }

    let payload;
    try {
      payload = await decrypt(token, privateKey);
    } catch (error) {
      const err = error.statusCode ? error : { statusCode: 500, error: 'INTERNAL_ERROR', message: error.message };
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId: context.awsRequestId || 'unknown',
        errorType: err.error,
        errorMessage: err.message,
        statusCode: err.statusCode
      }));
      return formatError(err.statusCode, err.error, err.message);
    }

    return {
      statusCode: 200,
      payload
    };
  } catch (error) {
    const err = formatError(500, 'INTERNAL_ERROR', 'An internal error occurred');
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      requestId: context.awsRequestId || 'unknown',
      errorType: 'INTERNAL_ERROR',
      errorMessage: error.message || 'An internal error occurred',
      statusCode: 500
    }));
    return err;
  }
}
