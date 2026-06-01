import { jest } from '@jest/globals';
import { encryptPayload } from '../../src/encryption-service.js';

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApEATJ2NbR/z50AfZCdfZ
T6Vg36T7CADfeC/gRfcekOz4oFMP6xNLMeauDXJ64WSltLviBjcu57dsDwPHFjoC
cTlACBXDlDaHTZNrnA+1v0d0gS6OG9g8qdr5PTGjmYhBtMqV70/daUwEvKP7BdM4
nsrM+ZZE7U56fsho8bl/C4GZ81t/gBJOAkNjhShgE/ipdTNkh4Ij7qQkvveKjBsJ
MPqXl4ayQBSgQZUPkNuGnBhYedLHFlik9UMWnWDV/CA9JtwtPAewuSe8t+gloQ5N
L72/nHboCJJ5HxXBF5AL/AuD2IQ1xKqA9qQmQMupweH7U6Zjsi/fKpLDdnmfcvWa
0wIDAQAB
-----END PUBLIC KEY-----`;

describe('Encryption Service', () => {
  describe('Happy Path', () => {
    test('should encrypt a valid JSON payload and return a JWE token', async () => {
      const payload = { userId: '12345', email: 'user@example.com' };
      const jwe = await encryptPayload(payload, PUBLIC_KEY);
      expect(typeof jwe).toBe('string');
      expect(jwe.split('.')).toHaveLength(5);
    });

    test('should encrypt an empty object', async () => {
      const jwe = await encryptPayload({}, PUBLIC_KEY);
      expect(typeof jwe).toBe('string');
      expect(jwe.split('.')).toHaveLength(5);
    });

    test('should produce unique JWE tokens for same payload (random IV)', async () => {
      const payload = { key: 'value' };
      const jwe1 = await encryptPayload(payload, PUBLIC_KEY);
      const jwe2 = await encryptPayload(payload, PUBLIC_KEY);
      expect(jwe1).not.toBe(jwe2);
    });
  });

  describe('Error Cases', () => {
    test('should throw error with invalid key format', async () => {
      await expect(encryptPayload({ test: 'data' }, 'invalid-key')).rejects.toThrow();
    });
  });
});
