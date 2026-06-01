import { jest } from '@jest/globals';
import { validateInput } from '../../src/input-validator.js';

describe('Input Validator', () => {
  describe('Happy Path', () => {
    test('should accept a valid JSON object', () => {
      const result = validateInput({ key: 'value', num: 42 });
      expect(result.valid).toBe(true);
    });

    test('should accept an empty object', () => {
      const result = validateInput({});
      expect(result.valid).toBe(true);
    });

    test('should accept a complex nested object', () => {
      const result = validateInput({ a: { b: [1, 2, { c: 'd' }] } });
      expect(result.valid).toBe(true);
    });
  });

  describe('Error Cases', () => {
    test('should reject null input', () => {
      const result = validateInput(null);
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
      expect(result.error.error).toBe('InvalidInput');
    });

    test('should reject undefined input', () => {
      const result = validateInput(undefined);
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
    });

    test('should reject non-object types (array)', () => {
      const result = validateInput([1, 2, 3]);
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
    });

    test('should reject non-object types (string)', () => {
      const result = validateInput('not-an-object');
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
    });

    test('should reject payload exceeding 256 KB', () => {
      const largeObj = { data: 'x'.repeat(300 * 1024) };
      const result = validateInput(largeObj);
      expect(result.valid).toBe(false);
      expect(result.error.statusCode).toBe(400);
    });

    test('should accept payload at 256 KB boundary', () => {
      const obj = { data: 'x' };
      const overhead = Buffer.byteLength(JSON.stringify(obj), 'utf8');
      const maxContent = 256 * 1024 - overhead;
      const obj2 = { data: 'x'.repeat(maxContent) };
      const result = validateInput(obj2);
      expect(result.valid).toBe(true);
    });

    test('error response should contain statusCode, error, and message fields', () => {
      const result = validateInput(null);
      expect(result.error).toHaveProperty('statusCode');
      expect(result.error).toHaveProperty('error');
      expect(result.error).toHaveProperty('message');
    });
  });
});
