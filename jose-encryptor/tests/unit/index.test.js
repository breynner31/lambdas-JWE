import { jest } from '@jest/globals';

const mockGetPublicKey = jest.fn();
const mockEncryptPayload = jest.fn();
const mockIsValidPemFormat = jest.fn();

jest.unstable_mockModule('../../src/key-manager.js', () => ({
  getPublicKey: mockGetPublicKey,
  isValidPemFormat: mockIsValidPemFormat
}));

jest.unstable_mockModule('../../src/encryption-service.js', () => ({
  encryptPayload: mockEncryptPayload
}));

const { handler } = await import('../../src/index.js');

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApEATJ2NbR/z50AfZCdfZ
T6Vg36T7CADfeC/gRfcekOz4oFMP6xNLMeauDXJ64WSltLviBjcu57dsDwPHFjoC
cTlACBXDlDaHTZNrnA+1v0d0gS6OG9g8qdr5PTGjmYhBtMqV70/daUwEvKP7BdM4
nsrM+ZZE7U56fsho8bl/C4GZ81t/gBJOAkNjhShgE/ipdTNkh4Ij7qQkvveKjBsJ
MPqXl4ayQBSgQZUPkNuGnBhYedLHFlik9UMWnWDV/CA9JtwtPAewuSe8t+gloQ5N
L72/nHboCJJ5HxXBF5AL/AuD2IQ1xKqA9qQmQMupweH7U6Zjsi/fKpLDdnmfcvWa
0wIDAQAB
-----END PUBLIC KEY-----`;

describe('Lambda Handler - jose-encryptor', () => {
  const context = { awsRequestId: 'test-req-id' };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SECRET_NAME = 'test-secret';
    mockGetPublicKey.mockResolvedValue(PUBLIC_KEY);
    mockEncryptPayload.mockResolvedValue('mock.jwe.token.12345.abc');
  });

  describe('Happy Path', () => {
    test('should encrypt a valid payload and return 200 with JWE token', async () => {
      const event = { userId: '123', name: 'test' };
      const result = await handler(event, context);
      expect(result.statusCode).toBe(200);
      expect(result.body).toBe('mock.jwe.token.12345.abc');
    });

    test('should encrypt an empty object', async () => {
      const result = await handler({}, context);
      expect(result.statusCode).toBe(200);
    });

    test('should handle API Gateway event format', async () => {
      const event = { body: JSON.stringify({ key: 'value' }) };
      const result = await handler(event, context);
      expect(result.statusCode).toBe(200);
    });
  });

  describe('Error Cases', () => {
    test('should return 400 for null input', async () => {
      const result = await handler(null, context);
      expect(result.statusCode).toBe(400);
    });

    test('should return 400 for undefined input', async () => {
      const result = await handler(undefined, context);
      expect(result.statusCode).toBe(400);
    });

    test('should return 400 for array input', async () => {
      const result = await handler([1, 2, 3], context);
      expect(result.statusCode).toBe(400);
    });

    test('should return 500 for missing SECRET_NAME', async () => {
      delete process.env.SECRET_NAME;
      const result = await handler({ data: 'test' }, context);
      expect(result.statusCode).toBe(500);
    });

    test('should return 500 when key retrieval fails', async () => {
      mockGetPublicKey.mockRejectedValue(new Error('Access denied to Secrets Manager'));
      const result = await handler({ data: 'test' }, context);
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('ConfigurationError');
    });

    test('should return 500 when encryption fails', async () => {
      mockEncryptPayload.mockRejectedValue(new Error('Encryption failed: algo error'));
      const result = await handler({ data: 'test' }, context);
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('EncryptionError');
    });
  });
});
