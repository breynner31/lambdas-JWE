# jose-encryptor - Requirements

## Functional Requirements

### FR-01: Receive JSON Payload
The lambda MUST accept a JSON object via direct invocation or API Gateway. The payload MUST be a non-null JSON object.

### FR-02: Input Validation
The lambda MUST validate:
- Payload is not null or undefined
- Payload is a JSON object (not an array, string, or primitive)
- Payload size does not exceed 256KB

### FR-03: Retrieve Public Key
The lambda MUST retrieve the RSA public key from AWS Secrets Manager using the `SECRET_NAME` environment variable.

### FR-04: Encrypt Payload to JWE
The lambda MUST encrypt the JSON payload using the `jose` library with:
- Key encryption: RSA-OAEP (RSA with Optimal Asymmetric Encryption Padding)
- Content encryption: A256GCM (AES-256 Galois/Counter Mode)
- Output: Compact JWE token string

### FR-05: Return JWE Token
On success, the lambda MUST return a 200 status code with the JWE token as the response body.

### FR-06: Error Handling
The lambda MUST handle error cases:
- Invalid input → 400 with error code
- Missing environment variables → 500 ConfigurationError
- Secrets Manager access denied → 500 with error details
- Encryption failure → 500 INTERNAL_ERROR

## Non-Functional Requirements

### NFR-01: Caching
The public key MUST be cached for 5 minutes to reduce Secrets Manager calls.

### NFR-02: Logging
All errors MUST be logged to CloudWatch with timestamp, requestId, errorType, errorMessage, and statusCode.

### NFR-03: Performance
Lambda timeout: 30 seconds. Memory: 256 MB.
