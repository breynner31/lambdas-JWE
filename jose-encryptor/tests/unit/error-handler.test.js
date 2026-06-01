import { jest } from '@jest/globals';
import { formatErrorResponse, logError } from '../../src/error-handler.js';

describe('Error Handler', () => {
  describe('formatErrorResponse', () => {
    test('should format a 400 error', () => {
      const error = { statusCode: 400, error: 'InvalidInput', message: 'Invalid payload' };
      const result = formatErrorResponse(error, {});
      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body);
      expect(body).toHaveProperty('statusCode', 400);
      expect(body).toHaveProperty('error', 'InvalidInput');
      expect(body).toHaveProperty('message', 'Invalid payload');
    });

    test('should format a 500 ConfigurationError', () => {
      const error = new Error('Invalid encryption key');
      const result = formatErrorResponse(error, {});
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('ConfigurationError');
    });

    test('should format a 500 EncryptionError', () => {
      const error = new Error('Encryption failed: something went wrong');
      const result = formatErrorResponse(error, {});
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('EncryptionError');
    });

    test('should format a generic 500 InternalError', () => {
      const error = new Error('Unexpected error');
      const result = formatErrorResponse(error, {});
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('InternalError');
    });

    test('should handle missing SECRET_NAME error', () => {
      const error = { message: 'SECRET_NAME environment variable is not set' };
      const result = formatErrorResponse(error, {});
      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body);
      expect(body.error).toBe('ConfigurationError');
    });
  });

  describe('logError', () => {
    test('should log error with required fields', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Test error');
      error.name = 'TestError';
      logError(error, 'req-123');
      expect(consoleSpy).toHaveBeenCalled();
      const logArg = JSON.parse(consoleSpy.mock.calls[0][0]);
      expect(logArg).toHaveProperty('timestamp');
      expect(logArg).toHaveProperty('requestId', 'req-123');
      expect(logArg).toHaveProperty('errorType');
      expect(logArg).toHaveProperty('errorMessage', 'Test error');
      consoleSpy.mockRestore();
    });

    test('should log with unknown requestId if not provided', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      logError(new Error('err'), null);
      const logArg = JSON.parse(consoleSpy.mock.calls[0][0]);
      expect(logArg.requestId).toBe('unknown');
      consoleSpy.mockRestore();
    });
  });
});
