import { describe, test, expect } from '@jest/globals';
import fc from 'fast-check';
import { decrypt } from '../../src/decryption-service.js';
import * as keyManager from '../../src/key-manager.js';
import { validateInput } from '../../src/input-validator.js';
import { formatError } from '../../src/error-formatter.js';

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

describe('Property-Based Tests - jose-decryptor', () => {
  test('Property 1: Invalid tokens always produce DECRYPTION_ERROR', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }),
        async (token) => {
          try {
            await decrypt(token, PRIVATE_KEY);
            return false;
          } catch (error) {
            return error.statusCode === 400;
          }
        }
      ),
      { numRuns: 20 }
    );
  });

  test('Property 2: Empty/missing token validation always fails', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.constant(''), fc.constant(null), fc.constant(undefined)),
        (input) => {
          const result = validateInput(input);
          return !result.valid;
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property 3: Non-string tokens are always rejected', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.integer(), fc.boolean(), fc.object(), fc.array(fc.anything())),
        (input) => {
          const result = validateInput(input);
          return !result.valid;
        }
      ),
      { numRuns: 50 }
    );
  });

  test('Property 4: Error response has consistent structure', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 400, max: 599 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 200 }),
        (statusCode, error, message) => {
          const response = formatError(statusCode, error, message);
          return (
            typeof response.statusCode === 'number' &&
            response.statusCode === statusCode &&
            typeof response.error === 'string' &&
            response.error.length <= 100 &&
            typeof response.message === 'string' &&
            response.message.length <= 500
          );
        }
      ),
      { numRuns: 50 }
    );
  });

  test('Property 5: Invalid PEM format always fails validation', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 30 }),
        (str) => {
          if (str.includes('BEGIN PRIVATE KEY') || str.includes('BEGIN RSA PRIVATE KEY')) return true;
          const result = keyManager.validatePrivateKey(str);
          return result.valid === false;
        }
      ),
      { numRuns: 100 }
    );
  });
});