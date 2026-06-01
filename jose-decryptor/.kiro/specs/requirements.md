# jose-decryptor - Requirements

## Functional Requirements

### FR-01: Receive JWE Token
The lambda MUST accept a JWE token string via direct invocation or API Gateway.

### FR-02: Input Validation
The lambda MUST validate:
- Token is not null or undefined
- Token is a string
- Token is not empty or whitespace-only
- Token does not exceed 10,000 characters

### FR-03: Retrieve Private Key
The lambda MUST retrieve the RSA private key from AWS Secrets Manager using the `SECRET_NAME` environment variable.

### FR-04: Validate Private Key
The lambda MUST validate:
- PEM format (must start with `-----BEGIN PRIVATE KEY-----` or `-----BEGIN RSA PRIVATE KEY-----`)
- RSA modulus size between 2048 and 4096 bits

### FR-05: Decrypt JWE Token
The lambda MUST decrypt the JWE token using the `jose` library and return the original JSON payload.

### FR-06: Return Decrypted Payload
On success, the lambda MUST return `{ statusCode: 200, payload: <original JSON> }`.

### FR-07: Error Handling
The lambda MUST handle error cases:
- Invalid token → 400 with specific error code
- Missing environment variables → 500 ConfigurationError
- Decryption failure → 400 DECRYPTION_ERROR
- Unhandled errors → 500 INTERNAL_ERROR

## Non-Functional Requirements

### NFR-01: Caching
The private key MUST be cached for 5 minutes to reduce Secrets Manager calls.

### NFR-02: Logging
All errors MUST be logged to CloudWatch with timestamp, requestId, errorType, errorMessage, and statusCode.

### NFR-03: Performance
Lambda timeout: 30 seconds. Memory: 256 MB.
