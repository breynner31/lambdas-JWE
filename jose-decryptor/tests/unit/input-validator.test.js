import { validateInput } from '../../src/input-validator.js';

describe('Input Validator - jose-decryptor', () => {
  describe('Happy Path', () => {
    test('should accept a valid JWE token string', () => {
      const result = validateInput('eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.abc.def.ghi.jkl');
      expect(result.valid).toBe(true);
    });
  });

  describe('Error Cases', () => {
    test('should reject null input with MissingToken', () => {
      const result = validateInput(null);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('MissingToken');
    });

    test('should reject undefined input with MissingToken', () => {
      const result = validateInput(undefined);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('MissingToken');
    });

    test('should reject empty string with EmptyToken', () => {
      const result = validateInput('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('EmptyToken');
    });

    test('should reject whitespace-only string with EmptyToken', () => {
      const result = validateInput('   \n\t  ');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('EmptyToken');
    });

    test('should reject number input with InvalidInputType', () => {
      const result = validateInput(12345);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('InvalidInputType');
    });

    test('should reject object input with InvalidInputType', () => {
      const result = validateInput({ key: 'value' });
      expect(result.valid).toBe(false);
      expect(result.error).toBe('InvalidInputType');
    });

    test('should reject array input with InvalidInputType', () => {
      const result = validateInput(['a', 'b', 'c']);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('InvalidInputType');
    });

    test('should reject boolean input with InvalidInputType', () => {
      const result = validateInput(true);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('InvalidInputType');
    });

    test('should reject input exceeding 10000 characters with TokenTooLarge', () => {
      const longToken = 'x'.repeat(10001);
      const result = validateInput(longToken);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('TokenTooLarge');
    });
  });
});
