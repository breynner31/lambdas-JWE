import { CompactEncrypt, importSPKI } from 'jose';

export async function encryptPayload(payload, publicKeyPem) {
  try {
    const publicKey = await importSPKI(publicKeyPem, 'RSA-OAEP');
    const payloadStr = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const jwe = await new CompactEncrypt(encoder.encode(payloadStr))
      .setProtectedHeader({ alg: 'RSA-OAEP', enc: 'A256GCM' })
      .encrypt(publicKey);
    return jwe;
  } catch (error) {
    if (error.message && error.message.includes('PEM')) {
      throw new Error('Invalid encryption key');
    }
    throw new Error(`Encryption failed: ${error.message}`);
  }
}
