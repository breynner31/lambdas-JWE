import { jest } from '@jest/globals';

const mockSend = jest.fn();

jest.unstable_mockModule('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: jest.fn().mockImplementation(() => ({ send: mockSend })),
  GetSecretValueCommand: jest.fn()
}));

let isValidPemFormat, getPublicKey;

async function importModule() {
  const mod = await import('../../src/key-manager.js');
  isValidPemFormat = mod.isValidPemFormat;
  getPublicKey = mod.getPublicKey;
}

const validPem = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApEATJ2NbR/z50AfZCdfZ
T6Vg36T7CADfeC/gRfcekOz4oFMP6xNLMeauDXJ64WSltLviBjcu57dsDwPHFjoC
cTlACBXDlDaHTZNrnA+1v0d0gS6OG9g8qdr5PTGjmYhBtMqV70/daUwEvKP7BdM4
nsrM+ZZE7U56fsho8bl/C4GZ81t/gBJOAkNjhShgE/ipdTNkh4Ij7qQkvveKjBsJ
MPqXl4ayQBSgQZUPkNuGnBhYedLHFlik9UMWnWDV/CA9JtwtPAewuSe8t+gloQ5N
L72/nHboCJJ5HxXBF5AL/AuD2IQ1xKqA9qQmQMupweH7U6Zjsi/fKpLDdnmfcvWa
0wIDAQAB
-----END PUBLIC KEY-----`;

describe('Key Manager - jose-encryptor', () => {
  beforeAll(async () => {
    await importModule();
  });

  describe('PEM Format Validation', () => {
    test('should validate a correct public key PEM', () => {
      expect(isValidPemFormat(validPem)).toBe(true);
    });

    test('should validate PEM with RSA PUBLIC KEY header', () => {
      const pem = '-----BEGIN RSA PUBLIC KEY-----\nMIIBCgKCAQEA...\n-----END RSA PUBLIC KEY-----';
      expect(isValidPemFormat(pem)).toBe(true);
    });

    test('should reject null input', () => {
      expect(isValidPemFormat(null)).toBe(false);
    });

    test('should reject undefined input', () => {
      expect(isValidPemFormat(undefined)).toBe(false);
    });

    test('should reject empty string', () => {
      expect(isValidPemFormat('')).toBe(false);
    });

    test('should reject string without PEM markers', () => {
      expect(isValidPemFormat('not-a-pem-key')).toBe(false);
    });

    test('should reject private key PEM', () => {
      const pem = '-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQ...\n-----END PRIVATE KEY-----';
      expect(isValidPemFormat(pem)).toBe(false);
    });
  });

  describe('getPublicKey', () => {
    beforeEach(async () => {
      jest.resetModules();
      const mod = await import('../../src/key-manager.js');
      getPublicKey = mod.getPublicKey;
      jest.clearAllMocks();
    });

    test('should retrieve and cache public key from Secrets Manager', async () => {
      mockSend.mockResolvedValue({ SecretString: validPem });
      const key = await getPublicKey('test-secret');
      expect(key).toBe(validPem.trim());
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    test('should return cached key on subsequent calls', async () => {
      mockSend.mockResolvedValue({ SecretString: validPem });
      await getPublicKey('test-secret');
      await getPublicKey('test-secret');
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    test('should extract publicKey from JSON secret', async () => {
      mockSend.mockResolvedValue({ SecretString: JSON.stringify({ publicKey: validPem }) });
      const key = await getPublicKey('test-secret');
      expect(key).toBe(validPem.trim());
    });

    test('should throw on empty secret value', async () => {
      mockSend.mockResolvedValue({});
      await expect(getPublicKey('test-secret')).rejects.toThrow('Secret value is empty');
    });

    test('should throw on AccessDeniedException', async () => {
      const err = new Error('access denied');
      err.name = 'AccessDeniedException';
      mockSend.mockRejectedValue(err);
      await expect(getPublicKey('test-secret')).rejects.toThrow('Access denied to Secrets Manager');
    });

    test('should throw on ResourceNotFoundException', async () => {
      const err = new Error('not found');
      err.name = 'ResourceNotFoundException';
      mockSend.mockRejectedValue(err);
      await expect(getPublicKey('test-secret')).rejects.toThrow('Secret not found: test-secret');
    });

    test('should throw on invalid PEM from secret', async () => {
      mockSend.mockResolvedValue({ SecretString: 'not-a-pem' });
      await expect(getPublicKey('test-secret')).rejects.toThrow('Invalid PEM format');
    });
  });
});