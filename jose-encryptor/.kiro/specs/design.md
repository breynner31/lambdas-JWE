# jose-encryptor - Design

## Architecture

```
Client → Lambda → Secrets Manager → jose library → JWE Token
```

## Module Design

### `src/index.js` (Handler)
Entry point. Parses input, orchestrates validation → key retrieval → encryption → response.

### `src/input-validator.js`
Validates the incoming payload. Checks for null, object type, and size limits.

### `src/key-manager.js`
Retrieves the RSA public key from AWS Secrets Manager. Implements in-memory caching with 5-minute TTL.

### `src/encryption-service.js`
Uses the `jose` library to encrypt the JSON payload into a compact JWE token using RSA-OAEP + A256GCM.

### `src/error-handler.js`
Formats error responses consistently with statusCode, error code, and message. Logs to CloudWatch.

## Data Flow

1. Event received via Lambda invocation
2. Input validated (must be JSON object)
3. Public key retrieved from Secrets Manager (with cache check)
4. JSON payload encrypted using `jose.EncryptJWT`
5. JWE token returned with 200 status

## Error Flow

- Invalid input → 400 + specific error code
- Secrets Manager failure → 500 + ConfigurationError
- Encryption failure → 500 + INTERNAL_ERROR

## Dependencies

- `jose` - JOSE library for encryption
- `@aws-sdk/client-secrets-manager` - AWS SDK
- `cross-env` - Environment variable support
