import { compactDecrypt, importPKCS8 } from 'jose';

export async function decrypt(jweToken, privateKeyPem) {
  try {
    const privateKey = await importPKCS8(privateKeyPem, 'RSA-OAEP');
    const { plaintext } = await compactDecrypt(jweToken, privateKey);
    const decoder = new TextDecoder();
    const payloadStr = decoder.decode(plaintext);
    try {
      return JSON.parse(payloadStr);
    } catch {
      const err = new Error('INTERNAL_ERROR');
      err.statusCode = 500;
      err.error = 'INTERNAL_ERROR';
      err.message = 'Decrypted content is not valid JSON';
      throw err;
    }
  } catch (error) {
    if (error.statusCode) throw error;
    if (error.code === 'ERR_JWE_INVALID' || error.code === 'ERR_JWE_DECRYPTION_FAILED' ||
        (error.message && error.message.includes('decryption')) ||
        (error.message && error.message.includes('JWE'))) {
      const err = new Error('DECRYPTION_ERROR');
      err.statusCode = 400;
      err.error = 'DECRYPTION_ERROR';
      err.message = 'JWE decryption failure';
      throw err;
    }
    const err = new Error('INTERNAL_ERROR');
    err.statusCode = 500;
    err.error = 'INTERNAL_ERROR';
    err.message = error.message || 'Decryption failed';
    throw err;
  }
}
