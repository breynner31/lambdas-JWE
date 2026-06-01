# jose-decryptor - Design

## Architecture

```
Client → Lambda → Secrets Manager → jose library → JSON Payload
```

## Module Design

### `src/index.js` (Handler)
Entry point. Parses input, orchestrates validation → key retrieval → decryption → response.

### `src/input-validator.js`
Validates the incoming JWE token. Checks for null, type, empty, and size limits.

### `src/key-manager.js`
Retrieves the RSA private key from AWS Secrets Manager. Implements in-memory caching with 5-minute TTL. Validates PEM format and RSA modulus size.

### `src/decryption-service.js`
Uses the `jose` library to decrypt the JWE token back to the original JSON payload.

### `src/error-formatter.js`
Formats error responses consistently with statusCode, error code, and message. Logs to CloudWatch.

## Data Flow

1. Event received via Lambda invocation
2. Input validated (must be string, non-empty, max 10K chars)
3. Private key retrieved from Secrets Manager (with cache check)
4. JWE token decrypted using `jose.decrypt`
5. Original JSON payload returned with 200 status

## Error Flow

- Invalid input → 400 + specific error code
- Secrets Manager failure → 500 + ConfigurationError
- Decryption failure → 400 + DECRYPTION_ERROR
- Unexpected error → 500 + INTERNAL_ERROR

## Dependencies

- `jose` - JOSE library for decryption
- `@aws-sdk/client-secrets-manager` - AWS SDK
- `cross-env` - Environment variable support
