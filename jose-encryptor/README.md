# jose-encryptor

AWS Lambda function that encrypts JSON payloads into JWE (JSON Web Encryption) format using RSA-OAEP and A256GCM.

## Architecture

```
Client → API Gateway → Lambda → Secrets Manager → jose library → JWE Token
```

### Flow
1. Receives JSON payload via API Gateway (POST /encrypt)
2. Validates input (must be a non-null JSON object, max 256KB)
3. Retrieves RSA public key from AWS Secrets Manager (with caching)
4. Encrypts the payload using the `jose` library (RSA-OAEP + A256GCM)
5. Returns the compact JWE token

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
| `SECRET_NAME` | Name of the Secrets Manager secret containing the RSA public key | Yes |

### Secrets Manager Secret Format
The secret can be stored as:
- **Raw PEM string**: The PEM-encoded public key directly
- **JSON object**: `{ "publicKey": "-----BEGIN PUBLIC KEY-----..." }`

## API

### POST /encrypt

**Request body:**
```json
{
  "userId": "12345",
  "email": "user@example.com"
}
```

**Success response (200):**
```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ...
```

**Error response (400/500):**
```json
{
  "statusCode": 400,
  "error": "InvalidInput",
  "message": "Payload must be a JSON object"
}
```

## Testing

```bash
# All tests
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
Test Suites: 6 passed, 6 total
Tests:       48 passed, 48 total
```

### Coverage (Latest)

| File               | % Stmts | % Branch | % Funcs | % Lines |
|--------------------|---------|----------|---------|---------|
| encryption-service |   88.88 |       75 |     100 |   88.88 |
| error-handler      |     100 |     91.3 |     100 |     100 |
| index              |   95.65 |      100 |     100 |   95.65 |
| input-validator    |     100 |      100 |     100 |     100 |
| key-manager        |     100 |       95 |     100 |     100 |
| **Total**          |**97.61**| **93.93**| **100** |**97.59**|

### Test Execution Evidence

![Test Execution](evidence/test-results.png)

Terminal output:
```
PASS tests/property/encryption-properties.test.js
PASS tests/unit/encryption-service.test.js
PASS tests/unit/key-manager.test.js
PASS tests/unit/index.test.js
PASS tests/unit/error-handler.test.js
PASS tests/unit/input-validator.test.js
Test Suites: 6 passed, 6 total
Tests:       48 passed, 48 total
Time:        1.398 s
```

## Key Pair Generation

Generate an RSA key pair (2048-bit):

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
```

Store the **public key** in AWS Secrets Manager for the encryptor.
Store the **private key** in AWS Secrets Manager for the decryptor.

## Evidence of Operation

### Encryptor - Input Payload

```json
{"userId":"12345","email":"user@example.com"}
```

### Encryptor - JWE Output

```
eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00ifQ.kJ-DVq0lx2We8LPk05OeFjQQH1SvO7L-Ed-ZINAbzI9R36WRmSEnTVCFZcXpFOty7Xr0hHWwwE-GyfmvnpcawcgrIJ0fTH06lRdSj3dDWpDGHrUNptQzqhvP8LmWk4wYVhvU2Yqj3q2EGGKCWYrH0qDV7AUGuV-_C2nWEx-U-nqyvi5UQ5eRbMsvG7PnBFzeK9uKqCnycE4_pjzC0eUyiQlKBLlIoHQCCQ8jLqmitZ0O52FslP_lcHXDhFaCWJTTWZiVKTFnbL0gaM6vJRH3ZWoNHOlhUSGi_JJbuRWAKtiSuBn2Or6ZqIuPNn8Xiwso37HGBtukiMZIefabTeAOOw.qPtFfcRk4rfZyjju.K7XrsM7g1T5eTvTD3ZP23VUl9Hts1r7eTpFCsa7NpOnWPvaV53bmjKMn5l-N.qcqUZgX7_uWZOuBmZXC-ww
```

![Encryptor Screenshot](evidence/encryptor-operation.png)

## Spec-Driven Development

This lambda was developed following Spec-Driven Development methodology:

- `.kiro/specs/requirements.md` — Functional requirements
- `.kiro/specs/design.md` — Architecture and design decisions  
- `.kiro/specs/tasks.md` — Task breakdown and progress tracking
