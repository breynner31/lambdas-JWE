import { jest } from '@jest/globals';

const mockSend = jest.fn();

jest.unstable_mockModule('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: jest.fn().mockImplementation(() => ({ send: mockSend })),
  GetSecretValueCommand: jest.fn()
}));

let validatePrivateKey, getPrivateKey;

async function importModule() {
  const mod = await import('../../src/key-manager.js');
  validatePrivateKey = mod.validatePrivateKey;
  getPrivateKey = mod.getPrivateKey;
}

const validPrivPem = `-----BEGIN PRIVATE KEY-----
MIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQCkQBMnY1tH/PnQ
B9kJ19lPpWDfpPsIAN94L+BF9x6Q7PigUw/rE0sx5q4NcnrhZKW0u+IGNy7nt2wP
A8cWOgJxOUAIFcOUNodNk2ucD7W/R3SBLo4b2Dyp2vk9MaOZiEG0ypXvT91pTAS8
o/sF0zieysz5lkTtTnp+yGjxuX8LgZnzW3+AEk4CQ2OFKGAT+Kl1M2SHgiPupCS+
94qMGwkw+peXhrJAFKBBlQ+Q24acGFh50scWWKT1QxadYNX8ID0m3C08B7C5J7y3
6CWhDk0vvb+cdugIknkfFcEXkAv8C4PYhDXEqoD2pCZAy6nB4ftTpmOyL98qksN2
eZ9y9ZrTAgMBAAECggEAITuFpJaJxYr90IWF+GPf6CmB7D4pPHlQvbSSIBXb7V7E
/0tPETUaJcKSvM3I5wnCLUtGdBN+PgvypScShQC/tcDrn7cnlzlhLuUBBNZ443bF
r82Hm0KpI4TWoPcGLu5OvRGwPHdgSQnEe5aCF6+g6SAHUQiCcbFLP5O1CBOMDPuc
2lY48i9zNl/oMZAvUYRnGwWPjbs8rJHxzZB3Q/R8FwdsgPb9FZ/iYZWCCps988Fm
vyay80nfioeBclzlim2dvZgp/Kj5VLavNm2WnJivK17Abe0lQ5ZnFhGkLY07OQoT
b09pCg0b2aTQLaGJKoobR+kpodJoCMTvSRM+06b8AQKBgQDY7g/77fgR5eutUh1E
Ox+UEn+mJe/puFiYgTQW5IlTbqaRdFMzjQQbDQb0gc7pN47TvbmS4HiIVwzdNjeG
XYVqSB1aJkUjSgWJjaPPBHcaYnFKY47IX/gReqksVnd6IdbP+IeFFDlcjc+m4Odq
kaSGr+p42fmF2WZ4+dIZ/oNegQKBgQDB1R/lVFCmuQxx+0eizZQcHX7zD+QKBw9r
0Py8i+1zvcgGSNHEHNf94RPJ+HmRcTbqvOuGB8Ghb9FySBJgi3glhAv66sQO/BGF
T40QX0mrWUUgG4fq0p6thYUsIV42JIxX82SM+7HR4V11hRSwoU+lQJGlSOHoC1fY
O5URBXB3UwKBgQCyFwcCUYQl1XcdTFuAh3VOT72B/oUugEwjr3a/EJH4789JfJFN
sghb2N8L3oGqjxTvmkN+ZFAvxh9mgDsnUSHVdiy6tM5vwTY4jhKcQtMw0v6lDoTK
1ZbHasb2AmqF1sAO7r77LvZEmJuQKfVyVO0YMdWxr2mdTDRHPvkQpBTfgQKBgQCs
S5UJldQHDzBX1SQNPC3ue+2Pg02R+Eql7OPreXo9yrGVnH8Rkw4Pt1WOz5bISNmm
+P1ma1ib9rg3nIbxWKgYuPKpPKvAIiI03Myog/sJG9YNP0um2UeBONFys8p52C0E
NO7pPwYGaQxZXU1R4GHao7WTNWDRkduo8vWDZtFczwKBgQDBI0tL8MrIsWg5KWbT
dLzViGmYyKVev8oHB0q4JkjRJ6WqhRXsSZ1hD2yRLxnmBsfxlaXYCpqzXSSsKRs0
JPsfH2pagwp7HN/vfCHGD9KBx1k/uhCNpoktXzadXGUDvYoopDRrvp5Dn4VrXfMJ
k7vZ0MfZBugycqHqtSbVmZDm+w==
-----END PRIVATE KEY-----`;

describe('Key Manager - jose-decryptor', () => {
  beforeAll(async () => {
    await importModule();
  });

  describe('validatePrivateKey', () => {
    test('should validate correct PKCS8 private key PEM', () => {
      const result = validatePrivateKey(validPrivPem);
      expect(result.valid).toBe(true);
    });

    test('should reject RSA private key PEM (not PKCS8)', () => {
      const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA...\n-----END RSA PRIVATE KEY-----';
      const result = validatePrivateKey(pem);
      expect(result.valid).toBe(false);
    });

    test('should reject null input', () => {
      const result = validatePrivateKey(null);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('INTERNAL_ERROR');
    });

    test('should reject undefined input', () => {
      const result = validatePrivateKey(undefined);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('INTERNAL_ERROR');
    });

    test('should reject empty string', () => {
      const result = validatePrivateKey('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('INTERNAL_ERROR');
    });

    test('should reject public key PEM', () => {
      const pem = '-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...\n-----END PUBLIC KEY-----';
      const result = validatePrivateKey(pem);
      expect(result.valid).toBe(false);
    });

    test('should reject string without PEM markers', () => {
      const result = validatePrivateKey('not-a-key');
      expect(result.valid).toBe(false);
    });

    test('should reject key with modulus < 2048 bits', () => {
      const pem = '-----BEGIN PRIVATE KEY-----\nMIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg\n-----END PRIVATE KEY-----';
      const result = validatePrivateKey(pem);
      expect(result.valid).toBe(false);
    });
  });

  describe('getPrivateKey', () => {
    beforeEach(async () => {
      jest.resetModules();
      const mod = await import('../../src/key-manager.js');
      getPrivateKey = mod.getPrivateKey;
      delete process.env.SECRET_NAME;
      jest.clearAllMocks();
    });

    test('should throw ConfigurationError when SECRET_NAME is not set', async () => {
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'ConfigurationError',
        message: 'SECRET_NAME environment variable is not set'
      });
    });

    test('should retrieve and cache private key from Secrets Manager', async () => {
      process.env.SECRET_NAME = 'test-secret';
      mockSend.mockResolvedValue({ SecretString: validPrivPem });
      const key = await getPrivateKey();
      expect(key).toBe(validPrivPem.trim());
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    test('should return cached key on subsequent calls', async () => {
      process.env.SECRET_NAME = 'test-secret';
      mockSend.mockResolvedValue({ SecretString: validPrivPem });
      await getPrivateKey();
      await getPrivateKey();
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    test('should extract privateKey from JSON secret', async () => {
      process.env.SECRET_NAME = 'test-secret';
      mockSend.mockResolvedValue({ SecretString: JSON.stringify({ privateKey: validPrivPem }) });
      const key = await getPrivateKey();
      expect(key).toBe(validPrivPem.trim());
    });

    test('should throw on empty secret value', async () => {
      process.env.SECRET_NAME = 'test-secret';
      mockSend.mockResolvedValue({});
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'INTERNAL_ERROR',
        message: 'Invalid decryption key'
      });
    });

    test('should handle AccessDeniedException', async () => {
      process.env.SECRET_NAME = 'test-secret';
      const err = new Error('access denied');
      err.name = 'AccessDeniedException';
      mockSend.mockRejectedValue(err);
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'access_denied',
        message: 'Access denied to secret: test-secret'
      });
    });

    test('should handle ResourceNotFoundException', async () => {
      process.env.SECRET_NAME = 'test-secret';
      const err = new Error('not found');
      err.name = 'ResourceNotFoundException';
      mockSend.mockRejectedValue(err);
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'secret_not_found',
        message: 'Secret not found: test-secret'
      });
    });

    test('should handle TimeoutError', async () => {
      process.env.SECRET_NAME = 'test-secret';
      const err = new Error('timeout');
      err.name = 'TimeoutError';
      mockSend.mockRejectedValue(err);
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'timeout',
        message: 'Timeout retrieving secret: test-secret'
      });
    });

    test('should handle generic error', async () => {
      process.env.SECRET_NAME = 'test-secret';
      mockSend.mockRejectedValue(new Error('network error'));
      await expect(getPrivateKey()).rejects.toMatchObject({
        statusCode: 500,
        error: 'service_error',
        message: 'Secrets Manager error: network error'
      });
    });
  });
});