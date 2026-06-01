import { describe, test, expect } from '@jest/globals';
import fc from 'fast-check';
import { encryptPayload } from '../../src/encryption-service.js';
import { isValidPemFormat } from '../../src/key-manager.js';
import { validateInput } from '../../src/input-validator.js';
import { formatErrorResponse } from '../../src/error-handler.js';

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEApEATJ2NbR/z50AfZCdfZ
T6Vg36T7CADfeC/gRfcekOz4oFMP6xNLMeauDXJ64WSltLviBjcu57dsDwPHFjoC
cTlACBXDlDaHTZNrnA+1v0d0gS6OG9g8qdr5PTGjmYhBtMqV70/daUwEvKP7BdM4
nsrM+ZZE7U56fsho8bl/C4GZ81t/gBJOAkNjhShgE/ipdTNkh4Ij7qQkvveKjBsJ
MPqXl4ayQBSgQZUPkNuGnBhYedLHFlik9UMWnWDV/CA9JtwtPAewuSe8t+gloQ5N
L72/nHboCJJ5HxXBF5AL/AuD2IQ1xKqA9qQmQMupweH7U6Zjsi/fKpLDdnmfcvWa
0wIDAQAB
-----END PUBLIC KEY-----`;

describe('Property-Based Tests - jose-encryptor', () => {
  test('Property 1: Round-trip encryption produces valid JWE with 5 segments', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.object({
          key: fc.string(),
          value: fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null))
        }),
        async (payload) => {
          const jwe = await encryptPayload(payload, PUBLIC_KEY);
          const parts = jwe.split('.');
          return parts.length === 5 && parts.every(p => p.length > 0);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property 2: Invalid input types are always rejected', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.integer(), fc.string(), fc.boolean(), fc.array(fc.anything())),
        (input) => {
          const result = validateInput(input);
          return !result.valid;
        }
      ),
      { numRuns: 50 }
    );
  });

  test('Property 3: PEM format validation rejects non-PEM strings', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (str) => {
          if (str.includes('BEGIN') || str.includes('END') || str.includes('KEY')) return true;
          return isValidPemFormat(str) === false;
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 4: Error response always has statusCode, body with statusCode/error/message', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.object({ statusCode: fc.constant(400), error: fc.string(), message: fc.string() }),
          fc.object({ message: fc.string() }),
          fc.constant({}),
          fc.constant(new Error('test error'))
        ),
        fc.object({ awsRequestId: fc.string() }),
        (error, context) => {
          const response = formatErrorResponse(error, context);
          const body = JSON.parse(response.body);
          return (
            typeof response.statusCode === 'number' &&
            typeof body.statusCode === 'number' &&
            typeof body.error === 'string' &&
            typeof body.message === 'string'
          );
        }
      ),
      { numRuns: 50 }
    );
  });
});