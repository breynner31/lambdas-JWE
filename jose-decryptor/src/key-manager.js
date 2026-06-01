import { createPrivateKey } from 'node:crypto';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

let cachedPrivateKey = null;

export function validatePrivateKey(keyPem) {
  if (!keyPem || typeof keyPem !== 'string') {
    return { valid: false, error: 'INTERNAL_ERROR', message: 'Invalid decryption key' };
  }
  const trimmed = keyPem.trim();
  const hasBegin = trimmed.startsWith('-----BEGIN PRIVATE KEY-----') || trimmed.startsWith('-----BEGIN RSA PRIVATE KEY-----');
  const hasEnd = trimmed.includes('-----END PRIVATE KEY-----') || trimmed.includes('-----END RSA PRIVATE KEY-----');
  if (!hasBegin || !hasEnd) {
    return { valid: false, error: 'INTERNAL_ERROR', message: 'Invalid decryption key' };
  }
  try {
    const key = createPrivateKey(trimmed);
    const keySize = key.asymmetricKeySize;
    if (keySize < 2048 || keySize > 4096) {
      return { valid: false, error: 'INTERNAL_ERROR', message: 'Invalid decryption key' };
    }
  } catch {
    return { valid: false, error: 'INTERNAL_ERROR', message: 'Invalid decryption key' };
  }
  return { valid: true };
}

function createError(errorCode, statusCode, message) {
  const err = new Error(errorCode);
  err.statusCode = statusCode;
  err.error = errorCode;
  err.message = message;
  return err;
}

export async function getPrivateKey() {
  if (cachedPrivateKey) {
    return cachedPrivateKey;
  }

  const secretName = process.env.SECRET_NAME;
  if (!secretName) {
    throw createError('ConfigurationError', 500, 'SECRET_NAME environment variable is not set');
  }

  const client = new SecretsManagerClient({
    requestHandler: { requestTimeout: 5000 }
  });

  try {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await client.send(command);
    let key = response.SecretString;

    if (!key) {
      throw createError('INTERNAL_ERROR', 500, 'Invalid decryption key');
    }

    try {
      const parsed = JSON.parse(key);
      if (parsed.privateKey) {
        key = parsed.privateKey;
      }
    } catch {
      // Not JSON, use raw string
    }

    const validation = validatePrivateKey(key);
    if (!validation.valid) {
      throw createError(validation.error, 500, validation.message);
    }

    cachedPrivateKey = key.trim();
    return cachedPrivateKey;
  } catch (error) {
    if (error.statusCode) throw error;
    if (error.name === 'AccessDeniedException') {
      throw createError('access_denied', 500, `Access denied to secret: ${secretName}`);
    }
    if (error.name === 'ResourceNotFoundException') {
      throw createError('secret_not_found', 500, `Secret not found: ${secretName}`);
    }
    if (error.name === 'TimeoutError' || (error.message && error.message.includes('timeout'))) {
      throw createError('timeout', 500, `Timeout retrieving secret: ${secretName}`);
    }
    throw createError('service_error', 500, `Secrets Manager error: ${error.message}`);
  }
}
