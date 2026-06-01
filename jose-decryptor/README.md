# jose-decryptor

AWS Lambda function that decrypts JWE (JSON Web Encryption) tokens back into JSON payloads using an RSA private key.

## Architecture

```
Client → API Gateway → Lambda → Secrets Manager → jose library → JSON Payload
```

### Flow
1. Receives JWE token via API Gateway (POST /decrypt)
2. Validates input (must be a non-empty string, max 10K characters)
3. Retrieves RSA private key from AWS Secrets Manager (with caching)
4. Validates the private key (PEM format, RSA modulus 2048-4096 bits)
5. Decrypts the JWE token using the `jose` library
6. Returns the original JSON payload

### Dependencies
- `jose` — JOSE (JSON Object Signing and Encryption) library
- `@aws-sdk/client-secrets-manager` — AWS SDK for Secrets Manager
- `cross-env` — Cross-platform environment variable support

## Deployment

### Prerequisites
- Node.js 22.x
- AWS SAM CLI
- AWS credentials configured

### SAM Deploy
```bash
sam build --template ../template.yaml
sam deploy --guided
```

### Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| `SECRET_NAME` | Name of the Secrets Manager secret containing the RSA private key | Yes |

### Secrets Manager Secret Format
The secret can be stored as:
- **Raw PEM string**: The PEM-encoded private key directly
- **JSON object**: `{ "privateKey": "-----BEGIN PRIVATE KEY-----..." }`

## API

### POST /decrypt

**Request body:**
```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ...
```

**Success response (200):**
```json
{
  "statusCode": 200,
  "payload": {
    "userId": "12345",
    "email": "user@example.com"
  }
}
```

**Error response (400/500):**
```json
{
  "statusCode": 400,
  "error": "DECRYPTION_ERROR",
  "message": "JWE decryption failure"
}
```

## Testing

```bash
# All tests (unit + integration)
npm test

# Unit tests only
npm run test:unit

# Property-based tests
npm run test:property

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Test Results (Latest)

```
Test Suites: 7 passed, 7 total
Tests:       52 passed, 52 total
```

### Coverage (Latest)

| File                | % Stmts | % Branch | % Funcs | % Lines |
|---------------------|---------|----------|---------|---------|
| decryption-service  |     100 |    91.66 |     100 |     100 |
| error-formatter     |     100 |      100 |     100 |     100 |
| index               |   81.48 |    53.57 |     100 |   81.48 |
| input-validator     |     100 |      100 |     100 |     100 |
| key-manager         |      96 |    91.89 |     100 |   95.91 |
| **Total**           |**93.75**|  **80.45**| **100**|**93.63**|

### Test Execution Evidence

![Test Execution](evidence/test-results.png)

Terminal output:
```
PASS tests/integration/round-trip.test.js
PASS tests/property/decryption-properties.test.js
PASS tests/unit/key-manager.test.js
PASS tests/unit/index.test.js
PASS tests/unit/input-validator.test.js
PASS tests/unit/decryption-service.test.js
PASS tests/unit/error-formatter.test.js
Test Suites: 7 passed, 7 total
Tests:       52 passed, 52 total
Time:        1.733 s
```

## Key Validation

The lambda validates the private key before use:
1. **PEM format**: Must start with `-----BEGIN PRIVATE KEY-----` or `-----BEGIN RSA PRIVATE KEY-----`
2. **Key size**: RSA modulus must be between 2048 and 4096 bits

## Evidence of Operation

### Decryptor - JWE Input

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.kJ-DVq0lx2We8LPk05OeFjQQH1SvO7L-Ed-ZINAbzI9R36WRmSEnTVCFZcXpFOty7Xr0hHWwwE-GyfmvnpcawcgrIJ0fTH06lRdSj3dDWpDGHrUNptQzqhvP8LmWk4wYVhvU2Yqj3q2EGGKCWYrH0qDV7AUGuV-_C2nWEx-U-nqyvi5UQ5eRbMsvG7PnBFzeK9uKqCnycE4_pjzC0eUyiQlKBLlIoHQCCQ8jLqmitZ0O52FslP_lcHXDhFaCWJTTWZiVKTFnbL0gaM6vJRH3ZWoNHOlhUSGi_JJbuRWAKtiSuBn2Or6ZqIuPNn8Xiwso37HGBtukiMZIefabTeAOOw.qPtFfcRk4rfZyjju.K7XrsM7g1T5eTvTD3ZP23VUl9Hts1r7eTpFCsa7NpOnWPvaV53bmjKMn5l-N.qcqUZgX7_uWZOuBmZXC-ww
```

### Decryptor - Decrypted Output

```json
{"statusCode":200,"payload":{"userId":"12345","email":"user@example.com"}}
```

![Decryptor Screenshot](evidence/decryptor-operation.png)

## Spec-Driven Development

This lambda was developed following Spec-Driven Development methodology:

- `.kiro/specs/requirements.md` — Functional requirements
- `.kiro/specs/design.md` — Architecture and design decisions
- `.kiro/specs/tasks.md` — Task breakdown and progress tracking
