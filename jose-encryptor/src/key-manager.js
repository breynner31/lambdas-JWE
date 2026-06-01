import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

let cachedPublicKey = null;

export function isValidPemFormat(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  return (trimmed.startsWith('-----BEGIN PUBLIC KEY-----') || trimmed.startsWith('-----BEGIN RSA PUBLIC KEY-----')) &&
         (trimmed.includes('-----END PUBLIC KEY-----') || trimmed.includes('-----END RSA PUBLIC KEY-----'));
}

export async function getPublicKey(secretName) {
  if (cachedPublicKey) {
    return cachedPublicKey;
  }

  const client = new SecretsManagerClient({
    requestHandler: { requestTimeout: 5000 }
  });

  try {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await client.send(command);
    let key = response.SecretString;

    if (!key) {
      throw new Error('Secret value is empty');
    }

    try {
      const parsed = JSON.parse(key);
      if (parsed.publicKey) {
        key = parsed.publicKey;
      }
    } catch {
      // Not JSON, use raw string
    }

    if (!isValidPemFormat(key)) {
      throw new Error('Invalid PEM format');
    }

    cachedPublicKey = key.trim();
    return cachedPublicKey;
  } catch (error) {
    if (error.name === 'AccessDeniedException') {
      throw new Error('Access denied to Secrets Manager');
    }
    if (error.name === 'ResourceNotFoundException') {
      throw new Error(`Secret not found: ${secretName}`);
    }
    throw error;
  }
}
