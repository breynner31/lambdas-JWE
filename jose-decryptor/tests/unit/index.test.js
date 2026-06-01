import { jest } from '@jest/globals';

const mockGetPrivateKey = jest.fn();
const mockDecrypt = jest.fn();

jest.unstable_mockModule('../../src/key-manager.js', () => ({
  getPrivateKey: mockGetPrivateKey,
  validatePrivateKey: jest.fn()
}));

jest.unstable_mockModule('../../src/decryption-service.js', () => ({
  decrypt: mockDecrypt
}));

const { handler } = await import('../../src/index.js');

const PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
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

describe('Lambda Handler - jose-decryptor', () => {
  const context = { awsRequestId: 'test-req-id' };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SECRET_NAME = 'test-secret';
    mockGetPrivateKey.mockResolvedValue(PRIVATE_KEY);
    mockDecrypt.mockResolvedValue({ userId: '123', name: 'test' });
  });

  describe('Happy Path', () => {
    test('should decrypt a valid JWE token and return 200 with payload', async () => {
      const event = 'mock.jwe.token.here';
      const result = await handler(event, context);
      expect(result.statusCode).toBe(200);
      expect(result.payload).toEqual({ userId: '123', name: 'test' });
    });

    test('should handle API Gateway event format', async () => {
      const event = { body: 'mock.jwe.token.here' };
      const result = await handler(event, context);
      expect(result.statusCode).toBe(200);
    });

    test('should handle direct invocation with jwe property', async () => {
      const event = { jwe: 'mock.jwe.token.here' };
      const result = await handler(event, context);
      expect(result.statusCode).toBe(200);
    });
  });

  describe('Error Cases', () => {
    test('should return 400 for null input', async () => {
      const result = await handler(null, context);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('MissingToken');
    });

    test('should return 400 for undefined input', async () => {
      const result = await handler(undefined, context);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('MissingToken');
    });

    test('should return 400 for empty string', async () => {
      const result = await handler('', context);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('EmptyToken');
    });

    test('should return 400 for non-string input', async () => {
      const result = await handler(12345, context);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('InvalidInputType');
    });

    test('should return 500 when SECRET_NAME is missing', async () => {
      delete process.env.SECRET_NAME;
      mockGetPrivateKey.mockRejectedValue({
        statusCode: 500,
        error: 'ConfigurationError',
        message: 'SECRET_NAME environment variable is not set'
      });
      const result = await handler('mock.jwe.token', context);
      expect(result.statusCode).toBe(500);
    });

    test('should return 500 when key retrieval fails', async () => {
      mockGetPrivateKey.mockRejectedValue({
        statusCode: 500,
        error: 'access_denied',
        message: 'Access denied'
      });
      const result = await handler('mock.jwe.token', context);
      expect(result.statusCode).toBe(500);
      expect(result.error).toBe('access_denied');
    });

    test('should return 400 when decryption fails with DECRYPTION_ERROR', async () => {
      mockDecrypt.mockRejectedValue({
        statusCode: 400,
        error: 'DECRYPTION_ERROR',
        message: 'JWE decryption failure'
      });
      const result = await handler('mock.jwe.token', context);
      expect(result.statusCode).toBe(400);
      expect(result.error).toBe('DECRYPTION_ERROR');
    });

    test('should return 500 on unexpected errors', async () => {
      mockDecrypt.mockRejectedValue(new Error('Unexpected error'));
      const result = await handler('mock.jwe.token', context);
      expect(result.statusCode).toBe(500);
    });
  });
});
