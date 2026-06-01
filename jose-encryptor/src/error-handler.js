export function formatErrorResponse(error, context) {
  let statusCode = 500;
  let errorCategory = 'InternalError';
  let message = 'An internal error occurred';

  if (error.statusCode === 400) {
    statusCode = 400;
    errorCategory = error.error || 'InvalidInput';
    message = error.message;
  } else if (error.message) {
    if (error.message.includes('Invalid encryption key') ||
        error.message.includes('Invalid PEM') ||
        error.message.includes('Access denied') ||
        error.message.includes('Secret not found') ||
        error.message.includes('Secret value is empty') ||
        error.message.includes('SECRET_NAME')) {
      errorCategory = 'ConfigurationError';
    } else if (error.message.includes('Encryption failed')) {
      errorCategory = 'EncryptionError';
    }
    message = error.message;
  }

  return {
    statusCode,
    body: JSON.stringify({
      statusCode,
      error: errorCategory,
      message
    })
  };
}

export function logError(error, requestId) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    requestId: requestId || 'unknown',
    errorType: error.error || error.name || 'Error',
    errorMessage: error.message || String(error),
    errorStack: error.stack
  };
  console.error(JSON.stringify(logEntry));
}
