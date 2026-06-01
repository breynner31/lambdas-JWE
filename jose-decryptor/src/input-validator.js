export function validateInput(input) {
  if (input === null || input === undefined) {
    return { valid: false, error: 'MissingToken', message: 'JWE token is null or undefined' };
  }
  if (typeof input !== 'string') {
    return { valid: false, error: 'InvalidInputType', message: 'Input must be a string' };
  }
  if (input.trim().length === 0) {
    return { valid: false, error: 'EmptyToken', message: 'JWE token is empty or whitespace-only' };
  }
  if (input.length > 10000) {
    return { valid: false, error: 'TokenTooLarge', message: 'JWE token exceeds 10000 characters' };
  }
  return { valid: true };
}
