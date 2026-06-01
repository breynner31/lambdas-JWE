import { formatError } from '../../src/error-formatter.js';

describe('Error Formatter - jose-decryptor', () => {
  test('should format a 400 error with all fields', () => {
    const result = formatError(400, 'InvalidInputType', 'Input must be a string');
    expect(result.statusCode).toBe(400);
    expect(result.error).toBe('InvalidInputType');
    expect(result.message).toBe('Input must be a string');
  });

  test('should format a 500 error with all fields', () => {
    const result = formatError(500, 'ConfigurationError', 'SECRET_NAME not set');
    expect(result.statusCode).toBe(500);
    expect(result.error).toBe('ConfigurationError');
    expect(result.message).toBe('SECRET_NAME not set');
  });

  test('should truncate error field to 100 characters', () => {
    const longError = 'A'.repeat(150);
    const result = formatError(400, longError, 'message');
    expect(result.error.length).toBeLessThanOrEqual(100);
  });

  test('should truncate message field to 500 characters', () => {
    const longMsg = 'A'.repeat(600);
    const result = formatError(400, 'Error', longMsg);
    expect(result.message.length).toBeLessThanOrEqual(500);
  });
});
