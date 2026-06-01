import { jest } from '@jest/globals';

const mockCompactDecrypt = jest.fn();
const mockImportPKCS8 = jest.fn();

jest.unstable_mockModule('jose', () => ({
  compactDecrypt: mockCompactDecrypt,
  importPKCS8: mockImportPKCS8
}));

const { decrypt } = await import('../../src/decryption-service.js');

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

describe('Decryption Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Happy Path', () => {
    test('should decrypt a JWE token and return the original payload', async () => {
      mockImportPKCS8.mockResolvedValue('mock-private-key');
      mockCompactDecrypt.mockResolvedValue({
        plaintext: new TextEncoder().encode(JSON.stringify({ userId: '12345', email: 'user@example.com' }))
      });
      const result = await decrypt('mock.jwe.token.here', PRIVATE_KEY);
      expect(result).toEqual({ userId: '12345', email: 'user@example.com' });
    });

    test('should handle empty object decryption', async () => {
      mockImportPKCS8.mockResolvedValue('mock-private-key');
      mockCompactDecrypt.mockResolvedValue({
        plaintext: new TextEncoder().encode(JSON.stringify({}))
      });
      const result = await decrypt('mock.jwe.token', PRIVATE_KEY);
      expect(result).toEqual({});
    });

    test('should reject malformed JWE token', async () => {
      mockImportPKCS8.mockResolvedValue('mock-private-key');
      const err = new Error('JWE decryption failed');
      err.code = 'ERR_JWE_INVALID';
      mockCompactDecrypt.mockRejectedValue(err);
      await expect(decrypt('invalid-token', PRIVATE_KEY)).rejects.toMatchObject({
        statusCode: 400,
        error: 'DECRYPTION_ERROR'
      });
    });

    test('should return 500 when decrypted content is not valid JSON', async () => {
      mockImportPKCS8.mockResolvedValue('mock-private-key');
      mockCompactDecrypt.mockResolvedValue({
        plaintext: new TextEncoder().encode('not-json')
      });
      await expect(decrypt('mock.jwe.token', PRIVATE_KEY)).rejects.toMatchObject({
        statusCode: 500,
        error: 'INTERNAL_ERROR'
      });
    });

    test('should return 500 on unknown JOSE errors', async () => {
      mockImportPKCS8.mockResolvedValue('mock-private-key');
      mockCompactDecrypt.mockRejectedValue(new Error('some other error'));
      await expect(decrypt('mock.jwe.token', PRIVATE_KEY)).rejects.toMatchObject({
        statusCode: 500,
        error: 'INTERNAL_ERROR'
      });
    });
  });
});
